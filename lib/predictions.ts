import type { ConfidenceLevel, Prediction, PredictionWithMatch } from "@/types";
import { isoDateTime, predictionId } from "@/types";
import { analyzeMatch } from "@/src/engine/analyzeMatch";
import { getAllMatchesWithTeams } from "./matches";

/** Adapta el resultado del motor v0.2 al tipo Prediction legacy. */
function toPrediction(
  analysis: ReturnType<typeof analyzeMatch>,
  matchWithTeams: Parameters<typeof analyzeMatch>[0],
): Prediction {
  const { match } = matchWithTeams;

  return {
    id: predictionId(`pred-${match.id}`),
    matchId: match.id,
    predictedOutcome: analysis.predictedOutcome,
    predictedScore: analysis.predictedScore,
    confidence: analysis.confidence,
    confidenceLevel: analysis.confidenceLevel,
    homeWinProbability: analysis.estimatedProbability.homeWin,
    drawProbability: analysis.estimatedProbability.draw,
    awayWinProbability: analysis.estimatedProbability.awayWin,
    reasoning: [
      analysis.shortExplanation,
      ...analysis.deepExplanation.split("\n").filter(Boolean).slice(0, 3),
    ],
    modelVersion: analysis.modelVersion,
    isActive: match.status === "scheduled" || match.status === "live",
    createdAt: isoDateTime(new Date().toISOString()),
    expiresAt: match.status === "scheduled" ? match.scheduledAt : null,
  };
}

export function getActivePredictions(): PredictionWithMatch[] {
  return getAllMatchesWithTeams()
    .map((matchWithTeams) => {
      const analysis = analyzeMatch(matchWithTeams);
      const prediction = toPrediction(analysis, matchWithTeams);
      return { ...prediction, match: matchWithTeams };
    })
    .filter((prediction) => prediction.isActive);
}

export function getPredictionForMatch(
  matchId: Prediction["matchId"],
): PredictionWithMatch | undefined {
  return getActivePredictions().find(
    (prediction) => prediction.matchId === matchId,
  );
}

export function getConfidenceLevelLabel(level: ConfidenceLevel): string {
  const labels: Record<ConfidenceLevel, string> = {
    low: "Baja",
    medium: "Media",
    high: "Alta",
    very_high: "Muy alta",
  };
  return labels[level];
}
