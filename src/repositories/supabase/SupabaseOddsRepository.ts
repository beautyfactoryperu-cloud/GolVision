/**
 * SupabaseOddsRepository
 * Implements OddsRepository against the Supabase `odds_snapshots` table.
 *
 * Upsert semantics: create() replaces any existing snapshot for the match.
 */
import type { MatchId, MatchOddsSnapshot, OddsMarketKey } from "@/types";
import { matchId as toMatchId } from "@/types";
import type { OddsInput, OddsRepository } from "../interfaces/OddsRepository";
import { getServerClient } from "@/src/lib/supabase/server";
import type { OddsSnapshotRow } from "./rows";

// Mirrors the derivation logic in src/manual/stores/oddsStore.ts
// Extracted here so the Supabase repo does not depend on the local store.
function roundOdds(v: number): number {
  return Math.round(v * 100) / 100;
}

function buildMarketsFromInput(input: OddsInput): MatchOddsSnapshot["markets"] {
  const homeP = 1 / input.homeWin;
  const drawP = 1 / input.draw;
  const awayP = 1 / input.awayWin;

  return {
    match_winner_home:        input.homeWin,
    match_winner_draw:        input.draw,
    match_winner_away:        input.awayWin,
    double_chance_home_draw:  roundOdds(1 / Math.min(0.92, homeP + drawP)),
    double_chance_away_draw:  roundOdds(1 / Math.min(0.92, awayP + drawP)),
    double_chance_home_away:  roundOdds(1 / Math.min(0.92, homeP + awayP)),
    over_1_5:                 input.over15,
    under_4_5:                input.under45,
    win_home_under_4_5:       roundOdds(input.homeWin * 1.18),
    win_away_under_4_5:       roundOdds(input.awayWin * 1.22),
    draw_no_bet_home:         roundOdds(input.homeWin * 0.72),
    draw_no_bet_away:         roundOdds(input.awayWin * 0.74),
    btts_yes:                 input.bttsYes,
    btts_no:                  roundOdds(1 / Math.max(0.05, 1 - 1 / input.bttsYes)),
  };
}

function rowToSnapshot(row: OddsSnapshotRow): MatchOddsSnapshot {
  return {
    matchId: toMatchId(row.match_id),
    markets: row.markets as MatchOddsSnapshot["markets"],
  };
}

export class SupabaseOddsRepository implements OddsRepository {
  private get db() { return getServerClient(); }

  async list(): Promise<readonly MatchOddsSnapshot[]> {
    const { data, error } = await this.db
      .from("odds_snapshots")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(`SupabaseOddsRepository.list: ${error.message}`);
    return (data as OddsSnapshotRow[]).map(rowToSnapshot);
  }

  async getById(matchId: MatchId): Promise<MatchOddsSnapshot | null> {
    return this.findByMatchId(matchId);
  }

  async create(matchId: MatchId, input: OddsInput): Promise<MatchOddsSnapshot> {
    const markets = buildMarketsFromInput(input);
    const { data, error } = await this.db
      .from("odds_snapshots")
      .upsert(
        { match_id: matchId as string, markets },
        { onConflict: "match_id" },
      )
      .select()
      .single();
    if (error) throw new Error(`SupabaseOddsRepository.create: ${error.message}`);
    return rowToSnapshot(data as OddsSnapshotRow);
  }

  async update(
    matchId: MatchId,
    input: Partial<OddsInput>,
  ): Promise<MatchOddsSnapshot | null> {
    const existing = await this.findByMatchId(matchId);
    if (!existing) return null;

    const merged: OddsInput = {
      homeWin:  input.homeWin  ?? existing.markets.match_winner_home,
      draw:     input.draw     ?? existing.markets.match_winner_draw,
      awayWin:  input.awayWin  ?? existing.markets.match_winner_away,
      over15:   input.over15   ?? existing.markets.over_1_5,
      under45:  input.under45  ?? existing.markets.under_4_5,
      bttsYes:  input.bttsYes  ?? existing.markets.btts_yes,
    };
    return this.create(matchId, merged);
  }

  async delete(matchId: MatchId): Promise<boolean> {
    const { error, count } = await this.db
      .from("odds_snapshots")
      .delete({ count: "exact" })
      .eq("match_id", matchId as string);
    if (error) throw new Error(`SupabaseOddsRepository.delete: ${error.message}`);
    return (count ?? 0) > 0;
  }

  async findByMatchId(matchId: MatchId): Promise<MatchOddsSnapshot | null> {
    const { data, error } = await this.db
      .from("odds_snapshots")
      .select("*")
      .eq("match_id", matchId as string)
      .maybeSingle();
    if (error) throw new Error(`SupabaseOddsRepository.findByMatchId: ${error.message}`);
    return data ? rowToSnapshot(data as OddsSnapshotRow) : null;
  }

  async getMarketOdds(
    matchId: MatchId,
    market: OddsMarketKey,
  ): Promise<number | undefined> {
    const snapshot = await this.findByMatchId(matchId);
    return snapshot?.markets[market];
  }
}
