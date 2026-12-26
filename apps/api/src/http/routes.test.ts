import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PrismaClient } from '../generated/prisma/client';
import { errorHandler, notFound } from './errors';
import { createRoutes } from './routes';

// Every request here is refused before the database is touched.
const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(createRoutes({} as PrismaClient), notFound, errorHandler);
const server = app.listen(0);
let base = '';

beforeAll(() => {
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.close();
});

const post = (body: string) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body,
});

describe('request errors', () => {
  it.each([
    ['invalid date', '/brief?date=2026-02-30', undefined, 400],
    ['repeated date', '/brief?date=2026-01-01&date=2026-01-02', undefined, 400],
    ['missing symbol', '/watchlist', post('{}'), 400],
    ['broken JSON', '/watchlist', post('{bad'), 400],
    ['oversized body', '/watchlist', post(JSON.stringify({ symbol: 'A'.repeat(20_000) })), 413],
    ['bad URL encoding', '/watchlist/%E0%A4', { method: 'DELETE' }, 400],
    ['unknown route', '/nope', undefined, 404],
  ])('%s gives %s', async (_name, path, init, status) => {
    const response = await fetch(base + path, init);
    expect(response.status).toBe(status);
    expect(await response.json()).toHaveProperty('error.code');
  });
});
