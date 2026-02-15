/**
 * Checkout Automation - Handles the checkout and payment flow
 */

import { Page } from 'playwright';
import { SELECTORS, URLS, TIMEOUTS } from './selectors';
import { withRetry } from './RetryHelper';
import {
  ShippingDetails,
  PaymentDetails,
  DEFAULT_TEST_SHIPPING,
  DEFAULT_TEST_PAYMENT,
} from '../domain';
import { AutomationStep } from '../domain/enums';

type ProgressCallback = (log: unknown) => void;
const noop: ProgressCallback = () => {};

async function hideAds(page: Page): Promise<void> {
  try {
    await page.evaluate(() => {
      const adElements = document.querySelectorAll('iframe[title*="Advertisement"], ins.adsbygoogle, [id^="google_ads"]');
      adElements.forEach((el) => {
        (el as HTMLElement).style.display = 'none';
        (el as HTMLElement).style.visibility = 'hidden';
      });
    });
  } catch {
    // Non-critical
  }
}

export async function registerNewUser(
  page: Page,
  email: string,
  shippingDetails: ShippingDetails,
  progressCallback: ProgressCallback = noop,
): Promise<void> {
  progressCallback({ step: 'RegisterUser', status: 'IN_PROGRESS', message: 'Starting new user registration...' });

  const currentUrl = page.url();
  if (!currentUrl.includes('/login')) {
    await page.goto(URLS.LOGIN, { waitUntil: 'domcontentloaded', timeout: TIMEOUTS.NAVIGATION });
  }

  progressCallback({ step: 'RegisterUser', status: 'IN_PROGRESS', message: 'Filling signup form...' });
  await page.locator(SELECTORS.LOGIN.SIGNUP_NAME).fill(`${shippingDetails.firstName} ${shippingDetails.lastName}`);
  await page.locator(SELECTORS.LOGIN.SIGNUP_EMAIL).fill(email);
  await page.locator(SELECTORS.LOGIN.SIGNUP_BUTTON).click();
  await page.waitForURL('**/signup**', { timeout: TIMEOUTS.NAVIGATION });

  progressCallback({ step: 'RegisterUser', status: 'IN_PROGRESS', message: 'Filling account and address information...' });
  await page.locator(SELECTORS.SIGNUP.TITLE_MR).check();
  await page.locator(SELECTORS.SIGNUP.PASSWORD).fill('Test@12345');
  await page.locator(SELECTORS.SIGNUP.DAYS).selectOption('15');
  await page.locator(SELECTORS.SIGNUP.MONTHS).selectOption('6');
  await page.locator(SELECTORS.SIGNUP.YEARS).selectOption('1990');
  await page.locator(SELECTORS.SIGNUP.FIRST_NAME).fill(shippingDetails.firstName);
  await page.locator(SELECTORS.SIGNUP.LAST_NAME).fill(shippingDetails.lastName);
  if (shippingDetails.company) await page.locator(SELECTORS.SIGNUP.COMPANY).fill(shippingDetails.company);
  await page.locator(SELECTORS.SIGNUP.ADDRESS1).fill(shippingDetails.address1);
  if (shippingDetails.address2) await page.locator(SELECTORS.SIGNUP.ADDRESS2).fill(shippingDetails.address2);
  await page.locator(SELECTORS.SIGNUP.COUNTRY).selectOption(shippingDetails.country);
  await page.locator(SELECTORS.SIGNUP.STATE).fill(shippingDetails.state);
  await page.locator(SELECTORS.SIGNUP.CITY).fill(shippingDetails.city);
  await page.locator(SELECTORS.SIGNUP.ZIPCODE).fill(shippingDetails.zipCode);
  await page.locator(SELECTORS.SIGNUP.MOBILE_NUMBER).fill(shippingDetails.phone);

  progressCallback({ step: 'RegisterUser', status: 'IN_PROGRESS', message: 'Creating account...' });
  await page.locator(SELECTORS.SIGNUP.CREATE_ACCOUNT_BUTTON).click();
  await page.waitForSelector(SELECTORS.SIGNUP.ACCOUNT_CREATED, { timeout: TIMEOUTS.ELEMENT });
  await page.locator(SELECTORS.SIGNUP.CONTINUE_BUTTON).click();
  await page.waitForLoadState('domcontentloaded');

  progressCallback({ step: 'RegisterUser', status: 'COMPLETED', message: 'User registration completed successfully.' });
}

