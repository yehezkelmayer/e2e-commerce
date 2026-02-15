/**
 * Browser Manager - Handles Playwright browser lifecycle
 */

import { Browser, BrowserContext, Page, chromium } from 'playwright';
import { TIMEOUTS } from './selectors';
import { AutomationStep } from '../domain';

type ProgressCallback = (log: unknown) => void;
const noop: ProgressCallback = () => {};

export interface BrowserConfig {
  headless: boolean;
  slowMo?: number;
  timeout?: number;
  viewport?: { width: number; height: number };
}

const DEFAULT_CONFIG: BrowserConfig = {
  headless: process.env.HEADLESS !== 'false',
  slowMo: process.env.NODE_ENV === 'development' ? 50 : 0,
  timeout: TIMEOUTS.NAVIGATION,
  viewport: { width: 1280, height: 720 },
};

export class BrowserManager {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private config: BrowserConfig;

  constructor(config: Partial<BrowserConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  async launch(progressCallback: ProgressCallback = noop): Promise<void> {
    if (this.browser) {
      progressCallback({ step: AutomationStep.BROWSER_LAUNCH, status: 'SKIPPED', message: 'Browser already launched.' });
      return;
    }
    progressCallback({ step: AutomationStep.BROWSER_LAUNCH, status: 'IN_PROGRESS', message: `Launching browser (headless: ${this.config.headless})` });
    this.browser = await chromium.launch({
      headless: this.config.headless,
      slowMo: this.config.slowMo,
      args: ['--disable-blink-features=AutomationControlled', '--disable-dev-shm-usage', '--no-sandbox'],
    });
    this.context = await this.browser.newContext({
      viewport: this.config.viewport,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      locale: 'en-US',
    });
    this.context.setDefaultTimeout(this.config.timeout || TIMEOUTS.NAVIGATION);
    progressCallback({ step: AutomationStep.BROWSER_LAUNCH, status: 'COMPLETED', message: 'Browser launched successfully.' });
  }

  async newPage(progressCallback: ProgressCallback = noop): Promise<Page> {
    if (!this.context) {
      throw new Error('Browser context not initialized. Call launch() first.');
    }
    progressCallback({ step: AutomationStep.BROWSER_LAUNCH, status: 'IN_PROGRESS', message: 'Creating new page...' });
    this.page = await this.context.newPage();
    this.page.setDefaultNavigationTimeout(TIMEOUTS.NAVIGATION);
    this.page.setDefaultTimeout(TIMEOUTS.ELEMENT);
    progressCallback({ step: AutomationStep.BROWSER_LAUNCH, status: 'IN_PROGRESS', message: 'New page created.' });
    return this.page;
  }

  getPage(): Page | null { return this.page; }
  getContext(): BrowserContext | null { return this.context; }

  async close(progressCallback: ProgressCallback = noop): Promise<void> {
    progressCallback({ step: 'BrowserClose', status: 'IN_PROGRESS', message: 'Closing browser...' });
    if (this.page) await this.page.close().catch(() => {});
    if (this.context) await this.context.close().catch(() => {});
    if (this.browser) await this.browser.close().catch(() => {});
    this.page = null;
    this.context = null;
    this.browser = null;
    progressCallback({ step: 'BrowserClose', status: 'COMPLETED', message: 'Browser closed.' });
  }

  async takeScreenshot(path: string, fullPage: boolean = true, progressCallback: ProgressCallback = noop): Promise<string> {
    if (!this.page) throw new Error('No page available for screenshot');
    await this.page.screenshot({ path, fullPage, type: 'png' });
    progressCallback({ step: AutomationStep.TAKE_SCREENSHOT, status: 'IN_PROGRESS', message: `Screenshot saved: ${path}` });
    return path;
  }

  async navigateTo(url: string, progressCallback: ProgressCallback = noop): Promise<void> {
    if (!this.page) throw new Error('No page available for navigation');
    progressCallback({ step: AutomationStep.NAVIGATE_TO_CATALOG, status: 'IN_PROGRESS', message: `Navigating to: ${url}` });
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: TIMEOUTS.NAVIGATION });
    await this.page.waitForLoadState('networkidle', { timeout: TIMEOUTS.NETWORK_IDLE }).catch(() => {
      progressCallback({ step: AutomationStep.NAVIGATE_TO_CATALOG, status: 'IN_PROGRESS', message: 'Network idle timeout (non-critical)' });
    });
  }

  isLaunched(): boolean { return this.browser !== null; }
}

// Singleton instance for reuse
let browserManagerInstance: BrowserManager | null = null;

export function getBrowserManager(config?: Partial<BrowserConfig>): BrowserManager {
  if (!browserManagerInstance) {
    browserManagerInstance = new BrowserManager(config);
  }
  return browserManagerInstance;
}

export async function resetBrowserManager(): Promise<void> {
  if (browserManagerInstance) {
    await browserManagerInstance.close();
    browserManagerInstance = null;
  }
}
