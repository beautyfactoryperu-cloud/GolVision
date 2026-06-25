import type { RegisterPredictionErrorInput } from "@/types";
import {
  isoDateTime,
  matchId,
  predictionErrorId,
  predictionId,
} from "@/types";

const NOW = isoDateTime("2026-05-28T12:00:00.000Z");

export const SEED_PREDICTION_ERRORS: readonly RegisterPredictionErrorInput[] = [
  {
    matchId: matchId("match-eng-gha"),
    matchLabel: "Inglaterra vs Ghana",
    predictionId: predictionId("pred-eng-gha"),
    predictedOutcome: "home_win",
    predictedScore: { home: 3, away: 0 },
    actualOutcome: "draw",
    actualScore: { home: 1, away: 1 },
    errorReason:
      "Se sobreestimó el ataque inglés y se subestimó el bloque bajo de Ghana.",
    category: "overestimated_goals",
    failureType: "underestimated_low_block",
    lessonLearned:
      "Ante bloques bajos bien organizados, reducir proyección de goles del favorito aunque domine posesión.",
    recommendedAdjustment:
      "Penalizar picks de más de 2.5 goles cuando el underdog tenga defensa >= 7/10.",
  },
  {
    matchId: matchId("match-cro-pan"),
    matchLabel: "Croacia vs Panamá",
    predictionId: predictionId("pred-cro-pan"),
    predictedOutcome: "home_win",
    predictedScore: { home: 2, away: 0 },
    actualOutcome: "home_win",
    actualScore: { home: 1, away: 0 },
    errorReason:
      "Se sobreestimó la necesidad ofensiva de Croacia; el partido terminó cerrado.",
    category: "overestimated_goals",
    failureType: "tight_match_missed",
    lessonLearned:
      "Cuando el favorito ya controla el grupo, puede administrar resultado sin buscar goleada.",
    recommendedAdjustment:
      "Priorizar menos de 2.5 goles sobre mercados de goleada cuando el favorito no necesita margen amplio.",
  },
  {
    matchId: matchId("match-col-cgo"),
    matchLabel: "Colombia vs Congo",
    predictionId: predictionId("pred-col-cgo"),
    predictedOutcome: "home_win",
    predictedScore: { home: 3, away: 1 },
    actualOutcome: "home_win",
    actualScore: { home: 1, away: 0 },
    errorReason:
      "Se acertó el ganador, pero se sobreestimó el volumen de goles del partido.",
    category: "overestimated_goals",
    failureType: "overestimated_goal_volume",
    lessonLearned:
      "Acertar ganador no implica acertar mercado de goles; separar predicción de resultado y de volumen.",
    recommendedAdjustment:
      "Recomendar menos de 4.5 goles antes que hándicaps agresivos cuando el favorito no necesita goleada.",
  },
] as const;

export const SEED_RECORDED_AT = NOW;
