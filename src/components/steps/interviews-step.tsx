"use client";

import { useState } from "react";

import { PeopleList, returnedRows, Score, type Person } from "@/components/results";
import { RunButton, StepCard } from "@/components/step-card";
import type { StepProps } from "@/components/stepper";
import { useStep } from "@/components/use-step";
import type { Candidate } from "@/lib/types";

const ZONES = ["Asia/Dubai", "Asia/Kolkata", "Europe/London", "UTC"];
const INPUT = "rounded-md border border-line bg-card px-2.5 py-1.5 text-sm outline-none focus:border-brand";

function tomorrow(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function plusMinutes(date: string, time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
  return `${date}T${hh}:${String(total % 60).padStart(2, "0")}:00`;
}

/** 4 · Interviews — pick candidates; Candidate Outreach drafts a message for each, a person
 *  approves it in Meridian, and the interview invite goes out. */
export function InterviewsStep({ requisition, candidates, refresh }: StepProps) {
  const id = requisition.requisition_id;
  const step = useStep(`${id}:outreach`, "candidate-outreach", refresh);
  const [picked, setPicked] = useState<string[]>([]);
  const [date, setDate] = useState(tomorrow);
  const [time, setTime] = useState("10:00");
  const [zone, setZone] = useState(ZONES[0]);

  // ⚠️ Not only `scored` (15 Oct 2026): Outreach leaves a candidate `invite failed` when the
  // calendar refuses, and `awaiting approval` when the message is rejected — and listing `scored`
  // alone made both vanish, so a failed run looked like nothing had happened. They can be invited again.
  const pickable: Candidate[] = candidates
    .filter((c) => c.status === "scored" || c.status === "invite failed" || c.status === "awaiting approval")
    .sort((a, b) => Number(b.fitment_score ?? 0) - Number(a.fitment_score ?? 0));
  const invited = candidates.filter((c) => c.status === "invited");
  const busy = step.phase === "running" || step.phase === "waiting";

  // What a finished run actually did. A rejected message leaves no row; a refused invite a row with
  // no Meet link. A run that sent nothing is not "done".
  const returned = returnedRows(step.run?.returns);
  const notSent = returned.filter((r) => !r.hangout_link).map((r) => String(r.full_name ?? "a candidate"));
  const sentNone = step.phase === "done" && returned.length === notSent.length;
  const outcome = step.phase !== "done" ? undefined
    : returned.length === 0 ? "Not sent — the message was rejected in Meridian."
    : notSent.length > 0 ? `Not sent — the calendar refused the invite for ${notSent.join(", ")}.` : undefined;
  const phase = sentNone ? "failed" : step.phase !== "idle" ? step.phase : invited.length > 0 ? "done" : "idle";
  const toggle = (url: string) => setPicked((p) => (p.includes(url) ? p.filter((u) => u !== url) : [...p, url]));

  function send() {
    step.start({
      requisition_id: id,
      candidates: pickable.filter((c) => picked.includes(c.profile_url)),
      interview_start: `${date}T${time}:00`,
      interview_end: plusMinutes(date, time, 45),
      time_zone: zone,
    });
    setPicked([]);
  }

  const sentNow = returned.filter((r) => r.hangout_link);
  const invites: Person[] = (sentNow.length > 0
    ? sentNow.map((r) => ({ name: r.full_name, score: r.fitment_score, link: r.hangout_link }))
    : invited.map((c) => ({ name: c.full_name, score: c.fitment_score, link: c.meet_link }))
  ).map((r, i) => ({
    key: `${r.name}-${i}`, name: String(r.name ?? "—"),
    facts: [{ label: "Fitment", value: <Score value={r.score as number} /> },
            { label: "Interview", value: r.link
                ? <a href={String(r.link)} target="_blank" rel="noreferrer" className="text-brand hover:underline">{String(r.link).replace(/^https?:\/\//, "")}</a>
                : "invite not sent" }],
    badge: r.link ? { text: "Invited", good: true } : undefined,
  }));

  return (
    <StepCard number={4} title="Interviews" agent="Candidate Outreach" phase={phase} run={step.run}
              error={step.error ?? (sentNone ? outcome : undefined)} stale={step.stale} last
              description="Choose who to interview; each message is approved in Meridian before the invite goes out."
              action={<RunButton label={picked.length ? `Invite ${picked.length}` : "Invite"} busy={busy}
                                 disabled={picked.length === 0} onClick={send} />}>
      {pickable.length > 0 && !busy && (
        <div className="mb-5 space-y-3">
          <p className="text-xs font-medium text-muted uppercase">Choose who to invite</p>
          <ul className="divide-y divide-line rounded-md border border-line">
            {pickable.map((c) => (
              <li key={c.profile_url}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-page">
                  <input type="checkbox" checked={picked.includes(c.profile_url)} onChange={() => toggle(c.profile_url)}
                         className="h-4 w-4 accent-[var(--color-brand)]" />
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">{c.full_name}</span>
                    <span className="text-muted"> · {c.current_title ?? "—"}</span>
                  </span>
                  {c.status !== "scored" && (
                    <span className="rounded-full bg-fail-soft px-2.5 py-0.5 text-xs font-medium text-fail">
                      {c.status === "invite failed" ? "Invite failed" : "Not sent"}
                    </span>
                  )}
                  <Score value={c.fitment_score} />
                  {c.meets_requirements
                    ? <span className="rounded-full bg-done-soft px-2.5 py-0.5 text-xs font-medium text-done">Meets</span>
                    : <span className="rounded-full bg-page px-2.5 py-0.5 text-xs font-medium text-muted">Does not meet</span>}
                </label>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            Interview on
            <input type="date" className={INPUT} value={date} onChange={(e) => setDate(e.target.value)} />
            at <input type="time" className={INPUT} value={time} onChange={(e) => setTime(e.target.value)} />
            <select className={INPUT} value={zone} onChange={(e) => setZone(e.target.value)}>
              {ZONES.map((z) => <option key={z}>{z}</option>)}
            </select>
            for 45 minutes
          </div>
        </div>
      )}
      {outcome && !sentNone && <p className="mb-3 rounded-md bg-fail-soft px-3 py-2 text-sm text-fail">{outcome}</p>}
      {pickable.length === 0 && invites.length === 0 && phase === "idle"
        ? <p className="text-sm text-muted">Available once candidates are scored.</p>
        : invites.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted uppercase">Invited</p>
            <PeopleList people={invites} empty="" />
          </div>
        )}
    </StepCard>
  );
}
