/**
 * SupabasePredictionErrorRepository
 * Implements PredictionErrorRepository against the `prediction_errors` table.
 */
import type {
  MatchId,
  PredictionError,
  PredictionErrorCategory,
  PredictionErrorId,
  PredictionFailureType,
  PredictionOutcome,
  RegisterPredictionErrorInput,
} from "@/types";
import {
  isoDateTime,
  matchId as toMatchId,
  predictionErrorId as toPredictionErrorId,
  predictionId as toPredictionId,
} from "@/types";
import type {
  PredictionErrorFilter,
  PredictionErrorRepository,
} from "../interfaces/PredictionErrorRepository";
import { getServerClient } from "@/src/lib/supabase/server";
import type { PredictionErrorRow } from "./rows";

function rowToError(row: PredictionErrorRow): PredictionError {
  return {
    id:                    toPredictionErrorId(row.id),
    matchId:               toMatchId(row.match_id),
    matchLabel:            row.match_label,
    predictionId:          toPredictionId(row.prediction_id),
    predictedOutcome:      row.predicted_outcome as PredictionOutcome,
    predictedScore:        { home: row.predicted_score_home, away: row.predicted_score_away },
    actualOutcome:         row.actual_outcome as PredictionOutcome,
    actualScore:           { home: row.actual_score_home, away: row.actual_score_away },
    errorReason:           row.error_reason,
    category:              row.category as PredictionErrorCategory,
    failureType:           row.failure_type as PredictionFailureType,
    lessonLearned:         row.lesson_learned,
    recommendedAdjustment: row.recommended_adjustment,
    recordedAt:            isoDateTime(row.recorded_at),
  };
}

export class SupabasePredictionErrorRepository
  implements PredictionErrorRepository
{
  private get db() { return getServerClient(); }

  async list(filter?: PredictionErrorFilter): Promise<readonly PredictionError[]> {
    let query = this.db
      .from("prediction_errors")
      .select("*")
      .order("recorded_at", { ascending: false });

    if (filter?.category)    query = query.eq("category",     filter.category);
    if (filter?.failureType) query = query.eq("failure_type", filter.failureType);
    if (filter?.matchId)     query = query.eq("match_id",     filter.matchId as string);
    if (filter?.limit)       query = query.limit(filter.limit);

    const { data, error } = await query;
    if (error) throw new Error(`SupabasePredictionErrorRepository.list: ${error.message}`);
    return (data as PredictionErrorRow[]).map(rowToError);
  }

  async getById(id: PredictionErrorId): Promise<PredictionError | null> {
    const { data, error } = await this.db
      .from("prediction_errors")
      .select("*")
      .eq("id", id as string)
      .maybeSingle();
    if (error) throw new Error(`SupabasePredictionErrorRepository.getById: ${error.message}`);
    return data ? rowToError(data as PredictionErrorRow) : null;
  }

  async create(input: RegisterPredictionErrorInput): Promise<PredictionError> {
    const id = `perr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const row: Omit<PredictionErrorRow, "created_at"> = {
      id,
      match_id:               input.matchId as string,
      match_label:            input.matchLabel,
      prediction_id:          input.predictionId as string,
      predicted_outcome:      input.predictedOutcome,
      predicted_score_home:   input.predictedScore.home,
      predicted_score_away:   input.predictedScore.away,
      actual_outcome:         input.actualOutcome,
      actual_score_home:      input.actualScore.home,
      actual_score_away:      input.actualScore.away,
      error_reason:           input.errorReason,
      category:               input.category,
      failure_type:           input.failureType,
      lesson_learned:         input.lessonLearned,
      recommended_adjustment: input.recommendedAdjustment,
      recorded_at:            now,
    };

    const { data, error } = await this.db
      .from("prediction_errors")
      .insert(row)
      .select()
      .single();
    if (error) throw new Error(`SupabasePredictionErrorRepository.create: ${error.message}`);
    return rowToError(data as PredictionErrorRow);
  }

  async update(
    id: PredictionErrorId,
    patch: Partial<Omit<PredictionError, "id" | "recordedAt">>,
  ): Promise<PredictionError | null> {
    const updates: Partial<PredictionErrorRow> = {};
    if (patch.matchLabel            !== undefined) updates.match_label            = patch.matchLabel;
    if (patch.errorReason           !== undefined) updates.error_reason           = patch.errorReason;
    if (patch.category              !== undefined) updates.category               = patch.category;
    if (patch.failureType           !== undefined) updates.failure_type           = patch.failureType;
    if (patch.lessonLearned         !== undefined) updates.lesson_learned         = patch.lessonLearned;
    if (patch.recommendedAdjustment !== undefined) updates.recommended_adjustment = patch.recommendedAdjustment;

    const { data, error } = await this.db
      .from("prediction_errors")
      .update(updates)
      .eq("id", id as string)
      .select()
      .maybeSingle();
    if (error) throw new Error(`SupabasePredictionErrorRepository.update: ${error.message}`);
    return data ? rowToError(data as PredictionErrorRow) : null;
  }

  async delete(id: PredictionErrorId): Promise<boolean> {
    const { error, count } = await this.db
      .from("prediction_errors")
      .delete({ count: "exact" })
      .eq("id", id as string);
    if (error) throw new Error(`SupabasePredictionErrorRepository.delete: ${error.message}`);
    return (count ?? 0) > 0;
  }

  async findByMatchId(matchId: MatchId): Promise<readonly PredictionError[]> {
    return this.list({ matchId });
  }

  async findByCategory(
    category: PredictionErrorCategory,
  ): Promise<readonly PredictionError[]> {
    return this.list({ category });
  }

  async findByFailureType(
    failureType: PredictionFailureType,
  ): Promise<readonly PredictionError[]> {
    return this.list({ failureType });
  }

  async getLessons(): Promise<readonly string[]> {
    const { data, error } = await this.db
      .from("prediction_errors")
      .select("lesson_learned")
      .neq("lesson_learned", "")
      .order("recorded_at", { ascending: false });
    if (error) throw new Error(`SupabasePredictionErrorRepository.getLessons: ${error.message}`);
    return (data as { lesson_learned: string }[]).map((r) => r.lesson_learned);
  }

  async getAdjustments(): Promise<readonly string[]> {
    const { data, error } = await this.db
      .from("prediction_errors")
      .select("recommended_adjustment")
      .neq("recommended_adjustment", "");
    if (error) throw new Error(`SupabasePredictionErrorRepository.getAdjustments: ${error.message}`);
    const unique = [
      ...new Set(
        (data as { recommended_adjustment: string }[]).map(
          (r) => r.recommended_adjustment,
        ),
      ),
    ];
    return unique;
  }
}
