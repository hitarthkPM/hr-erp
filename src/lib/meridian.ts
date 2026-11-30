import "server-only";

import { importPKCS8, SignJWT } from "jose";

import type { Column, Run } from "@/lib/types";

/**
 * The ONLY code that talks to Meridian. Everything goes to one address — the console
 * (`MERIDIAN_URL`). Moving to production is changing that URL.
 *
 * Two credentials, on purpose (13 Oct 2026):
 * - **Agents run as this app's own calling system, "HR ERP"**, so every run reads "HR ERP" and it can
 *   start and read runs — nothing else. ⚠️ Since 21 Nov 2026 a system proves itself with a KEY PAIR
 *   (the `usk_` key is gone): this signs a short token for every call with its PRIVATE key
 *   (`MERIDIAN_PRIVATE_KEY`); Meridian holds only the public half, added under the agent's Invoke →
 *   Callers → Add a system, which also gives the Client ID (`MERIDIAN_CLIENT_ID`).
 * - **Tables still go as the shared ERP account** (`MERIDIAN_EMAIL`/`_PASSWORD`), whose token is
 *   fetched once and reused until shortly before it expires: a system's token does not open tables.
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

/**
 * The private key as PEM, however it was pasted into a host's settings (30 Nov 2026: Vercel kept the
 * .env file's surrounding quotes, and every call failed): quotes, `\\n` for line breaks, real line
 * breaks or one long line — only the base64 between the markers counts, re-wrapped at 64.
 */
function pem(value: string): string {
  const body = value.replace(/\\n/g, "\n").replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "")
    .replace(/["'\s]/g, "");
  return `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g)?.join("\n") ?? ""}\n-----END PRIVATE KEY-----\n`;
}

let privateKey: Promise<CryptoKey> | null = null;

/**
 * This app's token for ONE call, as Meridian's Invoke page → Sign a token shows: `iss` = `sub` = the
 * Client ID, `aud` = the console's own address (its `MERIDIAN_URL`), `iat` and `exp` from one clock
 * reading — Meridian refuses a token that lives longer than 300 s. ES256, the key Meridian's
 * "Generate a key pair" makes.
 */
async function systemToken(): Promise<string> {
  privateKey ??= importPKCS8(pem(setting("MERIDIAN_PRIVATE_KEY")), "ES256").catch(() => {
    privateKey = null;
    throw new MeridianError("MERIDIAN_PRIVATE_KEY could not be read as a private key (PKCS#8, EC P-256).");
  });
  const id = setting("MERIDIAN_CLIENT_ID");
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256" })
    .setIssuer(id).setSubject(id).setAudience(base())
    .setIssuedAt(now).setExpirationTime(now + 300)
    .sign(await privateKey);
}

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
                      { asSystem = false, retried = false } = {}): Promise<T> {
  // Signed before the try: a key that cannot be read is said as that, never as "could not be reached".
  const bearer = asSystem ? await systemToken() : await token();
  let response: Response;
  try {
    response = await fetch(`${base()}${path}`, {
      method, cache: "no-store",
      headers: { authorization: `Bearer ${bearer}`,
                 "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new MeridianError("Meridian could not be reached.");
  }
  if (response.status === 401 && !asSystem && !retried) {   // the account's token was refused: sign in again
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
    { inputs, ...(runId ? { run_id: runId } : {}) }, { asSystem: true });
  // Finished in one go: what it returned is already here. Otherwise read it, for what it waits on.
  return ["completed", "failed", "hitl_rejected"].includes(started.status)
    ? { ...started, waiting: [] }
    : readRun(agent, started.activity_id);
}

export async function readRun(agent: string, activityId: string): Promise<Run> {
  return call<Run>("GET", `/api/agents/${encodeURIComponent(agent)}/runs/${encodeURIComponent(activityId)}`,
                   undefined, { asSystem: true });
}
