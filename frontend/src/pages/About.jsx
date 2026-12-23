import React from 'react';

function About() {
  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>About XAI-IDS</h1>

      {/* Project Goal */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Project Goal</h2>
        <p style={{ lineHeight: 1.6 }}>
          XAI-IDS is an Explainable Network Intrusion Detection System that uses machine learning models 
          (Random Forest and KNN) to classify network traffic flows as benign or malicious. The system provides 
          explainable AI (XAI) insights using SHAP (SHapley Additive exPlanations) for Random Forest and LIME 
          (Local Interpretable Model-agnostic Explanations) for KNN, helping security analysts understand why 
          specific flows are flagged as attacks.
        </p>
      </div>

      {/* Research Paper */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Research Paper</h2>
        <p style={{ lineHeight: 1.6, marginBottom: '1rem' }}>
          This project is based on the research paper:
        </p>
        <div style={{ padding: '1rem', backgroundColor: 'var(--background-color)', borderRadius: 'var(--radius)', borderLeft: '4px solid var(--primary-color)' }}>
          <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
            XAI-IDS: Explainable AI for Network Intrusion Detection Systems
          </p>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Published in <em>Applied Sciences</em>, 2024
          </p>
        </div>
      </div>

      {/* Dataset */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Dataset: CICIDS-2017</h2>
        <p style={{ lineHeight: 1.6, marginBottom: '1rem' }}>
          The system is trained on the CICIDS-2017 dataset, a comprehensive network intrusion detection dataset 
          containing real-world network traffic with various attack types.
        </p>
        <div style={{ padding: '1rem', backgroundColor: 'var(--background-color)', borderRadius: 'var(--radius)' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Attack Classes (7 total):</h3>
          <ul style={{ paddingLeft: '1.5rem', lineHeight: 1.8 }}>
            <li><strong>BENIGN</strong> - Normal network traffic</li>
            <li><strong>Bot</strong> - Botnet activity</li>
            <li><strong>Brute Force</strong> - Brute force login attempts</li>
            <li><strong>DoS</strong> - Denial of Service attacks</li>
            <li><strong>Infiltration</strong> - Infiltration attacks</li>
            <li><strong>PortScan</strong> - Port scanning activity</li>
            <li><strong>Web Attack</strong> - Web-based attacks (SQL injection, XSS, etc.)</li>
          </ul>
        </div>
      </div>

      {/* Pipeline */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Pipeline Overview</h2>
        <ol style={{ paddingLeft: '1.5rem', lineHeight: 1.8 }}>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Data Preprocessing:</strong> Network flow features are extracted and normalized using 
            15 key features for model training.
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Model Training:</strong> Two models are trained - Random Forest (fast, interpretable) and 
            KNN (alternative approach for comparison).
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Prediction:</strong> Upload CSV files with network flow data to get real-time classifications 
            from both models.
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Explanation:</strong> For each alert, view feature-level explanations:
            <ul style={{ paddingLeft: '1.5rem', marginTop: '0.5rem' }}>
              <li><strong>SHAP</strong> for Random Forest - global feature importance and local explanations</li>
              <li><strong>LIME</strong> for KNN - local approximations of model behavior</li>
            </ul>
          </li>
          <li>
            <strong>Analysis:</strong> Compare model performance, view confusion matrices, and analyze 
            disagreements between models.
          </li>
        </ol>
      </div>

      {/* How to Use */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">How to Use the App</h2>
        <ol style={{ paddingLeft: '1.5rem', lineHeight: 1.8 }}>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Upload Data:</strong> Go to the Upload page and either drag-and-drop a CSV file or use 
            the sample data. The CSV must contain the 15 required features.
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>View Alerts:</strong> Browse the Alerts page to see all detected attacks. Filter by class, 
            severity, or view only disagreements between models.
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Investigate Details:</strong> Click on any alert to view detailed explanations showing which 
            features contributed to the prediction. Switch between RF (SHAP) and KNN (LIME) explanations.
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Compare Models:</strong> Visit the Compare page to see side-by-side metrics, confusion matrices, 
            and analyze where the models disagree on your data.
          </li>
          <li>
            <strong>Monitor Dashboard:</strong> The Dashboard shows global feature importance and statistics 
            for your current upload.
          </li>
        </ol>
      </div>

      {/* Limitations */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-header">Limitations</h2>
        <div style={{ padding: '1rem', backgroundColor: '#fef3c7', borderRadius: 'var(--radius)', border: '1px solid #fde68a' }}>
          <ul style={{ paddingLeft: '1.5rem', lineHeight: 1.8, marginBottom: 0 }}>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>Limited Training Data:</strong> The dataset has relatively few examples for 
              <em>Infiltration</em> and <em>Web Attack</em> classes, which may affect model performance on these attack types.
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>Feature Selection:</strong> Duplicate rows were removed using only 15 features, which may 
              miss some patterns that would be captured with a broader feature set.
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>Test Set Size:</strong> The models were tested on a limited number of rows (up to 20,000 per class), 
              so performance may vary on larger or different datasets.
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>Destination Port Bias:</strong> The <em>Destination Port</em> feature has high importance in the model 
              but may introduce bias since certain ports are commonly associated with specific services. This should be 
              considered when interpreting explanations.
            </li>
            <li>
              <strong>KNN Performance:</strong> The KNN model is slower than Random Forest, especially on larger datasets, 
              due to its k-nearest neighbor computation approach.
            </li>
          </ul>
        </div>
      </div>

      {/* Technical Notes */}
      <div className="card">
        <h2 className="card-header">Technical Notes</h2>
        <ul style={{ paddingLeft: '1.5rem', lineHeight: 1.8 }}>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>SHAP vs LIME Scales:</strong> SHAP values and LIME contributions use different scales 
            and should not be compared directly. Use them to understand relative feature importance within each method.
          </li>
          <li style={{ marginBottom: '0.5rem' }}>
            <strong>Upload Sessions:</strong> Prediction data is stored temporarily. If you refresh the page or 
            the session expires, you will need to re-upload your data.
          </li>
          <li>
            <strong>Backend Required:</strong> The frontend requires the FastAPI backend to be running. 
            Start the backend before using the application.
          </li>
        </ul>
      </div>
    </div>
  );
}

export default About;
