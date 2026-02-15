import { Product } from './Product';
import { Currency } from './enums';

/**
 * Single item in the shopping cart
 */
export interface CartItem {
  /** The product */
  product: Product;

  /** Quantity of this product in cart */
  quantity: number;
}

/**
 * Shopping cart model
 */
export interface Cart {
  /** Items in the cart */
  items: CartItem[];

  /** Total price of all items */
  totalPrice: number;

  /** Total number of items (sum of quantities) */
  totalItems: number;

  /** Currency (assumes all items have same currency) */
  currency: Currency;
}

/**
 * Creates an empty cart
 */
export function createEmptyCart(): Cart {
  return {
    items: [],
    totalPrice: 0,
    totalItems: 0,
    currency: Currency.INR, // Default for Automation Exercise
  };
}

/**
 * Adds a product to the cart
 *
 * @param cart - Current cart state
 * @param product - Product to add
 * @param quantity - Quantity to add (default 1)
 * @returns New cart with product added
 */
export function addToCart(cart: Cart, product: Product, quantity: number = 1): Cart {
  const existingItemIndex = cart.items.findIndex(
    (item) => item.product.id === product.id
  );

  let newItems: CartItem[];

  if (existingItemIndex >= 0) {
    // Update existing item quantity
    newItems = cart.items.map((item, index) =>
      index === existingItemIndex
        ? { ...item, quantity: item.quantity + quantity }
        : item
    );
  } else {
    // Add new item
    newItems = [...cart.items, { product, quantity }];
  }

  return calculateCartTotals({
    ...cart,
    items: newItems,
    currency: product.currency,
  });
}

/**
 * Removes a product from the cart
 *
 * @param cart - Current cart state
 * @param productId - ID of product to remove
 * @returns New cart with product removed
 */
export function removeFromCart(cart: Cart, productId: string): Cart {
  const newItems = cart.items.filter((item) => item.product.id !== productId);

  return calculateCartTotals({
    ...cart,
    items: newItems,
  });
}

/**
 * Calculates cart totals (totalPrice and totalItems)
 *
 * @param cart - Cart to calculate
 * @returns Cart with updated totals
 */
export function calculateCartTotals(cart: Cart): Cart {
  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return {
    ...cart,
    totalItems,
    totalPrice: Math.round(totalPrice * 100) / 100, // Round to 2 decimal places
  };
}

/**
 * Clears all items from the cart
 *
 * @param cart - Cart to clear
 * @returns Empty cart
 */
export function clearCart(cart: Cart): Cart {
  return {
    ...cart,
    items: [],
    totalPrice: 0,
    totalItems: 0,
  };
}
