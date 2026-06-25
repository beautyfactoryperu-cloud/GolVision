export {
  listErrors as getAllPredictionErrors,
  addError as registerPredictionError,
  findErrorsByMatch as getPredictionErrorsByMatch,
  findErrorsByFailureType,
  getLessonsLearned,
  getRecommendedAdjustments,
  getLatestErrors,
  getErrorById as getPredictionErrorById,
  getErrorCount,
  getFailureTypeCounts,
} from "@/src/memory/predictionErrorsStore";

import { listErrors } from "@/src/memory/predictionErrorsStore";

export function getErrorStats(): {
  total: number;
  byCategory: Record<string, number>;
} {
  const errors = listErrors();
  const byCategory: Record<string, number> = {};

  for (const error of errors) {
    byCategory[error.category] = (byCategory[error.category] ?? 0) + 1;
  }

  return { total: errors.length, byCategory };
}

export function clearPredictionErrors(): void {
  throw new Error(
    "clearPredictionErrors no está soportado en el store en memoria con datos semilla.",
  );
}
