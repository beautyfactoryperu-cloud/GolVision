import type { ManualInjuryNews, ManualNewsType } from "@/types";
import type { TeamId } from "@/types";

export type CreateInjuryNewsInput = Omit<ManualInjuryNews, "id" | "reportedAt">;

export type UpdateInjuryNewsInput = Partial<
  Omit<ManualInjuryNews, "id" | "reportedAt" | "teamId" | "type">
>;

export interface InjuryNewsFilter {
  readonly type?:   ManualNewsType;
  readonly teamId?: TeamId;
  readonly limit?:  number;
}

/**
 * InjuryNewsRepository — contract for injuries and news entries.
 */
export interface InjuryNewsRepository {
  /** Return entries in reverse-chronological order. */
  list(filter?: InjuryNewsFilter): Promise<readonly ManualInjuryNews[]>;

  getById(id: string): Promise<ManualInjuryNews | null>;

  /** Create a new injury or news entry; repository assigns id + reportedAt. */
  create(input: CreateInjuryNewsInput): Promise<ManualInjuryNews>;

  update(
    id: string,
    patch: UpdateInjuryNewsInput,
  ): Promise<ManualInjuryNews | null>;

  delete(id: string): Promise<boolean>;

  /** Return all entries for a given team. */
  findByTeamId(teamId: TeamId): Promise<readonly ManualInjuryNews[]>;

  /** Return only injury entries (type === "injury"). */
  findInjuries(teamId?: TeamId): Promise<readonly ManualInjuryNews[]>;

  /** Return only news entries (type === "news"). */
  findNews(teamId?: TeamId): Promise<readonly ManualInjuryNews[]>;
}
