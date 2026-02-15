/**
 * Purchase Service - Business logic for complete purchase flow
 *
 * Responsibilities:
 * - Orchestrate the full purchase flow
 * - Manage automation status
 * - Handle errors and provide meaningful feedback
 */

import { v4 as uuidv4 } from 'uuid';
import {
  SearchQuery,
  ShippingDetails,
  PaymentDetails,
  AutomationStatus,
  ProductSelectionPolicy,
  DEFAULT_TEST_SHIPPING,
  DEFAULT_TEST_PAYMENT,
  validateSearchQuery,
  createInitialStatus,
} from '../domain';
import { runAutomation, AutomationResult } from '../automation';

export interface PurchaseRequest {
  searchQuery: SearchQuery;
  shippingDetails?: ShippingDetails;
  paymentDetails?: PaymentDetails;
  selectionPolicy?: ProductSelectionPolicy;
}

export interface PurchaseResponse {
  success: boolean;
  requestId: string;
  status: AutomationStatus;
  screenshotPath?: string;
  error?: string;
  productPurchased?: {
    title: string;
    price: number;
    currency: string;
  };
}

export interface PurchaseServiceConfig {
  headless?: boolean;
  takeScreenshotsAtEachStep?: boolean;
}

const DEFAULT_CONFIG: PurchaseServiceConfig = {
  headless: process.env.HEADLESS !== 'false',
  takeScreenshotsAtEachStep: false,
};

/**
 * Purchase Service class
 */
export class PurchaseService {
  private config: PurchaseServiceConfig;

  // Store for tracking active purchases
  private activePurchases: Map<string, AutomationStatus> = new Map();

  constructor(config: PurchaseServiceConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Initiates a full purchase flow
   *
   * @param request - Purchase request with search query and optional details
   * @returns Purchase response with status and result
   */
  async purchase(request: PurchaseRequest): Promise<PurchaseResponse> {
    const requestId = uuidv4();

    console.log(`[PurchaseService] Starting purchase (${requestId})`);
    console.log(`[PurchaseService] Search query: "${request.searchQuery.query}"`);

    // Validate search query
    const validation = validateSearchQuery(request.searchQuery);
    if (!validation.valid) {
      console.log(`[PurchaseService] Validation failed: ${validation.error}`);
      return {
        success: false,
        requestId,
        status: createInitialStatus(requestId),
        error: validation.error,
      };
    }

    // Initialize status tracking
    const initialStatus = createInitialStatus(requestId);
    this.activePurchases.set(requestId, initialStatus);

    try {
      // Run the full automation
      const result: AutomationResult = await runAutomation(
        {
          ...request.searchQuery,
          selectionPolicy: request.selectionPolicy || ProductSelectionPolicy.FIRST,
        },
        requestId,
        {
          headless: this.config.headless,
          shippingDetails: request.shippingDetails || DEFAULT_TEST_SHIPPING,
          paymentDetails: request.paymentDetails || DEFAULT_TEST_PAYMENT,
          selectionPolicy: request.selectionPolicy || ProductSelectionPolicy.FIRST,
          takeScreenshotsAtEachStep: this.config.takeScreenshotsAtEachStep,
        }
      );

      // Update stored status
      this.activePurchases.set(requestId, result.status);

      const response: PurchaseResponse = {
        success: result.success,
        requestId,
        status: result.status,
        screenshotPath: result.screenshotPath,
        error: result.error,
      };

      // Add purchased product info if available
      if (result.selectedProduct) {
        response.productPurchased = {
          title: result.selectedProduct.title,
          price: result.selectedProduct.price,
          currency: result.selectedProduct.currency,
        };
      }

      console.log(`[PurchaseService] Purchase ${result.success ? 'completed' : 'failed'} (${requestId})`);

      return response;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[PurchaseService] Purchase failed: ${errorMessage}`);

      const failedStatus = this.activePurchases.get(requestId) || createInitialStatus(requestId);
      failedStatus.error = errorMessage;

      return {
        success: false,
        requestId,
        status: failedStatus,
        error: errorMessage,
      };

    } finally {
      // Clean up old entries (keep for 1 hour)
      this.cleanupOldPurchases();
    }
  }

  /**
   * Gets the status of a purchase by request ID
   */
  getStatus(requestId: string): AutomationStatus | null {
    return this.activePurchases.get(requestId) || null;
  }

  /**
   * Lists all active/recent purchases
   */
  listPurchases(): Array<{ requestId: string; status: AutomationStatus }> {
    return Array.from(this.activePurchases.entries()).map(([requestId, status]) => ({
      requestId,
      status,
    }));
  }

  /**
   * Cleans up old purchase records (older than 1 hour)
   */
  private cleanupOldPurchases(): void {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;

    for (const [requestId, status] of this.activePurchases.entries()) {
      if (status.startedAt.getTime() < oneHourAgo) {
        this.activePurchases.delete(requestId);
      }
    }
  }
}

// Singleton instance
let purchaseServiceInstance: PurchaseService | null = null;

/**
 * Gets or creates PurchaseService singleton
 */
export function getPurchaseService(config?: PurchaseServiceConfig): PurchaseService {
  if (!purchaseServiceInstance) {
    purchaseServiceInstance = new PurchaseService(config);
  }
  return purchaseServiceInstance;
}

/**
 * Resets the singleton (for testing)
 */
export function resetPurchaseService(): void {
  purchaseServiceInstance = null;
}
