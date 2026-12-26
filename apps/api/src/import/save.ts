import { toIsoDate, fromIsoDate } from '../dates';
import type { PrismaClient } from '../generated/prisma/client';
import { toPaise } from '../money';
import { fingerprint, rowKey, type SkippedRow, type ValidRow } from './parse';

export type SaveResult = { inserted: number; unchanged: number; conflicts: SkippedRow[] };

/** Stored rows are never overwritten; a changed row is reported instead. */
export async function saveRows(prisma: PrismaClient, rows: ValidRow[]): Promise<SaveResult> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.dailyPrice.findMany({ include: { instrument: true } });
    const stored = new Map(
      existing.map((price) => {
        const date = toIsoDate(price.date);
        const row = {
          date,
          symbol: price.symbol,
          name: price.instrument.name,
          sector: price.instrument.sector,
          open: price.open.toFixed(2),
          high: price.high.toFixed(2),
          low: price.low.toFixed(2),
          close: price.close.toFixed(2),
          volume: price.volume,
        };
        return [rowKey(row), fingerprint(row)];
      }),
    );

    const instruments = await tx.instrument.findMany();
    const companies = new Map(instruments.map((i) => [i.symbol, `${i.name}|${i.sector}`]));

    const fresh: ValidRow[] = [];
    const conflicts: SkippedRow[] = [];
    let unchanged = 0;
    for (const row of rows) {
      const current = stored.get(rowKey(row));
      const known = companies.get(row.symbol);
      if (current === undefined && known && known !== `${row.name}|${row.sector}`) {
        conflicts.push({ line: row.line, reason: 'name or sector differs from the stored stock' });
      } else if (current === undefined) fresh.push(row);
      else if (current === fingerprint(row)) unchanged += 1;
      else conflicts.push({ line: row.line, reason: 'differs from the row already stored' });
    }

    await tx.instrument.createMany({
      data: fresh.map(({ symbol, name, sector }) => ({ symbol, name, sector })),
      skipDuplicates: true,
    });
    const { count } = await tx.dailyPrice.createMany({
      data: fresh.map((row) => ({
        symbol: row.symbol,
        date: fromIsoDate(row.date),
        open: rupees(row.open),
        high: rupees(row.high),
        low: rupees(row.low),
        close: rupees(row.close),
        volume: row.volume,
      })),
      skipDuplicates: true,
    });
    return { inserted: count, unchanged, conflicts };
  }, { timeout: 30_000 }); // hosted databases can be slow to wake
}

function rupees(price: string): string {
  return (toPaise(price) / 100).toFixed(2);
}
