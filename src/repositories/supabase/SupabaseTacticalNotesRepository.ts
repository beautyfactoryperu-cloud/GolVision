/**
 * SupabaseTacticalNotesRepository
 * Implements TacticalNotesRepository against the `tactical_notes` table.
 */
import type { MatchId, TacticalNote } from "@/types";
import type { TeamId } from "@/types";
import {
  isoDateTime,
  matchId as toMatchId,
  teamId as toTeamId,
} from "@/types";
import type {
  CreateTacticalNoteInput,
  TacticalNotesFilter,
  TacticalNotesRepository,
  UpdateTacticalNoteInput,
} from "../interfaces/TacticalNotesRepository";
import { getServerClient } from "@/src/lib/supabase/server";
import type { TacticalNoteRow } from "./rows";

function rowToNote(row: TacticalNoteRow): TacticalNote {
  return {
    id:          row.id,
    matchId:     toMatchId(row.match_id),
    matchLabel:  row.match_label,
    teamId:      row.team_id ? toTeamId(row.team_id) : null,
    teamName:    row.team_name,
    title:       row.title,
    content:     row.content,
    createdAt:   isoDateTime(row.created_at),
  };
}

export class SupabaseTacticalNotesRepository implements TacticalNotesRepository {
  private get db() { return getServerClient(); }

  async list(filter?: TacticalNotesFilter): Promise<readonly TacticalNote[]> {
    let query = this.db
      .from("tactical_notes")
      .select("*")
      .order("created_at", { ascending: false });

    if (filter?.matchId) query = query.eq("match_id", filter.matchId as string);
    if (filter?.teamId)  query = query.eq("team_id",  filter.teamId  as string);
    if (filter?.limit)   query = query.limit(filter.limit);

    const { data, error } = await query;
    if (error) throw new Error(`SupabaseTacticalNotesRepository.list: ${error.message}`);
    return (data as TacticalNoteRow[]).map(rowToNote);
  }

  async getById(id: string): Promise<TacticalNote | null> {
    const { data, error } = await this.db
      .from("tactical_notes")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`SupabaseTacticalNotesRepository.getById: ${error.message}`);
    return data ? rowToNote(data as TacticalNoteRow) : null;
  }

  async create(input: CreateTacticalNoteInput): Promise<TacticalNote> {
    const id  = `tact-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const row: Omit<TacticalNoteRow, "created_at"> & { created_at?: string } = {
      id,
      match_id:    input.matchId    as string,
      match_label: input.matchLabel,
      team_id:     input.teamId     as string | null ?? null,
      team_name:   input.teamName,
      title:       input.title,
      content:     input.content,
    };

    const { data, error } = await this.db
      .from("tactical_notes")
      .insert(row)
      .select()
      .single();
    if (error) throw new Error(`SupabaseTacticalNotesRepository.create: ${error.message}`);
    return rowToNote(data as TacticalNoteRow);
  }

  async update(
    id: string,
    patch: UpdateTacticalNoteInput,
  ): Promise<TacticalNote | null> {
    const updates: Partial<TacticalNoteRow> = {};
    if (patch.title    !== undefined) updates.title    = patch.title;
    if (patch.content  !== undefined) updates.content  = patch.content;
    if (patch.teamId   !== undefined) updates.team_id  = patch.teamId as string | null;
    if (patch.teamName !== undefined) updates.team_name = patch.teamName;

    const { data, error } = await this.db
      .from("tactical_notes")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) throw new Error(`SupabaseTacticalNotesRepository.update: ${error.message}`);
    return data ? rowToNote(data as TacticalNoteRow) : null;
  }

  async delete(id: string): Promise<boolean> {
    const { error, count } = await this.db
      .from("tactical_notes")
      .delete({ count: "exact" })
      .eq("id", id);
    if (error) throw new Error(`SupabaseTacticalNotesRepository.delete: ${error.message}`);
    return (count ?? 0) > 0;
  }

  async findByMatchId(matchId: MatchId): Promise<readonly TacticalNote[]> {
    return this.list({ matchId });
  }

  async findByTeamId(teamId: TeamId): Promise<readonly TacticalNote[]> {
    return this.list({ teamId });
  }
}
