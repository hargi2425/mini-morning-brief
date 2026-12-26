export const HISTORY_DAYS = 20;

export type PriceBar = { date: string; closePaise: number; volume: number };
export type FlagCode = 'LARGE_MOVE' | 'NOTABLE_MOVE' | 'VOLUME_SPIKE' | 'NEW_HIGH' | 'NEW_LOW';
export type FlagLevel = 'critical' | 'caution' | 'info';
export type Flag = { code: FlagCode; level: FlagLevel; label: string };
export type Status = 'ok' | 'insufficient_history' | 'no_data';

export type Facts = {
  status: Status;
  closePaise: number | null;
  dayChangePercent: number | null;
  volumeRatio: number | null;
  highPaise: number | null;
  lowPaise: number | null;
  flags: Flag[];
};

const FLAGS: Record<FlagCode, Flag> = {
  LARGE_MOVE: { code: 'LARGE_MOVE', level: 'critical', label: 'Large move' },
  NOTABLE_MOVE: { code: 'NOTABLE_MOVE', level: 'caution', label: 'Notable move' },
  VOLUME_SPIKE: { code: 'VOLUME_SPIKE', level: 'caution', label: 'Volume spike' },
  NEW_HIGH: { code: 'NEW_HIGH', level: 'info', label: 'New 20-day high' },
  NEW_LOW: { code: 'NEW_LOW', level: 'info', label: 'New 20-day low' },
};

const LEVEL_RANK: Record<FlagLevel, number> = { critical: 3, caution: 2, info: 1 };

const NO_FACTS: Facts = {
  status: 'no_data',
  closePaise: null,
  dayChangePercent: null,
  volumeRatio: null,
  highPaise: null,
  lowPaise: null,
  flags: [],
};

export function dayChangePercent(current: number, previous: number): number | null {
  return previous === 0 ? null : ((current - previous) / previous) * 100;
}

export function volumeRatio(volume: number, previousVolumes: number[]): number | null {
  const total = sum(previousVolumes);
  return total === 0 ? null : (volume * previousVolumes.length) / total;
}

/**
 * Comparisons use whole numbers only (cross-multiplied), so a value exactly on a
 * threshold is never lost to floating-point rounding.
 */
export function moveFlag(current: number, previous: number): Flag | null {
  if (previous === 0) return null;
  const move = Math.abs(current - previous) * 100;
  if (move >= 5 * previous) return FLAGS.LARGE_MOVE;
  if (move >= 2 * previous) return FLAGS.NOTABLE_MOVE;
  return null;
}

export function isVolumeSpike(volume: number, previousVolumes: number[]): boolean {
  const total = sum(previousVolumes);
  return total > 0 && volume * previousVolumes.length >= 2 * total;
}

/** `bars` belong to one stock and may be in any order. */
export function calculateFacts(bars: PriceBar[], date: string): Facts {
  const history = bars
    .filter((bar) => bar.date <= date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const current = history.at(-1);
  if (current?.date !== date) return NO_FACTS;

  const previous = history.at(-2);
  const change = previous ? dayChangePercent(current.closePaise, previous.closePaise) : null;
  const facts = { ...NO_FACTS, closePaise: current.closePaise, dayChangePercent: change };
  if (history.length <= HISTORY_DAYS) return { ...facts, status: 'insufficient_history' };

  const window = history.slice(-HISTORY_DAYS - 1, -1);
  const volumes = window.map((bar) => bar.volume);
  const closes = window.map((bar) => bar.closePaise);
  const highPaise = Math.max(...closes);
  const lowPaise = Math.min(...closes);
  const flags = [
    moveFlag(current.closePaise, previous!.closePaise),
    isVolumeSpike(current.volume, volumes) ? FLAGS.VOLUME_SPIKE : null,
    current.closePaise > highPaise ? FLAGS.NEW_HIGH : null,
    current.closePaise < lowPaise ? FLAGS.NEW_LOW : null,
  ].filter((flag) => flag !== null);

  return {
    ...facts,
    status: 'ok',
    volumeRatio: volumeRatio(current.volume, volumes),
    highPaise,
    lowPaise,
    flags,
  };
}

function highestRank(flags: Flag[]): number {
  return Math.max(0, ...flags.map((flag) => LEVEL_RANK[flag.level]));
}

type Sortable = { symbol: string; status: Status; flags: Flag[]; dayChangePercent: number | null };

/** Level, then size of the day change, then symbol. Stocks without data go last. */
export function compareBriefs(a: Sortable, b: Sortable): number {
  return (
    Number(a.status === 'no_data') - Number(b.status === 'no_data') ||
    highestRank(b.flags) - highestRank(a.flags) ||
    Math.abs(b.dayChangePercent ?? 0) - Math.abs(a.dayChangePercent ?? 0) ||
    a.symbol.localeCompare(b.symbol)
  );
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
