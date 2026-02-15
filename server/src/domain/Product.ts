import { Currency } from './enums';

/**
 * Normalized product model as specified in section 3.2
 * All products scraped from the target site are converted to this format
 */
export interface Product {
  /** Unique identifier for the product */
  id: string;

  /** Product title/name */
  title: string;

  /** Price as a number (normalized from string like "$19.99" or "Rs. 500") */
  price: number;

  /** Currency code */
  currency: Currency;

  /** URL to product image (optional - may not always be available) */
  imageUrl?: string;

  /** Direct URL to the product page */
  productUrl: string;

  /** Source website identifier */
  source: string;
}

/**
 * Raw product data before normalization (as scraped from DOM)
 */
export interface RawProduct {
  id?: string;
  title?: string;
  price?: string; // Raw price string like "Rs. 500" or "$19.99"
  imageUrl?: string;
  productUrl?: string;
}

/**
 * Normalizes a raw price string to a number
 * Handles formats like: "Rs. 500", "$19.99", "19.99 USD", "500"
 *
 * @param priceString - Raw price string from DOM
 * @returns Normalized price as number
 */
export function normalizePrice(priceString: string): number {
  if (!priceString || typeof priceString !== 'string') {
    return 0;
  }

  // Remove commas, then find the first valid number (integer or float)
  const match = priceString.replace(/,/g, '').match(/[\d]+(\.[\d]+)?/);

  if (!match) {
    return 0;
  }

  const price = parseFloat(match[0]);
  return isNaN(price) ? 0 : price;
}

/**
 * Detects currency from a price string
 *
 * @param priceString - Raw price string from DOM
 * @returns Detected currency or default (USD)
 */
export function detectCurrency(priceString: string): Currency {
  if (!priceString || typeof priceString !== 'string') {
    return Currency.USD;
  }

  const lowerPrice = priceString.toLowerCase();

  if (lowerPrice.includes('rs') || lowerPrice.includes('₹')) {
    return Currency.INR;
  }
  if (lowerPrice.includes('$') || lowerPrice.includes('usd')) {
    return Currency.USD;
  }
  if (lowerPrice.includes('€') || lowerPrice.includes('eur')) {
    return Currency.EUR;
  }
  if (lowerPrice.includes('£') || lowerPrice.includes('gbp')) {
    return Currency.GBP;
  }
  if (lowerPrice.includes('₪') || lowerPrice.includes('ils')) {
    return Currency.ILS;
  }

  // Default for Automation Exercise (uses Rs.)
  return Currency.INR;
}

/**
 * Normalizes a raw product from DOM scraping to a standardized Product
 *
 * @param raw - Raw product data from DOM
 * @param source - Source website identifier
 * @returns Normalized Product or null if essential data (like URL) is missing
 */
export function normalizeProduct(raw: RawProduct, source: string): Product | null {
  // A product is not valid for our purposes if it doesn't have a URL we can navigate to.
  if (!raw.productUrl || typeof raw.productUrl !== 'string' || raw.productUrl.trim() === '') {
    return null;
  }

  const priceString = raw.price || '0';

  return {
    id: raw.id || generateProductId(raw),
    title: raw.title?.trim() || 'Unknown Product',
    price: normalizePrice(priceString),
    currency: detectCurrency(priceString),
    imageUrl: raw.imageUrl,
    productUrl: raw.productUrl,
    source,
  };
}

/**
 * Generates a unique ID for a product if none exists
 */
function generateProductId(raw: RawProduct): string {
  const base = raw.title || raw.productUrl || Date.now().toString();
  return Buffer.from(base).toString('base64').substring(0, 12);
}
