import type { ISODateTime, TeamId, WorldCupGroup } from "./common";

export interface Team {
  readonly id: TeamId;
  readonly name: string;
  readonly shortName: string;
  readonly code: string;
  readonly fifaRanking: number;
  readonly group: WorldCupGroup;
  readonly coach: string;
  readonly flagEmoji: string;
  readonly form: readonly ("W" | "D" | "L")[];
  readonly worldCupAppearances: number;
  readonly bestFinish: string;
  readonly createdAt: ISODateTime;
}

export type CreateTeamInput = Omit<Team, "createdAt">;
