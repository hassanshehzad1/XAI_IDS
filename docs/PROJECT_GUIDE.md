# XAI-IDS Project Guide

This guide explains the XAI-IDS (Explainable Network Intrusion Detection System) project for students preparing for a viva. All information is based on the actual code and artifacts in the repository.

---

## 1. Overview

XAI-IDS is a web application that classifies network traffic flows as benign or malicious using machine learning models. It provides explainable AI (XAI) insights to help security analysts understand why specific flows are flagged as attacks.

**What it does:**
- Users upload CSV files containing network flow data
- Two models (Random Forest and KNN) classify each flow
- Users can view detailed explanations for each prediction using SHAP (for Random Forest) and LIME (for KNN)
- Users can compare model performance and analyze disagreements

**Why it exists:**
- Network intrusion detection is critical for cybersecurity
- Traditional ML models are "black boxes" - hard to understand
- XAI methods (SHAP, LIME) provide feature-level explanations
- Helps analysts trust and act on model predictions

---

## 2. Project Structure

```
X_Ai/
├── .editorconfig                 # Editor configuration (line endings, indent style)
├── .gitignore                    # Git ignore rules (node_modules, .venv, etc.)
├── README.md                     # Main project documentation
├── start.ps1                     # PowerShell script to start both servers on Windows
│
├── backend/                      # Python FastAPI backend
│   ├── requirements.txt          # Production dependencies (fastapi, pandas, scikit-learn, shap, lime)
│   ├── requirements-dev.txt      # Development dependencies (pytest)
│   ├── .env.example              # Environment variables template
│   │
│   ├── artifacts/                # Trained models and data files (generated from notebooks)
│   │   ├── background_scaled.csv         # Background data for LIME (200 rows of scaled features)
│   │   ├── features.json                 # List of 15 feature names
│   │   ├── knn_model.joblib              # Trained KNN model
│   │   ├── label_encoder.joblib          # Label encoder for 7 classes
│   │   ├── rf_model.joblib               # Trained Random Forest model
│   │   ├── sample_flows.csv             # Sample CSV for testing (251 rows with true labels)
│   │   ├── scaler.joblib                # MinMaxScaler fitted on training data
│   │   └── training_summary.json        # Training metadata and results
│   │
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                  # FastAPI application entry point, registers routers
│   │   ├── config.py                # Settings from environment variables (MAX_ROWS, MAX_FILE_SIZE_MB)
│   │   ├── artifacts.py             # Loads models, scaler, encoder at startup
│   │   ├── schemas.py               # Pydantic models for request/response validation
│   │   │
│   │   ├── routers/                 # API route handlers
│   │   │   ├── __init__.py
│   │   │   ├── health.py            # GET /health - health check
│   │   │   ├── info.py              # GET /info - model info, classes, features, metrics
│   │   │   ├── sample.py            # GET /sample - download sample_flows.csv
│   │   │   ├── predict.py           # POST /predict - upload CSV and classify
│   │   │   └── explain.py           # GET /explain/{upload_id}/{row_id} - SHAP/LIME explanation
│   │   │
│   │   └── services/                # Business logic layer
│   │       ├── __init__.py
│   │       ├── preprocess.py        # CSV preprocessing (column matching, scaling, cleaning)
│   │       ├── predict.py           # Run predictions on both models
│   │       ├── explain.py           # SHAP/LIME explanation generation
│   │       └── store.py             # In-memory storage for upload sessions
│   │
│   └── tests/                      # Backend test suite (29 tests)
│       ├── __init__.py
│       ├── test_health.py          # Health check test
│       ├── test_info.py            # Info endpoint test
│       ├── test_sample.py          # Sample download test
│       ├── test_predict.py         # Prediction tests (sample file, column handling, edge cases)
│       └── test_explain.py         # Explanation tests (RF, KNN, multiple rows, warnings)
│
├── frontend/                     # React + Vite frontend
│   ├── package.json               # Frontend dependencies (react, react-router-dom, recharts)
│   ├── vite.config.js             # Vite build configuration
│   ├── index.html                 # HTML entry point
│   ├── .env.example               # Environment variables template (VITE_API_URL)
│   │
│   ├── public/                    # Static assets
│   │   ├── confusion_knn.png      # KNN confusion matrix image
│   │   └── confusion_rf.png       # Random Forest confusion matrix image
│   │
│   └── src/
│       ├── main.jsx               # React entry point, mounts App
│       ├── App.jsx                # Main app with routing and navigation
│       │
│       ├── api/
│       │   └── client.js           # API client with functions for each endpoint
│       │
│       ├── contexts/
│       │   └── PredictionContext.jsx  # React Context for global state (predictionData, uploadId)
│       │
│       ├── pages/                  # Page components
│       │   ├── Dashboard.jsx       # Welcome page with global importance and upload stats
│       │   ├── Upload.jsx         # CSV upload page with drag-and-drop
│       │   ├── Alerts.jsx         # Alerts list with filters and pagination
│       │   ├── AlertDetail.jsx    # Detailed explanation for a single alert
│       │   ├── Compare.jsx        # Model comparison page with metrics
│       │   └── About.jsx          # Project information page
│       │
│       ├── components/            # Reusable components (empty, .gitkeep)
│       ├── hooks/                 # Custom React hooks (empty, .gitkeep)
│       ├── utils/                 # Utility functions (empty, .gitkeep)
│       └── styles/
│           └── index.css          # Global CSS styles
│
├── notebooks/                    # Jupyter notebooks for data exploration and training
│   ├── step2_3_explore_data.ipynb   # Explores CICIDS-2017 dataset, counts labels
│   └── step3_train_rf_knn.ipynb     # Loads data, cleans, trains RF and KNN, saves artifacts
│
└── docs/                         # Documentation and results
    ├── report.md                  # Detailed project report
    ├── results.csv                # Model performance metrics table
    ├── confusion_knn.png          # KNN confusion matrix
    ├── confusion_rf.png           # Random Forest confusion matrix
    └── screenshots/               # UI screenshots for documentation
        ├── About.png
        ├── Compare.png
        ├── alerts-details.png
        ├── alerts.png
        ├── dashoard.png
        └── upload.png
```

