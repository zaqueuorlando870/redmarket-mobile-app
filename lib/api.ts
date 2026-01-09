const BASE_URL = 'https://redmarket-on.com/api/v1';
const API_KEY = '0DHW69AvO1kQkjzbPFdeDDt42qyCBPX6';

// Cart ID storage
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { getValidToken, saveAuthToken, clearAuthToken, isTokenValid } from './auth';

/**
 * Makes an authenticated API request with automatic token refresh and retry
 */
async function authenticatedRequest<T>(
  requestFn: (token: string) => Promise<ApiResponse<T>>,
  options: { requireAuth: boolean } = { requireAuth: true }
): Promise<ApiResponse<T>> {
  const maxRetries = 1;
  let retryCount = 0;
  
  while (retryCount <= maxRetries) {
    try {
      console.log(`🔄 [API] Attempt ${retryCount + 1} of ${maxRetries + 1}`);
      
      // Get a valid token (will refresh if needed)
      const token = await getValidToken();
      
      // If auth is required but no token is available, return an error response
      // instead of throwing to prevent uncaught promise rejections
      if (options.requireAuth && !token) {
        console.log('🔐 Authentication required but no token available');
        return {
          error: true,
          message: 'Authentication required',
          data: null
        };
      }
      
      // If we have a token, use it for the request
      const authToken = token ? token : '';
      console.log('🔑 Using token:', authToken ? authToken.substring(0, 10) + '...' : 'No token');
      
      const response = await requestFn(authToken);
      
      // If we get a 401 and haven't retried yet, try to refresh the token
      if (response.error && response.message?.includes('Unauthenticated') && retryCount < maxRetries) {
        console.log('🔑 Token expired, attempting to refresh...');
        await clearAuthToken();
        retryCount++;
        continue;
      }
      
      return response;
      
    } catch (error) {
      console.error('❌ API request error:', error);
      
      // If it's not a token-related error, return it as an error response
      if (!(error instanceof Error) || !error.message.includes('Unauthenticated')) {
        return {
          error: true,
          message: error instanceof Error ? error.message : 'An unknown error occurred',
          data: null
        };
      }
      
      // If we've hit max retries, return the error
      if (retryCount >= maxRetries) {
        return {
          error: true,
          message: 'Authentication failed after retries',
          data: null
        };
      }
      
      // For token errors, clear the token and retry
      console.log('🔄 Retrying with a fresh token...');
      await clearAuthToken();
      retryCount++;
    }
  }
  
  return {
    error: true,
    message: 'Request failed after maximum retries',
    data: null
  };
}

// Customer ID is now managed by the auth context and token

export interface ApiResponse<T> {
  error: boolean;
  data: T | null;
  message: string | null;
  errors?: Record<string, string[]>;
}

export interface RegisterPayload {
  first_name?: string;
  last_name?: string;
  name?: string;
  email: string;
  password: string;
  phone: string;
  password_confirmation: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  first_name?: string;
  last_name?: string;
  name?: string;
  phone?: string;
  dob?: string;
  gender?: string;
  description?: string;
  email?: string;
}

export interface UpdatePasswordPayload {
  password: string;
  old_password: string;
}

export interface EmailCheckPayload {
  email: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResendVerificationPayload {
  email: string;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  sku: string;
  description: string;
  content: string;
  price: number;
  price_formatted: string;
  image_url: string;
  is_out_of_stock?: boolean;
  stock_status_label?: string;
  stock_status_html?: string;
  sale_percent?: number;
  store?: {
    id: number;
    slug: string;
    name: string;
  } | null;
  product_options?: unknown[];
}

export interface ProductReview {
  id: number;
  rating: number;
  title?: string;
  comment?: string;
  author_name?: string;
  created_at?: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  slug: string;
  is_featured: number;
  parent_id: number;
  image_with_sizes?: {
    origin?: string;
    thumb?: string;
    medium?: string;
    rectangle?: string;
  } | null;
}

export interface Address {
  id: number;
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zip_code?: string;
  phone?: string;
}

export interface CreateAddressPayload {
  name: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  address: string;
  is_default?: boolean;
  zip_code?: string;
}

export interface Country {
  name: string;
  code: string;
}

export interface BlogPost {
  id?: number;
  // Convenience fields used by UI
  title?: string; // maps from API 'name'
  excerpt?: string; // maps from API 'description'
  // Raw API fields for backwards compatibility
  name?: string;
  description?: string;
  slug?: string;
  content?: string;
  image?: string;
}

export interface PostCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
}

export interface PostTag {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
}

export interface Order {
  id: number;
  reference?: string;
  status?: string | { value: string; label: string };
  total?: number;
  total_formatted?: string;
  created_at?: string;
}

