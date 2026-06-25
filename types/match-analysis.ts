import type {
  ConfidenceScore,
  ISODateTime,
  MatchAnalysisId,
  MatchId,
  PredictionOutcome,
  Probability,
} from "./common";

export interface TeamFactorAnalysis {
  readonly teamId: import("./common").TeamId;
  readonly strengths: readonly string[];
  readonly weaknesses: readonly string[];
  readonly keyPlayers: readonly import("./common").PlayerId[];
  readonly formScore: number;
}

export interface MatchAnalysis {
  readonly id: MatchAnalysisId;
  readonly matchId: MatchId;
  readonly homeTeam: TeamFactorAnalysis;
  readonly awayTeam: TeamFactorAnalysis;
  readonly headToHeadSummary: string;
  readonly tacticalNotes: readonly string[];
  readonly injuryImpact: string;
  readonly weatherImpact: string | null;
  readonly predictedOutcome: PredictionOutcome;
  readonly outcomeProbabilities: {
    readonly homeWin: Probability;
    readonly draw: Probability;
    readonly awayWin: Probability;
  };
  readonly confidence: ConfidenceScore;
  readonly summary: string;
  readonly analyzedAt: ISODateTime;
}

export type CreateMatchAnalysisInput = Omit<MatchAnalysis, "id" | "analyzedAt">;
