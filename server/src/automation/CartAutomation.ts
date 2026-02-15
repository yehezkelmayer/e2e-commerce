/**
 * Cart Automation - Handles adding products to cart
 *
 * Implements specification steps 6-7:
 * - Select product based on policy
 * - Add to cart
 */

import { Page } from 'playwright';
import { SELECTORS, URLS, TIMEOUTS } from './selectors';
import { withRetry, sleep } from './RetryHelper';
import { Product, ProductSelectionPolicy } from '../domain';
import { AutomationStep } from '../domain/enums';

type ProgressCallback = (log: unknown) => void;
const noop: ProgressCallback = () => {};

/**
 * Selects a product from search results based on policy
 */
export function selectProduct(
  products: Product[],
  policy: ProductSelectionPolicy = ProductSelectionPolicy.FIRST,
  progressCallback: ProgressCallback = noop,
): Product | null {
  if (products.length === 0) {
    progressCallback({ step: AutomationStep.SELECT_PRODUCT, status: 'FAILED', message: 'No products to select from' });
    return null;
  }

  progressCallback({ step: AutomationStep.SELECT_PRODUCT, status: 'IN_PROGRESS', message: `Selecting product using policy: ${policy}` });

  let selected: Product;

  switch (policy) {
    case ProductSelectionPolicy.CHEAPEST:
      selected = products.reduce((min, product) => (product.price < min.price ? product : min));
      break;
    case ProductSelectionPolicy.MOST_EXPENSIVE:
      selected = products.reduce((max, product) => (product.price > max.price ? product : max));
      break;
    case ProductSelectionPolicy.FIRST:
    default:
      selected = products[0];
      break;
  }

  progressCallback({ step: AutomationStep.SELECT_PRODUCT, status: 'COMPLETED', message: `Selected product: "${selected.title}" at ${selected.price} ${selected.currency}` });
  return selected;
}

/**
 * Adds a product to cart from the search results page
 */
export async function addProductToCartFromResults(
  page: Page,
  productIndex: number = 0,
  progressCallback: ProgressCallback = noop,
): Promise<void> {
  progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: `Adding product at index ${productIndex} to cart...` });

  const productCards = page.locator('.product-image-wrapper');
  const count = await productCards.count();

  if (count === 0) throw new Error('No products found on page');

  if (productIndex >= count) {
    progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: `Index ${productIndex} out of range, using first product` });
    productIndex = 0;
  }

  const productCard = productCards.nth(productIndex);
  await productCard.scrollIntoViewIfNeeded();
  progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Hovering over product...' });
  await productCard.hover();
  await sleep(500);

  const addToCartButton = productCard.locator('.product-overlay .add-to-cart, .productinfo .add-to-cart').first();
  await addToCartButton.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT_CLICK });
  await addToCartButton.click();

  progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Clicked Add to Cart button.' });
  await handleAddToCartModal(page, progressCallback);
}

/**
 * Adds a product to cart from its detail page
 */
export async function addProductToCartFromDetailPage(
  page: Page,
  productUrl: string,
  quantity: number = 1,
  progressCallback: ProgressCallback = noop,
): Promise<void> {
  progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: `Adding product from detail page: ${productUrl}` });

  await page.goto(productUrl, { waitUntil: 'domcontentloaded', timeout: TIMEOUTS.NAVIGATION });

  const quantityInput = page.locator(SELECTORS.PRODUCT_DETAILS.QUANTITY_INPUT);
  if (await quantityInput.isVisible()) {
    await quantityInput.fill(quantity.toString());
  }

  const addToCartButton = page.locator(SELECTORS.PRODUCT_DETAILS.ADD_TO_CART_BUTTON);
  await addToCartButton.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT_CLICK });
  await addToCartButton.click();

  progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Clicked Add to Cart button on detail page.' });

  await handleAddToCartModal(page, progressCallback);
}

/**
 * Handles the "Added to cart" modal that appears after adding a product
 */
