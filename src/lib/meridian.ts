import "server-only";

import type { Column, Run } from "@/lib/types";

/**
 * The ONLY code that talks to Meridian. Everything goes to one address — the console
 * (`MERIDIAN_URL`). Moving to production is changing that URL.
 *
 * Two credentials, on purpose (13 Oct 2026):
 * - **Agents run on this app's OWN key** (`MERIDIAN_KEY`, from the agent's Invoke page in Meridian),
 *   so every run reads "HR ERP" and the key can start and read runs — nothing else.
 * - **Tables still go as the shared ERP account** (`MERIDIAN_EMAIL`/`_PASSWORD`), whose token is
 *   fetched once and reused until shortly before it expires: a key does not open tables.
 */

export class MeridianError extends Error {
  constructor(message: string, readonly status = 0) { super(message); }
}

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new MeridianError(`${name} is not set — see .env.example`);
  return value;
}

const base = () => setting("MERIDIAN_URL").replace(/\/+$/, "");

let session: { token: string; renewAt: number } | null = null;

async function token(): Promise<string> {
  if (session && Date.now() < session.renewAt) return session.token;
  const response = await fetch(`${base()}/api/auth/token`, {
    method: "POST", headers: { "content-type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ email: setting("MERIDIAN_EMAIL"), password: setting("MERIDIAN_PASSWORD") }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.token) {
    throw new MeridianError(body.message ?? `Meridian sign-in failed (${response.status})`, response.status);
  }
  // Renew ten minutes before it expires.
  session = { token: body.token, renewAt: new Date(body.expires_at).getTime() - 10 * 60 * 1000 };
  return session.token;
}

async function call<T>(method: string, path: string, body?: unknown,
                      { asKey = false, retried = false } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${base()}${path}`, {
      method, cache: "no-store",
      headers: { authorization: `Bearer ${asKey ? setting("MERIDIAN_KEY") : await token()}`,
                 "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new MeridianError("Meridian could not be reached.");
  }
  if (response.status === 401 && !asKey && !retried) {   // the account's token was refused: sign in again
    session = null;
    return call<T>(method, path, body, { retried: true });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new MeridianError(data.message ?? `Meridian answered ${response.status}`, response.status);
  return data as T;
}

// ── tables ────────────────────────────────────────────────────────────────────────────────────

export async function rows<T>(table: string): Promise<T[]> {
  return (await call<{ items: T[] }>("GET", `/api/create/tables/${encodeURIComponent(table)}/rows`)).items ?? [];
}

export async function saveRow(table: string, row: Record<string, unknown>): Promise<void> {
  await call("PUT", `/api/create/tables/${encodeURIComponent(table)}/rows`, row);
}

export async function columns(table: string): Promise<Column[]> {
  const { items } = await call<{ items: { name: string; columns: Column[] }[] }>("GET", "/api/create/tables");
  return items.find((t) => t.name === table)?.columns ?? [];
}

// ── agents ────────────────────────────────────────────────────────────────────────────────────

/** The agents this app runs — and the only ones its run routes will pass through. */
export const AGENTS = new Set(["jd-generator", "candidate-sourcing", "candidate-scoring", "candidate-outreach"]);

/**
 * Start a published agent. It answers when it finishes or first waits for an approval — which can
 * be minutes (one model call stalled for four, 15 Oct 2026). So the caller chooses `runId`: the run
 * is `<agent>-<runId>`, and the page reads it with `readRun` while this request is still open.
 */
export async function startRun(agent: string, inputs: Record<string, unknown>, runId?: string): Promise<Run> {
  const started = await call<Run & { status: string }>(
    "POST", `/api/agents/${encodeURIComponent(agent)}/runs`,
    { inputs, ...(runId ? { run_id: runId } : {}) }, { asKey: true });
  // Finished in one go: what it returned is already here. Otherwise read it, for what it waits on.
  return ["completed", "failed", "hitl_rejected"].includes(started.status)
    ? { ...started, waiting: [] }
    : readRun(agent, started.activity_id);
}

export async function readRun(agent: string, activityId: string): Promise<Run> {
  return call<Run>("GET", `/api/agents/${encodeURIComponent(agent)}/runs/${encodeURIComponent(activityId)}`,
                   undefined, { asKey: true });
}
