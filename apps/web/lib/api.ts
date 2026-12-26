import type { Brief, DateRange, Instrument } from './types';

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly details?: DateRange,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
      ...init,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 'NETWORK');
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body?.error;
    throw new ApiError(error?.message ?? 'Request failed', error?.code ?? 'UNKNOWN', error?.details);
  }
  return body as T;
}

export const getBrief = (date: string | null) =>
  request<Brief>(date ? `/brief?date=${encodeURIComponent(date)}` : '/brief');

export async function getWatchlistData() {
  const [all, watched] = await Promise.all([
    request<{ instruments: Instrument[] }>('/instruments'),
    request<{ instruments: Instrument[] }>('/watchlist'),
  ]);
  return { instruments: all.instruments, watched: watched.instruments.map((item) => item.symbol) };
}

export const addToWatchlist = (symbol: string) =>
  request('/watchlist', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ symbol }),
  });

export const removeFromWatchlist = (symbol: string) =>
  request<void>(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' });
