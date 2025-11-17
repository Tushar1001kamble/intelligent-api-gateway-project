// Common types for the application

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface ServiceHealthStatus {
  name: string;
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  responseTime: number;
  instances: number;
  lastChecked: string;
}

export interface RateLimitConfig {
  service: string;
  ipLimit: number;
  userLimit: number;
  windowSize: string;
  lastUpdated: string;
}

export interface RateLimitStatus {
  key: string;
  remainingTokens: number;
  capacity: number;
  refillRatePerSecond: number;
  usagePercentage: number;
  lastRefillTimestamp: number;
}

export interface RateLimitMetrics {
  currentLimits: {
    userLimitPerMinute: number;
    ipLimitPerMinute: number;
  };
  userHistory: {
    currentLimit: number;
    previousLimit: number;
    hasChanged: boolean;
    changePercentage: number;
    updatedAt: string;
  };
  ipHistory: {
    currentLimit: number;
    previousLimit: number;
    hasChanged: boolean;
    changePercentage: number;
    updatedAt: string;
  };
  timestamp: number;
}

export interface PredictionStats {
  totalPredictionsProcessed: number;
  successfulAdjustments: number;
  successRate: number;
  activeFeedbackEntries: number;
  duplicateDetectionEntries: number;
  timestamp: number;
}

export interface PredictionEffectiveness {
  totalFeedbackEntries: number;
  averageConfidence: number;
  averagePredictedRps: number;
  successfulAdjustments: number;
  timestamp: number;
}

export interface RateLimitUpdateRequest {
  type: 'ip' | 'user';
  identifier?: string;
  newLimit: number;
}

export interface GlobalRateLimitUpdateRequest {
  type: 'ip' | 'user';
  newLimit: number;
}

export interface GatewayRequest {
  timestamp: string;
  ip: string;
  userId?: string;
  route: string;
  method: string;
  status: number;
  latency: number;
  userAgent: string;
  requestId: string;
}

export interface PredictionData {
  windowStart: string;
  windowEnd: string;
  service: string;
  predictedRps: number;
  confidence: number;
  scaleFlag: boolean;
  newRateLimit?: number;
}

export interface TrafficMetrics {
  totalRequests: number;
  requestsPerSecond: number;
  averageLatency: number;
  errorRate: number;
  topRoutes: Array<{
    route: string;
    count: number;
    averageLatency: number;
  }>;
}

export interface NotificationItem {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

// Navigation types
export interface NavigationItem {
  name: string;
  path: string;
  icon: React.ReactNode;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

// Component prop types
export interface LayoutProps {
  children: React.ReactNode;
}

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface NavbarProps {
  onMenuClick: () => void;
}

export interface ServiceHealthCardProps {
  service: ServiceHealthStatus;
}

export interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  changeType?: 'increase' | 'decrease';
  icon?: React.ReactNode;
  loading?: boolean;
}

export interface ChartDataPoint {
  timestamp: string;
  value: number;
  label?: string;
}

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
}

export interface InputProps {
  label?: string;
  error?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'password' | 'number';
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface TableColumn<T> {
  key: keyof T;
  header: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

export interface TableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}

// Context types
export interface RealTimeContextType {
  isConnected: boolean;
  lastUpdate: string | null;
  subscribe: (channel: string, callback: (data: any) => void) => void;
  unsubscribe: (channel: string) => void;
}

export interface ErrorContextType {
  errors: string[];
  addError: (error: string) => void;
  removeError: (index: number) => void;
  clearErrors: () => void;
}

export interface LoadingContextType {
  isLoading: boolean;
  setLoading: (loading: boolean) => void;
  loadingMessage?: string;
  setLoadingMessage: (message: string) => void;
}