export async function goToCheckout(page: Page, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Navigating to cart page...' });
  await page.goto(URLS.CART, { waitUntil: 'domcontentloaded', timeout: TIMEOUTS.NAVIGATION });
  await hideAds(page);

  const checkoutButton = page.locator(SELECTORS.CART.CHECKOUT_BUTTON);
  try {
    await checkoutButton.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
    await checkoutButton.scrollIntoViewIfNeeded();
    await checkoutButton.click({ force: true });
  } catch {
    throw new Error('Checkout button not found - cart may be empty');
  }

  const loginModal = page.locator(SELECTORS.CART.REGISTER_LOGIN_MODAL);
  try {
    await loginModal.waitFor({ state: 'visible', timeout: 3000 });
    progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Login required, registering new user...' });
    await page.locator(SELECTORS.CART.REGISTER_LOGIN_LINK).click();
    const testEmail = `test_${Date.now()}@test.com`;
    await registerNewUser(page, testEmail, DEFAULT_TEST_SHIPPING, progressCallback);
    
    progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'Re-navigating to cart after registration...' });
    await page.goto(URLS.CART, { waitUntil: 'domcontentloaded', timeout: TIMEOUTS.NAVIGATION });
    await checkoutButton.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
    await checkoutButton.click();
  } catch {
    progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'IN_PROGRESS', message: 'No login modal, proceeding.' });
  }

  await page.waitForURL('**/checkout**', { timeout: TIMEOUTS.NAVIGATION });
  progressCallback({ step: AutomationStep.GO_TO_CHECKOUT, status: 'COMPLETED', message: 'Checkout page loaded.' });
}

export async function fillCheckoutForm(page: Page, comment?: string, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.FILL_SHIPPING_DETAILS, status: 'IN_PROGRESS', message: 'Filling checkout form (comment)...' });
  if (comment) {
    const commentArea = page.locator(SELECTORS.CHECKOUT.COMMENT_TEXTAREA);
    if (await commentArea.isVisible()) {
      await commentArea.fill(comment);
    }
  }
  progressCallback({ step: AutomationStep.FILL_SHIPPING_DETAILS, status: 'IN_PROGRESS', message: 'Checkout form (comment) completed.' });
}

export async function placeOrder(page: Page, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: AutomationStep.FILL_SHIPPING_DETAILS, status: 'IN_PROGRESS', message: 'Placing order to proceed to payment...' });
  await hideAds(page);
  const placeOrderButton = page.locator(SELECTORS.CHECKOUT.PLACE_ORDER_BUTTON);
  await placeOrderButton.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
  await placeOrderButton.scrollIntoViewIfNeeded();
  await placeOrderButton.click({ force: true });
  await page.waitForURL('**/payment**', { timeout: TIMEOUTS.NAVIGATION });
  progressCallback({ step: AutomationStep.FILL_SHIPPING_DETAILS, status: 'COMPLETED', message: 'Order placed, on payment page.' });
}

export async function fillPaymentDetails(
  page: Page,
  paymentDetails: PaymentDetails = DEFAULT_TEST_PAYMENT,
  progressCallback: ProgressCallback = noop,
): Promise<void> {
  progressCallback({ step: 'FillPayment', status: 'IN_PROGRESS', message: 'Filling payment details...' });
  await hideAds(page);
  // Use domcontentloaded instead of networkidle - ads prevent network from being idle
  await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.NAVIGATION });

  try {
    progressCallback({ step: 'FillPayment', status: 'IN_PROGRESS', message: 'Checking for ad modal...' });
    const adFrameLocator = page.frameLocator('iframe[name*="google_ads_iframe"]');
    const closeButton = adFrameLocator.locator('#dismiss-button, div[aria-label*="Close"]');
    await closeButton.waitFor({ state: 'visible', timeout: 3000 });
    await closeButton.click();
    await page.waitForTimeout(500);
    progressCallback({ step: 'FillPayment', status: 'IN_PROGRESS', message: 'Ad modal closed.' });
  } catch (error) {
    progressCallback({ step: 'FillPayment', status: 'IN_PROGRESS', message: 'No ad modal found.' });
  }

  await page.evaluate(() => window.scrollTo(0, 0));
  
  const nameOnCard = page.locator(SELECTORS.PAYMENT.NAME_ON_CARD);
  await nameOnCard.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
  
  progressCallback({ step: 'FillPayment', status: 'IN_PROGRESS', message: 'Filling card information...' });
  await nameOnCard.fill(paymentDetails.nameOnCard);
  await page.locator(SELECTORS.PAYMENT.CARD_NUMBER).fill(paymentDetails.cardNumber);
  await page.locator(SELECTORS.PAYMENT.CVC).fill(paymentDetails.cvc);
  await page.locator(SELECTORS.PAYMENT.EXPIRY_MONTH).fill(paymentDetails.expiryMonth);
  await page.locator(SELECTORS.PAYMENT.EXPIRY_YEAR).fill(paymentDetails.expiryYear);

  progressCallback({ step: 'FillPayment', status: 'COMPLETED', message: 'Payment details filled.' });
}

