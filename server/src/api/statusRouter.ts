/**
 * Status Router - API endpoints for automation status and screenshots
 */

import { Router, Request, Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import { getPurchaseService } from '../services';
import { listScreenshots, getScreenshotsDir } from '../automation';

const router = Router();

/**
 * GET /api/status/:requestId
 *
 * Gets the status of an automation run
 */
router.get('/:requestId', async (req: Request, res: Response) => {
  const { requestId } = req.params;

  console.log(`[API] GET /api/status/${requestId}`);

  try {
    const purchaseService = getPurchaseService();
    const status = purchaseService.getStatus(requestId);

    if (!status) {
      res.status(404).json({
        success: false,
        error: 'Status not found for this request ID',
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
 * GET /api/status
 *
 * Lists all recent automation runs
 */
router.get('/', async (_req: Request, res: Response) => {
  console.log(`[API] GET /api/status (list)`);

  try {
    const purchaseService = getPurchaseService();
    const purchases = purchaseService.listPurchases();

    res.json({
      success: true,
      count: purchases.length,
      runs: purchases.map(p => ({
        requestId: p.requestId,
        startedAt: p.status.startedAt,
        completedAt: p.status.completedAt,
        success: p.status.success,
        currentStep: p.status.currentStep,
        error: p.status.error,
      })),
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[API] List status error: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/screenshots
 *
 * Lists all available screenshots
 */
router.get('/screenshots', async (_req: Request, res: Response) => {
  console.log(`[API] GET /api/screenshots`);

  try {
    const screenshots = listScreenshots();

    res.json({
      success: true,
      count: screenshots.length,
      screenshots: screenshots.map(filepath => ({
        filename: path.basename(filepath),
        path: filepath,
        url: `/api/screenshots/${path.basename(filepath)}`,
      })),
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[API] List screenshots error: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/screenshots/:filename
 *
 * Serves a screenshot file
 */
router.get('/screenshots/:filename', async (req: Request, res: Response) => {
  const { filename } = req.params;

  console.log(`[API] GET /api/screenshots/${filename}`);

  try {
    // Sanitize filename to prevent directory traversal
    const sanitizedFilename = path.basename(filename);
    const filepath = path.join(getScreenshotsDir(), sanitizedFilename);

    // Check if file exists
    if (!fs.existsSync(filepath)) {
      res.status(404).json({
        success: false,
        error: 'Screenshot not found',
      });
      return;
    }

    // Determine content type
    const ext = path.extname(filename).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' :
                       ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' :
                       'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    res.sendFile(filepath);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[API] Get screenshot error: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

export default router;