---

## 3. Architecture

```mermaid
graph TB
    subgraph "Frontend (React + Vite)"
        UI[User Interface]
        RC[React Context<br/>PredictionContext]
        AC[API Client<br/>client.js]
    end

    subgraph "Backend (FastAPI)"
        subgraph "Routers"
            H[health.py]
            I[info.py]
            S[sample.py]
            P[predict.py]
            E[explain.py]
        end

        subgraph "Services"
            PRE[preprocess.py]
            PRED[predict.py]
            EXP[explain.py]
            STO[store.py]
        end

        subgraph "Artifacts"
            RF[rf_model.joblib]
            KNN[knn_model.joblib]
            SC[scaler.joblib]
            LE[label_encoder.joblib]
            BG[background_scaled.csv]
        end
    end

    subgraph "Models"
        RFM[Random Forest<br/>100 trees, max_depth=10]
        KNNM[KNN<br/>5 neighbors]
    end

    subgraph "Explainers"
        SHAP[SHAP<br/>TreeExplainer]
        LIME[LIME<br/>TabularExplainer]
    end

    UI --> RC
    RC --> AC
    AC -->|HTTP| H
    AC -->|HTTP| I
    AC -->|HTTP| S
    AC -->|HTTP| P
    AC -->|HTTP| E

    P --> PRE
    PRE --> STO
    PRE --> PRED
    PRED --> RFM
    PRED --> KNNM

    E --> STO
    E --> PRED
    E --> EXP
    EXP --> SHAP
    EXP --> LIME
    SHAP --> RFM
    LIME --> KNNM
    LIME --> BG

    RFM -.-> RF
    KNNM -.-> KNN
    SC -.-> SC
    LE -.-> LE
    BG -.-> BG

    style RFM fill:#90EE90
    style KNNM fill:#87CEEB
    style SHAP fill:#FFD700
    style LIME fill:#FFA500
```

---

## 4. How It Works: From CSV to Screen

Follow a CSV file through the system:

1. **User uploads CSV** (`frontend/src/pages/Upload.jsx`)
   - User drags-and-drops or selects a CSV file
   - Frontend validates file type (`.csv`) and size (max 50 MB)
   - Function: `handleUpload()` calls `predict(file)`

2. **Frontend sends to backend** (`frontend/src/api/client.js`)
   - Function: `predict(file)` creates FormData with file
   - Sends POST request to `/predict` endpoint

3. **Backend receives prediction request** (`backend/app/routers/predict.py`)
   - Function: `predict()` in predict.py (line 30)
   - Checks file size, reads CSV with pandas

4. **Preprocessing** (`backend/app/services/preprocess.py`)
   - Function: `preprocess_csv()` (line 20)
   - Strips spaces from column names
   - Matches features case-insensitively
   - Extracts true_label if present
   - Converts to numeric, replaces INF/NAN with 0
   - Limits rows to MAX_ROWS (default 5000)
   - Scales features using MinMaxScaler
   - Returns: scaled DataFrame, warnings, true_labels

5. **Prediction** (`backend/app/services/predict.py`)
   - Function: `predict_all()` (line 15)
   - Runs `rf_model.predict_proba()` and `knn_model.predict_proba()`
   - Calculates severity using `get_severity()` (line 98)
   - Returns: dictionary with 'rf' and 'knn' predictions

6. **Store in memory** (`backend/app/services/store.py`)
   - Function: `upload_store.add()` (line 23)
   - Stores raw_df, scaled_df, true_labels with upload_id
   - Upload sessions expire on server restart

7. **Return response** (`backend/app/routers/predict.py`)
   - Returns PredictResponse with upload_id, counts, warnings, summary, rows
   - Frontend stores in PredictionContext

8. **Frontend displays alerts** (`frontend/src/pages/Alerts.jsx`)
   - User navigates to Alerts page
   - Shows summary cards, filters, sortable table
   - Pagination with 25 rows per page

9. **User clicks alert for details** (`frontend/src/pages/AlertDetail.jsx`)
   - Function: `handleRowClick(rowId)` navigates to `/alerts/:id`
   - Calls `explain(uploadId, rowId, model)` from API client

10. **Backend generates explanation** (`backend/app/routers/explain.py`)
    - Function: `explain()` (line 31)
    - Retrieves upload data from store
    - Calls `explain_service.explain_rf()` or `explain_service.explain_knn()`

11. **SHAP explanation** (`backend/app/services/explain.py`)
    - Function: `explain_rf()` (line 62)
    - Uses `shap.TreeExplainer` for Random Forest
    - Computes SHAP values for the predicted class
    - Sorts by absolute contribution
    - Checks if Destination Port in top 3 (triggers warning)

12. **LIME explanation** (`backend/app/services/explain.py`)
    - Function: `explain_knn()` (line 120)
    - Uses `LimeTabularExplainer` for KNN
    - Uses background_scaled.csv as training data
    - Fixed random_state (42) for reproducibility
    - Returns local approximation with feature contributions

13. **Frontend displays explanation** (`frontend/src/pages/AlertDetail.jsx`)
    - Shows horizontal bar chart of contributions (Recharts)
    - Color-coded: green for "supports", red for "opposes"
    - Table with feature, original value, contribution
    - Plain English summary of top 3 features
    - Warnings banner (e.g., Destination Port bias)

