import { AGENTS, MeridianError, startRun } from "@/lib/meridian";

/**
 * `POST /api/runs/{agent}` `{inputs, run_id}` — start one of this app's agents in Meridian.
 *
 * ⚠️ **A route, not a server action (15 Oct 2026).** A start is held until the run ends or first
 * waits — minutes, sometimes — and Next.js runs a page's server actions one at a time, so a start
 * made as one froze every other step's polling behind it. Requests to a route run side by side.
 */
export const maxDuration = 300;

export async function POST(request: Request, { params }: { params: Promise<{ agent: string }> }) {
  const { agent } = await params;
  if (!AGENTS.has(agent)) return Response.json({ message: `${agent} is not one of this app's agents.` }, { status: 404 });
  const body = await request.json().catch(() => null);
  const inputs = body && typeof body.inputs === "object" && body.inputs ? body.inputs : {};
  const runId = typeof body?.run_id === "string" ? body.run_id : undefined;
  try {
    return Response.json(await startRun(agent, inputs, runId));
  } catch (error) {
    const status = error instanceof MeridianError && error.status ? error.status : 502;
    return Response.json({ message: error instanceof MeridianError ? error.message : "Meridian could not be reached." },
                         { status });
  }
}
