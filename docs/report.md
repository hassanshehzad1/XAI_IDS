# XAI-IDS Project Report

## Goal

XAI-IDS is an Explainable Network Intrusion Detection System designed to classify network traffic flows as benign or malicious using machine learning models (Random Forest and KNN). The system provides explainable AI (XAI) insights using SHAP (SHapley Additive exPlanations) for Random Forest and LIME (Local Interpretable Model-agnostic Explanations) for KNN, helping security analysts understand why specific flows are flagged as attacks.

This web application enables users to upload CSV files containing network flow data, view real-time classifications from both models, and access detailed feature-level explanations for each prediction.

## Dataset and Cleaning

### Dataset: CICIDS-2017

The system is trained on the CICIDS-2017 dataset, a comprehensive network intrusion detection dataset containing real-world network traffic with various attack types.

### Data Cleaning Process

- **Original Files**: 8 CICIDS-2017 files
- **Total Rows**: 2,830,743 rows
- **Duplicate Removal**: 1,904,825 duplicate rows removed (based on 15 features)
- **Rows Kept**: 925,918 rows after cleaning
- **Classes**: 7 classes (BENIGN, Bot, Brute Force, DoS, Infiltration, PortScan, Web Attack)

### Class Distribution (After Cleaning)

| Class | Count |
|-------|-------|
| BENIGN | 848,620 |
| DoS | 73,395 |
| PortScan | 2,237 |
| Bot | 785 |
| Brute Force | 707 |
| Web Attack | 138 |
| Infiltration | 36 |

### Data Preprocessing

- **Split**: 70/30 stratified train-test split
- **Scaling**: Min-max scaling with clipping
- **Training**: Balanced to 20,000 rows per class
- **Testing**: Up to 20,000 rows per class

### Features Used (15 features)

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

## Training

### Model Configuration

**Random Forest:**
- Number of trees: 100
- Max depth: 10
- Min samples split: 2

**KNN:**
- Number of neighbors: 5
- Weights: uniform
- Algorithm: auto

### Training Time

- Random Forest: 18.475 seconds
- KNN: 1.670 seconds

## Results

### Model Performance Metrics

| Metric | Random Forest (Ours) | Random Forest (Paper) | KNN (Ours) | KNN (Paper) |
|--------|---------------------|----------------------|------------|-------------|
| Accuracy | 98.90% | 98% | 98.50% | 99% |
| Precision | 0.7720 | 0.93 | 0.6990 | 0.97 |
| Recall | 0.9210 | 0.93 | 0.8830 | 0.97 |
| F1 Score | 0.8030 | 0.93 | 0.7660 | 0.97 |
| Balanced Accuracy | 0.9210 | 0.96 | 0.8830 | 0.98 |
| MCC | 0.9790 | 0.92 | 0.9730 | 0.96 |
| AUC-ROC | 0.9990 | 0.99 | 0.9430 | 0.89 |
| Predict Time (s) | 0.751 | N/A | 4.574 | N/A |

### Analysis

**Accuracy:** Both models achieve high accuracy (98.90% for RF, 98.50% for KNN), comparable to the paper's reported values (98% for RF, 99% for KNN).

**Precision:** Our models have lower precision than the paper reports. Random Forest achieves 0.772 vs 0.93 in the paper, and KNN achieves 0.699 vs 0.97. This indicates more false positives in our implementation.

**Recall:** Our recall values are closer to the paper but still lower (0.921 for RF vs 0.93, 0.883 for KNN vs 0.97).

**F1 Score:** The F1 scores reflect the precision deficit (0.803 for RF vs 0.93, 0.766 for KNN vs 0.97).

**Performance:** Random Forest is faster at prediction time (0.751s vs 4.574s for KNN), making it more suitable for real-time applications.

### Weak Classes

**Web Attack and Infiltration** are weak in our models due to limited training data:
- Web Attack: Only 138 samples in the original dataset
- Infiltration: Only 36 samples in the original dataset

Even with balancing to 20,000 rows per class during training, the limited original data likely affects model performance on these attack types.

### Destination Port Bias

The Destination Port feature has high importance in the model but may introduce bias since certain ports are commonly associated with specific services (e.g., port 80 for HTTP, port 443 for HTTPS). The system warns users when Destination Port appears among the top 3 contributing features in an explanation.

## Explanations (SHAP and LIME)

### SHAP (SHapley Additive exPlanations)

**Used for:** Random Forest model

**Method:** SHAP computes feature importance by calculating the contribution of each feature to the prediction. The system uses:
- Global importance: Mean absolute SHAP values computed on training data
- Local importance: SHAP values for individual predictions

**Interpretation:**
- Positive SHAP values support the predicted class
- Negative SHAP values oppose the predicted class
- Larger absolute values indicate stronger influence

### LIME (Local Interpretable Model-agnostic Explanations)

**Used for:** KNN model

**Method:** LIME approximates the model locally around a specific prediction using a linear surrogate model.

**Interpretation:**
- Positive contributions support the prediction
- Negative contributions oppose the prediction
- Values are on a different scale than SHAP and should not be compared directly

### Important Note

