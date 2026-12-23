# XAI-IDS

Explainable Network Intrusion Detection System - A web application for classifying network flows with model explanations using SHAP and LIME.

## Project Overview

XAI-IDS is an Explainable Network Intrusion Detection System that allows users to:
- Upload CSV files containing network flow data
- Classify flows using trained Random Forest and KNN models
- View explanations for alerts using SHAP (for Random Forest) and LIME (for KNN)
- Compare model performance and analyze model disagreements

## Features

- **Multi-Model Classification**: Random Forest and KNN models trained on CICIDS-2017 dataset
- **Explainable AI**: SHAP for global and local explanations (RF), LIME for local explanations (KNN)
- **Interactive Dashboard**: Real-time visualization of predictions and feature importance
- **Model Comparison**: Side-by-side metrics and confusion matrices
- **Alert Investigation**: Detailed feature-level explanations for each prediction
- **Filtering & Sorting**: Filter by class, severity, attacks only, and model disagreements
- **Sample Data**: Built-in sample dataset for quick testing

## Tech Stack

- **Backend**: Python 3.11 + FastAPI
- **Frontend**: React + Vite (JavaScript)
- **Charts**: Recharts
- **Models**: Random Forest, KNN (scikit-learn)
- **Explainability**: SHAP, LIME

## Folder Structure

```
xai-ids/
  README.md
  .gitignore
  .editorconfig
  notebooks/                    # Jupyter notebooks for data exploration and training
  docs/                         # Results and confusion matrix images
  backend/
    requirements.txt            # Production dependencies
    requirements-dev.txt        # Development dependencies
    .env.example                # Environment variables template
    artifacts/                  # Trained models and data files
    app/
      __init__.py
      main.py                   # FastAPI application entry point
      config.py                 # Configuration settings
      artifacts.py              # Artifact management
      schemas.py                # Pydantic schemas
      routers/
        __init__.py
        health.py               # Health check endpoint
        info.py                 # Information endpoint
        predict.py              # Prediction endpoint
        explain.py              # Explanation endpoint
      services/
        __init__.py
        preprocess.py           # Data preprocessing
        predict.py              # Prediction service
        explain.py              # Explanation service
        store.py                # Storage service
    tests/
      __init__.py
      test_health.py            # Health check tests
  frontend/
    package.json                # Frontend dependencies
    vite.config.js              # Vite configuration
    index.html                  # HTML entry point
    .env.example                # Environment variables template
    src/
      main.jsx                  # React entry point
      App.jsx                   # Main app with routing
      api/
        client.js               # API client
      components/               # Reusable components
      pages/
        Upload.jsx              # CSV upload page
        Alerts.jsx              # Alerts list page
        AlertDetail.jsx         # Alert detail page (route: /alerts/:id)
        Compare.jsx             # Model comparison page
        Dashboard.jsx            # Dashboard page
        About.jsx               # About page
      hooks/                    # Custom React hooks
      utils/                    # Utility functions
      styles/
        index.css               # Global styles
```

## Running the Project

### Quick Start (Windows)

Use the provided PowerShell script to start both servers:

```powershell
.\start.ps1
```

This will:
1. Start the backend on port 8000
2. Start the frontend on port 5173
3. Open your browser to http://localhost:5173
4. Stop both servers when you press Ctrl+C

**Prerequisites:**
- Python 3.11 installed
- Node.js installed
- Backend virtual environment already created (see setup below)

### Manual Setup (Windows)

**First-time setup:**

```powershell
# From the backend directory
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt

# From the frontend directory
cd ..\frontend
npm install
```

**Starting the servers manually:**

**Backend:**
```powershell
cd backend
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

**Frontend:**
```powershell
cd frontend
npm run dev
```

### Backend (Unix/Mac)

**Requires Python 3.11**

From the `backend` directory:

```bash
# Create virtual environment with Python 3.11
python3.11 -m venv .venv

# Activate virtual environment
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Optional: Set environment variables (see .env.example)
# Example:
# ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
# MAX_ROWS=5000
# MAX_FILE_SIZE_MB=50

# Run development server
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

API documentation (Swagger UI) is available at `http://localhost:8000/docs`

### API Endpoints

- `GET /health` - Health check endpoint
- `GET /info` - Model information, classes, features, and metrics
- `GET /sample` - Download sample_flows.csv
- `POST /predict` - Upload CSV file and classify flows with both models
  - Form field: `file` (CSV upload)
  - Returns: upload_id, row counts, warnings, class summaries, and predictions
  - Max file size: 50 MB
  - Max rows processed: 5000 (configurable via MAX_ROWS env var)
- `GET /explain/{upload_id}/{row_id}?model=rf|knn` - Explain a specific prediction
  - `upload_id`: ID from /predict response
  - `row_id`: Row index (0-based) from uploaded file
  - `model`: "rf" for Random Forest (SHAP) or "knn" for KNN (LIME)
  - Returns: model, method, predicted_label, confidence, feature contributions (15 features with original values, contributions, and directions), summary of top 3, and warnings
  - Warns if Destination Port is among top 3 features
- `GET /global-importance` - Global feature importance using mean absolute SHAP values
  - Returns: ranked list of features with mean absolute SHAP values (computed on background_scaled.csv, cached)

