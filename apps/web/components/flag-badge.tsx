import { CircleAlert, Info, TriangleAlert } from 'lucide-react';
import type { Flag } from '@/lib/types';

const STYLES = {
  critical: { Icon: CircleAlert, className: 'border-critical/40 bg-critical/10 text-critical' },
  caution: { Icon: TriangleAlert, className: 'border-caution/40 bg-caution/10 text-caution' },
  info: { Icon: Info, className: 'border-info/40 bg-info/10 text-info' },
};

export function FlagBadge({ flag }: { flag: Flag }) {
  const { Icon, className } = STYLES[flag.level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}
    >
      <Icon aria-hidden className="size-3.5" />
      <span className="sr-only">{flag.level}: </span>
      {flag.label}
    </span>
  );
}
