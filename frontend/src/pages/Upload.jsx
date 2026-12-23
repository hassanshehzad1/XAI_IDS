import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { predict, getSample } from '../api/client';
import { usePrediction } from '../contexts/PredictionContext';

const MAX_FILE_SIZE_MB = 50;

function Upload() {
  const navigate = useNavigate();
  const { setPredictionData, setUploadId } = usePrediction();
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [warnings, setWarnings] = useState([]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  }, []);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    setError(null);
    
    // Check file type
    if (!selectedFile.name.endsWith('.csv')) {
      setError('Please upload a CSV file.');
      return;
    }

    // Check file size
    const fileSizeMB = selectedFile.size / (1024 * 1024);
    if (fileSizeMB > MAX_FILE_SIZE_MB) {
      setError(`File too large. Maximum size is ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first.');
      return;
    }

    setLoading(true);
    setError(null);
    setWarnings([]);

    try {
      const result = await predict(file);
      setPredictionData(result);
      setUploadId(result.upload_id);
      setWarnings(result.warnings || []);
      
      // Navigate to alerts page after a short delay to show warnings
      setTimeout(() => {
        navigate('/alerts');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to upload file. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTrySample = async () => {
    setLoading(true);
    setError(null);
    setWarnings([]);

    try {
      // Download sample file
      const blob = await getSample();
      const sampleFile = new File([blob], 'sample_flows.csv', { type: 'text/csv' });
      
      // Upload it
      const result = await predict(sampleFile);
      setPredictionData(result);
      setUploadId(result.upload_id);
      setWarnings(result.warnings || []);
      
      setTimeout(() => {
        navigate('/alerts');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to load sample data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h1 className="card-header">Upload Network Flow Data</h1>
      
      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="alert alert-warning">
          <strong>Warnings:</strong>
          <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
            {warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <div
        className={`drop-zone ${isDragging ? 'drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-input').click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: 0.5 }}>
          📁
        </div>
        <p style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>
          Drag and drop a CSV file here, or click to browse
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Maximum file size: {MAX_FILE_SIZE_MB} MB
        </p>
      </div>

      {file && (
        <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'var(--background-color)', borderRadius: 'var(--radius)' }}>
          <p style={{ fontWeight: 500 }}>
            Selected: {file.name}
          </p>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Size: {(file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>
      )}

      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <button
          className="btn btn-primary"
          onClick={handleUpload}
          disabled={!file || loading}
        >
          {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }}></span> : 'Upload and Analyze'}
        </button>
        
        <button
          className="btn btn-outline"
          onClick={handleTrySample}
          disabled={loading}
        >
          {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }}></span> : 'Try with Sample Data'}
        </button>
      </div>

      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: 'var(--background-color)', borderRadius: 'var(--radius)' }}>
        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Required CSV Columns:</h3>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Destination Port, Total Length of Fwd Packets, Total Length of Bwd Packets, 
          Packet Length Mean, Packet Length Std, Packet Length Variance, Max Packet Length, 
          Bwd Packet Length Max, Average Packet Size, Avg Bwd Segment Size, 
          Subflow Fwd Bytes, Subflow Bwd Bytes, Init_Win_Bytes_Forward, Init_Win_Bytes_Backward
        </p>
      </div>
    </div>
  );
}

export default Upload;
