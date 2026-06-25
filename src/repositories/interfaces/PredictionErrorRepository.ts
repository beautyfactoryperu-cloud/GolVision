import type {
  MatchId,
  PredictionError,
  PredictionErrorCategory,
  PredictionErrorId,
  PredictionFailureType,
  RegisterPredictionErrorInput,
} from "@/types";

export interface PredictionErrorFilter {
  readonly category?:    PredictionErrorCategory;
  readonly failureType?: PredictionFailureType;
  readonly matchId?:     MatchId;
  readonly limit?:       number;
}

/**
 * PredictionErrorRepository — contract for prediction error / memory store.
 */
export interface PredictionErrorRepository {
  /** Return all errors, newest first. */
  list(filter?: PredictionErrorFilter): Promise<readonly PredictionError[]>;

  getById(id: PredictionErrorId): Promise<PredictionError | null>;

  /**
   * Register a new prediction error.
   * The repository assigns id and recordedAt.
   */
  create(input: RegisterPredictionErrorInput): Promise<PredictionError>;

  /**
   * Update a stored error (e.g. to enrich lessonLearned later).
   * Returns null if not found.
   */
  update(
    id: PredictionErrorId,
    patch: Partial<Omit<PredictionError, "id" | "recordedAt">>,
  ): Promise<PredictionError | null>;

  delete(id: PredictionErrorId): Promise<boolean>;

  /** Find all errors linked to a specific match. */
  findByMatchId(matchId: MatchId): Promise<readonly PredictionError[]>;

  /** Find errors of a specific category. */
  findByCategory(
    category: PredictionErrorCategory,
  ): Promise<readonly PredictionError[]>;

  /** Find errors of a specific failure type. */
  findByFailureType(
    failureType: PredictionFailureType,
  ): Promise<readonly PredictionError[]>;

  /** Return lessons learned strings from all stored errors. */
  getLessons(): Promise<readonly string[]>;

  /** Return recommended adjustment strings from all stored errors. */
  getAdjustments(): Promise<readonly string[]>;
}
