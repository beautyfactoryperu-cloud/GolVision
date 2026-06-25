/**
 * Server-side helper: builds a PredictionExplanation from the featured
 * analysis + prediction error memory. Called once per page render.
 */
import type { PredictionExplanation } from "@/src/intelligence/types";
import { buildExplanationFromAnalysis } from "@/src/intelligence/adapter/IntelligenceAdapter";
import { getFeaturedAnalysis } from "./analysis";
import { getLatestErrors } from "@/src/memory/predictionErrorsStore";

export function getIntelligenceExplanation(): PredictionExplanation | null {
  const analysis = getFeaturedAnalysis();
  if (!analysis) return null;

  const errors = getLatestErrors(10);

  return buildExplanationFromAnalysis(analysis, { predictionErrors: errors });
}