async function handleAddToCartModal(page: Page, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Handling "Added to cart" modal...' });
  try {
    const modal = page.locator('#cartModal .modal-content');
    await modal.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
    progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Modal appeared.' });
    await sleep(500);

    const continueButton = page.locator('#cartModal button.close-modal');
    if (await continueButton.isVisible()) {
      await continueButton.click();
      progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Clicked "Continue Shopping".' });
    } else {
      await page.keyboard.press('Escape');
      progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Modal continue button not found, pressed Escape.' });
    }

    await modal.waitFor({ state: 'hidden', timeout: TIMEOUTS.ANIMATION }).catch(() => {
      progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: 'Modal did not hide, pressing Escape again.' });
      return page.keyboard.press('Escape');
    });
    progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'COMPLETED', message: 'Modal closed successfully.' });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    progressCallback({ step: AutomationStep.ADD_TO_CART, status: 'IN_PROGRESS', message: `Modal handling error: ${errorMsg}. Pressing Escape.` });
    await page.keyboard.press('Escape').catch(() => {});
  }
}

/**
 * Navigates to the cart page
 */
export async function goToCart(page: Page, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Navigating to cart...' });
  const result = await withRetry(async () => {
    await page.goto(URLS.CART, { waitUntil: 'domcontentloaded', timeout: TIMEOUTS.NAVIGATION });
    await Promise.race([
      page.waitForSelector(SELECTORS.CART.CART_TABLE, { timeout: TIMEOUTS.ELEMENT }),
      page.waitForSelector(SELECTORS.CART.EMPTY_CART_MESSAGE, { timeout: TIMEOUTS.ELEMENT }),
    ]);
  }, { maxAttempts: 2 }, 'goToCart');

  if (!result.success) throw result.error || new Error('Failed to navigate to cart');
  progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Cart page loaded.' });
}

/**
 * Checks if cart is empty
 */
export async function isCartEmpty(page: Page, progressCallback: ProgressCallback = noop): Promise<boolean> {
  const emptyMessage = page.locator(SELECTORS.CART.EMPTY_CART_MESSAGE);
  const hasEmptyMessage = await emptyMessage.isVisible().catch(() => false);
  if (hasEmptyMessage) {
    progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Cart is empty (found empty message).' });
    return true;
  }
  const productRows = page.locator('#cart_info_table tbody tr[id^="product-"]');
  const productCount = await productRows.count().catch(() => 0);
  const isEmpty = productCount === 0;
  progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: `Cart has ${productCount} products - ${isEmpty ? 'empty' : 'not empty'}.` });
  return isEmpty;
}

/**
 * Clicks the checkout button from cart page
 */
export async function proceedToCheckout(page: Page, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Proceeding to checkout...' });
  const checkoutButton = page.locator(SELECTORS.CART.CHECKOUT_BUTTON);
  await checkoutButton.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
  await checkoutButton.click();

  const loginModal = page.locator(SELECTORS.CART.REGISTER_LOGIN_MODAL);
  try {
    await loginModal.waitFor({ state: 'visible', timeout: 3000 });
    progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Login modal appeared, clicking register/login link...' });
    const registerLoginLink = page.locator(SELECTORS.CART.REGISTER_LOGIN_LINK);
    await registerLoginLink.click();
    return;
  } catch {
    progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'No login modal, proceeding to checkout page.' });
  }
  await page.waitForURL('**/checkout**', { timeout: TIMEOUTS.NAVIGATION }).catch(() => {
    progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'URL did not change to checkout, continuing.' });
  });
}

/**
 * Full flow: Add first matching product to cart
 */
export async function addFirstProductToCart(
  page: Page,
  products: Product[],
  policy: ProductSelectionPolicy = ProductSelectionPolicy.FIRST,
  progressCallback: ProgressCallback = noop,
): Promise<Product | null> {
  const selectedProduct = selectProduct(products, policy, progressCallback);
  if (!selectedProduct) return null;

  const productIndex = products.findIndex((p) => p.id === selectedProduct.id);
  const result = await withRetry(
    () => addProductToCartFromResults(page, productIndex, progressCallback),
    { maxAttempts: 2 },
    'addProductToCart'
  );

  if (!result.success) throw result.error || new Error('Failed to add product to cart');
  return selectedProduct;
}