export async function submitPayment(page: Page, progressCallback: ProgressCallback = noop): Promise<void> {
  progressCallback({ step: 'SubmitPayment', status: 'IN_PROGRESS', message: 'Submitting payment...' });
  await hideAds(page);
  const payButton = page.locator(SELECTORS.PAYMENT.PAY_BUTTON);
  await payButton.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
  await payButton.scrollIntoViewIfNeeded();
  await payButton.click({ force: true });

  await Promise.race([
    page.waitForURL('**/payment_done**', { timeout: TIMEOUTS.NAVIGATION }),
    page.waitForSelector(SELECTORS.PAYMENT.ORDER_PLACED, { timeout: TIMEOUTS.NAVIGATION }),
  ]);
  progressCallback({ step: 'SubmitPayment', status: 'COMPLETED', message: 'Payment submitted successfully.' });
}

export async function verifyOrderSuccess(page: Page, progressCallback: ProgressCallback = noop): Promise<boolean> {
  progressCallback({ step: 'VerifyOrder', status: 'IN_PROGRESS', message: 'Verifying order success...' });
  try {
    const successIndicator = page.locator(`${SELECTORS.PAYMENT.ORDER_PLACED}, ${SELECTORS.PAYMENT.SUCCESS_MESSAGE}`);
    await successIndicator.waitFor({ state: 'visible', timeout: TIMEOUTS.ELEMENT });
    progressCallback({ step: 'VerifyOrder', status: 'COMPLETED', message: 'Order confirmed successful!' });
    return true;
  } catch {
    progressCallback({ step: 'VerifyOrder', status: 'FAILED', message: 'Could not verify order success.' });
    return false;
  }
}

export async function completeCheckout(
  page: Page,
  _shippingDetails: ShippingDetails = DEFAULT_TEST_SHIPPING,
  paymentDetails: PaymentDetails = DEFAULT_TEST_PAYMENT,
  comment?: string,
  progressCallback: ProgressCallback = noop,
): Promise<{ success: boolean; error?: string }> {
  try {
    const goToCheckoutResult = await withRetry(() => goToCheckout(page, progressCallback), { maxAttempts: 2 }, 'goToCheckout');
    if (!goToCheckoutResult.success) throw goToCheckoutResult.error || new Error('Failed to go to checkout');

    await fillCheckoutForm(page, comment, progressCallback);

    const placeOrderResult = await withRetry(() => placeOrder(page, progressCallback), { maxAttempts: 2 }, 'placeOrder');
    if (!placeOrderResult.success) throw placeOrderResult.error || new Error('Failed to place order');

    await fillPaymentDetails(page, paymentDetails, progressCallback);

    const submitResult = await withRetry(() => submitPayment(page, progressCallback), { maxAttempts: 2 }, 'submitPayment');
    if (!submitResult.success) throw submitResult.error || new Error('Failed to submit payment');

    const success = await verifyOrderSuccess(page, progressCallback);
    return { success };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    progressCallback({ step: AutomationStep.FILL_SHIPPING_DETAILS, status: 'FAILED', message: `Checkout failed: ${errorMessage}` });
    return { success: false, error: errorMessage };
  }
}
