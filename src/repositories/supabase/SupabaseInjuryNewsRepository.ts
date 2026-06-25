/**
 * SupabaseInjuryNewsRepository
 * Implements InjuryNewsRepository against the `injury_news` table.
 */
import type { ManualInjuryNews, ManualNewsType } from "@/types";
import type { TeamId } from "@/types";
import {
  isoDateTime,
  teamId as toTeamId,
} from "@/types";
import type {
  CreateInjuryNewsInput,
  InjuryNewsFilter,
  InjuryNewsRepository,
  UpdateInjuryNewsInput,
} from "../interfaces/InjuryNewsRepository";
import { getServerClient } from "@/src/lib/supabase/server";
import type { InjuryNewsRow } from "./rows";

function rowToEntry(row: InjuryNewsRow): ManualInjuryNews {
  return {
    id:          row.id,
    type:        row.type as ManualNewsType,
    teamId:      toTeamId(row.team_id),
    teamName:    row.team_name,
    playerName:  row.player_name,
    title:       row.title,
    description: row.description,
    severity:    (row.severity as ManualInjuryNews["severity"]) ?? null,
    status:      (row.status   as ManualInjuryNews["status"])   ?? null,
    reportedAt:  isoDateTime(row.reported_at),
  };
}

export class SupabaseInjuryNewsRepository implements InjuryNewsRepository {
  private get db() { return getServerClient(); }

  async list(filter?: InjuryNewsFilter): Promise<readonly ManualInjuryNews[]> {
    let query = this.db
      .from("injury_news")
      .select("*")
      .order("reported_at", { ascending: false });

    if (filter?.type)   query = query.eq("type",    filter.type);
    if (filter?.teamId) query = query.eq("team_id", filter.teamId as string);
    if (filter?.limit)  query = query.limit(filter.limit);

    const { data, error } = await query;
    if (error) throw new Error(`SupabaseInjuryNewsRepository.list: ${error.message}`);
    return (data as InjuryNewsRow[]).map(rowToEntry);
  }

  async getById(id: string): Promise<ManualInjuryNews | null> {
    const { data, error } = await this.db
      .from("injury_news")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`SupabaseInjuryNewsRepository.getById: ${error.message}`);
    return data ? rowToEntry(data as InjuryNewsRow) : null;
  }

  async create(input: CreateInjuryNewsInput): Promise<ManualInjuryNews> {
    const id  = `inj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const row: Omit<InjuryNewsRow, "created_at"> = {
      id,
      type:        input.type,
      team_id:     input.teamId as string,
      team_name:   input.teamName,
      player_name: input.playerName,
      title:       input.title,
      description: input.description,
      severity:    input.severity,
      status:      input.status,
      reported_at: now,
    };

    const { data, error } = await this.db
      .from("injury_news")
      .insert(row)
      .select()
      .single();
    if (error) throw new Error(`SupabaseInjuryNewsRepository.create: ${error.message}`);
    return rowToEntry(data as InjuryNewsRow);
  }

  async update(
    id: string,
    patch: UpdateInjuryNewsInput,
  ): Promise<ManualInjuryNews | null> {
    const updates: Partial<InjuryNewsRow> = {};
    if (patch.title       !== undefined) updates.title       = patch.title;
    if (patch.description !== undefined) updates.description = patch.description;
    if (patch.playerName  !== undefined) updates.player_name = patch.playerName;
    if (patch.severity    !== undefined) updates.severity    = patch.severity;
    if (patch.status      !== undefined) updates.status      = patch.status;

    const { data, error } = await this.db
      .from("injury_news")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) throw new Error(`SupabaseInjuryNewsRepository.update: ${error.message}`);
    return data ? rowToEntry(data as InjuryNewsRow) : null;
  }

  async delete(id: string): Promise<boolean> {
    const { error, count } = await this.db
      .from("injury_news")
      .delete({ count: "exact" })
      .eq("id", id);
    if (error) throw new Error(`SupabaseInjuryNewsRepository.delete: ${error.message}`);
    return (count ?? 0) > 0;
  }

  async findByTeamId(teamId: TeamId): Promise<readonly ManualInjuryNews[]> {
    return this.list({ teamId });
  }

  async findInjuries(teamId?: TeamId): Promise<readonly ManualInjuryNews[]> {
    return this.list({ type: "injury", teamId });
  }

  async findNews(teamId?: TeamId): Promise<readonly ManualInjuryNews[]> {
    return this.list({ type: "news", teamId });
  }
}
