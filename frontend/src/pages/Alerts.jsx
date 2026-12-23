import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePrediction } from '../contexts/PredictionContext';

const SEVERITY_ORDER = { High: 3, Medium: 2, Low: 1, None: 0 };
const CLASSES = ['BENIGN', 'Bot', 'Brute Force', 'DoS', 'Infiltration', 'PortScan', 'Web Attack'];

function Alerts() {
  const navigate = useNavigate();
  const { predictionData } = usePrediction();
  
  const [selectedModel, setSelectedModel] = useState('rf');
  const [filterClass, setFilterClass] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [attacksOnly, setAttacksOnly] = useState(true);
  const [disagreementsOnly, setDisagreementsOnly] = useState(false);
  const [sortBy, setSortBy] = useState('confidence');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const ROWS_PER_PAGE = 25;

  // Empty state
  if (!predictionData || !predictionData.rows) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📊</div>
        <h2>No Data Available</h2>
        <p>Please upload a CSV file on the Upload page to view alerts.</p>
        <button className="btn btn-primary" onClick={() => navigate('/upload')} style={{ marginTop: '1rem' }}>
          Go to Upload
        </button>
      </div>
    );
  }

  const { rows, summary } = predictionData;
  const modelSummary = summary[selectedModel];

  // Calculate summary stats
  const totalFlows = rows.length;
  const attacksCount = rows.filter(row => {
    const prediction = row[selectedModel];
    return prediction.label !== 'BENIGN';
  }).length;
  const normalCount = totalFlows - attacksCount;
  const disagreementsCount = rows.filter(row => !row.agree).length;

  // Filter and sort rows
  const filteredRows = useMemo(() => {
    return rows.filter(row => {
      const prediction = row[selectedModel];
      
      // Class filter
      if (filterClass !== 'all' && prediction.label !== filterClass) {
        return false;
      }
      
      // Severity filter
      if (filterSeverity !== 'all' && prediction.severity !== filterSeverity) {
        return false;
      }
      
      // Attacks only
      if (attacksOnly && prediction.label === 'BENIGN') {
        return false;
      }
      
      // Disagreements only
      if (disagreementsOnly && row.agree) {
        return false;
      }
      
      return true;
    });
  }, [rows, selectedModel, filterClass, filterSeverity, attacksOnly, disagreementsOnly]);

  const sortedRows = useMemo(() => {
    const sorted = [...filteredRows].sort((a, b) => {
      const predA = a[selectedModel];
      const predB = b[selectedModel];
      
      if (sortBy === 'confidence') {
        const comparison = predA.confidence - predB.confidence;
        return sortOrder === 'asc' ? comparison : -comparison;
      } else if (sortBy === 'severity') {
        const comparison = SEVERITY_ORDER[predA.severity] - SEVERITY_ORDER[predB.severity];
        return sortOrder === 'asc' ? comparison : -comparison;
      }
      return 0;
    });
    return sorted;
  }, [filteredRows, selectedModel, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(sortedRows.length / ROWS_PER_PAGE);
  const paginatedRows = sortedRows.slice(
    (currentPage - 1) * ROWS_PER_PAGE,
    currentPage * ROWS_PER_PAGE
  );

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleRowClick = (rowId) => {
    navigate(`/alerts/${rowId}`);
  };

  const getSeverityBadge = (severity) => {
    const badgeClass = `badge badge-${severity.toLowerCase()}`;
    return <span className={badgeClass}>{severity}</span>;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Alerts Dashboard</h1>
        <div className="form-group" style={{ marginBottom: 0, minWidth: '200px' }}>
          <label className="form-label" htmlFor="model-select">Model</label>
          <select
            id="model-select"
            className="form-select"
            value={selectedModel}
            onChange={(e) => {
              setSelectedModel(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="rf">Random Forest</option>
            <option value="knn">KNN</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="summary-grid">
        <div className="summary-card">
          <div className="summary-card-value">{totalFlows}</div>
          <div className="summary-card-label">Total Flows</div>
        </div>
        <div className="summary-card">
          <div className="summary-card-value" style={{ color: 'var(--danger-color)' }}>{attacksCount}</div>
          <div className="summary-card-label">Attacks Detected</div>
        </div>
        <div className="summary-card">
          <div className="summary-card-value" style={{ color: 'var(--success-color)' }}>{normalCount}</div>
          <div className="summary-card-label">Normal Flows</div>
        </div>
        <div className="summary-card">
          <div className="summary-card-value" style={{ color: 'var(--warning-color)' }}>{disagreementsCount}</div>
          <div className="summary-card-label">Model Disagreements</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Filters</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="class-filter">Class</label>
            <select
              id="class-filter"
              className="form-select"
              value={filterClass}
              onChange={(e) => {
                setFilterClass(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All Classes</option>
              {CLASSES.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="severity-filter">Severity</label>
            <select
              id="severity-filter"
              className="form-select"
              value={filterSeverity}
              onChange={(e) => {
                setFilterSeverity(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All Severities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
              <option value="None">None</option>
            </select>
          </div>

          <div className="checkbox-group">
            <input
              type="checkbox"
              id="attacks-only"
              checked={attacksOnly}
              onChange={(e) => {
                setAttacksOnly(e.target.checked);
                setCurrentPage(1);
              }}
            />
            <label htmlFor="attacks-only">Attacks Only</label>
          </div>

          <div className="checkbox-group">
            <input
              type="checkbox"
              id="disagreements-only"
              checked={disagreementsOnly}
              onChange={(e) => {
                setDisagreementsOnly(e.target.checked);
                setCurrentPage(1);
              }}
            />
            <label htmlFor="disagreements-only">Disagreements Only</label>
          </div>
        </div>
      </div>

      {/* Results count */}
      <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
        Showing {paginatedRows.length} of {sortedRows.length} filtered results
      </p>

      {/* Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th onClick={() => handleSort('id')}>Row ID</th>
              <th>Predicted Class</th>
              <th onClick={() => handleSort('confidence')}>
                Confidence {sortBy === 'confidence' && (sortOrder === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('severity')}>
                Severity {sortBy === 'severity' && (sortOrder === 'asc' ? '↑' : '↓')}
              </th>
              <th>True Label</th>
              <th>Models Agree</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.map(row => {
              const prediction = row[selectedModel];
              return (
                <tr
                  key={row.id}
                  className="clickable"
                  onClick={() => handleRowClick(row.id)}
                >
                  <td>{row.id}</td>
                  <td>{prediction.label}</td>
                  <td>{(prediction.confidence * 100).toFixed(2)}%</td>
                  <td>{getSeverityBadge(prediction.severity)}</td>
                  <td>{row.true_label || '-'}</td>
                  <td>
                    {row.agree ? (
                      <span style={{ color: 'var(--success-color)' }}>✓ Yes</span>
                    ) : (
                      <span style={{ color: 'var(--danger-color)' }}>✗ No</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
          >
            First
          </button>
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let pageNum;
            if (totalPages <= 5) {
              pageNum = i + 1;
            } else if (currentPage <= 3) {
              pageNum = i + 1;
            } else if (currentPage >= totalPages - 2) {
              pageNum = totalPages - 4 + i;
            } else {
              pageNum = currentPage - 2 + i;
            }
            return (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={currentPage === pageNum ? 'active' : ''}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
          >
            Last
          </button>
        </div>
      )}
    </div>
  );
}

export default Alerts;
