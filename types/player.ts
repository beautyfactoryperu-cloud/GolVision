import type { ISODateTime, PlayerId, PlayerPosition, TeamId } from "./common";

export interface Player {
  readonly id: PlayerId;
  readonly teamId: TeamId;
  readonly name: string;
  readonly position: PlayerPosition;
  readonly jerseyNumber: number;
  readonly age: number;
  readonly club: string;
  readonly nationality: string;
  readonly isCaptain: boolean;
  readonly marketValueEur: number;
  readonly goalsSeason: number;
  readonly assistsSeason: number;
  readonly createdAt: ISODateTime;
}

export type CreatePlayerInput = Omit<Player, "createdAt">;
