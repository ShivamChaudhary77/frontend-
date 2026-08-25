import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchHealth, triggerSync } from '../lib/api';
import { Term } from './Term';
import { Toast, type ToastMessage } from './Toast';

function formatTimestamp(iso: string | null): string {
  if (!iso) return 'never';
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

export function DataHealthStrip() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // No refetchInterval — health only updates on load and right after a
  // manual refresh (via invalidateQueries below). No automatic polling.
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });

  const refreshMutation = useMutation({
    mutationFn: triggerSync,
    onSuccess: (result) => {
      // Refetches every query on the page — normalized leads, health, ad
      // summary, drilldowns, revenue gaps — with the just-synced data.
      void queryClient.invalidateQueries();
      const unmappedNote =
        result.unmappedStatusCount > 0 ? `, ${result.unmappedStatusCount} unmapped statuses` : '';
      setToast({
        kind: 'success',
        text: `Data refreshed successfully — ${result.totalRecords.toLocaleString('en-IN')} records synced${unmappedNote}.`,
      });
    },
    onError: (error) => {
      setToast({
        kind: 'error',
        text: error instanceof Error ? `Refresh failed: ${error.message}` : 'Refresh failed.',
      });
    },
  });

  const isRefreshing = refreshMutation.isPending || data?.isSyncing === true;

  const refreshButton = (
    <button
      type="button"
      onClick={() => refreshMutation.mutate()}
      disabled={isRefreshing}
      className="ml-auto rounded border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
    >
      {isRefreshing ? 'Refreshing…' : 'Refresh'}
    </button>
  );

  const toastElement = <Toast toast={toast} onDismiss={() => setToast(null)} />;

  if (isLoading) {
    return (
      <div className="flex items-center gap-4 border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900">
        Checking data health…
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex items-center gap-4 border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
        Couldn't reach the data API. Is the server running on the configured port?
      </div>
    );
  }

  const syncFailed = data.lastSyncStatus === 'failed';
  const hasUnmapped = data.unmappedStatusCount > 0;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
        <span>
          <Term>Last synced</Term>:{' '}
          <strong className="font-medium text-neutral-900 dark:text-neutral-100">
            {formatTimestamp(data.lastSyncedAt)}
          </strong>
        </span>
        <span>
          <Term>Records</Term>:{' '}
          <strong className="font-medium text-neutral-900 dark:text-neutral-100">
            {data.totalRecords.toLocaleString('en-IN')}
          </strong>
        </span>
        <span>
          <Term>Future-dated</Term>:{' '}
          <strong className="font-medium text-neutral-900 dark:text-neutral-100">
            {data.futureDatedRecordCount.toLocaleString('en-IN')}
          </strong>
        </span>
        <span
          className={
            hasUnmapped
              ? 'rounded bg-amber-200 px-2 py-0.5 font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100'
              : ''
          }
        >
          <Term>Unmapped statuses</Term>:{' '}
          <strong
            className={hasUnmapped ? '' : 'font-medium text-neutral-900 dark:text-neutral-100'}
          >
            {data.unmappedStatusCount.toLocaleString('en-IN')}
          </strong>
        </span>
        {syncFailed && (
          <span className="rounded bg-red-100 px-2 py-0.5 font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
            Sync failed — showing data as of last successful sync
          </span>
        )}
        {refreshButton}
      </div>
      {toastElement}
    </>
  );
}
