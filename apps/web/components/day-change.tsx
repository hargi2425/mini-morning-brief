import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

function formatChange(percent: number): string {
  if (percent !== 0 && Math.abs(percent) < 0.005) return `${percent > 0 ? '+' : '-'}<0.01%`;
  return `${percent > 0 ? '+' : ''}${percent.toFixed(2)}%`;
}

export function DayChange({ percent }: { percent: number | null }) {
  if (percent === null) return null;
  const direction = percent > 0 ? 'up' : percent < 0 ? 'down' : 'flat';
  const { Icon, className } = {
    up: { Icon: ArrowUpRight, className: 'text-up' },
    down: { Icon: ArrowDownRight, className: 'text-down' },
    flat: { Icon: Minus, className: 'text-muted' },
  }[direction];
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold ${className}`}>
      <Icon aria-hidden className="size-4" />
      {formatChange(percent)}
    </span>
  );
}
