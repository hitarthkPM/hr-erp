"use server";

import { revalidatePath } from "next/cache";

import { MeridianError, readRun, rows, saveRow, startRun } from "@/lib/meridian";
import type { Candidate, Requisition, Run } from "@/lib/types";

/** What the screens can do. Each answers `{error}` rather than throwing, so a step can say why. */

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (error) {
    return { ok: false, error: error instanceof MeridianError ? error.message : "Something went wrong." };
  }
}

export async function saveRequisition(requisition: Requisition): Promise<Result<null>> {
  if (!requisition.requisition_id?.trim() || !requisition.role_title?.trim()) {
    return { ok: false, error: "A requisition needs an ID and a role title." };
  }
  const result = await attempt(async () => { await saveRow("Requisitions", { ...requisition }); return null; });
  revalidatePath("/");
  revalidatePath(`/requisitions/${requisition.requisition_id}`);
  return result;
}

export async function runAgent(agent: string, inputs: Record<string, unknown>): Promise<Result<Run>> {
  return attempt(() => startRun(agent, inputs));
}

export async function checkRun(agent: string, activityId: string): Promise<Result<Run>> {
  return attempt(() => readRun(agent, activityId));
}

export async function candidatesFor(requisitionId: string): Promise<Result<Candidate[]>> {
  return attempt(async () => (await rows<Candidate>("Candidates"))
    .filter((c) => c.requisition_id === requisitionId));
}
