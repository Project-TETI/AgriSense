import json
import re
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
import onnxruntime as ort

from .leaf_detector import LeafDetector

CONFIDENCE_THRESHOLD = 0.60
DEFAULT_IMAGE_SIZE = 640
SUPPORTED_MODEL_TYPES = {"rtdetr_onnx"}
PLANT_CODE_PATTERN = re.compile(r"^[a-z0-9]+(_[a-z0-9]+)*$")


class ModelUnavailableError(Exception):
    pass


class InvalidPlantError(ValueError):
    pass


class NotLeafError(Exception):
    pass


@dataclass(frozen=True)
class PlantConfig:
    model_type: str = "rtdetr_onnx"
    weights_file: Optional[str] = None
    confidence_threshold: float = CONFIDENCE_THRESHOLD
    nms_iou_threshold: float = 0.70
    image_size: int = DEFAULT_IMAGE_SIZE


def validate_plant_code(plant: str) -> str:
    plant_key = plant.lower().strip()
    if not plant_key or len(plant_key) > 100 or not PLANT_CODE_PATTERN.fullmatch(plant_key):
        raise InvalidPlantError("Invalid plant code format.")
    return plant_key


def _load_plant_config(plant_dir: Path) -> PlantConfig:
    config_path = plant_dir / "config.json"
    if not config_path.is_file():
        return PlantConfig()
    with open(config_path, "r", encoding="utf-8") as f:
        raw = json.load(f)
    if not isinstance(raw, dict):
        raise ModelUnavailableError(f"Invalid config.json in '{plant_dir.name}'")

    model_type = raw.get("model_type", "rtdetr_onnx")
    if model_type not in SUPPORTED_MODEL_TYPES:
        raise ModelUnavailableError(f"Unsupported model_type '{model_type}' for '{plant_dir.name}'")

    weights_file = raw.get("weights_file")
    if weights_file is not None and (not isinstance(weights_file, str) or not weights_file.strip()):
        raise ModelUnavailableError(f"Invalid weights_file for '{plant_dir.name}'")

    threshold = raw.get("confidence_threshold", CONFIDENCE_THRESHOLD)
    if not isinstance(threshold, (int, float)) or not (0.0 <= float(threshold) <= 1.0):
        raise ModelUnavailableError(f"Invalid confidence_threshold for '{plant_dir.name}'")

    nms_iou = raw.get("nms_iou_threshold", 0.70)
    if not isinstance(nms_iou, (int, float)) or not (0.0 < float(nms_iou) <= 1.0):
        raise ModelUnavailableError(f"Invalid nms_iou_threshold for '{plant_dir.name}'")

    image_size = raw.get("image_size", DEFAULT_IMAGE_SIZE)
    if not isinstance(image_size, int) or isinstance(image_size, bool) or not (32 <= image_size <= 1024):
        raise ModelUnavailableError(f"Invalid image_size for '{plant_dir.name}'")

    return PlantConfig(
        model_type=model_type,
        weights_file=weights_file,
        confidence_threshold=float(threshold),
        nms_iou_threshold=float(nms_iou),
        image_size=image_size,
    )


def _validate_class_names(raw: object, plant_key: str) -> List[str]:
    if not isinstance(raw, list) or len(raw) == 0:
        raise ModelUnavailableError(f"Invalid class_names.json for '{plant_key}'")
    seen = set()
    classes: List[str] = []
    for item in raw:
        if not isinstance(item, str) or not item.strip() or item in seen:
            raise ModelUnavailableError(f"Invalid class entry in class_names.json for '{plant_key}'")
        seen.add(item)
        classes.append(item)
    return classes


def postprocess_rtdetr(
    logits: np.ndarray,
    pred_boxes: np.ndarray,
    orig_w: int,
    orig_h: int,
    classes: List[str],
    conf_thresh: float,
    iou_thresh: float,
) -> Dict[str, Any]:
    """Decode RT-DETR outputs, apply class-aware NMS, and group unique diseases without a primary bias."""
    probs = 1.0 / (1.0 + np.exp(-np.clip(logits[0], -50.0, 50.0)))
    scores = probs.max(axis=-1)
    class_ids = probs.argmax(axis=-1)

    detections: List[Dict[str, Any]] = []
    for cls_idx in range(len(classes)):
        mask = (class_ids == cls_idx) & (scores >= conf_thresh)
        if not np.any(mask):
            continue
        cls_scores = scores[mask]
        cls_boxes = pred_boxes[0][mask]

        xywh_px = []
        xyxy_px = []
        for cx, cy, bw, bh in cls_boxes:
            x1 = max(0, min(orig_w, int(round((float(cx) - float(bw) / 2.0) * orig_w))))
            y1 = max(0, min(orig_h, int(round((float(cy) - float(bh) / 2.0) * orig_h))))
            x2 = max(0, min(orig_w, int(round((float(cx) + float(bw) / 2.0) * orig_w))))
            y2 = max(0, min(orig_h, int(round((float(cy) + float(bh) / 2.0) * orig_h))))
            if x2 <= x1 or y2 <= y1:
                continue
            xywh_px.append([x1, y1, x2 - x1, y2 - y1])
            xyxy_px.append([x1, y1, x2, y2])

        if not xywh_px:
            continue

        indices = cv2.dnn.NMSBoxes(xywh_px, cls_scores.tolist(), conf_thresh, iou_thresh)
        if len(indices) == 0:
            continue
        for i in np.array(indices).flatten():
            detections.append({
                "class_name": classes[cls_idx],
                "confidence": round(float(cls_scores[i]), 4),
                "bbox": xyxy_px[i],
            })

    detections.sort(key=lambda d: d["confidence"], reverse=True)
    if not detections:
        return {"status": "UNCERTAIN", "detections": [], "diseases_summary": []}

    grouped: Dict[str, Dict[str, Any]] = {}
    for det in detections:
        cname = det["class_name"]
        if cname == "healthy":
            continue
        entry = grouped.get(cname)
        if entry is None:
            grouped[cname] = {"class_name": cname, "max_confidence": det["confidence"], "count": 1}
        else:
            entry["count"] += 1
            if det["confidence"] > entry["max_confidence"]:
                entry["max_confidence"] = det["confidence"]

    diseases_summary = sorted(grouped.values(), key=lambda x: x["max_confidence"], reverse=True)
    return {
        "status": "SUCCESS",
        "detections": detections,
        "diseases_summary": diseases_summary,
    }


