import type {
  MatchId,
  PredictionError,
  PredictionErrorId,
  PredictionFailureType,
  RegisterPredictionErrorInput,
} from "@/types";
import { isoDateTime, predictionErrorId } from "@/types";
import { SEED_PREDICTION_ERRORS, SEED_RECORDED_AT } from "./seedErrors";

let errorCounter = 0;
const errors: PredictionError[] = SEED_PREDICTION_ERRORS.map((seed, index) =>
  toStoredError(seed, predictionErrorId(`perr-seed-${index + 1}`), SEED_RECORDED_AT),
);

function nextErrorId(): PredictionErrorId {
  errorCounter += 1;
  return predictionErrorId(`perr-${Date.now()}-${errorCounter}`);
}

function toStoredError(
  input: RegisterPredictionErrorInput,
  id: PredictionErrorId,
  recordedAt: ReturnType<typeof isoDateTime>,
): PredictionError {
  return { id, ...input, recordedAt };
}

export function listErrors(): readonly PredictionError[] {
  return [...errors].sort(
    (a, b) =>
      new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
  );
}

export function addError(input: RegisterPredictionErrorInput): PredictionError {
  const error = toStoredError(
    input,
    nextErrorId(),
    isoDateTime(new Date().toISOString()),
  );
  errors.push(error);
  return error;
}

export function findErrorsByMatch(matchId: MatchId): readonly PredictionError[] {
  return listErrors().filter((error) => error.matchId === matchId);
}

export function findErrorsByFailureType(
  failureType: PredictionFailureType,
): readonly PredictionError[] {
  return listErrors().filter((error) => error.failureType === failureType);
}

export function getLessonsLearned(): readonly string[] {
  return listErrors()
    .map((error) => error.lessonLearned)
    .filter((lesson) => lesson.trim().length > 0);
}

export function getRecommendedAdjustments(): readonly string[] {
  const fromErrors = listErrors().map((error) => error.recommendedAdjustment);
  const unique = [...new Set(fromErrors.filter((item) => item.trim().length > 0))];
  return unique;
}

export function getLatestErrors(limit = 5): readonly PredictionError[] {
  return listErrors().slice(0, limit);
}

export function getErrorById(id: PredictionErrorId): PredictionError | undefined {
  return errors.find((error) => error.id === id);
}

export function getErrorCount(): number {
  return errors.length;
}

export function getFailureTypeCounts(): Readonly<
  Record<PredictionFailureType, number>
> {
  const counts = {} as Record<PredictionFailureType, number>;
  for (const error of errors) {
    counts[error.failureType] = (counts[error.failureType] ?? 0) + 1;
  }
  return counts;
}
