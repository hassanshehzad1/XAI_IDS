"""Tests for predict endpoint."""

import io
from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

ARTIFACTS_DIR = Path(__file__).parent.parent / "artifacts"
SAMPLE_PATH = ARTIFACTS_DIR / "sample_flows.csv"


def test_predict_sample_file():
    """Test prediction with sample_flows.csv."""
    # Read sample file
    df = pd.read_csv(SAMPLE_PATH)
    
    # Upload
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    
    # Check response structure
    assert "upload_id" in data
    assert "total_rows_in_file" in data
    assert "rows_used" in data
    assert "warnings" in data
    assert "summary" in data
    assert "rows" in data
    
    # Sample file has 251 rows (252 lines - 1 header)
    assert data["total_rows_in_file"] == 251
    assert data["rows_used"] == 251
    
    # Check summary has both models
    assert "rf" in data["summary"]
    assert "knn" in data["summary"]
    
    # Check each model has all 7 classes
    for model in ["rf", "knn"]:
        summary = data["summary"][model]
        assert summary["BENIGN"] >= 0
        assert summary["Bot"] >= 0
        assert summary["Brute Force"] >= 0
        assert summary["DoS"] >= 0
        assert summary["Infiltration"] >= 0
        assert summary["PortScan"] >= 0
        assert summary["Web Attack"] >= 0
    
    # Check rows
    rows = data["rows"]
    assert len(rows) == 251
    
    # Check first row structure
    first_row = rows[0]
    assert "id" in first_row
    assert "true_label" in first_row
    assert "rf" in first_row
    assert "knn" in first_row
    assert "agree" in first_row
    
    # Check prediction structure
    for pred in [first_row["rf"], first_row["knn"]]:
        assert "label" in pred
        assert "confidence" in pred
        assert "severity" in pred
        assert 0 <= pred["confidence"] <= 1
    
    # Calculate accuracy for RF and KNN
    rf_correct = 0
    knn_correct = 0
    total = len(rows)
    
    for row in rows:
        if row["true_label"] and row["rf"]["label"] == row["true_label"]:
            rf_correct += 1
        if row["true_label"] and row["knn"]["label"] == row["true_label"]:
            knn_correct += 1
    
    rf_accuracy = rf_correct / total
    knn_accuracy = knn_correct / total
    
    # Verify accuracy thresholds
    assert rf_accuracy >= 0.90, f"RF accuracy {rf_accuracy:.3f} below threshold 0.90"
    assert knn_accuracy >= 0.85, f"KNN accuracy {knn_accuracy:.3f} below threshold 0.85"


def test_predict_column_spaces():
    """Test prediction with column names containing spaces."""
    # Create CSV with spaces in column names
    csv_content = """ Packet Length Std , Total Length of Bwd Packets , Subflow Bwd Bytes , Destination Port , Packet Length Variance , Bwd Packet Length Mean , Avg Bwd Segment Size , Bwd Packet Length Max , Init_Win_Bytes_Backward , Total Length of Fwd Packets , Subflow Fwd Bytes , Init_Win_Bytes_Forward , Average Packet Size , Packet Length Mean , Max Packet Length
360.66,72188.0,72188.0,80.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0"""
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    assert data["rows_used"] == 1


def test_predict_column_case_insensitive():
    """Test prediction with different case column names."""
    # Create CSV with lowercase column names
    csv_content = """packet length std,total length of bwd packets,subflow bwd bytes,destination port,packet length variance,bwd packet length mean,avg bwd segment size,bwd packet length max,init_win_bytes_backward,total length of fwd packets,subflow fwd bytes,init_win_bytes_forward,average packet size,packet length mean,max packet length
360.66,72188.0,72188.0,80.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0"""
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    assert data["rows_used"] == 1


def test_predict_extra_columns():
    """Test prediction with extra columns (should be ignored)."""
    csv_content = """Packet Length Std,Total Length of Bwd Packets,Subflow Bwd Bytes,Destination Port,Packet Length Variance,Bwd Packet Length Mean,Avg Bwd Segment Size,Bwd Packet Length Max,Init_Win_Bytes_Backward,Total Length of Fwd Packets,Subflow Fwd Bytes,Init_Win_Bytes_Forward,Average Packet Size,Packet Length Mean,Max Packet Length,ExtraColumn,AnotherExtra
360.66,72188.0,72188.0,80.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0,123,456"""
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    assert data["rows_used"] == 1


def test_predict_missing_feature():
    """Test prediction with missing required feature."""
    # Missing "Destination Port"
    csv_content = """Packet Length Std,Total Length of Bwd Packets,Subflow Bwd Bytes,Packet Length Variance,Bwd Packet Length Mean,Avg Bwd Segment Size,Bwd Packet Length Max,Init_Win_Bytes_Backward,Total Length of Fwd Packets,Subflow Fwd Bytes,Init_Win_Bytes_Forward,Average Packet Size,Packet Length Mean,Max Packet Length
360.66,72188.0,72188.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0"""
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 400
    assert "Missing required features" in response.json()["detail"]


