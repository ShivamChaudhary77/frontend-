import { QueryClient } from '@tanstack/react-query';

// Business owner's decision: no automatic/periodic refresh of Airtable or
// Meta data — everything only refreshes when the user clicks Refresh
// (which invalidates every query below). staleTime is effectively infinite
// so nothing silently refetches in the background; refetchOnWindowFocus and
// refetchOnReconnect are both off for the same reason.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: 1,
    },
  },
});
