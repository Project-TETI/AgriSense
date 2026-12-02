import asyncio
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

import numpy as np
import torch
from fastapi import UploadFile
from PIL import Image

from ml.api.main import predict_leaf_disease
from ml.api.predictor import InvalidPlantError, ModelUnavailableError, MultiModelService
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

    def test_per_plant_config_and_class_head_validation(self):
        with tempfile.TemporaryDirectory() as directory:
            rice_dir = Path(directory) / "rice"
            rice_dir.mkdir()
            (rice_dir / "class_names.json").write_text('["healthy", "leaf_blast"]', encoding="utf-8")
            (rice_dir / "config.json").write_text(
                json.dumps({"model_name": "efficientnet_b0", "confidence_threshold": 0.75, "image_size": 256}),
                encoding="utf-8",
            )
            (rice_dir / "model.pt").touch()

            service = MultiModelService()
            service.weights_dir = Path(directory)

            # Matching head (2 classes) succeeds.
            good_model = MagicMock()
            good_model.classifier = torch.nn.Sequential(torch.nn.Dropout(0.2), torch.nn.Linear(1280, 2))
            good_model.to.return_value = good_model
            with patch("ml.api.predictor.LeafClassifier", return_value=good_model) as clf_cls, patch(
                "ml.api.predictor.torch.load", return_value={}
            ):
                self.assertTrue(service.load_plant_model("rice"))
            clf_cls.assert_called_once_with(model_name="efficientnet_b0", num_classes=2, pretrained=False)
            self.assertEqual(service.configs["rice"].confidence_threshold, 0.75)
            self.assertEqual(service.configs["rice"].image_size, 256)

            # Mismatched head (3 outputs vs 2 class names) raises ModelUnavailableError.
            service2 = MultiModelService()
            service2.weights_dir = Path(directory)
            bad_model = MagicMock()
            bad_model.classifier = torch.nn.Sequential(torch.nn.Dropout(0.2), torch.nn.Linear(1280, 3))
            with patch("ml.api.predictor.LeafClassifier", return_value=bad_model), patch(
                "ml.api.predictor.torch.load", return_value={}
            ):
                with self.assertRaises(ModelUnavailableError):
                    service2.load_plant_model("rice")


if __name__ == "__main__":
    unittest.main()
