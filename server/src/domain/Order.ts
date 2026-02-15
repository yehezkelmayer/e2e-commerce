import { CartItem } from './Cart';
import { OrderStatus, Currency } from './enums';

/**
 * Shipping/billing details for an order
 * Based on Automation Exercise checkout form fields
 */
export interface ShippingDetails {
  /** First name */
  firstName: string;

  /** Last name */
  lastName: string;

  /** Company name (optional) */
  company?: string;

  /** Street address line 1 */
  address1: string;

  /** Street address line 2 (optional) */
  address2?: string;

  /** Country */
  country: string;

  /** State/Province */
  state: string;

  /** City */
  city: string;

  /** ZIP/Postal code */
  zipCode: string;

  /** Mobile/Phone number */
  phone: string;
}

/**
 * Payment details (for display only - not actual payment processing)
 */
export interface PaymentDetails {
  /** Name on card */
  nameOnCard: string;

  /** Card number (masked for security) */
  cardNumber: string;

  /** CVC code */
  cvc: string;

  /** Expiry month */
  expiryMonth: string;

  /** Expiry year */
  expiryYear: string;
}

/**
 * Complete order model
 */
export interface Order {
  /** Unique order ID */
  id: string;

  /** Order creation timestamp */
  createdAt: Date;

  /** Items in the order */
  items: CartItem[];

  /** Total price */
  totalPrice: number;

  /** Currency */
  currency: Currency;

  /** Shipping details */
  shippingDetails: ShippingDetails;

  /** Payment details (optional - only if payment step is reached) */
  paymentDetails?: PaymentDetails;

  /** Current order status */
  status: OrderStatus;

  /** Path to checkout screenshot */
  screenshotPath?: string;

  /** Error message if order failed */
  errorMessage?: string;
}

/**
 * Creates a new order from cart and shipping details
 *
 * @param items - Cart items
 * @param totalPrice - Total price
 * @param currency - Currency
 * @param shippingDetails - Shipping information
 * @returns New Order object
 */
export function createOrder(
  items: CartItem[],
  totalPrice: number,
  currency: Currency,
  shippingDetails: ShippingDetails
): Order {
  return {
    id: generateOrderId(),
    createdAt: new Date(),
    items,
    totalPrice,
    currency,
    shippingDetails,
    status: OrderStatus.PENDING,
  };
}

/**
 * Generates a unique order ID
 */
function generateOrderId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `ORD-${timestamp}-${randomPart}`.toUpperCase();
}

/**
 * Updates order status
 *
 * @param order - Order to update
 * @param status - New status
 * @param errorMessage - Optional error message (for FAILED status)
 * @returns Updated order
 */
export function updateOrderStatus(
  order: Order,
  status: OrderStatus,
  errorMessage?: string
): Order {
  return {
    ...order,
    status,
    errorMessage: status === OrderStatus.FAILED ? errorMessage : undefined,
  };
}

/**
 * Adds screenshot path to order
 *
 * @param order - Order to update
 * @param screenshotPath - Path to screenshot file
 * @returns Updated order
 */
export function addScreenshotToOrder(order: Order, screenshotPath: string): Order {
  return {
    ...order,
    screenshotPath,
  };
}

/**
 * Default shipping details for testing
 * Uses fake data - NOT real personal information
 */
export const DEFAULT_TEST_SHIPPING: ShippingDetails = {
  firstName: 'Test',
  lastName: 'User',
  company: 'Test Company',
  address1: '123 Test Street',
  address2: 'Apt 456',
  country: 'Israel',
  state: 'Tel Aviv',
  city: 'Tel Aviv',
  zipCode: '12345',
  phone: '0501234567',
};

/**
 * Default payment details for testing
 * Uses fake card data - NOT real payment information
 */
export const DEFAULT_TEST_PAYMENT: PaymentDetails = {
  nameOnCard: 'Test User',
  cardNumber: '4111111111111111', // Standard test card number
  cvc: '123',
  expiryMonth: '12',
  expiryYear: '2028',
};
