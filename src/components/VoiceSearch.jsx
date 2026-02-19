import { useState, useRef, useEffect } from 'react';
import { speechToText, translateText, searchByMetadata, searchByKeyword } from '../services/api';

// Helper function to convert audio buffer to WAV format
const bufferToWav = (buffer, len) => {
  const numOfChan = buffer.numberOfChannels;
  const length = len * numOfChan * 2 + 44;
  const outBuffer = new ArrayBuffer(length);
  const view = new DataView(outBuffer);
  const channels = [];
  let i;
  let sample;
  let offset = 0;
  let pos = 0;

  // write WAV header
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); // file length - 8
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // length = 16
  setUint16(1); // PCM (uncompressed)
  setUint16(numOfChan);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
  setUint16(numOfChan * 2); // block-align
  setUint16(16); // 16-bit (hardcoded in this case)

  setUint32(0x61746164); // "data" - chunk
  setUint32(length - pos - 4); // chunk length

  // write interleaved data
  for (i = 0; i < buffer.numberOfChannels; i++)
    channels.push(buffer.getChannelData(i));

  while (pos < len) {
    for (i = 0; i < numOfChan; i++) {
      // interleave channels
      sample = Math.max(-1, Math.min(1, channels[i][pos])); // clamp
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0; // scale to 16-bit signed int
      view.setInt16(44 + offset, sample, true); // write 16-bit sample
      offset += 2;
    }
    pos++;
  }

  return new Blob([outBuffer], { type: 'audio/wav' });

  function setUint16(data) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data) {
    view.setUint32(pos, data, true);
    pos += 4;
  }
};

