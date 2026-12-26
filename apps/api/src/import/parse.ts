import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { isIsoDate } from '../dates';
import { toPaise } from '../money';

const COLUMNS = ['date', 'symbol', 'name', 'sector', 'open', 'high', 'low', 'close', 'volume'];
const MAX_VOLUME = 2_147_483_647;

const text = z.string().min(1, 'is required');
const price = z
  .string()
  .regex(/^\d{1,9}(\.\d{1,2})?$/, 'must be a positive number with at most 2 decimals')
  .refine((value) => toPaise(value) > 0, 'must be greater than zero');

const rowSchema = z
  .object({
    date: z.string().refine(isIsoDate, 'must be a real date in YYYY-MM-DD format'),
    symbol: z.string().regex(/^[A-Z0-9]{1,20}$/, 'must be 1-20 capital letters or digits'),
    name: text,
    sector: text,
    open: price,
    high: price,
    low: price,
    close: price,
    volume: z
      .string()
      .regex(/^\d+$/, 'must be a whole number')
      .transform(Number)
      .refine((value) => value <= MAX_VOLUME, 'is too large'),
  })
  .superRefine((row, context) => {
    const [open, high, low, close] = [row.open, row.high, row.low, row.close].map(toPaise);
    if (high! < Math.max(open!, close!, low!)) {
      context.addIssue({ code: 'custom', path: ['high'], message: 'is below open, low or close' });
    }
    if (low! > Math.min(open!, close!, high!)) {
      context.addIssue({ code: 'custom', path: ['low'], message: 'is above open, high or close' });
    }
  });

export type PriceRow = z.infer<typeof rowSchema>;
export type ValidRow = PriceRow & { line: number };
export type SkippedRow = { line: number; reason: string };

export type ParsedCsv = {
  totalRows: number;
  rows: ValidRow[];
  duplicates: SkippedRow[];
  rejected: SkippedRow[];
};

export function rowKey(row: { symbol: string; date: string }): string {
  return `${row.symbol}|${row.date}`;
}

/** Two rows are the same data even if written differently, e.g. 1937 and 1937.00. */
export function fingerprint(row: PriceRow): string {
  const prices = [row.open, row.high, row.low, row.close].map(toPaise);
  return [row.name, row.sector, ...prices, row.volume].join('|');
}

/** Lines are read one at a time, so broken quoting only loses its own line. */
function splitLine(line: string): string[] | null {
  try {
    const [record] = parse(line, { trim: true, relax_column_count: true }) as string[][];
    return record ?? null;
  } catch {
    return null;
  }
}

function validateRows(content: string): Omit<ParsedCsv, 'duplicates'> {
  const [header = '', ...lines] = content.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (splitLine(header)?.join(',').toLowerCase() !== COLUMNS.join(',')) {
    throw new Error(`CSV header must be: ${COLUMNS.join(',')}`);
  }
  const dataLines = lines
    .map((text, index) => ({ text, line: index + 2 }))
    .filter(({ text }) => text.trim() !== '');

  const rows: ValidRow[] = [];
  const rejected: SkippedRow[] = [];
  for (const { text: raw, line } of dataLines) {
    const record = splitLine(raw);
    if (!record) {
      rejected.push({ line, reason: 'malformed quoting' });
      continue;
    }
    if (record.length !== COLUMNS.length) {
      rejected.push({ line, reason: `expected ${COLUMNS.length} columns, got ${record.length}` });
      continue;
    }
    const result = rowSchema.safeParse(Object.fromEntries(COLUMNS.map((c, i) => [c, record[i]])));
    if (result.success) {
      rows.push({ ...result.data, line });
    } else {
      const reason = result.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ');
      rejected.push({ line, reason });
    }
  }
  return { totalRows: dataLines.length, rows, rejected };
}

/**
 * Validates first, then de-duplicates, so a broken row never blocks a good row for the same day.
 * Identical repeats keep the first copy. Valid rows that disagree are all rejected, because
 * there is no way to tell which one is right.
 */
export function parseCsv(content: string): ParsedCsv {
  const { totalRows, rows: valid, rejected } = validateRows(content);
  const groups = new Map<string, ValidRow[]>();
  for (const row of valid) {
    const key = rowKey(row);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  const rows: ValidRow[] = [];
  const duplicates: SkippedRow[] = [];
  const identity = new Map<string, string>();
  for (const group of groups.values()) {
    const first = group[0]!;
    if (group.some((row) => fingerprint(row) !== fingerprint(first))) {
      const lines = group.map((row) => row.line).join(', ');
      for (const row of group) {
        rejected.push({ line: row.line, reason: `conflicting rows on lines ${lines}` });
      }
      continue;
    }
    const expected = identity.get(first.symbol) ?? `${first.name}|${first.sector}`;
    identity.set(first.symbol, expected);
    if (expected !== `${first.name}|${first.sector}`) {
      for (const row of group) {
        rejected.push({ line: row.line, reason: 'name or sector differs from earlier rows' });
      }
      continue;
    }
    rows.push(first);
    for (const row of group.slice(1)) {
      duplicates.push({ line: row.line, reason: `identical to line ${first.line}` });
    }
  }

  rejected.sort((a, b) => a.line - b.line);
  return { totalRows, rows, duplicates, rejected };
}
