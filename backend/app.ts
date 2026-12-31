import express from 'express';
import { analyticsRouter } from './routes/analytics.ts';
import { chatRouter } from './routes/chat.ts';
import { initializeDatabase } from './services/store.ts';

export function createApiApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, _res, next) => {
    initializeDatabase().then(() => next()).catch(next);
  });
  app.use(express.json({ limit: '2mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'alumnx-ai-labs-assistant' });
  });

  app.use('/api', chatRouter);
  app.use('/api/analytics', analyticsRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(
    (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('[api] Request failed:', err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'An internal server error occurred.' });
      }
    }
  );

  return app;
}
