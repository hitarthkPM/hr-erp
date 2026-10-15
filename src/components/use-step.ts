"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Phase } from "@/components/status-chip";
import type { Run } from "@/lib/types";

export interface StepState {
  phase: Phase;
  run?: Run;
  error?: string;
  /** Meridian did not answer the last check; the step keeps checking. */
  stale?: boolean;
}

const POLL_MS = 3000;
const MAX_BACKOFF_MS = 30_000;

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

/** `erp-` + 16 hex — the shape Meridian takes for a caller's run id. */
function newRunId(): string {
  return `erp-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

type Answer = { ok: true; run: Run } | { ok: false; status: number; error: string };

async function ask(method: "GET" | "POST", url: string, body?: unknown): Promise<Answer> {
  try {
    const response = await fetch(url, {
      method, cache: "no-store",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return response.ok ? { ok: true, run: data as Run }
      : { ok: false, status: response.status, error: data.message ?? `Meridian answered ${response.status}` };
  } catch {
    return { ok: false, status: 0, error: "Meridian could not be reached." };
  }
}

/**
 * One step's agent run: start it, then watch it until it ends — through any approval a person
 * makes in Meridian. The run id is kept in the browser so a reload picks the watch back up.
 *
 * ## ⚠️ Why the status used to need a reload (15 Oct 2026)
 *
 * - **The page waited on the start request.** Meridian answers a start only when the run ends or
 *   first waits; one model call stalled for four minutes and the step said "Running" for all of
 *   it — past that, the request dies and the page never learns the id. Now the id is CHOSEN here
 *   (`run_id`) and watched from the first second, the start request merely racing it.
 * - **Every step's poll was a server action**, and Next.js runs those one at a time — so that open
 *   start froze the other steps' polling too. Start and poll are routes now (`/api/runs/…`).
 * - **One failed check ended the watch for good.** A blip from Meridian or the host left the step
 *   on its last state until a reload. Now a failed check is retried, backing off, and says so.
 * - **A background tab is throttled**, and Approvals opens in another tab — so on coming back the
 *   step checks at once.
 */
export function useStep(key: string, agent: string, onDone: () => void) {
  const [state, setState] = useState<StepState>({ phase: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The run being watched — a check about any other run is stale and dropped. */
  const watching = useRef<string | null>(null);
  /** The start request is still open: a 404 means "not started yet", not "gone". */
  const starting = useRef(false);
  const failures = useRef(0);
  const ended = useRef(false);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  const storageKey = `recruiting:run:${key}`;

  const remember = useCallback((id: string | null) => {
    try { if (id) localStorage.setItem(storageKey, id); else localStorage.removeItem(storageKey); }
    catch { /* best-effort */ }
  }, [storageKey]);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  // `check` and `settle` call each other through refs — a callback cannot name itself.
  const checkRef = useRef<(id: string) => void>(() => {});

  const later = useCallback((id: string, ms: number) => {
    stop();
    timer.current = setTimeout(() => checkRef.current(id), ms);
  }, [stop]);

  const settle = useCallback((run: Run) => {
    if (ended.current || run.activity_id !== watching.current) return;
    failures.current = 0;
    const phase = phaseOf(run);
    setState({ phase, run, error: why(run) });
    if (phase === "running" || phase === "waiting") {
      later(run.activity_id, POLL_MS);
      return;
    }
    ended.current = true;
    stop();
    remember(null);
    if (phase === "done") doneRef.current();
  }, [later, remember, stop]);

  const check = useCallback(async (id: string) => {
    if (ended.current || id !== watching.current) return;
    const answer = await ask("GET", `/api/runs/${encodeURIComponent(agent)}/${encodeURIComponent(id)}`);
    if (ended.current || id !== watching.current) return;
    if (answer.ok) { settle(answer.run); return; }
    if (answer.status === 404 && starting.current) { later(id, POLL_MS); return; }   // not started yet
    if (answer.status === 404 || answer.status === 403) {
      ended.current = true; stop(); remember(null);
      setState((s) => ({ ...s, phase: "failed", stale: false,
        error: answer.status === 404 ? "Meridian has no record of this run — start it again." : answer.error }));
      return;
    }
    // Anything else is a blip: keep watching, backing off, and say the status may be behind.
    failures.current += 1;
    setState((s) => ({ ...s, stale: true }));
    later(id, Math.min(MAX_BACKOFF_MS, POLL_MS * 2 ** Math.min(failures.current, 4)));
  }, [agent, later, remember, settle, stop]);
  useEffect(() => { checkRef.current = (id) => { void check(id); }; }, [check]);

  // A run still going when the page was left: watch it again.
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* best-effort */ }
    if (saved) {
      watching.current = saved;
      ended.current = false;
      checkRef.current(saved);
    }
    return stop;
  }, [stop, storageKey]);

  // Back on this tab (Approvals opens in another): check now rather than at the throttled timer.
  useEffect(() => {
    const now = () => {
      if (document.visibilityState === "visible" && watching.current && !ended.current) {
        checkRef.current(watching.current);
      }
    };
    document.addEventListener("visibilitychange", now);
    window.addEventListener("focus", now);
    return () => { document.removeEventListener("visibilitychange", now); window.removeEventListener("focus", now); };
  }, []);

  const start = useCallback(async (inputs: Record<string, unknown>) => {
    stop();
    const id = `${agent}-${newRunId()}`;
    const runId = id.slice(agent.length + 1);
    watching.current = id;
    ended.current = false;
    failures.current = 0;
    starting.current = true;
    remember(id);
    setState({ phase: "running" });
    later(id, POLL_MS);                                 // watch while the start is still open

    const answer = await ask("POST", `/api/runs/${encodeURIComponent(agent)}`, { inputs, run_id: runId });
    starting.current = false;
    if (watching.current !== id && !(answer.ok && answer.run.activity_id === watching.current)) return;
    if (answer.ok) {
      // A Meridian that does not take `run_id` yet names its own id: watch that one instead.
      if (answer.run.activity_id !== id) { watching.current = answer.run.activity_id; remember(answer.run.activity_id); }
      settle(answer.run);
      return;
    }
    if (answer.status >= 400 && answer.status < 500) {   // refused: nothing started
      ended.current = true; stop(); remember(null);
      setState({ phase: "failed", error: answer.error });
      return;
    }
    // The start request itself died (a timeout on the way): the run may well be going — keep
    // watching it; the next check says whether it exists.
    checkRef.current(id);
  }, [agent, later, remember, settle, stop]);

  return { ...state, start };
}
