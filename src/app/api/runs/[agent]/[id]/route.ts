import { AGENTS, MeridianError, readRun } from "@/lib/meridian";

/** `GET /api/runs/{agent}/{id}` — how one run is going, for the step watching it (`use-step.ts`). */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ agent: string; id: string }> }) {
  const { agent, id } = await params;
  if (!AGENTS.has(agent)) return Response.json({ message: `${agent} is not one of this app's agents.` }, { status: 404 });
  try {
    return Response.json(await readRun(agent, id));
  } catch (error) {
    const status = error instanceof MeridianError && error.status ? error.status : 502;
    return Response.json({ message: error instanceof MeridianError ? error.message : "Meridian could not be reached." },
                         { status });
  }
}
