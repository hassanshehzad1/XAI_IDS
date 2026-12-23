"""Explanation router for SHAP/LIME explanations."""

import logging
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.schemas import ExplainResponse, GlobalImportanceResponse, FeatureContribution, GlobalImportanceFeature
from app.services.store import upload_store
from app.services.predict import predict_all
from app.services.explain import explain_service
from app.artifacts import artifacts

logger = logging.getLogger(__name__)

router = APIRouter()


class ExplainRequest(BaseModel):
    """Request parameters for explain endpoint."""
    model: Literal["rf", "knn"] = Query(..., description="Model to use: 'rf' or 'knn'")


@router.get(
    "/{upload_id}/{row_id}",
    response_model=ExplainResponse,
    summary="Explain Prediction",
    description="Explain a predicted flow using SHAP (for RF) or LIME (for KNN)."
)
async def explain(
    upload_id: str,
    row_id: int,
    model: Literal["rf", "knn"] = Query(..., description="Model to use: 'rf' or 'knn'")
):
    """
    Explain a specific row prediction using SHAP or LIME.

    Args:
        upload_id: Upload ID from /predict response
        row_id: Row index (0-based) from the uploaded file
        model: "rf" for Random Forest (SHAP) or "knn" for KNN (LIME)

    Returns:
        Explanation with feature contributions, summary, and warnings
    """
    # Check if upload exists
    upload_data = upload_store.get(upload_id)
    if upload_data is None:
        raise HTTPException(status_code=404, detail="Upload ID not found")

    scaled_df = upload_data["scaled_df"]
    raw_df = upload_data["raw_df"]

    # Check if row_id is valid
    if row_id < 0 or row_id >= len(scaled_df):
        raise HTTPException(status_code=404, detail="Row ID not found")

    # Get the scaled row for the model
    scaled_row = scaled_df.iloc[row_id].values
    raw_row = raw_df.iloc[row_id]

    # Get prediction for this row
    predictions = predict_all(scaled_df)
    if model == "rf":
        pred = predictions["rf"][row_id]
        method = "SHAP"
    else:
        pred = predictions["knn"][row_id]
        method = "LIME"

    predicted_label = pred["label"]
    confidence = pred["confidence"]

    # Get explanation
    if model == "rf":
        contributions, warnings = explain_service.explain_rf(scaled_row, predicted_label)
    else:
        contributions, warnings = explain_service.explain_knn(scaled_row, predicted_label)

    # Replace scaled values with original values from raw_df
    # The contributions use the feature names to map back
    for contrib in contributions:
        feature = contrib["feature"]
        # Get original value from raw row (case-insensitive match)
        original_value = None
        for col in raw_df.columns:
            if col.lower() == feature.lower():
                original_value = raw_row[col]
                break
        if original_value is not None:
            contrib["original_value"] = float(original_value)

    # Build feature contribution objects
    feature_contributions = [
        FeatureContribution(
            feature=c["feature"],
            original_value=c["original_value"],
            contribution=c["contribution"],
            direction=c["direction"]
        )
        for c in contributions
    ]

    # Generate plain English summary of top 3
    top_3 = contributions[:3]
    summary_parts = []
    for i, c in enumerate(top_3, 1):
        direction_word = "supports" if c["direction"] == "supports" else "opposes"
        summary_parts.append(
            f"{i}. {c['feature']} ({c['original_value']:.2f}) {direction_word} "
            f"the prediction (contribution: {c['contribution']:.4f})"
        )
    summary = "Top contributing features: " + "; ".join(summary_parts)

    response = ExplainResponse(
        model=model,
        method=method,
        predicted_label=predicted_label,
        confidence=confidence,
        contributions=feature_contributions,
        summary=summary,
        warnings=warnings
    )

    logger.info(f"Explained {model} prediction for upload {upload_id}, row {row_id}")

    return response


# Create a separate router for global importance without prefix
global_router = APIRouter()


@global_router.get(
    "/global-importance",
    response_model=GlobalImportanceResponse,
    summary="Global Feature Importance",
    description="Mean absolute SHAP values for each feature, ranked by importance."
)
async def global_importance():
    """
    Get global feature importance using mean absolute SHAP values.

    Computed on background_scaled.csv and cached.

    Returns:
        Ranked list of features with mean absolute SHAP values
    """
    importance = explain_service.compute_global_importance()

    features = [
        GlobalImportanceFeature(
            feature=item["feature"],
            mean_abs_shap=item["mean_abs_shap"],
            rank=item["rank"]
        )
        for item in importance
    ]

    return GlobalImportanceResponse(features=features)
