import Link from "next/link";
import { notFound } from "next/navigation";

import { DetailsCard } from "@/components/details-card";
import { Stepper } from "@/components/stepper";
import { columns, rows } from "@/lib/meridian";
import type { Candidate, Requisition } from "@/lib/types";

export const dynamic = "force-dynamic";

/** One requisition: its details, then the hiring flow step by step. */
export default async function RequisitionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [requisitions, allCandidates, cols] = await Promise.all([
    rows<Requisition>("Requisitions"), rows<Candidate>("Candidates"), columns("Requisitions").catch(() => []),
  ]);
  const requisition = requisitions.find((r) => r.requisition_id === decodeURIComponent(id));
  if (!requisition) notFound();
  const candidates = allCandidates.filter((c) => c.requisition_id === requisition.requisition_id);

  return (
    <>
      <Link href="/" className="text-sm text-brand hover:underline">← Job requisitions</Link>
      <div className="mt-2 mb-6">
        <p className="text-sm text-muted">{requisition.requisition_id}</p>
        <h1 className="text-2xl font-semibold">{requisition.role_title}</h1>
        <p className="mt-1 text-sm text-muted">{[requisition.location, requisition.department].filter(Boolean).join(" · ")}</p>
      </div>
      <DetailsCard requisition={requisition} columns={cols} />
      <h2 className="mb-4 text-lg font-semibold">Hiring flow</h2>
      <Stepper requisition={requisition} candidates={candidates} />
    </>
  );
}
