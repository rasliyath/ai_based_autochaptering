import axios from 'axios';

// Configure the base URL for the API
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://10.10.13.52:8000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // Don't set withCredentials with allow_origin: * 
  // It causes CORS issues
});

// =============================================================================
// AUTO CHAPTERING API
// =============================================================================

/**
 * Upload a video file to generate chapters
 * @param {File} file - The video file
 * @returns {Promise} - Job ID and status URL
 */
export const generateChapters = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/chapters/generate', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  
  return response.data;
};

/**
 * Get the status of a chapter generation job
 * @param {string} jobId - The job ID
 * @returns {Promise} - Job status including chapters
 */
export const getChapterStatus = async (jobId) => {
  const response = await api.get(`/chapters/status/${jobId}`);
  return response.data;
};

// =============================================================================
// SEARCH API - VOICE SEARCH (Speech to Text)
// =============================================================================

/**
 * Convert audio to text using the API
 * @param {File} audioFile - The audio file
 * @returns {Promise} - Transcribed text
 */
export const speechToText = async (audioFile) => {
  const formData = new FormData();
  formData.append('file', audioFile);
  
  const response = await api.post('/smartsearch/speech-to-text', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  
  return response.data;
};

/**
 * Translate text to English
 * @param {string} text - Text to translate
 * @param {string} lang - Source language code
 * @returns {Promise} - Translated text
 */
export const translateText = async (text, lang = 'en') => {
  const response = await api.get('/smartsearch/translate', {
    params: { text, lang },
  });
  return response.data;
};

// =============================================================================
// SEARCH API - SEMANTIC SEARCH
// =============================================================================

/**
 * Search videos by metadata (semantic search)
 * @param {string} query - Search query
 * @returns {Promise} - Search results
 */
export const searchByMetadata = async (query) => {
  const response = await api.get(`/semantic_search/search-by-metadata/${encodeURIComponent(query)}`);
  return response.data;
};

/**
 * Search videos by keyword
 * @param {string} query - Search query
 * @returns {Promise} - Search results
 */
export const searchByKeyword = async (query) => {
  const response = await api.get(`/semantic_search/search-by-keyword/${encodeURIComponent(query)}`);
  return response.data;
};

/**
 * Add video metadata to Elasticsearch
 * @param {Object} data - Metadata including title, link, description
 * @returns {Promise} - Result
 */
export const addMetadata = async (data) => {
  const response = await api.post('/semantic_search/add-metadata', data);
  return response.data;
};

// =============================================================================
// HEALTH CHECK
// =============================================================================

/**
 * Check if the API is running
 * @returns {Promise} - Health status
 */
export const healthCheck = async () => {
  const response = await api.get('/');
  return response.data;
};

export default api;
