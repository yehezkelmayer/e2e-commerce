/**
 * Automation Orchestrator - Main entry point for the automation flow
 */

import { Page } from 'playwright';
import { BrowserManager } from './BrowserManager';
import { searchProducts, navigateToProducts } from './SearchAutomation';
import { addFirstProductToCart, goToCart, isCartEmpty, addProductToCartFromDetailPage } from './CartAutomation';
import { completeCheckout } from './CheckoutAutomation';
import { takeCheckoutScreenshot, takeErrorScreenshot, takeFlowScreenshots } from './ScreenshotManager';

import {
  SearchQuery,
  SearchResult,
  Product,
  ShippingDetails,
  PaymentDetails,
  AutomationStatus,
  AutomationStep,
  ProductSelectionPolicy,
  DEFAULT_TEST_SHIPPING,
  DEFAULT_TEST_PAYMENT,
  createInitialStatus,
} from '../domain';

export interface AutomationConfig {
  headless?: boolean;
  shippingDetails?: ShippingDetails;
  paymentDetails?: PaymentDetails;
  selectionPolicy?: ProductSelectionPolicy;
  takeScreenshotsAtEachStep?: boolean;
}

export interface AutomationResult {
  success: boolean;
  status: AutomationStatus;
  searchResult?: SearchResult;
  selectedProduct?: Product;
  screenshotPath?: string;
  error?: string;
}

const DEFAULT_CONFIG: AutomationConfig = {
  headless: process.env.HEADLESS !== 'false',
  shippingDetails: DEFAULT_TEST_SHIPPING,
  paymentDetails: DEFAULT_TEST_PAYMENT,
  selectionPolicy: ProductSelectionPolicy.FIRST,
  takeScreenshotsAtEachStep: false,
};

/**
 * Main automation orchestrator
 * Runs the complete E2E flow from search to checkout
 */
export async function runAutomation(
  searchQuery: SearchQuery,
  requestId: string,
  config: AutomationConfig = {},
  progressCallback: (log: unknown) => void = () => {}
): Promise<AutomationResult> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  let status = createInitialStatus(requestId);
  let browserManager: BrowserManager | null = null;
  let page: Page | null = null;
  let searchResult: SearchResult | undefined;
  let selectedProduct: Product | undefined;
  let screenshotPath: string | undefined;

  progressCallback({ step: AutomationStep.INITIALIZING, status: 'IN_PROGRESS', message: 'Starting automation run' });

  try {
    browserManager = new BrowserManager({ headless: finalConfig.headless });
    await browserManager.launch(progressCallback);
    page = await browserManager.newPage(progressCallback);

    await navigateToProducts(page, progressCallback);

    if (finalConfig.takeScreenshotsAtEachStep) await takeFlowScreenshots(page, 'catalog', requestId);

    searchResult = await searchProducts(page, searchQuery, progressCallback);
    if (!searchResult.success) throw new Error(searchResult.errorMessage || 'Search failed');
    if (searchResult.products.length === 0) throw new Error('No products found matching the search query');

    if (finalConfig.takeScreenshotsAtEachStep) await takeFlowScreenshots(page, 'search_results', requestId);

    const policy = searchQuery.selectionPolicy || finalConfig.selectionPolicy;
    const addedProduct = await addFirstProductToCart(page, searchResult.products, policy, progressCallback);
    if (!addedProduct) throw new Error('Failed to select and add product to cart');
    selectedProduct = addedProduct;

    if (finalConfig.takeScreenshotsAtEachStep) await takeFlowScreenshots(page, 'added_to_cart', requestId);

    await goToCart(page, progressCallback);
    const cartEmpty = await isCartEmpty(page, progressCallback);
    if (cartEmpty) throw new Error('Cart is empty after adding product');

    if (finalConfig.takeScreenshotsAtEachStep) await takeFlowScreenshots(page, 'cart', requestId);

    const checkoutResult = await completeCheckout(
      page,
      finalConfig.shippingDetails,
      finalConfig.paymentDetails,
      `Test order - Request ID: ${requestId}`,
      progressCallback
    );
    if (!checkoutResult.success) throw new Error(checkoutResult.error || 'Checkout failed');

    progressCallback({ step: AutomationStep.TAKE_SCREENSHOT, status: 'IN_PROGRESS', message: 'Taking final screenshot' });
    screenshotPath = await takeCheckoutScreenshot(page);
    progressCallback({ step: AutomationStep.TAKE_SCREENSHOT, status: 'COMPLETED', message: `Screenshot saved: ${screenshotPath}` });

    progressCallback({ step: AutomationStep.COMPLETED, status: 'COMPLETED', message: 'Automation finished successfully' });

    return { success: true, status, searchResult, selectedProduct, screenshotPath };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    progressCallback({ step: status.currentStep || AutomationStep.INITIALIZING, status: 'FAILED', message: errorMessage });
    status.error = errorMessage;

    if (page) {
      try {
        screenshotPath = await takeErrorScreenshot(page, errorMessage.substring(0, 30));
        status.screenshotPath = screenshotPath;
      } catch { /* ignore */ }
    }

    return { success: false, status, searchResult, selectedProduct, screenshotPath, error: errorMessage };

  } finally {
    if (browserManager) {
      await browserManager.close(progressCallback);
    }
  }
}

