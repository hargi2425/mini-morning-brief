import type { Metadata } from 'next';
import { WatchlistView } from '@/components/watchlist-view';

export const metadata: Metadata = { title: 'Watchlist · Mini Morning Brief' };

export default function WatchlistPage() {
  return <WatchlistView />;
}
