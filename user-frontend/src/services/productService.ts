import api from './api';
import { Product, Category, PaginatedResponse } from '../types';

class ProductService {
  async getAllProducts(search?: string, categoryId?: number): Promise<Product[]> {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (categoryId) params.append('category', categoryId.toString());
      
      const response = await api.get<PaginatedResponse<Product>>(`/api/products?${params.toString()}`);
      return response.data.content; // Extract content from paginated response
    } catch (error) {
      throw new Error('Failed to fetch products');
    }
  }

  async getProductsPaged(page: number = 0, size: number = 12): Promise<PaginatedResponse<Product>> {
    try {
      const response = await api.get<PaginatedResponse<Product>>(`/api/products/paged?page=${page}&size=${size}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch products');
    }
  }

  async getProductById(id: number): Promise<Product> {
    try {
      const response = await api.get<Product>(`/api/products/${id}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch product');
    }
  }

  async getAllCategories(): Promise<Category[]> {
    try {
      const response = await api.get<Category[]>('/api/categories');
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch categories');
    }
  }

  async validateStock(productId: number, quantity: number): Promise<boolean> {
    try {
      const response = await api.get(`/api/products/${productId}/stock?quantity=${quantity}`);
      return response.data.available;
    } catch (error) {
      throw new Error('Failed to validate stock');
    }
  }

  // Alias method for backward compatibility
  async getCategories(): Promise<Category[]> {
    return this.getAllCategories();
  }
}

export const productService = new ProductService();