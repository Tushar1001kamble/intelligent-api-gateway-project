import api from './api';
import { AuthResponse, User } from '../types';
import axios from 'axios';

interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface TokenValidationResponse {
  valid: boolean;
  user?: User;
  message?: string;
}

class AuthService {
  async login(username: string, password: string): Promise<AuthResponse> {
    try {
      const response = await api.post<AuthResponse>('/api/users/login', {
        username,
        password,
      });
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Login failed');
      }
      throw new Error('Network error occurred');
    }
  }

  async register(userData: RegisterRequest): Promise<AuthResponse> {
    try {
      const response = await api.post<AuthResponse>('/api/users/register', userData);
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Registration failed');
      }
      throw new Error('Network error occurred');
    }
  }

  async validateToken(token: string): Promise<TokenValidationResponse> {
    try {
      const response = await api.post<TokenValidationResponse>('/api/users/validate-token', {
        token,
      });
      return response.data;
    } catch (error) {
      return {
        valid: false,
        message: 'Token validation failed',
      };
    }
  }

  setAuthToken(token: string) {
    localStorage.setItem('authToken', token);
  }

  removeAuthToken() {
    localStorage.removeItem('authToken');
  }

  getAuthToken(): string | null {
    return localStorage.getItem('authToken');
  }
}

export const authService = new AuthService();