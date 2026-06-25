/**
 * LocalInjuryNewsRepository
 * Wraps injuriesNewsStore.
 */
import type { ManualInjuryNews } from "@/types";
import type { TeamId } from "@/types";
import type {
  CreateInjuryNewsInput,
  InjuryNewsFilter,
  InjuryNewsRepository,
  UpdateInjuryNewsInput,
} from "../interfaces/InjuryNewsRepository";
import {
  addInjuryOrNews,
  getInjuriesNewsByTeam,
  listInjuriesAndNews,
} from "@/src/manual/stores/injuriesNewsStore";

export class LocalInjuryNewsRepository implements InjuryNewsRepository {
  async list(filter?: InjuryNewsFilter): Promise<readonly ManualInjuryNews[]> {
    let result = listInjuriesAndNews() as ManualInjuryNews[];
    if (filter?.type)   result = result.filter((e) => e.type   === filter.type);
    if (filter?.teamId) result = result.filter((e) => e.teamId === filter.teamId);
    if (filter?.limit)  result = result.slice(0, filter.limit);
    return result;
  }

  async getById(id: string): Promise<ManualInjuryNews | null> {
    return listInjuriesAndNews().find((e) => e.id === id) ?? null;
  }

  async create(input: CreateInjuryNewsInput): Promise<ManualInjuryNews> {
    return addInjuryOrNews(input);
  }

  async update(
    id: string,
    patch: UpdateInjuryNewsInput,
  ): Promise<ManualInjuryNews | null> {
    // In-memory store has no update — Supabase will implement UPDATE.
    // Return the existing entry unchanged so callers don't crash.
    const existing = listInjuriesAndNews().find((e) => e.id === id);
    if (!existing) return null;
    // Simulate by returning merged object (not persisted in memory).
    return { ...existing, ...patch } as ManualInjuryNews;
  }

  async delete(_id: string): Promise<boolean> {
    return false;
  }

  async findByTeamId(teamId: TeamId): Promise<readonly ManualInjuryNews[]> {
    return getInjuriesNewsByTeam(teamId);
  }

  async findInjuries(teamId?: TeamId): Promise<readonly ManualInjuryNews[]> {
    const all = listInjuriesAndNews().filter((e) => e.type === "injury");
    return teamId ? all.filter((e) => e.teamId === teamId) : all;
  }

  async findNews(teamId?: TeamId): Promise<readonly ManualInjuryNews[]> {
    const all = listInjuriesAndNews().filter((e) => e.type === "news");
    return teamId ? all.filter((e) => e.teamId === teamId) : all;
  }
}
