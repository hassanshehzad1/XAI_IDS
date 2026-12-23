"""Explanation service using SHAP/LIME."""

import logging
import time
from typing import List, Dict, Tuple, Optional
from pathlib import Path

import numpy as np
import pandas as pd
import shap
from lime.lime_tabular import LimeTabularExplainer

from app.artifacts import artifacts
from app.config import settings

logger = logging.getLogger(__name__)

# Fixed random state for reproducible LIME explanations
LIME_RANDOM_STATE = 42


class ExplainService:
    """Service for generating SHAP and LIME explanations."""

    def __init__(self):
        """Initialize explainers (lazy loading)."""
        self._rf_explainer = None
        self._knn_explainer = None
        self._background_data = None
        self._global_importance = None

    def _load_background_data(self) -> np.ndarray:
        """Load background_scaled.csv for LIME."""
        if self._background_data is None:
            background_path = Path(__file__).parent.parent.parent / "artifacts" / "background_scaled.csv"
            df = pd.read_csv(background_path)
            self._background_data = df[artifacts.features].values
            logger.info(f"Loaded background data: {self._background_data.shape}")
        return self._background_data

    def _get_rf_explainer(self) -> shap.TreeExplainer:
        """Get or create SHAP TreeExplainer for Random Forest."""
        if self._rf_explainer is None:
            self._rf_explainer = shap.TreeExplainer(artifacts.rf_model)
            logger.info("Created SHAP TreeExplainer for RF")
        return self._rf_explainer

    def _get_knn_explainer(self) -> LimeTabularExplainer:
        """Get or create LIME explainer for KNN."""
        if self._knn_explainer is None:
            background = self._load_background_data()
            self._knn_explainer = LimeTabularExplainer(
                training_data=background,
                feature_names=artifacts.features,
                mode="classification",
                random_state=LIME_RANDOM_STATE,
                discretize_continuous=False
            )
            logger.info("Created LIME TabularExplainer for KNN")
        return self._knn_explainer

    def explain_rf(
        self,
        scaled_row: np.ndarray,
        predicted_label: str
    ) -> Tuple[List[Dict], List[str]]:
        """
        Explain a Random Forest prediction using SHAP.

        Args:
            scaled_row: Scaled feature values (1D array of 15 features)
            predicted_label: The predicted class label

        Returns:
            Tuple of (contributions list, warnings list)
        """
        start_time = time.time()
        explainer = self._get_rf_explainer()

        # SHAP expects 2D array
        shap_values = explainer.shap_values(scaled_row.reshape(1, -1))

        # For multi-class Random Forest, shap_values has shape (n_samples, n_features, n_classes)
        # For single sample: (1, 15, 7)
        class_index = artifacts.label_encoder.transform([predicted_label])[0]

        # Get SHAP values for the predicted class along the class axis
        # shap_values[0, :, class_index] gives (n_features,) for the predicted class
        class_shap_values = shap_values[0, :, class_index]

        contributions = []
        warnings = []

        for i, feature in enumerate(artifacts.features):
            contribution = class_shap_values[i]
            direction = "supports" if contribution > 0 else "opposes"
            contributions.append({
                "feature": feature,
                "original_value": float(scaled_row[i]),
                "contribution": float(contribution),
                "direction": direction
            })

        # Sort by absolute contribution
        contributions.sort(key=lambda x: abs(x["contribution"]), reverse=True)

        # Check if Destination Port is in top 3
        top_3_features = [c["feature"] for c in contributions[:3]]
        if "Destination Port" in top_3_features:
            warnings.append(
                "Destination Port is among top 3 features. "
                "The model may be relying on port number, which can bias results."
            )

        elapsed = time.time() - start_time
        logger.info(f"RF SHAP explanation took {elapsed:.3f}s")

        return contributions, warnings

    def explain_knn(
        self,
        scaled_row: np.ndarray,
        predicted_label: str
    ) -> Tuple[List[Dict], List[str]]:
        """
        Explain a KNN prediction using LIME.

        Args:
            scaled_row: Scaled feature values (1D array of 15 features)
            predicted_label: The predicted class label

        Returns:
            Tuple of (contributions list, warnings list)
        """
        start_time = time.time()
        explainer = self._get_knn_explainer()

        # LIME explanation
        exp = explainer.explain_instance(
            scaled_row,
            artifacts.knn_model.predict_proba,
            num_features=len(artifacts.features),
            labels=[artifacts.label_encoder.transform([predicted_label])[0]]
        )

        # Get local explanation for the predicted class
        class_index = artifacts.label_encoder.transform([predicted_label])[0]
        local_exp = exp.local_exp[class_index]

        contributions = []
        warnings = []

        # LIME returns (feature_index, contribution) tuples
        for feature_idx, contribution in local_exp:
            feature = artifacts.features[feature_idx]
            direction = "supports" if contribution > 0 else "opposes"
            contributions.append({
                "feature": feature,
                "original_value": float(scaled_row[feature_idx]),
                "contribution": float(contribution),
                "direction": direction
            })

        # Sort by absolute contribution (LIME already returns sorted)
        contributions.sort(key=lambda x: abs(x["contribution"]), reverse=True)

        # Check if Destination Port is in top 3
        top_3_features = [c["feature"] for c in contributions[:3]]
        if "Destination Port" in top_3_features:
            warnings.append(
                "Destination Port is among top 3 features. "
                "The model may be relying on port number, which can bias results."
            )

        elapsed = time.time() - start_time
        logger.info(f"KNN LIME explanation took {elapsed:.3f}s")

        return contributions, warnings

    def compute_global_importance(self) -> List[Dict]:
        """
        Compute global feature importance using mean absolute SHAP values.

        Uses background_scaled.csv as the dataset for computing SHAP values.

        Returns:
            List of feature importance with feature, mean_abs_shap, rank
        """
        if self._global_importance is not None:
            return self._global_importance

        start_time = time.time()
        logger.info("Computing global feature importance...")

        background = self._load_background_data()
        explainer = self._get_rf_explainer()

        # Compute SHAP values for all background data
        shap_values = explainer.shap_values(background)

        # For multi-class Random Forest, shap_values has shape (n_samples, n_features, n_classes)
        # Take mean absolute across all classes and samples
        mean_abs_shap = np.mean(np.abs(shap_values), axis=(0, 2))  # (n_features,)

        # Create ranked list
        importance = []
        for i, feature in enumerate(artifacts.features):
            importance.append({
                "feature": feature,
                "mean_abs_shap": float(mean_abs_shap[i])
            })

        # Sort by mean absolute SHAP value
        importance.sort(key=lambda x: x["mean_abs_shap"], reverse=True)

        # Add rank
        for rank, item in enumerate(importance, 1):
            item["rank"] = rank

        self._global_importance = importance
        elapsed = time.time() - start_time
        logger.info(f"Global importance computed in {elapsed:.3f}s")

        return importance


# Global instance
explain_service = ExplainService()
