import type {
  ISODateTime,
  MatchId,
  PredictionErrorId,
  PredictionId,
  PredictionOutcome,
  Score,
} from "./common";
import type { PredictionFailureType } from "./prediction-failure-type";

export type PredictionErrorCategory =
  | "underestimated_team"
  | "overestimated_team"
  | "injury_impact_missed"
  | "tactical_surprise"
  | "weather_conditions"
  | "referee_influence"
  | "home_advantage"
  | "fatigue_rotation"
  | "overestimated_goals"
  | "other";

export interface PredictionError {
  readonly id: PredictionErrorId;
  readonly matchId: MatchId;
  readonly matchLabel: string;
  readonly predictionId: PredictionId;
  readonly predictedOutcome: PredictionOutcome;
  readonly predictedScore: Score;
  readonly actualOutcome: PredictionOutcome;
  readonly actualScore: Score;
  readonly errorReason: string;
  readonly category: PredictionErrorCategory;
  readonly failureType: PredictionFailureType;
  readonly lessonLearned: string;
  readonly recommendedAdjustment: string;
  readonly recordedAt: ISODateTime;
}

export interface RegisterPredictionErrorInput {
  readonly matchId: MatchId;
  readonly matchLabel: string;
  readonly predictionId: PredictionId;
  readonly predictedOutcome: PredictionOutcome;
  readonly predictedScore: Score;
  readonly actualOutcome: PredictionOutcome;
  readonly actualScore: Score;
  readonly errorReason: string;
  readonly category: PredictionErrorCategory;
  readonly failureType: PredictionFailureType;
  readonly lessonLearned: string;
  readonly recommendedAdjustment: string;
}
