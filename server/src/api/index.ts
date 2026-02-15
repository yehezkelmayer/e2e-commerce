/**
 * API Layer - Express Routes
 *
 * Main router that combines all API endpoints
 * as specified in section 4.1: "api – endpoints שמפעילים את האוטומציה"
 */

import { Router } from 'express';
import searchRouter from './searchRouter';
import purchaseRouter from './purchaseRouter';
import statusRouter from './statusRouter';

const router = Router();

// Mount routers
router.use('/search', searchRouter);
router.use('/purchase', purchaseRouter);
router.use('/status', statusRouter);

// Also mount screenshots under root /api
router.use('/', statusRouter);

export default router;

// Re-export individual routers for direct access if needed
export { searchRouter, purchaseRouter, statusRouter };