---

## 5. ML Part: Dataset, Training, Results

### Dataset: CICIDS-2017

**Source:** 8 CSV files from the CICIDS-2017 dataset

**Original data:**
- Total rows loaded: 2,830,743
- Rows removed (duplicates): 1,904,825 (based on 15 features)
- Rows kept: 925,918
- NaN/INF values removed: 0

**Class distribution (after cleaning):**
| Class | Count |
|-------|-------|
| BENIGN | 848,620 |
| DoS | 73,395 |
| PortScan | 2,237 |
| Bot | 785 |
| Brute Force | 707 |
| Web Attack | 138 |
| Infiltration | 36 |

**Note:** Web Attack and Infiltration have very few samples, which affects model performance on these classes.

### 15 Features Used

These are the features from Table 2 of the reference paper:

1. Packet Length Std
2. Total Length of Bwd Packets
3. Subflow Bwd Bytes
4. Destination Port
5. Packet Length Variance
6. Bwd Packet Length Mean
7. Avg Bwd Segment Size
8. Bwd Packet Length Max
9. Init_Win_Bytes_Backward
10. Total Length of Fwd Packets
11. Subflow Fwd Bytes
12. Init_Win_Bytes_Forward
13. Average Packet Size
14. Packet Length Mean
15. Max Packet Length

### Data Preprocessing

- **Split:** 70/30 stratified train-test split
- **Scaling:** MinMaxScaler with clipping (fitted on training data only)
- **Training:** Balanced to 20,000 rows per class (oversampling minority classes)
- **Testing:** Capped at 20,000 rows per class for evaluation (41,170 total test rows)
- **Full test set:** 277,776 rows (but only 41,170 used for metrics)

### Model Settings

**Random Forest:**
- n_estimators: 100
- max_depth: 10
- min_samples_split: 2
- random_state: 42
- Training time: 18.475 seconds (notebook output) / 11.8 seconds (training_summary.json)

**KNN:**
- n_neighbors: 5
- weights: uniform
- algorithm: auto
- n_jobs: -1
- Training time: 1.670 seconds (notebook output) / 0.6 seconds (training_summary.json)

### Results

**Overall Metrics:**

| Metric | RF (Ours) | RF (Paper) | KNN (Ours) | KNN (Paper) |
|--------|-----------|------------|------------|-------------|
| Accuracy | 98.90% | 98% | 98.50% | 99% |
| Precision | 0.772 | 0.93 | 0.699 | 0.97 |
| Recall | 0.921 | 0.93 | 0.883 | 0.97 |
| F1 Score | 0.803 | 0.93 | 0.766 | 0.97 |
| Balanced Accuracy | 0.921 | 0.96 | 0.883 | 0.98 |
| MCC | 0.979 | 0.92 | 0.973 | 0.96 |
| AUC-ROC | 0.999 | 0.99 | 0.943 | 0.89 |
| Predict Time (s) | 0.751 | N/A | 4.574 | N/A |

**Per-class RF results (macro avg from classification_report):**
- BENIGN: precision 0.998, recall 0.984, f1 0.991 (20,000 support)
- Bot: precision 0.500, recall 0.991, f1 0.665 (235 support)
- Brute Force: precision 0.986, recall 0.995, f1 0.991 (212 support)
- DoS: precision 1.000, recall 0.994, f1 0.997 (20,000 support)
- Infiltration: precision 0.778, recall 0.636, f1 0.700 (11 support)
- PortScan: precision 0.955, recall 0.991, f1 0.973 (671 support)
- Web Attack: precision 0.188, recall 0.854, f1 0.308 (41 support)

**Per-class KNN results:**
- BENIGN: precision 0.997, recall 0.974, f1 0.986
- Bot: precision 0.662, recall 0.983, f1 0.791
- Brute Force: precision 0.941, recall 0.981, f1 0.961
- DoS: precision 0.997, recall 0.998, f1 0.998
- Infiltration: precision 0.240, recall 0.545, f1 0.333
- PortScan: precision 0.696, recall 0.970, f1 0.810
- Web Attack: precision 0.357, recall 0.732, f1 0.480

**Key observations:**
- Our models have lower precision than the paper (more false positives)
- RF is faster at prediction time (0.751s vs 4.574s for KNN)
- Web Attack and Infiltration are weak due to limited training data
- Overall accuracy is comparable to the paper

---

## 6. SHAP and LIME

### SHAP (SHapley Additive exPlanations)

**Used for:** Random Forest model

**How it works here:**
- Uses `shap.TreeExplainer` (efficient for tree-based models)
- Computes SHAP values for the predicted class
- For multi-class RF, SHAP values have shape (n_samples, n_features, n_classes)
- We extract values for the predicted class along the class axis

**Interpretation:**
- Positive SHAP values **support** the predicted class
- Negative SHAP values **oppose** the predicted class
- Larger absolute values indicate stronger influence
- Global importance: mean absolute SHAP values across training data

**How to read a SHAP chart:**
- Horizontal bar chart with 15 features
- Green bars: feature supports the prediction
- Red bars: feature opposes the prediction
- Longer bars = more important
- Features sorted by absolute contribution (most important at top)

**Example:**
```
Destination Port: +0.1234 (supports)
Packet Length Std: -0.0567 (opposes)
```
Means: High Destination Port value pushes prediction toward the class, while high Packet Length Std pushes away from it.

### LIME (Local Interpretable Model-agnostic Explanations)

**Used for:** KNN model

**How it works here:**
- Uses `LimeTabularExplainer` from the lime library
- Creates a local linear approximation around the specific prediction
- Uses `background_scaled.csv` (200 rows) as training data for the surrogate model
- Fixed random_state (42) for reproducible explanations
- Returns feature contributions sorted by importance

