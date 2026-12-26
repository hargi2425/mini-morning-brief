'use client';

import { useState } from 'react';
import type { DateRange } from '@/lib/types';

type Props = { value: string; range: DateRange; onSelect: (date: string) => void };

export function DateField({ value, range, onSelect }: Props) {
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  // Follow navigation (Back button, "Show latest date") without remounting the input.
  if (shown !== value) {
    setShown(value);
    setDraft(value);
  }

  function change(next: string) {
    setDraft(next);
    // Ignores half-typed years and cleared fields.
    if (next >= range.earliestDate && next <= range.latestDate) onSelect(next);
  }

  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      Data date
      <input
        type="date"
        value={draft}
        min={range.earliestDate}
        max={range.latestDate}
        onChange={(event) => change(event.target.value)}
        onBlur={() => setDraft(value)}
        className="rounded-md border border-line bg-surface px-3 py-2 text-base text-text sm:text-sm"
      />
    </label>
  );
}
