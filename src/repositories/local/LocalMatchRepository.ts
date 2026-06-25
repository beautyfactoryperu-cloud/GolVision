/**
 * LocalMatchRepository
 * Thin wrapper around the existing in-memory matchesStore.
 * All methods return resolved Promises so the interface stays async-compatible.
 */
import type { Match, MatchId, MatchStatus, WorldCupGroup } from "@/types";
import type {
  CreateManualMatchInput,
  MatchFilter,
  MatchRepository,
  UpdateMatchInput,
} from "../interfaces/MatchRepository";
import {
  addManualMatch,
  getMatchByIdMerged,
  listAllMatchesMerged,
  setMatchResult,
  updateManualMatch,
} from "@/src/manual/stores/matchesStore";

export class LocalMatchRepository implements MatchRepository {
  async list(filter?: MatchFilter): Promise<readonly Match[]> {
    let results = listAllMatchesMerged() as Match[];
    if (filter?.status) results = results.filter((m) => m.status === filter.status);
    if (filter?.group)  results = results.filter((m) => m.group  === filter.group);
    if (filter?.stage)  results = results.filter((m) => m.stage  === filter.stage);
    return results;
  }

  async getById(id: MatchId): Promise<Match | null> {
    return getMatchByIdMerged(id) ?? null;
  }

  async create(input: CreateManualMatchInput): Promise<Match> {
    return addManualMatch(input);
  }

  async update(id: MatchId, patch: UpdateMatchInput): Promise<Match | null> {
    return updateManualMatch(id, patch) ?? null;
  }

  async setResult(
    id: MatchId,
    homeGoals: number,
    awayGoals: number,
    status: MatchStatus = "finished",
  ): Promise<Match | null> {
    return setMatchResult(id, homeGoals, awayGoals, status) ?? null;
  }

  async delete(_id: MatchId): Promise<boolean> {
    // Deletion is not supported by the in-memory store.
    // Supabase implementation will perform a real DELETE.
    return false;
  }

  async findByGroup(group: WorldCupGroup): Promise<readonly Match[]> {
    return listAllMatchesMerged().filter((m) => m.group === group);
  }

  async findByStatus(status: MatchStatus): Promise<readonly Match[]> {
    return listAllMatchesMerged().filter((m) => m.status === status);
  }
}
