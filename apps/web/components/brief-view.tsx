'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { getBrief } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Brief, DateRange } from '@/lib/types';
import { useResource } from '@/lib/use-resource';
import { DateField } from './date-field';
import { buttonClass, Skeletons, StateMessage } from './states';
import { StockCard } from './stock-card';

export function BriefView() {
  const router = useRouter();
  const date = useSearchParams().get('date');
  const { data, error, loading, reload } = useResource(date ?? 'latest', () => getBrief(date));
  const selectDate = (value: string) => router.push(value ? `/?date=${value}` : '/', { scroll: false });
  // Remember the range so the date field stays on screen while the next date loads.
  const [range, setRange] = useState<DateRange>();
  const latestRange: DateRange | undefined = data ?? error?.details;
  if (latestRange && latestRange.latestDate !== range?.latestDate) setRange(latestRange);

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">Morning brief</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {data ? `Data as of ${formatDate(data.date)}` : 'Your watchlist'}
          </h1>
        </div>
        {range && (
          <DateField value={date ?? range.latestDate} range={range} onSelect={selectDate} />
        )}
      </div>

      <p role="status" className="sr-only">
        {data ? `Showing ${data.watchlistCount} stocks for ${formatDate(data.date)}` : ''}
      </p>
      <div className="mt-6">
        {loading && <Skeletons count={6} className="h-72" />}
        {error && (
          <StateMessage
            title={error.code === 'NO_DATA_FOR_DATE' ? 'No market data for this date' : 'Could not load the brief'}
          >
            <p>{error.message}</p>
            {error.code === 'NO_DATA_FOR_DATE' || error.code === 'VALIDATION_ERROR' ? (
              <button className={buttonClass} onClick={() => selectDate('')}>
                Show latest date
              </button>
            ) : (
              <button className={buttonClass} onClick={reload}>
                Try again
              </button>
            )}
          </StateMessage>
        )}
        {data && <BriefContent brief={data} />}
      </div>
    </>
  );
}

function BriefContent({ brief }: { brief: Brief }) {
  if (brief.watchlistCount === 0) {
    return (
      <StateMessage title="Your watchlist is empty">
        <p>Add the stocks you follow to see their brief.</p>
        <Link href="/watchlist" className={buttonClass}>
          Add stocks
        </Link>
      </StateMessage>
    );
  }
  const counts = [
    { label: 'Stocks', value: brief.watchlistCount, className: 'text-text' },
    { label: 'Critical', value: brief.flagCounts.critical, className: 'text-critical' },
    { label: 'Caution', value: brief.flagCounts.caution, className: 'text-caution' },
    { label: 'Info', value: brief.flagCounts.info, className: 'text-info' },
  ];
  return (
    <>
      <dl className="grid grid-cols-4 divide-x divide-line rounded-xl border border-line bg-surface">
        {counts.map(({ label, value, className }) => (
          <div key={label} className="flex flex-col px-3 py-3 sm:px-5">
            <dt className="text-xs text-muted">{label === 'Stocks' ? label : `${label} flags`}</dt>
            <dd className={`mt-auto pt-1 text-2xl font-semibold tabular-nums ${className}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <details className="mt-3 text-sm text-muted">
        <summary className="cursor-pointer py-1 hover:text-text">How flags work</summary>
        <ul className="mt-2 space-y-1">
          <li>Critical: day change of 5% or more, up or down.</li>
          <li>Caution: day change from 2% to below 5%, or volume at least 2× the 20-day average.</li>
          <li>Info: close above the previous 20-day high or below the previous 20-day low.</li>
        </ul>
      </details>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {brief.stocks.map((stock) => (
          <StockCard key={stock.symbol} stock={stock} />
        ))}
      </div>
    </>
  );
}
