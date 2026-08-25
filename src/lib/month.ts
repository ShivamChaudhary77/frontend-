// Must match server/src/lib/month.ts exactly — the label produced here is
// sent as the `value` param to GET /api/leads/detail, which recomputes the
// same label server-side to filter records for the drawer.
const IST_MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  month: 'short',
  year: 'numeric',
});

const IST_MONTH_KEY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
});

/** Display label, e.g. "Aug 2026". */
export function monthLabel(isoDate: string): string {
  return IST_MONTH_FORMATTER.format(new Date(isoDate));
}

/** Chronologically sortable key, e.g. "2026-08". */
export function monthSortKey(isoDate: string): string {
  return IST_MONTH_KEY_FORMATTER.format(new Date(isoDate));
}
