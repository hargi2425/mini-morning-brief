import '@fontsource-variable/inter';
import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { Header } from '@/components/header';

export const metadata: Metadata = {
  title: 'Mini Morning Brief',
  description: 'A factual daily brief for the stocks you follow.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
          {children}
        </main>
        <footer className="border-t border-line px-4 py-5 text-center text-xs text-muted">
          Facts from historical sample data. Not investment advice.
        </footer>
        <Toaster theme="dark" position="bottom-center" richColors />
      </body>
    </html>
  );
}
