/**
 * Search Router - API endpoints for product search
 */

import { Router, Request, Response } from 'express';
import { getSearchService } from '../services';
import { SearchQuery, ProductSelectionPolicy } from '../domain';

const router = Router();

/**
 * POST /api/search
 *
 * Searches for products based on the query
 *
 * Request body:
 * {
 *   query: string,          // Required - search text
 *   maxPrice?: number,      // Optional - maximum price filter
 *   category?: string,      // Optional - category filter
 *   selectionPolicy?: string // Optional - 'FIRST', 'CHEAPEST', 'MOST_EXPENSIVE'
 * }
 *
 * Response:
 * {
 *   success: boolean,
 *   products: Product[],
 *   totalFound: number,
 *   searchTimeMs: number,
 *   error?: string
 * }
 */
router.post('/', async (req: Request, res: Response) => {
  const requestId = req.headers['x-request-id'] as string || 'unknown';

  console.log(`[API] POST /api/search (${requestId})`);
  console.log(`[API] Body:`, JSON.stringify(req.body));

  try {
    // Extract and validate request body
    const { query, maxPrice, category, selectionPolicy } = req.body;

    if (!query || typeof query !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Missing required field: query',
      });
      return;
    }

    // Build search query
    const searchQuery: SearchQuery = {
      query: query.trim(),
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      category: category || undefined,
      selectionPolicy: parseSelectionPolicy(selectionPolicy),
    };

    // Execute search
    const searchService = getSearchService();
    const result = await searchService.search(searchQuery);

    // Return response
    res.json({
      success: result.success,
      products: result.products,
      totalFound: result.totalFound,
      searchTimeMs: result.searchTimeMs,
      query: result.query,
      error: result.errorMessage,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[API] Search error: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? errorMessage : undefined,
    });
  }
});

/**
 * Parses selection policy from string
 */
function parseSelectionPolicy(policy?: string): ProductSelectionPolicy | undefined {
  if (!policy) return undefined;

  const upper = policy.toUpperCase();
  if (upper in ProductSelectionPolicy) {
    return upper as ProductSelectionPolicy;
  }

  return undefined;
}

export default router;
