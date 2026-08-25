import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import type { AdGroupSummaryRow, Dimension } from '../lib/api';
import type { BreakdownRow, BreakdownTable as BreakdownTableData } from '../lib/aggregate';
import {
  formatINR,
  formatINROrDash,
  formatMultiplier,
  formatNumber,
  formatPercent,
} from '../lib/format';
import { breakdownToCsv, downloadCsv } from '../lib/csv';
import type { DateRange } from '../lib/dateRange';
import { findAdGroup } from '../lib/adSummary';
import { Term } from './Term';

const columnHelper = createColumnHelper<BreakdownRow>();

interface BreakdownTableProps {
  dimension: Dimension;
  dimensionLabel: string;
  data: BreakdownTableData;
  statusGroupsInOrder: string[];
  range: DateRange;
  onRowClick: (key: string) => void;
  /** Only used for the Lead Source table — ad-spend metrics per Meta group, joined onto matching rows. */
  adSummary?: AdGroupSummaryRow[];
  adSummaryIsMock?: boolean;
  /** Set when a configured live Meta token's request failed — never render ad columns in this case, they'd be misleading zeros. */
  adSummaryError?: string;
}

export function BreakdownTable({
  dimension,
  dimensionLabel,
  data,
  statusGroupsInOrder,
  range,
  onRowClick,
  adSummary,
  adSummaryIsMock,
  adSummaryError,
}: BreakdownTableProps) {
  const showUnmapped = data.totals.unmapped > 0;
  const showAdColumns =
    dimension === 'leadSource' && !adSummaryError && !!adSummary && adSummary.length > 0;

  const [sorting, setSorting] = useState<SortingState>(
    // PRD §5.3 AC4/AC8: default Total Leads desc, except Month which defaults newest-first.
    dimension === 'month'
      ? [{ id: 'monthSortKey', desc: true }]
      : [{ id: 'totalLeads', desc: true }],
  );

  const columns = useMemo(() => {
    // Columns mix string/number/null value types (dimension key, counts,
    // nullable rates) — ColumnDef<BreakdownRow, any> is TanStack's own
    // documented pattern for a heterogeneous column set like this.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cols: ColumnDef<BreakdownRow, any>[] = [
      columnHelper.accessor('key', {
        id: 'key',
        header: dimensionLabel,
        sortingFn: 'alphanumeric',
        cell: (info) => (
          <button
            type="button"
            onClick={() => onRowClick(info.getValue())}
            className="text-left text-blue-700 hover:underline dark:text-blue-400"
          >
            {info.getValue()}
          </button>
        ),
      }),
    ];

    if (dimension === 'month') {
      cols.push(
        columnHelper.accessor((row) => row.monthSortKey ?? '', {
          id: 'monthSortKey',
          header: 'Sort key',
          cell: () => null,
        }),
      );
    }

    cols.push(
      columnHelper.accessor('totalLeads', {
        id: 'totalLeads',
        header: 'Total Leads',
        cell: (info) => formatNumber(info.getValue()),
      }),
      columnHelper.accessor('uniqueLeads', {
        id: 'uniqueLeads',
        header: 'Unique Leads',
        cell: (info) => formatNumber(info.getValue()),
      }),
    );

    for (const group of statusGroupsInOrder) {
      cols.push(
        columnHelper.accessor((row) => row.statusGroupCounts[group] ?? 0, {
          id: `sg:${group}`,
          header: group,
          cell: (info) => formatNumber(info.getValue()),
        }),
      );
    }

    if (showUnmapped) {
      cols.push(
        columnHelper.accessor('unmapped', {
          id: 'unmapped',
          header: 'Unmapped',
          cell: (info) => formatNumber(info.getValue()),
        }),
      );
    }

    cols.push(
      columnHelper.accessor('qualified', {
        id: 'qualified',
        header: 'Qualified',
        cell: (info) => formatNumber(info.getValue()),
      }),
      columnHelper.accessor('disqualified', {
        id: 'disqualified',
        header: 'Disqualified',
        cell: (info) => formatNumber(info.getValue()),
      }),
      columnHelper.accessor('untouched', {
        id: 'untouched',
        header: 'Untouched',
        cell: (info) => formatNumber(info.getValue()),
      }),
      columnHelper.accessor('qualificationRate', {
        id: 'qualificationRate',
        header: 'Qualification Rate',
        cell: (info) => formatPercent(info.getValue()),
      }),
      columnHelper.accessor('conversionRate', {
        id: 'conversionRate',
        header: 'Conversion Rate',
        cell: (info) => formatPercent(info.getValue()),
      }),
      columnHelper.accessor('conversions', {
        id: 'conversions',
        header: 'Conversions',
        cell: (info) => formatNumber(info.getValue()),
      }),
      columnHelper.accessor('salesConversionRate', {
        id: 'salesConversionRate',
        header: 'Sales Conversion Rate',
        cell: (info) => formatPercent(info.getValue()),
      }),
      columnHelper.accessor('eventRevenue', {
        id: 'eventRevenue',
        header: 'Event Revenue',
        cell: (info) => formatINR(info.getValue()),
      }),
    );

    if (showAdColumns && adSummary) {
      cols.push(
        columnHelper.accessor((row) => findAdGroup(row.key, adSummary)?.spend ?? null, {
          id: 'adSpend',
          header: 'Spend',
          cell: (info) => (info.getValue() === null ? '—' : formatINR(info.getValue())),
        }),
        columnHelper.accessor((row) => findAdGroup(row.key, adSummary)?.cpql ?? null, {
          id: 'cpql',
          header: 'CPQL',
          cell: (info) => formatINROrDash(info.getValue()),
        }),
        columnHelper.accessor((row) => findAdGroup(row.key, adSummary)?.roas ?? null, {
          id: 'roas',
          header: 'ROAS',
          cell: (info) => formatMultiplier(info.getValue()),
        }),
        columnHelper.accessor((row) => findAdGroup(row.key, adSummary)?.cpc ?? null, {
          id: 'cpc',
          header: 'Cost / Conversion',
          cell: (info) => formatINROrDash(info.getValue()),
        }),
        columnHelper.accessor((row) => findAdGroup(row.key, adSummary)?.metaLeads ?? null, {
          id: 'metaLeads',
          header: 'Leads in Meta',
          cell: (info) => (info.getValue() === null ? '—' : formatNumber(info.getValue())),
        }),
        columnHelper.accessor((row) => findAdGroup(row.key, adSummary)?.leadsGap ?? null, {
          id: 'leadsGap',
          header: 'Leads Gap',
          cell: (info) => (info.getValue() === null ? '—' : formatNumber(info.getValue())),
        }),
      );
    }

    return cols;
  }, [
    dimension,
    dimensionLabel,
    statusGroupsInOrder,
    showUnmapped,
    onRowClick,
    showAdColumns,
    adSummary,
  ]);

  const table = useReactTable({
    data: data.rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    // The month-sort-key column exists purely to drive sorting; never shown.
    initialState: { columnVisibility: { monthSortKey: false } },
  });

  const handleExport = () => {
    const sortedRows = table.getSortedRowModel().rows.map((r) => r.original);
    const csv = breakdownToCsv(
      dimensionLabel,
      statusGroupsInOrder,
      showUnmapped,
      sortedRows,
      data.totals,
      showAdColumns ? adSummary : undefined,
    );
    downloadCsv(`wtc-leads-${dimension}-${range.from}-to-${range.to}.csv`, csv);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          {data.rows.length} {data.rows.length === 1 ? 'row' : 'rows'}
        </span>
        <button
          type="button"
          onClick={handleExport}
          className="rounded border border-neutral-300 px-3 py-1 text-sm text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          Export CSV
        </button>
      </div>

      {dimension === 'leadSource' && adSummaryError && (
        <p className="mb-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          Couldn't load live Meta ad data ({adSummaryError}). Spend / CPQL / ROAS / Cost per
          Conversion / Leads in Meta / Leads Gap are not shown until this is resolved — showing fake
          numbers here would be worse than showing none.
        </p>
      )}

      {showAdColumns && (
        <p className="mb-2 text-xs text-neutral-500 dark:text-neutral-400">
          Spend / CPQL / ROAS / Cost per Conversion / Leads in Meta / Leads Gap apply only to Lead
          Form, Whatsapp, Instagram, and Incoming — other sources have no ad spend to report.
          Whatsapp and Instagram share the same figures; Meta doesn&rsquo;t report
          messaging-conversation results split by destination platform.
          {adSummaryIsMock && (
            <span className="ml-1 font-medium text-amber-600 dark:text-amber-400">
              Showing mock data — connect META_ACCESS_TOKEN in server/.env for live numbers.
            </span>
          )}
        </p>
      )}

      {data.rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
          No leads in this date range.
        </p>
      ) : (
        <div className="overflow-x-auto rounded border border-neutral-200 dark:border-neutral-800">
          <table className="w-full min-w-max text-sm">
            <thead className="bg-neutral-50 dark:bg-neutral-900">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    if (header.column.id === 'monthSortKey') return null;
                    const sortDir = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        onClick={header.column.getToggleSortingHandler()}
                        className="cursor-pointer select-none whitespace-nowrap px-3 py-2 text-left font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        {typeof header.column.columnDef.header === 'string' ? (
                          <Term>{header.column.columnDef.header}</Term>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                        {sortDir === 'asc' && ' ▲'}
                        {sortDir === 'desc' && ' ▼'}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-neutral-100 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-3 py-1.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-neutral-300 bg-neutral-50 font-semibold dark:border-neutral-700 dark:bg-neutral-900">
                <td className="whitespace-nowrap px-3 py-1.5">Total</td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatNumber(data.totals.totalLeads)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatNumber(data.totals.uniqueLeads)}
                </td>
                {statusGroupsInOrder.map((group) => (
                  <td key={group} className="whitespace-nowrap px-3 py-1.5">
                    {formatNumber(data.totals.statusGroupCounts[group] ?? 0)}
                  </td>
                ))}
                {showUnmapped && (
                  <td className="whitespace-nowrap px-3 py-1.5">
                    {formatNumber(data.totals.unmapped)}
                  </td>
                )}
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatNumber(data.totals.qualified)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatNumber(data.totals.disqualified)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatNumber(data.totals.untouched)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatPercent(data.totals.qualificationRate)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatPercent(data.totals.conversionRate)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatNumber(data.totals.conversions)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatPercent(data.totals.salesConversionRate)}
                </td>
                <td className="whitespace-nowrap px-3 py-1.5">
                  {formatINR(data.totals.eventRevenue)}
                </td>
                {showAdColumns && (
                  <>
                    {/* A true additive total across ad-spend columns is ill-defined here —
                        Whatsapp and Instagram rows share one number, so summing would double-count. */}
                    <td className="whitespace-nowrap px-3 py-1.5">—</td>
                    <td className="whitespace-nowrap px-3 py-1.5">—</td>
                    <td className="whitespace-nowrap px-3 py-1.5">—</td>
                    <td className="whitespace-nowrap px-3 py-1.5">—</td>
                    <td className="whitespace-nowrap px-3 py-1.5">—</td>
                    <td className="whitespace-nowrap px-3 py-1.5">—</td>
                  </>
                )}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
