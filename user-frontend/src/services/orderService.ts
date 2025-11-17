import api from './api';

export interface OrderItem {
  productId: number;
  quantity: number;
  unitPrice: number;
}

export interface CreateOrderRequest {
  items: OrderItem[];
}

export interface Order {
  id: number;
  userId: number;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

class OrderService {
  async createOrder(orderData: CreateOrderRequest): Promise<Order> {
    try {
      const response = await api.post<Order>('/orders', orderData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to create order');
    }
  }

  async getOrder(orderId: number): Promise<Order> {
    try {
      const response = await api.get<Order>(`/orders/${orderId}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch order');
    }
  }

  async getUserOrders(userId: number): Promise<Order[]> {
    try {
      const response = await api.get<Order[]>(`/orders/user/${userId}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch user orders');
    }
  }

  async updateOrderStatus(orderId: number, status: string): Promise<Order> {
    try {
      const response = await api.put<Order>(`/orders/${orderId}/status`, { status });
      return response.data;
    } catch (error) {
      throw new Error('Failed to update order status');
    }
  }
}

export const orderService = new OrderService();