### Frontend

**Requires Node.js and npm**

From the `frontend` directory:

```bash
# Install dependencies
npm install

# Set environment variables (optional, defaults to http://localhost:8000)
# Create .env file:
# VITE_API_URL=http://localhost:8000

# Run development server
npm run dev
```

The frontend will be available at `http://localhost:5173`

**Frontend Features:**
- **Dashboard**: Welcome page with "Get Started" button
  - Global feature importance chart (mean absolute SHAP values)
  - Upload statistics: total flows, attacks/normal counts for each model
  - Attacks by class chart (RF vs KNN comparison)
- **Upload Page**: Drag-and-drop CSV upload or "Try with Sample Data" button
  - Max file size: 50 MB
  - Validates CSV format
  - Shows warnings from backend
  - Automatically navigates to Alerts page after successful upload
- **Alerts Page**: View and filter prediction results
  - Model switch between Random Forest and KNN
  - Summary cards: Total Flows, Attacks Detected, Normal Flows, Model Disagreements
  - Filters: Class, Severity, Attacks Only (default on), Disagreements Only
  - Sortable table by confidence or severity
  - Pagination with 25 rows per page
  - Clickable rows to view alert details
  - Severity badges (High/Medium/Low/None) with color coding
  - Shows true label if present in uploaded file
  - Shows model agreement status
- **Alert Detail Page** (`/alerts/:id`): Detailed explanation for individual alerts
  - Shows row ID, both models' predictions, confidence, severity, and true label
  - Model switch: Random Forest (SHAP) or KNN (LIME)
  - Horizontal bar chart of all 15 feature contributions, sorted by magnitude
  - Color-coded contributions: green for "supports", red for "opposes"
  - Legend for contribution directions
  - Table with feature, original value, and contribution
  - Plain-English summary of top contributing features
  - Backend warnings (e.g., Destination Port bias) in visible banner
  - Note: SHAP and LIME values use different scales
  - Previous, Next, and Back to Alerts navigation buttons
  - Loading and error states
  - Handles expired uploads (404) with prompt to re-upload
- **Compare Page**: Side-by-side model comparison
  - RF and KNN metrics comparison: Accuracy, F1, MCC, AUC-ROC, Precision, Recall
  - Bar chart visualization of metrics
  - Note: Testing used up to 20,000 rows per class
  - Confusion matrix images for both models (docs/confusion_rf.png, docs/confusion_knn.png)
  - For current upload: agreement percentage and disagreement table
  - Clickable disagreement rows linking to detail page
- **About Page**: Project information
  - Project goal and overview
  - Reference to XAI-IDS paper (Applied Sciences, 2024)
  - Dataset information: CICIDS-2017 with 7 attack classes
  - Pipeline overview (data preprocessing, training, prediction, explanation, analysis)
  - How to use the app instructions
  - Limitations: few Infiltration/Web Attack rows, duplicate removal using 15 features, limited test rows, Destination Port bias, KNN slowness
  - Technical notes on SHAP vs LIME scales and upload sessions

To build for production:

```bash
npm run build
```

The production build will be in the `dist/` directory.

## Testing

Run backend tests from the `backend` directory:

```bash
pytest
```

The test suite includes:
- Health check tests
- Info endpoint tests
- Prediction tests (sample file, column handling, edge cases)
- Explanation tests (RF, KNN, multiple rows, warnings)
- Sample download tests

All 29 tests should pass.

## Build

To build the frontend for production:

```bash
cd frontend
npm run build
```

The production build will be in the `frontend/dist/` directory.

## Architecture

### Backend Architecture

- **FastAPI**: Async web framework for REST API
- **Service Layer**: Separation of concerns with dedicated services for preprocessing, prediction, explanation, and storage
- **Artifact Management**: Trained models, scalers, and background data loaded at startup
- **State Storage**: In-memory storage for prediction results (upload sessions expire after server restart)
- **Error Handling**: Comprehensive validation and error responses

### Frontend Architecture

- **React Router**: Client-side routing for navigation
- **Context API**: Global state management for prediction data and upload ID
- **API Client**: Centralized HTTP client with error handling
- **Component-Based**: Modular page components with reusable styles
- **Responsive Design**: Mobile-friendly layout with CSS Grid and Flexbox

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/info` | GET | Model information, classes, features, metrics |
| `/sample` | GET | Download sample CSV file |
| `/predict` | POST | Upload CSV and classify flows |
| `/explain/{upload_id}/{row_id}` | GET | Get explanation for a prediction |
| `/global-importance` | GET | Get global feature importance |

## Limitations

- **Training Data**: Limited examples for Infiltration and Web Attack classes
- **Feature Selection**: Duplicate removal used only 15 features
- **Test Set Size**: Models tested on up to 20,000 rows per class
- **Destination Port Bias**: Port number may introduce bias in predictions
- **KNN Performance**: KNN is slower than Random Forest on large datasets
- **Session Storage**: Prediction data lost on server restart or page refresh
- **File Size**: Maximum 50 MB upload size
- **Row Limit**: Maximum 5,000 rows processed per upload (configurable)
