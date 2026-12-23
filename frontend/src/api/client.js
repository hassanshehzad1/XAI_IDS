/** API client for backend communication. */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/**
 * Generic API request handler with error handling
 */
async function request(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, options);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    if (error.message.includes('Failed to fetch')) {
      throw new Error('Backend is not running. Please start the backend server.');
    }
    throw error;
  }
}

/**
 * Health check
 */
export async function healthCheck() {
  return request('/health');
}

/**
 * Get model information
 */
export async function getInfo() {
  return request('/info');
}

/**
 * Download sample CSV
 */
export async function getSample() {
  const url = `${API_URL}/sample`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.blob();
  } catch (error) {
    if (error.message.includes('Failed to fetch')) {
      throw new Error('Backend is not running. Please start the backend server.');
    }
    throw error;
  }
}

/**
 * Upload CSV and get predictions
 */
export async function predict(file) {
  const formData = new FormData();
  formData.append('file', file);
  
  return request('/predict', {
    method: 'POST',
    body: formData,
  });
}

/**
 * Explain a prediction
 */
export async function explain(uploadId, rowId, model) {
  return request(`/explain/${uploadId}/${rowId}?model=${model}`);
}

/**
 * Get global feature importance
 */
export async function getGlobalImportance() {
  return request('/global-importance');
}

export default {
  healthCheck,
  getInfo,
  getSample,
  predict,
  explain,
  getGlobalImportance,
};
