import type { ISODateTime, MatchId, Probability, WorldCupGroup } from "./common";
import type { AnalysisPickMarket } from "./match-prediction-analysis";
import type { ValueClassification } from "./odds-value";

export type PickCategory =
  | "super_safe"
  | "conservative"
  | "value"
  | "aggressive"
  | "avoid";

export type PickRole = "conservative" | "value" | "aggressive" | "avoid";

export const PICK_CATEGORY_LABELS: Record<PickCategory, string> = {
  super_safe: "Super segura",
  conservative: "Conservadora",
  value: "Valor",
  aggressive: "Agresiva",
  avoid: "Evitar",
};

export interface ScoreBreakdown {
  readonly confidenceComponent: number;
  readonly edgeComponent: number;
  readonly lowRiskComponent: number;
  readonly motivationComponent: number;
}

export interface RankedPick {
  readonly id: string;
  readonly matchId: MatchId;
  readonly matchLabel: string;
  readonly group: WorldCupGroup;
  readonly scheduledAt: ISODateTime;
  readonly market: AnalysisPickMarket;
  readonly pickLabel: string;
  readonly selection: string;
  readonly mockOdds: number;
  readonly estimatedProbability: Probability;
  readonly fairOdds: number;
  readonly edge: number;
  readonly valueClassification: ValueClassification;
  readonly risk: number;
  readonly confidence: number;
  readonly motivationScore: number;
  readonly finalScore: number;
  readonly category: PickCategory;
  readonly pickRole: PickRole;
  readonly primaryReason: string;
  readonly scoreBreakdown: ScoreBreakdown;
}

export interface PickRankingResult {
  readonly all: readonly RankedPick[];
  readonly ranked: readonly RankedPick[];
  readonly top: readonly RankedPick[];
  readonly avoid: readonly RankedPick[];
  readonly byCategory: Readonly<Record<PickCategory, readonly RankedPick[]>>;
}

export const SCORE_WEIGHTS = {
  confidence: 0.4,
  edge: 0.3,
  lowRisk: 0.2,
  motivation: 0.1,
} as const;

export const SCORE_FORMULA_EXPLANATION =
  "Score = confianza×40% + edge positivo×30% + riesgo bajo×20% + motivación del partido×10%";