const VoiceSearch = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioFile, setAudioFile] = useState(null);
  const [transcribedText, setTranscribedText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [audioChunks, setAudioChunks] = useState([]);
  const audioRef = useRef(null);
  const audioContextRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const destRef = useRef(null);
  const recorderNodeRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      setError(null);
      setAudioFile(null);
      setTranscribedText('');
      setTranslatedText('');
      setSearchResults([]);
      setAudioChunks([]);
      
      // Get audio stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      
      // Create audio context for recording
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;
      
      // Create MediaStreamAudioDestinationNode
      const dest = audioContext.createMediaStreamDestination();
      destRef.current = dest;
      
      // Connect microphone to destination
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(dest);
      
      // Create MediaRecorder from the destination stream
      // Use audio/webm which is widely supported
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(dest.stream, { mimeType });
      mediaRecorderRef.current = recorder;
      
      const chunks = [];
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      recorder.onstop = async () => {
        try {
          // Create blob from chunks
          const webmBlob = new Blob(chunks, { type: mimeType });
          
          // Convert to ArrayBuffer
          const arrayBuffer = await webmBlob.arrayBuffer();
          
          // Decode audio data
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
          
          // Convert to WAV
          const wavBlob = bufferToWav(audioBuffer, audioBuffer.length);
          
          const file = new File([wavBlob], 'recording.wav', { type: 'audio/wav' });
          setAudioFile(file);
          
          // Create audio URL for playback
          if (audioRef.current) {
            audioRef.current.src = URL.createObjectURL(wavBlob);
          }
        } catch (err) {
          console.error('Error converting audio:', err);
          setError('Failed to process audio recording');
        }
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      recorder.start(100); // Collect data every 100ms
      setIsRecording(true);
    } catch (err) {
      setError('Could not access microphone. Please allow microphone access.');
      console.error('Error starting recording:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleProcessAudio = async () => {
    if (!audioFile) {
      setError('Please record audio first');
      return;
    }
    
    setProcessing(true);
    setError(null);
    setTranscribedText('');
    setTranslatedText('');
    setSearchResults([]);
    
    try {
      // Step 1: Convert speech to text
      const sttResult = await speechToText(audioFile);
      
      // Check if there was an error
      if (sttResult.error) {
        setError(`Speech-to-text error: ${sttResult.error}`);
        setProcessing(false);
        return;
      }
      
      if (!sttResult.text || !sttResult.text.trim()) {
        setError('No speech detected in the recording. Please try again.');
        setProcessing(false);
        return;
      }
      
      setTranscribedText(sttResult.text);
      
      // Step 2: Translate to English if needed
      let searchText = sttResult.text;
      
      if (sttResult.detected_language && sttResult.detected_language !== 'en') {
        const translateResult = await translateText(
          sttResult.text,
          sttResult.detected_language
        );
        setTranslatedText(translateResult.translated_text || '');
        searchText = translateResult.translated_text || sttResult.text;
      } else {
        setTranslatedText(sttResult.text);
      }
      
      // Step 3: Search using the transcribed/translated text (use keyword search like Streamlit UI)
      if (searchText) {
        const searchResult = await searchByKeyword(searchText);
        setSearchResults(searchResult.results || []);
      }
    } catch (err) {
      console.error('Processing error:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to process audio');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setAudioFile(null);
    setTranscribedText('');
    setTranslatedText('');
    setSearchResults([]);
    setError(null);
    setIsRecording(false);
  };

  return (
    <div className="voice-search-container">
      <h2>Voice Search</h2>
      <p className="description">
        Record your voice query to search for videos using speech-to-text and semantic search.
      </p>
      
      <div className="recording-controls">
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          className={`record-button ${isRecording ? 'recording' : ''}`}
        >
          {isRecording ? '⏹ Stop Recording' : '🎤 Start Recording'}
        </button>
        
        {isRecording && (
          <span className="recording-indicator">
            Recording...
          </span>
        )}
      </div>
      
      {audioFile && !isRecording && (
        <div className="audio-preview">
          <h4>Recording Preview</h4>
          <audio ref={audioRef} controls />
          <button
            onClick={handleProcessAudio}
            disabled={processing}
            className="process-button"
          >
            {processing ? 'Processing...' : 'Search'}
          </button>
        </div>
      )}
      
      {error && <div className="error-message">{error}</div>}
      
      {(transcribedText || translatedText) && (
        <div className="text-results">
          {transcribedText && (
            <div className="transcribed-text">
              <h4>Transcribed Text:</h4>
              <p>{transcribedText}</p>
            </div>
          )}
          
          {translatedText && translatedText !== transcribedText && (
            <div className="translated-text">
              <h4>Translated to English:</h4>
              <p>{translatedText}</p>
            </div>
          )}
        </div>
      )}
      
      {searchResults.length > 0 && (
        <div className="search-results">
          <h4>Search Results:</h4>
          <div className="results-list">
            {searchResults.map((result, index) => (
              <div key={index} className="result-item">
                <h5>{result.title || result.name || 'Untitled'}</h5>
                <p>{result.description || 'No description available'}</p>
                {result.link && (
                  <a href={result.link} target="_blank" rel="noopener noreferrer">
                    View Video
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {searchResults.length === 0 && translatedText && !processing && !error && (
        <div className="no-results">
          No results found for your query.
        </div>
      )}
      
      {(audioFile || transcribedText) && (
        <button onClick={handleReset} className="reset-button">
          Start Over
        </button>
      )}
      
      <style>{`
        .voice-search-container {
          padding: 20px;
          max-width: 800px;
          margin: 0 auto;
        }
        
        .voice-search-container h2 {
          color: #333;
          margin-bottom: 10px;
        }
        
        .description {
          color: #666;
          margin-bottom: 20px;
        }
        
        .recording-controls {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-bottom: 20px;
        }
        
        .record-button {
          padding: 15px 30px;
          background: #dc3545;
          color: white;
          border: none;
          border-radius: 50px;
          font-size: 16px;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .record-button:hover {
          background: #c82333;
        }
        
        .record-button.recording {
          background: #28a745;
          animation: pulse 1.5s infinite;
        }
        
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(40, 167, 69, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(40, 167, 69, 0); }
          100% { box-shadow: 0 0 0 0 rgba(40, 167, 69, 0); }
        }
        
        .recording-indicator {
          color: #dc3545;
          font-weight: bold;
          animation: blink 1s infinite;
        }
        
        @keyframes blink {
          50% { opacity: 0.5; }
        }
        
        .audio-preview {
          margin: 20px 0;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 8px;
        }
        
        .audio-preview h4 {
          margin-bottom: 15px;
          color: #333;
        }
        
        .audio-preview audio {
          width: 100%;
          margin-bottom: 15px;
        }
        
        .process-button, .reset-button {
          padding: 10px 20px;
          background: #007bff;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          cursor: pointer;
          transition: background 0.3s;
        }
        
        .process-button:hover:not(:disabled), .reset-button:hover {
          background: #0056b3;
        }
        
        .process-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
        
        .reset-button {
          margin-top: 20px;
          background: #6c757d;
        }
        
        .text-results {
          margin: 20px 0;
        }
        
        .transcribed-text, .translated-text {
          margin-bottom: 15px;
          padding: 15px;
          background: #f8f9fa;
          border-radius: 6px;
        }
        
        .transcribed-text h4, .translated-text h4, .search-results h4 {
          margin-bottom: 10px;
          color: #333;
        }
        
        .transcribed-text p, .translated-text p {
          color: #555;
          margin: 0;
        }
        
        .search-results {
          margin-top: 20px;
        }
        
        .results-list {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        
        .result-item {
          padding: 15px;
          background: #f8f9fa;
          border-radius: 6px;
          border-left: 4px solid #007bff;
        }
        
        .result-item h5 {
          margin: 0 0 8px 0;
          color: #333;
        }
        
        .result-item p {
          margin: 0 0 10px 0;
          color: #666;
          font-size: 14px;
        }
        
        .result-item a {
          color: #007bff;
          text-decoration: none;
        }
        
        .result-item a:hover {
          text-decoration: underline;
        }
        
        .no-results {
          padding: 20px;
          text-align: center;
          color: #666;
          background: #f8f9fa;
          border-radius: 6px;
          margin-top: 20px;
        }
        
        .error-message {
          padding: 12px;
          background: #f8d7da;
          color: #721c24;
          border-radius: 6px;
          margin-bottom: 15px;
        }
      `}</style>
    </div>
  );
};

export default VoiceSearch;
