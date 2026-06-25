/** Identificadores con marca para evitar mezclar IDs de distintas entidades. */
export type TeamId = string & { readonly __brand: "TeamId" };
export type PlayerId = string & { readonly __brand: "PlayerId" };
export type MatchId = string & { readonly __brand: "MatchId" };
export type PredictionId = string & { readonly __brand: "PredictionId" };
export type PredictionErrorId = string & {
  readonly __brand: "PredictionErrorId";
};
export type InjuryId = string & { readonly __brand: "InjuryId" };
export type LineupId = string & { readonly __brand: "LineupId" };
export type MatchAnalysisId = string & { readonly __brand: "MatchAnalysisId" };
export type BettingRecommendationId = string & {
  readonly __brand: "BettingRecommendationId";
};

export function teamId(id: string): TeamId {
  return id as TeamId;
}

export function playerId(id: string): PlayerId {
  return id as PlayerId;
}

export function matchId(id: string): MatchId {
  return id as MatchId;
}

export function predictionId(id: string): PredictionId {
  return id as PredictionId;
}

export function predictionErrorId(id: string): PredictionErrorId {
  return id as PredictionErrorId;
}

export function injuryId(id: string): InjuryId {
  return id as InjuryId;
}

export function lineupId(id: string): LineupId {
  return id as LineupId;
}

export function matchAnalysisId(id: string): MatchAnalysisId {
  return id as MatchAnalysisId;
}

export function bettingRecommendationId(
  id: string,
): BettingRecommendationId {
  return id as BettingRecommendationId;
}

/** ISO 8601 con zona horaria. */
export type ISODateTime = string & { readonly __brand: "ISODateTime" };

export function isoDateTime(value: string): ISODateTime {
  return value as ISODateTime;
}

export type WorldCupGroup = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L";

export type MatchStatus =
  | "scheduled"
  | "live"
  | "halftime"
  | "finished"
  | "postponed"
  | "cancelled";

export type MatchStage =
  | "group"
  | "round_of_32"
  | "round_of_16"
  | "quarter_final"
  | "semi_final"
  | "third_place"
  | "final";

export type PlayerPosition =
  | "GK"
  | "CB"
  | "LB"
  | "RB"
  | "CDM"
  | "CM"
  | "CAM"
  | "LW"
  | "RW"
  | "ST";

export type InjurySeverity = "minor" | "moderate" | "severe";

export type InjuryStatus = "recovering" | "doubtful" | "out" | "fit";

export type ConfidenceLevel = "low" | "medium" | "high" | "very_high";

export type PredictionOutcome = "home_win" | "draw" | "away_win";

export type BettingMarket =
  | "match_winner"
  | "double_chance"
  | "over_under_goals"
  | "both_teams_score"
  | "asian_handicap";

export type BettingRiskLevel = "conservative" | "moderate" | "aggressive";

/** Valor entre 0 y 1 inclusive. */
export type Probability = number & { readonly __brand: "Probability" };

export function probability(value: number): Probability {
  if (value < 0 || value > 1) {
    throw new RangeError(`Probability must be between 0 and 1, got ${value}`);
  }
  return value as Probability;
}

/** Valor entre 0 y 100 inclusive. */
export type ConfidenceScore = number & { readonly __brand: "ConfidenceScore" };

export function confidenceScore(value: number): ConfidenceScore {
  if (value < 0 || value > 100) {
    throw new RangeError(
      `Confidence score must be between 0 and 100, got ${value}`,
    );
  }
  return value as ConfidenceScore;
}

export interface Score {
  readonly home: number;
  readonly away: number;
}

export interface Timestamps {
  readonly createdAt: ISODateTime;
  readonly updatedAt: ISODateTime;
}
