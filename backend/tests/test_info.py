"""Tests for info endpoint."""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_info():
    """Test info endpoint returns model information."""
    response = client.get("/info")
    assert response.status_code == 200
    
    data = response.json()
    
    # Check required fields
    assert "models" in data
    assert "classes" in data
    assert "features" in data
    assert "sklearn_version" in data
    assert "metrics" in data
    
    # Check classes
    assert isinstance(data["classes"], list)
    assert len(data["classes"]) == 7
    assert "BENIGN" in data["classes"]
    
    # Check features
    assert isinstance(data["features"], list)
    assert len(data["features"]) == 15
    
    # Check sklearn version
    assert data["sklearn_version"] == "1.6.1"
    
    # Check models
    assert "RF (ours)" in data["models"]
    assert "KNN (ours)" in data["models"]
