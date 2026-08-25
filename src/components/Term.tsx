import { DEFINITION_LOOKUP } from '../lib/definitions';

interface TermProps {
  children: string;
  /** Override the dictionary lookup when the visible label differs from the definition key. */
  lookupKey?: string;
}

/** Wraps a label with its definition as a native hover tooltip — same dictionary the Notes tab lists in full. */
export function Term({ children, lookupKey }: TermProps) {
  const definition = DEFINITION_LOOKUP.get(lookupKey ?? children);
  if (!definition) return <>{children}</>;
  return (
    <span
      title={definition}
      className="cursor-help underline decoration-dotted decoration-neutral-400 underline-offset-2"
    >
      {children}
    </span>
  );
}
