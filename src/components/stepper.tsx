"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { InterviewsStep } from "@/components/steps/interviews-step";
import { JdStep } from "@/components/steps/jd-step";
import { ScoringStep } from "@/components/steps/scoring-step";
import { SourcingStep } from "@/components/steps/sourcing-step";
import type { Candidate, Requisition } from "@/lib/types";

export interface StepProps {
  requisition: Requisition;
  candidates: Candidate[];
  /** A step finished: re-read the requisition and its candidates. */
  refresh: () => void;
}

/** The hiring flow for one requisition, top to bottom — each step one agent, run when ready. */
export function Stepper({ requisition, candidates }: Omit<StepProps, "refresh">) {
  const router = useRouter();
  const refresh = useCallback(() => router.refresh(), [router]);
  const props = { requisition, candidates, refresh };
  return (
    <ol>
      <JdStep {...props} />
      <SourcingStep {...props} />
      <ScoringStep {...props} />
      <InterviewsStep {...props} />
    </ol>
  );
}
