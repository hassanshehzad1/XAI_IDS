import React, { createContext, useContext, useState } from 'react';

const PredictionContext = createContext(null);

export function PredictionProvider({ children }) {
  const [predictionData, setPredictionData] = useState(null);
  const [uploadId, setUploadId] = useState(null);

  const value = {
    predictionData,
    setPredictionData,
    uploadId,
    setUploadId,
  };

  return (
    <PredictionContext.Provider value={value}>
      {children}
    </PredictionContext.Provider>
  );
}

export function usePrediction() {
  const context = useContext(PredictionContext);
  if (!context) {
    throw new Error('usePrediction must be used within a PredictionProvider');
  }
  return context;
}
