/**
 * All date-range logic operates on IST (Asia/Kolkata) calendar days, since
 * the business and every user are in Delhi NCR — a UTC day boundary would
 * clip the last few hours of "today" (PRD §5.1 AC3).
 */
export interface DateRange {
  from: string; // YYYY-MM-DD, IST calendar day
  to: string; // YYYY-MM-DD, IST calendar day
}

export type PresetId = 'last7' | 'last30' | 'thisMonth' | 'lastMonth' | 'allTime';

interface Preset {
  id: PresetId;
  label: string;
  compute: (minDateStr: string | null) => DateRange;
}

const IST_DAY_FORMATTER = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

function parseISODateStr(s: string): { y: number; m: number; d: number } {
  const [y, m, d] = s.split('-').map(Number);
  return { y: y!, m: m!, d: d! };
}

function toISODateStr(utcDate: Date): string {
  return utcDate.toISOString().slice(0, 10);
}

function addDays(dateStr: string, delta: number): string {
  const { y, m, d } = parseISODateStr(dateStr);
  return toISODateStr(new Date(Date.UTC(y, m - 1, d + delta)));
}

function addMonths(dateStr: string, delta: number): string {
  const { y, m, d } = parseISODateStr(dateStr);
  return toISODateStr(new Date(Date.UTC(y, m - 1 + delta, d)));
}

function firstOfMonth(dateStr: string): string {
  const { y, m } = parseISODateStr(dateStr);
  return toISODateStr(new Date(Date.UTC(y, m - 1, 1)));
}

function lastOfMonth(dateStr: string): string {
  const { y, m } = parseISODateStr(dateStr);
  return toISODateStr(new Date(Date.UTC(y, m, 0))); // day 0 of next month = last day of this one
}

export function todayIST(): string {
  return IST_DAY_FORMATTER.format(new Date());
}

/** Converts an effective-date ISO instant to its IST calendar day, e.g. for grouping. */
export function toISTDateStr(isoInstant: string): string {
  return IST_DAY_FORMATTER.format(new Date(isoInstant));
}

/** The UTC instant corresponding to 00:00:00.000 IST on the given calendar day. */
export function startOfDayIST(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000+05:30`);
}

/** The UTC instant corresponding to 23:59:59.999 IST on the given calendar day. */
export function endOfDayIST(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999+05:30`);
}

export const PRESETS: Preset[] = [
  {
    id: 'last7',
    label: 'Last 7 days',
    compute: () => {
      const to = todayIST();
      return { from: addDays(to, -6), to };
    },
  },
  {
    id: 'last30',
    label: 'Last 30 days',
    compute: () => {
      const to = todayIST();
      return { from: addDays(to, -29), to };
    },
  },
  {
    id: 'thisMonth',
    label: 'This month',
    compute: () => {
      const to = todayIST();
      return { from: firstOfMonth(to), to };
    },
  },
  {
    id: 'lastMonth',
    label: 'Last month',
    compute: () => {
      const anyDayLastMonth = addMonths(firstOfMonth(todayIST()), -1);
      return { from: firstOfMonth(anyDayLastMonth), to: lastOfMonth(anyDayLastMonth) };
    },
  },
  {
    id: 'allTime',
    label: 'All time',
    compute: (minDateStr) => {
      const to = todayIST();
      return { from: minDateStr ?? to, to };
    },
  },
];

export function defaultRange(): DateRange {
  return PRESETS.find((p) => p.id === 'last30')!.compute(null);
}

/** Returns the matching preset id, or null if the range doesn't exactly match any preset (a custom range). */
export function matchPreset(range: DateRange, minDateStr: string | null): PresetId | null {
  for (const preset of PRESETS) {
    const computed = preset.compute(minDateStr);
    if (computed.from === range.from && computed.to === range.to) return preset.id;
  }
  return null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidRange(
  range: { from?: string | null; to?: string | null } | null,
): range is DateRange {
  if (!range?.from || !range.to) return false;
  if (!ISO_DATE_RE.test(range.from) || !ISO_DATE_RE.test(range.to)) return false;
  return range.from <= range.to;
}

export function readRangeFromUrl(): DateRange | null {
  const params = new URLSearchParams(window.location.search);
  const candidate = { from: params.get('from'), to: params.get('to') };
  return isValidRange(candidate) ? candidate : null;
}

/** AC4: reloading or sharing the URL reproduces the exact same filtered view. */
export function writeRangeToUrl(range: DateRange): void {
  const params = new URLSearchParams(window.location.search);
  params.set('from', range.from);
  params.set('to', range.to);
  window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
}
