/**
 * Services Layer - Business Logic
 *
 * This module exports all business logic services as specified in section 4.1:
 * - SearchService: Product search operations
 * - PurchaseService: Full purchase flow orchestration
 * - ProductSelectionService: Product selection policies
 */

// Search Service
export {
  SearchService,
  SearchServiceConfig,
  getSearchService,
  resetSearchService,
} from './SearchService';

// Purchase Service
export {
  PurchaseService,
  PurchaseServiceConfig,
  PurchaseRequest,
  PurchaseResponse,
  getPurchaseService,
  resetPurchaseService,
} from './PurchaseService';

// Product Selection Service
export {
  selectProductByPolicy,
  filterByPriceRange,
  sortByPrice,
  sortByTitle,
  getProductStats,
} from './ProductSelectionService';
