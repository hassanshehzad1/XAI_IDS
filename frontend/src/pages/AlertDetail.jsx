import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { explain } from '../api/client';
import { usePrediction } from '../contexts/PredictionContext';

function AlertDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { predictionData, uploadId } = usePrediction();
  
  const [selectedModel, setSelectedModel] = useState('rf');
  const [explanation, setExplanation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploadNotFound, setUploadNotFound] = useState(false);

  const rowId = parseInt(id);

  useEffect(() => {
    if (!uploadId) {
      setUploadNotFound(true);
      setLoading(false);
      return;
    }
    fetchExplanation();
  }, [uploadId, rowId, selectedModel]);

  const fetchExplanation = async () => {
    setLoading(true);
    setError(null);
    setUploadNotFound(false);
    
    try {
      const result = await explain(uploadId, rowId, selectedModel);
      setExplanation(result);
    } catch (err) {
      if (err.message.includes('404') || err.message.includes('not found')) {
        setUploadNotFound(true);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const getSeverityBadge = (severity) => {
    const badgeClass = `badge badge-${severity.toLowerCase()}`;
    return <span className={badgeClass}>{severity}</span>;
  };

  const handleModelChange = (model) => {
    setSelectedModel(model);
  };

  const handlePrevious = () => {
    if (rowId > 0) {
      navigate(`/alerts/${rowId - 1}`);
    }
  };

  const handleNext = () => {
    if (predictionData && rowId < predictionData.rows.length - 1) {
      navigate(`/alerts/${rowId + 1}`);
    }
  };

  // Upload not found state
  if (uploadNotFound) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📁</div>
        <h2>Upload Not Found</h2>
        <p>The upload session has expired or does not exist. Please upload your data again.</p>
        <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ marginTop: '1rem' }}>
          Upload Data
        </button>
      </div>
    );
  }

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
          onClick={fetchExplanation}
          style={{ marginTop: '1rem' }}
        >
          Retry
        </button>
      </div>
    );
  }

  // No prediction data
  if (!predictionData || !predictionData.rows) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📊</div>
        <h2>No Data Available</h2>
        <p>Please upload a CSV file to view alert details.</p>
        <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ marginTop: '1rem' }}>
          Go to Upload
        </button>
      </div>
    );
  }

  const row = predictionData.rows[rowId];
  if (!row) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🔍</div>
        <h2>Row Not Found</h2>
        <p>The requested row does not exist in the current data.</p>
        <button className="btn btn-outline" onClick={() => navigate('/alerts')} style={{ marginTop: '1rem' }}>
          Back to Alerts
        </button>
      </div>
    );
  }

  // Prepare chart data - sort by absolute contribution
  const chartData = explanation ? [...explanation.contributions]
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
    .map(c => ({
      feature: c.feature,
      contribution: c.contribution,
      direction: c.direction,
      originalValue: c.original_value
    })) : [];

  const supportsColor = '#22c55e';
  const opposesColor = '#ef4444';

  return (
    <div>
      {/* Navigation buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <button 
          className="btn btn-outline" 
          onClick={() => navigate('/alerts')}
        >
          ← Back to Alerts
        </button>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-outline" 
            onClick={handlePrevious}
            disabled={rowId === 0}
          >
            Previous
          </button>
          <button 
            className="btn btn-outline" 
            onClick={handleNext}
            disabled={rowId >= predictionData.rows.length - 1}
          >
            Next
          </button>
        </div>
      </div>

      {/* Row info card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Row {row.id}</h2>
        
        {/* Model switch */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
            Explanation Method:
          </label>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              className={`btn ${selectedModel === 'rf' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => handleModelChange('rf')}
            >
              Random Forest (SHAP)
            </button>
            <button
              className={`btn ${selectedModel === 'knn' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => handleModelChange('knn')}
            >
              KNN (LIME)
            </button>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Note: SHAP and LIME values use different scales and should not be compared directly.
          </p>
        </div>

        {/* Both models' predictions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'var(--background-color)', borderRadius: 'var(--radius)' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Random Forest</h3>
            <p><strong>Prediction:</strong> {row.rf.label}</p>
            <p><strong>Confidence:</strong> {(row.rf.confidence * 100).toFixed(2)}%</p>
            <p><strong>Severity:</strong> {getSeverityBadge(row.rf.severity)}</p>
          </div>
          <div style={{ padding: '1rem', backgroundColor: 'var(--background-color)', borderRadius: 'var(--radius)' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>KNN</h3>
            <p><strong>Prediction:</strong> {row.knn.label}</p>
            <p><strong>Confidence:</strong> {(row.knn.confidence * 100).toFixed(2)}%</p>
            <p><strong>Severity:</strong> {getSeverityBadge(row.knn.severity)}</p>
          </div>
        </div>

        <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'var(--background-color)', borderRadius: 'var(--radius)' }}>
          <p><strong>True Label:</strong> {row.true_label || 'Unknown'}</p>
          <p><strong>Models Agree:</strong> {row.agree ? '✓ Yes' : '✗ No'}</p>
        </div>
      </div>

      {explanation && (
        <>
          {/* Warnings banner */}
          {explanation.warnings && explanation.warnings.length > 0 && (
            <div className="alert alert-warning" style={{ marginBottom: '1.5rem' }}>
              <strong>Warnings:</strong>
              <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                {explanation.warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Plain English summary */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 className="card-header">Explanation Summary</h3>
            <p style={{ lineHeight: 1.6 }}>{explanation.summary}</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              <strong>Predicted Label:</strong> {explanation.predicted_label} | 
              <strong> Confidence:</strong> {(explanation.confidence * 100).toFixed(2)}%
            </p>
          </div>

          {/* Contribution chart */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 className="card-header">Feature Contributions ({explanation.method})</h3>
            <div style={{ height: 400 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="horizontal"
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis 
                    dataKey="feature" 
                    type="category" 
                    width={150}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip 
                    formatter={(value, name) => [value.toFixed(4), 'Contribution']}
                    labelFormatter={(label) => `Feature: ${label}`}
                  />
                  <Legend />
                  <Bar 
                    dataKey="contribution" 
                    name="Contribution"
                    fill={(entry) => entry.direction === 'supports' ? supportsColor : opposesColor}
                  >
                    {chartData.map((entry, index) => (
                      <rect key={`bar-${index}`} fill={entry.direction === 'supports' ? supportsColor : opposesColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 16, height: 16, backgroundColor: supportsColor, borderRadius: '2px' }}></div>
                <span style={{ fontSize: '0.875rem' }}>Supports prediction</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 16, height: 16, backgroundColor: opposesColor, borderRadius: '2px' }}></div>
                <span style={{ fontSize: '0.875rem' }}>Opposes prediction</span>
              </div>
            </div>
          </div>

          {/* Contribution table */}
          <div className="card">
            <h3 className="card-header">Feature Details</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Original Value</th>
                    <th>Contribution</th>
                    <th>Direction</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((item, index) => (
                    <tr key={index}>
                      <td>{item.feature}</td>
                      <td>{item.originalValue.toFixed(4)}</td>
                      <td>{item.contribution.toFixed(4)}</td>
                      <td>
                        <span style={{ 
                          color: item.direction === 'supports' ? supportsColor : opposesColor,
                          fontWeight: 500
                        }}>
                          {item.direction}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AlertDetail;
