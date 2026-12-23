"""Prediction router for classification."""

import io
import logging
import uuid
from typing import List

import pandas as pd
from fastapi import APIRouter, UploadFile, HTTPException, File
from fastapi.responses import JSONResponse

from app.schemas import PredictResponse, RowPrediction, PredictionResult, ClassSummary
from app.artifacts import artifacts
from app.config import settings
from app.services.preprocess import preprocess_csv, PreprocessError
from app.services.predict import predict_all, calculate_summary
from app.services.store import upload_store

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post(
    "/predict",
    response_model=PredictResponse,
    summary="Predict",
    description="Upload a CSV file and classify each flow with both models."
)
async def predict(file: UploadFile = File(..., description="CSV file to classify")):
    """
    Upload a CSV file and classify each flow with both models.
    
    Args:
        file: CSV file upload via form field
        
    Returns:
        PredictResponse with upload_id, counts, and predictions
    """
    # Check file size
    file_size = 0
    content = await file.read()
    file_size = len(content)
    
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File too large (max {settings.MAX_FILE_SIZE_MB} MB)"
        )
    
    # Check if file is empty
    if file_size == 0:
        raise HTTPException(status_code=400, detail="Empty file")
    
    # Read CSV
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read CSV: {str(e)}")
    
    # Check if DataFrame is empty
    if df.empty:
        raise HTTPException(status_code=400, detail="CSV contains no data")
    
    total_rows = len(df)
    logger.info(f"Processing file: {file.filename}, {total_rows} rows")
    
    # Preprocess
    try:
        scaled_df, warnings, true_labels = preprocess_csv(df)
    except PreprocessError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    rows_used = len(scaled_df)
    
    # Generate predictions
    predictions = predict_all(scaled_df)
    summary = calculate_summary(predictions)
    
    # Build response rows
    rows: List[RowPrediction] = []
    for i in range(rows_used):
        rf_pred = predictions["rf"][i]
        knn_pred = predictions["knn"][i]
        
        row = RowPrediction(
            id=i,
            true_label=true_labels[i] if true_labels and i < len(true_labels) else None,
            rf=PredictionResult(**rf_pred),
            knn=PredictionResult(**knn_pred),
            agree=rf_pred["label"] == knn_pred["label"]
        )
        rows.append(row)
    
    # Generate upload ID
    upload_id = str(uuid.uuid4())
    
    # Store in memory (keep raw df before column filtering)
    upload_store.add(upload_id, df, scaled_df, true_labels)
    
    # Build class summary objects (map field names with spaces to underscores)
    def map_summary(summary_dict):
        return {
            "BENIGN": summary_dict["BENIGN"],
            "Bot": summary_dict["Bot"],
            "Brute Force": summary_dict["Brute Force"],
            "DoS": summary_dict["DoS"],
            "Infiltration": summary_dict["Infiltration"],
            "PortScan": summary_dict["PortScan"],
            "Web Attack": summary_dict["Web Attack"]
        }
    
    rf_summary = ClassSummary(**map_summary(summary["rf"]))
    knn_summary = ClassSummary(**map_summary(summary["knn"]))
    
    response = PredictResponse(
        upload_id=upload_id,
        total_rows_in_file=total_rows,
        rows_used=rows_used,
        warnings=warnings,
        summary={"rf": rf_summary, "knn": knn_summary},
        rows=rows
    )
    
    logger.info(f"Prediction complete: {upload_id}, {rows_used} rows")
    
    return response
