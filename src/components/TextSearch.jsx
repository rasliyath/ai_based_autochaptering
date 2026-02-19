import { useState } from 'react';
import { searchByMetadata, searchByKeyword } from '../services/api';

const TextSearch = () => {
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('metadata'); // 'metadata' or 'keyword'
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }
    
    setLoading(true);
    setError(null);
    setResults([]);
    setHasSearched(true);
    
    try {
      let searchResult;
      
      if (searchType === 'metadata') {
        // Semantic search by metadata
        searchResult = await searchByMetadata(query);
      } else {
        // Search by keyword
        searchResult = await searchByKeyword(query);
      }
      
      setResults(searchResult.results || []);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setQuery('');
    setResults([]);
    setError(null);
    setHasSearched(false);
  };

  return (
    <div className="text-search-container">
      <h2>Text Search</h2>
      <p className="description">
        Search for videos using text queries. Choose between semantic search (metadata) or keyword search.
      </p>
      
      <form onSubmit={handleSearch} className="search-form">
        <div className="search-type-selector">
          <label className="radio-label">
            <input
              type="radio"
              name="searchType"
              value="metadata"
              checked={searchType === 'metadata'}
              onChange={(e) => setSearchType(e.target.value)}
            />
            <span className="radio-text">
              <strong>Semantic Search</strong>
              <small>Search by meaning and context</small>
            </span>
          </label>
          
          <label className="radio-label">
            <input
              type="radio"
              name="searchType"
              value="keyword"
              checked={searchType === 'keyword'}
              onChange={(e) => setSearchType(e.target.value)}
            />
            <span className="radio-text">
              <strong>Keyword Search</strong>
              <small>Search by exact keywords</small>
            </span>
          </label>
        </div>
        
        <div className="search-input-group">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter your search query..."
            className="search-input"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="search-button"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
        
        {error && <div className="error-message">{error}</div>}
      </form>
      
      {hasSearched && !loading && results.length === 0 && (
        <div className="no-results">
          No videos found matching your query.
        </div>
      )}
      
      {results.length > 0 && (
        <div className="search-results">
          <h4>Search Results ({results.length}):</h4>
          <div className="results-list">
            {results.map((result, index) => (
              <div key={index} className="result-item">
                <h5>{result.title || 'Untitled Video'}</h5>
                {result.description && (
                  <p className="result-description">{result.description}</p>
                )}
                {result.link && (
                  <a 
                    href={result.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="result-link"
                  >
                    View Video →
                  </a>
                )}
                {result.score && (
                  <span className="result-score">
                    Relevance: {Math.round(result.score * 100)}%
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {hasSearched && (
        <button onClick={handleReset} className="reset-button">
          New Search
        </button>
      )}
      
      <style>{`
        .text-search-container {
          padding: 20px;
          max-width: 800px;
          margin: 0 auto;
        }
        
        .text-search-container h2 {
          color: #333;
          margin-bottom: 10px;
        }
        
        .description {
          color: #666;
          margin-bottom: 20px;
        }
        
        .search-form {
          margin-bottom: 20px;
        }
        
        .search-type-selector {
          display: flex;
          gap: 20px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        
        .radio-label {
          flex: 1;
          min-width: 200px;
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 15px;
          background: #f8f9fa;
          border: 2px solid #ddd;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .radio-label:hover {
          border-color: #007bff;
        }
        
        .radio-label:has(input:checked) {
          border-color: #007bff;
          background: #f0f7ff;
        }
        
        .radio-label input {
          margin-top: 5px;
        }
        
        .radio-text {
          display: flex;
          flex-direction: column;
        }
        
        .radio-text strong {
          color: #333;
        }
        
        .radio-text small {
          color: #666;
          font-size: 12px;
        }
        
        .search-input-group {
          display: flex;
          gap: 10px;
        }
        
        .search-input {
          flex: 1;
          padding: 12px 16px;
          border: 2px solid #ddd;
          border-radius: 6px;
          font-size: 16px;
          transition: border-color 0.3s;
        }
        
        .search-input:focus {
          outline: none;
          border-color: #007bff;
        }
        
        .search-button {
          padding: 12px 24px;
          background: #007bff;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 16px;
          cursor: pointer;
          transition: background 0.3s;
        }
        
        .search-button:hover:not(:disabled) {
          background: #0056b3;
        }
        
        .search-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
        
        .reset-button {
          margin-top: 20px;
          padding: 10px 20px;
          background: #6c757d;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          cursor: pointer;
        }
        
        .reset-button:hover {
          background: #545b62;
        }
        
        .no-results {
          padding: 30px;
          text-align: center;
          color: #666;
          background: #f8f9fa;
          border-radius: 8px;
          margin-top: 20px;
        }
        
        .search-results {
          margin-top: 25px;
        }
        
        .search-results h4 {
          margin-bottom: 15px;
          color: #333;
        }
        
        .results-list {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        
        .result-item {
          padding: 20px;
          background: #f8f9fa;
          border-radius: 8px;
          border-left: 4px solid #007bff;
        }
        
        .result-item h5 {
          margin: 0 0 10px 0;
          color: #333;
          font-size: 18px;
        }
        
        .result-description {
          margin: 0 0 12px 0;
          color: #666;
          font-size: 14px;
          line-height: 1.5;
        }
        
        .result-link {
          display: inline-block;
          color: #007bff;
          text-decoration: none;
          font-weight: 500;
        }
        
        .result-link:hover {
          text-decoration: underline;
        }
        
        .result-score {
          display: block;
          margin-top: 8px;
          color: #28a745;
          font-size: 12px;
        }
        
        .error-message {
          padding: 12px;
          background: #f8d7da;
          color: #721c24;
          border-radius: 6px;
          margin-top: 15px;
        }
      `}</style>
    </div>
  );
};

export default TextSearch;
