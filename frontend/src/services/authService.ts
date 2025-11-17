import axios from 'axios';

const API_BASE_URL = (import.meta as any).env?.VITE_USER_SERVICE_URL || 'http://localhost:8081';

interface LoginRequest {
  username: string;
  password: string;
}

interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface AuthResponse {
  token: string;
  user: {
    id: number;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

interface TokenValidationResponse {
  valid: boolean;
  user?: {
    id: number;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  message?: string;
}

class AuthService {
  private apiClient = axios.create({
    baseURL: `${API_BASE_URL}/api/users`,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  async login(username: string, password: string): Promise<AuthResponse> {
    try {
      const response = await this.apiClient.post<AuthResponse>('/login', {
        username,
        password,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Login failed');
      }
      throw new Error('Network error occurred');
    }
  }

  async register(userData: RegisterRequest): Promise<AuthResponse> {
    try {
      const response = await this.apiClient.post<AuthResponse>('/register', userData);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Registration failed');
      }
      throw new Error('Network error occurred');
    }
  }

  async validateToken(token: string): Promise<TokenValidationResponse> {
    try {
      const response = await this.apiClient.post<TokenValidationResponse>('/validate-token', {
        token,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          valid: false,
          message: error.response?.data?.message || 'Token validation failed',
        };
      }
      return {
        valid: false,
        message: 'Network error occurred',
      };
    }
  }

  async getUserProfile(userId: number) {
    try {
      const response = await this.apiClient.get(`/profile/${userId}`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Failed to fetch user profile');
      }
      throw new Error('Network error occurred');
    }
  }

  setAuthToken(token: string) {
    this.apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  removeAuthToken() {
    delete this.apiClient.defaults.headers.common['Authorization'];
  }
}

export const authService = new AuthService();