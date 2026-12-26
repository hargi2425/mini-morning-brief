import cors from 'cors';
import express from 'express';
import { loadEnv } from './config/env';
import { createPrisma } from './db';
import { errorHandler, notFound } from './http/errors';
import { createRoutes } from './http/routes';

export const env = loadEnv();
const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.CORS_ORIGINS }));
app.use(express.json({ limit: '10kb' }));
app.use(createRoutes(createPrisma(env.DATABASE_URL)));
app.use(notFound);
app.use(errorHandler);

// Vercel detects this default export; local and Docker runs use local.ts.
export default app;
