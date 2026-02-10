import axios from 'axios';

/**
 * API Service Client
 * 
 * PURPOSE:
 * Centralized place for all API calls to the backend
 * Handles base URL, error handling, request formatting, retries, and timeouts
 * 
 * BENEFITS:
 * - Consistent error handling across the app
 * - Automatic retries for transient failures
 * - Helpful error messages for debugging
 * - Easy to modify headers or base URL in one place
 * - Type-safe API calls (TypeScript)
 * 
 * ERROR HANDLING:
 * - Network errors: Checked with helpful suggestion to start backend
 * - Timeout errors: Retried up to 3 times automatically
 * - Server errors: Logged with full context
 * - Validation errors: User-friendly messages
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const REQUEST_TIMEOUT = 10000; // 10 seconds
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Create axios instance with base URL pointing to backend
const api = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Retry logic for failed requests
 * Automatically retries on network errors or 5xx status codes
 */
let retryCount = 0;

api.interceptors.response.use(
  (response) => {
    retryCount = 0; // Reset on success
    return response;
  },
  async (error) => {
    // Check if this is a retriable error
    const isNetworkError = !error.response;
    const isServerError = error.response?.status >= 500;
    const isTimeout = error.code === 'ECONNABORTED';

    const shouldRetry =
      (isNetworkError || isServerError || isTimeout) &&
      retryCount < MAX_RETRIES;

    if (shouldRetry) {
      retryCount++;
      console.warn(
        `[API Retry] Attempt ${retryCount}/${MAX_RETRIES} after ${RETRY_DELAY}ms...`
      );
      
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
      return api(error.config);
    }

    // Build user-friendly error message
    let errorMessage = 'Network error';
    let suggestion = '';

    if (isNetworkError) {
      errorMessage = 'Cannot connect to backend server';
      suggestion =
        'Make sure backend is running: npm run dev (from backend folder)';
    } else if (isTimeout) {
      errorMessage = 'Backend server is slow to respond';
      suggestion = 'The server might be overloaded. Please try again.';
    } else if (error.response?.status === 404) {
      errorMessage = 'Backend endpoint not found';
      suggestion = 'API URL might be incorrect';
    } else if (error.response?.status === 500) {
      // Try different error field names from backend
      errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.response?.data?.details ||
        'Server error';
      suggestion = '';
    }

    // Enhanced error logging with full context
    console.error(
      `[API Error] Status: ${error.response?.status || 'N/A'} | Message: ${errorMessage} | URL: ${error.config?.url || 'N/A'} | Method: ${error.config?.method || 'N/A'}`
    );
    if (error.response?.data?.error) {
      console.error(`[API Error] Server Error: ${error.response.data.error}`);
    }
    if (suggestion) {
      console.error(`[API Error] Suggestion: ${suggestion}`);
    }

    // Create a custom error object with helpful info
    const customError = new Error(errorMessage) as any;
    customError.suggestion = suggestion;
    customError.status = error.response?.status;
    customError.originalError = error;

    return Promise.reject(customError);
  }
);

// ============================================
// DOCUMENT API ENDPOINTS
// ============================================

/**
 * Creates a new document in the knowledge base
 * @param title - Document title
 * @param content - Document text content
 * @returns Created document with ID and chunk count
 */
export async function createDocument(title: string, content: string) {
  const response = await api.post('/documents', { title, content });
  return response.data;
}

/**
 * Fetches all documents from the knowledge base
 * @param search - Optional search term to filter documents
 * @returns Array of documents with metadata
 */
export async function listDocuments(search?: string) {
  const response = await api.get('/documents', {
    params: search ? { search } : {},
  });
  return response.data;
}

/**
 * Fetches a single document by ID
 * @param id - Document ID
 * @returns Document with full content
 */
export async function getDocument(id: string) {
  const response = await api.get(`/documents/${id}`);
  return response.data;
}

/**
 * Deletes a document and all its chunks
 * @param id - Document ID to delete
 * @returns Success confirmation
 */
export async function deleteDocument(id: string) {
  const response = await api.delete(`/documents/${id}`);
  return response.data;
}

// ============================================
// Q&A API ENDPOINT
// ============================================

/**
 * Asks a question to the AI based on knowledge base
 * @param question - User's question
 * @param mode - "all" for all documents or "single" for specific document
 * @param documentId - Required if mode is "single"
 * @returns AI-generated answer with citations
 */
export async function askQuestion(
  question: string,
  mode: 'all' | 'single' = 'all',
  documentId?: string
) {
  const response = await api.post('/qa', {
    question,
    mode,
    documentId: mode === 'single' ? documentId : undefined,
  });
  return response.data;
}

// ============================================
// HEALTH CHECK & CONNECTION VALIDATION
// ============================================

/**
 * Checks if the backend is running
 * @returns Health status and MongoDB connection status
 */
export async function checkHealth() {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error: any) {
    return {
      status: 'error',
      error: error.message,
      suggestion: error.suggestion,
      mongodb: 'disconnected',
      apiUrl: API_URL,
    };
  }
}

/**
 * Validates backend connection before making requests
 * Shows helpful error messages if backend is not running
 * @returns true if backend is reachable, false otherwise
 */
export async function validateBackendConnection(): Promise<{
  connected: boolean;
  message: string;
  apiUrl: string;
}> {
  try {
    const health = await checkHealth();
    
    if (health.status === 'ok' && health.mongodb === 'connected') {
      return {
        connected: true,
        message: 'Backend and database connected',
        apiUrl: API_URL,
      };
    } else if (health.status === 'ok') {
      return {
        connected: false,
        message: 'Backend running but MongoDB not connected. Check MONGO_URI in backend/.env',
        apiUrl: API_URL,
      };
    } else {
      return {
        connected: false,
        message: health.error || 'Backend connection error',
        apiUrl: API_URL,
      };
    }
  } catch (error: any) {
    return {
      connected: false,
      message: error.suggestion || 'Cannot reach backend server',
      apiUrl: API_URL,
    };
  }
}
