import type {
  Match,
  MatchId,
  MatchStatus,
  WorldCupGroup,
} from "@/types";

/**
 * Input for creating a new match without system-generated fields.
 * The repository implementation is responsible for assigning id / timestamps.
 */
export type CreateManualMatchInput = Omit<
  Match,
  "id" | "createdAt" | "updatedAt" | "score" | "minute"
> & {
  readonly score?:  Match["score"];
  readonly minute?: Match["minute"];
};

export type UpdateMatchInput = Partial<
  Omit<Match, "id" | "createdAt" | "homeTeamId" | "awayTeamId">
>;

export interface MatchFilter {
  readonly status?: MatchStatus;
  readonly group?:  WorldCupGroup;
  readonly stage?:  Match["stage"];
}

/**
 * MatchRepository — contract for all match persistence operations.
 *
 * All methods are async so both local (sync-wrapped) and
 * remote implementations (Supabase, REST) satisfy the interface.
 */
export interface MatchRepository {
  /** Return all matches, optionally filtered. */
  list(filter?: MatchFilter): Promise<readonly Match[]>;

  /** Return a single match by ID, or null if not found. */
  getById(id: MatchId): Promise<Match | null>;

  /**
   * Persist a new match and return the stored entity with generated id
   * and timestamps.
   */
  create(input: CreateManualMatchInput): Promise<Match>;

  /**
   * Apply a partial patch to an existing match.
   * Returns the updated entity or null if not found.
   */
  update(id: MatchId, patch: UpdateMatchInput): Promise<Match | null>;

  /**
   * Record the final score and set match status to "finished".
   * Returns the updated entity or null if not found.
   */
  setResult(
    id: MatchId,
    homeGoals: number,
    awayGoals: number,
    status?: MatchStatus,
  ): Promise<Match | null>;

  /**
   * Soft or hard delete a match.
   * Returns true if the entity was found and removed.
   * Local implementation may return false (deletion not supported).
   */
  delete(id: MatchId): Promise<boolean>;

  /** Convenience filters. */
  findByGroup(group: WorldCupGroup): Promise<readonly Match[]>;
  findByStatus(status: MatchStatus): Promise<readonly Match[]>;
}
