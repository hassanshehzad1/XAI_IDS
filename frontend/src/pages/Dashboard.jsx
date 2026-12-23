import React from 'react';
import { useNavigate } from 'react-router-dom';

function Dashboard() {
  const navigate = useNavigate();

  return (
    <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--primary-color)' }}>
        XAI-IDS
      </h1>
      <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        Explainable Network Intrusion Detection System
      </p>
      <p style={{ marginBottom: '2rem', lineHeight: 1.6 }}>
        Upload network flow data to classify flows using trained Random Forest and KNN models,
        and view explanations for alerts using SHAP and LIME.
      </p>
      <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ fontSize: '1.125rem', padding: '1rem 2rem' }}>
        Get Started
      </button>
    </div>
  );
}

export default Dashboard;
