import type { ISODateTime, LineupId, MatchId, PlayerId, TeamId } from "./common";

export interface LineupPlayer {
  readonly playerId: PlayerId;
  readonly jerseyNumber: number;
  readonly isSubstitute: boolean;
}

export interface Lineup {
  readonly id: LineupId;
  readonly matchId: MatchId;
  readonly teamId: TeamId;
  readonly formation: string;
  readonly players: readonly LineupPlayer[];
  readonly isConfirmed: boolean;
  readonly announcedAt: ISODateTime | null;
  readonly createdAt: ISODateTime;
}

export type CreateLineupInput = Omit<Lineup, "id" | "createdAt">;
