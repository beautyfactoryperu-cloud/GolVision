import {
  getLessonsLearned,
  getRecommendedAdjustments,
} from "@/src/memory/predictionErrorsStore";
import type { AnalysisPick, EstimatedProbabilities, MatchEvalFactors, MatchWithTeams } from "@/types";
import { probability } from "@/types";

export interface MemoryContext {
  readonly lowBlockRisk: boolean;
  readonly favoriteNoBlowoutNeeded: boolean;
  readonly bothNeedWin: boolean;
  readonly goalPickConfidencePenalty: number;
  readonly over15Boost: number;
  readonly matchAdjustments: readonly string[];
}

export function deriveMemoryContext(
  match: MatchWithTeams,
  factors: MatchEvalFactors,
): MemoryContext {
  const { homeTeam, awayTeam } = match;
  const rankingGap = Math.abs(homeTeam.fifaRanking - awayTeam.fifaRanking);

  const underdogFactors =
    homeTeam.fifaRanking > awayTeam.fifaRanking
      ? factors.away
      : factors.home;
  const favoriteFactors =
    homeTeam.fifaRanking <= awayTeam.fifaRanking
      ? factors.home
      : factors.away;

  const lowBlockRisk =
    factors.lowBlockRisk >= 6 ||
    factors.homeTacticalProfile === "low_block" ||
    factors.awayTacticalProfile === "low_block" ||
    (rankingGap >= 20 &&
      underdogFactors.defensiveStrength >= 6 &&
      favoriteFactors.offensiveStrength >= 6);

  const favoriteNoBlowoutNeeded =
    favoriteFactors.drawSufficient ||
    (favoriteFactors.groupPoints >= 3 && !favoriteFactors.needsWin);

  const bothNeedWin = factors.home.needsWin && factors.away.needsWin;

  const matchAdjustments: string[] = [];

  if (lowBlockRisk) {
    matchAdjustments.push(
      "Memoria: riesgo de bloque bajo detectado — reducir confianza en mercados de goles.",
    );
  }
  if (favoriteNoBlowoutNeeded) {
    matchAdjustments.push(
      "Memoria: favorito no necesita goleada — preferir menos de 4.5 sobre hándicaps agresivos.",
    );
  }
  if (bothNeedWin) {
    matchAdjustments.push(
      "Memoria: ambos necesitan ganar — subir probabilidad de más de 1.5 goles.",
    );
  }

  const goalPickConfidencePenalty = lowBlockRisk ? 0.15 : 0;
  const over15Boost = bothNeedWin ? 0.12 : 0;

  return {
    lowBlockRisk,
    favoriteNoBlowoutNeeded,
    bothNeedWin,
    goalPickConfidencePenalty,
    over15Boost,
    matchAdjustments,
  };
}

export function applyMemoryToConfidence(
  baseScore: number,
  context: MemoryContext,
): number {
  let score = baseScore;

  if (context.lowBlockRisk) {
    score -= 8;
  }
  if (context.favoriteNoBlowoutNeeded) {
    score -= 3;
  }
  if (context.bothNeedWin) {
    score += 2;
  }

  return Math.max(25, Math.min(92, Math.round(score)));
}

export function applyMemoryToProbabilities(
  probs: EstimatedProbabilities,
  context: MemoryContext,
): EstimatedProbabilities {
  if (!context.bothNeedWin) {
    return probs;
  }

  const drawReduction = 0.03;
  const winBoost = 0.015;

  return {
    homeWin: probability(Math.min(0.85, probs.homeWin + winBoost)),
    draw: probability(Math.max(0.1, probs.draw - drawReduction)),
    awayWin: probability(Math.min(0.85, probs.awayWin + winBoost)),
  };
}

export function applyMemoryToPicks(
  picks: {
    conservativePick: AnalysisPick;
    valuePick: AnalysisPick;
    aggressivePick: AnalysisPick;
    picksToAvoid: AnalysisPick[];
  },
  context: MemoryContext,
  match: MatchWithTeams,
): {
  conservativePick: AnalysisPick;
  valuePick: AnalysisPick;
  aggressivePick: AnalysisPick;
  picksToAvoid: AnalysisPick[];
} {
  let { conservativePick, valuePick, aggressivePick, picksToAvoid } = picks;
  const avoids = [...picksToAvoid];

  if (context.lowBlockRisk) {
    if (
      aggressivePick.market === "over_under_2_5" &&
      aggressivePick.selection === "over_2_5"
    ) {
      aggressivePick = {
        market: "over_under_2_5",
        selection: "under_2_5",
        label: "Menos de 2.5 goles",
        estimatedProbability: probability(
          Math.max(
            0.45,
            aggressivePick.estimatedProbability - context.goalPickConfidencePenalty,
          ),
        ),
        rationale:
          "Memoria (Inglaterra-Ghana): bloque bajo posible — bajar confianza en mercados de goles altos.",
      };
    }

    avoids.push({
      market: "over_under_2_5",
      selection: "over_2_5",
      label: "Más de 2.5 goles",
      estimatedProbability: probability(0.38),
      rationale:
        "Historial de errores: sobreestimar ataque vs bloque bajo produce fallos en over goles.",
    });
  }

  if (context.favoriteNoBlowoutNeeded) {
    conservativePick = {
      market: "over_under_4_5",
      selection: "under_4_5",
      label: "Menos de 4.5 goles",
      estimatedProbability: probability(0.72),
      rationale:
        "Memoria (Croacia-Panamá, Colombia-Congo): favorito puede administrar sin buscar goleada.",
    };

    if (aggressivePick.market === "asian_handicap") {
      aggressivePick = {
        market: "match_winner",
        selection: "home_win",
        label: `Victoria de ${match.homeTeam.fifaRanking < match.awayTeam.fifaRanking ? match.homeTeam.name : match.awayTeam.name}`,
        estimatedProbability: probability(0.55),
        rationale:
          "Evitar hándicap agresivo; memoria sugiere victoria ajustada sin margen amplio.",
      };
    }
  }

  if (context.bothNeedWin) {
    valuePick = {
      market: "over_under_1_5",
      selection: "over_1_5",
      label: "Más de 1.5 goles",
      estimatedProbability: probability(
        0.62 + context.over15Boost,
      ),
      rationale:
        "Memoria: cuando ambos necesitan ganar, aumenta probabilidad de más de 1.5 goles.",
    };
  }

  return {
    conservativePick,
    valuePick,
    aggressivePick,
    picksToAvoid: avoids,
  };
}

export function getGlobalMemoryNotes(): readonly string[] {
  return [
    ...getLessonsLearned().slice(0, 3),
    ...getRecommendedAdjustments(),
  ];
}
