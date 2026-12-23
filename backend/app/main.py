"""FastAPI application entry point."""

from fastapi import FastAPI

app = FastAPI(title="XAI-IDS API")


@app.get("/health")
def health():
    """Health check endpoint."""
    return {"status": "ok"}
