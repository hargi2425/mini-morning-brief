import { Router } from 'express';
import { getBrief } from '../brief/service';
import type { PrismaClient } from '../generated/prisma/client';
import { addToWatchlist, listInstruments, listWatchlist, removeFromWatchlist } from '../watchlist';
import { briefQuerySchema, symbolSchema } from './schemas';

export function createRoutes(prisma: PrismaClient): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/instruments', async (_req, res) => {
    res.json({ instruments: await listInstruments(prisma) });
  });

  router.get('/watchlist', async (_req, res) => {
    res.json({ instruments: await listWatchlist(prisma) });
  });

  router.post('/watchlist', async (req, res) => {
    const { symbol } = symbolSchema.parse(req.body);
    res.status(201).json({ instrument: await addToWatchlist(prisma, symbol) });
  });

  router.delete('/watchlist/:symbol', async (req, res) => {
    const { symbol } = symbolSchema.parse(req.params);
    await removeFromWatchlist(prisma, symbol);
    res.status(204).end();
  });

  router.get('/brief', async (req, res) => {
    const { date } = briefQuerySchema.parse(req.query);
    res.json(await getBrief(prisma, date));
  });

  return router;
}
