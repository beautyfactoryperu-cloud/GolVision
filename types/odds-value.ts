import type { AnalysisPick } from "./match-prediction-analysis";
import type { Probability } from "./common";

export type OddsMarketKey =
  | "match_winner_home"
  | "match_winner_draw"
  | "match_winner_away"
  | "double_chance_home_draw"
  | "double_chance_away_draw"
  | "double_chance_home_away"
  | "over_1_5"
  | "under_4_5"
  | "win_home_under_4_5"
  | "win_away_under_4_5"
  | "draw_no_bet_home"
  | "draw_no_bet_away"
  | "btts_yes"
  | "btts_no";

export type ValueClassification =
  | "no_bet"
  | "low_value"
  | "medium_value"
  | "high_value_high_risk";

export const VALUE_CLASSIFICATION_LABELS: Record<ValueClassification, string> = {
  no_bet: "NO BET",
  low_value: "Bajo valor",
  medium_value: "Valor medio",
  high_value_high_risk: "Alto valor / Alto riesgo",
};

export interface MatchOddsSnapshot {
  readonly matchId: import("./common").MatchId;
  readonly markets: Readonly<Record<OddsMarketKey, number>>;
}

export interface ValueAssessment {
  readonly mockOdds: number;
  readonly estimatedProbability: Probability;
  readonly impliedProbability: Probability;
  readonly fairOdds: number;
  readonly edge: number;
  readonly hasPositiveValue: boolean;
  readonly classification: ValueClassification;
}

export interface ValuedPick extends AnalysisPick {
  readonly value: ValueAssessment;
}
