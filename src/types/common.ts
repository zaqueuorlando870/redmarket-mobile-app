/**
 * Common types used across the application
 */

export interface ApiResponse<T> {
  error: boolean;
  data: T | null;
  message: string | null;
  errors?: Record<string, string[]>;
}

export interface PaginationParams {
  page?: number;
  per_page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ImageSizes {
  origin?: string;
  thumb?: string;
  medium?: string;
  rectangle?: string;
}
