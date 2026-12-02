import unittest
import numpy as np

from ml.api.predictor import postprocess_rtdetr


class RTDETRPostprocessTest(unittest.TestCase):
    CLASSES = [
        "bacterial_spot",
        "early_blight",
        "healthy",
        "late_blight",
        "leaf_mold",
        "target_spot",
        "black_spot",
    ]

    def test_empty_detections_returns_uncertain(self):
        logits = np.full((1, 5, 7), -10.0, dtype=np.float32)
        boxes = np.zeros((1, 5, 4), dtype=np.float32)
        res = postprocess_rtdetr(logits, boxes, 640, 480, self.CLASSES, 0.40, 0.70)
        self.assertEqual(res["status"], "UNCERTAIN")
        self.assertEqual(res["detections"], [])
        self.assertEqual(res["diseases_summary"], [])

    def test_healthy_only_returns_success_with_empty_diseases_summary(self):
        logits = np.full((1, 2, 7), -10.0, dtype=np.float32)
        logits[0, 0, 2] = 3.0  # healthy ~0.95
        boxes = np.array([[[0.5, 0.5, 0.4, 0.4], [0.1, 0.1, 0.1, 0.1]]], dtype=np.float32)
        res = postprocess_rtdetr(logits, boxes, 100, 100, self.CLASSES, 0.40, 0.70)
        self.assertEqual(res["status"], "SUCCESS")
        self.assertEqual(len(res["detections"]), 1)
        self.assertEqual(res["detections"][0]["class_name"], "healthy")
        self.assertEqual(res["detections"][0]["bbox"], [30, 30, 70, 70])
        self.assertEqual(res["diseases_summary"], [])

    def test_multi_disease_with_healthy_groups_all_diseases_equally(self):
        logits = np.full((1, 4, 7), -10.0, dtype=np.float32)
        logits[0, 0, 2] = 3.0  # healthy ~0.95
        logits[0, 1, 3] = 2.5  # late_blight ~0.92
        logits[0, 2, 3] = 1.0  # late_blight ~0.73 (different box)
        logits[0, 3, 1] = 0.8  # early_blight ~0.69
        boxes = np.array([[
            [0.2, 0.2, 0.2, 0.2],
            [0.5, 0.5, 0.2, 0.2],
            [0.8, 0.8, 0.1, 0.1],
            [0.3, 0.7, 0.2, 0.2],
        ]], dtype=np.float32)
        res = postprocess_rtdetr(logits, boxes, 200, 200, self.CLASSES, 0.40, 0.70)
        self.assertEqual(res["status"], "SUCCESS")
        self.assertEqual(len(res["detections"]), 4)
        self.assertEqual(len(res["diseases_summary"]), 2)
        self.assertEqual(res["diseases_summary"][0]["class_name"], "late_blight")
        self.assertEqual(res["diseases_summary"][0]["count"], 2)
        self.assertEqual(res["diseases_summary"][1]["class_name"], "early_blight")
        self.assertEqual(res["diseases_summary"][1]["count"], 1)


if __name__ == "__main__":
    unittest.main()