class MultiModelService:
    def __init__(self):
        self.device = "cpu"
        self.weights_dir = Path(__file__).resolve().parent.parent / "weights"

        self.models: Dict[str, ort.InferenceSession] = {}
        self.class_names: Dict[str, List[str]] = {}
        self.configs: Dict[str, PlantConfig] = {}
        self.leaf_detector = LeafDetector(self.weights_dir / "leaf" / "yolox_nano_leaf.onnx")
        self._lock = threading.Lock()

    def get_available_plants(self) -> List[str]:
        if not self.weights_dir.exists():
            return []
        return sorted([
            d.name.lower() for d in self.weights_dir.iterdir()
            if d.is_dir() and not d.name.startswith('.')
            and PLANT_CODE_PATTERN.fullmatch(d.name.lower())
            and (d / "class_names.json").is_file()
            and any(d.glob("*.onnx"))
        ])

    def load_plant_model(self, plant: str) -> bool:
        plant_key = validate_plant_code(plant)

        with self._lock:
            if plant_key in self.models:
                return True

            plant_dir = self.weights_dir / plant_key
            if not plant_dir.is_dir():
                raise ModelUnavailableError(f"Model for '{plant_key}' is unavailable")

            classes_path = plant_dir / "class_names.json"
            if not classes_path.is_file():
                raise ModelUnavailableError(f"Class mapping for '{plant_key}' is unavailable")

            with open(classes_path, "r", encoding="utf-8") as f:
                classes = _validate_class_names(json.load(f), plant_key)

            cfg = _load_plant_config(plant_dir)

            onnx_files = [plant_dir / cfg.weights_file] if cfg.weights_file else sorted(plant_dir.glob("*.onnx"))
            if not onnx_files or not onnx_files[0].is_file():
                raise ModelUnavailableError(f"ONNX weights for '{plant_key}' are unavailable")
            opts = ort.SessionOptions()
            opts.intra_op_num_threads = 2
            opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
            session = ort.InferenceSession(str(onnx_files[0]), opts, providers=["CPUExecutionProvider"])
            print(f"[INFO] Loaded RT-DETR ONNX model for '{plant_key}' from: {onnx_files[0]}")
            self.class_names[plant_key] = classes
            self.configs[plant_key] = cfg
            self.models[plant_key] = session
            return True

    def load_all_available_models(self):
        if self.leaf_detector.load():
            print(f"[INFO] Loaded ONNX leaf detector from: {self.leaf_detector.model_path}")
        plants = self.get_available_plants()
        print(f"[INFO] Found plant weight folders: {plants}")
        for p in plants:
            self.load_plant_model(p)

    def detect_leaf(self, image_bytes: bytes):
        if self.leaf_detector.session is None:
            self.leaf_detector.load()
        if self.leaf_detector.session is None:
            raise ModelUnavailableError("Leaf detector model is unavailable")
        return self.leaf_detector.detect(image_bytes)

    def predict(self, image_bytes: bytes, plant: str) -> Tuple[Dict[str, Any], Any]:
        plant_key = validate_plant_code(plant)

        if plant_key not in self.models:
            self.load_plant_model(plant_key)

        model = self.models[plant_key]
        classes = self.class_names[plant_key]
        cfg = self.configs.get(plant_key, PlantConfig())

        img_np = np.frombuffer(image_bytes, np.uint8)
        img_bgr = cv2.imdecode(img_np, cv2.IMREAD_COLOR)
        if img_bgr is None or img_bgr.size == 0:
            raise ValueError("Invalid image bytes")
        orig_h, orig_w = img_bgr.shape[:2]
        rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
        resized = cv2.resize(rgb, (cfg.image_size, cfg.image_size)).astype(np.float32) / 255.0
        tensor = np.transpose(resized, (2, 0, 1))[None, ...]
        logits, pred_boxes = model.run(["logits", "pred_boxes"], {"pixel_values": tensor})
        result = postprocess_rtdetr(
            logits, pred_boxes, orig_w, orig_h, classes, cfg.confidence_threshold, cfg.nms_iou_threshold
        )
        if result["detections"]:
            return result, None

        leaf_meta = None
        if self.leaf_detector.session is None:
            self.leaf_detector.load()
        if self.leaf_detector.session is not None:
            leaf_meta = self.leaf_detector.detect(image_bytes)
            if leaf_meta is None:
                raise NotLeafError(
                    "Image does not appear to contain a plant leaf. Please capture a clear photo of a leaf."
                )

        return result, leaf_meta


model_service = MultiModelService()