def test_predict_empty_file():
    """Test prediction with empty file."""
    files = {"file": ("empty.csv", b"", "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 400
    assert "Empty file" in response.json()["detail"]


def test_predict_invalid_csv():
    """Test prediction with invalid CSV."""
    files = {"file": ("invalid.txt", b"not a csv", "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 400
    # pandas may read it as a single column, but it will fail preprocessing
    detail = response.json()["detail"]
    assert "Failed to read CSV" in detail or "Missing required features" in detail or "CSV contains no data" in detail


def test_predict_inf_values():
    """Test prediction with inf values."""
    csv_content = """Packet Length Std,Total Length of Bwd Packets,Subflow Bwd Bytes,Destination Port,Packet Length Variance,Bwd Packet Length Mean,Avg Bwd Segment Size,Bwd Packet Length Max,Init_Win_Bytes_Backward,Total Length of Fwd Packets,Subflow Fwd Bytes,Init_Win_Bytes_Forward,Average Packet Size,Packet Length Mean,Max Packet Length
inf,72188.0,72188.0,80.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0"""
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    assert data["rows_used"] == 1
    assert any("invalid" in w.lower() for w in data["warnings"])


def test_predict_nan_values():
    """Test prediction with NaN values."""
    csv_content = """Packet Length Std,Total Length of Bwd Packets,Subflow Bwd Bytes,Destination Port,Packet Length Variance,Bwd Packet Length Mean,Avg Bwd Segment Size,Bwd Packet Length Max,Init_Win_Bytes_Backward,Total Length of Fwd Packets,Subflow Fwd Bytes,Init_Win_Bytes_Forward,Average Packet Size,Packet Length Mean,Max Packet Length
,72188.0,72188.0,80.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0"""
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    assert data["rows_used"] == 1
    assert any("invalid" in w.lower() or "nan" in w.lower() for w in data["warnings"])


def test_predict_row_limit():
    """Test prediction respects row limit."""
    # Create CSV with more rows than limit
    rows = []
    for i in range(6000):
        rows.append("360.66,72188.0,72188.0,80.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0")
    
    header = "Packet Length Std,Total Length of Bwd Packets,Subflow Bwd Bytes,Destination Port,Packet Length Variance,Bwd Packet Length Mean,Avg Bwd Segment Size,Bwd Packet Length Max,Init_Win_Bytes_Backward,Total Length of Fwd Packets,Subflow Fwd Bytes,Init_Win_Bytes_Forward,Average Packet Size,Packet Length Mean,Max Packet Length"
    csv_content = header + "\n" + "\n".join(rows)
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    assert data["total_rows_in_file"] == 6000
    assert data["rows_used"] == 5000  # Default MAX_ROWS
    assert any("Limited to" in w for w in data["warnings"])


def test_predict_file_size_limit():
    """Test prediction rejects files over size limit."""
    # Create a large file (over 50 MB)
    large_content = b"x" * (51 * 1024 * 1024)
    
    files = {"file": ("large.csv", large_content, "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 413
    assert "File too large" in response.json()["detail"]


def test_predict_with_label():
    """Test prediction with Label column returns true_label."""
    csv_content = """Packet Length Std,Total Length of Bwd Packets,Subflow Bwd Bytes,Destination Port,Packet Length Variance,Bwd Packet Length Mean,Avg Bwd Segment Size,Bwd Packet Length Max,Init_Win_Bytes_Backward,Total Length of Fwd Packets,Subflow Fwd Bytes,Init_Win_Bytes_Forward,Average Packet Size,Packet Length Mean,Max Packet Length,Label
360.66,72188.0,72188.0,80.0,130077.62,694.11,694.11,1068.0,1176.0,43906.0,43906.0,29200.0,378.15,376.92,1068.0,BENIGN"""
    
    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)
    
    assert response.status_code == 200
    data = response.json()
    assert data["rows"][0]["true_label"] == "BENIGN"


def test_predict_severity_benign():
    """Test severity is None for BENIGN."""
    csv_content = """Packet Length Std,Total Length of Bwd Packets,Subflow Bwd Bytes,Destination Port,Packet Length Variance,Bwd Packet Length Mean,Avg Bwd Segment Size,Bwd Packet Length Max,Init_Win_Bytes_Backward,Total Length of Fwd Packets,Subflow Fwd Bytes,Init_Win_Bytes_Forward,Average Packet Size,Packet Length Mean,Max Packet Length
0.0,6.0,6.0,8127.0,0.0,6.0,6.0,6.0,256.0,6.0,6.0,115.0,9.0,6.0,6.0"""

    files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
    response = client.post("/predict", files=files)

    assert response.status_code == 200
    data = response.json()
    # For benign traffic, severity should be "None"
    assert data["rows"][0]["rf"]["severity"] == "None" or data["rows"][0]["rf"]["label"] != "BENIGN"


def test_predict_openapi_multipart_only():
    """Test that /openapi.json lists only multipart/form-data for POST /predict."""
    response = client.get("/openapi.json")
    assert response.status_code == 200

    openapi_spec = response.json()

    # Get the /predict endpoint
    predict_path = openapi_spec["paths"]["/predict"]
    predict_post = predict_path["post"]

    # Check request body content types
    request_body = predict_post.get("requestBody")
    assert request_body is not None, "predict endpoint should have a requestBody"

    content_types = list(request_body["content"].keys())
    assert content_types == ["multipart/form-data"], (
        f"POST /predict should only accept multipart/form-data, got: {content_types}"
    )

    # FastAPI uses a $ref to the schema component
    schema_ref = request_body["content"]["multipart/form-data"]["schema"]["$ref"]
    assert schema_ref == "#/components/schemas/Body_predict_predict_post"

    # Follow the reference to get the actual schema
    body_schema = openapi_spec["components"]["schemas"]["Body_predict_predict_post"]
    assert "file" in body_schema["properties"], "file field should be in schema"
    assert body_schema["required"] == ["file"], "file should be required"
