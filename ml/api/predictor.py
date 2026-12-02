import io
import json
import re
import sys
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image
import torch
import torch.nn as nn
import torchvision.transforms as T

ML_ROOT = Path(__file__).resolve().parent.parent
if str(ML_ROOT) not in sys.path:
    sys.path.append(str(ML_ROOT))

from model.model import LeafClassifier
from .leaf_detector import LeafDetector

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
CONFIDENCE_THRESHOLD = 0.60
DEFAULT_IMAGE_SIZE = 224
SUPPORTED_MODEL_NAMES = {"mobilenet_v3_small", "efficientnet_b0"}
PLANT_CODE_PATTERN = re.compile(r"^[a-z0-9]+(_[a-z0-9]+)*$")


class ModelUnavailableError(Exception):
    pass


class InvalidPlantError(ValueError):
    pass


class NotLeafError(Exception):
    pass


@dataclass(frozen=True)
class PlantConfig:
    model_name: str = "mobilenet_v3_small"
    confidence_threshold: float = CONFIDENCE_THRESHOLD
    image_size: int = DEFAULT_IMAGE_SIZE


def validate_plant_code(plant: str) -> str:
    plant_key = plant.lower().strip()
    if not plant_key or len(plant_key) > 100 or not PLANT_CODE_PATTERN.fullmatch(plant_key):
        raise InvalidPlantError("Invalid plant code format.")
    return plant_key


def _build_transform(image_size: int) -> T.Compose:
    return T.Compose([
        T.Resize((image_size, image_size)),
        T.ToTensor(),
        T.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])


def _load_plant_config(plant_dir: Path) -> PlantConfig:
    config_path = plant_dir / "config.json"
    if not config_path.is_file():
        return PlantConfig()
    with open(config_path, "r", encoding="utf-8") as f:
        raw = json.load(f)
    if not isinstance(raw, dict):
        raise ModelUnavailableError(f"Invalid config.json in '{plant_dir.name}'")

    model_name = raw.get("model_name", "mobilenet_v3_small")
    if model_name not in SUPPORTED_MODEL_NAMES:
        raise ModelUnavailableError(f"Unsupported model_name '{model_name}' for '{plant_dir.name}'")

    threshold = raw.get("confidence_threshold", CONFIDENCE_THRESHOLD)
    if not isinstance(threshold, (int, float)) or not (0.0 <= float(threshold) <= 1.0):
        raise ModelUnavailableError(f"Invalid confidence_threshold for '{plant_dir.name}'")

    image_size = raw.get("image_size", DEFAULT_IMAGE_SIZE)
    if not isinstance(image_size, int) or isinstance(image_size, bool) or not (32 <= image_size <= 1024):
        raise ModelUnavailableError(f"Invalid image_size for '{plant_dir.name}'")

    return PlantConfig(
        model_name=model_name,
        confidence_threshold=float(threshold),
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


def _validate_model_head(model: object, num_classes: int, plant_key: str) -> None:
    classifier = getattr(model, "classifier", None)
    if not isinstance(classifier, nn.Module):
        return
    linear_layers = [m for m in classifier.modules() if isinstance(m, nn.Linear)]
    if linear_layers and linear_layers[-1].out_features != num_classes:
        raise ModelUnavailableError(
            f"Model head size ({linear_layers[-1].out_features}) does not match class_names ({num_classes}) for '{plant_key}'"
        )


class MultiModelService:
    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.weights_dir = Path(__file__).resolve().parent.parent / "weights"

        self.models: Dict[str, LeafClassifier] = {}
        self.class_names: Dict[str, List[str]] = {}
        self.configs: Dict[str, PlantConfig] = {}
        self.transforms: Dict[str, T.Compose] = {}
        self.transform = _build_transform(DEFAULT_IMAGE_SIZE)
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
            and (any(d.glob("*.ckpt")) or any(d.glob("*.pt")))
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
            num_classes = len(classes)

            ckpt_files = sorted(
                list(plant_dir.glob("*.ckpt")) + list(plant_dir.glob("*.pt")),
                key=lambda p: p.name,
            )
            if not ckpt_files:
                raise ModelUnavailableError(f"Model weights for '{plant_key}' are unavailable")

            model_file = str(ckpt_files[0])
            if model_file.endswith(".ckpt"):
                model = LeafClassifier.load_from_checkpoint(
                    model_file, map_location=self.device, pretrained=False
                )
            else:
                model = LeafClassifier(
                    model_name=cfg.model_name, num_classes=num_classes, pretrained=False
                )
                state = torch.load(model_file, map_location=self.device, weights_only=True)
                model.load_state_dict(state)

            _validate_model_head(model, num_classes, plant_key)
            print(f"[INFO] Loaded model for '{plant_key}' from: {model_file}")

            model.to(self.device).eval()
            self.class_names[plant_key] = classes
            self.configs[plant_key] = cfg
            self.transforms[plant_key] = _build_transform(cfg.image_size)
            self.models[plant_key] = model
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

    def predict(self, image_bytes: bytes, plant: str) -> Tuple[str, float, str, object]:
        plant_key = validate_plant_code(plant)

        if plant_key not in self.models:
            self.load_plant_model(plant_key)

        leaf_meta = None
        if self.leaf_detector.session is None:
            self.leaf_detector.load()
        if self.leaf_detector.session is not None:
            leaf_meta = self.leaf_detector.detect(image_bytes)
            if leaf_meta is None:
                raise NotLeafError(
                    "Image does not appear to contain a plant leaf. Please capture a clear photo of a leaf."
                )

        model = self.models[plant_key]
        classes = self.class_names[plant_key]
        cfg = self.configs.get(plant_key, PlantConfig())
        transform = self.transforms.get(plant_key, self.transform)

        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        tensor = transform(image).unsqueeze(0).to(self.device)

        with torch.no_grad():
            logits = model(tensor)
            probs = torch.softmax(logits, dim=1)[0]
            conf, pred_idx = torch.max(probs, dim=0)

        confidence = round(float(conf.item()), 4)

        if confidence < cfg.confidence_threshold:
            return "unknown", confidence, "UNCERTAIN", leaf_meta

        predicted_class = classes[pred_idx.item()]
        return predicted_class, confidence, "SUCCESS", leaf_meta


model_service = MultiModelService()
