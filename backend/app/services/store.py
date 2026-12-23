"""Storage service for managing predictions in memory."""

import logging
import uuid
from collections import OrderedDict
from typing import Optional, Dict, List, Any

import pandas as pd

from app.config import settings

logger = logging.getLogger(__name__)


class UploadStore:
    """In-memory store for upload data (last N uploads)."""
    
    def __init__(self, max_items: int = None):
        """Initialize the store with a maximum capacity."""
        self.max_items = max_items or settings.MAX_UPLOADS_IN_MEMORY
        self._store: OrderedDict[str, Dict[str, Any]] = OrderedDict()
    
    def add(
        self,
        upload_id: str,
        raw_df: pd.DataFrame,
        scaled_df: pd.DataFrame,
        true_labels: Optional[List[str]] = None
    ) -> None:
        """
        Add an upload to the store.
        
        Args:
            upload_id: Unique identifier for the upload
            raw_df: Raw DataFrame (before scaling)
            scaled_df: Scaled DataFrame (after scaling)
            true_labels: Optional list of true labels
        """
        # Remove oldest if at capacity
        if len(self._store) >= self.max_items:
            oldest_id = next(iter(self._store))
            del self._store[oldest_id]
            logger.info(f"Removed oldest upload {oldest_id} from store")
        
        self._store[upload_id] = {
            "raw_df": raw_df,
            "scaled_df": scaled_df,
            "true_labels": true_labels
        }
        logger.info(f"Added upload {upload_id} to store ({len(self._store)} total)")
    
    def get(self, upload_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve an upload by ID.
        
        Args:
            upload_id: Upload identifier
            
        Returns:
            Dictionary with raw_df, scaled_df, and true_labels, or None if not found
        """
        return self._store.get(upload_id)
    
    def exists(self, upload_id: str) -> bool:
        """Check if an upload exists in the store."""
        return upload_id in self._store
    
    def clear(self) -> None:
        """Clear all uploads from the store."""
        self._store.clear()
        logger.info("Cleared upload store")


# Global instance
upload_store = UploadStore()