SHAP and LIME values use different scales and should not be compared directly. They should be used to understand relative feature importance within each method.

## System Design

### Architecture

The system follows a client-server architecture:

**Backend (FastAPI):**
- REST API for prediction and explanation
- Service layer for preprocessing, prediction, and explanation
- In-memory storage for prediction results
- Artifact management for trained models and scalers

**Frontend (React + Vite):**
- Single-page application with client-side routing
- Context API for global state management
- Recharts for data visualization
- Responsive design with CSS Grid and Flexbox

### Data Flow

1. User uploads CSV file via drag-and-drop or file picker
2. Frontend validates file type and size
3. Backend preprocesses data (min-max scaling)
4. Both models (RF and KNN) predict on the data
5. Results stored in memory with upload_id
6. Frontend displays alerts with filtering and sorting
7. User clicks on alert to view detailed explanation
8. Backend computes SHAP or LIME explanation on demand
9. Frontend displays feature contributions with visualization

### API Endpoints

- `GET /health` - Health check
- `GET /info` - Model information, classes, features, metrics
- `GET /sample` - Download sample CSV file
- `POST /predict` - Upload CSV and classify flows
- `GET /explain/{upload_id}/{row_id}` - Get explanation for a prediction
- `GET /global-importance` - Get global feature importance

### State Management

- Prediction data stored in-memory on backend
- Upload sessions expire on server restart
- Frontend uses React Context for prediction data and upload ID
- Page refresh requires re-upload of data

## Testing

### Backend Tests

The backend has a comprehensive test suite with 29 tests covering:

- Health check endpoint
- Info endpoint
- Sample file download
- Prediction with sample file
- Column handling (spaces, case insensitivity, extra columns)
- Edge cases (empty file, invalid CSV, missing features, INF/NAN values)
- Row and file size limits
- Explanation endpoints (RF, KNN, multiple rows)
- Original value preservation
- Result repeatability
- Destination Port warning
- Unknown upload_id and row_id handling
- Invalid model parameter
- Global importance endpoint
- Caching of global importance
- Explanation timing

All 29 tests pass successfully.

### Frontend Testing

Manual testing was performed in a real browser:

**Pages Tested:**
- Dashboard: Global feature importance chart, upload statistics
- Upload: Drag-and-drop, file picker, sample data button, error handling
- Alerts: Model switch, filters (class, severity, attacks only, disagreements only), sorting, pagination, clickable rows
- Alert Detail: Model switch (RF/KNN), explanation chart, feature table, Previous/Next navigation, warnings display
- Compare: Metrics table, confusion matrices, current upload agreement
- About: Project information display

**Error Scenarios Tested:**
- Wrong file type (non-CSV): Backend returns error message
- Missing columns: Backend returns error with list of missing features
- Empty file: Backend returns "Empty file" error
- Backend stopped: Frontend shows connection error
- Page refresh after upload: Session expires, prompts re-upload

All error scenarios are handled gracefully with appropriate user feedback.

### Build

Frontend builds successfully with `npm run build`. The production build is in `frontend/dist/`.

## Limitations

### Data Limitations

1. **Limited Training Data for Minor Classes**: Infiltration (36 samples) and Web Attack (138 samples) have very few samples in the original dataset, which affects model performance on these attack types.

2. **Feature Selection**: Duplicate rows were removed using only 15 features, which may miss patterns that would be captured with a broader feature set.

3. **Test Set Size**: Models were tested on up to 20,000 rows per class, so performance may vary on larger or different datasets.

### Model Limitations

4. **Destination Port Bias**: The Destination Port feature has high importance but may introduce bias since certain ports are commonly associated with specific services. This should be considered when interpreting explanations.

5. **KNN Performance**: The KNN model is slower than Random Forest (4.574s vs 0.751s prediction time), especially on larger datasets, due to its k-nearest neighbor computation approach.

### System Limitations

6. **Session Storage**: Prediction data is stored temporarily in memory. If the page is refreshed or the server restarts, the data is lost and users must re-upload.

7. **File Size Limit**: Maximum upload size is 50 MB.

8. **Row Limit**: Maximum 5,000 rows are processed per upload (configurable via MAX_ROWS environment variable).

9. **SHAP vs LIME Scales**: SHAP values and LIME contributions use different scales and should not be compared directly.

## Conclusion

XAI-IDS successfully implements an explainable network intrusion detection system with two machine learning models (Random Forest and KNN) trained on the CICIDS-2017 dataset. The system provides both global and local explanations using SHAP and LIME, enabling security analysts to understand model predictions.

Both models achieve high accuracy (98.90% for RF, 98.50% for KNN), though precision is lower than reported in the reference paper. The precision deficit may be due to differences in data preprocessing, feature selection, or the specific test set used.

The web application provides a user-friendly interface for uploading data, viewing predictions, and investigating alerts with detailed explanations. All error scenarios are handled gracefully, and the system includes comprehensive testing.

Key areas for future improvement include:
- Addressing the Destination Port bias
- Improving performance on Web Attack and Infiltration classes
- Implementing persistent storage for prediction data
- Expanding the feature set beyond the current 15 features
- Optimizing KNN prediction time for larger datasets
