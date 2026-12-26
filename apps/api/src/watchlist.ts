import { Prisma, type PrismaClient } from './generated/prisma/client';
import { AppError } from './http/errors';

export function listInstruments(prisma: PrismaClient) {
  return prisma.instrument.findMany({ orderBy: { symbol: 'asc' } });
}

export async function listWatchlist(prisma: PrismaClient) {
  const items = await prisma.watchlistItem.findMany({
    include: { instrument: true },
    orderBy: { symbol: 'asc' },
  });
  return items.map((item) => item.instrument);
}

export async function addToWatchlist(prisma: PrismaClient, symbol: string) {
  const instrument = await prisma.instrument.findUnique({ where: { symbol } });
  if (!instrument) throw new AppError(404, 'UNKNOWN_SYMBOL', `Unknown symbol: ${symbol}`);
  try {
    await prisma.watchlistItem.create({ data: { symbol } });
  } catch (error) {
    // The primary key is the duplicate guard, so concurrent requests are safe too.
    if (isPrismaError(error, 'P2002')) {
      throw new AppError(409, 'ALREADY_IN_WATCHLIST', `${symbol} is already in the watchlist`);
    }
    throw error;
  }
  return instrument;
}

export async function removeFromWatchlist(prisma: PrismaClient, symbol: string) {
  const { count } = await prisma.watchlistItem.deleteMany({ where: { symbol } });
  if (count === 0) {
    throw new AppError(404, 'NOT_IN_WATCHLIST', `${symbol} is not in the watchlist`);
  }
}

function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
