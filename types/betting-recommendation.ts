import type {
  BettingMarket,
  BettingRecommendationId,
  BettingRiskLevel,
  ConfidenceScore,
  ISODateTime,
  MatchId,
  PredictionId,
  Probability,
} from "./common";

export interface BettingRecommendation {
  readonly id: BettingRecommendationId;
  readonly matchId: MatchId;
  readonly predictionId: PredictionId;
  readonly market: BettingMarket;
  readonly selection: string;
  readonly odds: number;
  readonly impliedProbability: Probability;
  readonly edge: number;
  readonly stakeUnits: number;
  readonly riskLevel: BettingRiskLevel;
  readonly confidence: ConfidenceScore;
  readonly rationale: readonly string[];
  readonly isActive: boolean;
  readonly createdAt: ISODateTime;
}

export type CreateBettingRecommendationInput = Omit<
  BettingRecommendation,
  "id" | "createdAt"
>;
