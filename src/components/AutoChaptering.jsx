import { useState, useEffect } from 'react';
import { generateChapters, getChapterStatus } from '../services/api';

const AutoChaptering = () => {
  const [file, setFile] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [status, setStatus] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detailedError, setDetailedError] = useState(null);

  // Poll for status when jobId is set
  useEffect(() => {
    let interval;
    
    if (jobId && status !== 'completed' && status !== 'failed') {
      interval = setInterval(async () => {
        try {
          const result = await getChapterStatus(jobId);
          setStatus(result.status);
          setChapters(result.chapters || []);
          
          if (result.status === 'completed' || result.status === 'failed') {
            clearInterval(interval);
          }
        } catch (err) {
          console.error('Error fetching status:', err);
        }
      }, 2000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [jobId, status]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      setDetailedError(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a video file');
      return;
    }
    
    setLoading(true);
    setError(null);
    setDetailedError(null);
    setChapters([]);
    setStatus(null);
    
    try {
      console.log('Uploading file:', file.name, 'to /chapters/generate');
      const result = await generateChapters(file);
      console.log('Upload result:', result);
      setJobId(result.job_id);
      setStatus('processing');
    } catch (err) {
      console.error('Full error:', err);
      console.error('Error response:', err.response);
      setError(err.response?.data?.detail || err.message || 'Failed to start chapter generation');
      setDetailedError(JSON.stringify(err.response?.data || err, null, 2));
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setJobId(null);
    setStatus(null);
    setChapters([]);
    setError(null);
    setDetailedError(null);
    setLoading(false);
  };

  // Format timestamp to readable format
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="chaptering-container">
      <h2>Auto Chaptering</h2>
      <p className="description">
        Upload a video to automatically generate chapter markers using AI.
      </p>
      
      {!jobId ? (
        <form onSubmit={handleSubmit} className="upload-form">
          <div className="file-input-wrapper">
            <input
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              id="video-file"
              className="file-input"
            />
            <label htmlFor="video-file" className="file-label">
              {file ? file.name : 'Choose a video file'}
            </label>
          </div>
          
          {error && (
            <div className="error-container">
              <div className="error-message">{error}</div>
              {detailedError && (
                <details className="detailed-error">
                  <summary>Detailed Error</summary>
                  <pre>{detailedError}</pre>
                </details>
              )}
            </div>
          )}
          
          <button
            type="submit"
            disabled={loading || !file}
            className="submit-button"
          >
            {loading ? 'Uploading...' : 'Generate Chapters'}
          </button>
        </form>
      ) : (
        <div className="status-container">
          <div className="status-header">
            <span className={`status-badge status-${status}`}>
              {status === 'processing' ? 'Processing' : status}
            </span>
            {status === 'processing' && (
              <span className="progress-info">
                Processing your video...
              </span>
            )}
          </div>
          
          {status === 'completed' && chapters.length > 0 && (
            <div className="chapters-result">
              <h3>Generated Chapters</h3>
              <div className="chapters-list">
                {chapters.map((chapter, index) => (
                  <div key={index} className="chapter-item">
                    <span className="chapter-time">
                      {formatTime(chapter.start_time)}
                    </span>
                    <span className="chapter-title">
                      {chapter.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {status === 'completed' && chapters.length === 0 && (
            <div className="no-chapters">
              No chapters were generated. Try with a longer video.
            </div>
          )}
          
          {status === 'failed' && (
            <div className="error-message">
              Chapter generation failed. Please try again.
            </div>
          )}
          
          <button onClick={handleReset} className="reset-button">
            Upload Another Video
          </button>
        </div>
      )}
      
      <style>{`
        .chaptering-container {
          padding: 20px;
          max-width: 800px;
          margin: 0 auto;
        }
        
        .chaptering-container h2 {
          color: #333;
          margin-bottom: 10px;
        }
        
        .description {
          color: #666;
          margin-bottom: 20px;
        }
        
        .upload-form {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        
        .file-input-wrapper {
          position: relative;
        }
        
        .file-input {
          position: absolute;
          opacity: 0;
          width: 100%;
          height: 100%;
          cursor: pointer;
        }
        
        .file-label {
          display: block;
          padding: 40px 20px;
          border: 2px dashed #ccc;
          border-radius: 8px;
          text-align: center;
          cursor: pointer;
          background: #f9f9f9;
          transition: all 0.3s;
        }
        
        .file-label:hover {
          border-color: #007bff;
          background: #f0f7ff;
        }
        
        .submit-button, .reset-button {
          padding: 12px 24px;
          background: #007bff;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 16px;
          cursor: pointer;
          transition: background 0.3s;
        }
        
        .submit-button:hover:not(:disabled) {
          background: #0056b3;
        }
        
        .submit-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
        
        .reset-button {
          background: #6c757d;
          margin-top: 20px;
        }
        
        .reset-button:hover {
          background: #545b62;
        }
        
        .status-container {
          margin-top: 20px;
        }
        
        .status-header {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-bottom: 20px;
        }
        
        .status-badge {
          padding: 8px 16px;
          border-radius: 20px;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 14px;
        }
        
        .status-processing {
          background: #fff3cd;
          color: #856404;
        }
        
        .status-completed {
          background: #d4edda;
          color: #155724;
        }
        
        .status-failed {
          background: #f8d7da;
          color: #721c24;
        }
        
        .progress-info {
          color: #666;
        }
        
        .chapters-result h3 {
          margin-bottom: 15px;
          color: #333;
        }
        
        .chapters-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        
        .chapter-item {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 12px 15px;
          background: #f8f9fa;
          border-radius: 6px;
          border-left: 4px solid #007bff;
        }
        
        .chapter-time {
          font-weight: bold;
          color: #007bff;
          font-family: monospace;
          font-size: 16px;
        }
        
        .chapter-title {
          color: #333;
        }
        
        .no-chapters {
          padding: 20px;
          text-align: center;
          color: #666;
          background: #f8f9fa;
          border-radius: 6px;
        }
        
        .error-container {
          margin-bottom: 15px;
        }
        
        .error-message {
          padding: 12px;
          background: #f8d7da;
          color: #721c24;
          border-radius: 6px;
        }
        
        .detailed-error {
          margin-top: 10px;
          padding: 10px;
          background: #f0f0f0;
          border-radius: 4px;
          font-size: 12px;
        }
        
        .detailed-error summary {
          cursor: pointer;
          font-weight: bold;
        }
        
        .detailed-error pre {
          margin-top: 10px;
          white-space: pre-wrap;
          word-wrap: break-word;
        }
      `}</style>
    </div>
  );
};

export default AutoChaptering;
