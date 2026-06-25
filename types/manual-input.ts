import type { ISODateTime, InjurySeverity, InjuryStatus, MatchId, TeamId } from "./common";

export type ManualActivityType =
  | "match_add"
  | "match_edit"
  | "odds"
  | "result"
  | "prediction_error"
  | "injury_news"
  | "tactical_note";

export interface ManualActivityEntry {
  readonly id: string;
  readonly type: ManualActivityType;
  readonly summary: string;
  readonly recordedAt: ISODateTime;
}

export type ManualNewsType = "injury" | "news";

export interface ManualInjuryNews {
  readonly id: string;
  readonly type: ManualNewsType;
  readonly teamId: TeamId;
  readonly teamName: string;
  readonly playerName: string | null;
  readonly title: string;
  readonly description: string;
  readonly severity: InjurySeverity | null;
  readonly status: InjuryStatus | null;
  readonly reportedAt: ISODateTime;
}

export interface TacticalNote {
  readonly id: string;
  readonly matchId: MatchId;
  readonly matchLabel: string;
  readonly teamId: TeamId | null;
  readonly teamName: string | null;
  readonly title: string;
  readonly content: string;
  readonly createdAt: ISODateTime;
}

export interface ManualOddsInput {
  readonly matchId: MatchId;
  readonly homeWin: number;
  readonly draw: number;
  readonly awayWin: number;
  readonly over15: number;
  readonly under45: number;
  readonly bttsYes: number;
  readonly estimatedProbabilityPct: number | null;
}

export interface ManualResultInput {
  readonly matchId: MatchId;
  readonly homeGoals: number;
  readonly awayGoals: number;
  readonly predictionCorrect: boolean;
  readonly errorReason?: string;
  readonly lessonLearned?: string;
  readonly recommendedAdjustment?: string;
  readonly failureType?: import("./prediction-failure-type").PredictionFailureType;
  readonly category?: import("./prediction-error").PredictionErrorCategory;
}

export interface FormActionState {
  readonly ok: boolean;
  readonly message: string;
  readonly errors: Readonly<Record<string, string>>;
}

export const EMPTY_FORM_STATE: FormActionState = {
  ok: false,
  message: "",
  errors: {},
};
