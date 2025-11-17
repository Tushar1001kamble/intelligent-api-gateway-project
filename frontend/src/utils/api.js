import axios from 'axios';
import { globalErrorHandler, classifyError, getUserFriendlyMessage } from './errorHandling';
import { showToast } from './toast';

// API configuration
const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  retryAttempts: 3,
  retryDelay: 1000,
  retryableStatuses: [408, 429, 500, 502, 503, 504],
};

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add timestamp to prevent caching
    config.params = {
      ...config.params,
      _t: Date.now(),
    };

    // Add API key if available
    const apiKey = localStorage.getItem('api_key');
    if (apiKey) {
      config.headers['X-API-Key'] = apiKey;
    }

    // Log request in development
    if (import.meta.env.DEV) {
      console.log(`🚀 ${config.method?.toUpperCase()} ${config.url}`, config.data || config.params);
    }

    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor with enhanced retry logic and error handling
api.interceptors.response.use(
  (response) => {
    // Log response in development
    if (import.meta.env.DEV) {
      console.log(`✅ ${response.config.method?.toUpperCase()} ${response.config.url}`, response.data);
    }
    return response.data;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const errorData = error.response?.data;

    // Enhanced retry logic
    const shouldRetry = (
      (!error.response || API_CONFIG.retryableStatuses.includes(status)) &&
      !originalRequest._retry &&
      originalRequest.method?.toLowerCase() === 'get' // Only retry GET requests by default
    );

    if (shouldRetry) {
      originalRequest._retry = true;
      originalRequest._retryCount = originalRequest._retryCount || 0;

      if (originalRequest._retryCount < API_CONFIG.retryAttempts) {
        originalRequest._retryCount++;
        
        // Exponential backoff with jitter
        const baseDelay = API_CONFIG.retryDelay * Math.pow(2, originalRequest._retryCount - 1);
        const jitter = Math.random() * 1000; // Add up to 1 second of jitter
        const delay = baseDelay + jitter;
        
        console.log(`Retrying request (${originalRequest._retryCount}/${API_CONFIG.retryAttempts}):`, originalRequest.url);
        
        // Show retry notification for user feedback (only once per request)
        // Disabled to prevent toast spam
        // if (originalRequest._retryCount === 1 && !originalRequest._toastShown) {
        //   originalRequest._toastShown = true;
        //   showToast.info(`Connection issue detected. Retrying...`, { duration: 2000 });
        // }
        
        await new Promise(resolve => setTimeout(resolve, delay));
        return api(originalRequest);
      } else {
        // Max retries reached (only show if not already shown)
        // Disabled to prevent toast spam
        // if (!originalRequest._errorToastShown) {
        //   originalRequest._errorToastShown = true;
        //   showToast.error('Unable to connect to the server. Please check your internet connection and try again.');
        // }
      }
    }

    // Create enhanced error object
    const apiError = {
      status,
      message: errorData?.error?.message || error.message || 'An unexpected error occurred',
      code: errorData?.error?.code || 'UNKNOWN_ERROR',
      details: errorData?.error?.details || null,
      timestamp: new Date().toISOString(),
      retryCount: originalRequest._retryCount || 0,
      config: {
        method: originalRequest.method,
        url: originalRequest.url,
        timeout: originalRequest.timeout
      }
    };

    // Classify and handle error
    const classification = classifyError(apiError);
    const userMessage = getUserFriendlyMessage(apiError);

    // Log error details
    console.error('API Error:', {
      error: apiError,
      classification,
      userMessage
    });

    // Handle specific error types
    switch (classification.type) {
      case 'AUTHENTICATION_ERROR':
        // Handle authentication errors (could trigger logout)
        if (window.handleAuthError) {
          window.handleAuthError(apiError);
        }
        break;
      
      case 'RATE_LIMIT_ERROR':
        // Handle rate limiting with specific message
        const retryAfter = error.response?.headers['retry-after'];
        if (retryAfter) {
          apiError.retryAfter = parseInt(retryAfter);
          apiError.message = `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`;
        }
        break;
    }

    return Promise.reject(apiError);
  }
);

