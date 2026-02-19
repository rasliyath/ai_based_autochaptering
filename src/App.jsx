import { useState, useEffect } from 'react';
import AutoChaptering from './components/AutoChaptering';
import VoiceSearch from './components/VoiceSearch';
import TextSearch from './components/TextSearch';
import { healthCheck } from './services/api';

function App() {
  const [activeTab, setActiveTab] = useState('chapters');
  const [apiStatus, setApiStatus] = useState('checking');
  const [apiError, setApiError] = useState(null);
  const [apiUrl, setApiUrl] = useState('');

  // Check API health on mount
  useEffect(() => {
    const checkApiHealth = async () => {
      const url = import.meta.env.VITE_API_URL || 'https://uncasual-carole-nonpliantly.ngrok-free.dev';
      setApiUrl(url);
      
      try {
        await healthCheck();
        setApiStatus('connected');
      } catch (err) {
        console.error('API Health Check Error:', err);
        setApiStatus('disconnected');
        setApiError(err.response?.data?.detail || err.message || 'Could not connect to API server');
      }
    };

    checkApiHealth();
  }, []);

  const tabs = [
    { id: 'chapters', label: 'Auto Chaptering', icon: '📑' },
    { id: 'voice', label: 'Voice Search', icon: '🎤' },
    { id: 'text', label: 'Text Search', icon: '🔍' },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'chapters':
        return <AutoChaptering />;
      case 'voice':
        return <VoiceSearch />;
      case 'text':
        return <TextSearch />;
      default:
        return <AutoChaptering />;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>VTOTT AI Features</h1>
        <p className="subtitle">Video Auto-Chaptering, Voice & Text Search</p>
        
        <div className="api-debug-info">
          <span>API URL: <code>{apiUrl}</code></span>
        </div>
        
        <div className={`api-status ${apiStatus}`}>
          <span className="status-dot"></span>
          <span className="status-text">
            {apiStatus === 'checking' && 'Checking API...'}
            {apiStatus === 'connected' && 'API Connected'}
            {apiStatus === 'disconnected' && 'API Disconnected'}
          </span>
        </div>
        
        {apiError && (
          <div className="api-error-banner">
            {apiError}
          </div>
        )}
      </header>
      
      <nav className="app-nav">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </nav>
      
      <main className="app-content">
        {renderContent()}
      </main>
      
      <footer className="app-footer">
        <p>Powered by AI - Using Groq API & Elasticsearch</p>
      </footer>

      <style>{`
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          background: #f5f5f5;
          min-height: 100vh;
        }
        
        .app {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        
        .app-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 30px 20px;
          text-align: center;
        }
        
        .app-header h1 {
          font-size: 32px;
          margin-bottom: 8px;
        }
        
        .subtitle {
          font-size: 16px;
          opacity: 0.9;
          margin-bottom: 15px;
        }
        
        .api-debug-info {
          font-size: 12px;
          margin-bottom: 10px;
          opacity: 0.8;
        }
        
        .api-debug-info code {
          background: rgba(255,255,255,0.2);
          padding: 2px 6px;
          border-radius: 3px;
        }
        
        .api-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 20px;
          font-size: 13px;
        }
        
        .api-status.connected .status-dot {
          background: #4ade80;
        }
        
        .api-status.disconnected .status-dot {
          background: #f87171;
        }
        
        .api-status.checking .status-dot {
          background: #fbbf24;
          animation: pulse 1s infinite;
        }
        
        @keyframes pulse {
          50% { opacity: 0.5; }
        }
        
        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: white;
        }
        
        .api-error-banner {
          margin-top: 15px;
          padding: 10px 20px;
          background: rgba(248, 215, 218, 0.9);
          color: #721c24;
          border-radius: 6px;
          font-size: 14px;
        }
        
        .app-nav {
          display: flex;
          justify-content: center;
          background: white;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          padding: 0 20px;
        }
        
        .nav-tab {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 18px 30px;
          background: none;
          border: none;
          border-bottom: 3px solid transparent;
          cursor: pointer;
          transition: all 0.3s;
          font-size: 15px;
          color: #666;
        }
        
        .nav-tab:hover {
          background: #f8f9fa;
          color: #333;
        }
        
        .nav-tab.active {
          color: #667eea;
          border-bottom-color: #667eea;
        }
        
        .tab-icon {
          font-size: 18px;
        }
        
        .tab-label {
          font-weight: 500;
        }
        
        .app-content {
          flex: 1;
          padding: 30px 20px;
          max-width: 1200px;
          width: 100%;
          margin: 0 auto;
        }
        
        .app-footer {
          background: #333;
          color: white;
          text-align: center;
          padding: 20px;
          margin-top: auto;
        }
        
        .app-footer p {
          font-size: 14px;
          opacity: 0.8;
        }
        
        @media (max-width: 600px) {
          .app-header h1 {
            font-size: 24px;
          }
          
          .nav-tab {
            padding: 15px 20px;
            flex-direction: column;
            gap: 5px;
          }
          
          .tab-label {
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
