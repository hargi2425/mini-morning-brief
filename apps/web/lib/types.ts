export type Instrument = { symbol: string; name: string; sector: string };
export type FlagLevel = 'critical' | 'caution' | 'info';
export type Flag = { code: string; level: FlagLevel; label: string };

export type StockBrief = Instrument & {
  status: 'ok' | 'insufficient_history' | 'no_data';
  close: number | null;
  dayChangePercent: number | null;
  volumeRatio: number | null;
  previousHigh: number | null;
  previousLow: number | null;
  flags: Flag[];
  summary: string;
};

export type DateRange = { earliestDate: string; latestDate: string };

export type Brief = DateRange & {
  date: string;
  watchlistCount: number;
  flagCounts: Record<FlagLevel, number>;
  stocks: StockBrief[];
};
