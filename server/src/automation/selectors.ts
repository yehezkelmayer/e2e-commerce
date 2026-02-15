/**
 * Centralized selectors for Automation Exercise website
 *
 * All CSS/XPath selectors are defined here for easy maintenance.
 * If the website structure changes, only this file needs to be updated.
 *
 * IMPORTANT: These selectors were analyzed from automationexercise.com
 * and should be verified periodically for stability.
 */

export const SELECTORS = {
  // ============================================
  // Navigation
  // ============================================
  NAV: {
    HOME: 'a[href="/"]',
    PRODUCTS: 'a[href="/products"]',
    CART: 'a[href="/view_cart"]',
    LOGIN: 'a[href="/login"]',
    LOGOUT: 'a[href="/logout"]',
    LOGGED_IN_USER: 'a:has-text("Logged in as")',
  },

  // ============================================
  // Products Page (/products)
  // ============================================
  PRODUCTS: {
    // Search
    SEARCH_INPUT: '#search_product',
    SEARCH_BUTTON: '#submit_search',

    // Product listing container
    PRODUCTS_LIST: '.features_items',

    // Individual product card
    PRODUCT_CARD: '.product-image-wrapper, .productinfo',
    PRODUCT_IMAGE: '.productinfo img',
    PRODUCT_TITLE: '.productinfo p',
    PRODUCT_PRICE: '.productinfo h2',

    // Add to cart - multiple possible selectors
    ADD_TO_CART_BUTTON: '.productinfo .add-to-cart, .product-overlay .add-to-cart',
    ADD_TO_CART_OVERLAY: '.product-overlay .add-to-cart',

    // View product link
    VIEW_PRODUCT: 'a[href^="/product_details/"]',

    // After adding to cart - modal
    CONTINUE_SHOPPING_BUTTON: 'button.close-modal, .modal-footer .btn-success',
    VIEW_CART_LINK: 'a[href="/view_cart"] u:has-text("View Cart")',
    MODAL_CONTENT: '.modal-content',
  },

  // ============================================
  // Product Details Page (/product_details/{id})
  // ============================================
  PRODUCT_DETAILS: {
    PRODUCT_NAME: '.product-information h2',
    PRODUCT_PRICE: '.product-information span span',
    PRODUCT_CATEGORY: '.product-information p:first-of-type',
    QUANTITY_INPUT: '#quantity',
    ADD_TO_CART_BUTTON: 'button.cart',
  },

  // ============================================
  // Cart Page (/view_cart)
  // ============================================
  CART: {
    CART_TABLE: '#cart_info_table',
    CART_ITEMS: '#cart_info_table tbody tr',
    CART_ITEM_NAME: '.cart_description h4 a',
    CART_ITEM_PRICE: '.cart_price p',
    CART_ITEM_QUANTITY: '.cart_quantity button',
    CART_ITEM_TOTAL: '.cart_total p',
    CART_DELETE_BUTTON: '.cart_quantity_delete',

    // Checkout button
    CHECKOUT_BUTTON: '.check_out, a.btn.check_out',

    // Empty cart message - multiple possible selectors
    EMPTY_CART_MESSAGE: '#empty_cart, .cart_info p:has-text("Cart is empty"), #cart_info:has-text("empty")',

    // Register/Login modal (appears if not logged in)
    REGISTER_LOGIN_MODAL: '#checkoutModal',
    REGISTER_LOGIN_LINK: '#checkoutModal a[href="/login"]',
  },

  // ============================================
  // Login/Signup Page (/login)
  // ============================================
  LOGIN: {
    // Login form
    LOGIN_EMAIL: 'input[data-qa="login-email"]',
    LOGIN_PASSWORD: 'input[data-qa="login-password"]',
    LOGIN_BUTTON: 'button[data-qa="login-button"]',

    // Signup form
    SIGNUP_NAME: 'input[data-qa="signup-name"]',
    SIGNUP_EMAIL: 'input[data-qa="signup-email"]',
    SIGNUP_BUTTON: 'button[data-qa="signup-button"]',

    // Error messages
    LOGIN_ERROR: '.login-form p[style*="color: red"]',
    SIGNUP_ERROR: '.signup-form p[style*="color: red"]',
  },

  // ============================================
  // Signup Form Page (/signup) - Account Information
  // ============================================
  SIGNUP: {
    // Title (Mr/Mrs)
    TITLE_MR: '#id_gender1',
    TITLE_MRS: '#id_gender2',

    // Account info
    PASSWORD: '#password',

    // Date of birth
    DAYS: '#days',
    MONTHS: '#months',
    YEARS: '#years',

    // Checkboxes
    NEWSLETTER: '#newsletter',
    SPECIAL_OFFERS: '#optin',

    // Address info
    FIRST_NAME: '#first_name',
    LAST_NAME: '#last_name',
    COMPANY: '#company',
    ADDRESS1: '#address1',
    ADDRESS2: '#address2',
    COUNTRY: '#country',
    STATE: '#state',
    CITY: '#city',
    ZIPCODE: '#zipcode',
    MOBILE_NUMBER: '#mobile_number',

    // Submit
    CREATE_ACCOUNT_BUTTON: 'button[data-qa="create-account"]',

    // Success
    ACCOUNT_CREATED: 'h2[data-qa="account-created"]',
    CONTINUE_BUTTON: 'a[data-qa="continue-button"]',
  },

  // ============================================
  // Checkout Page (/checkout)
  // ============================================
  CHECKOUT: {
    // Address display
    DELIVERY_ADDRESS: '#address_delivery',
    BILLING_ADDRESS: '#address_invoice',

    // Order items
    ORDER_TABLE: '#cart_info',

    // Comment area
    COMMENT_TEXTAREA: 'textarea.form-control',

    // Place order button
    PLACE_ORDER_BUTTON: 'a.check_out, a[href="/payment"]',
  },

  // ============================================
  // Payment Page (/payment)
  // ============================================
  PAYMENT: {
    // Payment form
    FORM: '#payment-form',
    NAME_ON_CARD: 'input[data-qa="name-on-card"]',
    CARD_NUMBER: 'input[data-qa="card-number"]',
    CVC: 'input[data-qa="cvc"]',
    EXPIRY_MONTH: 'input[data-qa="expiry-month"]',
    EXPIRY_YEAR: 'input[data-qa="expiry-year"]',

    // Submit button
    PAY_BUTTON: 'button[data-qa="pay-button"]',

    // Success message
    SUCCESS_MESSAGE: '#success_message .alert-success', // More specific
    ORDER_PLACED: 'h2[data-qa="order-placed"]',

    // Download invoice / Continue
    DOWNLOAD_INVOICE: 'a.btn.check_out',
    CONTINUE_BUTTON: 'a[data-qa="continue-button"]',
  },

  // ============================================
  // Common / Shared
  // ============================================
  COMMON: {
    // Page loader
    LOADER: '.loader, .loading',

    // Alert messages
    ALERT_SUCCESS: '.alert-success',
    ALERT_ERROR: '.alert-danger',

    // Modal
    MODAL: '.modal',
    MODAL_CLOSE: '.modal .close, button.close-modal',

    // Cookie consent (if any)
    COOKIE_ACCEPT: '.cc-compliance .cc-btn',
  },
} as const;

/**
 * URLs for Automation Exercise website
 */
export const URLS = {
  BASE: 'https://automationexercise.com',
  HOME: 'https://automationexercise.com',
  PRODUCTS: 'https://automationexercise.com/products',
  CART: 'https://automationexercise.com/view_cart',
  LOGIN: 'https://automationexercise.com/login',
  SIGNUP: 'https://automationexercise.com/signup',
  CHECKOUT: 'https://automationexercise.com/checkout',
  PAYMENT: 'https://automationexercise.com/payment',
  PAYMENT_DONE: 'https://automationexercise.com/payment_done',
} as const;

/**
 * Timeouts configuration (in milliseconds)
 */
export const TIMEOUTS = {
  NAVIGATION: 30000,      // 30 seconds for page navigation
  ELEMENT: 10000,         // 10 seconds for element to appear
  ELEMENT_CLICK: 5000,    // 5 seconds for clickable element
  ANIMATION: 1000,        // 1 second for animations
  NETWORK_IDLE: 5000,     // 5 seconds for network to be idle
} as const;
