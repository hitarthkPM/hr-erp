"use client";

import { PeopleList, returnedRows, type Person } from "@/components/results";
import { RunButton, StepCard } from "@/components/step-card";
import type { StepProps } from "@/components/stepper";
import { useStep } from "@/components/use-step";

/** 2 · Find candidates — Candidate Sourcing searches for people matching the approved JD. */
export function SourcingStep({ requisition, candidates, refresh }: StepProps) {
  const id = requisition.requisition_id;
  const step = useStep(`${id}:sourcing`, "candidate-sourcing", refresh);
  const ready = requisition.jd_status === "approved";
  const phase = step.phase !== "idle" ? step.phase : candidates.length > 0 ? "done" : "idle";
  const busy = step.phase === "running" || step.phase === "waiting";

  // What this run returned, else everyone already found for this requisition.
  const returned = returnedRows(step.run?.returns);
  const people: Person[] = returned.length > 0
    ? returned.map((r, i) => ({
        key: `${r.item_name}-${i}`, name: String(r.item_name ?? "—"),
        detail: [r.current_title, r.current_company].filter(Boolean).join(" · ") || undefined,
        facts: r.location ? [{ label: "Location", value: String(r.location) }] : [],
        badge: r.already_known ? { text: "Already found", good: false } : { text: "New", good: true },
      }))
    : candidates.map((c) => ({
        key: c.profile_url, name: c.full_name ?? "—",
        detail: [c.current_title, c.current_company].filter(Boolean).join(" · ") || undefined,
        facts: c.location ? [{ label: "Location", value: c.location }] : [],
      }));

  return (
    <StepCard number={2} title="Find candidates" agent="Candidate Sourcing" phase={phase} run={step.run} error={step.error} stale={step.stale}
              description="Search for people whose profiles match the approved job description."
              action={<RunButton label="Find candidates" busy={busy} disabled={!ready}
                                 onClick={() => step.start({ requisition_id: id })} />}>
      {!ready && phase === "idle"
        ? <p className="text-sm text-muted">Available once the job description is approved.</p>
        : <PeopleList people={people} empty="Nobody found yet." />}
    </StepCard>
  );
}
