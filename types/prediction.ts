import type {
  ConfidenceLevel,
  ConfidenceScore,
  ISODateTime,
  MatchId,
  PredictionId,
  PredictionOutcome,
  Probability,
  Score,
} from "./common";

export interface Prediction {
  readonly id: PredictionId;
  readonly matchId: MatchId;
  readonly predictedOutcome: PredictionOutcome;
  readonly predictedScore: Score;
  readonly confidence: ConfidenceScore;
  readonly confidenceLevel: ConfidenceLevel;
  readonly homeWinProbability: Probability;
  readonly drawProbability: Probability;
  readonly awayWinProbability: Probability;
  readonly reasoning: readonly string[];
  readonly modelVersion: string;
  readonly isActive: boolean;
  readonly createdAt: ISODateTime;
  readonly expiresAt: ISODateTime | null;
}

export type CreatePredictionInput = Omit<Prediction, "id" | "createdAt">;

export interface PredictionWithMatch extends Prediction {
  readonly match: import("./match").MatchWithTeams;
}
