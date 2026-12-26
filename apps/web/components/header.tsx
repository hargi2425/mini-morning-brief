'use client';

import { ListPlus, Newspaper, Sunrise } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Brief', Icon: Newspaper },
  { href: '/watchlist', label: 'Watchlist', Icon: ListPlus },
];

export function Header() {
  const pathname = usePathname();
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Sunrise aria-hidden className="size-5 text-caution" />
          <span>
            <span className="hidden sm:inline">Mini </span>Morning Brief
          </span>
        </Link>
        <nav className="flex gap-1">
          {LINKS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted transition-colors hover:text-text aria-[current=page]:bg-raised aria-[current=page]:text-text"
            >
              <Icon aria-hidden className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
