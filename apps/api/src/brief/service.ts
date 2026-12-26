import { fromIsoDate, formatDisplayDate, toIsoDate } from '../dates';
import type { PrismaClient } from '../generated/prisma/client';
import { AppError } from '../http/errors';
import { toPaise } from '../money';
import { calculateFacts, compareBriefs, HISTORY_DAYS, type FlagLevel, type PriceBar } from './engine';
import { buildSentence } from './sentence';

export async function getBrief(prisma: PrismaClient, requestedDate?: string) {
  const range = await prisma.dailyPrice.aggregate({ _min: { date: true }, _max: { date: true } });
  if (!range._min.date || !range._max.date) {
    throw new AppError(404, 'NO_DATA', 'No market data has been imported yet');
  }
  const available = {
    earliestDate: toIsoDate(range._min.date),
    latestDate: toIsoDate(range._max.date),
  };
  const date = requestedDate ?? available.latestDate;

  const tradingDay = await prisma.dailyPrice.findFirst({ where: { date: fromIsoDate(date) } });
  if (!tradingDay) {
    const message = `No market data for ${formatDisplayDate(date)}`;
    throw new AppError(404, 'NO_DATA_FOR_DATE', message, available);
  }

  // One query for the whole watchlist, so the number of queries does not grow with it.
  const watchlist = await prisma.watchlistItem.findMany({
    include: {
      instrument: {
        include: {
          prices: {
            where: { date: { lte: fromIsoDate(date) } },
            orderBy: { date: 'desc' },
            take: HISTORY_DAYS + 1,
          },
        },
      },
    },
  });

  const stocks = watchlist
    .map(({ instrument }) => {
      const bars: PriceBar[] = instrument.prices.map((price) => ({
        date: toIsoDate(price.date),
        closePaise: toPaise(price.close.toFixed(2)),
        volume: price.volume,
      }));
      const facts = calculateFacts(bars, date);
      return { symbol: instrument.symbol, name: instrument.name, sector: instrument.sector, facts };
    })
    .map(({ facts, ...stock }) => ({ ...stock, ...facts, summary: buildSentence(stock.symbol, date, facts) }))
    .sort(compareBriefs);

  const count = (level: FlagLevel) =>
    stocks.flatMap((stock) => stock.flags).filter((flag) => flag.level === level).length;

  return {
    date,
    ...available,
    watchlistCount: stocks.length,
    flagCounts: { critical: count('critical'), caution: count('caution'), info: count('info') },
    stocks: stocks.map(({ closePaise, highPaise, lowPaise, ...stock }) => ({
      ...stock,
      close: toRupees(closePaise),
      previousHigh: toRupees(highPaise),
      previousLow: toRupees(lowPaise),
    })),
  };
}

function toRupees(paise: number | null): number | null {
  return paise === null ? null : paise / 100;
}
