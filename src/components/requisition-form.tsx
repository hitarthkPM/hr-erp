"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveRequisition } from "@/app/actions";
import type { Column, Requisition } from "@/lib/types";

const INPUT = "w-full rounded-md border border-line bg-card px-3 py-2 text-sm outline-none focus:border-brand";

/** A requisition's details — new or existing. Choices come from the table's own columns. */
export function RequisitionForm({ initial, columns, isNew = false, onSaved }: {
  initial: Requisition; columns: Column[]; isNew?: boolean; onSaved?: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Requisition>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const options = (name: string) => columns.find((c) => c.name === name)?.options ?? [];
  const set = (key: keyof Requisition, value: unknown) => setForm((f) => ({ ...f, [key]: value }));
  const licences = form.mandatory_licence_terms ?? [];

  function submit(event: React.FormEvent) {
    event.preventDefault();
    start(async () => {
      const result = await saveRequisition({ ...form, jd_status: form.jd_status ?? "none" });
      if (!result.ok) { setError(result.error); return; }
      setError(null);
      if (isNew) router.push(`/requisitions/${encodeURIComponent(form.requisition_id)}`);
      else { router.refresh(); onSaved?.(); }
    });
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-x-5 gap-y-4">
      <Field label="Requisition ID">
        <input className={INPUT} value={form.requisition_id} disabled={!isNew} required
               onChange={(e) => set("requisition_id", e.target.value.trim().toUpperCase())} placeholder="REQ-105" />
      </Field>
      <Field label="Role title">
        <input className={INPUT} value={form.role_title ?? ""} required onChange={(e) => set("role_title", e.target.value)} />
      </Field>
      <Field label="Department">
        <input className={INPUT} value={form.department ?? ""} onChange={(e) => set("department", e.target.value)} />
      </Field>
      <Field label="Location">
        <input className={INPUT} value={form.location ?? ""} onChange={(e) => set("location", e.target.value)} />
      </Field>
      <Field label="Seniority">
        <select className={INPUT} value={form.seniority ?? ""} onChange={(e) => set("seniority", e.target.value || null)}>
          <option value="">—</option>
          {options("seniority").map((o) => <option key={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Minimum years">
        <input className={INPUT} type="number" min={0} value={form.min_years ?? ""}
               onChange={(e) => set("min_years", e.target.value === "" ? null : Number(e.target.value))} />
      </Field>
      <Field label="Hiring manager">
        <input className={INPUT} value={form.hiring_manager ?? ""} onChange={(e) => set("hiring_manager", e.target.value)} />
      </Field>
      <Field label="Aircraft types">
        <input className={INPUT} value={form.aircraft_types ?? ""} onChange={(e) => set("aircraft_types", e.target.value)} />
      </Field>
      <Field label="Mandatory licences" wide group>
        <div className="flex flex-wrap gap-2">
          {options("mandatory_licence_terms").map((o) => {
            const on = licences.includes(o);
            return (
              <button key={o} type="button"
                      onClick={() => set("mandatory_licence_terms", on ? licences.filter((l) => l !== o) : [...licences, o])}
                      className={`rounded-full border px-3 py-1 text-xs ${on ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:border-faint"}`}>
                {o}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="KPIs" wide>
        <textarea className={`${INPUT} min-h-24`} value={form.kpis ?? ""} onChange={(e) => set("kpis", e.target.value)} />
      </Field>
      <div className="col-span-2 flex items-center gap-3">
        <button type="submit" disabled={saving}
                className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60">
          {saving ? "Saving…" : isNew ? "Create requisition" : "Save"}
        </button>
        {error && <span className="text-sm text-fail">{error}</span>}
      </div>
    </form>
  );
}

/** A labelled field. A `group` of buttons is a `div`, not a `label` — a label would forward its
 *  click to the first button inside it. */
function Field({ label, wide = false, group = false, children }: {
  label: string; wide?: boolean; group?: boolean; children: React.ReactNode;
}) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={`flex flex-col gap-1.5 ${wide ? "col-span-2" : ""}`} role={group ? "group" : undefined}
         aria-label={group ? label : undefined}>
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </Tag>
  );
}
