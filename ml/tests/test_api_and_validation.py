import asyncio
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

import numpy as np
from fastapi import UploadFile
from PIL import Image

from ml.api.main import health_check, predict_leaf_disease
from ml.api.predictor import InvalidPlantError, ModelUnavailableError, MultiModelService, NotLeafError
from ml.api.schemas import MLAPIError
from ml.api.validator import MAX_FILE_SIZE, validate_image_bytes, validate_image_upload


def _encode_png(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr.astype(np.uint8), mode="RGB").save(buf, format="PNG")
    return buf.getvalue()


def _crisp_pattern(base_rgb: tuple[int, int, int], alt_rgb: tuple[int, int, int]) -> np.ndarray:
    arr = np.zeros((128, 128, 3), dtype=np.uint8)
    arr[:, :] = base_rgb
    arr[::2, ::2] = alt_rgb
    return arr


class ValidatorAndAPITest(unittest.TestCase):
    def test_health_endpoint_returns_healthy(self):
        resp = asyncio.run(health_check())
        self.assertEqual(resp.status, "healthy")
        self.assertEqual(resp.device, "cpu")

    def test_corrupted_bytes_and_fake_mime_are_rejected_with_400(self):
        with self.assertRaises(MLAPIError) as raised:
            validate_image_bytes(b"not-actually-a-jpeg")
        self.assertEqual(raised.exception.status_code, 400)
        self.assertEqual(raised.exception.error_code, "INVALID_IMAGE")

        fake_upload = UploadFile(filename="fake.jpg", file=io.BytesIO(b"not-a-jpeg"))
        with self.assertRaises(MLAPIError) as raised_async:
            asyncio.run(validate_image_upload(fake_upload))
        self.assertEqual(raised_async.exception.status_code, 400)

    def test_oversized_upload_is_rejected_with_413(self):
        oversized = UploadFile(filename="big.png", file=io.BytesIO(b"x" * (MAX_FILE_SIZE + 1)))
        with self.assertRaises(MLAPIError) as raised:
            asyncio.run(validate_image_upload(oversized))
        self.assertEqual(raised.exception.status_code, 413)
        self.assertEqual(raised.exception.error_code, "FILE_TOO_LARGE")

    def test_blurry_image_returns_blur_metadata_warning(self):
        flat = np.full((128, 128, 3), fill_value=(40, 140, 40), dtype=np.uint8)
        raw = _encode_png(flat)
        img_bytes, meta = validate_image_bytes(raw)
        self.assertEqual(img_bytes, raw)
        self.assertTrue(meta["is_blurry"])

    def test_crisp_green_and_diseased_brown_leaves_pass_validation(self):
        green_leaf = _crisp_pattern((45, 145, 50), (30, 110, 35))
        brown_diseased_leaf = _crisp_pattern((135, 85, 35), (185, 155, 45))

        raw_green = _encode_png(green_leaf)
        raw_brown = _encode_png(brown_diseased_leaf)
        b1, m1 = validate_image_bytes(raw_green)
        b2, m2 = validate_image_bytes(raw_brown)
        self.assertEqual(b1, raw_green)
        self.assertEqual(b2, raw_brown)
        self.assertFalse(m1["is_blurry"])
        self.assertFalse(m2["is_blurry"])

    def test_invalid_plant_code_and_empty_folder_handling(self):
        with tempfile.TemporaryDirectory() as directory:
            (Path(directory) / "maize").mkdir()
            service = MultiModelService()
            service.weights_dir = Path(directory)

            with self.assertRaises(InvalidPlantError):
                service.predict(b"img", "../etc/passwd")

            with self.assertRaises(ModelUnavailableError):
                service.predict(b"img", "maize")

        with patch("ml.api.main.validate_image_upload", return_value=(b"img", {"is_blurry": False, "blur_score": 100.0})):
            with self.assertRaises(MLAPIError) as raised:
                asyncio.run(predict_leaf_disease(file=MagicMock(), plant="../bad"))
            self.assertEqual(raised.exception.status_code, 400)
            self.assertEqual(raised.exception.error_code, "INVALID_PLANT")

    def test_per_plant_config_and_onnx_session_loading(self):
        with tempfile.TemporaryDirectory() as directory:
            rice_dir = Path(directory) / "rice"
            rice_dir.mkdir()
            (rice_dir / "class_names.json").write_text('["healthy", "leaf_blast"]', encoding="utf-8")
            (rice_dir / "config.json").write_text(
                json.dumps({
                    "model_type": "rtdetr_onnx",
                    "weights_file": "ob_rice.onnx",
                    "confidence_threshold": 0.75,
                    "image_size": 640,
                }),
                encoding="utf-8",
            )
            (rice_dir / "ob_rice.onnx").touch()

            service = MultiModelService()
            service.weights_dir = Path(directory)

            mock_session = MagicMock()
            with patch("ml.api.predictor.ort.InferenceSession", return_value=mock_session) as ort_cls:
                self.assertTrue(service.load_plant_model("rice"))
            ort_cls.assert_called_once()
            self.assertEqual(service.configs["rice"].confidence_threshold, 0.75)
            self.assertEqual(service.configs["rice"].image_size, 640)

            # Unsupported model_type raises ModelUnavailableError.
            (rice_dir / "config.json").write_text(
                json.dumps({"model_type": "classifier"}),
                encoding="utf-8",
            )
            service2 = MultiModelService()
            service2.weights_dir = Path(directory)
            with self.assertRaises(ModelUnavailableError):
                service2.load_plant_model("rice")

    def test_leaf_detector_acts_as_fallback_when_rtdetr_has_no_detections(self):
        service = MultiModelService()
        mock_session = MagicMock()
        service.models["tomato"] = mock_session
        service.class_names["tomato"] = ["healthy", "early_blight"]
        service.leaf_detector.session = MagicMock()
        raw_png = _encode_png(_crisp_pattern((45, 145, 50), (30, 110, 35)))

        # 1. RT-DETR finds a detection -> returns SUCCESS without calling leaf_detector.
        logits_hit = np.full((1, 1, 2), -10.0, dtype=np.float32)
        logits_hit[0, 0, 1] = 3.0
        boxes_hit = np.array([[[0.5, 0.5, 0.4, 0.4]]], dtype=np.float32)
        mock_session.run.return_value = [logits_hit, boxes_hit]
        with patch.object(service.leaf_detector, "detect") as detect_mock:
            res, leaf_meta = service.predict(raw_png, "tomato")
        self.assertEqual(res["status"], "SUCCESS")
        self.assertIsNone(leaf_meta)
        detect_mock.assert_not_called()

        # 2. RT-DETR finds 0 detections & leaf_detector returns None -> raises NotLeafError.
        logits_miss = np.full((1, 1, 2), -10.0, dtype=np.float32)
        mock_session.run.return_value = [logits_miss, boxes_hit]
        with patch.object(service.leaf_detector, "detect", return_value=None):
            with self.assertRaises(NotLeafError):
                service.predict(raw_png, "tomato")

        # 3. RT-DETR finds 0 detections & leaf_detector finds a leaf -> returns UNCERTAIN.
        expected_meta = {"bbox": [10, 10, 100, 100], "confidence": 0.85}
        with patch.object(service.leaf_detector, "detect", return_value=expected_meta):
            res, leaf_meta = service.predict(raw_png, "tomato")
        self.assertEqual(res["status"], "UNCERTAIN")
        self.assertEqual(leaf_meta, expected_meta)


if __name__ == "__main__":
    unittest.main()
