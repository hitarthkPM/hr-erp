import Link from "next/link";
import { Plus } from "lucide-react";

import { MeridianError, rows } from "@/lib/meridian";
import type { Requisition } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Where an HR executive lands: every job requisition. */
export default async function Requisitions() {
  let requisitions: Requisition[] = [];
  let problem: string | null = null;
  try {
    requisitions = (await rows<Requisition>("Requisitions"))
      .sort((a, b) => a.requisition_id.localeCompare(b.requisition_id));
  } catch (error) {
    problem = error instanceof MeridianError ? error.message : "Meridian could not be read.";
  }

  return (
    <>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Job requisitions</h1>
          <p className="mt-1 text-sm text-muted">Open a requisition to write its job description, find, score and invite candidates.</p>
        </div>
        <Link href="/requisitions/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-dark">
          <Plus size={16} /> New requisition
        </Link>
      </div>

      {problem ? (
        <p className="rounded-lg border border-fail/20 bg-fail-soft px-4 py-3 text-sm text-fail">{problem}</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-page/60 text-xs text-muted uppercase">
              <tr>
                {["ID", "Role", "Location", "Seniority", "Job description"].map((h) => (
                  <th key={h} className="px-4 py-2.5 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requisitions.map((r) => (
                <tr key={r.requisition_id} className="border-b border-line last:border-0 hover:bg-brand-soft/40">
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/requisitions/${encodeURIComponent(r.requisition_id)}`} className="text-brand hover:underline">
                      {r.requisition_id}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{r.role_title}</td>
                  <td className="px-4 py-3 text-muted">{r.location ?? "—"}</td>
                  <td className="px-4 py-3 text-muted">{r.seniority ?? "—"}</td>
                  <td className="px-4 py-3">
                    {r.jd_status === "approved"
                      ? <span className="rounded-full bg-done-soft px-2.5 py-0.5 text-xs font-medium text-done">Approved</span>
                      : <span className="rounded-full bg-page px-2.5 py-0.5 text-xs font-medium text-muted">Not written</span>}
                  </td>
                </tr>
              ))}
              {requisitions.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No requisitions yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
