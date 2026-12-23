"""Prediction service using trained models."""

import logging
from typing import List, Dict

import numpy as np
import pandas as pd

from app.artifacts import artifacts
from app.services.preprocess import get_severity

logger = logging.getLogger(__name__)


def predict_all(scaled_df: pd.DataFrame) -> Dict[str, List[Dict]]:
    """
    Run predictions on both models for all rows.
    
    Args:
        scaled_df: DataFrame with scaled features
        
    Returns:
        Dictionary with 'rf' and 'knn' keys, each containing a list of
        prediction dicts with label, confidence, and severity
    """
    results = {"rf": [], "knn": []}
    
    # Get probabilities from both models
    rf_probs = artifacts.rf_model.predict_proba(scaled_df)
    knn_probs = artifacts.knn_model.predict_proba(scaled_df)
    
    # Get class labels from encoder
    classes = artifacts.label_encoder.classes_
    
    # Process each row
    for i in range(len(scaled_df)):
        # RF prediction
        rf_idx = np.argmax(rf_probs[i])
        rf_label = classes[rf_idx]
        rf_confidence = float(rf_probs[i][rf_idx])
        rf_severity = get_severity(rf_label, rf_confidence)
        
        results["rf"].append({
            "label": rf_label,
            "confidence": rf_confidence,
            "severity": rf_severity
        })
        
        # KNN prediction
        knn_idx = np.argmax(knn_probs[i])
        knn_label = classes[knn_idx]
        knn_confidence = float(knn_probs[i][knn_idx])
        knn_severity = get_severity(knn_label, knn_confidence)
        
        results["knn"].append({
            "label": knn_label,
            "confidence": knn_confidence,
            "severity": knn_severity
        })
    
    logger.info(f"Generated predictions for {len(scaled_df)} rows")
    
    return results


def calculate_summary(predictions: Dict[str, List[Dict]]) -> Dict[str, Dict[str, int]]:
    """
    Calculate class counts for each model.
    
    Args:
        predictions: Dictionary with 'rf' and 'knn' prediction lists
        
    Returns:
        Dictionary with model names as keys and class counts as values
    """
    classes = artifacts.label_encoder.classes_
    summary = {}
    
    for model_name, preds in predictions.items():
        counts = {cls: 0 for cls in classes}
        for pred in preds:
            counts[pred["label"]] += 1
        summary[model_name] = counts
    
    return summary
