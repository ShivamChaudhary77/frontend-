const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return INR_FORMATTER.format(amount);
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-IN');
}

/** PRD §4.2: renders an em dash, never "0%" or "NaN%", when the ratio's denominator was zero. */
export function formatPercent(ratio: number | null): string {
  return ratio === null ? '—' : `${(ratio * 100).toFixed(1)}%`;
}

/** ROAS as "3.2x" — em dash when there's no spend to divide by. */
export function formatMultiplier(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(2)}x`;
}

/** CPQL/CPC as a rupee figure, or an em dash when the denominator was zero. */
export function formatINROrDash(value: number | null): string {
  return value === null ? '—' : formatINR(value);
}
