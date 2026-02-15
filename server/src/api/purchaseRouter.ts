/**
 * Purchase Router - API endpoints for full purchase flow
 */

import { Router, Request, Response } from 'express';
import { getPurchaseService, PurchaseRequest } from '../services';
import { ProductSelectionPolicy, ShippingDetails, PaymentDetails } from '../domain';

const router = Router();

/**
 * POST /api/purchase
 *
 * Initiates a full purchase flow: search -> add to cart -> checkout
 *
 * Request body:
 * {
 *   searchQuery: {
 *     query: string,
 *     maxPrice?: number,
 *     category?: string
 *   },
 *   selectionPolicy?: string,  // 'FIRST', 'CHEAPEST', 'MOST_EXPENSIVE'
 *   shippingDetails?: {...},   // Optional - uses test data if not provided
 *   paymentDetails?: {...}     // Optional - uses test data if not provided
 * }
 *
 * Response:
 * {
 *   success: boolean,
 *   requestId: string,
 *   status: AutomationStatus,
 *   screenshotPath?: string,
 *   productPurchased?: {...},
 *   error?: string
 * }
 */
router.post('/', async (req: Request, res: Response) => {
  const requestId = req.headers['x-request-id'] as string || 'unknown';

  console.log(`[API] POST /api/purchase (${requestId})`);
  console.log(`[API] Body:`, JSON.stringify(req.body));

  try {
    // Extract request body
    const {
      searchQuery,
      selectionPolicy,
      shippingDetails,
      paymentDetails,
    } = req.body;

    // Validate required fields
    if (!searchQuery || !searchQuery.query) {
      res.status(400).json({
        success: false,
        error: 'Missing required field: searchQuery.query',
      });
      return;
    }

    // Build purchase request
    const purchaseRequest: PurchaseRequest = {
      searchQuery: {
        query: searchQuery.query.trim(),
        maxPrice: searchQuery.maxPrice ? Number(searchQuery.maxPrice) : undefined,
        category: searchQuery.category || undefined,
      },
      selectionPolicy: parseSelectionPolicy(selectionPolicy),
      shippingDetails: shippingDetails ? validateShippingDetails(shippingDetails) : undefined,
      paymentDetails: paymentDetails ? validatePaymentDetails(paymentDetails) : undefined,
    };

    // Execute purchase
    const purchaseService = getPurchaseService();
    const result = await purchaseService.purchase(purchaseRequest);

    // Return response
    res.json({
      success: result.success,
      requestId: result.requestId,
      status: result.status,
      screenshotPath: result.screenshotPath,
      productPurchased: result.productPurchased,
      error: result.error,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[API] Purchase error: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? errorMessage : undefined,
    });
  }
});

/**
 * GET /api/purchase/:requestId
 *
 * Gets the status of a purchase by request ID
 */
router.get('/:requestId', async (req: Request, res: Response) => {
  const { requestId } = req.params;

  console.log(`[API] GET /api/purchase/${requestId}`);

  try {
    const purchaseService = getPurchaseService();
    const status = purchaseService.getStatus(requestId);

    if (!status) {
      res.status(404).json({
        success: false,
        error: 'Purchase not found',
      });
      return;
    }

    res.json({
      success: true,
      requestId,
      status,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[API] Get status error: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/purchase
 *
 * Lists all recent purchases
 */
router.get('/', async (_req: Request, res: Response) => {
  console.log(`[API] GET /api/purchase (list)`);

  try {
    const purchaseService = getPurchaseService();
    const purchases = purchaseService.listPurchases();

    res.json({
      success: true,
      count: purchases.length,
      purchases,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[API] List purchases error: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * Parses selection policy from string
 */
function parseSelectionPolicy(policy?: string): ProductSelectionPolicy | undefined {
  if (!policy) return undefined;

  const upper = policy.toUpperCase();
  if (upper in ProductSelectionPolicy) {
    return upper as ProductSelectionPolicy;
  }

  return undefined;
}

/**
 * Validates and returns shipping details
 */
function validateShippingDetails(details: Partial<ShippingDetails>): ShippingDetails | undefined {
  if (!details.firstName || !details.lastName || !details.address1 ||
      !details.city || !details.country || !details.zipCode || !details.phone) {
    return undefined;
  }

  return {
    firstName: details.firstName,
    lastName: details.lastName,
    company: details.company,
    address1: details.address1,
    address2: details.address2,
    country: details.country,
    state: details.state || '',
    city: details.city,
    zipCode: details.zipCode,
    phone: details.phone,
  };
}

/**
 * Validates and returns payment details
 */
function validatePaymentDetails(details: Partial<PaymentDetails>): PaymentDetails | undefined {
  if (!details.nameOnCard || !details.cardNumber || !details.cvc ||
      !details.expiryMonth || !details.expiryYear) {
    return undefined;
  }

  return {
    nameOnCard: details.nameOnCard,
    cardNumber: details.cardNumber,
    cvc: details.cvc,
    expiryMonth: details.expiryMonth,
    expiryYear: details.expiryYear,
  };
}

export default router;