/**
 * Runs only the search part of the automation (no checkout)
 */
export async function runSearchOnly(
  searchQuery: SearchQuery,
  _requestId: string,
  config: Partial<AutomationConfig> = {},
  progressCallback: (log: unknown) => void = () => {}
): Promise<{ success: boolean; result?: SearchResult; error?: string }> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  let browserManager: BrowserManager | null = null;

  try {
    browserManager = new BrowserManager({ headless: finalConfig.headless });
    await browserManager.launch(progressCallback);
    const page = await browserManager.newPage(progressCallback);

    const result = await searchProducts(page, searchQuery, progressCallback);

    return {
      success: result.success,
      result,
      error: result.errorMessage,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    progressCallback({ step: 'SearchOnly', status: 'FAILED', message: errorMessage });
    return {
      success: false,
      error: errorMessage,
    };

  } finally {
    if (browserManager) {
      await browserManager.close(progressCallback);
    }
  }
}

// Re-export components for direct access
export { BrowserManager, getBrowserManager, resetBrowserManager } from './BrowserManager';
export { searchProducts, navigateToProducts, getProductDetails } from './SearchAutomation';
export { addFirstProductToCart, goToCart, proceedToCheckout, selectProduct, addProductToCartFromDetailPage } from './CartAutomation';
export { completeCheckout, registerNewUser, fillPaymentDetails } from './CheckoutAutomation';
export { takeCheckoutScreenshot, takeErrorScreenshot, takeFlowScreenshots, listScreenshots, getScreenshotsDir } from './ScreenshotManager';
export { withRetry, sleep, waitForCondition } from './RetryHelper';
export { SELECTORS, URLS, TIMEOUTS } from './selectors';


/**
 * Runs only the purchase part of the automation for a specific product
 */
export async function runPurchaseOnly(
  productToBuy: Product,
  requestId: string,
  config: AutomationConfig = {},
  progressCallback: (log: unknown) => void = () => {}
): Promise<AutomationResult> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  let status = createInitialStatus(requestId);
  let browserManager: BrowserManager | null = null;
  let page: Page | null = null;
  let screenshotPath: string | undefined;

  progressCallback({ step: AutomationStep.INITIALIZING, status: 'IN_PROGRESS', message: `Starting purchase for "${productToBuy.title}"` });

  try {
    if (!productToBuy.productUrl) {
      throw new Error('Product is missing a `productUrl` to navigate to.');
    }

    browserManager = new BrowserManager({ headless: finalConfig.headless });
    await browserManager.launch(progressCallback);
    page = await browserManager.newPage(progressCallback);

    await addProductToCartFromDetailPage(page, productToBuy.productUrl, 1, progressCallback);

    await goToCart(page, progressCallback);
    const cartEmpty = await isCartEmpty(page, progressCallback);
    if (cartEmpty) throw new Error('Cart is empty after adding product');

    const checkoutResult = await completeCheckout(
      page,
      finalConfig.shippingDetails,
      finalConfig.paymentDetails,
      `Test order - Request ID: ${requestId}`,
      progressCallback
    );
    if (!checkoutResult.success) throw new Error(checkoutResult.error || 'Checkout failed');

    progressCallback({ step: AutomationStep.TAKE_SCREENSHOT, status: 'IN_PROGRESS', message: 'Taking final screenshot' });
    screenshotPath = await takeCheckoutScreenshot(page);
    progressCallback({ step: AutomationStep.TAKE_SCREENSHOT, status: 'COMPLETED', message: `Screenshot saved: ${screenshotPath}` });

    progressCallback({ step: AutomationStep.COMPLETED, status: 'COMPLETED', message: 'Purchase finished successfully' });

    return { success: true, status, selectedProduct: productToBuy, screenshotPath };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    progressCallback({ step: status.currentStep || AutomationStep.INITIALIZING, status: 'FAILED', message: errorMessage });
    status.error = errorMessage;

    if (page) {
      try {
        screenshotPath = await takeErrorScreenshot(page, errorMessage.substring(0, 30));
        status.screenshotPath = screenshotPath;
      } catch { /* ignore */ }
    }

    return { success: false, status, selectedProduct: productToBuy, screenshotPath, error: errorMessage };

  } finally {
    if (browserManager) {
      await browserManager.close(progressCallback);
    }
  }
}
