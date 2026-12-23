"""Information router."""

import logging
from typing import Dict, Any

from fastapi import APIRouter
from app.schemas import InfoResponse, ModelInfo
from app.artifacts import artifacts

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/info", response_model=InfoResponse)
def get_info():
    """Get model information, classes, features, and metrics."""
    
    # Extract metrics from training summary (results section)
    results = artifacts.training_summary.get("results", {})
    
    # Convert NaN values to None
    def clean_nan(value: Any) -> Any:
        if isinstance(value, float) and (value != value):  # NaN check
            return None
        return value
    
    # Build model info
    models = {}
    for model_name, metrics in results.items():
        # Extract metrics, converting NaN to None
        model_info = ModelInfo(
            label=model_name,
            accuracy=clean_nan(metrics.get("Acc")),
            precision=clean_nan(metrics.get("Prec")),
            recall=clean_nan(metrics.get("Rec")),
            f1=clean_nan(metrics.get("F1")),
            balanced_accuracy=clean_nan(metrics.get("Bacc")),
            mcc=clean_nan(metrics.get("Mcc")),
            auc_roc=clean_nan(metrics.get("AucRoc"))
        )
        models[model_name] = model_info
    
    # Clean NaN in entire results dict
    clean_results = {}
    for model_name, metrics in results.items():
        clean_results[model_name] = {k: clean_nan(v) for k, v in metrics.items()}
    
    return InfoResponse(
        models=models,
        classes=artifacts.training_summary.get("classes", []),
        features=artifacts.features,
        sklearn_version=artifacts.training_summary.get("sklearn_version", "unknown"),
        metrics=clean_results
    )
