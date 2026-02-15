/**
 * Screenshot Manager - Handles taking and saving screenshots
 *
 * Implements specification step 10:
 * - Take screenshot of checkout/order confirmation
 * - Save as proof
 */

import { Page } from 'playwright';
import * as path from 'path';
import * as fs from 'fs';

// Default screenshots directory
const SCREENSHOTS_DIR = path.join(__dirname, '..', '..', '..', 'screenshots');

export interface ScreenshotOptions {
  fullPage?: boolean;
  type?: 'png' | 'jpeg';
  quality?: number;  // Only for jpeg
}

const DEFAULT_OPTIONS: ScreenshotOptions = {
  fullPage: true,
  type: 'png',
};

/**
 * Ensures the screenshots directory exists
 */
function ensureScreenshotsDir(): void {
  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
    console.log(`[Screenshot] Created screenshots directory: ${SCREENSHOTS_DIR}`);
  }
}

/**
 * Generates a unique filename for a screenshot
 */
function generateFilename(prefix: string, extension: string = 'png'): string {
  const timestamp = new Date().toISOString()
    .replace(/[:.]/g, '-')
    .replace('T', '_')
    .slice(0, -5);  // Remove milliseconds and Z

  return `${prefix}_${timestamp}.${extension}`;
}

/**
 * Takes a screenshot of the current page
 *
 * @param page - Playwright page instance
 * @param name - Descriptive name for the screenshot
 * @param options - Screenshot options
 * @returns Path to the saved screenshot
 */
export async function takeScreenshot(
  page: Page,
  name: string,
  options: ScreenshotOptions = DEFAULT_OPTIONS
): Promise<string> {
  ensureScreenshotsDir();

  const filename = generateFilename(name, options.type || 'png');
  const filepath = path.join(SCREENSHOTS_DIR, filename);

  console.log(`[Screenshot] Taking screenshot: ${filename}`);

  await page.screenshot({
    path: filepath,
    fullPage: options.fullPage ?? true,
    type: options.type || 'png',
    ...(options.type === 'jpeg' && options.quality ? { quality: options.quality } : {}),
  });

  console.log(`[Screenshot] Saved: ${filepath}`);

  return filepath;
}

/**
 * Takes a screenshot of the checkout/order confirmation page
 * This is the required "proof" screenshot from the specification
 */
export async function takeCheckoutScreenshot(page: Page): Promise<string> {
  return takeScreenshot(page, 'checkout_confirmation', {
    fullPage: true,
    type: 'png',
  });
}

/**
 * Takes a screenshot of an error state
 */
export async function takeErrorScreenshot(page: Page, errorName: string): Promise<string> {
  const safeName = errorName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
  return takeScreenshot(page, `error_${safeName}`, {
    fullPage: true,
    type: 'png',
  });
}

/**
 * Takes a screenshot of search results
 */
export async function takeSearchResultsScreenshot(page: Page, query: string): Promise<string> {
  const safeQuery = query.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
  return takeScreenshot(page, `search_${safeQuery}`, {
    fullPage: false,  // Just viewport for search results
    type: 'png',
  });
}

/**
 * Takes a screenshot of the cart
 */
export async function takeCartScreenshot(page: Page): Promise<string> {
  return takeScreenshot(page, 'cart', {
    fullPage: true,
    type: 'png',
  });
}

/**
 * Takes multiple screenshots at key points in the flow
 * Useful for debugging and documentation
 */
export async function takeFlowScreenshots(
  page: Page,
  stepName: string,
  requestId: string
): Promise<string> {
  const safeName = `${requestId}_${stepName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  return takeScreenshot(page, safeName, {
    fullPage: true,
    type: 'png',
  });
}

/**
 * Gets list of all screenshots in the directory
 */
export function listScreenshots(): string[] {
  ensureScreenshotsDir();

  const files = fs.readdirSync(SCREENSHOTS_DIR)
    .filter(file => file.endsWith('.png') || file.endsWith('.jpeg') || file.endsWith('.jpg'))
    .sort()
    .reverse();  // Most recent first

  return files.map(file => path.join(SCREENSHOTS_DIR, file));
}

/**
 * Cleans up old screenshots (keeps last N)
 */
export function cleanupOldScreenshots(keepCount: number = 50): void {
  const files = listScreenshots();

  if (files.length <= keepCount) {
    return;
  }

  const filesToDelete = files.slice(keepCount);

  for (const file of filesToDelete) {
    try {
      fs.unlinkSync(file);
      console.log(`[Screenshot] Deleted old screenshot: ${path.basename(file)}`);
    } catch (error) {
      console.error(`[Screenshot] Failed to delete: ${file}`, error);
    }
  }

  console.log(`[Screenshot] Cleaned up ${filesToDelete.length} old screenshots`);
}

/**
 * Gets the screenshots directory path
 */
export function getScreenshotsDir(): string {
  return SCREENSHOTS_DIR;
}
