import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchLeadFormDetail,
  fetchLeadFormDrilldown,
  type DrilldownLevel,
  type LeadFormDrilldownRow,
} from '../lib/api';
import type { DrawerRequest } from './LeadDetailDrawer';
import { endOfDayIST, startOfDayIST, type DateRange } from '../lib/dateRange';
import { formatINR, formatINROrDash, formatMultiplier, formatNumber } from '../lib/format';
import { Term } from './Term';

const LEVELS: { id: DrilldownLevel; label: string }[] = [
  { id: 'campaign', label: 'Campaign' },
  { id: 'adset', label: 'Ad Set' },
  { id: 'ad', label: 'Ad' },
];

type SortKey = keyof Pick<
  LeadFormDrilldownRow,
  | 'totalLeads'
  | 'qualified'
  | 'conversions'
  | 'eventRevenue'
  | 'spend'
  | 'cpql'
  | 'roas'
  | 'cpc'
  | 'metaLeads'
  | 'leadsGap'
>;

interface LeadFormDrilldownProps {
  range: DateRange;
  onOpenDrawer: (request: DrawerRequest) => void;
}

export function LeadFormDrilldown({ range, onOpenDrawer }: LeadFormDrilldownProps) {
  const [level, setLevel] = useState<DrilldownLevel>('campaign');
  const [sortKey, setSortKey] = useState<SortKey>('totalLeads');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['ads', 'lead-form', range.from, range.to, level],
    queryFn: () =>
      fetchLeadFormDrilldown({
        from: startOfDayIST(range.from).toISOString(),
        to: endOfDayIST(range.to).toISOString(),
        level,
      }),
  });

  const sortedRows = useMemo(() => {
    if (!data) return [];
    return [...data.rows].sort((a, b) => {
      const av = a[sortKey] ?? -Infinity;
      const bv = b[sortKey] ?? -Infinity;
      return bv - av;
    });
  }, [data, sortKey]);

  const columns: { key: SortKey; label: string; format: (v: number | null) => string }[] = [
    { key: 'totalLeads', label: 'Total Leads', format: (v) => formatNumber(v ?? 0) },
    { key: 'qualified', label: 'Qualified', format: (v) => formatNumber(v ?? 0) },
    { key: 'conversions', label: 'Conversions', format: (v) => formatNumber(v ?? 0) },
    { key: 'eventRevenue', label: 'Event Revenue', format: (v) => formatINR(v ?? 0) },
    { key: 'spend', label: 'Spend', format: (v) => formatINR(v ?? 0) },
    { key: 'cpql', label: 'CPQL', format: formatINROrDash },
    { key: 'roas', label: 'ROAS', format: formatMultiplier },
    { key: 'cpc', label: 'Cost / Conversion', format: formatINROrDash },
    { key: 'metaLeads', label: 'Leads in Meta', format: (v) => formatNumber(v ?? 0) },
    { key: 'leadsGap', label: 'Leads Gap', format: (v) => formatNumber(v ?? 0) },
  ];

  return (
    <div>
      <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-300">
        Campaign / ad set / ad level tracking for Lead Form leads only, joined to Meta spend and
        results by name.
      </p>

      <div className="mb-3 flex gap-1">
        {LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLevel(l.id)}
            className={
              level === l.id
                ? 'rounded-full bg-neutral-900 px-3 py-1 text-sm font-medium text-white dark:bg-white dark:text-neutral-900'
                : 'rounded-full border border-neutral-300 px-3 py-1 text-sm text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
            }
          >
            {l.label}
          </button>
        ))}
      </div>

      {data?.error && (
        <p className="mb-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          Couldn't load live Meta ad data ({data.error}). This table can't reliably show
          campaign/adset/ad performance until this is resolved — showing fake numbers here would be
          worse than showing none, so nothing is rendered below.
        </p>
      )}

      {data?.isMock && (
        <p className="mb-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Showing mock Meta data — connect <code>META_ACCESS_TOKEN</code> in{' '}
          <code>server/.env</code> for live numbers. Mock campaign names won&rsquo;t match real
          Airtable Campaign Name values, so most rows will show either Airtable leads or Meta spend,
          not both, until live data is wired in.
        </p>
      )}

      {isLoading && <p className="text-sm text-neutral-500">Loading…</p>}
      {isError && (
        <p className="text-sm text-red-600 dark:text-red-400">Couldn't load ad performance data.</p>
      )}

      {data && !data.error && data.rows.length === 0 && (
        <p className="py-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
          No {level} data for this date range.
        </p>
      )}

      {data && !data.error && data.rows.length > 0 && (
        <div className="overflow-x-auto rounded border border-neutral-200 dark:border-neutral-800">
          <table className="w-full min-w-max text-sm">
            <thead className="bg-neutral-50 dark:bg-neutral-900">
              <tr>
                <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-neutral-600 dark:text-neutral-300">
                  {LEVELS.find((l) => l.id === level)!.label}
                </th>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => setSortKey(col.key)}
                    className="cursor-pointer select-none whitespace-nowrap px-3 py-2 text-left font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  >
                    <Term>{col.label}</Term>
                    {sortKey === col.key && ' ▼'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row) => {
                const from = startOfDayIST(range.from).toISOString();
                const to = endOfDayIST(range.to).toISOString();
                const levelLabel = LEVELS.find((l) => l.id === level)!.label;
                return (
                  <tr
                    key={row.name}
                    className="border-t border-neutral-100 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                  >
                    <td className="whitespace-nowrap px-3 py-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDrawer({
                            key: ['lead-form', level, row.name, from, to],
                            title: `${levelLabel}: ${row.name}`,
                            fetchFn: () =>
                              fetchLeadFormDetail({ level, value: row.name, from, to }),
                          })
                        }
                        className="text-left text-blue-700 hover:underline dark:text-blue-400"
                      >
                        {row.name}
                      </button>
                    </td>
                    {columns.map((col) => (
                      <td key={col.key} className="whitespace-nowrap px-3 py-1.5">
                        {col.format(row[col.key])}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
