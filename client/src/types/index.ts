/**
 * Shared types for the client application
 * Mirrors server domain types for type safety
 */

// Enums as const objects (for erasableSyntaxOnly)
export const Currency = {
  USD: 'USD',
  ILS: 'ILS',
  EUR: 'EUR',
  GBP: 'GBP',
  INR: 'INR',
} as const;
export type Currency = (typeof Currency)[keyof typeof Currency];

export const ProductSelectionPolicy = {
  CHEAPEST: 'CHEAPEST',
  FIRST: 'FIRST',
  MOST_EXPENSIVE: 'MOST_EXPENSIVE',
} as const;
export type ProductSelectionPolicy = (typeof ProductSelectionPolicy)[keyof typeof ProductSelectionPolicy];

export const StepStatus = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
} as const;
export type StepStatus = (typeof StepStatus)[keyof typeof StepStatus];

export const AutomationStep = {
  BROWSER_LAUNCH: 'BROWSER_LAUNCH',
  LOGIN: 'LOGIN',
  NAVIGATE_TO_CATALOG: 'NAVIGATE_TO_CATALOG',
  EXECUTE_SEARCH: 'EXECUTE_SEARCH',
  EXTRACT_RESULTS: 'EXTRACT_RESULTS',
  SELECT_PRODUCT: 'SELECT_PRODUCT',
  ADD_TO_CART: 'ADD_TO_CART',
  GO_TO_CHECKOUT: 'GO_TO_CHECKOUT',
  FILL_SHIPPING_DETAILS: 'FILL_SHIPPING_DETAILS',
  TAKE_SCREENSHOT: 'TAKE_SCREENSHOT',
} as const;
export type AutomationStep = (typeof AutomationStep)[keyof typeof AutomationStep];

// Product
export interface Product {
  id: string;
  title: string;
  price: number;
  currency: Currency;
  imageUrl?: string;
  productUrl: string;
  source: string;
}

// Search
export interface SearchQuery {
  query: string;
  maxPrice?: number;
  category?: string;
  selectionPolicy?: ProductSelectionPolicy;
}

export interface SearchResult {
  success: boolean;
  products: Product[];
  totalFound: number;
  searchTimeMs: number;
  query: SearchQuery;
  error?: string;
}

// Automation Status
export interface StepInfo {
  step: AutomationStep;
  name: string;
  status: StepStatus;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  error?: string;
  message?: string;
}

export interface AutomationStatus {
  requestId: string;
  startedAt: string;
  completedAt?: string;
  totalDurationMs?: number;
  currentStep: AutomationStep | null;
  steps: StepInfo[];
  success: boolean;
  error?: string;
  screenshotPath?: string;
}

// Purchase
export interface PurchaseRequest {
  searchQuery: SearchQuery;
  selectionPolicy?: ProductSelectionPolicy;
}

export interface PurchaseResponse {
  success: boolean;
  requestId: string;
  status: AutomationStatus;
  screenshotPath?: string;
  productPurchased?: {
    title: string;
    price: number;
    currency: string;
  };
  error?: string;
}

// API Response wrappers
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// WebSocket log message from automation
export interface AutomationLog {
  step: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
  message?: string;
  timestamp?: string;
  durationMs?: number;
}

// Result of automation run
export interface AutomationResult {
  success: boolean;
  status?: AutomationStatus;
  searchResult?: SearchResult;
  selectedProduct?: Product;
  screenshotPath?: string;
  error?: string;
}

// Step names for display
export const STEP_DISPLAY_NAMES: Record<AutomationStep, string> = {
  [AutomationStep.BROWSER_LAUNCH]: 'Launching Browser',
  [AutomationStep.LOGIN]: 'Logging In',
  [AutomationStep.NAVIGATE_TO_CATALOG]: 'Navigating to Catalog',
  [AutomationStep.EXECUTE_SEARCH]: 'Executing Search',
  [AutomationStep.EXTRACT_RESULTS]: 'Extracting Results',
  [AutomationStep.SELECT_PRODUCT]: 'Selecting Product',
  [AutomationStep.ADD_TO_CART]: 'Adding to Cart',
  [AutomationStep.GO_TO_CHECKOUT]: 'Going to Checkout',
  [AutomationStep.FILL_SHIPPING_DETAILS]: 'Filling Details',
  [AutomationStep.TAKE_SCREENSHOT]: 'Taking Screenshot',
};
