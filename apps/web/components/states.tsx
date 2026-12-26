import type { ReactNode } from 'react';

export function StateMessage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mx-auto mt-2 flex max-w-md flex-col items-center gap-4 text-sm text-muted">
        {children}
      </div>
    </div>
  );
}

export const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-md bg-text px-4 py-2 text-sm font-medium text-ink transition-opacity hover:opacity-85 disabled:opacity-50';

export function Skeletons({ count, className }: { count: number; className: string }) {
  return (
    <div role="status" aria-label="Loading" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`animate-pulse rounded-xl bg-surface ${className}`} />
      ))}
    </div>
  );
}
