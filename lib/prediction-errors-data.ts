import type { PredictionError } from "@/types";
import {
  getLatestErrors,
  getLessonsLearned,
  getRecommendedAdjustments,
} from "@/src/memory/predictionErrorsStore";

export interface PredictionErrorsData {
  readonly latestErrors: readonly PredictionError[];
  readonly lessonsLearned: readonly string[];
  readonly recommendedAdjustments: readonly string[];
  readonly totalErrors: number;
}

export function getPredictionErrorsData(): PredictionErrorsData {
  return {
    latestErrors: getLatestErrors(5),
    lessonsLearned: getLessonsLearned(),
    recommendedAdjustments: getRecommendedAdjustments(),
    totalErrors: getLatestErrors(100).length,
  };
}
