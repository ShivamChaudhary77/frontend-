import type { Dimension, PublicLead } from './api';
import { endOfDayIST, startOfDayIST, type DateRange } from './dateRange';
import { monthLabel, monthSortKey } from './month';

/** PRD §5.1: every KPI and table filters on the lead's effective date, IST calendar days, inclusive. */
export function filterByRange(records: PublicLead[], range: DateRange): PublicLead[] {
  const start = startOfDayIST(range.from).getTime();
  const end = endOfDayIST(range.to).getTime();
  return records.filter((r) => {
    const t = new Date(r.effectiveDate).getTime();
    return t >= start && t <= end;
  });
}

function dimensionValue(lead: PublicLead, dimension: Dimension): string {
  switch (dimension) {
    case 'leadSource':
      return lead.leadSource;
    case 'adName':
      return lead.adName;
    case 'eventTypeL1':
      return lead.eventTypeL1;
    case 'month':
      return monthLabel(lead.effectiveDate);
  }
}

/**
 * PRD §4.2 Unique Leads: each normalized phone counted once, on its earliest
 * lead; a blank/invalid (null) phone always counts as its own unique lead.
 */
export function countUniqueLeads(leads: PublicLead[]): number {
  const seenPhones = new Set<string>();
  let count = 0;
  for (const lead of leads) {
    if (lead.phoneNormalized === null) {
      count++;
      continue;
    }
    if (!seenPhones.has(lead.phoneNormalized)) {
      seenPhones.add(lead.phoneNormalized);
      count++;
    }
  }
  return count;
}

function ratio(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

/** "Sales Status" = the existing Lead Status field, per business owner's own words. */
function isBlankSalesStatus(lead: PublicLead): boolean {
  return lead.leadStatusRaw === '';
}

/**
 * "Conversions" per business decision: an "Incomplete Details - Pre
 * Confirmed" lead has taken an advance payment and is treated as converted,
 * even though the full amount isn't in yet — same set as the Revenue Not
 * Updated exception report checks against.
 */
function isConversion(lead: PublicLead): boolean {
  return (
    lead.statusGroup === 'Lead Converted' ||
    lead.statusGroup === 'Incomplete Details - Pre Confirmed'
  );
}

export interface Kpis {
  totalLeads: number;
  uniqueLeads: number;
  qualified: number;
  disqualified: number;
  untouched: number;
  unmapped: number;
  qualificationRate: number | null;
  convertedCount: number;
  conversionRate: number | null;
  eventRevenue: number;
  /** Total Leads minus leads with a blank Lead Status. */
  totalAttemptLeads: number;
  /** Lead Converted + Incomplete Details - Pre Confirmed (advance taken, not yet fully closed). */
  conversions: number;
  /** Conversions / Total Attempt Leads — distinct from the standard Conversion Rate above. */
  salesConversionRate: number | null;
}

export function computeKpis(leads: PublicLead[]): Kpis {
  let qualified = 0;
  let disqualified = 0;
  let untouched = 0;
  let unmapped = 0;
  let convertedCount = 0;
  let eventRevenue = 0;
  let blankStatusCount = 0;
  let conversions = 0;

  for (const lead of leads) {
    switch (lead.bucket) {
      case 'Qualified':
        qualified++;
        break;
      case 'Disqualified':
        disqualified++;
        break;
      case 'Untouched':
        untouched++;
        break;
      case 'Unmapped':
        unmapped++;
        break;
    }
    if (lead.statusGroup === 'Lead Converted') convertedCount++;
    if (isConversion(lead)) conversions++;
    if (isBlankSalesStatus(lead)) blankStatusCount++;
    eventRevenue += lead.eventRevenue;
  }

  const totalLeads = leads.length;
  const totalAttemptLeads = totalLeads - blankStatusCount;

  return {
    totalLeads,
    uniqueLeads: countUniqueLeads(leads),
    qualified,
    disqualified,
    untouched,
    unmapped,
    qualificationRate: ratio(qualified, qualified + disqualified),
    convertedCount,
    conversionRate: ratio(convertedCount, totalLeads),
    eventRevenue,
    totalAttemptLeads,
    conversions,
    salesConversionRate: ratio(conversions, totalAttemptLeads),
  };
}

function computeStatusGroupCounts(
  leads: PublicLead[],
  statusGroupsInOrder: string[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const group of statusGroupsInOrder) counts[group] = 0;
  for (const lead of leads) {
    if (lead.bucket === 'Unmapped') continue;
    counts[lead.statusGroup] = (counts[lead.statusGroup] ?? 0) + 1;
  }
  return counts;
}

export interface BreakdownRow {
  key: string;
  totalLeads: number;
  uniqueLeads: number;
  statusGroupCounts: Record<string, number>;
  qualified: number;
  disqualified: number;
  untouched: number;
  unmapped: number;
  qualificationRate: number | null;
  conversionRate: number | null;
  eventRevenue: number;
  totalAttemptLeads: number;
  conversions: number;
  salesConversionRate: number | null;
  /** Only set for the month dimension — chronological sort key, e.g. "2026-08". */
  monthSortKey?: string;
}

function toBreakdownRow(
  key: string,
  leads: PublicLead[],
  statusGroupsInOrder: string[],
  monthKey?: string,
): BreakdownRow {
  const kpis = computeKpis(leads);
  return {
    key,
    totalLeads: kpis.totalLeads,
    uniqueLeads: kpis.uniqueLeads,
    statusGroupCounts: computeStatusGroupCounts(leads, statusGroupsInOrder),
    qualified: kpis.qualified,
    disqualified: kpis.disqualified,
    untouched: kpis.untouched,
    unmapped: kpis.unmapped,
    qualificationRate: kpis.qualificationRate,
    conversionRate: kpis.conversionRate,
    eventRevenue: kpis.eventRevenue,
    totalAttemptLeads: kpis.totalAttemptLeads,
    conversions: kpis.conversions,
    salesConversionRate: kpis.salesConversionRate,
    monthSortKey: monthKey,
  };
}

export interface BreakdownTable {
  rows: BreakdownRow[];
  /**
   * Computed directly from the full input set (not by summing `rows`) so it
   * reconciles to the KPI row by construction — PRD §5.3 AC2. Summing rows
   * would double-count Unique Leads for a phone that appears under two
   * different dimension values.
   */
  totals: BreakdownRow;
}

/**
 * Rows only include dimension values present in `leads` (PRD §5.3 AC7 — no
 * zero-count rows); the totals row always renders.
 */
export function computeBreakdownTable(
  leads: PublicLead[],
  dimension: Dimension,
  statusGroupsInOrder: string[],
): BreakdownTable {
  const groups = new Map<string, PublicLead[]>();
  for (const lead of leads) {
    const key = dimensionValue(lead, dimension);
    let group = groups.get(key);
    if (!group) {
      group = [];
      groups.set(key, group);
    }
    group.push(lead);
  }

  const rows = Array.from(groups.entries()).map(([key, groupLeads]) =>
    toBreakdownRow(
      key,
      groupLeads,
      statusGroupsInOrder,
      dimension === 'month' ? monthSortKey(groupLeads[0]!.effectiveDate) : undefined,
    ),
  );

  const totals = toBreakdownRow('Total', leads, statusGroupsInOrder);

  return { rows, totals };
}

export const DIMENSION_LABELS: Record<Dimension, string> = {
  leadSource: 'Lead Source',
  adName: 'Ad Name',
  eventTypeL1: 'Event Name',
  month: 'Month',
};
