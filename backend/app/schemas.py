"""Pydantic schemas for request/response validation."""

from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Health check response."""
    status: str


class ModelInfo(BaseModel):
    """Model information."""
    label: str
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1: Optional[float] = None
    balanced_accuracy: Optional[float] = None
    mcc: Optional[float] = None
    auc_roc: Optional[float] = None


class InfoResponse(BaseModel):
    """Information endpoint response."""
    models: Dict[str, ModelInfo]
    classes: List[str]
    features: List[str]
    sklearn_version: str
    metrics: Dict[str, Dict[str, Any]]


class PredictionResult(BaseModel):
    """Single model prediction result."""
    label: str
    confidence: float
    severity: str


class RowPrediction(BaseModel):
    """Prediction for a single row."""
    id: int
    true_label: Optional[str] = None
    rf: PredictionResult
    knn: PredictionResult
    agree: bool


class ClassSummary(BaseModel):
    """Summary of predictions per class for a model."""
    BENIGN: int
    Bot: int
    Brute_Force: int = Field(alias="Brute Force")
    DoS: int
    Infiltration: int
    PortScan: int
    Web_Attack: int = Field(alias="Web Attack")
    
    model_config = {"populate_by_name": True}


class PredictResponse(BaseModel):
    """Predict endpoint response."""
    upload_id: str
    total_rows_in_file: int
    rows_used: int
    warnings: List[str]
    summary: Dict[str, ClassSummary]
    rows: List[RowPrediction]


class FeatureContribution(BaseModel):
    """Single feature contribution to a prediction."""
    feature: str
    original_value: float
    contribution: float
    direction: str  # "supports" or "opposes"


class ExplainResponse(BaseModel):
    """Explain endpoint response."""
    model: str  # "rf" or "knn"
    method: str  # "SHAP" or "LIME"
    predicted_label: str
    confidence: float
    contributions: List[FeatureContribution]
    summary: str  # Plain English summary of top 3
    warnings: List[str]


class GlobalImportanceFeature(BaseModel):
    """Global feature importance."""
    feature: str
    mean_abs_shap: float
    rank: int


class GlobalImportanceResponse(BaseModel):
    """Global importance endpoint response."""
    features: List[GlobalImportanceFeature]
