/** How each step's result reads: a list of people, each with a title line and a few facts. */

export interface Person {
  key: string;
  name: string;
  detail?: string;
  facts?: { label: string; value: React.ReactNode }[];
  badge?: { text: string; good: boolean };
}

export function PeopleList({ people, empty }: { people: Person[]; empty: string }) {
  if (people.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line rounded-md border border-line">
      {people.map((p) => (
        <li key={p.key} className="flex items-start gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{p.name}</p>
            {p.detail && <p className="text-sm text-muted">{p.detail}</p>}
            {p.facts && p.facts.length > 0 && (
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted">
                {p.facts.map((f) => <span key={f.label}>{f.label}: <span className="text-ink">{f.value}</span></span>)}
              </p>
            )}
          </div>
          {p.badge && (
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${p.badge.good ? "bg-done-soft text-done" : "bg-page text-muted"}`}>
              {p.badge.text}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Score({ value }: { value: number | null | undefined }) {
  const score = Math.round(Number(value ?? 0));
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-page">
        <span className={`block h-full rounded-full ${score >= 60 ? "bg-done" : "bg-faint"}`} style={{ width: `${Math.min(100, score)}%` }} />
      </span>
      <span className="tabular-nums">{score}</span>
    </span>
  );
}

/** A list an agent returned, under its loop's name (`{each_candidate: [...]}`). */
export function returnedRows(returns: Record<string, unknown> | null | undefined): Record<string, unknown>[] {
  const list = Object.values(returns ?? {}).find(Array.isArray);
  return (list as Record<string, unknown>[] | undefined) ?? [];
}
