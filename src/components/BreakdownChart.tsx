import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Dimension } from '../lib/api';
import type { BreakdownTable } from '../lib/aggregate';

const TOP_N = 10;
const MAX_LABEL_CHARS = 16;

const COLORS = {
  qualified: '#16a34a',
  disqualified: '#dc2626',
  untouched: '#a8a29e',
};

/** Long dimension values (long ad names, or the odd junk string from a bad Airtable field) would otherwise overlap the legend below the chart. Full value is still visible in the table and the tooltip. */
function truncateLabel(value: string): string {
  return value.length > MAX_LABEL_CHARS ? `${value.slice(0, MAX_LABEL_CHARS - 1)}…` : value;
}

interface BreakdownChartProps {
  dimension: Dimension;
  data: BreakdownTable;
}

export function BreakdownChart({ dimension, data }: BreakdownChartProps) {
  if (data.rows.length === 0) return null;

  const chartRows =
    dimension === 'month'
      ? [...data.rows].sort((a, b) => (a.monthSortKey ?? '').localeCompare(b.monthSortKey ?? ''))
      : [...data.rows].sort((a, b) => b.totalLeads - a.totalLeads).slice(0, TOP_N);

  const chartData = chartRows.map((row) => ({
    name: row.key,
    Qualified: row.qualified,
    Disqualified: row.disqualified,
    Untouched: row.untouched,
  }));

  const isTruncated = dimension !== 'month' && data.rows.length > TOP_N;

  // Forces a full remount whenever the actual category set changes (tab switch OR a date-range
  // change that adds/removes/reorders categories) — without this, Recharts reconciles between
  // differently-shaped category sets and produced a real bug where a bar's rendered height didn't
  // match its own x-axis category label.
  const chartKey = `${dimension}:${chartData.map((d) => d.name).join('|')}`;

  return (
    <div className="mb-4 rounded border border-neutral-200 p-3 dark:border-neutral-800">
      {isTruncated && (
        <p className="mb-1 text-xs text-neutral-500 dark:text-neutral-400">
          Showing top {TOP_N} of {data.rows.length} by Total Leads
        </p>
      )}
      <ResponsiveContainer key={chartKey} width="100%" height={320}>
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 72 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.15} />
          <XAxis
            dataKey="name"
            angle={-35}
            textAnchor="end"
            interval={0}
            height={90}
            tick={{ fontSize: 11 }}
            tickFormatter={truncateLabel}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend verticalAlign="top" height={24} />
          <Bar
            dataKey="Qualified"
            stackId="status"
            fill={COLORS.qualified}
            isAnimationActive={false}
          />
          <Bar
            dataKey="Disqualified"
            stackId="status"
            fill={COLORS.disqualified}
            isAnimationActive={false}
          />
          <Bar
            dataKey="Untouched"
            stackId="status"
            fill={COLORS.untouched}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
