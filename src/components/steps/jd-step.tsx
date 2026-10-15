"use client";

import { RunButton, StepCard } from "@/components/step-card";
import type { StepProps } from "@/components/stepper";
import { useStep } from "@/components/use-step";

/** 1 · The job description — JD Generator writes it; the hiring manager approves it in Meridian. */
export function JdStep({ requisition, refresh }: StepProps) {
  const id = requisition.requisition_id;
  const step = useStep(`${id}:jd`, "jd-generator", refresh);
  const approved = requisition.jd_status === "approved";
  const phase = step.phase !== "idle" ? step.phase : approved ? "done" : "idle";
  const returned = step.run?.returns ?? {};
  const jd = (returned.jd_text as string | undefined) ?? requisition.jd_text;
  const query = (returned.search_query as string | undefined) ?? requisition.search_query;
  const busy = step.phase === "running" || step.phase === "waiting";

  return (
    <StepCard number={1} title="Job description" agent="JD Generator" phase={phase} run={step.run} error={step.error} stale={step.stale}
              description="Write the job description from the requisition; the hiring manager approves it."
              action={<RunButton label={approved ? "Write again" : "Write job description"} busy={busy}
                                 onClick={() => step.start({ requisition_id: id })} />}>
      {phase === "done" && jd ? (
        <div className="space-y-3">
          {query && <p className="text-sm"><span className="text-muted">Search query: </span>{query}</p>}
          <details className="rounded-md border border-line">
            <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-brand">Read the job description</summary>
            <pre className="max-h-96 overflow-auto px-4 pb-4 font-sans text-sm leading-relaxed whitespace-pre-wrap">{jd}</pre>
          </details>
        </div>
      ) : phase === "idle" ? (
        <p className="text-sm text-muted">No job description yet.</p>
      ) : null}
    </StepCard>
  );
}
