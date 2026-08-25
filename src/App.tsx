import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from './components/DashboardLayout';
import { DateRangeFilter } from './components/DateRangeFilter';
import { KpiRow } from './components/KpiRow';
import { BreakdownChart } from './components/BreakdownChart';
import { BreakdownTable } from './components/BreakdownTable';
import { LeadDetailDrawer, type DrawerRequest } from './components/LeadDetailDrawer';
import { LeadFormDrilldown } from './components/LeadFormDrilldown';
import { RevenueGapsTable } from './components/RevenueGapsTable';
import { NotesTab } from './components/NotesTab';
import { fetchAdSummary, fetchLeadDetail, fetchNormalizedLeads, type Dimension } from './lib/api';
import {
  computeBreakdownTable,
  computeKpis,
  DIMENSION_LABELS,
  filterByRange,
} from './lib/aggregate';
import { endOfDayIST, startOfDayIST, toISTDateStr } from './lib/dateRange';
import { useDateRange } from './hooks/useDateRange';

const DIMENSION_TABS: Dimension[] = ['leadSource', 'adName', 'eventTypeL1', 'month'];
const EXTRA_TABS = ['leadFormAds', 'revenueGaps', 'notes'] as const;
type TabId = Dimension | (typeof EXTRA_TABS)[number];
const TAB_LABELS: Record<TabId, string> = {
  ...DIMENSION_LABELS,
  leadFormAds: 'Lead Form Ads',
  revenueGaps: 'Revenue Gaps',
  notes: 'Notes',
};

function isDimension(tab: TabId): tab is Dimension {
  return (DIMENSION_TABS as string[]).includes(tab);
}

function App() {
  const [range, setRange] = useDateRange();
  const [activeTab, setActiveTab] = useState<TabId>('leadSource');
  const [drawerRequest, setDrawerRequest] = useState<DrawerRequest | null>(null);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['leads', 'normalized'],
    queryFn: fetchNormalizedLeads,
  });

  const minDateStr = useMemo(() => {
    if (!data || data.records.length === 0) return null;
    let min = data.records[0]!.effectiveDate;
    for (const r of data.records) if (r.effectiveDate < min) min = r.effectiveDate;
    return toISTDateStr(min);
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return filterByRange(data.records, range);
  }, [data, range]);

  const kpis = useMemo(() => computeKpis(filtered), [filtered]);
  const statusGroups = data?.statusGroups ?? [];

  const breakdown = useMemo(
    () =>
      computeBreakdownTable(
        filtered,
        isDimension(activeTab) ? activeTab : 'leadSource',
        statusGroups,
      ),
    [filtered, activeTab, statusGroups],
  );

  const adSummaryQuery = useQuery({
    queryKey: ['ads', 'summary', range.from, range.to],
    queryFn: () =>
      fetchAdSummary({
        from: startOfDayIST(range.from).toISOString(),
        to: endOfDayIST(range.to).toISOString(),
      }),
    enabled: !!data,
  });

  const totalSpend = useMemo(() => {
    if (!adSummaryQuery.data || adSummaryQuery.data.error) return null;
    return adSummaryQuery.data.groups.reduce((sum, g) => sum + g.spend, 0);
  }, [adSummaryQuery.data]);

  return (
    <DashboardLayout>
      <DateRangeFilter range={range} onChange={setRange} minDateStr={minDateStr} />

      <div className="p-4">
        {isLoading && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-lg bg-neutral-100 dark:bg-neutral-900"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            Couldn't load lead data.{' '}
            <button type="button" onClick={() => refetch()} className="font-medium underline">
              Retry
            </button>
          </div>
        )}

        {data && (
          <>
            <KpiRow kpis={kpis} totalSpend={totalSpend} spendError={adSummaryQuery.data?.error} />
            {isFetching && (
              <p className="mt-1 text-xs text-neutral-400 dark:text-neutral-500">Refreshing…</p>
            )}

            <div className="mt-6">
              <div className="mb-3 flex gap-1 border-b border-neutral-200 dark:border-neutral-800">
                {[...DIMENSION_TABS, ...EXTRA_TABS].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={
                      activeTab === tab
                        ? 'border-b-2 border-neutral-900 px-3 py-2 text-sm font-medium text-neutral-900 dark:border-white dark:text-white'
                        : 'border-b-2 border-transparent px-3 py-2 text-sm text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
                    }
                  >
                    {TAB_LABELS[tab]}
                  </button>
                ))}
              </div>

              {isDimension(activeTab) ? (
                <>
                  <BreakdownChart dimension={activeTab} data={breakdown} />

                  <BreakdownTable
                    // Forces a full remount on tab change — without this, a sort applied on
                    // one dimension (e.g. Month's monthSortKey) survives into a dimension
                    // whose columns don't include it, which TanStack Table logs as an error.
                    key={activeTab}
                    dimension={activeTab}
                    dimensionLabel={DIMENSION_LABELS[activeTab]}
                    data={breakdown}
                    statusGroupsInOrder={statusGroups}
                    range={range}
                    onRowClick={(value) => {
                      const from = startOfDayIST(range.from).toISOString();
                      const to = endOfDayIST(range.to).toISOString();
                      setDrawerRequest({
                        key: ['dimension', activeTab, value, from, to],
                        title: `${DIMENSION_LABELS[activeTab]}: ${value}`,
                        fetchFn: () => fetchLeadDetail({ dimension: activeTab, value, from, to }),
                      });
                    }}
                    adSummary={adSummaryQuery.data?.groups}
                    adSummaryIsMock={adSummaryQuery.data?.isMock}
                    adSummaryError={adSummaryQuery.data?.error}
                  />
                </>
              ) : activeTab === 'leadFormAds' ? (
                <LeadFormDrilldown range={range} onOpenDrawer={setDrawerRequest} />
              ) : activeTab === 'revenueGaps' ? (
                <RevenueGapsTable />
              ) : (
                <NotesTab />
              )}
            </div>
          </>
        )}
      </div>

      <LeadDetailDrawer request={drawerRequest} onClose={() => setDrawerRequest(null)} />
    </DashboardLayout>
  );
}

export default App;
