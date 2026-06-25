/**
 * SupabaseMatchRepository
 * Implements MatchRepository against the Supabase `matches` table.
 */
import type { Match, MatchId, MatchStage, MatchStatus, WorldCupGroup } from "@/types";
import {
  isoDateTime,
  matchId as toMatchId,
  teamId as toTeamId,
} from "@/types";
import type {
  CreateManualMatchInput,
  MatchFilter,
  MatchRepository,
  UpdateMatchInput,
} from "../interfaces/MatchRepository";
import { getServerClient } from "@/src/lib/supabase/server";
import type { MatchRow } from "./rows";

function rowToMatch(row: MatchRow): Match {
  return {
    id:            toMatchId(row.id),
    homeTeamId:    toTeamId(row.home_team_id),
    awayTeamId:    toTeamId(row.away_team_id),
    scheduledAt:   isoDateTime(row.scheduled_at),
    status:        row.status        as MatchStatus,
    stage:         row.stage         as MatchStage,
    group:         row.group         as WorldCupGroup,
    matchday:      row.matchday,
    venue: {
      name:    row.venue_name,
      city:    row.venue_city,
      country: row.venue_country,
    },
    score:
      row.score_home !== null && row.score_away !== null
        ? { home: row.score_home, away: row.score_away }
        : null,
    minute:    row.minute,
    createdAt: isoDateTime(row.created_at),
    updatedAt: isoDateTime(row.updated_at),
  };
}

function matchToInsert(
  input: CreateManualMatchInput,
  id: string,
): Omit<MatchRow, "created_at" | "updated_at"> {
  return {
    id,
    home_team_id:  input.homeTeamId  as string,
    away_team_id:  input.awayTeamId  as string,
    scheduled_at:  input.scheduledAt as string,
    status:        input.status,
    stage:         input.stage,
    group:         input.group,
    matchday:      input.matchday,
    venue_name:    input.venue.name,
    venue_city:    input.venue.city,
    venue_country: input.venue.country,
    score_home:    input.score?.home  ?? null,
    score_away:    input.score?.away  ?? null,
    minute:        input.minute       ?? null,
  };
}

export class SupabaseMatchRepository implements MatchRepository {
  private get db() { return getServerClient(); }

  async list(filter?: MatchFilter): Promise<readonly Match[]> {
    let query = this.db.from("matches").select("*");
    if (filter?.status) query = query.eq("status", filter.status);
    if (filter?.group)  query = query.eq("group",  filter.group);
    if (filter?.stage)  query = query.eq("stage",  filter.stage);
    query = query.order("scheduled_at", { ascending: true });

    const { data, error } = await query;
    if (error) throw new Error(`SupabaseMatchRepository.list: ${error.message}`);
    return (data as MatchRow[]).map(rowToMatch);
  }

  async getById(id: MatchId): Promise<Match | null> {
    const { data, error } = await this.db
      .from("matches")
      .select("*")
      .eq("id", id as string)
      .maybeSingle();
    if (error) throw new Error(`SupabaseMatchRepository.getById: ${error.message}`);
    return data ? rowToMatch(data as MatchRow) : null;
  }

  async create(input: CreateManualMatchInput): Promise<Match> {
    const id  = `match-sb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const row = matchToInsert(input, id);
    const { data, error } = await this.db
      .from("matches")
      .insert(row)
      .select()
      .single();
    if (error) throw new Error(`SupabaseMatchRepository.create: ${error.message}`);
    return rowToMatch(data as MatchRow);
  }

  async update(id: MatchId, patch: UpdateMatchInput): Promise<Match | null> {
    const updates: Partial<MatchRow> = {};
    if (patch.scheduledAt  !== undefined) updates.scheduled_at   = patch.scheduledAt as string;
    if (patch.status       !== undefined) updates.status         = patch.status;
    if (patch.stage        !== undefined) updates.stage          = patch.stage;
    if (patch.matchday     !== undefined) updates.matchday       = patch.matchday;
    if (patch.venue        !== undefined) {
      updates.venue_name    = patch.venue.name;
      updates.venue_city    = patch.venue.city;
      updates.venue_country = patch.venue.country;
    }
    if (patch.score !== undefined) {
      updates.score_home = patch.score?.home ?? null;
      updates.score_away = patch.score?.away ?? null;
    }
    if (patch.minute !== undefined) updates.minute = patch.minute;

    const { data, error } = await this.db
      .from("matches")
      .update(updates)
      .eq("id", id as string)
      .select()
      .maybeSingle();
    if (error) throw new Error(`SupabaseMatchRepository.update: ${error.message}`);
    return data ? rowToMatch(data as MatchRow) : null;
  }

  async setResult(
    id: MatchId,
    homeGoals: number,
    awayGoals: number,
    status: MatchStatus = "finished",
  ): Promise<Match | null> {
    const { data, error } = await this.db
      .from("matches")
      .update({ score_home: homeGoals, score_away: awayGoals, status })
      .eq("id", id as string)
      .select()
      .maybeSingle();
    if (error) throw new Error(`SupabaseMatchRepository.setResult: ${error.message}`);
    return data ? rowToMatch(data as MatchRow) : null;
  }

  async delete(id: MatchId): Promise<boolean> {
    const { error, count } = await this.db
      .from("matches")
      .delete({ count: "exact" })
      .eq("id", id as string);
    if (error) throw new Error(`SupabaseMatchRepository.delete: ${error.message}`);
    return (count ?? 0) > 0;
  }

  async findByGroup(group: WorldCupGroup): Promise<readonly Match[]> {
    return this.list({ group });
  }

  async findByStatus(status: MatchStatus): Promise<readonly Match[]> {
    return this.list({ status });
  }
}
