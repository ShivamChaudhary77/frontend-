import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { LeadDetailResponse } from '../lib/api';
import { formatINR } from '../lib/format';

export interface DrawerRequest {
  /** Used as the React Query cache key and must be unique per distinct request. */
  key: (string | number)[];
  title: string;
  fetchFn: () => Promise<LeadDetailResponse>;
}

interface LeadDetailDrawerProps {
  request: DrawerRequest | null;
  onClose: () => void;
}

const IST_DATETIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
  timeStyle: 'short',
});

/**
 * Generic PII drill-through panel — reused by the standard breakdown tables
 * (Lead Source/Ad Name/Event Name/Month) and the Lead Form Ads
 * campaign/adset/ad drilldown, each supplying their own fetch function and
 * title. Keeps the PII display, focus handling, and Escape-to-close logic
 * in exactly one place.
 */
export function LeadDetailDrawer({ request, onClose }: LeadDetailDrawerProps) {
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (request) {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
    } else {
      lastFocusedRef.current?.focus?.();
    }
  }, [request]);

  useEffect(() => {
    if (!request) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [request, onClose]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['leadDetail', ...(request?.key ?? [])],
    queryFn: () => request!.fetchFn(),
    enabled: request !== null,
  });

  const isOpen = request !== null;

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={
          isOpen
            ? 'fixed inset-0 z-40 bg-black/30 transition-opacity'
            : 'pointer-events-none fixed inset-0 z-40 bg-black/30 opacity-0 transition-opacity'
        }
      />
      <aside
        role="dialog"
        aria-label="Lead details"
        className={
          isOpen
            ? 'fixed inset-y-0 right-0 z-50 flex w-full max-w-md translate-x-0 flex-col bg-white shadow-xl transition-transform dark:bg-neutral-950'
            : 'fixed inset-y-0 right-0 z-50 flex w-full max-w-md translate-x-full flex-col bg-white shadow-xl transition-transform dark:bg-neutral-950'
        }
      >
        <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
          <h2 className="font-semibold text-neutral-900 dark:text-neutral-100">{request?.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          {isLoading && <p className="text-sm text-neutral-500">Loading leads…</p>}
          {isError && (
            <p className="text-sm text-red-600 dark:text-red-400">
              Couldn't load leads for this selection.{' '}
              <button type="button" className="underline" onClick={onClose}>
                Close
              </button>
            </p>
          )}
          {data && data.leads.length === 0 && (
            <p className="text-sm text-neutral-500">
              No individual leads found for this selection.
            </p>
          )}
          {data && data.leads.length > 0 && (
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {data.leads.map((lead) => (
                <li key={lead.leadId} className="py-3 text-sm">
                  <div className="font-medium text-neutral-900 dark:text-neutral-100">
                    {lead.customerName || '(no name)'}
                  </div>
                  <div className="text-neutral-500 dark:text-neutral-400">
                    {lead.customerPhone || '(no phone)'}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-neutral-600 dark:text-neutral-300">
                    <span>{lead.leadStatus}</span>
                    <span>{lead.eventTypeL1}</span>
                    <span>{IST_DATETIME_FORMATTER.format(new Date(lead.effectiveDate))}</span>
                    <span>{formatINR(lead.eventRevenue)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
