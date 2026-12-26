import { formatPrice, formatRatio } from '@/lib/format';
import type { StockBrief } from '@/lib/types';
import { DayChange } from './day-change';
import { FlagBadge } from './flag-badge';

const ACCENTS = { critical: 'border-t-critical', caution: 'border-t-caution', info: 'border-t-info' };

export function StockCard({ stock }: { stock: StockBrief }) {
  // The API returns flags from most to least severe.
  const level = stock.flags[0]?.level;
  return (
    <article
      className={`flex flex-col rounded-xl border border-t-2 border-line bg-surface p-5 transition-colors hover:bg-raised ${level ? ACCENTS[level] : ''}`}
    >
      <header>
        <h2 className="font-semibold tracking-wide">{stock.symbol}</h2>
        <p className="truncate text-sm text-muted">
          {stock.name} · {stock.sector}
        </p>
      </header>

      {stock.status !== 'no_data' && (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-3">
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            <span className="sr-only">Close </span>
            {formatPrice(stock.close)}
          </p>
          <DayChange percent={stock.dayChangePercent} />
        </div>
      )}

      {stock.status === 'ok' && (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-2 border-y border-line py-3">
            <Fact label="Vol. ratio" value={formatRatio(stock.volumeRatio)} />
            <Fact label="20-day high" value={formatPrice(stock.previousHigh)} />
            <Fact label="20-day low" value={formatPrice(stock.previousLow)} />
          </dl>
          <ul aria-label="Flags" className="mt-3 flex min-h-7 flex-wrap items-center gap-2">
            {stock.flags.length === 0 && <li className="text-xs text-muted">No flags</li>}
            {stock.flags.map((flag) => (
              <li key={flag.code}>
                <FlagBadge flag={flag} />
              </li>
            ))}
          </ul>
        </>
      )}

      {stock.status !== 'ok' && (
        <p className="mt-4 rounded-md bg-ink px-3 py-2 text-sm font-medium text-muted">
          {stock.status === 'no_data' ? 'Data unavailable for this date' : 'Not enough history'}
        </p>
      )}

      <p className="mt-4 text-sm leading-relaxed text-muted">{stock.summary}</p>
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}
