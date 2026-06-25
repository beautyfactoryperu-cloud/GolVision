import type { TeamId } from "./common";

export interface GroupStanding {
  readonly teamId: TeamId;
  readonly played: number;
  readonly points: number;
  readonly goalsFor: number;
  readonly goalsAgainst: number;
  readonly goalDifference: number;
}
