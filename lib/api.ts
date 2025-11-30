const BASE_URL = 'https://redmarket-on.com/api/v1';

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
  email?: string;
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
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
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
    Accept: 'application/json',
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

async function put<T>(path: string, body: unknown, token?: string): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'PUT',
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

async function get<T>(path: string, token?: string): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'GET',
    headers,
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

export async function register(payload: RegisterPayload) {
  return post<null>('/register', payload);
}

export async function login(payload: LoginPayload) {
  return post<{ token: string }>('/login', payload);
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

export async function getMe(token: string) {
  return get<UserProfile>('/me', token);
}

export async function updateProfile(token: string, payload: UpdateProfilePayload) {
  return put<UserProfile>('/me', payload, token);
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
  return get<Product[]>(`/ecommerce/products`);
}

export async function addToCart(productId: number, qty = 1) {
  return post<unknown>('/ecommerce/cart', {
    product_id: productId,
    qty,
  });
}

export async function updateCartItem(key: string, productId: number, qty: number) {
  return put<unknown>(`/ecommerce/cart/${key}`, {
    product_id: productId,
    qty,
  });
}

export async function deleteCartItem(key: string, productId: number) {
  return del<unknown>(`/ecommerce/cart/${key}`, {
    product_id: productId,
  });
}

export async function getCartItem(key: string, customerId: number, id: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  const res = await fetch(`${BASE_URL}/ecommerce/cart/${key}`, {
    method: 'GET',
    headers,
    body: JSON.stringify({
      customer_id: customerId,
      id,
    }),
  });

  const json = await res.json().catch(() => ({}));

  if (res.ok) {
    return {
      error: false,
      data: (json as any).data ?? (json as unknown),
      message: (json as any).message ?? null,
    } as ApiResponse<unknown>;
  }

  return {
    error: true,
    data: null,
    message: (json as any).message ?? 'Request failed',
    errors: (json as any).errors,
  } as ApiResponse<unknown>;
}

export async function refreshCart(products: { product_id: number; quantity: number }[]) {
  return post<unknown>('/ecommerce/cart/refresh', {
    products,
  });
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

export async function getCheckoutUrl() {
  const res = await fetch(`${BASE_URL}/ecommerce/checkout/cart/non`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    redirect: 'manual',
  } as RequestInit);

  const location = (res.headers as any).get?.('Location') ?? res.url;
  return location as string;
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
