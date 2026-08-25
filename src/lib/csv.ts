import type { BreakdownRow } from './aggregate';
import type { AdGroupSummaryRow } from './api';
import { findAdGroup } from './adSummary';

function csvEscape(value: unknown): string {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * PRD §5.3 AC5: exports exactly the currently-sorted rows visible in the
 * table (caller passes them pre-sorted), plus the totals row appended last
 * regardless of sort direction. `adSummary` mirrors the Lead Source table's
 * optional ad-spend columns — omitted entirely for other dimensions.
 */
export function breakdownToCsv(
  dimensionLabel: string,
  statusGroupsInOrder: string[],
  showUnmappedColumn: boolean,
  sortedRows: BreakdownRow[],
  totals: BreakdownRow,
  adSummary?: AdGroupSummaryRow[],
): string {
  const headers = [
    dimensionLabel,
    'Total Leads',
    'Unique Leads',
    ...statusGroupsInOrder,
    ...(showUnmappedColumn ? ['Unmapped'] : []),
    'Qualified',
    'Disqualified',
    'Untouched',
    'Qualification Rate',
    'Conversion Rate',
    'Conversions',
    'Sales Conversion Rate',
    'Event Revenue',
    ...(adSummary
      ? ['Spend', 'CPQL', 'ROAS', 'Cost / Conversion', 'Leads in Meta', 'Leads Gap']
      : []),
  ];

  const rowToLine = (label: string, row: BreakdownRow): string => {
    const adGroup = adSummary ? findAdGroup(row.key, adSummary) : null;
    return [
      label,
      row.totalLeads,
      row.uniqueLeads,
      ...statusGroupsInOrder.map((group) => row.statusGroupCounts[group] ?? 0),
      ...(showUnmappedColumn ? [row.unmapped] : []),
      row.qualified,
      row.disqualified,
      row.untouched,
      row.qualificationRate === null ? '' : `${(row.qualificationRate * 100).toFixed(1)}%`,
      row.conversionRate === null ? '' : `${(row.conversionRate * 100).toFixed(1)}%`,
      row.conversions,
      row.salesConversionRate === null ? '' : `${(row.salesConversionRate * 100).toFixed(1)}%`,
      row.eventRevenue,
      ...(adSummary
        ? [
            adGroup?.spend ?? '',
            adGroup?.cpql ?? '',
            adGroup?.roas ?? '',
            adGroup?.cpc ?? '',
            adGroup?.metaLeads ?? '',
            adGroup?.leadsGap ?? '',
          ]
        : []),
    ]
      .map(csvEscape)
      .join(',');
  };

  const lines = [headers.map(csvEscape).join(',')];
  for (const row of sortedRows) lines.push(rowToLine(row.key, row));
  // Totals row: ad-spend columns come out blank automatically since 'Total' never
  // matches a real Lead Source value in findAdGroup — see BreakdownTable.tsx for why
  // a true additive total across those columns is ill-defined in the first place
  // (Whatsapp and Instagram rows share one number; summing would double-count it).
  lines.push(rowToLine('Total', totals));

  return lines.join('\r\n');
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
