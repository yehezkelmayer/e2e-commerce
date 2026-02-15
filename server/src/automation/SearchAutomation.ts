/**
 * Search Automation - Handles product search and result extraction
 *
 * Implements specification steps 3-5:
 * - Navigate to catalog/search
 * - Execute search based on query
 * - Extract results from DOM
 */

import { Page } from 'playwright';
import { SELECTORS, URLS, TIMEOUTS } from './selectors';
import { withRetry } from './RetryHelper';
import {
  Product,
  RawProduct,
  normalizeProduct,
  SearchQuery,
  SearchResult,
  createSearchResult,
  createFailedSearchResult,
  filterByMaxPrice,
} from '../domain';
import { AutomationStep } from '../domain/enums';

type ProgressCallback = (log: unknown) => void;
const noop: ProgressCallback = () => {};

const SOURCE_NAME = 'automationexercise.com';

/**
 * Navigates to the products page
 */
export async function navigateToProducts(page: Page, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.NAVIGATE_TO_CATALOG, status: 'IN_PROGRESS', message: 'Navigating to products page...' });

  await page.goto(URLS.PRODUCTS, {
    waitUntil: 'domcontentloaded',
    timeout: TIMEOUTS.NAVIGATION,
  });

  await page.waitForSelector(SELECTORS.PRODUCTS.PRODUCTS_LIST, {
    timeout: TIMEOUTS.ELEMENT,
  });

  progressCallback({ step: AutomationStep.NAVIGATE_TO_CATALOG, status: 'COMPLETED', message: 'Products page loaded.' });
}

/**
 * Executes a search query
 */
export async function executeSearch(page: Page, query: string, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.EXECUTE_SEARCH, status: 'IN_PROGRESS', message: `Executing search for: "${query}"` });

  const searchInput = page.locator(SELECTORS.PRODUCTS.SEARCH_INPUT);
  await searchInput.waitFor({ timeout: TIMEOUTS.ELEMENT });
  await searchInput.clear();
  await searchInput.fill(query);

  const searchButton = page.locator(SELECTORS.PRODUCTS.SEARCH_BUTTON);
  await searchButton.click();

  await page.waitForLoadState('networkidle', {
    timeout: TIMEOUTS.NETWORK_IDLE,
  }).catch(() => {
    progressCallback({ step: AutomationStep.EXECUTE_SEARCH, status: 'IN_PROGRESS', message: 'Network idle timeout (non-critical)' });
  });

  await page.waitForSelector(SELECTORS.PRODUCTS.PRODUCTS_LIST, {
    timeout: TIMEOUTS.ELEMENT,
  });

  progressCallback({ step: AutomationStep.EXECUTE_SEARCH, status: 'COMPLETED', message: 'Search executed successfully.' });
}

/**
 * Extracts raw product data from the DOM
 */
async function extractRawProducts(page: Page, progressCallback: ProgressCallback = noop): Promise<RawProduct[]> {
  progressCallback({ step: AutomationStep.EXTRACT_RESULTS, status: 'IN_PROGRESS', message: 'Extracting products from DOM...' });

  const products = await page.evaluate(() => {
    const results: Array<{
      id?: string;
      title?: string;
      price?: string;
      imageUrl?: string;
      productUrl?: string;
    }> = [];
    const productElements = document.querySelectorAll('.product-image-wrapper');
    productElements.forEach((element: Element, index: number) => {
      try {
        const infoDiv = element.querySelector('.productinfo') || element.querySelector('.single-products');
        if (!infoDiv) return;
        const priceElement = infoDiv.querySelector('h2');
        const price = priceElement?.textContent?.trim() || '';
        const titleElement = infoDiv.querySelector('p');
        const title = titleElement?.textContent?.trim() || '';
        const imgElement = infoDiv.querySelector('img') || element.querySelector('img');
        const imageUrl = imgElement?.getAttribute('src') || '';
        const linkElement = element.querySelector('a[href*="/product_details/"]');
        let productUrl = linkElement?.getAttribute('href') || '';
        if (productUrl && !productUrl.startsWith('http')) {
          productUrl = `https://automationexercise.com${productUrl}`;
        }
        let id = '';
        const idMatch = productUrl.match(/product_details\/(\d+)/);
        if (idMatch) {
          id = idMatch[1];
        } else {
          id = `product-${index + 1}`;
        }
        if (title && price) {
          results.push({
            id,
            title,
            price,
            imageUrl: imageUrl.startsWith('http') ? imageUrl :
                      imageUrl ? `https://automationexercise.com${imageUrl}` : undefined,
            productUrl,
          });
        }
      } catch (err) {
        // This log is inside evaluate, so it goes to the browser console, not our logger.
        console.error('Error extracting product:', err);
      }
    });
    return results;
  });

  progressCallback({ step: AutomationStep.EXTRACT_RESULTS, status: 'COMPLETED', message: `Extracted ${products.length} raw products.` });
  return products;
}

