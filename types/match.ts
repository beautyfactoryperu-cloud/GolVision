import type {
  ISODateTime,
  MatchId,
  MatchStage,
  MatchStatus,
  Score,
  TeamId,
  WorldCupGroup,
} from "./common";

export interface MatchVenue {
  readonly name: string;
  readonly city: string;
  readonly country: string;
}

export interface Match {
  readonly id: MatchId;
  readonly homeTeamId: TeamId;
  readonly awayTeamId: TeamId;
  readonly scheduledAt: ISODateTime;
  readonly status: MatchStatus;
  readonly stage: MatchStage;
  readonly group: WorldCupGroup;
  readonly matchday: number;
  readonly venue: MatchVenue;
  readonly score: Score | null;
  readonly minute: number | null;
  readonly createdAt: ISODateTime;
  readonly updatedAt: ISODateTime;
}

export type CreateMatchInput = Omit<Match, "createdAt" | "updatedAt">;

export interface MatchWithTeams {
  readonly match: Match;
  readonly homeTeam: import("./team").Team;
  readonly awayTeam: import("./team").Team;
}
