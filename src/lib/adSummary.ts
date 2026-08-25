import type { AdGroupSummaryRow } from './api';

/** Which ad-performance group (if any) a Lead Source value belongs to. */
export function findAdGroup(
  leadSourceValue: string,
  adSummary: AdGroupSummaryRow[],
): AdGroupSummaryRow | null {
  return adSummary.find((g) => g.leadSourceValues.includes(leadSourceValue)) ?? null;
}
