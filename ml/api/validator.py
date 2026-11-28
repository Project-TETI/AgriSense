import io
import os

import cv2
import numpy as np
from fastapi import UploadFile
from PIL import Image, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool

from .schemas import MLAPIError

MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
ALLOWED_PIL_FORMATS = {"JPEG", "PNG"}
MIN_LAPLACIAN_VAR = float(os.getenv("ML_MIN_LAPLACIAN_VAR", "50.0"))
MIN_LEAF_RATIO = float(os.getenv("ML_MIN_LEAF_RATIO", "0.08"))


def check_leaf_presence(rgb_image: np.ndarray, min_leaf_ratio: float = MIN_LEAF_RATIO) -> bool:
    """Modular gate to reject non-leaf images before disease classification.

    Uses lightweight HSV vegetation-pigment heuristics (healthy green, chlorotic
    yellow, and necrotic brown/bronze tissue). Can be swapped for a dedicated
    leaf-vs-non-leaf classifier without changing the API contract.
    """
    if min_leaf_ratio <= 0:
        return True
    if rgb_image is None or rgb_image.size == 0:
        return False

    resized = cv2.resize(rgb_image, (224, 224), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(resized, cv2.COLOR_RGB2HSV)
    h = hsv[:, :, 0]
    s = hsv[:, :, 1]
    v = hsv[:, :, 2]

    green_yellow = (h >= 22) & (h <= 90) & (s >= 35) & (v >= 35)
    brown_necrotic = (h >= 5) & (h < 22) & (s >= 45) & (v >= 30) & (v <= 220)
    leaf_pixels = green_yellow | brown_necrotic

    ratio = float(np.count_nonzero(leaf_pixels)) / float(leaf_pixels.size)
    return ratio >= min_leaf_ratio


async def read_image_upload(file: UploadFile) -> bytes:
    image_bytes = await file.read(MAX_FILE_SIZE + 1)
    if len(image_bytes) == 0:
        raise MLAPIError(400, "INVALID_IMAGE", "Uploaded image is empty.")
    if len(image_bytes) > MAX_FILE_SIZE:
        raise MLAPIError(
            413,
            "FILE_TOO_LARGE",
            f"File size exceeds the maximum limit of {MAX_FILE_SIZE // (1024 * 1024)} MB.",
        )
    return image_bytes


def validate_image_bytes(image_bytes: bytes) -> bytes:
    if len(image_bytes) == 0:
        raise MLAPIError(400, "INVALID_IMAGE", "Uploaded image is empty.")
    if len(image_bytes) > MAX_FILE_SIZE:
        raise MLAPIError(
            413,
            "FILE_TOO_LARGE",
            f"File size exceeds the maximum limit of {MAX_FILE_SIZE // (1024 * 1024)} MB.",
        )

    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            if img.format not in ALLOWED_PIL_FORMATS:
                raise MLAPIError(
                    400,
                    "INVALID_FORMAT",
                    "File format unsupported. Only JPEG and PNG images are allowed.",
                )
            width, height = img.size
            if width <= 0 or height <= 0 or width * height > MAX_IMAGE_PIXELS:
                raise MLAPIError(
                    400,
                    "INVALID_IMAGE",
                    "Image dimensions are invalid or exceed the 20 MP limit.",
                )
            img.verify()
    except MLAPIError:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise MLAPIError(400, "INVALID_IMAGE", "Invalid or corrupted image file.") from exc

    img_np = np.frombuffer(image_bytes, np.uint8)
    img_bgr = cv2.imdecode(img_np, cv2.IMREAD_COLOR)
    if img_bgr is None or img_bgr.size == 0:
        raise MLAPIError(400, "INVALID_IMAGE", "Image could not be decoded.")

    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    if laplacian_var < MIN_LAPLACIAN_VAR:
        raise MLAPIError(
            422,
            "BLURRY_IMAGE",
            "Image is too blurry. Please upload a clearer image.",
        )

    rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    if not check_leaf_presence(rgb):
        raise MLAPIError(
            422,
            "NOT_LEAF",
            "Image does not appear to contain a plant leaf. Please capture a clear photo of a leaf.",
        )

    return image_bytes


async def validate_image_upload(file: UploadFile) -> bytes:
    image_bytes = await read_image_upload(file)
    return await run_in_threadpool(validate_image_bytes, image_bytes)
