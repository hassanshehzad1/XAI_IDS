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

# Run development server
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

### Frontend

From the `frontend` directory:

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend will be available at `http://localhost:5173`

To build for production:

```bash
npm run build
```

## Testing

Run backend tests from the `backend` directory:

```bash
pytest
```