export interface OrderDetailProductOptionMeta {
  image?: string | null;
  attributes?: string;
  taxRate?: number;
  taxClasses?: Record<string, number>;
  options?: unknown[];
  extras?: unknown[];
  sku?: string;
  weight?: number | null;
}

export interface OrderDetailProduct {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string;
  product_slug: string;
  sku: string;
  attributes: string;
  amount: string;
  amount_formatted: string;
  quantity: number;
  total: number;
  total_formatted: string;
  options: OrderDetailProductOptionMeta;
  product_options: unknown[];
}

export interface OrderDetailParty {
  name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  zip_code: string | null;
}

export interface OrderDetailStatusField {
  value: string;
  label: string;
}

export interface OrderDetailPaymentProof {
  has_proof: boolean;
  file_name: string | null;
  file_size: string | null;
  uploaded_at: string | null;
  download_url: string | null;
}

export interface OrderDetailInvoiceLinks {
  print: string;
  download: string;
}

export interface OrderDetailCustomer {
  name: string;
  email: string;
  phone: string;
}

export interface OrderDetail {
  id: number;
  code: string;
  status: OrderDetailStatusField;
  status_html: string;
  customer: OrderDetailCustomer;
  created_at: string;
  amount: string;
  amount_formatted: string;
  tax_amount: string;
  tax_amount_formatted: string;
  shipping_amount: string;
  shipping_amount_formatted: string;
  shipping_method: OrderDetailStatusField;
  shipping_status: OrderDetailStatusField;
  shipping_status_html: string;
  shipping_info: OrderDetailParty;
  billing_info: OrderDetailParty;
  payment_method: OrderDetailStatusField;
  payment_status: OrderDetailStatusField;
  payment_status_html: string;
  payment_proof: OrderDetailPaymentProof;
  products: OrderDetailProduct[];
  discount_amount: string;
  discount_amount_formatted: string;
  discount_description: string | null;
  coupon_code: string | null;
  can_be_canceled: boolean;
  can_confirm_delivery: boolean;
  is_invoice_available: boolean;
  can_be_returned: boolean;
  invoice_links: OrderDetailInvoiceLinks;
}

export interface TaxLineItem {
  product_id: number;
  price: number;
  price_formatted: string;
  quantity: number;
  tax_rate: number;
  tax_amount: number;
  tax_amount_formatted: string;
  subtotal: number;
  subtotal_formatted: string;
  total: number;
  total_formatted: string;
}

export interface TaxTotals {
  sub_total: number;
  sub_total_formatted: string;
  tax_amount: number;
  tax_amount_formatted: string;
  total: number;
  total_formatted: string;
}

export interface TaxCalculationResponse {
  items: TaxLineItem[];
  totals: TaxTotals;
}

