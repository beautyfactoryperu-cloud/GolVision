export type TacticalProfile =
  | "possession_attack"
  | "counter_attack"
  | "low_block"
  | "high_press"
  | "balanced"
  | "direct";

export const TACTICAL_PROFILE_LABELS: Record<TacticalProfile, string> = {
  possession_attack: "Posesión y ataque",
  counter_attack: "Contraataque",
  low_block: "Bloque bajo",
  high_press: "Presión alta",
  balanced: "Equilibrado",
  direct: "Juego directo",
};

export interface MatchTeamContext {
  readonly teamId: import("./common").TeamId;
  readonly pointsBefore: number;
  readonly motivation: number;
  readonly needsWin: boolean;
  readonly drawSufficient: boolean;
  readonly rotationRisk: number;
  readonly tacticalProfile: TacticalProfile;
}

export interface UpcomingMatchContext {
  readonly matchId: import("./common").MatchId;
  readonly group: import("./common").WorldCupGroup;
  readonly home: MatchTeamContext;
  readonly away: MatchTeamContext;
  readonly lowBlockRisk: number;
  readonly goalExpectation: number;
  readonly tightMatchRisk: number;
}