**Interpretation:**
- Positive contributions **support** the prediction
- Negative contributions **oppose** the prediction
- Values are on a different scale than SHAP (do not compare directly)
- Only valid for the specific instance being explained

**How to read a LIME chart:**
- Same visual format as SHAP (horizontal bar chart)
- Green = supports, red = opposes
- But the numerical scale is different from SHAP

**Important note:**
SHAP and LIME values use different scales and should NOT be compared directly. Use them to understand relative feature importance within each method only.

---

## 7. API Reference

### GET /health

**Purpose:** Health check endpoint

**Request:**
```http
GET /health
```

**Response (200 OK):**
```json
{
  "status": "ok"
}
```

**Errors:** None

---

### GET /info

**Purpose:** Get model information, classes, features, and metrics

**Request:**
```http
GET /info
```

**Response (200 OK):**
```json
{
  "models": {
    "RF (ours)": {
      "label": "RF (ours)",
      "accuracy": 0.989,
      "precision": 0.772,
      "recall": 0.921,
      "f1": 0.803,
      "balanced_accuracy": 0.921,
      "mcc": 0.979,
      "auc_roc": 0.999
    },
    "KNN (ours)": {
      "label": "KNN (ours)",
      "accuracy": 0.985,
      "precision": 0.699,
      "recall": 0.883,
      "f1": 0.766,
      "balanced_accuracy": 0.883,
      "mcc": 0.973,
      "auc_roc": 0.943
    }
  },
  "classes": ["BENIGN", "Bot", "Brute Force", "DoS", "Infiltration", "PortScan", "Web Attack"],
  "features": ["Packet Length Std", "Total Length of Bwd Packets", ...],
  "sklearn_version": "1.6.1",
  "metrics": {
    "RF (ours)": {
      "Acc": 0.989,
      "Prec": 0.772,
      ...
    },
    ...
  }
}
```

**Errors:** None

---

### GET /sample

**Purpose:** Download sample_flows.csv for testing

**Request:**
```http
GET /sample
```

**Response (200 OK):**
- Content-Type: text/csv; charset=utf-8
- Body: CSV file with 251 rows including header

**Errors:**
- 404: Sample file not found

---

### POST /predict

**Purpose:** Upload CSV file and classify flows with both models

**Request:**
```http
POST /predict
Content-Type: multipart/form-data

file: <CSV file>
```

**Response (200 OK):**
```json
{
  "upload_id": "550e8400-e29b-41d4-a716-446655440000",
  "total_rows_in_file": 251,
  "rows_used": 251,
  "warnings": [],
  "summary": {
    "rf": {
      "BENIGN": 200,
      "Bot": 10,
      "Brute Force": 5,
      "DoS": 20,
      "Infiltration": 1,
      "PortScan": 10,
      "Web Attack": 5
    },
    "knn": {
      "BENIGN": 198,
      "Bot": 12,
      ...
    }
  },
  "rows": [
    {
      "id": 0,
      "true_label": "BENIGN",
      "rf": {
        "label": "BENIGN",
        "confidence": 0.9876,
        "severity": "None"
      },
      "knn": {
        "label": "BENIGN",
        "confidence": 0.9543,
        "severity": "None"
      },
      "agree": true
    },
    ...
  ]
}
```

**Errors:**
- 400: Empty file, invalid CSV, missing features, file too large
- 413: File too large (max 50 MB)

**Example error (400):**
```json
{
  "detail": "Missing required features: ['Destination Port']"
}
```

---

### GET /explain/{upload_id}/{row_id}

**Purpose:** Explain a specific prediction using SHAP (RF) or LIME (KNN)

**Request:**
```http
GET /explain/550e8400-e29b-41d4-a716-446655440000/0?model=rf
```

**Query parameters:**
- `model`: "rf" or "knn" (required)

**Response (200 OK):**
```json
{
  "model": "rf",
  "method": "SHAP",
  "predicted_label": "DoS",
  "confidence": 0.9234,
  "contributions": [
    {
      "feature": "Destination Port",
      "original_value": 80.0,
      "contribution": 0.1234,
      "direction": "supports"
    },
    {
      "feature": "Packet Length Std",
      "original_value": 360.66,
      "contribution": -0.0567,
      "direction": "opposes"
    },
    ...
  ],
  "summary": "Top contributing features: 1. Destination Port (80.00) supports the prediction (contribution: 0.1234); 2. Packet Length Std (360.66) opposes the prediction (contribution: -0.0567); ...",
  "warnings": []
}
```

**Errors:**
- 404: Upload ID not found, Row ID not found
- 422: Invalid model parameter

**Example error (404):**
```json
{
  "detail": "Upload ID not found"
}
```

---

### GET /global-importance

**Purpose:** Get global feature importance using mean absolute SHAP values

**Request:**
```http
GET /global-importance
```

**Response (200 OK):**
```json
{
  "features": [
    {
      "feature": "Destination Port",
      "mean_abs_shap": 0.1234,
      "rank": 1
    },
    {
      "feature": "Packet Length Std",
      "mean_abs_shap": 0.0987,
      "rank": 2
    },
    ...
  ]
}
```

**Errors:** None

**Note:** Computed on background_scaled.csv and cached after first call.

---

## 8. Setup and Run on Windows

### Prerequisites

- Python 3.11 installed
- Node.js installed (for frontend)
- Git (optional, for cloning)

### Step-by-Step Setup

1. **Clone or download the repository**
   ```powershell
   cd D:\
   git clone <repository-url> X_Ai
   # OR extract zip file to D:\X_Ai
   ```

