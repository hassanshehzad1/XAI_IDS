"""Tests for sample endpoint."""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_sample_download():
    """Test sample file download."""
    response = client.get("/sample")
    assert response.status_code == 200
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    
    # Check content is CSV
    content = response.content.decode("utf-8")
    assert "Packet Length Std" in content
    assert "Label" in content
