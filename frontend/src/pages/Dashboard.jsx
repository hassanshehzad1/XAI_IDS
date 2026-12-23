import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getGlobalImportance } from '../api/client';
import { usePrediction } from '../contexts/PredictionContext';

const CLASSES = ['BENIGN', 'Bot', 'Brute Force', 'DoS', 'Infiltration', 'PortScan', 'Web Attack'];

function Dashboard() {
  const navigate = useNavigate();
  const { predictionData } = usePrediction();
  
  const [globalImportance, setGlobalImportance] = useState(null);
  const [loadingImportance, setLoadingImportance] = useState(true);
  const [importanceError, setImportanceError] = useState(null);

  useEffect(() => {
    fetchGlobalImportance();
  }, []);

  const fetchGlobalImportance = async () => {
    setLoadingImportance(true);
    setImportanceError(null);
    
    try {
      const result = await getGlobalImportance();
      setGlobalImportance(result);
    } catch (err) {
      setImportanceError(err.message);
    } finally {
      setLoadingImportance(false);
    }
  };

  // Calculate upload statistics
  let uploadStats = null;
  if (predictionData && predictionData.rows && predictionData.summary) {
    const totalRows = predictionData.rows.length;
    
    const calculateModelStats = (modelName) => {
      const modelSummary = predictionData.summary[modelName];
      if (!modelSummary) return { attacks: 0, normal: 0, byClass: {} };
      
      const attacks = totalRows - (modelSummary.BENIGN || 0);
      const normal = modelSummary.BENIGN || 0;
      
      const byClass = {};
      CLASSES.forEach(cls => {
        const key = cls.replace(' ', '_');
        byClass[cls] = modelSummary[cls] || modelSummary[key] || 0;
      });
      
      return { attacks, normal, byClass };
    };

    uploadStats = {
      totalRows,
      rf: calculateModelStats('rf'),
      knn: calculateModelStats('knn')
    };
  }

  // Prepare global importance chart data
  const importanceData = globalImportance ? globalImportance.features.map(f => ({
    feature: f.feature,
    importance: f.mean_abs_shap,
    rank: f.rank
  })) : [];

  // Prepare class distribution chart data
  const classDistributionData = uploadStats ? CLASSES.map(cls => ({
    class: cls,
    rf: uploadStats.rf.byClass[cls] || 0,
    knn: uploadStats.knn.byClass[cls] || 0
  })) : [];

  return (
    <div>
      {/* Welcome section */}
      <div style={{ textAlign: 'center', padding: '2rem 1rem', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--primary-color)' }}>
          XAI-IDS
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          Explainable Network Intrusion Detection System
        </p>
        <p style={{ marginBottom: '2rem', lineHeight: 1.6, maxWidth: '600px', margin: '0 auto 2rem' }}>
          Upload network flow data to classify flows using trained Random Forest and KNN models,
          and view explanations for alerts using SHAP and LIME.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ fontSize: '1.125rem', padding: '1rem 2rem' }}>
          Get Started
        </button>
      </div>

      {/* Global feature importance */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Global Feature Importance</h2>
        {importanceError && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            <strong>Error:</strong> {importanceError}
            <button 
              className="btn btn-outline" 
              onClick={fetchGlobalImportance}
              style={{ marginTop: '0.5rem', fontSize: '0.875rem', padding: '0.5rem 1rem' }}
            >
              Retry
            </button>
          </div>
        )}
        {loadingImportance ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
            <div className="spinner" style={{ width: 32, height: 32, borderWidth: 2 }}></div>
          </div>
        ) : (
          <div style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={importanceData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 150, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis 
                  dataKey="feature" 
                  type="category" 
                  tick={{ fontSize: 11 }}
                />
                <Tooltip 
                  formatter={(value) => value.toFixed(4)}
                  labelFormatter={(label) => `Feature: ${label}`}
                />
                <Bar dataKey="importance" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '1rem' }}>
          Mean absolute SHAP values computed on training data. Higher values indicate more influential features.
        </p>
      </div>

      {/* Upload statistics */}
      {uploadStats && (
        <div className="card">
          <h2 className="card-header">Current Upload Statistics</h2>
          
          {/* Summary cards */}
          <div className="summary-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="summary-card">
              <div className="summary-card-value">{uploadStats.totalRows}</div>
              <div className="summary-card-label">Total Flows</div>
            </div>
            <div className="summary-card">
              <div className="summary-card-value" style={{ color: 'var(--primary-color)' }}>
                {uploadStats.rf.attacks}
              </div>
              <div className="summary-card-label">RF Attacks</div>
            </div>
            <div className="summary-card">
              <div className="summary-card-value" style={{ color: 'var(--success-color)' }}>
                {uploadStats.rf.normal}
              </div>
              <div className="summary-card-label">RF Normal</div>
            </div>
            <div className="summary-card">
              <div className="summary-card-value" style={{ color: 'var(--warning-color)' }}>
                {uploadStats.knn.attacks}
              </div>
              <div className="summary-card-label">KNN Attacks</div>
            </div>
            <div className="summary-card">
              <div className="summary-card-value" style={{ color: 'var(--success-color)' }}>
                {uploadStats.knn.normal}
              </div>
              <div className="summary-card-label">KNN Normal</div>
            </div>
          </div>

          {/* Attacks by class chart */}
          <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Attacks by Class</h3>
          <div style={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classDistributionData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="class" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="rf" name="Random Forest" fill="#2563eb" />
                <Bar dataKey="knn" name="KNN" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {!uploadStats && (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Upload data to see statistics for your current analysis.
          </p>
          <button className="btn btn-outline" onClick={() => navigate('/upload')}>
            Upload Data
          </button>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
