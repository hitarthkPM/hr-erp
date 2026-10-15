"use client";

import { PeopleList, returnedRows, Score, type Person } from "@/components/results";
import { RunButton, StepCard } from "@/components/step-card";
import type { StepProps } from "@/components/stepper";
import { useStep } from "@/components/use-step";

/** 3 · Score candidates — Candidate Scoring rates everyone found against the requisition. */
export function ScoringStep({ requisition, candidates, refresh }: StepProps) {
  const id = requisition.requisition_id;
  const step = useStep(`${id}:scoring`, "candidate-scoring", refresh);
  const scored = candidates.filter((c) => c.fitment_score !== null && c.fitment_score !== undefined && c.status !== "found");
  const phase = step.phase !== "idle" ? step.phase : scored.length > 0 ? "done" : "idle";
  const busy = step.phase === "running" || step.phase === "waiting";

  const returned = returnedRows(step.run?.returns);
  const rows = returned.length > 0
    ? returned.map((r) => ({ name: String(r.full_name ?? "—"), score: r.fitment_score as number, meets: Boolean(r.meets_requirements) }))
    : scored.map((c) => ({ name: c.full_name ?? "—", score: c.fitment_score as number, meets: Boolean(c.meets_requirements) }));
  const people: Person[] = rows
    .sort((a, b) => Number(b.score ?? 0) - Number(a.score ?? 0))
    .map((r, i) => ({
      key: `${r.name}-${i}`, name: r.name,
      facts: [{ label: "Fitment", value: <Score value={r.score} /> }],
      badge: r.meets ? { text: "Meets requirements", good: true } : { text: "Does not meet", good: false },
    }));

  return (
    <StepCard number={3} title="Score candidates" agent="Candidate Scoring" phase={phase} run={step.run} error={step.error} stale={step.stale}
              description="Rate each candidate found against the requisition's requirements."
              action={<RunButton label="Score candidates" busy={busy} disabled={candidates.length === 0}
                                 onClick={() => step.start({ requisition_id: id })} />}>
      {candidates.length === 0 && phase === "idle"
        ? <p className="text-sm text-muted">Available once candidates are found.</p>
        : step.phase === "done" && returned.length === 0
          ? <p className="text-sm text-muted">Nothing new to score this run.</p>
          : <PeopleList people={people} empty="Nobody scored yet." />}
    </StepCard>
  );
}
