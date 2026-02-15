/**
 * Supported currencies for product prices
 */
export enum Currency {
  USD = 'USD',
  ILS = 'ILS',
  EUR = 'EUR',
  GBP = 'GBP',
  INR = 'INR', // Automation Exercise uses Indian Rupees
}

/**
 * Order status throughout the checkout flow
 */
export enum OrderStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/**
 * Automation steps as defined in the specification (section 3.2)
 * Used for tracking progress and displaying trace in UI
 */
export enum AutomationStep {
  INITIALIZING = 'INITIALIZING',
  BROWSER_LAUNCH = 'BROWSER_LAUNCH',
  LOGIN = 'LOGIN',
  NAVIGATE_TO_CATALOG = 'NAVIGATE_TO_CATALOG',
  EXECUTE_SEARCH = 'EXECUTE_SEARCH',
  EXTRACT_RESULTS = 'EXTRACT_RESULTS',
  SELECT_PRODUCT = 'SELECT_PRODUCT',
  ADD_TO_CART = 'ADD_TO_CART',
  GO_TO_CHECKOUT = 'GO_TO_CHECKOUT',
  FILL_SHIPPING_DETAILS = 'FILL_SHIPPING_DETAILS',
  TAKE_SCREENSHOT = 'TAKE_SCREENSHOT',
  COMPLETED = 'COMPLETED',
}

/**
 * Status of each automation step
 */
export enum StepStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
}

/**
 * Product selection policy - how to choose which product to buy
 */
export enum ProductSelectionPolicy {
  CHEAPEST = 'CHEAPEST',
  FIRST = 'FIRST',
  MOST_EXPENSIVE = 'MOST_EXPENSIVE',
}
