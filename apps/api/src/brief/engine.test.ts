import { describe, expect, it } from 'vitest';
import {
  calculateFacts,
  compareBriefs,
  dayChangePercent,
  isVolumeSpike,
  moveFlag,
  volumeRatio,
  type Flag,
  type PriceBar,
} from './engine';
import { buildSentence } from './sentence';

const day = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString().slice(0, 10);

/** `count - 1` flat days at ₹100 with volume 1000, then the day under test. */
function series(count: number, last: Partial<PriceBar> = {}): PriceBar[] {
  const bars = Array.from({ length: count }, (_, i) => ({
    date: day(i + 1),
    closePaise: 10_000,
    volume: 1000,
  }));
  Object.assign(bars[count - 1]!, last);
  return bars;
}

const codes = (flags: Flag[]) => flags.map((flag) => flag.code);
const factsFor = (bars: PriceBar[]) => calculateFacts(bars, bars.at(-1)!.date);

describe('calculations', () => {
  it('computes day change percent', () => {
    expect(dayChangePercent(10_320, 10_000)).toBeCloseTo(3.2);
    expect(dayChangePercent(9_000, 10_000)).toBeCloseTo(-10);
  });

  it('computes volume against the 20-day average', () => {
    const previous = Array.from({ length: 20 }, (_, i) => (i % 2 ? 1500 : 500));
    expect(volumeRatio(2600, previous)).toBe(2.6);
  });

  it('takes high and low from the 20 days before, excluding the brief date', () => {
    const bars = series(23, { closePaise: 20_000 });
    bars[0]!.closePaise = 99_999; // outside the window
    bars[1]!.closePaise = 1; // outside the window
    bars[2]!.closePaise = 10_500;
    bars[3]!.closePaise = 9_500;
    expect(factsFor(bars)).toMatchObject({ highPaise: 10_500, lowPaise: 9_500 });
  });

  it('returns null instead of dividing by zero', () => {
    expect(dayChangePercent(100, 0)).toBeNull();
    expect(volumeRatio(100, [0, 0])).toBeNull();
    expect(moveFlag(100, 0)).toBeNull();
    expect(isVolumeSpike(100, [0, 0])).toBe(false);
  });
});

describe('move flags', () => {
  it.each([
    [10_500, 'LARGE_MOVE'],
    [9_500, 'LARGE_MOVE'],
    [10_499, 'NOTABLE_MOVE'],
    [10_200, 'NOTABLE_MOVE'],
    [9_800, 'NOTABLE_MOVE'],
    [10_199, undefined],
    [9_801, undefined],
  ])('close %i from 10000 gives %s', (close, expected) => {
    expect(moveFlag(close, 10_000)?.code).toBe(expected);
  });

  it('is exact where floating-point percentages are not', () => {
    // 2% of ₹1,000.50 is exactly ₹20.01
    expect(moveFlag(102_051, 100_050)?.code).toBe('NOTABLE_MOVE');
  });
});

describe('volume and 20-day flags', () => {
  it('flags a spike at exactly 2.0 and not below', () => {
    expect(codes(factsFor(series(21, { volume: 2000 })).flags)).toEqual(['VOLUME_SPIKE']);
    expect(factsFor(series(21, { volume: 1999 })).flags).toEqual([]);
  });

  it('flags new highs and lows only when strictly beyond', () => {
    expect(codes(factsFor(series(21, { closePaise: 10_001 })).flags)).toEqual(['NEW_HIGH']);
    expect(codes(factsFor(series(21, { closePaise: 9_999 })).flags)).toEqual(['NEW_LOW']);
    expect(factsFor(series(21)).flags).toEqual([]);
  });

  it('returns every flag that applies', () => {
    const facts = factsFor(series(21, { closePaise: 11_000, volume: 5000 }));
    expect(codes(facts.flags)).toEqual(['LARGE_MOVE', 'VOLUME_SPIKE', 'NEW_HIGH']);
  });
});

describe('history', () => {
  it('needs 21 trading days', () => {
    const short = factsFor(series(20, { closePaise: 20_000, volume: 9000 }));
    expect(short).toMatchObject({ status: 'insufficient_history', flags: [], volumeRatio: null });
    expect(factsFor(series(21)).status).toBe('ok');
  });

  it('gives the same result for unsorted data and ignores later dates', () => {
    const bars = series(21, { closePaise: 11_000 });
    const later = { date: day(40), closePaise: 1, volume: 1 };
    expect(calculateFacts([later, ...bars].reverse(), day(21))).toEqual(factsFor(bars));
  });

  it('counts trading days, not calendar days', () => {
    const bars = series(21).map((bar, i) => ({ ...bar, date: day(1 + i * 3) }));
    bars.at(-2)!.closePaise = 8_000;
    expect(factsFor(bars)).toMatchObject({ status: 'ok', dayChangePercent: 25 });
  });

  it('does not substitute an earlier day when the date is missing', () => {
    expect(calculateFacts(series(21), day(25))).toMatchObject({
      status: 'no_data',
      closePaise: null,
    });
  });
});

describe('ordering', () => {
  const stock = (symbol: string, change: number, closePaise: number, status = 'ok' as const) => ({
    symbol,
    status,
    dayChangePercent: change,
    flags: [moveFlag(closePaise, 10_000)].filter((flag) => flag !== null),
  });

  it('sorts by level, then absolute change, then symbol', () => {
    const sorted = [
      stock('NONE', 1, 10_100),
      stock('CAUTION_B', 3, 10_300),
      stock('CRITICAL', -6, 9_400),
      stock('CAUTION_DOWN', -4, 9_600),
      stock('CAUTION_A', 3, 10_300),
    ].sort(compareBriefs);
    expect(sorted.map((s) => s.symbol)).toEqual([
      'CRITICAL',
      'CAUTION_DOWN',
      'CAUTION_A',
      'CAUTION_B',
      'NONE',
    ]);
  });

  it('puts stocks without data last', () => {
    const missing = { ...stock('A', 0, 10_000), status: 'no_data' as const };
    expect([missing, stock('B', 0, 10_000)].sort(compareBriefs)[0]!.symbol).toBe('B');
  });
});

describe('sentence', () => {
  const sentence = (bars: PriceBar[]) => buildSentence('ABC', bars.at(-1)!.date, factsFor(bars));

  it('describes rises, falls and no change', () => {
    expect(sentence(series(21, { closePaise: 10_320, volume: 2600 }))).toBe(
      'ABC closed at ₹103.20, up 3.20%, on 2.6 times its 20-day average volume.',
    );
    expect(sentence(series(21, { closePaise: 9_000 }))).toContain('down 10.00%');
    expect(sentence(series(21))).toContain(', unchanged,');
  });

  it('never shows a real move as 0.00%', () => {
    const bars = series(21, { closePaise: 100_001 });
    bars.at(-2)!.closePaise = 100_000;
    expect(sentence(bars)).toContain('up less than 0.01%');
  });

  it('handles short history and missing data', () => {
    expect(sentence(series(5))).toBe(
      'ABC closed at ₹100.00, unchanged. Not enough history for 20-day comparisons.',
    );
    expect(buildSentence('ABC', '2026-12-17', calculateFacts([], '2026-12-17'))).toBe(
      'No trading data for ABC on 17 Dec 2026.',
    );
  });
});
