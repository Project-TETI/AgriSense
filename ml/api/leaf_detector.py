from pathlib import Path
from typing import Dict, Optional, Tuple

import cv2
import numpy as np
import onnxruntime as ort

INPUT_SIZE = (512, 512)
DEFAULT_CONF_THR = 0.65
DEFAULT_NMS_THR = 0.45


def _preprocess(img_bgr: np.ndarray, input_size: Tuple[int, int]) -> Tuple[np.ndarray, float]:
    padded = np.ones((input_size[0], input_size[1], 3), dtype=np.uint8) * 114
    r = min(input_size[0] / img_bgr.shape[0], input_size[1] / img_bgr.shape[1])
    resized = cv2.resize(
        img_bgr,
        (int(img_bgr.shape[1] * r), int(img_bgr.shape[0] * r)),
        interpolation=cv2.INTER_LINEAR,
    ).astype(np.uint8)
    padded[: int(img_bgr.shape[0] * r), : int(img_bgr.shape[1] * r)] = resized
    padded = np.ascontiguousarray(padded.transpose((2, 0, 1)), dtype=np.float32)
    return np.expand_dims(padded, axis=0), r


def _decode_outputs(outputs: np.ndarray, img_size: Tuple[int, int]) -> np.ndarray:
    grids = []
    expanded_strides = []
    for stride in (8, 16, 32):
        hsize, wsize = img_size[0] // stride, img_size[1] // stride
        xv, yv = np.meshgrid(np.arange(wsize), np.arange(hsize))
        grid = np.stack((xv, yv), 2).reshape(1, -1, 2)
        grids.append(grid)
        expanded_strides.append(np.full((*grid.shape[:2], 1), stride))

    grids_cat = np.concatenate(grids, 1)
    strides_cat = np.concatenate(expanded_strides, 1)
    outputs[..., :2] = (outputs[..., :2] + grids_cat) * strides_cat
    outputs[..., 2:4] = np.exp(outputs[..., 2:4]) * strides_cat
    return outputs


def _multiclass_nms(boxes: np.ndarray, scores: np.ndarray, nms_thr: float, score_thr: float) -> np.ndarray:
    final_dets = []
    for cls_ind in range(scores.shape[1]):
        cls_scores = scores[:, cls_ind]
        mask = cls_scores > score_thr
        if mask.sum() == 0:
            continue
        valid_scores = cls_scores[mask]
        valid_boxes = boxes[mask]
        boxes_xywh = valid_boxes.copy()
        boxes_xywh[:, 2] = valid_boxes[:, 2] - valid_boxes[:, 0]
        boxes_xywh[:, 3] = valid_boxes[:, 3] - valid_boxes[:, 1]
        indices = cv2.dnn.NMSBoxes(boxes_xywh.tolist(), valid_scores.tolist(), score_thr, nms_thr)
        if len(indices) > 0:
            for i in indices.flatten():
                final_dets.append([*valid_boxes[i], float(valid_scores[i]), cls_ind])
    return np.array(final_dets)


class LeafDetector:
    """YOLOX-Nano ONNX gate that verifies leaf presence and returns its bounding box."""

    def __init__(self, model_path: Path, conf_thr: float = DEFAULT_CONF_THR, nms_thr: float = DEFAULT_NMS_THR):
        self.model_path = model_path
        self.conf_thr = conf_thr
        self.nms_thr = nms_thr
        self.session: Optional[ort.InferenceSession] = None
        self.input_name: Optional[str] = None

    def load(self) -> bool:
        if not self.model_path.is_file():
            return False
        self.session = ort.InferenceSession(str(self.model_path), providers=["CPUExecutionProvider"])
        self.input_name = self.session.get_inputs()[0].name
        return True

    def detect(self, image_bytes: bytes) -> Optional[Dict[str, object]]:
        if self.session is None or self.input_name is None:
            return None
        img_np = np.frombuffer(image_bytes, np.uint8)
        img_bgr = cv2.imdecode(img_np, cv2.IMREAD_COLOR)
        if img_bgr is None or img_bgr.size == 0:
            return None

        h, w = img_bgr.shape[:2]
        img_input, ratio = _preprocess(img_bgr, INPUT_SIZE)
        outputs = self.session.run(None, {self.input_name: img_input})[0]
        predictions = _decode_outputs(outputs, INPUT_SIZE)[0]

        boxes = predictions[:, :4]
        scores = predictions[:, 4:5] * predictions[:, 5:]
        boxes_xyxy = np.ones_like(boxes)
        boxes_xyxy[:, 0] = (boxes[:, 0] - boxes[:, 2] / 2.0) / ratio
        boxes_xyxy[:, 1] = (boxes[:, 1] - boxes[:, 3] / 2.0) / ratio
        boxes_xyxy[:, 2] = (boxes[:, 0] + boxes[:, 2] / 2.0) / ratio
        boxes_xyxy[:, 3] = (boxes[:, 1] + boxes[:, 3] / 2.0) / ratio

        dets = _multiclass_nms(boxes_xyxy, scores, self.nms_thr, self.conf_thr)
        if len(dets) == 0:
            return None

        best = dets[int(np.argmax(dets[:, 4]))]
        x1 = max(0, min(w, int(round(best[0]))))
        y1 = max(0, min(h, int(round(best[1]))))
        x2 = max(0, min(w, int(round(best[2]))))
        y2 = max(0, min(h, int(round(best[3]))))
        return {
            "bbox": [x1, y1, x2, y2],
            "confidence": round(float(best[4]), 4),
        }
