import { Check, CircleDashed, Clock, Loader2, X } from "lucide-react";

export type Phase = "idle" | "running" | "waiting" | "done" | "failed";

const LOOK: Record<Phase, { label: string; className: string; Icon: typeof Check }> = {
  idle:    { label: "Not started",          className: "bg-page text-muted",       Icon: CircleDashed },
  running: { label: "Running",              className: "bg-brand-soft text-brand", Icon: Loader2 },
  waiting: { label: "Waiting for approval", className: "bg-wait-soft text-wait",   Icon: Clock },
  done:    { label: "Done",                 className: "bg-done-soft text-done",   Icon: Check },
  failed:  { label: "Failed",               className: "bg-fail-soft text-fail",   Icon: X },
};

export function StatusChip({ phase }: { phase: Phase }) {
  const { label, className, Icon } = LOOK[phase];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>
      <Icon size={12} className={phase === "running" ? "animate-spin" : undefined} />
      {label}
    </span>
  );
}
