import { Product } from './Product';
import { ProductSelectionPolicy } from './enums';

/**
 * Search query parameters from the UI
 * Based on specification section 3.1 - search screen
 */
export interface SearchQuery {
  /** Search text query */
  query: string;

  /** Maximum price filter (optional) */
  maxPrice?: number;

  /** Category filter (optional) */
  category?: string;

  /** Product selection policy for automatic purchase */
  selectionPolicy?: ProductSelectionPolicy;
}

/**
 * Search result returned from automation
 */
export interface SearchResult {
  /** List of products found */
  products: Product[];

  /** Total number of products found */
  totalFound: number;

  /** Time taken to search (in milliseconds) */
  searchTimeMs: number;

  /** The query that was executed */
  query: SearchQuery;

  /** Whether the search was successful */
  success: boolean;

  /** Error message if search failed */
  errorMessage?: string;
}

/**
 * Creates a successful search result
 *
 * @param products - Products found
 * @param query - Original query
 * @param searchTimeMs - Time taken
 * @returns SearchResult object
 */
export function createSearchResult(
  products: Product[],
  query: SearchQuery,
  searchTimeMs: number
): SearchResult {
  return {
    products,
    totalFound: products.length,
    searchTimeMs,
    query,
    success: true,
  };
}

/**
 * Creates a failed search result
 *
 * @param query - Original query
 * @param errorMessage - Error description
 * @param searchTimeMs - Time taken before failure
 * @returns SearchResult object
 */
export function createFailedSearchResult(
  query: SearchQuery,
  errorMessage: string,
  searchTimeMs: number
): SearchResult {
  return {
    products: [],
    totalFound: 0,
    searchTimeMs,
    query,
    success: false,
    errorMessage,
  };
}

/**
 * Filters products by max price
 *
 * @param products - Products to filter
 * @param maxPrice - Maximum price
 * @returns Filtered products
 */
export function filterByMaxPrice(products: Product[], maxPrice: number): Product[] {
  return products.filter((product) => product.price <= maxPrice);
}

/**
 * Validates a search query
 *
 * @param query - Query to validate
 * @returns Validation result with error message if invalid
 */
export function validateSearchQuery(
  query: SearchQuery
): { valid: boolean; error?: string } {
  if (!query.query || query.query.trim().length === 0) {
    return { valid: false, error: 'Search query cannot be empty' };
  }

  if (query.query.trim().length < 2) {
    return { valid: false, error: 'Search query must be at least 2 characters' };
  }

  if (query.maxPrice !== undefined && query.maxPrice < 0) {
    return { valid: false, error: 'Maximum price cannot be negative' };
  }

  return { valid: true };
}
