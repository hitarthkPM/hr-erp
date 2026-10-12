"use client";

import { useState } from "react";

import { RequisitionForm } from "@/components/requisition-form";
import type { Column, Requisition } from "@/lib/types";

/** The requisition's details — read at a glance, edited in place. */
export function DetailsCard({ requisition, columns }: { requisition: Requisition; columns: Column[] }) {
  const [editing, setEditing] = useState(false);
  const facts: [string, string | null | undefined][] = [
    ["Department", requisition.department], ["Seniority", requisition.seniority],
    ["Minimum years", requisition.min_years?.toString()], ["Hiring manager", requisition.hiring_manager],
    ["Aircraft types", requisition.aircraft_types],
    ["Mandatory licences", (requisition.mandatory_licence_terms ?? []).join(", ") || null],
  ];
  return (
    <section className="mb-8 rounded-lg border border-line bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">Details</h2>
        <button type="button" onClick={() => setEditing((e) => !e)} className="text-sm font-medium text-brand hover:underline">
          {editing ? "Cancel" : "Edit"}
        </button>
      </div>
      {editing ? (
        <RequisitionForm initial={requisition} columns={columns} onSaved={() => setEditing(false)} />
      ) : (
        <dl className="grid grid-cols-3 gap-x-6 gap-y-3 text-sm">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-0.5">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