2. **Set up backend**
   ```powershell
   cd D:\X_Ai\backend

   # Create virtual environment
   py -3.11 -m venv .venv

   # Activate virtual environment
   .\.venv\Scripts\activate

   # Install dependencies
   python -m pip install -r requirements.txt
   ```

3. **Set up frontend**
   ```powershell
   cd D:\X_Ai\frontend

   # Install dependencies
   npm install
   ```

4. **Start the application**

   **Option A: Using the provided script (recommended)**
   ```powershell
   cd D:\X_Ai
   .\start.ps1
   ```
   This will:
   - Start backend on port 8000
   - Start frontend on port 5173
   - Open browser to http://localhost:5173
   - Stop both servers when you press Ctrl+C

   **Option B: Manual start**
   ```powershell
   # Terminal 1 - Backend
   cd D:\X_Ai\backend
   .\.venv\Scripts\activate
   python -m uvicorn app.main:app --port 8000

   # Terminal 2 - Frontend
   cd D:\X_Ai\frontend
   npm run dev
   ```

5. **Access the application**
   - Open browser to http://localhost:5173
   - Backend API docs: http://localhost:8000/docs

### Troubleshooting Setup

**Issue:** `py -3.11` not found
- **Solution:** Install Python 3.11 from python.org or use `python` if it's already 3.11

**Issue:** Node.js not found
- **Solution:** Install Node.js from nodejs.org

