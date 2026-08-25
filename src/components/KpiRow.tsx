import type { Kpis } from '../lib/aggregate';
import { formatINR, formatINROrDash, formatNumber, formatPercent } from '../lib/format';
import { Term } from './Term';

interface KpiTileProps {
  label: string;
  value: string;
  warn?: boolean;
  title?: string;
}

function KpiTile({ label, value, warn, title }: KpiTileProps) {
  return (
    <div
      className={
        warn
          ? 'rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950'
          : 'rounded-lg border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900'
      }
    >
      <div
        className={
          warn
            ? 'text-xs font-medium text-amber-700 dark:text-amber-300'
            : 'text-xs font-medium text-neutral-500 dark:text-neutral-400'
        }
      >
        <Term>{label}</Term>
      </div>
      <div
        title={title}
        className={
          warn
            ? 'mt-1 text-xl font-semibold text-amber-900 dark:text-amber-100'
            : 'mt-1 text-xl font-semibold text-neutral-900 dark:text-neutral-100'
        }
      >
        {value}
      </div>
    </div>
  );
}

interface KpiRowProps {
  kpis: Kpis;
  /** Sum of Meta ad spend across groups for the selected range. Null while loading or before the ad summary has resolved. */
  totalSpend?: number | null;
  /** Set when the live Meta fetch failed — Total Spent renders as — instead of a stale/misleading number. */
  spendError?: string;
}

export function KpiRow({ kpis, totalSpend, spendError }: KpiRowProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <KpiTile label="Total Leads" value={formatNumber(kpis.totalLeads)} />
      <KpiTile label="Unique Leads" value={formatNumber(kpis.uniqueLeads)} />
      <KpiTile label="Qualified" value={formatNumber(kpis.qualified)} />
      <KpiTile label="Disqualified" value={formatNumber(kpis.disqualified)} />
      <KpiTile label="Untouched" value={formatNumber(kpis.untouched)} />
      <KpiTile label="Qualification Rate" value={formatPercent(kpis.qualificationRate)} />
      <KpiTile label="Leads Converted" value={formatNumber(kpis.convertedCount)} />
      <KpiTile label="Conversion Rate" value={formatPercent(kpis.conversionRate)} />
      <KpiTile label="Event Revenue" value={formatINR(kpis.eventRevenue)} />
      <KpiTile
        label="Total Spent"
        value={spendError ? '—' : formatINROrDash(totalSpend ?? null)}
        warn={!!spendError}
        title={spendError ? `Couldn't load live Meta ad data (${spendError})` : undefined}
      />
      <KpiTile label="Total Attempt Leads" value={formatNumber(kpis.totalAttemptLeads)} />
      <KpiTile label="Conversions" value={formatNumber(kpis.conversions)} />
      <KpiTile label="Sales Conversion Rate" value={formatPercent(kpis.salesConversionRate)} />
      <KpiTile
        label="Unmapped Statuses"
        value={formatNumber(kpis.unmapped)}
        warn={kpis.unmapped > 0}
      />
    </div>
  );
}
