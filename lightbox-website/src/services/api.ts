/**
 * API Service for LightArts Backend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Token management
const getToken = () => localStorage.getItem('lightarts_token');
const setToken = (token: string) => localStorage.setItem('lightarts_token', token);
const removeToken = () => localStorage.removeItem('lightarts_token');

// Generic fetch wrapper
async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  
  const headers: HeadersInit = {
    ...options.headers,
  };
  
  // Add auth header if token exists
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  
  // Add content-type for JSON (unless it's FormData)
  if (!(options.body instanceof FormData)) {
    (headers as Record<string, string>)['Content-Type'] = 'application/json';
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'API request failed');
  }
  
  return data;
}

// ============ Types ============

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  frame_color: string;
  image_url: string | null;
  is_custom: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: number;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  customer_address: string;
  product_id: number | null;
  product: Product | null;
  is_custom_order: boolean;
  custom_image_url: string | null;
  processed_image_url: string | null;
  processing_type: 'pencil_sketch' | 'background_removal' | null;
  frame_color: string;
  quantity: number;
  total_price: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Admin {
  id: number;
  username: string;
  created_at: string;
}

export interface CustomOptions {
  frame_colors: Array<{ id: string; name: string; hex: string }>;
  processing_types: Array<{ id: string; name: string; description: string }>;
  base_price: number;
}

export interface OrderStats {
  total_orders: number;
  pending_orders: number;
  processing_orders: number;
  completed_orders: number;
  custom_orders: number;
  total_revenue: number;
}

// ============ Auth API ============

export const authAPI = {
  login: async (username: string, password: string) => {
    const response = await fetchAPI<{
      message: string;
      access_token: string;
      admin: Admin;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    
    setToken(response.access_token);
    return response;
  },
  
  logout: () => {
    removeToken();
  },
  
  getMe: () => fetchAPI<{ admin: Admin }>('/api/auth/me'),
  
  changePassword: (currentPassword: string, newPassword: string) =>
    fetchAPI<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    }),
  
  isAuthenticated: () => !!getToken(),
};

// ============ Products API ============

export const productsAPI = {
  // Public
  getAll: () => fetchAPI<{ products: Product[] }>('/api/products/'),
  
  getById: (id: number) => fetchAPI<{ product: Product }>(`/api/products/${id}`),
  
  getCustomOptions: () => fetchAPI<CustomOptions>('/api/products/custom-options'),
  
  // Admin
  getAllAdmin: () => fetchAPI<{ products: Product[] }>('/api/products/admin/all'),
  
  create: (productData: FormData | Partial<Product>) => {
    if (productData instanceof FormData) {
      return fetchAPI<{ message: string; product: Product }>('/api/products/admin', {
        method: 'POST',
        body: productData,
      });
    }
    return fetchAPI<{ message: string; product: Product }>('/api/products/admin', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },
  
  update: (id: number, productData: FormData | Partial<Product>) => {
    if (productData instanceof FormData) {
      return fetchAPI<{ message: string; product: Product }>(`/api/products/admin/${id}`, {
        method: 'PUT',
        body: productData,
      });
    }
    return fetchAPI<{ message: string; product: Product }>(`/api/products/admin/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },
  
  delete: (id: number) =>
    fetchAPI<{ message: string }>(`/api/products/admin/${id}`, {
      method: 'DELETE',
    }),
  
  toggle: (id: number) =>
    fetchAPI<{ message: string; product: Product }>(`/api/products/admin/${id}/toggle`, {
      method: 'POST',
    }),
};

// ============ Orders API ============

export const ordersAPI = {
  // Customer
  create: (orderData: FormData) =>
    fetchAPI<{ message: string; order: Order }>('/api/orders/', {
      method: 'POST',
      body: orderData,
    }),
  
  previewProcessing: (image: File, processingType: string) => {
    const formData = new FormData();
    formData.append('image', image);
    formData.append('processing_type', processingType);
    
    return fetchAPI<{
      message: string;
      original_url: string;
      processed_url: string;
    }>('/api/orders/preview-processing', {
      method: 'POST',
      body: formData,
    });
  },

  previewProcessingFromUrl: (imageUrl: string, processingType: string) => {
    return fetchAPI<{
      message: string;
      original_url: string;
      processed_url: string;
    }>('/api/orders/preview-processing', {
      method: 'POST',
      body: JSON.stringify({
        image_url: imageUrl,
        processing_type: processingType,
      }),
    });
  },

  previewEdit: (
    originalUrl: string,
    processedUrl: string,
    edits: Array<{ x: number; y: number; radius: number; action: 'erase' | 'restore' | 'smart_restore' }>
  ) => {
    return fetchAPI<{
      message: string;
      processed_url: string;
    }>('/api/orders/preview-edit', {
      method: 'POST',
      body: JSON.stringify({
        original_url: originalUrl,
        processed_url: processedUrl,
        edits
      }),
    });
  },
  
  // Admin
  getAll: (filters?: { status?: string; is_custom?: boolean }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.is_custom !== undefined) params.append('is_custom', String(filters.is_custom));
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return fetchAPI<{ orders: Order[]; total: number }>(`/api/orders/admin${query}`);
  },
  
  getById: (id: number) => fetchAPI<{ order: Order }>(`/api/orders/admin/${id}`),
  
  updateStatus: (id: number, status: string, notes?: string) =>
    fetchAPI<{ message: string; order: Order }>(`/api/orders/admin/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes }),
    }),
  
  getStats: () => fetchAPI<OrderStats>('/api/orders/admin/stats'),
};

// ============ Health Check ============

export const healthCheck = () =>
  fetchAPI<{ status: string; message: string }>('/api/health');

// Export API base URL for image URLs
export const getImageUrl = (path: string) => {
  if (path.startsWith('http')) return path;
  return `${API_BASE_URL}${path}`;
};
