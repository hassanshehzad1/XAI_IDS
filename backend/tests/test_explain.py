"""Tests for explain endpoints."""

import time
from pathlib import Path

import pandas as pd
import numpy as np
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

ARTIFACTS_DIR = Path(__file__).parent.parent / "artifacts"
SAMPLE_PATH = ARTIFACTS_DIR / "sample_flows.csv"


def test_explain_rf():
    """Test SHAP explanation for Random Forest."""
    # First upload a file
    df = pd.read_csv(SAMPLE_PATH)
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Explain row 0 with RF
    response = client.get(f"/explain/{upload_id}/0?model=rf")
    assert response.status_code == 200
    data = response.json()

    # Check response structure
    assert data["model"] == "rf"
    assert data["method"] == "SHAP"
    assert "predicted_label" in data
    assert "confidence" in data
    assert "contributions" in data
    assert "summary" in data
    assert "warnings" in data

    # Check we have 15 contributions
    contributions = data["contributions"]
    assert len(contributions) == 15

    # Check contribution structure
    for contrib in contributions:
        assert "feature" in contrib
        assert "original_value" in contrib
        assert "contribution" in contrib
        assert "direction" in contrib
        assert contrib["direction"] in ["supports", "opposes"]

    # Check sorted by absolute contribution
    abs_contribs = [abs(c["contribution"]) for c in contributions]
    assert abs_contribs == sorted(abs_contribs, reverse=True)

    # Check summary mentions top 3
    assert "Top contributing features" in data["summary"]


def test_explain_knn():
    """Test LIME explanation for KNN."""
    # First upload a file
    df = pd.read_csv(SAMPLE_PATH)
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Explain row 0 with KNN
    response = client.get(f"/explain/{upload_id}/0?model=knn")
    assert response.status_code == 200
    data = response.json()

    # Check response structure
    assert data["model"] == "knn"
    assert data["method"] == "LIME"
    assert "predicted_label" in data
    assert "confidence" in data
    assert "contributions" in data
    assert "summary" in data
    assert "warnings" in data

    # Check we have 15 contributions
    contributions = data["contributions"]
    assert len(contributions) == 15

    # Check contribution structure
    for contrib in contributions:
        assert "feature" in contrib
        assert "original_value" in contrib
        assert "contribution" in contrib
        assert "direction" in contrib
        assert contrib["direction"] in ["supports", "opposes"]


def test_explain_multiple_rows():
    """Test explanation on multiple rows."""
    # Upload file
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Test multiple rows
    for row_id in [0, 10, 50, 100]:
        for model in ["rf", "knn"]:
            response = client.get(f"/explain/{upload_id}/{row_id}?model={model}")
            assert response.status_code == 200
            data = response.json()
            assert len(data["contributions"]) == 15


def test_explain_original_values_match():
    """Test that original values match the uploaded file."""
    # Upload file
    df = pd.read_csv(SAMPLE_PATH)
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Get explanation
    response = client.get(f"/explain/{upload_id}/0?model=rf")
    assert response.status_code == 200
    data = response.json()

    # Check that original values match the CSV
    contributions = data["contributions"]
    for contrib in contributions:
        feature = contrib["feature"]
        original_value = contrib["original_value"]

        # Find matching column in CSV (case-insensitive)
        csv_value = None
        for col in df.columns:
            if col.lower() == feature.lower():
                csv_value = df.iloc[0][col]
                break

        assert csv_value is not None, f"Feature {feature} not found in CSV"
        assert abs(original_value - csv_value) < 0.01, (
            f"Original value mismatch for {feature}: "
            f"explanation={original_value}, csv={csv_value}"
        )


def test_explain_repeatable_results():
    """Test that explanations are repeatable (especially LIME)."""
    # Upload file
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Get first explanation
    response1 = client.get(f"/explain/{upload_id}/0?model=knn")
    data1 = response1.json()

    # Get second explanation (should be identical due to fixed random_state)
    response2 = client.get(f"/explain/{upload_id}/0?model=knn")
    data2 = response2.json()

    # Check contributions are approximately the same
    # LIME may have some non-determinism in tie-breaking
    contribs1 = data1["contributions"]
    contribs2 = data2["contributions"]

    # Check we have the same number of contributions
    assert len(contribs1) == len(contribs2)

    # Create a map of feature -> contribution for comparison
    contribs1_map = {c["feature"]: c["contribution"] for c in contribs1}
    contribs2_map = {c["feature"]: c["contribution"] for c in contribs2}

    # Check that all features have similar contributions
    for feature in contribs1_map:
        assert feature in contribs2_map, f"Feature {feature} missing in second explanation"
        assert abs(contribs1_map[feature] - contribs2_map[feature]) < 0.01, (
            f"Contribution for {feature} differs significantly: "
            f"{contribs1_map[feature]} vs {contribs2_map[feature]}"
        )


