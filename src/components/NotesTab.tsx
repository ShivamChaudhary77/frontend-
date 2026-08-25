import { useMemo } from 'react';
import { METRIC_DEFINITIONS } from '../lib/definitions';

/** Static glossary tab — every term hover-defined elsewhere on the dashboard, listed in full, grouped by category. */
export function NotesTab() {
  const grouped = useMemo(() => {
    const map = new Map<string, typeof METRIC_DEFINITIONS>();
    for (const def of METRIC_DEFINITIONS) {
      const list = map.get(def.category) ?? [];
      list.push(def);
      map.set(def.category, list);
    }
    return map;
  }, []);

  return (
    <div className="max-w-3xl">
      <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-300">
        What every number on this dashboard means. The same text shows up as a hover tooltip
        wherever the term appears in a KPI tile or table column.
      </p>
      {Array.from(grouped.entries()).map(([category, defs]) => (
        <div key={category} className="mb-6">
          <h3 className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {category}
          </h3>
          <dl className="divide-y divide-neutral-100 rounded border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
            {defs.map((def) => (
              <div key={def.term} className="px-3 py-2">
                <dt className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  {def.term}
                </dt>
                <dd className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">
                  {def.definition}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
