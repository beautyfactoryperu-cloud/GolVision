/**
 * LocalTacticalNotesRepository
 * Wraps tacticalNotesStore.
 */
import type { MatchId, TacticalNote } from "@/types";
import type { TeamId } from "@/types";
import type {
  CreateTacticalNoteInput,
  TacticalNotesFilter,
  TacticalNotesRepository,
  UpdateTacticalNoteInput,
} from "../interfaces/TacticalNotesRepository";
import {
  addTacticalNote,
  getTacticalNotesByMatch,
  listTacticalNotes,
} from "@/src/manual/stores/tacticalNotesStore";

export class LocalTacticalNotesRepository implements TacticalNotesRepository {
  async list(filter?: TacticalNotesFilter): Promise<readonly TacticalNote[]> {
    let result = listTacticalNotes() as TacticalNote[];
    if (filter?.matchId) result = result.filter((n) => n.matchId === filter.matchId);
    if (filter?.teamId)  result = result.filter((n) => n.teamId  === filter.teamId);
    if (filter?.limit)   result = result.slice(0, filter.limit);
    return result;
  }

  async getById(id: string): Promise<TacticalNote | null> {
    return listTacticalNotes().find((n) => n.id === id) ?? null;
  }

  async create(input: CreateTacticalNoteInput): Promise<TacticalNote> {
    return addTacticalNote(input);
  }

  async update(
    id: string,
    patch: UpdateTacticalNoteInput,
  ): Promise<TacticalNote | null> {
    const existing = listTacticalNotes().find((n) => n.id === id);
    if (!existing) return null;
    // Simulate — not persisted in the in-memory store.
    return { ...existing, ...patch } as TacticalNote;
  }

  async delete(_id: string): Promise<boolean> {
    return false;
  }

  async findByMatchId(matchId: MatchId): Promise<readonly TacticalNote[]> {
    return getTacticalNotesByMatch(matchId);
  }

  async findByTeamId(teamId: TeamId): Promise<readonly TacticalNote[]> {
    return listTacticalNotes().filter(
      (n) => n.teamId !== null && n.teamId === teamId,
    );
  }
}
