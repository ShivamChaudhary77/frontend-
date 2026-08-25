import { PRESETS, matchPreset, type DateRange } from '../lib/dateRange';

interface DateRangeFilterProps {
  range: DateRange;
  onChange: (range: DateRange) => void;
  minDateStr: string | null;
}

export function DateRangeFilter({ range, onChange, minDateStr }: DateRangeFilterProps) {
  const activePreset = matchPreset(range, minDateStr);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((preset) => {
          const disabled = preset.id === 'allTime' && minDateStr === null;
          const isActive = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(preset.compute(minDateStr))}
              className={
                isActive
                  ? 'rounded-full bg-neutral-900 px-3 py-1 text-sm font-medium text-white dark:bg-white dark:text-neutral-900'
                  : 'rounded-full border border-neutral-300 px-3 py-1 text-sm text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
              }
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
        <label className="flex items-center gap-1">
          From
          <input
            type="date"
            value={range.from}
            max={range.to}
            onChange={(e) => onChange({ from: e.target.value, to: range.to })}
            className="rounded border border-neutral-300 bg-white px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
        </label>
        <label className="flex items-center gap-1">
          To
          <input
            type="date"
            value={range.to}
            min={range.from}
            onChange={(e) => onChange({ from: range.from, to: e.target.value })}
            className="rounded border border-neutral-300 bg-white px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
        </label>
      </div>
    </div>
  );
}
