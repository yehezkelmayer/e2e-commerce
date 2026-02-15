/**
 * Domain Layer - Models and Business Entities
 *
 * This module exports all domain models as specified in section 4.1:
 * - Product, Cart, Order models
 * - Enums for statuses and types
 * - Helper functions for normalization and calculations
 */

// Enums
export {
  Currency,
  OrderStatus,
  AutomationStep,
  StepStatus,
  ProductSelectionPolicy,
} from './enums';

// Product
export {
  Product,
  RawProduct,
  normalizePrice,
  detectCurrency,
  normalizeProduct,
} from './Product';

// Cart
export {
  Cart,
  CartItem,
  createEmptyCart,
  addToCart,
  removeFromCart,
  calculateCartTotals,
  clearCart,
} from './Cart';

// Order
export {
  Order,
  ShippingDetails,
  PaymentDetails,
  createOrder,
  updateOrderStatus,
  addScreenshotToOrder,
  DEFAULT_TEST_SHIPPING,
  DEFAULT_TEST_PAYMENT,
} from './Order';

// Search
export {
  SearchQuery,
  SearchResult,
  createSearchResult,
  createFailedSearchResult,
  filterByMaxPrice,
  validateSearchQuery,
} from './SearchQuery';

// Automation Status
export {
  StepInfo,
  AutomationStatus,
  STEP_NAMES,
  createInitialStatus,
  markStepStarted,
  markStepCompleted,
  markStepFailed,
  markStepSkipped,
  markAutomationCompleted,
  getStatusSummary,
} from './AutomationStatus';
