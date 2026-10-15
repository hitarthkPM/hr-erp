import { ExternalLink } from "lucide-react";

import { StatusChip, type Phase } from "@/components/status-chip";
import type { Run } from "@/lib/types";

/** One step of the hiring flow: its number on the rail, what it does, its state, and its result. */
export function StepCard({ number, title, description, agent, phase, run, error, stale = false, last = false, action, children }: {
  number: number; title: string; description: string; agent: string;
  phase: Phase; run?: Run; error?: string; stale?: boolean; last?: boolean;
  action?: React.ReactNode; children?: React.ReactNode;
}) {
  const ring = phase === "done" ? "bg-done text-white" : phase === "failed" ? "bg-fail text-white"
    : phase === "waiting" ? "bg-wait text-white" : phase === "running" ? "bg-brand text-white"
    : "bg-card text-muted border border-line";
  return (
    <li className="relative flex gap-4 pb-6">
      {!last && <span className="absolute top-9 left-[15px] h-[calc(100%-2.25rem)] w-px bg-line" aria-hidden />}
      <span className={`z-[1] grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${ring}`}>{number}</span>
      <section className="min-w-0 flex-1 rounded-lg border border-line bg-card">
        <header className="flex items-start gap-3 px-5 pt-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold">{title}</h2>
              <StatusChip phase={phase} />
            </div>
            <p className="mt-0.5 text-sm text-muted">{description} <span className="text-faint">· {agent}</span></p>
          </div>
          {action}
        </header>
        <div className="px-5 pt-3 pb-5">
          {phase === "waiting" && run?.waiting.map((w) => (
            <p key={w.activity_id} className="mb-3 flex items-center gap-2 rounded-md bg-wait-soft px-3 py-2 text-sm text-wait">
              Waiting for “{w.title}” in Meridian.
              {w.approvals_url && (
                <a href={w.approvals_url} target="_blank" rel="noreferrer"
                   className="ml-auto inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline">
                  Open in Meridian Approvals <ExternalLink size={13} />
                </a>
              )}
            </p>
          ))}
          {stale && (phase === "running" || phase === "waiting") && (
            <p className="mb-3 text-sm text-muted">Meridian did not answer just now — checking again.</p>
          )}
          {phase === "failed" && error && (
            <p className="mb-3 rounded-md bg-fail-soft px-3 py-2 text-sm text-fail">{error}</p>
          )}
          {children}
        </div>
      </section>
    </li>
  );
}

export function RunButton({ label, onClick, disabled, busy }: {
  label: string; onClick: () => void; disabled?: boolean; busy?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled || busy}
            className="shrink-0 rounded-md bg-brand px-3.5 py-1.5 text-sm font-medium text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-line disabled:text-faint">
      {label}
    </button>
  );
}
