"""Sample file download router."""

import logging
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.artifacts import ARTIFACTS_DIR

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/sample")
def download_sample():
    """Download the sample_flows.csv file."""
    sample_path = ARTIFACTS_DIR / "sample_flows.csv"
    
    if not sample_path.exists():
        raise HTTPException(status_code=404, detail="Sample file not found")
    
    return FileResponse(
        path=sample_path,
        filename="sample_flows.csv",
        media_type="text/csv"
    )
