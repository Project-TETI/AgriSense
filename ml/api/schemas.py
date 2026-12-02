from typing import Any, Dict, List, Optional
from fastapi import HTTPException
from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    error_code: str = Field(..., description="Machine-readable error code")
    message: str = Field(..., description="Human-readable error description")


class MLAPIError(HTTPException):
    def __init__(self, status_code: int, error_code: str, message: str):
        super().__init__(
            status_code=status_code,
            detail={"error_code": error_code, "message": message},
        )
        self.error_code = error_code
        self.message = message


class PredictResponse(BaseModel):
    plant: str = Field(..., description="Target plant species evaluated")
    class_name: str = Field(..., description="Detected disease class name or 'unknown'")
    confidence_score: float = Field(..., description="Probability confidence score (0.0 - 1.0)")
    status: str = Field(..., description="Inference status: 'SUCCESS' or 'UNCERTAIN'")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Blur warning and leaf bounding box metadata")


class DetectLeafResponse(BaseModel):
    detected: bool = Field(..., description="Whether a leaf was detected in the frame")
    bbox: Optional[List[int]] = Field(default=None, description="Detected leaf bounding box [x1, y1, x2, y2]")
    confidence: Optional[float] = Field(default=None, description="Leaf detection confidence (0.0 - 1.0)")


class SupportedPlantsResponse(BaseModel):
    plants: List[str] = Field(..., description="List of supported plant species with available models")


class HealthResponse(BaseModel):
    status: str = Field(..., description="Service health status")
    available_plants: List[str] = Field(..., description="List of supported plant species")
    device: str = Field(..., description="Compute device used for inference ('cpu' or 'cuda')")
