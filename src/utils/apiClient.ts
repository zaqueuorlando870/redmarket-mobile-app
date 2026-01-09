import API_CONFIG from '../config/api';
import { ApiResponse } from '../types/common';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';

class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      data.message || 'Request failed',
      response.status,
      data.errors
    );
  }

  return {
    error: false,
    data: data.data ?? data,
    message: data.message ?? null,
  };
}

export async function apiRequest<T>(
  endpoint: string,
  method: HttpMethod = 'GET',
  body?: unknown,
  token?: string,
  customHeaders: Record<string, string> = {}
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    ...API_CONFIG.DEFAULT_HEADERS,
    'X-API-KEY': API_CONFIG.API_KEY,
    ...customHeaders,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options: RequestInit = {
    method,
    headers,
  };

  if (body && method !== 'GET' && method !== 'HEAD') {
    options.body = JSON.stringify(body);
  } else if (method === 'GET' && body) {
    // Handle GET requests with query parameters
    const params = new URLSearchParams();
    Object.entries(body as Record<string, string>).forEach(([key, value]) => {
      params.append(key, String(value));
    });
    endpoint = `${endpoint}?${params.toString()}`;
  }

  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, options);
    return await handleResponse<T>(response);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError('Network error', 0);
  }
}

export const api = {
  get: <T>(endpoint: string, token?: string) =>
    apiRequest<T>(endpoint, 'GET', undefined, token),
  
  post: <T>(endpoint: string, body: unknown, token?: string) =>
    apiRequest<T>(endpoint, 'POST', body, token),
    
  put: <T>(endpoint: string, body: unknown, token?: string) =>
    apiRequest<T>(endpoint, 'PUT', body, token),
    
  delete: <T>(endpoint: string, body?: unknown, token?: string) =>
    apiRequest<T>(endpoint, 'DELETE', body, token),
    
  patch: <T>(endpoint: string, body: unknown, token?: string) =>
    apiRequest<T>(endpoint, 'PATCH', body, token),
};

export { ApiError };
