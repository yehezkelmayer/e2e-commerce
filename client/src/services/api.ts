/**
 * API Service - Handles all communication with the backend
 */

import axios from 'axios';
import type { AxiosInstance, AxiosError } from 'axios';
import type {
  SearchQuery,
  SearchResult,
  PurchaseRequest,
  PurchaseResponse,
  AutomationStatus,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 300000, // 5 minutes for long-running operations
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

/**
 * Health check
 */
export async function checkHealth(): Promise<{ status: string; timestamp: string }> {
  const response = await api.get('/health');
  return response.data;
}

/**
 * Search for products
 */
export async function searchProducts(query: SearchQuery): Promise<SearchResult> {
  const response = await api.post('/search', query);
  return response.data;
}

/**
 * Start a full purchase flow
 */
export async function startPurchase(request: PurchaseRequest): Promise<PurchaseResponse> {
  const response = await api.post('/purchase', request);
  return response.data;
}

/**
 * Get purchase status by request ID
 */
export async function getPurchaseStatus(requestId: string): Promise<{
  success: boolean;
  requestId: string;
  status: AutomationStatus;
}> {
  const response = await api.get(`/purchase/${requestId}`);
  return response.data;
}

/**
 * List all purchases
 */
export async function listPurchases(): Promise<{
  success: boolean;
  count: number;
  purchases: Array<{ requestId: string; status: AutomationStatus }>;
}> {
  const response = await api.get('/purchase');
  return response.data;
}

/**
 * Get automation status
 */
export async function getStatus(requestId: string): Promise<{
  success: boolean;
  requestId: string;
  status: AutomationStatus;
}> {
  const response = await api.get(`/status/${requestId}`);
  return response.data;
}

/**
 * List all screenshots
 */
export async function listScreenshots(): Promise<{
  success: boolean;
  count: number;
  screenshots: Array<{ filename: string; path: string; url: string }>;
}> {
  const response = await api.get('/screenshots');
  return response.data;
}

/**
 * Get screenshot URL
 */
export function getScreenshotUrl(filename: string): string {
  return `${API_BASE_URL}/screenshots/${filename}`;
}

export default api;