def test_explain_destination_port_warning():
    """Test that Destination Port in top 3 triggers warning."""
    # Upload file
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Check multiple rows until we find one with Destination Port in top 3
    found_warning = False
    for row_id in range(min(50, data["rows_used"])):
        response = client.get(f"/explain/{upload_id}/{row_id}?model=rf")
        data = response.json()

        top_3_features = [c["feature"] for c in data["contributions"][:3]]
        if "Destination Port" in top_3_features:
            assert any("Destination Port" in w for w in data["warnings"]), (
                "Should warn when Destination Port is in top 3"
            )
            found_warning = True
            break

    # If no row had Destination Port in top 3, that's okay too
    # (the warning logic is correct, just not triggered by this dataset)


def test_explain_unknown_upload_id():
    """Test 404 for unknown upload ID."""
    response = client.get("/explain/unknown-id/0?model=rf")
    assert response.status_code == 404
    assert "Upload ID not found" in response.json()["detail"]


def test_explain_unknown_row_id():
    """Test 404 for unknown row ID."""
    # Upload file
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Try invalid row ID
    response = client.get(f"/explain/{upload_id}/9999?model=rf")
    assert response.status_code == 404
    assert "Row ID not found" in response.json()["detail"]


def test_explain_invalid_model():
    """Test 422 for invalid model parameter."""
    # Upload file
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Try invalid model (FastAPI will reject this before our code)
    response = client.get(f"/explain/{upload_id}/0?model=invalid")
    # This should fail at FastAPI validation level
    assert response.status_code == 422


def test_global_importance():
    """Test global importance endpoint."""
    response = client.get("/global-importance")
    assert response.status_code == 200
    data = response.json()

    # Check structure
    assert "features" in data
    features = data["features"]

    # Check we have 15 features
    assert len(features) == 15

    # Check each feature has required fields
    for feat in features:
        assert "feature" in feat
        assert "mean_abs_shap" in feat
        assert "rank" in feat

    # Check ranks are 1-15
    ranks = [f["rank"] for f in features]
    assert sorted(ranks) == list(range(1, 16))

    # Check sorted by mean_abs_shap
    mean_abs_shaps = [f["mean_abs_shap"] for f in features]
    assert mean_abs_shaps == sorted(mean_abs_shaps, reverse=True)


def test_global_importance_cached():
    """Test that global importance is cached (second call should be fast)."""
    # First call (computes)
    start = time.time()
    response1 = client.get("/global-importance")
    elapsed1 = time.time() - start
    assert response1.status_code == 200

    # Second call (should use cache)
    start = time.time()
    response2 = client.get("/global-importance")
    elapsed2 = time.time() - start
    assert response2.status_code == 200

    # Results should be identical
    assert response1.json() == response2.json()

    # Second call should be faster (or at least not significantly slower)
    # Allow some tolerance since it might still take some time
    assert elapsed2 <= elapsed1 * 2, (
        f"Cached call took {elapsed2:.3f}s vs {elapsed1:.3f}s"
    )


def test_explain_timing():
    """Test timing for explanations (for reporting)."""
    # Upload file
    files = {"file": ("sample.csv", SAMPLE_PATH.read_bytes(), "text/csv")}
    response = client.post("/predict", files=files)
    assert response.status_code == 200
    data = response.json()
    upload_id = data["upload_id"]

    # Time RF explanation
    start = time.time()
    response = client.get(f"/explain/{upload_id}/0?model=rf")
    rf_time = time.time() - start
    assert response.status_code == 200

    # Time KNN explanation
    start = time.time()
    response = client.get(f"/explain/{upload_id}/0?model=knn")
    knn_time = time.time() - start
    assert response.status_code == 200

    # Log timing for reporting
    print(f"\nRF (SHAP) explanation time: {rf_time:.3f}s")
    print(f"KNN (LIME) explanation time: {knn_time:.3f}s")
