'use client';

import { Check, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { addToWatchlist, ApiError, getWatchlistData, removeFromWatchlist } from '@/lib/api';
import type { Instrument } from '@/lib/types';
import { useResource } from '@/lib/use-resource';
import { buttonClass, Skeletons, StateMessage } from './states';

export function WatchlistView() {
  const { data, error, loading, reload } = useResource('watchlist', getWatchlistData);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Watchlist</h1>
      <p className="mt-1 text-sm text-muted">Choose the stocks that appear in your brief.</p>
      <div className="mt-6">
        {loading && <Skeletons count={6} className="h-20" />}
        {error && (
          <StateMessage title="Could not load stocks">
            <p>{error.message}</p>
            <button className={buttonClass} onClick={reload}>
              Try again
            </button>
          </StateMessage>
        )}
        {data && <InstrumentList
            instruments={data.instruments}
            initialWatched={data.watched}
            onOutOfDate={reload}
          />}
      </div>
    </>
  );
}

type ListProps = {
  instruments: Instrument[];
  initialWatched: string[];
  onOutOfDate: () => void;
};

function InstrumentList(props: ListProps) {
  const [watched, setWatched] = useState(() => new Set(props.initialWatched));
  const [pending, setPending] = useState(() => new Set<string>());
  const [query, setQuery] = useState('');

  const term = query.trim().toLowerCase();
  const matches = props.instruments.filter((item) =>
    `${item.symbol} ${item.name}`.toLowerCase().includes(term),
  );

  async function toggle(symbol: string) {
    const removing = watched.has(symbol);
    setPending((current) => new Set(current).add(symbol));
    try {
      await (removing ? removeFromWatchlist(symbol) : addToWatchlist(symbol));
      setWatched((current) => {
        const next = new Set(current);
        if (removing) next.delete(symbol);
        else next.add(symbol);
        return next;
      });
      toast.success(`${symbol} ${removing ? 'removed from' : 'added to'} your watchlist`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
      const code = error instanceof ApiError ? error.code : undefined;
      if (code === 'ALREADY_IN_WATCHLIST' || code === 'NOT_IN_WATCHLIST') props.onOutOfDate();
    } finally {
      setPending((current) => {
        const next = new Set(current);
        next.delete(symbol);
        return next;
      });
    }
  }

  if (props.instruments.length === 0) {
    return (
      <StateMessage title="No stocks available">
        <p>Import the market data, then reload this page.</p>
      </StateMessage>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search by symbol or company name</span>
          <Search aria-hidden className="absolute top-3 left-3 size-4 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search symbol or company"
            className="w-full rounded-md border border-line bg-surface py-2 pr-3 pl-9 text-base sm:text-sm"
          />
        </label>
        <p aria-live="polite" className="text-sm text-muted">
          {watched.size === 0
            ? 'Nothing watched yet. Add a stock to start your brief.'
            : `${watched.size} of ${props.instruments.length} in your watchlist`}
        </p>
      </div>

      {matches.length === 0 ? (
        <div className="mt-4">
          <StateMessage title="No matching stocks">
            <p>Try another symbol or company name.</p>
            <button className={buttonClass} onClick={() => setQuery('')}>
              Clear search
            </button>
          </StateMessage>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
          {matches.map((item) => {
            const isWatched = watched.has(item.symbol);
            return (
              <li key={item.symbol} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-semibold break-all sm:text-base">
                    {item.symbol}
                    {isWatched && <Check aria-label="In watchlist" className="size-4 text-up" />}
                  </p>
                  <p className="text-sm text-muted">
                    {item.name} · {item.sector}
                  </p>
                </div>
                <button
                  onClick={() => toggle(item.symbol)}
                  disabled={pending.has(item.symbol)}
                  aria-label={`${isWatched ? 'Remove' : 'Add'} ${item.symbol}`}
                  className={`inline-flex w-24 shrink-0 sm:w-28 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                    isWatched
                      ? 'border-line text-muted hover:border-critical hover:text-critical'
                      : 'border-text bg-text text-ink hover:opacity-85'
                  }`}
                >
                  {isWatched ? <X aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
                  {isWatched ? 'Remove' : 'Add'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
