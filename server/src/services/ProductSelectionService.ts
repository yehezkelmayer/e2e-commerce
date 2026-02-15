/**
 * Product Selection Service - Business logic for product selection policy
 *
 * Implements specification section 3.2 step 6:
 * "Select product based on defined policy (e.g., cheapest or first in list)"
 */

import { Product, ProductSelectionPolicy } from '../domain';

/**
 * Selects a product from a list based on the specified policy
 *
 * @param products - List of products to select from
 * @param policy - Selection policy
 * @returns Selected product or null if list is empty
 */
export function selectProductByPolicy(
  products: Product[],
  policy: ProductSelectionPolicy = ProductSelectionPolicy.FIRST
): Product | null {
  if (!products || products.length === 0) {
    console.log('[ProductSelection] No products to select from');
    return null;
  }

  console.log(`[ProductSelection] Selecting from ${products.length} products using policy: ${policy}`);

  let selected: Product;

  switch (policy) {
    case ProductSelectionPolicy.CHEAPEST:
      selected = selectCheapest(products);
      break;

    case ProductSelectionPolicy.MOST_EXPENSIVE:
      selected = selectMostExpensive(products);
      break;

    case ProductSelectionPolicy.FIRST:
    default:
      selected = products[0];
      break;
  }

  console.log(`[ProductSelection] Selected: "${selected.title}" (${selected.price} ${selected.currency})`);

  return selected;
}

/**
 * Selects the cheapest product
 */
function selectCheapest(products: Product[]): Product {
  return products.reduce((min, product) =>
    product.price < min.price ? product : min
  );
}

/**
 * Selects the most expensive product
 */
function selectMostExpensive(products: Product[]): Product {
  return products.reduce((max, product) =>
    product.price > max.price ? product : max
  );
}

/**
 * Filters products by price range
 *
 * @param products - Products to filter
 * @param minPrice - Minimum price (inclusive)
 * @param maxPrice - Maximum price (inclusive)
 * @returns Filtered products
 */
export function filterByPriceRange(
  products: Product[],
  minPrice?: number,
  maxPrice?: number
): Product[] {
  return products.filter(product => {
    if (minPrice !== undefined && product.price < minPrice) {
      return false;
    }
    if (maxPrice !== undefined && product.price > maxPrice) {
      return false;
    }
    return true;
  });
}

/**
 * Sorts products by price
 *
 * @param products - Products to sort
 * @param ascending - Sort ascending (true) or descending (false)
 * @returns Sorted products (new array)
 */
export function sortByPrice(products: Product[], ascending: boolean = true): Product[] {
  return [...products].sort((a, b) =>
    ascending ? a.price - b.price : b.price - a.price
  );
}

/**
 * Sorts products by title
 *
 * @param products - Products to sort
 * @param ascending - Sort ascending (true) or descending (false)
 * @returns Sorted products (new array)
 */
export function sortByTitle(products: Product[], ascending: boolean = true): Product[] {
  return [...products].sort((a, b) => {
    const comparison = a.title.localeCompare(b.title);
    return ascending ? comparison : -comparison;
  });
}

/**
 * Gets product statistics from a list
 */
export function getProductStats(products: Product[]): {
  count: number;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  currencies: string[];
} {
  if (products.length === 0) {
    return {
      count: 0,
      minPrice: 0,
      maxPrice: 0,
      avgPrice: 0,
      currencies: [],
    };
  }

  const prices = products.map(p => p.price);
  const currencies = [...new Set(products.map(p => p.currency))];

  return {
    count: products.length,
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    avgPrice: prices.reduce((sum, p) => sum + p, 0) / prices.length,
    currencies,
  };
}