/**
 * Main search function - orchestrates the full search flow
 */
export async function searchProducts(
  page: Page,
  searchQuery: SearchQuery,
  progressCallback: ProgressCallback = noop
): Promise<SearchResult> {
  const startTime = Date.now();

  try {
    const navResult = await withRetry(
      () => navigateToProducts(page, progressCallback),
      { maxAttempts: 2 },
      'navigateToProducts',
      progressCallback
    );
    if (!navResult.success) throw navResult.error || new Error('Failed to navigate to products');

    const searchResult = await withRetry(
      () => executeSearch(page, searchQuery.query, progressCallback),
      { maxAttempts: 2 },
      'executeSearch',
      progressCallback
    );
    if (!searchResult.success) throw searchResult.error || new Error('Failed to execute search');

    const extractResult = await withRetry(
      () => extractRawProducts(page, progressCallback),
      { maxAttempts: 2 },
      'extractRawProducts',
      progressCallback
    );
    if (!extractResult.success || !extractResult.result) throw extractResult.error || new Error('Failed to extract products');

    const rawProducts = extractResult.result;
    
    const normalizedProducts = rawProducts.map(raw => normalizeProduct(raw, SOURCE_NAME));
    progressCallback({ step: 'NormalizeProducts', status: 'IN_PROGRESS', message: `Normalized ${normalizedProducts.length} products. Now filtering...` });

    const products: Product[] = normalizedProducts.filter((p): p is Product => p !== null);

    if (normalizedProducts.length !== products.length) {
       progressCallback({ step: 'NormalizeProducts', status: 'COMPLETED', message: `Filtered out ${normalizedProducts.length - products.length} invalid products (missing URL).` });
    }

    let filteredProducts = products;
    if (searchQuery.maxPrice !== undefined && searchQuery.maxPrice > 0) {
      const originalCount = filteredProducts.length;
      filteredProducts = filterByMaxPrice(filteredProducts, searchQuery.maxPrice);
      progressCallback({ step: 'FilterResults', status: 'COMPLETED', message: `Filtered from ${originalCount} to ${filteredProducts.length} products with maxPrice: ${searchQuery.maxPrice}` });
    }

    const searchTimeMs = Date.now() - startTime;
    return createSearchResult(filteredProducts, searchQuery, searchTimeMs);

  } catch (error) {
    const searchTimeMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);
    progressCallback({ step: 'SearchProducts', status: 'FAILED', message: errorMessage });
    return createFailedSearchResult(searchQuery, errorMessage, searchTimeMs);
  }
}

/**
 * Gets product details from a product detail page
 */
export async function getProductDetails(page: Page, productUrl: string, progressCallback: ProgressCallback = noop): Promise<Product | null> {
  progressCallback({ step: 'GetProductDetails', status: 'IN_PROGRESS', message: `Getting details for: ${productUrl}` });
  try {
    await page.goto(productUrl, {
      waitUntil: 'domcontentloaded',
      timeout: TIMEOUTS.NAVIGATION,
    });

    const rawProduct = await page.evaluate(() => {
      const nameEl = document.querySelector('.product-information h2');
      const priceEl = document.querySelector('.product-information span span');
      return {
        title: nameEl?.textContent?.trim(),
        price: priceEl?.textContent?.trim(),
        productUrl: window.location.href,
      };
    });

    if (!rawProduct.title || !rawProduct.price) {
      throw new Error('Could not find product title or price on detail page.');
    }
    
    const product = normalizeProduct(rawProduct, SOURCE_NAME);

    if (!product) {
      throw new Error('Failed to normalize product details from detail page.');
    }

    progressCallback({ step: 'GetProductDetails', status: 'COMPLETED', message: `Successfully fetched details for ${product.title}` });
    return product;

  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    progressCallback({ step: 'GetProductDetails', status: 'FAILED', message });
    return null;
  }
}
