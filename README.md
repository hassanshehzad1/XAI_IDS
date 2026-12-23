# XAI-IDS

Explainable Network Intrusion Detection System - A web application for classifying network flows with model explanations using SHAP and LIME.

## Project Overview

XAI-IDS is a university cyber security project that allows users to:
- Upload CSV files containing network flow data
- Classify flows using trained Random Forest and KNN models
- View explanations for alerts using SHAP or LIME

## Tech Stack

- **Backend**: Python 3.11 + FastAPI
- **Frontend**: React + Vite (JavaScript)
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

### Backend

**Requires Python 3.11**

From the `backend` directory:

```bash
# Create virtual environment with Python 3.11
# On Windows:
py -3.11 -m venv .venv
# On Unix:
python3.11 -m venv .venv

# Activate virtual environment
# On Windows:
.venv\Scripts\activate
# On Unix:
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
- **Dashboard**: Welcome page with navigation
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
  - Clickable rows to view alert details (placeholder for Phase 4)
  - Severity badges (High/Medium/Low/None) with color coding
  - Shows true label if present in uploaded file
  - Shows model agreement status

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
