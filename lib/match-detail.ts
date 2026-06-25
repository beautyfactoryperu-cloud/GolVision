/**
 * Server-side data-loading for the individual match detail page.
 * Returns all analysis + intelligence data for a given matchId string.
 */
import type { MatchAnalysisWithMatch } from "@/types";
import type { PredictionExplanation } from "@/src/intelligence/types";
import { matchId as mkMatchId } from "@/types";
import { enrichMatch, getMatchById } from "@/lib/matches";
import { getAnalysisForMatch } from "@/lib/analysis";
import { buildExplanationFromAnalysis } from "@/src/intelligence/adapter/IntelligenceAdapter";
import { getLatestErrors } from "@/src/memory/predictionErrorsStore";

export interface MatchDetailData {
  readonly analysis: MatchAnalysisWithMatch;
  readonly explanation: PredictionExplanation;
}

export function getMatchDetail(id: string): MatchDetailData | null {
  const mid = mkMatchId(id);
  const match = getMatchById(mid);
  if (!match) return null;

  const enriched = enrichMatch(match);
  if (!enriched) return null;

  const analysis = getAnalysisForMatch(enriched);
  const errors   = getLatestErrors(10);
  const explanation = buildExplanationFromAnalysis(analysis, { predictionErrors: errors });

  return { analysis, explanation };
}
