import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../backend/app.ts';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const requestUrl = req.url || '/';
  if (requestUrl !== '/api' && !requestUrl.startsWith('/api/')) {
    req.url = requestUrl.startsWith('/') ? `/api${requestUrl}` : `/api/${requestUrl}`;
  }
  app(req, res);
}
