/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Source Reliability — Types
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The system classifies every data source into five trust tiers.
 * Higher trust → less manual review needed, higher weight in predictions.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ── Trust tiers ───────────────────────────────────────────────────────────────

/**
 * Five-level trust hierarchy for data sources.
 *
 * official      → FIFA, UEFA, CBF, the FA … official governing bodies.
 * high_trust    → reputable data aggregators (Opta, StatsBomb, FBref, etc.)
 *                 or the system's own admin panel (manual_admin).
 * medium_trust  → sports journalists, club official channels, major press.
 * low_trust     → blogs, minor outlets, unverified social media accounts.
 * rumor         → anonymous accounts, unverified Telegram/X rumours.
 */
export type SourceTier =
  | "official"
  | "high_trust"
  | "medium_trust"
  | "low_trust"
  | "rumor";

// ── Source definition ─────────────────────────────────────────────────────────

export interface DataSource {
  /** Unique machine identifier. */
  readonly id:          string;
  /** Human-readable display name. */
  readonly name:        string;
  readonly tier:        SourceTier;
  /**
   * Baseline reliability score [0-100].
   * Used as the default `confidence` value when the caller doesn't supply one.
   * Reduced further if data is stale (see `computeAdjustedReliability`).
   */
  readonly baseScore:   number;
  readonly description: string;
  /**
   * Which entity types this source is authoritative for.
   * Empty array = no particular specialisation, used for all types.
   */
  readonly authoritative: readonly string[];
}

// ── Reliability assessment ────────────────────────────────────────────────────

export interface ReliabilityAssessment {
  readonly sourceId:            string;
  readonly sourceName:          string;
  readonly tier:                SourceTier;
  /** Adjusted score after staleness penalty. [0-100] */
  readonly reliabilityScore:    number;
  /** True if this datum should be incorporated into prediction without review. */
  readonly canImpactPrediction: boolean;
  /**
   * True if the analyst should confirm this datum before it feeds the engine.
   * Always true for tiers low_trust / rumor.
   * Also true for high-impact data from medium_trust.
   */
  readonly requiresConfirmation: boolean;
  /** Hours since `observedAt`. Used to compute the staleness penalty. */
  readonly dataAgeHours:        number;
  /** One-sentence summary for the audit log. */
  readonly reasoning:           string;
}
