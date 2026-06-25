import type {
  InjuryId,
  InjurySeverity,
  InjuryStatus,
  ISODateTime,
  PlayerId,
  TeamId,
} from "./common";

export interface Injury {
  readonly id: InjuryId;
  readonly playerId: PlayerId;
  readonly teamId: TeamId;
  readonly type: string;
  readonly severity: InjurySeverity;
  readonly status: InjuryStatus;
  readonly expectedReturn: ISODateTime | null;
  readonly description: string;
  readonly reportedAt: ISODateTime;
  readonly updatedAt: ISODateTime;
}

export type CreateInjuryInput = Omit<Injury, "id" | "reportedAt" | "updatedAt">;
