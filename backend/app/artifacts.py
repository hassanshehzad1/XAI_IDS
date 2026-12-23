"""Artifact management for models and data files."""

import json
import logging
from pathlib import Path
from typing import Any, Dict

import joblib
import sklearn

logger = logging.getLogger(__name__)

# Paths
ARTIFACTS_DIR = Path(__file__).parent.parent / "artifacts"


class Artifacts:
    """Container for loaded artifacts."""
    
    def __init__(self):
        """Load all artifacts at startup."""
        self.rf_model = None
        self.knn_model = None
        self.scaler = None
        self.label_encoder = None
        self.features = []
        self.training_summary = {}
        
        self._load_all()
    
    def _load_all(self) -> None:
        """Load all artifacts from disk."""
        logger.info("Loading artifacts...")
        
        # Load models
        self.rf_model = joblib.load(ARTIFACTS_DIR / "rf_model.joblib")
        logger.info("Loaded rf_model.joblib")
        
        self.knn_model = joblib.load(ARTIFACTS_DIR / "knn_model.joblib")
        logger.info("Loaded knn_model.joblib")
        
        # Load scaler
        self.scaler = joblib.load(ARTIFACTS_DIR / "scaler.joblib")
        logger.info("Loaded scaler.joblib")
        
        # Load label encoder
        self.label_encoder = joblib.load(ARTIFACTS_DIR / "label_encoder.joblib")
        logger.info("Loaded label_encoder.joblib")
        
        # Load features
        with open(ARTIFACTS_DIR / "features.json", "r") as f:
            self.features = json.load(f)
        logger.info(f"Loaded features.json: {len(self.features)} features")
        
        # Load training summary
        with open(ARTIFACTS_DIR / "training_summary.json", "r") as f:
            self.training_summary = json.load(f)
        logger.info("Loaded training_summary.json")
        
        # Verify sklearn version
        loaded_version = self.training_summary.get("sklearn_version")
        current_version = sklearn.__version__
        logger.info(f"Training sklearn version: {loaded_version}")
        logger.info(f"Current sklearn version: {current_version}")
        
        if loaded_version != current_version:
            logger.warning(
                f"sklearn version mismatch: training used {loaded_version}, "
                f"current is {current_version}"
            )
        
        logger.info("All artifacts loaded successfully")


# Global instance
artifacts = Artifacts()