export interface UserProfile {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export interface Brand {
  id: number;
  name: string;
  website: string | null;
  description: string | null;
  is_featured: number;
  slug: string;
  logo_with_sizes?: {
    origin?: string;
    thumb?: string;
    medium?: string;
    rectangle?: string;
  } | null;
}

async function post<T>(path: string, body: unknown, token?: string): Promise<ApiResponse<T>> {
  // If no token is provided, use the authenticated request helper
  if (!token) {
    return authenticatedRequest<T>(async (authToken) => {
      const res = await fetch(`${BASE_URL}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-API-KEY': API_KEY,
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(body),
      });

      const json = await res.json().catch(() => ({}));

      if (res.ok) {
        return {
          error: false,
          data: (json as any).data ?? (json as T),
          message: (json as any).message ?? null,
        };
      }

      return {
        error: true,
        data: null,
        message: (json as any).message ?? 'Request failed',
        errors: (json as any).errors,
      };
    });
  }

  // Legacy support for explicit token (will be deprecated)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-API-KEY': API_KEY,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const json = await res.json().catch(() => ({}));

  if (res.ok) {
    return {
      error: false,
      data: (json as any).data ?? (json as T),
      message: (json as any).message ?? null,
    };
  }

  return {
    error: true,
    data: null,
    message: (json as any).message ?? 'Request failed',
    errors: (json as any).errors,
  };
}

async function del<T>(path: string, body: unknown, token?: string): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-API-KEY': API_KEY,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'DELETE',
    headers,
    body: JSON.stringify(body),
  });

  const json = await res.json().catch(() => ({}));

  if (res.ok) {
    return {
      error: false,
      data: (json as any).data ?? (json as T),
      message: (json as any).message ?? null,
    };
  }

  return {
    error: true,
    data: null,
    message: (json as any).message ?? 'Request failed',
    errors: (json as any).errors,
  };
}

async function put<T>(
  path: string,
  body: unknown,
  token?: string
): Promise<ApiResponse<T>> {
  // If no token is provided, use the authenticated request helper
  if (!token) {
    return authenticatedRequest<T>(async (authToken) => {
      // Create a deep clone of the body to avoid reference issues
      const requestBody = JSON.parse(JSON.stringify(body));
      
      // Set up headers
      const headers: Record<string, string> = {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-API-KEY': API_KEY,
        'Authorization': `Bearer ${authToken}`,
      };

      const url = `${BASE_URL}${path}`;
      
      // Log request details
      console.log('📤 [API] Sending authenticated PUT request:', {
        url,
        headers: { ...headers, Authorization: 'Bearer [REDACTED]' },
        body: requestBody,
      });

      try {
        const startTime = Date.now();
        console.log('⏳ [API] Sending PUT request...');
        
        const res = await fetch(url, {
          method: 'PUT',
          headers,
          body: JSON.stringify(body),
        });

        const responseTime = Date.now() - startTime;
        
        // Clone the response so we can read it multiple times
        const responseClone = res.clone();
        
        // Log response status and headers
        console.log(`✅ [API] Response received in ${responseTime}ms`, {
          status: res.status,
          statusText: res.statusText,
        });

        let json;
        try {
          json = await responseClone.json();
          console.log('📥 [API] Response JSON:', json);
        } catch (e) {
          console.error('❌ [API] Failed to parse JSON response:', e);
          const text = await res.text();
          console.log('📄 [API] Response text:', text);
          throw new Error(`Failed to parse JSON response: ${text}`);
        }

        if (res.ok) {
          return {
            error: false,
            data: (json as any).data ?? (json as T),
            message: (json as any).message ?? null,
          };
        }

        console.error('❌ [API] Request failed:', {
          status: res.status,
          statusText: res.statusText,
          response: json,
        });

        return {
          error: true,
          data: null,
          message: (json as any).message ?? 'Request failed',
          errors: (json as any).errors,
        };
      } catch (error) {
        console.error('❌ [API] Network error during PUT request:', error);
        throw error;
      }
    });
  }

  // Legacy support for explicit token (will be deprecated)
  // Create a deep clone of the body to avoid reference issues
  const requestBody = JSON.parse(JSON.stringify(body));
  
  // Set up headers
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'X-API-KEY': API_KEY,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${BASE_URL}${path}`;
  
  // Log request details
  console.log('📤 [API] Sending PUT request:', {
    url,
    headers: { ...headers, Authorization: 'Bearer [REDACTED]' },
    body: requestBody,
  });

  try {
    const startTime = Date.now();
    console.log('⏳ [API] Sending PUT request...');
    
    const res = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });

    const responseTime = Date.now() - startTime;
    
    // Clone the response so we can read it multiple times
    const responseClone = res.clone();
    
    // Log response status and headers
    console.log(`✅ [API] Response received in ${responseTime}ms`, {
      status: res.status,
      statusText: res.statusText,
    });

    let json;
    try {
      json = await responseClone.json();
      console.log('📥 [API] Response JSON:', json);
    } catch (e) {
      console.error('❌ [API] Failed to parse JSON response:', e);
      const text = await res.text();
      console.log('📄 [API] Response text:', text);
      throw new Error(`Failed to parse JSON response: ${text}`);
    }

    if (res.ok) {
      return {
        error: false,
        data: (json as any).data ?? (json as T),
        message: (json as any).message ?? null,
      };
    }

    console.error('❌ [API] Request failed:', {
      status: res.status,
      statusText: res.statusText,
      response: json,
    });

    return {
      error: true,
      data: null,
      message: (json as any).message ?? 'Request failed',
      errors: (json as any).errors,
    };
  } catch (error) {
    console.error('❌ [API] Network error during PUT request:', error);
    throw error;
  }
}

async function get<T>(path: string, token?: string): Promise<ApiResponse<T>> {
  // If no token is provided, use the authenticated request helper
  if (!token) {
    return authenticatedRequest<T>(async (authToken) => {
      const response = await fetch(`${BASE_URL}${path}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${authToken}`,
          'X-API-KEY': API_KEY,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          error: true,
          data: null,
          message: data.message || 'An error occurred',
          errors: data.errors,
        };
      }

      return {
        error: false,
        data: data.data || data,
        message: data.message || null,
      };
    });
  }

  // Legacy support for explicit token (will be deprecated)
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    const response = await fetch(`${BASE_URL}${path}`, {
      method: 'GET',
      headers: {
        ...headers,
        'X-API-KEY': API_KEY,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        error: true,
        data: null,
        message: data.message || 'An error occurred',
        errors: data.errors,
      };
    }

    return {
      error: false,
      data: data.data || data,
      message: data.message || null,
    };
  } catch (error) {
    console.error('GET request failed:', error);
    return {
      error: true,
      data: null,
      message: error instanceof Error ? error.message : 'Request failed',
    };
  }
}

export async function login(payload: LoginPayload): Promise<ApiResponse<LoginResponse>> {
  try {
    console.log('🔑 Attempting to log in with email:', payload.email);
    
    // Make a direct POST request without using authenticatedRequest
    const response = await fetch(`${BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-API-KEY': API_KEY,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Login failed:', data.message || 'Unknown error');
      return {
        error: true,
        message: data.message || 'Login failed',
        data: null,
        errors: data.errors,
      };
    }

    console.log('✅ Login successful');
    return {
      error: false,
      data: data.data || data,
      message: data.message || 'Login successful',
    };
  } catch (error) {
    console.error('❌ Error during login:', error);
    return {
      error: true,
      message: error instanceof Error ? error.message : 'An unknown error occurred during login',
      data: null,
    };
  }
}

export async function checkEmail(payload: EmailCheckPayload) {
  return post<{ exists: boolean }>('/email/check', payload);
}

export async function forgotPassword(payload: ForgotPasswordPayload) {
  return post<null>('/password/forgot', payload);
}

export async function resendVerification(payload: ResendVerificationPayload) {
  return post<null>('/resend-verify-account-email', payload);
}

export async function logout(token: string) {
  return get<null>('/logout', token);
}

export const getMe = async () => {
  try {
    console.log('🔍 Fetching user profile...');
    const response = await authenticatedRequest<{ data: UserProfile }>(
      (token) => get<{ data: UserProfile }>('/me', token),
      { requireAuth: true }
    );
    
    if (response.error) {
      console.error('❌ Error fetching user profile:', response.message);
      return response;
    }
    
    // Extract the user data from the response
    // The API returns { data: { id, name, email, ... } }
    return {
      ...response,
      data: response.data?.data || response.data
    };
  } catch (error) {
    console.error('❌ Exception in getMe:', error);
    return {
      error: true,
      message: error instanceof Error ? error.message : 'Failed to fetch profile',
      data: null
    };
  }
};

export async function updateProfile(token: string, payload: UpdateProfilePayload) {
  console.log('👤 [Profile] ===== Starting Profile Update =====');
  console.log('📤 [Profile] Request Payload:', JSON.stringify(payload, null, 2));
  
  try {
    console.log('⏳ [Profile] Sending update request...');
    const startTime = Date.now();
    
    const response = await put<UserProfile>('/me', payload, token);
    
    const responseTime = Date.now() - startTime;
    console.log(`✅ [Profile] Update completed in ${responseTime}ms`);
    
    if (response.error) {
      console.error('❌ [Profile] Update failed:', response.message);
    } else {
      console.log('✅ [Profile] Successfully updated profile');
      console.log('📥 [Profile] Updated Profile Data:', JSON.stringify(response, null, 2));
    }
    
    return response;
  } catch (error) {
    console.error('❌ [Profile] Error during profile update:', error);
    throw error;
  } finally {
    console.log('👤 [Profile] ===== Profile Update Process Completed =====');
  }
}

export async function updateAvatar(token: string, file: { uri: string; name: string; type: string }) {
  const form = new FormData();
  form.append('avatar', {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as any);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const res = await fetch(`${BASE_URL}/update/avatar`, {
    method: 'POST',
    headers,
    body: form as any,
  });

  const json = await res.json().catch(() => ({}));

  if (res.ok) {
    return {
      error: false,
      data: (json as any).data ?? (json as UserProfile),
      message: (json as any).message ?? null,
    } as ApiResponse<UserProfile>;
  }

  return {
    error: true,
    data: null,
    message: (json as any).message ?? 'Request failed',
    errors: (json as any).errors,
  } as ApiResponse<UserProfile>;
}

export async function getAddresses(token: string) {
  return get<Address[]>('/ecommerce/addresses', token);
}

export async function createAddress(token: string, payload: CreateAddressPayload) {
  return post<Address>('/ecommerce/addresses', payload, token);
}

export async function updateAddress(token: string, id: number, payload: CreateAddressPayload) {
  return put<Address>(`/ecommerce/addresses/${id}`, payload, token);
}

export async function deleteAddress(token: string, id: number) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const res = await fetch(`${BASE_URL}/ecommerce/addresses/${id}`, {
    method: 'DELETE',
    headers,
  });

  const json = await res.json().catch(() => ({}));

  if (res.ok) {
    return {
      error: false,
      data: null,
      message: (json as any).message ?? null,
    } as ApiResponse<null>;
  }

  return {
    error: true,
    data: null,
    message: (json as any).message ?? 'Request failed',
    errors: (json as any).errors,
  } as ApiResponse<null>;
}

export async function updatePassword(token: string, payload: UpdatePasswordPayload) {
  return put<null>('/update/password', payload, token);
}

export async function getProducts(page = 1) {
  return get<Product[]>(`/ecommerce/products?page=${page}`);
}

export async function getAllProducts() {
  let allProducts: Product[] = [];
  let currentPage = 1;
  let hasMore = true;
  try {
    console.log('Fetching all products...');
    
    while (hasMore) {
      const response = await fetch(`${BASE_URL}/ecommerce/products?page=${currentPage}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-API-KEY': API_KEY,
        },
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to fetch products: ${response.status}`);
      }
      const data = await response.json();
      const products = Array.isArray(data) ? data : (data.data || []);
      
      if (!products.length) {
        hasMore = false;
        break;
      }
      allProducts = [...allProducts, ...products];
      currentPage++;
    }
    console.log(`Fetched ${allProducts.length} products in total`);
    return {
      error: false,
      data: allProducts,
      message: null,
    };
  } catch (error) {
    console.error('Error in getAllProducts:', error);
    return {
      error: true,
      data: null,
      message: error instanceof Error ? error.message : 'Failed to fetch products',
    };
  }
}

export interface CartItemResponse {
  id: number;
  name: string;
  price: number;
  quantity: number;
  price_formatted: string;
  image_url: string;
  row_id: string;
  subtotal: number;
  subtotal_formatted: string;
  total_price: number;
  total_price_formatted: string;
  options: Record<string, unknown>;
}

export interface CartResponse {
  id: string;
  cart_items: Record<string, CartItemResponse>;
  count: number;
  raw_total: number;
  raw_total_formatted: string;
  sub_total: number;
  sub_total_formatted: string;
  tax_amount: number;
  tax_amount_formatted: string;
  order_total: number;
  order_total_formatted: string;
  status: boolean;
}

/**
 * Adds a product to the cart with comprehensive logging
 * @param productId The ID of the product to add
 * @param qty Quantity to add (default: 1)
 * @param token Optional authentication token
 * @returns Updated cart data
 */
export async function addToCart(
  productId: number, 
  qty = 1, 
  token?: string
): Promise<CartResponse> {
  const url = new URL(`${BASE_URL}/ecommerce/cart`);
  const requestBody = {
    product_id: productId,
    qty: qty
  };
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Log request details
  console.log('🛒 [Cart] === Adding to Cart ===');
  console.log('📤 [Cart] Request URL:', url.toString());
  console.log('📝 [Cart] Request Headers:', {
    ...headers,
    'X-API-KEY': API_KEY ? `${API_KEY.substring(0, 5)}...` : 'not-set',
    'Authorization': token ? `Bearer ${token.substring(0, 10)}...` : 'not-set'
  });
  console.log('📦 [Cart] Request Body:', JSON.stringify(requestBody, null, 2));
  
  try {
    const startTime = Date.now();
    console.log('⏳ [Cart] Sending add to cart request...');
    
    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        ...headers,
        'X-API-KEY': API_KEY,
      },
      body: JSON.stringify(requestBody)
    });

    const responseTime = Date.now() - startTime;
    console.log(`✅ [Cart] Response received in ${responseTime}ms`);
    console.log(`📊 [Cart] Status: ${response.status} ${response.statusText}`);

    const responseText = await response.text();
    let data: CartResponse;
    
    try {
      data = JSON.parse(responseText);
      console.log('📥 [Cart] Response Data:', JSON.stringify(data, null, 2));
    } catch (e) {
      console.error('❌ [Cart] Failed to parse JSON response:', responseText);
      throw new Error('Invalid JSON response from server');
    }

    if (!response.ok) {
      const errorMessage = (data as any).message || 'Failed to add item to cart';
      console.error('❌ [Cart] Error Response:', {
        status: response.status,
        statusText: response.statusText,
        data
      });
      throw new Error(errorMessage);
    }

    // Store the cart ID in AsyncStorage
    if (data.id) {
      await AsyncStorage.setItem('cart_id', data.id);
      console.log(`💾 [Cart] Saved cart ID to storage: ${data.id}`);
    }

    // Log cart summary after successful add
    if (data.cart_items) {
      const items = Object.values(data.cart_items);
      const addedItem = items.find(item => item.id === productId);
      
      if (addedItem) {
        console.log(`🎉 [Cart] Successfully added to cart:`);
        console.log(`   Product: ${addedItem.name || 'Unnamed Item'}`);
        console.log(`   Quantity: ${qty}`);
        console.log(`   Price: ${addedItem.price_formatted || 'N/A'}`);
      }
      
      console.log(`🛒 [Cart] Cart now has ${items.length} item(s)`);
      
      if (data.sub_total_formatted) {
        console.log(`💰 [Cart] New Subtotal: ${data.sub_total_formatted}`);
      }
    }
    
    console.log('✅ [Cart] Add to cart completed successfully');
    return data;
  } catch (error) {
    console.error('❌ [Cart] Failed to add item to cart:', error);
    throw error;
  }
}

export async function removeFromCart(productId: number, token: string): Promise<CartResponse> {
  const url = new URL(`${BASE_URL}/ecommerce/cart/remove`);
  
  const response = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-API-KEY': API_KEY,
    },
    body: JSON.stringify({
      product_id: productId
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to remove item from cart');
  }

  return response.json() as Promise<CartResponse>;
}

export async function updateCartItem(productId: number, quantity: number, token: string): Promise<CartResponse> {
  const url = new URL(`${BASE_URL}/ecommerce/cart/update`);
  
  const response = await fetch(url.toString(), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-API-KEY': API_KEY,
    },
    body: JSON.stringify({
      product_id: productId,
      quantity: quantity
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to update cart item');
  }

  return response.json() as Promise<CartResponse>;
}

export async function clearCart(token: string): Promise<{ success: boolean }> {
  const url = new URL(`${BASE_URL}/ecommerce/cart/clear`);
  
  const response = await fetch(url.toString(), {
    method: 'DELETE',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-API-KEY': API_KEY,
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to clear cart');
  }

  return { success: true };
}

// lib/api.ts

/**
 * Fetches cart details by cart ID with comprehensive logging
 * @param cartId The ID of the cart to fetch
 * @param token Authentication token
 * @param customerId (Optional) The ID of the customer. If not provided, it will try to get from SecureStore
 * @returns Cart response data
 */
export async function getCartById(cartId: string, token: string, customerId?: number): Promise<CartResponse> {
  console.log('🛒 [Cart] ===== Fetching Cart =====');
  console.log('🆔 [Cart] Cart ID:', cartId);
  
  // If customerId is not provided, try to get it from SecureStore
  if (!customerId) {
    try {
      const storedUserId = await SecureStore.getItemAsync('user_id');
      if (storedUserId) {
        customerId = parseInt(storedUserId, 10);
        console.log('👤 [Cart] Using stored user ID:', customerId);
      } else {
        console.log('⚠️ [Cart] No customer ID provided and none found in SecureStore');
      }
    } catch (error) {
      console.error('❌ [Cart] Error getting user ID from SecureStore:', error);
    }
  }
  
  // Prepare request body
  const requestBody = {
    id: cartId,
    customer_id: customerId
  };
  
  // Remove undefined values
  if (requestBody.customer_id === undefined) {
    delete requestBody.customer_id;
  }

  // Create URL with cart ID
  const url = new URL(`${BASE_URL}/ecommerce/cart/${cartId}`);
  
  // Log request details
  console.log('🛒 [Cart] === Fetching Cart by ID ===');
  console.log('📤 [Cart] Request URL:', url.toString());
  console.log('👤 [Cart] Customer ID:', customerId ? customerId : 'Not found');
  console.log('🔑 [Cart] Request Headers:', {
    'Accept': 'application/json',
    'Authorization': `Bearer ${token.substring(0, 10)}...`,
    'X-API-KEY': API_KEY ? `${API_KEY.substring(0, 5)}...` : 'not-set'
  });
  
  try {
    const startTime = Date.now();
    console.log('⏳ [Cart] Sending GET request...');
    console.log('📦 [Cart] Request Body:', JSON.stringify(requestBody, null, 2));
    
    // Add customer_id as query parameter if it exists
    if (requestBody.customer_id) {
      url.searchParams.append('customer_id', requestBody.customer_id.toString());
    }
    
    // Log the final request URL with query parameters
    console.log('� [Cart] Final Request URL:', url.toString());
    
    // Make the GET request with query parameters
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
        'X-API-KEY': API_KEY
      }
    });

    const responseTime = Date.now() - startTime;
    console.log(`✅ [Cart] Response received in ${responseTime}ms`);
    console.log(`📊 [Cart] Status: ${response.status} ${response.statusText}`);

    const responseText = await response.text();
    let data: CartResponse;
    
    try {
      data = JSON.parse(responseText);
      console.log('📥 [Cart] Response Data:', JSON.stringify(data, null, 2));
    } catch (e) {
      console.error('❌ [Cart] Failed to parse JSON response:', responseText);
      throw new Error('Invalid JSON response from server');
    }

    if (!response.ok) {
      console.error('❌ [Cart] API Error:', data);
      const errorMessage = (data as any)?.message || 'Failed to fetch cart';
      throw new Error(errorMessage);
    }

    // Log cart summary
    if (data.cart_items) {
      const items = Object.values(data.cart_items);
      console.log(`🛒 [Cart] Found ${items.length} item(s) in cart:`);
      
      items.forEach((item, index) => {
        console.log(`   ${index + 1}. ${item.name || 'Unnamed Item'}`);
        console.log(`      Quantity: ${item.quantity}`);
        console.log(`      Price: ${item.price_formatted || 'N/A'}`);
        if (item.subtotal_formatted) {
          console.log(`      Subtotal: ${item.subtotal_formatted}`);
        }
      });
      
      if (data.sub_total_formatted) {
        console.log(`💰 [Cart] Subtotal: ${data.sub_total_formatted}`);
      }
      if (data.raw_total_formatted) {
        console.log(`💵 [Cart] Total: ${data.raw_total_formatted}`);
      }
    } else {
      console.log('🛍️ [Cart] Cart is empty');
    }
    
    console.log('✅ [Cart] Cart fetch completed successfully');
    return data;
  } catch (error) {
    console.error('❌ [Cart] Request failed:', error);
    throw error;
  } finally {
    console.log('🛒 [Cart] === Cart Fetch by ID Completed ===');
  }
}

// getCartItems has been removed - use getCartById instead

export async function refreshCart(products: { product_id: number; quantity: number }[], token: string): Promise<CartItemResponse[]> {
  const response = await post<CartItemResponse[]>('/ecommerce/cart/refresh', { products }, token);
  if (!response.data) {
    throw new Error(response.message || 'Failed to refresh cart');
  }
  return response.data;
}

export async function getBrands(page = 1, featuredOnly = false) {
  const params = new URLSearchParams();
  params.set('page', String(page));
  if (featuredOnly) {
    params.set('is_featured', '1');
  }

  return get<Brand[]>(`/ecommerce/brands?${params.toString()}`);
}

export async function getBrandBySlug(slug: string) {
  return get<Brand>(`/ecommerce/brands/${slug}`);
}

export async function getProductsByBrand(brandId: number, page = 1, token?: string) {
  return get<Product[]>(`/ecommerce/brands/${brandId}/products?page=${page}`, token);
}

export async function getCountries() {
  return get<Country[]>('/ecommerce/countries');
}

export async function searchPosts(query: string, page = 1) {
  const params = new URLSearchParams();
  params.set('q', query);
  params.set('page', String(page));
  return get<BlogPost[]>(`/search?${params.toString()}`);
}

export async function getPosts(page = 1) {
  return get<BlogPost[]>(`/posts?page=${page}`);
}

export async function getPostCategories() {
  return get<PostCategory[]>('/categories');
}

export async function getPostTags(page = 1) {
  return get<PostTag[]>(`/tags?page=${page}`);
}

export async function filterPostCategories() {
  return get<PostCategory[]>('/categories/filters');
}

export async function getPostCategoryBySlug(slug: string, overrideSlugParam?: string) {
  const qs = new URLSearchParams();
  if (overrideSlugParam) {
    qs.set('slug', overrideSlugParam);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return get<PostCategory>(`/categories/${slug}${suffix}`);
}

export async function getPostBySlug(slug: string, overrideSlugParam?: string) {
  const qs = new URLSearchParams();
  if (overrideSlugParam) {
    qs.set('slug', overrideSlugParam);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return get<BlogPost>(`/posts/${slug}${suffix}`);
}

export async function getProductBySlug(slug: string) {
  return get<Product>(`/ecommerce/products/${slug}`);
}

export async function getRelatedProducts(slug: string) {
  return get<Product[]>(`/ecommerce/products/${slug}/related`);
}

export async function getProductReviews(slug: string) {
  return get<ProductReview[]>(`/ecommerce/products/${slug}/reviews`);
}

export async function getProductCategories(featuredOnly = false) {
  const url = featuredOnly
    ? `/ecommerce/product-categories?is_featured=1`
    : `/ecommerce/product-categories`;
  return get<ProductCategory[]>(url);
}

export async function getProductCategoryBySlug(slug: string) {
  return get<ProductCategory>(`/ecommerce/product-categories/${slug}`);
}

export async function getProductsByCategoryId(categoryId: number, page = 1) {
  return get<Product[]>(`/ecommerce/product-categories/${categoryId}/products?page=${page}`);
}

export async function getOrders(token: string) {
  return get<Order[]>('/ecommerce/orders', token);
}

export async function getOrderById(id: string | number, token: string) {
  return get<OrderDetail>(`/ecommerce/orders/${id}`, token);
}

export interface CheckoutResponse {
  html?: string;
  error?: string;
  redirect_url?: string;
}

export async function checkoutCart(cartId: string, token?: string): Promise<CheckoutResponse> {
  console.log('🛒 [Checkout] ===== Starting Checkout Process =====');
  console.log('🆔 [Checkout] Cart ID:', cartId); 
  
  if (!cartId) {
    const errorMsg = '❌ [Checkout] No cart ID available';
    console.error(errorMsg);
    throw new Error('No cart ID available. Please add items to your cart first.');
  }

  try {
    const url = new URL(`${BASE_URL}/ecommerce/checkout/cart/${cartId}`);

    // Get a valid token (will refresh if needed)
    let authToken = token || await getValidToken();
    
    if (!authToken) {
      const errorMsg = '❌ [Checkout] No valid authentication token available';
      console.error(errorMsg);
      throw new Error('Authentication required. Please log in again.');
    }
    
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-API-KEY': API_KEY,
    };
    
    console.log('🌐 [Checkout] Request URL:', url.toString());
    console.log('📝 [Checkout] Headers:', headers);
    
    const startTime = Date.now();
    console.log('⏳ [Checkout] Sending checkout request...');
    
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: headers,
      redirect: 'manual' // Handle redirects manually
    });
    
    const responseTime = Date.now() - startTime;
    console.log(`✅ [Checkout] Received response in ${responseTime}ms`);
    console.log(`📊 [Checkout] Status: ${response.status} ${response.statusText}`);
    
    // Log all response headers for debugging
    console.log('📋 [Checkout] Response headers:');
    response.headers.forEach((value, key) => {
      console.log(`   ${key}: ${value}`);
    });
    
    // Get response as text to handle both JSON and HTML responses
    const responseText = await response.text();
    let parsedData: any = null;
    
    // Handle redirect status codes
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      let location = response.headers.get('Location');
      
      // If no Location header, try to extract from HTML
      if (!location && (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html'))) {
        const match = responseText.match(/<meta[^>]*http-equiv=["']?refresh["']?[^>]*url=([^"'>]+)/i);
        if (match && match[1]) {
          location = match[1].trim();
        }
      }
      
      if (location) {
        console.log('🔗 [Checkout] Redirecting to:', location);
        // Ensure the URL is absolute
        const baseUrl = 'https://redmarket-on.com';
        const absoluteUrl = location.startsWith('http') ? location : `${baseUrl}${location.startsWith('/') ? '' : '/'}${location}`;
        return { redirect_url: absoluteUrl };
      }
    }
    
    // Handle HTML response
    if (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html')) {
      console.log('🌐 [Checkout] Received HTML response');
      // If we can't extract a form action, return the HTML to display in WebView
      return { html: responseText };
    }
    
    // If not HTML, try to parse as JSON
    try {
      if (responseText) {
        parsedData = JSON.parse(responseText);
        console.log('🔄 [Checkout] Parsed JSON response:', parsedData);
      }
    } catch (error) {
      console.error('❌ [Checkout] Failed to parse response:', error);
      // If we can't parse as JSON but have content, return it as HTML
      if (responseText.trim().length > 0) {
        console.log('📄 [Checkout] Returning response as HTML');
        return { html: responseText };
      }
      throw new Error('Invalid response from server');
    }
    
    if (!response.ok) {
      const errorMsg = parsedData?.message || `HTTP error! status: ${response.status}`;
      console.error(`❌ [Checkout] Checkout failed:`, {
        status: response.status,
        error: errorMsg,
        response: parsedData
      });
      return { error: errorMsg };
    }
    
    // Handle successful response
    if (parsedData?.redirect_url) {
      console.log(' [Checkout] Redirect URL found in response:', parsedData.redirect_url);
      return { redirect_url: parsedData.redirect_url };
    } else if (parsedData?.html) {
      console.log(' [Checkout] HTML content received');
      return { html: parsedData.html };
    } else if (response.status === 200 && responseText) {
      console.log(' [Checkout] Returning raw response content');
      return { html: responseText };
    }
    
    return parsedData;
  } catch (error) {
    console.error('Error during checkout:', error);
    return { error: error instanceof Error ? error.message : 'Unknown error during checkout' };
  }
}

export async function calculateTaxes(payload: {
  products: { id: number; quantity: number }[];
  country: string;
  state: string;
  city: string;
  zip_code: string;
}) {
  return post<TaxCalculationResponse>('/ecommerce/checkout/taxes/calculate', payload);
}
