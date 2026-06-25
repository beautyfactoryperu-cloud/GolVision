import type { MatchId, MatchOddsSnapshot, OddsMarketKey } from "@/types";

/** The six core odds markets accepted as input. */
export interface OddsInput {
  readonly homeWin:  number;
  readonly draw:     number;
  readonly awayWin:  number;
  readonly over15:   number;
  readonly under45:  number;
  readonly bttsYes:  number;
}

/**
 * OddsRepository — contract for betting odds persistence.
 *
 * One MatchOddsSnapshot per match (upsert semantics: create = upsert).
 */
export interface OddsRepository {
  /** Return all stored odds snapshots. */
  list(): Promise<readonly MatchOddsSnapshot[]>;

  /**
   * Return the odds snapshot for a given match, or null.
   * Primary lookup key is matchId — identical to findByMatchId.
   */
  getById(matchId: MatchId): Promise<MatchOddsSnapshot | null>;

  /**
   * Save or replace odds for a match.
   * Returns the full snapshot with all derived market keys.
   */
  create(matchId: MatchId, input: OddsInput): Promise<MatchOddsSnapshot>;

  /**
   * Partially update existing odds for a match.
   * Returns null if no snapshot exists for that match.
   */
  update(
    matchId: MatchId,
    input: Partial<OddsInput>,
  ): Promise<MatchOddsSnapshot | null>;

  /** Remove the odds snapshot for a match. */
  delete(matchId: MatchId): Promise<boolean>;

  /** Alias for getById — makes intent explicit in queries. */
  findByMatchId(matchId: MatchId): Promise<MatchOddsSnapshot | null>;

  /** Get a specific market's odds for a match. */
  getMarketOdds(
    matchId: MatchId,
    market: OddsMarketKey,
  ): Promise<number | undefined>;
}
