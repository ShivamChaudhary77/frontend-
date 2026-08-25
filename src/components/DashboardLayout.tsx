import type { ReactNode } from 'react';
import { DataHealthStrip } from './DataHealthStrip';

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <DataHealthStrip />
      <header className="border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <h1 className="text-lg font-semibold">WTC Lead Analytics</h1>
      </header>
      <main className="p-4">{children}</main>
    </div>
  );
}
