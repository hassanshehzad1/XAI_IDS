import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getInfo } from '../api/client';
import { usePrediction } from '../contexts/PredictionContext';

function Compare() {
  const navigate = useNavigate();
  const { predictionData } = usePrediction();
  
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchInfo();
  }, []);

  const fetchInfo = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await getInfo();
      setInfo(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '4rem' }}>
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="alert alert-error">
        <strong>Error:</strong> {error}
        <button 
          className="btn btn-outline" 
          onClick={fetchInfo}
          style={{ marginTop: '1rem' }}
        >
          Retry
        </button>
      </div>
    );
  }

  // Get model info - handle both "rf"/"knn" and "RF (ours)"/"KNN (ours)" keys
  const rfModel = info.models.rf || info.models['RF (ours)'];
  const knnModel = info.models.knn || info.models['KNN (ours)'];

  // Get timing metrics from metrics dict (full results)
  const rfMetrics = info.metrics?.['RF (ours)'] || {};
  const knnMetrics = info.metrics?.['KNN (ours)'] || {};

  // Prepare metrics comparison data
  const metricsData = info ? [
    { metric: 'Accuracy', rf: rfModel?.accuracy || 0, knn: knnModel?.accuracy || 0 },
    { metric: 'F1 Score', rf: rfModel?.f1 || 0, knn: knnModel?.f1 || 0 },
    { metric: 'MCC', rf: rfModel?.mcc || 0, knn: knnModel?.mcc || 0 },
    { metric: 'AUC-ROC', rf: rfModel?.auc_roc || 0, knn: knnModel?.auc_roc || 0 },
  ] : [];

  // Calculate upload statistics
  let uploadStats = null;
  if (predictionData && predictionData.rows) {
    const totalRows = predictionData.rows.length;
    const agreeCount = predictionData.rows.filter(row => row.agree).length;
    const disagreeCount = totalRows - agreeCount;
    const agreementPercentage = totalRows > 0 ? (agreeCount / totalRows * 100).toFixed(2) : 0;
    
    const disagreements = predictionData.rows.filter(row => !row.agree);
    
    uploadStats = {
      totalRows,
      agreeCount,
      disagreeCount,
      agreementPercentage,
      disagreements
    };
  }

  const handleRowClick = (rowId) => {
    navigate(`/alerts/${rowId}`);
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>Model Comparison</h1>

      {/* Metrics comparison */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Model Metrics</h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          Testing used up to 20,000 rows per class.
        </p>
        
        {/* Metrics table */}
        <div className="table-container" style={{ marginBottom: '1.5rem' }}>
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Random Forest</th>
                <th>KNN</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Accuracy</td>
                <td>{rfModel?.accuracy ? (rfModel.accuracy * 100).toFixed(2) + '%' : 'N/A'}</td>
                <td>{knnModel?.accuracy ? (knnModel.accuracy * 100).toFixed(2) + '%' : 'N/A'}</td>
              </tr>
              <tr>
                <td>F1 Score</td>
                <td>{rfModel?.f1 ? rfModel.f1.toFixed(4) : 'N/A'}</td>
                <td>{knnModel?.f1 ? knnModel.f1.toFixed(4) : 'N/A'}</td>
              </tr>
              <tr>
                <td>MCC</td>
                <td>{rfModel?.mcc ? rfModel.mcc.toFixed(4) : 'N/A'}</td>
                <td>{knnModel?.mcc ? knnModel.mcc.toFixed(4) : 'N/A'}</td>
              </tr>
              <tr>
                <td>AUC-ROC</td>
                <td>{rfModel?.auc_roc ? rfModel.auc_roc.toFixed(4) : 'N/A'}</td>
                <td>{knnModel?.auc_roc ? knnModel.auc_roc.toFixed(4) : 'N/A'}</td>
              </tr>
              <tr>
                <td>Precision</td>
                <td>{rfModel?.precision ? rfModel.precision.toFixed(4) : 'N/A'}</td>
                <td>{knnModel?.precision ? knnModel.precision.toFixed(4) : 'N/A'}</td>
              </tr>
              <tr>
                <td>Recall</td>
                <td>{rfModel?.recall ? rfModel.recall.toFixed(4) : 'N/A'}</td>
                <td>{knnModel?.recall ? knnModel.recall.toFixed(4) : 'N/A'}</td>
              </tr>
              <tr>
                <td>Train Time (s)</td>
                <td>{rfMetrics['Train s'] ? rfMetrics['Train s'].toFixed(3) : 'N/A'}</td>
                <td>{knnMetrics['Train s'] ? knnMetrics['Train s'].toFixed(3) : 'N/A'}</td>
              </tr>
              <tr>
                <td>Predict Time (s)</td>
                <td>{rfMetrics['Predict s'] ? rfMetrics['Predict s'].toFixed(3) : 'N/A'}</td>
                <td>{knnMetrics['Predict s'] ? knnMetrics['Predict s'].toFixed(3) : 'N/A'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Metrics chart */}
        <div style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metricsData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="metric" />
              <YAxis />
              <Tooltip formatter={(value) => value.toFixed(4)} />
              <Legend iconType="rect" />
              <Bar dataKey="rf" name="Random Forest" fill="#2563eb" />
              <Bar dataKey="knn" name="KNN" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Confusion matrices */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <h3 className="card-header">Random Forest Confusion Matrix</h3>
          <img 
            src="/confusion_rf.png" 
            alt="Random Forest Confusion Matrix" 
            style={{ width: '100%', height: 'auto' }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
          <p style={{ display: 'none', color: 'var(--text-secondary)', textAlign: 'center', padding: '1rem' }}>
            Image not available
          </p>
        </div>
        <div className="card">
          <h3 className="card-header">KNN Confusion Matrix</h3>
          <img 
            src="/confusion_knn.png" 
            alt="KNN Confusion Matrix" 
            style={{ width: '100%', height: 'auto' }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
          <p style={{ display: 'none', color: 'var(--text-secondary)', textAlign: 'center', padding: '1rem' }}>
            Image not available
          </p>
        </div>
      </div>

      {/* Current upload comparison */}
      {uploadStats && (
        <div className="card">
          <h2 className="card-header">Current Upload: Model Agreement</h2>
          
          <div className="summary-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="summary-card">
              <div className="summary-card-value">{uploadStats.totalRows}</div>
              <div className="summary-card-label">Total Rows</div>
            </div>
            <div className="summary-card">
              <div className="summary-card-value" style={{ color: 'var(--success-color)' }}>
                {uploadStats.agreementPercentage}%
              </div>
              <div className="summary-card-label">Agreement</div>
            </div>
            <div className="summary-card">
              <div className="summary-card-value" style={{ color: 'var(--success-color)' }}>
                {uploadStats.agreeCount}
              </div>
              <div className="summary-card-label">Agree</div>
            </div>
            <div className="summary-card">
              <div className="summary-card-value" style={{ color: 'var(--danger-color)' }}>
                {uploadStats.disagreeCount}
              </div>
              <div className="summary-card-label">Disagree</div>
            </div>
          </div>

          {uploadStats.disagreements.length > 0 ? (
            <>
              <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Disagreements ({uploadStats.disagreements.length})</h3>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Row ID</th>
                      <th>RF Prediction</th>
                      <th>KNN Prediction</th>
                      <th>True Label</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uploadStats.disagreements.map(row => (
                      <tr
                        key={row.id}
                        className="clickable"
                        onClick={() => handleRowClick(row.id)}
                      >
                        <td>{row.id}</td>
                        <td>{row.rf.label}</td>
                        <td>{row.knn.label}</td>
                        <td>{row.true_label || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p style={{ color: 'var(--text-secondary)' }}>
              No disagreements between models for this upload.
            </p>
          )}
        </div>
      )}

      {!uploadStats && (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <h2>No Upload Data</h2>
          <p>Upload a CSV file to see model agreement for your data.</p>
          <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ marginTop: '1rem' }}>
            Upload Data
          </button>
        </div>
      )}
    </div>
  );
}

export default Compare;
