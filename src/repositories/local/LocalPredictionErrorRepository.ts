/**
 * LocalPredictionErrorRepository
 * Wraps predictionErrorsStore (src/memory/).
 */
import type {
  MatchId,
  PredictionError,
  PredictionErrorCategory,
  PredictionErrorId,
  PredictionFailureType,
  RegisterPredictionErrorInput,
} from "@/types";
import type {
  PredictionErrorFilter,
  PredictionErrorRepository,
} from "../interfaces/PredictionErrorRepository";
import {
  addError,
  findErrorsByFailureType,
  findErrorsByMatch,
  getErrorById,
  getLessonsLearned,
  getRecommendedAdjustments,
  listErrors,
} from "@/src/memory/predictionErrorsStore";

// The store does not expose a generic update — we simulate it by rebuilding
// the array is not practical here. Since PredictionErrors are typically
// append-only (like audit events), update returns null unless Supabase implements it.

export class LocalPredictionErrorRepository implements PredictionErrorRepository {
  async list(filter?: PredictionErrorFilter): Promise<readonly PredictionError[]> {
    let result = listErrors() as PredictionError[];
    if (filter?.category)    result = result.filter((e) => e.category    === filter.category);
    if (filter?.failureType) result = result.filter((e) => e.failureType === filter.failureType);
    if (filter?.matchId)     result = result.filter((e) => e.matchId     === filter.matchId);
    if (filter?.limit)       result = result.slice(0, filter.limit);
    return result;
  }

  async getById(id: PredictionErrorId): Promise<PredictionError | null> {
    return getErrorById(id) ?? null;
  }

  async create(input: RegisterPredictionErrorInput): Promise<PredictionError> {
    return addError(input);
  }

  async update(
    _id: PredictionErrorId,
    _patch: Partial<Omit<PredictionError, "id" | "recordedAt">>,
  ): Promise<PredictionError | null> {
    // Append-only in local store — Supabase will implement UPDATE.
    return null;
  }

  async delete(_id: PredictionErrorId): Promise<boolean> {
    return false;
  }

  async findByMatchId(matchId: MatchId): Promise<readonly PredictionError[]> {
    return findErrorsByMatch(matchId);
  }

  async findByCategory(
    category: PredictionErrorCategory,
  ): Promise<readonly PredictionError[]> {
    return listErrors().filter((e) => e.category === category);
  }

  async findByFailureType(
    failureType: PredictionFailureType,
  ): Promise<readonly PredictionError[]> {
    return findErrorsByFailureType(failureType);
  }

  async getLessons(): Promise<readonly string[]> {
    return getLessonsLearned();
  }

  async getAdjustments(): Promise<readonly string[]> {
    return getRecommendedAdjustments();
  }
}

