import type {
  ConfidenceLevel,
  MatchAnalysisResult,
  MatchEvalFactors,
  MatchWithTeams,
  ValueAssessment,
} from "@/types";
import { TACTICAL_PROFILE_LABELS } from "@/types";
import { confidenceScore, isoDateTime } from "@/types";
import {
  evaluateMatchFactors,
  teamPower,
} from "./factors";
import {
  applyMemoryToConfidence,
  applyMemoryToPicks,
  applyMemoryToProbabilities,
  deriveMemoryContext,
} from "./memoryAdjustments";
import {
  computeProbabilities,
  deriveOutcome,
  deriveScore,
  generatePicks,
} from "./picks";
import { enrichPicksWithValue } from "./valueCalculator";

const MODEL_VERSION = "v0.4.0-rules+memory+value";

export function analyzeMatch(matchWithTeams: MatchWithTeams): MatchAnalysisResult {
  const { match, homeTeam, awayTeam } = matchWithTeams;

  const factors = evaluateMatchFactors(matchWithTeams);
  const memoryContext = deriveMemoryContext(matchWithTeams, factors);

  const baseProbability = computeProbabilities(factors);
  const estimatedProbability = applyMemoryToProbabilities(
    baseProbability,
    memoryContext,
  );

  const predictedOutcome = deriveOutcome(estimatedProbability);
  const predictedScore = deriveScore(predictedOutcome, factors);

  const { score: baseConfidence } = computeConfidence(
    factors,
    estimatedProbability,
  );

  const adjustedScore = applyMemoryToConfidence(baseConfidence, memoryContext);
  const confidenceLevel = scoreToLevel(adjustedScore);

  const rawPicks = generatePicks(
    matchWithTeams,
    factors,
    estimatedProbability,
  );

  const picks = applyMemoryToPicks(rawPicks, memoryContext, matchWithTeams);

  const valuedPicks = enrichPicksWithValue(match.id, picks, factors);

  const memoryAdjustments = memoryContext.matchAdjustments;

  const shortExplanation = buildShortExplanation(
    homeTeam.name,
    awayTeam.name,
    predictedOutcome,
    predictedScore,
    confidenceLevel,
    factors,
    memoryAdjustments.length > 0,
  );

  const deepExplanation = buildDeepExplanation(
    matchWithTeams,
    factors,
    estimatedProbability,
    predictedOutcome,
    picks.conservativePick.label,
    memoryAdjustments,
    valuedPicks.conservativePick.value,
  );

  return {
    matchId: match.id,
    factors,
    ...valuedPicks,
    estimatedProbability,
    predictedOutcome,
    predictedScore,
    confidence: confidenceScore(adjustedScore),
    confidenceLevel,
    shortExplanation,
    deepExplanation,
    memoryAdjustments,
    modelVersion: MODEL_VERSION,
    analyzedAt: isoDateTime(new Date().toISOString()),
  };
}

function computeConfidence(
  factors: MatchEvalFactors,
  probs: { homeWin: number; draw: number; awayWin: number },
): { score: number; level: ConfidenceLevel } {
  const powerGap = Math.abs(teamPower(factors.home) - teamPower(factors.away));
  const maxProb = Math.max(probs.homeWin, probs.draw, probs.awayWin);
  const rotationPenalty =
    (factors.home.rotationRisk + factors.away.rotationRisk) * 1.5;
  const tightPenalty = factors.tightMatchRisk * 2;
  const lowBlockPenalty = factors.lowBlockRisk * 1.5;

  let score =
    40 +
    powerGap * 4 +
    (maxProb - 0.33) * 80 -
    rotationPenalty -
    tightPenalty -
    lowBlockPenalty;

  score = Math.max(25, Math.min(92, Math.round(score)));

  return { score, level: scoreToLevel(score) };
}

function scoreToLevel(score: number): ConfidenceLevel {
  if (score >= 80) return "very_high";
  if (score >= 65) return "high";
  if (score >= 45) return "medium";
  return "low";
}

function buildShortExplanation(
  homeName: string,
  awayName: string,
  outcome: MatchAnalysisResult["predictedOutcome"],
  score: { home: number; away: number },
  level: ConfidenceLevel,
  factors: MatchEvalFactors,
  hasMemoryAdjustments: boolean,
): string {
  const outcomeText =
    outcome === "home_win"
      ? `victoria de ${homeName}`
      : outcome === "away_win"
        ? `victoria de ${awayName}`
        : "empate";

  const confText =
    level === "very_high" || level === "high"
      ? "alta"
      : level === "medium"
        ? "media"
        : "baja";

  const memoryNote = hasMemoryAdjustments
    ? " Ajustado por memoria."
    : "";

  return `Proyección: ${outcomeText} (${score.home}-${score.away}). Goles esperados: ${factors.goalExpectation}. Confianza ${confText}.${memoryNote}`;
}

function buildDeepExplanation(
  match: MatchWithTeams,
  factors: MatchEvalFactors,
  probs: { homeWin: number; draw: number; awayWin: number },
  outcome: MatchAnalysisResult["predictedOutcome"],
  conservativeLabel: string,
  memoryAdjustments: readonly string[],
  conservativeValue: ValueAssessment,
): string {
  const { homeTeam, awayTeam } = match;
  const h = factors.home;
  const a = factors.away;

  const lines = [
    `Análisis ${MODEL_VERSION} — ${homeTeam.name} vs ${awayTeam.name} (Grupo ${match.match.group}, Jornada ${match.match.matchday}).`,
    "",
    `LOCAL (${homeTeam.name}): ${h.groupPoints} pts, motivación ${h.motivation}/10${h.needsWin ? ", necesita ganar" : ""}${h.drawSufficient ? ", le sirve empatar" : ""}. Perfil: ${TACTICAL_PROFILE_LABELS[factors.homeTacticalProfile]}. Ofensiva ${h.offensiveStrength}/10, defensiva ${h.defensiveStrength}/10.`,
    "",
    `VISITANTE (${awayTeam.name}): ${a.groupPoints} pts, motivación ${a.motivation}/10${a.needsWin ? ", necesita ganar" : ""}${a.drawSufficient ? ", le sirve empatar" : ""}. Perfil: ${TACTICAL_PROFILE_LABELS[factors.awayTacticalProfile]}. Ofensiva ${a.offensiveStrength}/10, defensiva ${a.defensiveStrength}/10.`,
    "",
    `Expectativa de goles: ${factors.goalExpectation}. Riesgo bloque bajo: ${factors.lowBlockRisk}/10. Riesgo partido cerrado: ${factors.tightMatchRisk}/10.`,
    `Probabilidades: local ${Math.round(probs.homeWin * 100)}%, empate ${Math.round(probs.draw * 100)}%, visitante ${Math.round(probs.awayWin * 100)}%.`,
    "",
    `Resultado más probable: ${outcome === "home_win" ? homeTeam.name : outcome === "away_win" ? awayTeam.name : "empate"}. Pick conservador: ${conservativeLabel}.`,
    `Valor conservador: cuota ${conservativeValue.mockOdds} · justa ${conservativeValue.fairOdds} · edge ${(conservativeValue.edge * 100).toFixed(1)}% · ${conservativeValue.classification}.`,
  ];

  if (memoryAdjustments.length > 0) {
    lines.push("", "Ajustes por memoria de errores:");
    for (const note of memoryAdjustments) {
      lines.push(`· ${note}`);
    }
  }

  return lines.join("\n");
}

export { MODEL_VERSION };
