/**
 * Search Service - Business logic for product search
 *
 * Responsibilities:
 * - Validate search queries
 * - Invoke automation layer
 * - Process and return results
 */

import { v4 as uuidv4 } from 'uuid';
import {
  SearchQuery,
  SearchResult,
  validateSearchQuery,
  createFailedSearchResult,
} from '../domain';
import { runSearchOnly } from '../automation';

export interface SearchServiceConfig {
  headless?: boolean;
  maxResults?: number;
}

const DEFAULT_CONFIG: SearchServiceConfig = {
  headless: process.env.HEADLESS !== 'false',
  maxResults: 50,
};

/**
 * Search Service class
 */
export class SearchService {
  private config: SearchServiceConfig;

  constructor(config: SearchServiceConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Searches for products based on the query
   *
   * @param query - Search query with optional filters
   * @param progressCallback - Optional callback for real-time progress updates
   * @returns Search result with products or error
   */
  async search(
    query: SearchQuery,
    progressCallback: (log: unknown) => void = () => {} // No-op default
  ): Promise<SearchResult> {
    const requestId = uuidv4();
    const startTime = Date.now();

    progressCallback({ step: 'Search Service', status: 'IN_PROGRESS', message: `Starting search (${requestId}): "${query.query}"` });
    console.log(`[SearchService] Starting search (${requestId}): "${query.query}"`);

    // Validate query
    const validation = validateSearchQuery(query);
    if (!validation.valid) {
      const errorMessage = validation.error || 'Invalid search query';
      progressCallback({ step: 'Search Service', status: 'FAILED', message: `Validation failed: ${errorMessage}` });
      console.log(`[SearchService] Validation failed: ${errorMessage}`);
      return createFailedSearchResult(
        query,
        errorMessage,
        Date.now() - startTime
      );
    }

    try {
      // Run search automation, passing the callback down
      const result = await runSearchOnly(
        query,
        requestId,
        { headless: this.config.headless },
        progressCallback
      );

      if (!result.success || !result.result) {
        const errorMessage = result.error || 'Search automation failed';
        progressCallback({ step: 'Search Service', status: 'FAILED', message: errorMessage });
        return createFailedSearchResult(
          query,
          errorMessage,
          Date.now() - startTime
        );
      }

      // Limit results if configured
      let searchResult = result.result;
      if (this.config.maxResults && searchResult.products.length > this.config.maxResults) {
        searchResult = {
          ...searchResult,
          products: searchResult.products.slice(0, this.config.maxResults),
        };
        progressCallback({ step: 'Search Service', status: 'IN_PROGRESS', message: `Limiting results to ${this.config.maxResults}` });
      }

      const message = `Search completed: ${searchResult.products.length} products found`;
      progressCallback({ step: 'Search Service', status: 'COMPLETED', message });
      console.log(`[SearchService] ${message}`);

      return searchResult;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      progressCallback({ step: 'Search Service', status: 'FAILED', message: errorMessage });
      console.error(`[SearchService] Search failed: ${errorMessage}`);

      return createFailedSearchResult(
        query,
        errorMessage,
        Date.now() - startTime
      );
    }
  }

  /**
   * Searches with automatic retry on failure
   */
  async searchWithRetry(query: SearchQuery, maxRetries: number = 2): Promise<SearchResult> {
    let lastResult: SearchResult | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`[SearchService] Search attempt ${attempt}/${maxRetries}`);

      lastResult = await this.search(query);

      if (lastResult.success) {
        return lastResult;
      }

      if (attempt < maxRetries) {
        console.log(`[SearchService] Retrying search...`);
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }

    return lastResult || createFailedSearchResult(
      query,
      'All search attempts failed',
      0
    );
  }
}

// Singleton instance
let searchServiceInstance: SearchService | null = null;

/**
 * Gets or creates SearchService singleton
 */
export function getSearchService(config?: SearchServiceConfig): SearchService {
  if (!searchServiceInstance) {
    searchServiceInstance = new SearchService(config);
  }
  return searchServiceInstance;
}

/**
 * Resets the singleton (for testing)
 */
export function resetSearchService(): void {
  searchServiceInstance = null;
}
