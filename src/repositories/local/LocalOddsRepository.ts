/**
 * LocalOddsRepository
 * Wraps oddsStore. One MatchOddsSnapshot per match (upsert semantics).
 */
import type { MatchId, MatchOddsSnapshot, OddsMarketKey } from "@/types";
import type { OddsInput, OddsRepository } from "../interfaces/OddsRepository";
import {
  addManualOdds,
  getManualOddsEntries,
  getMarketOddsMerged,
  getMergedMatchOdds,
} from "@/src/manual/stores/oddsStore";

export class LocalOddsRepository implements OddsRepository {
  async list(): Promise<readonly MatchOddsSnapshot[]> {
    return getManualOddsEntries();
  }

  async getById(matchId: MatchId): Promise<MatchOddsSnapshot | null> {
    return getMergedMatchOdds(matchId) ?? null;
  }

  async create(matchId: MatchId, input: OddsInput): Promise<MatchOddsSnapshot> {
    // addManualOdds has upsert semantics — replaces if already exists.
    return addManualOdds(matchId, input);
  }

  async update(
    matchId: MatchId,
    input: Partial<OddsInput>,
  ): Promise<MatchOddsSnapshot | null> {
    const existing = getMergedMatchOdds(matchId);
    if (!existing) return null;

    // Merge partial update with existing six markets.
    const merged: OddsInput = {
      homeWin:  input.homeWin  ?? existing.markets.match_winner_home,
      draw:     input.draw     ?? existing.markets.match_winner_draw,
      awayWin:  input.awayWin  ?? existing.markets.match_winner_away,
      over15:   input.over15   ?? existing.markets.over_1_5,
      under45:  input.under45  ?? existing.markets.under_4_5,
      bttsYes:  input.bttsYes  ?? existing.markets.btts_yes,
    };
    return addManualOdds(matchId, merged);
  }

  async delete(_matchId: MatchId): Promise<boolean> {
    // Not supported by the in-memory store.
    return false;
  }

  async findByMatchId(matchId: MatchId): Promise<MatchOddsSnapshot | null> {
    return this.getById(matchId);
  }

  async getMarketOdds(
    matchId: MatchId,
    market: OddsMarketKey,
  ): Promise<number | undefined> {
    return getMarketOddsMerged(matchId, market);
  }
}
