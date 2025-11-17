// API endpoints
export const API_ENDPOINTS = {
  INGEST: '/ingest',
  REQUESTS: '/requests',
  METRICS: '/metrics/overview',
  ERRORS: '/errors/status',
  RATE_LIMITS: '/rate-limits',
  TRAFFIC: '/traffic',
  LOGS: '/logs',
  SERVICE_HEALTH: '/service-health',
  ALERTS: '/alerts',
  KEYS: '/keys',
}

// Polling intervals (in milliseconds)
export const POLLING_INTERVALS = {
  OVERVIEW_METRICS: 5000,      // 5 seconds - Critical real-time data
  RATE_LIMITING: 10000,        // 10 seconds - Rate limiting status
  TRAFFIC_DATA: 15000,         // 15 seconds - Traffic analysis
  SERVICE_HEALTH: 30000,       // 30 seconds - Service health checks
  LOGS: 10000,                 // 10 seconds - Recent logs
  ALERTS: 5000,                // 5 seconds - Active alerts
  API_KEYS: 60000,             // 1 minute - API keys (less frequent)
  
  // Reduced intervals for inactive users
  INACTIVE_MULTIPLIER: 3,      // Multiply intervals by 3 when user is inactive
  
  // Manual refresh cooldown
  MANUAL_REFRESH_COOLDOWN: 2000, // 2 seconds minimum between manual refreshes
}

// Chart colors
export const CHART_COLORS = {
  primary: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#06b6d4',
  secondary: '#6b7280',
}

// Status colors
export const STATUS_COLORS = {
  up: 'text-success-600 bg-success-50',
  down: 'text-danger-600 bg-danger-50',
  warning: 'text-warning-600 bg-warning-50',
}

// Time range options
export const TIME_RANGES = [
  { label: 'Last 15 minutes', value: '15min' },
  { label: 'Last hour', value: '1hour' },
  { label: 'Last day', value: '1day' },
  { label: 'Last week', value: '7days' },
]

// Traffic analysis specific constants
export const TRAFFIC_TIME_RANGES = [
  { label: 'Last 15 minutes', value: '15min' },
  { label: 'Last hour', value: '1hour' },
  { label: 'Last day', value: '1day' },
]

export const TRAFFIC_GROUP_BY_OPTIONS = [
  { label: 'By Endpoint', value: 'endpoint' },
  { label: 'By Client', value: 'client' },
  { label: 'By Hour', value: 'hour' },
  { label: 'By Day', value: 'day' },
]

// Chart color palette for multiple series
export const CHART_COLOR_PALETTE = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1'
]

export default {
  API_ENDPOINTS,
  POLLING_INTERVALS,
  CHART_COLORS,
  STATUS_COLORS,
  TIME_RANGES,
}