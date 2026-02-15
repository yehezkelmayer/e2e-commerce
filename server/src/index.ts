import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import apiRouter from './api';
import { logger } from './utils';
import { runSearchOnly, runPurchaseOnly, runAutomation } from './automation';
import { SearchQuery, Product, ProductSelectionPolicy } from './domain';

// Load environment variables
dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Create HTTP server
const server = http.createServer(app);

// Create WebSocket server
const wss = new WebSocketServer({ server });

// --- WebSocket Connection Logic ---
function handleWebSocketConnection(ws: WebSocket) {
  const connectionId = uuidv4();
  logger.info('WebSocket connection established', { connectionId });

  ws.on('message', async (message: string) => {
    const requestId = uuidv4();
    try {
      const parsedMessage = JSON.parse(message);
      const { type, payload } = parsedMessage;

      logger.info('WebSocket message received', { connectionId, type, requestId });

      // Track timing for all steps
      const stepTimers: Map<string, number> = new Map();

      const progressCallback = (log: unknown) => {
        if (ws.readyState !== WebSocket.OPEN) return;

        const logObj = log as { step?: string; status?: string; event?: string; [key: string]: unknown };

        // Skip event messages (SEARCH_COMPLETE, etc.)
        if (logObj.event) {
          ws.send(JSON.stringify(log));
          return;
        }

        const step = logObj.step || 'Unknown';
        const status = logObj.status || 'IN_PROGRESS';

        let durationMs: number | undefined;
        if (status === 'IN_PROGRESS') {
          if (!stepTimers.has(step)) {
            stepTimers.set(step, Date.now());
          }
        } else if (status === 'COMPLETED' || status === 'FAILED') {
          const startTime = stepTimers.get(step);
          if (startTime) {
            durationMs = Date.now() - startTime;
            stepTimers.delete(step);
          }
        }

        ws.send(JSON.stringify({ ...logObj, timestamp: new Date().toISOString(), durationMs }));
      };

      if (type === 'START_SEARCH') {
        const searchQuery: SearchQuery = {
          query: payload.query || 'tshirt',
          maxPrice: payload.maxPrice,
          selectionPolicy: payload.selectionPolicy || ProductSelectionPolicy.FIRST,
        };
        const result = await runSearchOnly(searchQuery, requestId, {}, progressCallback);
        progressCallback({ event: 'SEARCH_COMPLETE', payload: result });
        
      } else if (type === 'START_PURCHASE') {
        const productToBuy: Product = payload.product;
        const result = await runPurchaseOnly(productToBuy, requestId, {}, progressCallback);
        progressCallback({ event: 'PURCHASE_COMPLETE', payload: result });
        ws.close();

      } else if (type === 'START_FULL_AUTOMATION') {
        // Full automation: search + auto-select product + purchase
        const searchQuery: SearchQuery = {
          query: payload.query || 'tshirt',
          maxPrice: payload.maxPrice,
          selectionPolicy: payload.selectionPolicy || ProductSelectionPolicy.FIRST,
        };
        const result = await runAutomation(searchQuery, requestId, {
          selectionPolicy: searchQuery.selectionPolicy,
        }, progressCallback);
        progressCallback({ event: 'AUTOMATION_COMPLETE', payload: result });
        ws.close();

      } else {
        throw new Error(`Unknown message type: ${type}`);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('WebSocket message error', { connectionId, error: errorMessage, requestId });
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ event: 'ERROR', payload: { message: 'Invalid message or automation failed', details: error instanceof Error ? error.message : String(error) }}));
      }
    }
  });

  ws.on('close', () => {
    logger.info('WebSocket connection closed', { connectionId });
  });

  ws.on('error', (error) => {
    logger.error('WebSocket error', { connectionId, error });
  });
}
// --- End WebSocket Logic ---

// Handle WebSocket connections
wss.on('connection', handleWebSocketConnection);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
  credentials: true,
}));
app.use(express.json());

// Request ID middleware for tracing (Observability - section 4.3)
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = (req.headers['x-request-id'] as string) || uuidv4();
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
});

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = req.headers['x-request-id'] as string;
  const startTime = Date.now();
  logger.requestStart(requestId, `${req.method} ${req.path}`, { body: req.body });
  res.on('finish', () => {
    const durationMs = Date.now() - startTime;
    logger.requestComplete(requestId, durationMs, res.statusCode < 400);
  });
  next();
});

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    env: process.env.NODE_ENV || 'development',
  });
});

// API routes
app.use('/api', apiRouter);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist',
  });
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  const requestId = req.headers['x-request-id'] as string;
  logger.error('Request error', { requestId, error: err });
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    requestId,
  });
});

// Start server
server.listen(PORT, () => {
  logger.info('Server started', {
    data: {
      port: PORT,
      url: `http://localhost:${PORT}`,
      wsUrl: `ws://localhost:${PORT}`,
      healthCheck: `http://localhost:${PORT}/api/health`,
      environment: process.env.NODE_ENV || 'development',
    }
  });
});

export default app;
