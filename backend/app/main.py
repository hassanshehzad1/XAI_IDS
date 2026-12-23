"""FastAPI application entry point."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.artifacts import artifacts
from app.routers import health, info, sample, predict, explain

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup/shutdown events."""
    # Startup: artifacts are already loaded when artifacts.py is imported
    logger.info("Application startup complete")
    yield
    # Shutdown
    logger.info("Application shutdown")


# Create FastAPI app
app = FastAPI(
    title="XAI-IDS API",
    description="Explainable Network Intrusion Detection System API",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router, tags=["Health"])
app.include_router(info.router, tags=["Info"])
app.include_router(sample.router, tags=["Sample"])
app.include_router(predict.router, tags=["Predict"])
app.include_router(explain.router, prefix="/explain", tags=["Explain"])
app.include_router(explain.global_router, tags=["Explain"])
