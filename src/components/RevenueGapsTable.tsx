import { useQuery } from '@tanstack/react-query';
import { fetchRevenueGaps } from '../lib/api';

const IST_DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
});

function formatDate(iso: string | null): string {
  return iso ? IST_DATE_FORMATTER.format(new Date(iso)) : '—';
}

/**
 * Ops exception report — converted / advance-taken leads with no revenue
 * logged at all. Deliberately not scoped to the global date filter (PRD
 * decision: this is a "what needs fixing right now" list, not a trend view).
 */
export function RevenueGapsTable() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['leads', 'revenue-gaps'],
    queryFn: fetchRevenueGaps,
  });

  return (
    <div>
      <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-300">
        Converted or advance-taken leads with neither Event Revenue nor Event Advance logged in
        Airtable — these deals closed but the money was never recorded. Shows every matching lead
        regardless of the date filter above.
      </p>

      {isLoading && <p className="text-sm text-neutral-500">Loading…</p>}
      {isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          Couldn't load this list.{' '}
          <button type="button" onClick={() => refetch()} className="underline">
            Retry
          </button>
        </p>
      )}

      {data && data.leads.length === 0 && (
        <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200">
          No gaps — every converted or advance-taken lead has revenue logged.
        </p>
      )}

      {data && data.leads.length > 0 && (
        <div className="overflow-x-auto rounded border border-amber-300 dark:border-amber-800">
          <table className="w-full min-w-max text-sm">
            <thead className="bg-amber-50 dark:bg-amber-950">
              <tr>
                <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-amber-900 dark:text-amber-100">
                  Contact Number
                </th>
                <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-amber-900 dark:text-amber-100">
                  Customer
                </th>
                <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-amber-900 dark:text-amber-100">
                  Event Name
                </th>
                <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-amber-900 dark:text-amber-100">
                  Lead Source
                </th>
                <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-amber-900 dark:text-amber-100">
                  Lead Status
                </th>
                <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-amber-900 dark:text-amber-100">
                  Event Date
                </th>
              </tr>
            </thead>
            <tbody>
              {data.leads.map((lead) => (
                <tr key={lead.leadId} className="border-t border-amber-100 dark:border-amber-900">
                  <td className="whitespace-nowrap px-3 py-1.5">
                    {lead.customerPhone || '(no phone)'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5">
                    {lead.customerName || '(no name)'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5">{lead.eventTypeL1}</td>
                  <td className="whitespace-nowrap px-3 py-1.5">{lead.leadSource}</td>
                  <td className="whitespace-nowrap px-3 py-1.5">{lead.leadStatus}</td>
                  <td className="whitespace-nowrap px-3 py-1.5">{formatDate(lead.eventDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
