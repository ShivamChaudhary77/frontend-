import { useEffect, useState } from 'react';
import { defaultRange, readRangeFromUrl, writeRangeToUrl, type DateRange } from '../lib/dateRange';

/**
 * Holds the active date range, seeded from the URL on first load (or Last 30
 * Days if absent/invalid — PRD §5.1 AC3), and keeps the URL in sync on every
 * change so the view is reproducible on refresh and shareable (AC4).
 */
export function useDateRange() {
  const [range, setRange] = useState<DateRange>(() => readRangeFromUrl() ?? defaultRange());

  useEffect(() => {
    writeRangeToUrl(range);
  }, [range]);

  return [range, setRange] as const;
}