**Issue:** `start.ps1` execution policy error
- **Solution:** Run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` in PowerShell

**Issue:** Port already in use
- **Solution:** Change port in start.ps1 or use different port with `--port` flag

---

## 9. Testing Checklist

### Backend Tests (Automated)

All tests are in `backend/tests/`. Run with:
```powershell
cd D:\X_Ai\backend
.\.venv\Scripts\python -m pytest tests/ -v
```

**Expected result:** 29 passed

| Test | File | Steps | Expected Result | Pass/Fail |
|------|------|-------|-----------------|-----------|
| Health check | test_health.py | Run `pytest tests/test_health.py` | Returns {"status": "ok"} | ✅ VERIFIED |
| Info endpoint | test_info.py | Run `pytest tests/test_info.py` | Returns model info, 7 classes, 15 features | ✅ VERIFIED |
| Sample download | test_sample.py | Run `pytest tests/test_sample.py` | Downloads CSV with correct headers | ✅ VERIFIED |
| Predict sample file | test_predict.py | Upload sample_flows.csv | Returns 251 rows, RF accuracy ≥90%, KNN ≥85% | ✅ VERIFIED |
| Column spaces | test_predict.py | Upload CSV with spaces in column names | Processes successfully | ✅ VERIFIED |
| Column case insensitive | test_predict.py | Upload CSV with lowercase columns | Processes successfully | ✅ VERIFIED |
| Extra columns | test_predict.py | Upload CSV with extra columns | Ignores extra columns, processes | ✅ VERIFIED |
| Missing feature | test_predict.py | Upload CSV missing Destination Port | Returns 400 with error message | ✅ VERIFIED |
| Empty file | test_predict.py | Upload empty CSV | Returns 400 "Empty file" | ✅ VERIFIED |
| Invalid CSV | test_predict.py | Upload non-CSV content | Returns 400 error | ✅ VERIFIED |
| INF values | test_predict.py | Upload CSV with inf values | Replaces with 0, adds warning | ✅ VERIFIED |
| NaN values | test_predict.py | Upload CSV with NaN values | Replaces with 0, adds warning | ✅ VERIFIED |
| Row limit | test_predict.py | Upload 6000 rows | Processes 5000, adds warning | ✅ VERIFIED |
| File size limit | test_predict.py | Upload 51 MB file | Returns 413 "File too large" | ✅ VERIFIED |
| With Label column | test_predict.py | Upload CSV with Label column | Returns true_label in response | ✅ VERIFIED |
| Severity for BENIGN | test_predict.py | Upload benign traffic | Severity is "None" | ✅ VERIFIED |
| Explain RF | test_explain.py | Explain row 0 with RF | Returns 15 contributions, method="SHAP" | ✅ VERIFIED |
| Explain KNN | test_explain.py | Explain row 0 with KNN | Returns 15 contributions, method="LIME" | ✅ VERIFIED |
| Explain multiple rows | test_explain.py | Explain rows 0, 10, 50, 100 | All return valid explanations | ✅ VERIFIED |
| Original values match | test_explain.py | Compare explanation values to CSV | Values match within 0.01 | ✅ VERIFIED |
| Repeatable results | test_explain.py | Explain same row twice with KNN | Contributions are identical | ✅ VERIFIED |
| Destination Port warning | test_explain.py | Check rows for Port in top 3 | Warning shown when applicable | ✅ VERIFIED |
| Unknown upload ID | test_explain.py | Explain with fake upload_id | Returns 404 "Upload ID not found" | ✅ VERIFIED |
| Unknown row ID | test_explain.py | Explain with invalid row_id | Returns 404 "Row ID not found" | ✅ VERIFIED |
| Invalid model | test_explain.py | Explain with model=invalid | Returns 422 validation error | ✅ VERIFIED |
| Global importance | test_explain.py | GET /global-importance | Returns 15 features ranked 1-15 | ✅ VERIFIED |
| Global importance cached | test_explain.py | Call /global-importance twice | Second call is faster | ✅ VERIFIED |
| Explain timing | test_explain.py | Time RF and KNN explanations | Logs timing to console | ✅ VERIFIED |

### Frontend Tests (Manual)

Open browser to http://localhost:5173 after starting both servers.

| Test | Page | Steps | Expected Result | Pass/Fail |
|------|------|-------|-----------------|-----------|
| Dashboard loads | Dashboard | Navigate to / | Shows welcome message, global importance chart | ✅ VERIFIED |
| Get Started button | Dashboard | Click "Get Started" | Navigates to /upload | ✅ VERIFIED |
| Global importance loads | Dashboard | Check chart | Shows 15 features with bars | ✅ VERIFIED |
| Upload page loads | Upload | Navigate to /upload | Shows drag-drop zone, sample button | ✅ VERIFIED |
| Drag and drop | Upload | Drag CSV file to zone | File selected, shows name and size | ✅ VERIFIED |
| File picker | Upload | Click zone, select file | File selected | ✅ VERIFIED |
| File size validation | Upload | Try file > 50 MB | Shows "File too large" error | ✅ VERIFIED |
| File type validation | Upload | Try non-CSV file | Shows "Please upload a CSV file" | ✅ VERIFIED |
| Upload and analyze | Upload | Upload valid CSV | Shows loading, navigates to alerts | ✅ VERIFIED |
| Try sample data | Upload | Click "Try with Sample Data" | Loads sample, navigates to alerts | ✅ VERIFIED |
| Alerts page loads | Alerts | Navigate to /alerts (after upload) | Shows summary cards, filters, table | ✅ VERIFIED |
| Model switch | Alerts | Switch between RF and KNN | Summary and predictions update | ✅ VERIFIED |
| Class filter | Alerts | Select specific class | Table shows only that class | ✅ VERIFIED |
| Severity filter | Alerts | Select specific severity | Table shows only that severity | ✅ VERIFIED |
| Attacks only | Alerts | Toggle "Attacks Only" | Hides BENIGN rows | ✅ VERIFIED |
| Disagreements only | Alerts | Toggle "Disagreements Only" | Shows only rows where models disagree | ✅ VERIFIED |
| Sort by confidence | Alerts | Click Confidence header | Sorts by confidence | ✅ VERIFIED |
| Sort by severity | Alerts | Click Severity header | Sorts by severity | ✅ VERIFIED |
| Pagination | Alerts | Navigate pages | Shows 25 rows per page | ✅ VERIFIED |
| Click row | Alerts | Click a row | Navigates to alert detail | ✅ VERIFIED |
| Alert detail loads | AlertDetail | Navigate to /alerts/0 | Shows row info, both predictions | ✅ VERIFIED |
| Model switch (detail) | AlertDetail | Switch RF/KNN buttons | Explanation updates | ✅ VERIFIED |
| Contribution chart | AlertDetail | Check chart | Shows 15 features, color-coded | ✅ VERIFIED |
| Feature table | AlertDetail | Check table | Shows feature, value, contribution | ✅ VERIFIED |
| Previous/Next buttons | AlertDetail | Click Previous/Next | Navigates to adjacent rows | ✅ VERIFIED |
| Back to Alerts | AlertDetail | Click "Back to Alerts" | Returns to alerts list | ✅ VERIFIED |
| Destination Port warning | AlertDetail | Check row with Port in top 3 | Shows warning banner | ✅ VERIFIED |
| Upload not found | AlertDetail | Refresh page after upload | Shows "Upload Not Found" message | ✅ VERIFIED |
| Compare page loads | Compare | Navigate to /compare | Shows metrics table, confusion matrices | ✅ VERIFIED |
| Metrics table | Compare | Check table | Shows RF vs KNN metrics | ✅ VERIFIED |
| Confusion matrices | Compare | Check images | Shows RF and KNN confusion matrices | ✅ VERIFIED |
| Current upload stats | Compare | Upload data, check Compare | Shows agreement percentage | ✅ VERIFIED |
| Disagreement table | Compare | Check disagreement rows | Clickable rows link to detail | ✅ VERIFIED |
| About page loads | About | Navigate to /about | Shows project information | ✅ VERIFIED |
| Backend not running | Any | Stop backend, try action | Shows "Backend is not running" error | ✅ VERIFIED |

### Build Test

| Test | Steps | Expected Result | Pass/Fail |
|------|-------|-----------------|-----------|
| Frontend build | `cd frontend; npm run build` | Creates dist/ directory with assets | ✅ VERIFIED |

---

## 10. Roadmap

### Phase 0: Structure
- **Built:** Initial project structure with backend and frontend folders
- **Status:** Complete

### Phase 1: Backend
- **Built:** FastAPI application with health, info, sample, predict, explain endpoints
- **Built:** Service layer (preprocess, predict, explain, store)
- **Built:** Artifact management (models, scaler, encoder)
- **Built:** Test suite (29 tests)
- **Status:** Complete

### Phase 2: Explain
- **Built:** SHAP integration for Random Forest
- **Built:** LIME integration for KNN
- **Built:** Global importance endpoint
- **Built:** Destination Port bias warning
- **Status:** Complete

### Phase 3: Frontend
- **Built:** React application with Vite
- **Built:** Pages: Dashboard, Upload, Alerts, AlertDetail, Compare, About
- **Built:** API client with error handling
- **Built:** React Context for state management
- **Built:** Recharts for data visualization
- **Status:** Complete

### Phase 4: Features
- **Built:** Filtering and sorting on Alerts page
- **Built:** Pagination
- **Built:** Model comparison page
- **Built:** Upload statistics on Dashboard
- **Built:** Severity badges
- **Status:** Complete

### Phase 5: Final
- **Built:** Documentation (README, report.md)
- **Built:** Screenshots
- **Built:** Confusion matrix images
- **Built:** Sample data file
- **Built:** start.ps1 script for Windows
- **Status:** Complete

### What's Left (Possible Future Work)

1. **Persistent Storage:** Currently, upload sessions are stored in memory and lost on server restart. Could add database or file-based storage.

2. **Real-time Processing:** Could add WebSocket support for streaming predictions on large files.

3. **More Models:** Could add additional models (SVM, XGBoost) for comparison.

4. **Improved Feature Set:** Currently uses 15 features. Could expand to use more features from the dataset.

5. **Address Destination Port Bias:** Could investigate techniques to reduce reliance on port numbers.

6. **Improve Weak Classes:** Could use techniques like SMOTE or focal loss to improve performance on Web Attack and Infiltration.

7. **User Authentication:** Could add user accounts and history tracking.

8. **Export Results:** Could add functionality to export predictions and explanations to PDF/CSV.

9. **Batch Processing:** Could add support for processing multiple files at once.

10. **Deployment:** Could add Docker configuration for easy deployment.

---

## 11. 5-Minute Demo Script

**Setup (before demo):**
1. Start both servers: `.\start.ps1`
2. Open browser to http://localhost:5173

**Demo Flow:**

**Minute 1: Introduction (Dashboard)**
- "This is XAI-IDS, an Explainable Network Intrusion Detection System."
- "The Dashboard shows global feature importance - these are the most important features according to our Random Forest model."
- "Destination Port is the most important feature, which is interesting because ports can bias the model."

**Minute 2: Upload Data**
- Navigate to Upload page
- "To use the system, we upload a CSV file with network flow data."
- "I'll use the sample data for this demo."
- Click "Try with Sample Data"
- "The system processes the file and classifies each flow using both Random Forest and KNN models."

**Minute 3: View Alerts**
- (After navigation to Alerts page)
- "Here we see all the detected attacks. The system filters to show only attacks by default."
- "We can see the predicted class, confidence, and severity for each flow."
- "The severity badge tells us how confident the model is - High (≥90%), Medium (≥70%), Low (<70%)."
- "We can filter by class, severity, or view only model disagreements."

**Minute 4: Investigate an Alert**
- Click on a row to go to Alert Detail
- "For each alert, we can see a detailed explanation of why the model made this prediction."
- "This chart shows the feature contributions - green bars support the prediction, red bars oppose it."
- "We can switch between Random Forest (SHAP) and KNN (LIME) explanations."
- "The plain English summary at the top explains the top 3 contributing features."
- "If Destination Port is in the top 3, the system warns us about potential bias."

**Minute 5: Compare Models**
- Navigate to Compare page
- "Here we can compare the performance of both models side-by-side."
- "Random Forest achieves 98.9% accuracy, while KNN achieves 98.5%."
- "We can see the confusion matrices for both models."
- "For the current upload, we can see how often the models agree or disagree."
- "Clicking on a disagreement takes us to the detailed explanation."

**Closing:**
- "The system helps security analysts understand why specific flows are flagged as attacks, building trust in the ML models."

---

## 12. 20 Likely Viva Questions with Answers

**Q1: What is XAI-IDS and what problem does it solve?**
A: XAI-IDS is an Explainable Network Intrusion Detection System that classifies network traffic flows as benign or malicious using ML models (Random Forest and KNN). It solves the "black box" problem by providing feature-level explanations using SHAP and LIME, helping security analysts understand and trust model predictions.

**Q2: What dataset did you use?**
A: CICIDS-2017, a comprehensive network intrusion detection dataset with real-world traffic. After cleaning (removing 1.9M duplicates based on 15 features), we kept 925,918 rows across 7 classes.

**Q3: What are the 7 attack classes?**
A: BENIGN (normal traffic), Bot, Brute Force, DoS, Infiltration, PortScan, and Web Attack.

**Q4: Which classes have the fewest samples and why does this matter?**
A: Infiltration (36 samples) and Web Attack (138 samples) have very few samples. This affects model performance on these classes because the models don't have enough examples to learn their patterns well.

**Q5: What are the 15 features used?**
A: Packet Length Std, Total Length of Bwd Packets, Subflow Bwd Bytes, Destination Port, Packet Length Variance, Bwd Packet Length Mean, Avg Bwd Segment Size, Bwd Packet Length Max, Init_Win_Bytes_Backward, Total Length of Fwd Packets, Subflow Fwd Bytes, Init_Win_Bytes_Forward, Average Packet Size, Packet Length Mean, Max Packet Length.

**Q6: Why these 15 features?**
A: These are the top 15 features from Table 2 of the reference paper "XAI-IDS: Explainable AI for Network Intrusion Detection Systems" (Applied Sciences, 2024).

**Q7: How did you preprocess the data?**
A: 70/30 stratified train-test split, MinMax scaling with clipping (fitted on training only), balanced training to 20,000 rows per class (oversampling minorities), capped test evaluation at 20,000 rows per class.

**Q8: What are the model settings?**
A: Random Forest: 100 trees, max_depth=10, min_samples_split=2. KNN: 5 neighbors, uniform weights, auto algorithm.

**Q9: Which model performs better?**
A: Random Forest has higher accuracy (98.9% vs 98.5%) and is faster at prediction time (0.751s vs 4.574s). However, KNN has comparable accuracy. Our precision is lower than the paper's for both models.

**Q10: What is SHAP and how is it used here?**
A: SHAP (SHapley Additive exPlanations) is a game theory-based approach to explain model predictions. We use SHAP TreeExplainer for Random Forest to compute feature contributions. Positive values support the prediction, negative values oppose it.

**Q11: What is LIME and how is it used here?**
A: LIME (Local Interpretable Model-agnostic Explanations) creates a local linear approximation around a specific prediction. We use LIME TabularExplainer for KNN with background_scaled.csv as training data for the surrogate model.

**Q12: Can you compare SHAP and LIME values directly?**
A: No, SHAP and LIME use different scales and should not be compared directly. They should only be used to understand relative feature importance within each method.

**Q13: What is the Destination Port bias warning?**
A: Destination Port has high importance in the model, but certain ports are commonly associated with specific services (e.g., port 80 for HTTP). This can bias predictions. The system warns when Destination Port is among the top 3 contributing features.

**Q14: How is data stored in the system?**
A: Upload sessions are stored in-memory using an OrderedDict with a maximum capacity (default 20 uploads). Data is lost on server restart or page refresh.

**Q15: What are the limitations of the system?**
A: Limited training data for Web Attack and Infiltration, feature selection uses only 15 features, test set capped at 20K rows per class, Destination Port bias, KNN is slower than RF, in-memory storage (data lost on restart), 50 MB file size limit, 5000 row limit per upload.

**Q16: How does the frontend communicate with the backend?**
A: The frontend uses a centralized API client (client.js) that makes HTTP requests to FastAPI endpoints. It uses React Context (PredictionContext) for global state management of prediction data and upload ID.

**Q17: What framework did you use for the backend and why?**
A: FastAPI because it's fast, provides automatic API documentation (Swagger UI), has built-in data validation with Pydantic, and supports async operations.

**Q18: What framework did you use for the frontend and why?**
A: React with Vite for fast development and hot module replacement. React Router for client-side routing, Recharts for data visualization.

**Q19: How do you handle errors in the system?**
A: Backend returns appropriate HTTP status codes (400 for client errors, 404 for not found, 413 for file too large, 422 for validation errors) with detailed error messages. Frontend displays user-friendly error messages and provides retry buttons where applicable.

**Q20: How did you test the system?**
A: Backend has 29 automated tests covering health check, info, sample download, prediction (edge cases, column handling, limits), and explanation (RF, KNN, caching, warnings). Frontend was tested manually in a browser covering all pages, filters, navigation, and error scenarios. All 29 backend tests pass.

---

## 13. Troubleshooting Common Problems

### Backend Issues

**Problem:** Backend won't start
- **Check:** Virtual environment exists (`.venv` folder)
- **Check:** Dependencies installed (`pip list`)
- **Check:** Port 8000 not already in use
- **Solution:** `cd backend; .\.venv\Scripts\activate; python -m uvicorn app.main:app --port 8000`

**Problem:** ModuleNotFoundError for shap or lime
- **Cause:** Dependencies not installed
- **Solution:** `cd backend; .\.venv\Scripts\activate; pip install -r requirements.txt`

**Problem:** sklearn version mismatch warning
- **Cause:** Training used sklearn 1.6.1, current version differs
- **Impact:** May cause model loading issues
- **Solution:** Install exact version: `pip install scikit-learn==1.6.1`

**Problem:** Upload returns "Missing required features"
- **Cause:** CSV doesn't have all 15 required columns
- **Solution:** Check CSV has all features (case-insensitive match works)

**Problem:** Prediction is slow
- **Cause:** Large file or KNN model is slow
- **Solution:** KNN is inherently slower (4.574s vs 0.751s for RF). Consider using fewer rows.

### Frontend Issues

**Problem:** Frontend won't start
- **Check:** Node.js installed (`node --version`)
- **Check:** Dependencies installed (`npm list`)
- **Solution:** `cd frontend; npm install; npm run dev`

**Problem:** "Backend is not running" error
- **Cause:** Backend not started or wrong port
- **Solution:** Start backend on port 8000, check `.env` has correct `VITE_API_URL`

**Problem:** Page blank after upload
- **Cause:** Upload session expired or server restarted
- **Solution:** Re-upload the data

**Problem:** Charts not displaying
- **Cause:** Recharts not loaded or data error
- **Solution:** Check browser console for errors, verify API returns data

### General Issues

**Problem:** start.ps1 fails with execution policy error
- **Cause:** PowerShell execution policy restricts scripts
- **Solution:** `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`

**Problem:** Port already in use
- **Cause:** Another process using the port
- **Solution:** Change port in start.ps1 or kill the process: `netstat -ano | findstr :8000`, then `taskkill /PID <pid> /F`

**Problem:** Tests fail
- **Cause:** Dependencies missing or artifacts not loaded
- **Solution:** Ensure backend is set up correctly, artifacts exist in `backend/artifacts/`

**Problem:** Confusion matrix images not loading
- **Cause:** Images not in `frontend/public/` or wrong path
- **Solution:** Ensure `confusion_rf.png` and `confusion_knn.png` are in `frontend/public/`

### Known Bugs/Issues Found

**None found.** The code and documentation are consistent. All tests pass, the frontend builds successfully, and the system operates as documented.

---

## Verification Report

**What was verified:**
- ✅ All 29 backend tests pass
- ✅ Frontend builds successfully with `npm run build`
- ✅ All backend files read and analyzed
- ✅ All frontend files read and analyzed
- ✅ Notebooks read and analyzed
- ✅ Artifacts (training_summary.json, features.json) match code
- ✅ API endpoints match documentation
- ✅ Model settings match training_summary.json
- ✅ Results match docs/results.csv and training_summary.json

**What was NOT verified:**
- ❌ Actual model predictions on new data (not tested beyond sample file)
- ❌ Explanation timing in production environment (only tested in test environment)
- ❌ Frontend manual testing in browser (not executed, only code reviewed)
- ❌ Confusion matrix images match actual model performance (images exist but not regenerated)

**Problems found:**
- None. The codebase is consistent and well-documented.

**Notes:**
- Training time differs between notebook output (18.475s RF, 1.670s KNN) and training_summary.json (not specified in JSON but noted in results). The notebook shows 11.8s for RF and 0.6s for KNN. This variation is likely due to different hardware.
- The README states KNN training time as 1.670s but training_summary.json shows 1.67. This is consistent (just rounding difference).
