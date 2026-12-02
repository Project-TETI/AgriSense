from contextlib import asynccontextmanager
import os

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from .predictor import InvalidPlantError, ModelUnavailableError, NotLeafError, model_service
from .schemas import DetectLeafResponse, HealthResponse, MLAPIError, PredictResponse, SupportedPlantsResponse
from .validator import read_image_upload, validate_image_upload


@asynccontextmanager
async def lifespan(app: FastAPI):
    model_service.load_all_available_models()
    yield


app = FastAPI(
    title="AgriSense ML Inference Service",
    description="Multi-plant leaf disease detection service",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("ML_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]
if allowed_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )


@app.get("/api/v1/ml/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    return HealthResponse(
        status="healthy",
        available_plants=model_service.get_available_plants(),
        device=str(model_service.device),
    )


@app.get("/api/v1/ml/plants", response_model=SupportedPlantsResponse, tags=["Plants"])
async def get_supported_plants():
    return SupportedPlantsResponse(plants=model_service.get_available_plants())


@app.post("/api/v1/ml/predict", response_model=PredictResponse, tags=["Inference"])
async def predict_leaf_disease(
    file: UploadFile = File(..., description="Leaf image (JPEG/PNG)"),
    plant: str = Form("tomato", description="Plant type: e.g. 'tomato', 'rice', 'maize'"),
):
    image_bytes, blur_meta = await validate_image_upload(file)
    try:
        result, leaf_meta = await run_in_threadpool(
            model_service.predict, image_bytes, plant=plant
        )
    except NotLeafError as e:
        raise MLAPIError(422, "NOT_LEAF", str(e)) from e
    except InvalidPlantError as e:
        raise MLAPIError(400, "INVALID_PLANT", str(e)) from e
    except ModelUnavailableError as e:
        raise MLAPIError(503, "MODEL_UNAVAILABLE", str(e)) from e
    except ValueError as e:
        raise MLAPIError(400, "INVALID_INPUT", str(e)) from e

    metadata = dict(blur_meta)
    if leaf_meta:
        metadata["leaf_bbox"] = leaf_meta["bbox"]
        metadata["leaf_confidence"] = leaf_meta["confidence"]

    return PredictResponse(
        plant=plant.lower().strip(),
        status=result["status"],
        detections=result["detections"],
        diseases_summary=result["diseases_summary"],
        metadata=metadata,
    )


@app.post("/api/v1/ml/detect-leaf", response_model=DetectLeafResponse, tags=["Inference"])
async def detect_leaf_frame(
    file: UploadFile = File(..., description="Camera viewfinder frame (JPEG/PNG)"),
):
    image_bytes = await read_image_upload(file)
    try:
        leaf_meta = await run_in_threadpool(model_service.detect_leaf, image_bytes)
    except ModelUnavailableError as e:
        raise MLAPIError(503, "MODEL_UNAVAILABLE", str(e)) from e

    if not leaf_meta:
        return DetectLeafResponse(detected=False)

    return DetectLeafResponse(
        detected=True,
        bbox=leaf_meta["bbox"],
        confidence=leaf_meta["confidence"],
    )
