"""Data preprocessing service."""

import logging
from typing import Tuple, List, Optional

import numpy as np
import pandas as pd

from app.artifacts import artifacts
from app.config import settings

logger = logging.getLogger(__name__)


class PreprocessError(Exception):
    """Preprocessing error."""
    pass


def preprocess_csv(df: pd.DataFrame) -> Tuple[pd.DataFrame, List[str]]:
    """
    Preprocess CSV data for prediction.
    
    Args:
        df: Raw DataFrame from CSV
        
    Returns:
        Tuple of (processed DataFrame with scaled features, list of warnings)
        
    Raises:
        PreprocessError: If required features are missing
    """
    warnings = []
    
    # Step 1: Strip spaces from column names
    df.columns = df.columns.str.strip()
    
    # Step 2: Match features case-insensitively and rename
    feature_map = {}
    missing_features = []
    
    for feature in artifacts.features:
        # Find matching column (case-insensitive)
        matching_cols = [col for col in df.columns if col.lower() == feature.lower()]
        if matching_cols:
            feature_map[matching_cols[0]] = feature
        else:
            missing_features.append(feature)
    
    if missing_features:
        raise PreprocessError(f"Missing required features: {missing_features}")
    
    # Rename columns to match expected feature names
    df = df.rename(columns=feature_map)
    
    # Step 3: Extract true_label if present
    true_label = None
    if "Label" in df.columns:
        true_label = df["Label"].tolist()
        df = df.drop(columns=["Label"])
    
    # Step 4: Keep only feature columns
    df = df[artifacts.features]
    
    # Step 5: Convert to numeric, replace invalid values
    invalid_count = 0
    for col in df.columns:
        # Convert to numeric, coercing errors to NaN
        df[col] = pd.to_numeric(df[col], errors="coerce")
        
        # Count invalid values (NaN, inf, -inf)
        invalid_mask = df[col].isna() | np.isinf(df[col])
        col_invalid = invalid_mask.sum()
        if col_invalid > 0:
            invalid_count += col_invalid
            df.loc[invalid_mask, col] = 0
    
    if invalid_count > 0:
        warnings.append(f"Replaced {invalid_count} invalid/inf/NaN values with 0")
    
    # Step 6: Limit rows
    original_rows = len(df)
    if original_rows > settings.MAX_ROWS:
        df = df.head(settings.MAX_ROWS)
        if true_label:
            true_label = true_label[:settings.MAX_ROWS]
        warnings.append(f"Limited to {settings.MAX_ROWS} rows (had {original_rows})")
    
    # Step 7: Scale features
    scaled_data = artifacts.scaler.transform(df)
    scaled_df = pd.DataFrame(scaled_data, columns=artifacts.features)
    
    logger.info(f"Preprocessed {len(scaled_df)} rows, {len(warnings)} warnings")
    
    return scaled_df, warnings, true_label


def get_severity(label: str, confidence: float) -> str:
    """
    Determine severity based on label and confidence.
    
    Args:
        label: Predicted class label
        confidence: Prediction confidence (probability)
        
    Returns:
        Severity string: "None", "High", "Medium", or "Low"
    """
    if label == "BENIGN":
        return "None"
    
    if confidence >= 0.9:
        return "High"
    elif confidence >= 0.7:
        return "Medium"
    else:
        return "Low"
