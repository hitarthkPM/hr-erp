"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { checkRun, runAgent } from "@/app/actions";
import type { Phase } from "@/components/status-chip";
import type { Run } from "@/lib/types";

export interface StepState {
  phase: Phase;
  run?: Run;
  error?: string;
}

const POLL_MS = 4000;

function phaseOf(run: Run): Phase {
  if (run.status === "completed") return "done";
  if (run.status === "failed" || run.status === "hitl_rejected") return "failed";
  if (run.status === "waiting_for_approval") return "waiting";
  return "running";
}

function why(run: Run): string | undefined {
  if (run.status === "hitl_rejected") return "Rejected in Meridian Approvals.";
  if (run.status === "failed") return run.message ?? "The agent stopped with an error — its activity in Meridian says why.";
  return undefined;
}

/**
 * One step's agent run: start it, then watch it until it ends — through any approval a person
 * makes in Meridian. The run id is kept in the browser so a reload picks the watch back up.
 */
export function useStep(key: string, agent: string, onDone: () => void) {
  const [state, setState] = useState<StepState>({ phase: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The latest `settle`, for the poll timer to call — a callback cannot name itself.
  const settleRef = useRef<(run: Run) => void>(() => {});
  const storageKey = `recruiting:run:${key}`;

  const settle = useCallback((run: Run) => {
    const phase = phaseOf(run);
    setState({ phase, run, error: why(run) });
    if (phase === "running" || phase === "waiting") {
      try { localStorage.setItem(storageKey, run.activity_id); } catch { /* best-effort */ }
      timer.current = setTimeout(async () => {
        const next = await checkRun(agent, run.activity_id);
        if (next.ok) settleRef.current(next.value);
        else setState({ phase: "failed", run, error: next.error });
      }, POLL_MS);
      return;
    }
    try { localStorage.removeItem(storageKey); } catch { /* best-effort */ }
    if (phase === "done") onDone();
  }, [agent, onDone, storageKey]);
  useEffect(() => { settleRef.current = settle; }, [settle]);

  // A run still going when the page was left: watch it again.
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* best-effort */ }
    if (saved) {
      void checkRun(agent, saved).then((result) => {
        if (result.ok) settle(result.value);
        else try { localStorage.removeItem(storageKey); } catch { /* best-effort */ }
      });
    }
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [agent, settle, storageKey]);

  const start = useCallback(async (inputs: Record<string, unknown>) => {
    if (timer.current) clearTimeout(timer.current);
    setState({ phase: "running" });
    const result = await runAgent(agent, inputs);
    if (result.ok) settle(result.value);
    else setState({ phase: "failed", error: result.error });
  }, [agent, settle]);

  return { ...state, start };
}
