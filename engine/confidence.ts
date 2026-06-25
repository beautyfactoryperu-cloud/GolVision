import type { ConfidenceLevel } from "@/types";
import { confidenceScore } from "@/types";

export interface ConfidenceInput {
  readonly rankingGap: number;
  readonly formGap: number;
  readonly injuryPenalty: number;
  readonly dataCompleteness: number;
}

export function calculateConfidence(input: ConfidenceInput): {
  score: ReturnType<typeof confidenceScore>;
  level: ConfidenceLevel;
} {
  const raw =
    55 +
    Math.min(input.rankingGap * 2, 20) +
    Math.min(input.formGap * 3, 15) -
    input.injuryPenalty * 5 +
    input.dataCompleteness * 10;

  const score = confidenceScore(Math.max(0, Math.min(100, Math.round(raw))));

  let level: ConfidenceLevel;
  if (score >= 80) level = "very_high";
  else if (score >= 65) level = "high";
  else if (score >= 45) level = "medium";
  else level = "low";

  return { score, level };
}

export function formToScore(form: readonly ("W" | "D" | "L")[]): number {
  return form.reduce((acc, result) => {
    if (result === "W") return acc + 3;
    if (result === "D") return acc + 1;
    return acc;
  }, 0);
}
