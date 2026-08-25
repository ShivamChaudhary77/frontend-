/**
 * Single source of truth for every metric/field definition shown on hover
 * (via the Term component) and listed in full on the Notes tab. Keyed by
 * the exact label text used in the UI — keep these in sync if a label
 * changes wording anywhere.
 */
export interface MetricDefinition {
  category: string;
  term: string;
  definition: string;
}

export const METRIC_DEFINITIONS: MetricDefinition[] = [
  // --- KPI row ---
  {
    category: 'KPI row',
    term: 'Total Leads',
    definition:
      'Count of leads (We The Curators brand only) whose effective date falls in the selected date range.',
  },
  {
    category: 'KPI row',
    term: 'Unique Leads',
    definition:
      'Each normalized phone number counted once, on its earliest lead. A blank or invalid phone always counts as its own unique lead.',
  },
  {
    category: 'KPI row',
    term: 'Qualified',
    definition:
      'Leads whose status falls in the Qualified bucket — actively being worked, or already closed (won or lost as a real sales attempt).',
  },
  {
    category: 'KPI row',
    term: 'Disqualified',
    definition:
      'Leads whose status falls in the Disqualified bucket — Wrong Lead or Clean Up, never real sales opportunities.',
  },
  {
    category: 'KPI row',
    term: 'Untouched',
    definition: 'Leads still sitting at Fresh Lead — received but not yet worked by sales.',
  },
  {
    category: 'KPI row',
    term: 'Qualification Rate',
    definition:
      'Qualified ÷ (Qualified + Disqualified). Untouched leads are excluded from both sides since they have not been worked yet — shows — (em dash) if the denominator is 0.',
  },
  {
    category: 'KPI row',
    term: 'Leads Converted',
    definition: 'Count of leads with status exactly "4 - Lead Converted".',
  },
  {
    category: 'KPI row',
    term: 'Conversion Rate',
    definition: 'Lead Converted ÷ Total Leads. All leads are in the denominator.',
  },
  {
    category: 'KPI row',
    term: 'Event Revenue',
    definition:
      'Sum of the Event Revenue field across the leads in range, shown in Indian lakh/crore grouping.',
  },
  {
    category: 'KPI row',
    term: 'Total Attempt Leads',
    definition:
      'Total Leads minus leads with a blank Lead Status — i.e. leads sales has actually touched at all.',
  },
  {
    category: 'KPI row',
    term: 'Conversions',
    definition:
      'Lead Converted + Incomplete Details - Pre Confirmed. A lead that has taken an advance payment counts as converted even though the full amount is not confirmed yet.',
  },
  {
    category: 'KPI row',
    term: 'Sales Conversion Rate',
    definition:
      'Conversions ÷ Total Attempt Leads. Distinct from Conversion Rate above — different numerator and denominator, shown side by side deliberately.',
  },
  {
    category: 'KPI row',
    term: 'Unmapped Statuses',
    definition:
      'Leads whose raw Lead Status is not in the status map config — a signal a new status was added in Airtable and needs mapping before it silently skews reporting.',
  },
  {
    category: 'KPI row',
    term: 'Total Spent',
    definition:
      "Sum of Meta ad spend across all groups' lead-driving ad sets (Lead Generation / Conversations / Quality Call), scoped to the selected date range — same figures as the per-group Spend column, added up. Shows — (em dash) if live Meta data can't be loaded.",
  },

  // --- Table columns (shared across Lead Source / Ad Name / Event Name / Month) ---
  {
    category: 'Table columns',
    term: 'Lead Source',
    definition:
      'The Airtable Lead Source field, normalized (typos and spelling variants folded together, e.g. "Referal" → "Referral").',
  },
  {
    category: 'Table columns',
    term: 'Ad Name',
    definition:
      'The Airtable Ad_name field. Blank values render as "(Not Tagged - Non Meta Ad Lead)" so totals still reconcile.',
  },
  {
    category: 'Table columns',
    term: 'Event Name',
    definition: 'The Airtable Event Type - L1 field. Blank values render as "(Blank)".',
  },
  {
    category: 'Table columns',
    term: 'Month',
    definition: 'The IST calendar month of the lead\'s effective date, e.g. "Aug 2026".',
  },
  {
    category: 'Table columns',
    term: 'Unmapped',
    definition:
      'Count of leads in this row whose Lead Status is not in the status map config. Column only appears when the total is above zero.',
  },

  // --- Status Group columns ---
  {
    category: 'Status groups',
    term: 'Fresh Lead',
    definition: 'Untouched bucket. Brand-new lead, not yet worked.',
  },
  {
    category: 'Status groups',
    term: 'Warm Lead',
    definition: 'Qualified bucket. Lead is engaged but not yet close to converting.',
  },
  {
    category: 'Status groups',
    term: 'Hot Lead',
    definition: 'Qualified bucket. Lead is actively close to converting.',
  },
  {
    category: 'Status groups',
    term: 'Proposal in Progress',
    definition: 'Qualified bucket. A proposal/quote has been sent and is under discussion.',
  },
  {
    category: 'Status groups',
    term: 'Incomplete Details - Pre Confirmed',
    definition:
      'Qualified bucket, and counted as a Conversion. Lead has paid an advance but full event details/payment are not finalized yet.',
  },
  {
    category: 'Status groups',
    term: 'Event Execution Detail Ready',
    definition: 'Qualified bucket. Event is confirmed and execution details are locked in.',
  },
  {
    category: 'Status groups',
    term: 'Dormant Lead',
    definition: 'Qualified bucket. Lead has gone quiet but has not been marked lost.',
  },
  {
    category: 'Status groups',
    term: 'Lead Converted',
    definition: 'Qualified bucket, and counted as a Conversion. The sale is fully closed.',
  },
  {
    category: 'Status groups',
    term: 'Lead Lost',
    definition:
      'Qualified bucket. Sales attempt ended without a booking — still counts as a real, worked opportunity, not a data-quality reject.',
  },
  {
    category: 'Status groups',
    term: 'Clean Up',
    definition: 'Disqualified bucket. Housekeeping status for records that were never real leads.',
  },
  {
    category: 'Status groups',
    term: 'Wrong Lead',
    definition:
      'Disqualified bucket. Lead was invalid from the start (wrong number, spam, test entry, etc.).',
  },

  // --- Ad performance ---
  {
    category: 'Ad performance',
    term: 'Spend',
    definition:
      "Total Meta ad spend for this group's lead-driving ad sets only (Lead Generation / Conversations / Quality Call goals) — awareness and traffic spend is excluded entirely.",
  },
  {
    category: 'Ad performance',
    term: 'CPQL',
    definition: 'Cost Per Qualified Lead = Spend ÷ Qualified leads.',
  },
  {
    category: 'Ad performance',
    term: 'ROAS',
    definition: 'Return On Ad Spend = Event Revenue ÷ Spend.',
  },
  {
    category: 'Ad performance',
    term: 'Cost / Conversion',
    definition: 'Spend ÷ Conversions (Lead Converted + Incomplete Details - Pre Confirmed).',
  },
  {
    category: 'Ad performance',
    term: 'Leads in Meta',
    definition:
      "Meta Ads Manager's \"Results\" count for this group's ad sets, over Meta's own reporting window.",
  },
  {
    category: 'Ad performance',
    term: 'Leads Gap',
    definition:
      'Leads in Meta minus Total Leads recorded in Airtable for this group. Positive means Meta reports more leads than Airtable has captured.',
  },

  // --- Data health strip ---
  {
    category: 'Data health',
    term: 'Last synced',
    definition: 'When the server last finished pulling fresh data from Airtable.',
  },
  {
    category: 'Data health',
    term: 'Records',
    definition:
      'Total We The Curators leads currently loaded (after brand-scoping), regardless of the selected date range.',
  },
  {
    category: 'Data health',
    term: 'Future-dated',
    definition:
      'Leads whose date is after today. Still counted normally everywhere else — flagged here as worth a second look.',
  },
  {
    category: 'Data health',
    term: 'Unmapped statuses',
    definition:
      'Same as the Unmapped Statuses KPI — leads with a Lead Status not yet in the config.',
  },
];

export const DEFINITION_LOOKUP: Map<string, string> = new Map(
  METRIC_DEFINITIONS.map((d) => [d.term, d.definition]),
);
