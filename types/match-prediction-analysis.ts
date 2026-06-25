import type {
  ConfidenceLevel,
  ConfidenceScore,
  ISODateTime,
  MatchId,
  PredictionOutcome,
  Probability,
  Score,
  TeamId,
} from "./common";

export type AnalysisPickMarket =
  | "match_winner"
  | "double_chance"
  | "draw"
  | "over_under_1_5"
  | "over_under_2_5"
  | "over_under_4_5"
  | "both_teams_score"
  | "asian_handicap";

export interface AnalysisPick {
  readonly market: AnalysisPickMarket;
  readonly selection: string;
  readonly label: string;
  readonly estimatedProbability: Probability;
  readonly rationale: string;
}

export interface TeamEvalFactors {
  readonly teamId: TeamId;
  readonly recentFormScore: number;
  readonly goalsFor: number;
  readonly goalsAgainst: number;
  readonly groupPoints: number;
  readonly motivation: number;
  readonly needsWin: boolean;
  readonly drawSufficient: boolean;
  readonly rotationRisk: number;
  readonly offensiveStrength: number;
  readonly defensiveStrength: number;
}

export interface MatchEvalFactors {
  readonly home: TeamEvalFactors;
  readonly away: TeamEvalFactors;
  readonly tightMatchRisk: number;
  readonly lowBlockRisk: number;
  readonly goalExpectation: number;
  readonly homeTacticalProfile: import("./match-context").TacticalProfile;
  readonly awayTacticalProfile: import("./match-context").TacticalProfile;
}

export interface EstimatedProbabilities {
  readonly homeWin: Probability;
  readonly draw: Probability;
  readonly awayWin: Probability;
}

export interface MatchAnalysisResult {
  readonly matchId: MatchId;
  readonly factors: MatchEvalFactors;
  readonly conservativePick: import("./odds-value").ValuedPick;
  readonly valuePick: import("./odds-value").ValuedPick;
  readonly aggressivePick: import("./odds-value").ValuedPick;
  readonly picksToAvoid: readonly import("./odds-value").ValuedPick[];
  readonly estimatedProbability: EstimatedProbabilities;
  readonly predictedOutcome: PredictionOutcome;
  readonly predictedScore: Score;
  readonly confidence: ConfidenceScore;
  readonly confidenceLevel: ConfidenceLevel;
  readonly shortExplanation: string;
  readonly deepExplanation: string;
  readonly memoryAdjustments: readonly string[];
  readonly modelVersion: string;
  readonly analyzedAt: ISODateTime;
}

export interface MatchAnalysisWithMatch extends MatchAnalysisResult {
  readonly match: import("./match").MatchWithTeams;
}