// API methods for different endpoints
export const apiMethods = {
  // Metrics endpoints
  getOverviewMetrics: () => api.get('/metrics/overview'),
  getErrorsByStatus: () => api.get('/errors/status'),

  // Request endpoints
  getRequests: (params = {}) => api.get('/requests', { params }),
  ingestRequest: (data) => api.post('/ingest', data),

  // Rate limiting endpoints
  getRateLimits: () => api.get('/rate-limits'),
  updateRateLimit: (id, data) => api.put(`/rate-limits/${id}`, data),
  createRateLimit: (data) => api.post('/rate-limits', data),
  deleteRateLimit: (id) => api.delete(`/rate-limits/${id}`),

  // Traffic endpoints
  getTrafficData: (params = {}) => api.get('/traffic', { params }),
  getTopClients: (params = {}) => api.get('/traffic/top-clients', { params }),
  getPeakTimes: (params = {}) => api.get('/traffic/peak-times', { params }),

  // Logs endpoints
  getLogs: (params = {}) => api.get('/logs', { params }),
  exportLogs: async (params = {}, format = 'csv') => {
    const exportParams = {
      ...params,
      export_format: format,
      include_body: true
    };
    
    const response = await api.get('/logs', { 
      params: exportParams,
      responseType: 'blob'
    });
    
    return response;
  },

  // Service health endpoints
  getServiceHealth: () => api.get('/service-health'),
  updateServiceHealth: (id, data) => api.put(`/service-health/${id}`, data),

  // Alerts endpoints
  getAlerts: (params = {}) => api.get('/alerts', { params }),
  markAlertResolved: (id) => api.put(`/alerts/${id}/resolve`),
  deleteAlert: (id) => api.delete(`/alerts/${id}`),

  // API keys endpoints
  getApiKeys: () => api.get('/keys'),
  createApiKey: (data) => api.post('/keys', data),
  deleteApiKey: (id) => api.delete(`/keys/${id}`),

  // Endpoints discovery
  getEndpoints: () => api.get('/endpoints'),
  getEndpointsHealth: () => api.get('/endpoints/health'),

  // External APIs management
  getExternalApis: (params = {}) => api.get('/external-apis', { params }),
  createExternalApi: (data) => api.post('/external-apis', data),
  getExternalApi: (id) => api.get(`/external-apis/${id}`),
  updateExternalApi: (id, data) => api.put(`/external-apis/${id}`, data),
  deleteExternalApi: (id) => api.delete(`/external-apis/${id}`),
  testExternalApi: (id) => api.post(`/external-apis/${id}/test`),
  getExternalApiStatistics: (id) => api.get(`/external-apis/${id}/statistics`),
  
  // Detailed API analytics
  getExternalApiMetrics: (id) => api.get(`/external-apis/${id}/metrics`),
  getExternalApiHistory: (id, params = {}) => api.get(`/external-apis/${id}/history`, { params }),
  getExternalApiLogs: (id, params = {}) => api.get(`/external-apis/${id}/logs`, { params }),
  getExternalApiErrors: (id, params = {}) => api.get(`/external-apis/${id}/errors`, { params }),
  getExternalApiEndpoints: (id) => api.get(`/external-apis/${id}/endpoints`),
  getExternalApiAlerts: (id, params = {}) => api.get(`/external-apis/${id}/alerts`, { params }),
  
  // API-specific panel data
  getExternalApiRateLimits: (id) => api.get(`/external-apis/${id}/rate-limits`),
  getExternalApiTraffic: (id, params = {}) => api.get(`/external-apis/${id}/traffic`, { params }),
  getExternalApiHealth: (id) => api.get(`/external-apis/${id}/health`),
  
  // Real metrics data
  getMetricsOverview: (params = {}) => api.get('/metrics/overview', { params }),
};

// Utility functions
export const apiUtils = {
  // Check if error is network related
  isNetworkError: (error) => !error.status,
  
  // Check if error is server error (5xx)
  isServerError: (error) => error.status >= 500,
  
  // Check if error is client error (4xx)
  isClientError: (error) => error.status >= 400 && error.status < 500,
  
  // Format error message for display
  formatErrorMessage: (error) => {
    if (typeof error === 'string') return error;
    if (error.message) return error.message;
    return 'An unexpected error occurred';
  },

  // Create query string from params
  createQueryString: (params) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        searchParams.append(key, value);
      }
    });
    return searchParams.toString();
  },

  // Download file from blob response
  downloadFile: (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};

export default api;