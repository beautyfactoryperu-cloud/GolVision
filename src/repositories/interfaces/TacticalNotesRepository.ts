import type { MatchId, TacticalNote } from "@/types";
import type { TeamId } from "@/types";

export type CreateTacticalNoteInput = Omit<TacticalNote, "id" | "createdAt">;

export type UpdateTacticalNoteInput = Partial<
  Omit<TacticalNote, "id" | "createdAt" | "matchId">
>;

export interface TacticalNotesFilter {
  readonly matchId?: MatchId;
  readonly teamId?:  TeamId;
  readonly limit?:   number;
}

/**
 * TacticalNotesRepository — contract for tactical notes storage.
 */
export interface TacticalNotesRepository {
  /** Return notes in reverse-chronological order. */
  list(filter?: TacticalNotesFilter): Promise<readonly TacticalNote[]>;

  getById(id: string): Promise<TacticalNote | null>;

  /** Create a new note; repository assigns id + createdAt. */
  create(input: CreateTacticalNoteInput): Promise<TacticalNote>;

  update(
    id: string,
    patch: UpdateTacticalNoteInput,
  ): Promise<TacticalNote | null>;

  delete(id: string): Promise<boolean>;

  /** All notes for a given match. */
  findByMatchId(matchId: MatchId): Promise<readonly TacticalNote[]>;

  /** All notes for a given team (across all matches). */
  findByTeamId(teamId: TeamId): Promise<readonly TacticalNote[]>;
}
