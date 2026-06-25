/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Base types
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Every variable analysed by the system carries:
 *   - its raw numeric value in its natural unit
 *   - a normalised score  [0 – 100]  for cross-variable comparison
 *   - a weight            [0 – 1]    that encodes how much this dimension
 *                                    matters for the final prediction
 *   - the weighted contribution  = normalised_score × weight
 *   - a signal direction   ("positive" raises confidence, "negative" lowers it)
 *   - a human-readable description (used by the Explanation Engine)
 *
 * No external AI is used here.  The scores, weights and narratives are all
 * deterministic rule-based computations — designed so that future agents can
 * override individual fields without touching the rest of the pipeline.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ── Primitive helpers ─────────────────────────────────────────────────────────

/** A number guaranteed to be in [0, 100]. */
export type Score100 = number & { readonly __brand: "Score100" };

export function score100(raw: number): Score100 {
  return Math.max(0, Math.min(100, Math.round(raw))) as Score100;
}

/** A weight in [0, 1]. */
export type Weight = number & { readonly __brand: "Weight" };

export function weight(raw: number): Weight {
  if (raw < 0 || raw > 1) {
    throw new RangeError(`Weight must be in [0,1], got ${raw}`);
  }
  return raw as Weight;
}

// ── Core building block ───────────────────────────────────────────────────────

/**
 * A single scored variable within any intelligence module.
 *
 * @example
 * {
 *   id:           "offensive_strength",
 *   label:        "Fuerza ofensiva",
 *   rawValue:     7.4,
 *   unit:         "/10",
 *   normalised:   74,          // mapped to [0,100]
 *   weight:       0.18,
 *   contribution: 13.32,       // normalised × weight
 *   signal:       "positive",
 *   description:  "Alta producción de gol con 2.1 goles por partido."
 * }
 */
export interface WeightedVariable {
  /** Machine identifier — used for sorting and cross-referencing. */
  readonly id: string;
  /** Human-readable label in Spanish. */
  readonly label: string;
  /** Raw value in its natural unit (goals/match, points, rank, …). */
  readonly rawValue: number;
  /** Unit string for display ("/10", "pts", "FIFA #", "%" …). */
  readonly unit: string;
  /** Normalised score in [0, 100] — higher is always better for the team. */
  readonly normalised: Score100;
  /**
   * Relative importance of this variable for the final confidence score.
   * All weights within one module should sum to ≤ 1 (they can sum to less
   * than 1 if some contribution comes from external context).
   */
  readonly weight: Weight;
  /**
   * Weighted contribution to the module score.
   * contribution = normalised × weight
   * Summing all contributions gives the module's overall score.
   */
  readonly contribution: number;
  /**
   * Whether this variable currently works in favour of the team/pick.
   * "positive"  → increases confidence / expected value
   * "negative"  → decreases confidence / increases risk
   * "neutral"   → informative but not directional in the current context
   */
  readonly signal: "positive" | "negative" | "neutral";
  /** One-sentence professional explanation of why this value matters here. */
  readonly description: string;
}

// ── Module-level aggregate ────────────────────────────────────────────────────

/**
 * The aggregated result of one intelligence module.
 * Contains all individual variables plus the rolled-up score.
 */
export interface IntelligenceModuleResult {
  /** Unique module identifier. */
  readonly moduleId: string;
  /** Display name. */
  readonly moduleName: string;
  /**
   * Overall score for this module in [0, 100].
   * Computed as the sum of all contributions (normalised × weight).
   */
  readonly score: Score100;
  /** Ordered array of all scored variables (descending by contribution). */
  readonly variables: readonly WeightedVariable[];
  /** Single headline sentence summarising the module's finding. */
  readonly headline: string;
}

// ── Team Intelligence output ──────────────────────────────────────────────────

export interface TeamIntelligenceReport {
  readonly teamId: string;
  readonly teamName: string;

  /** Nine independent dimension scores. */
  readonly offensiveStrength:  WeightedVariable;
  readonly defensiveStrength:  WeightedVariable;
  readonly recentForm:         WeightedVariable;
  readonly stability:          WeightedVariable;
  readonly consistency:        WeightedVariable;
  readonly matchPressure:      WeightedVariable;
  readonly motivation:         WeightedVariable;
  readonly fatigue:            WeightedVariable;
  readonly rotationRisk:       WeightedVariable;

  /** Ordered list of all nine variables for the Explanation Engine. */
  readonly variables: readonly WeightedVariable[];

  /** Composite team power score [0-100]. */
  readonly overallScore: Score100;

  /** Professional narrative paragraph (2-4 sentences). */
  readonly narrative: string;
}

// ── Player / Squad Intelligence output ───────────────────────────────────────

export interface PlayerImpactReport {
  readonly playerId: string;
  readonly playerName: string;
  readonly position: string;

  readonly importance:          WeightedVariable;  // how central to the system
  readonly offensiveImpact:     WeightedVariable;
  readonly defensiveImpact:     WeightedVariable;
  readonly physicalCondition:   WeightedVariable;  // 100 = fully fit
  readonly tacticalInfluence:   WeightedVariable;
  readonly replacementQuality:  WeightedVariable;  // 100 = excellent cover

  readonly variables: readonly WeightedVariable[];
  readonly overallImpact: Score100;
  readonly isKeyRisk: boolean;  // true if injured/doubtful AND high importance
  readonly narrative: string;
}

export interface SquadIntelligenceReport {
  readonly teamId: string;
  readonly players: readonly PlayerImpactReport[];

  /** Top 3 most impactful players. */
  readonly keyPlayers: readonly PlayerImpactReport[];

  /** Players whose absence would significantly hurt the team. */
  readonly injuryRisks: readonly PlayerImpactReport[];

  /** Overall squad quality score [0-100]. */
  readonly squadScore: Score100;

  /** Average replacement depth score — how well the bench can cover losses. */
  readonly depthScore: Score100;

  readonly narrative: string;
}

// ── Match Intelligence output ─────────────────────────────────────────────────

export interface HeadToHeadRecord {
  readonly homeWins: number;
  readonly draws: number;
  readonly awayWins: number;
  readonly totalMeetings: number;
  /** Description of the historical pattern if meaningful. */
  readonly pattern: string;
}

export interface MatchIntelligenceReport {
  readonly matchId: string;
  readonly homeTeamId: string;
  readonly awayTeamId: string;

  readonly homeTeamReport:   TeamIntelligenceReport;
  readonly awayTeamReport:   TeamIntelligenceReport;
  readonly homeSquadReport:  SquadIntelligenceReport;
  readonly awaySquadReport:  SquadIntelligenceReport;

  /** Normalised power differential: home − away in [−100, +100]. */
  readonly powerDifferential: number;

  readonly headToHead: HeadToHeadRecord;

  /**
   * Errors from the memory store that are relevant to this match type.
   * Injected by the engine at analysis time.
   */
  readonly relevantErrors: readonly {
    readonly matchLabel: string;
    readonly errorReason: string;
    readonly lessonLearned: string;
    readonly category: string;
  }[];

  /** Context risk signals. */
  readonly tightMatchRisk:  number;  // 0-10
  readonly lowBlockRisk:    number;  // 0-10
  readonly goalExpectation: number;  // expected total goals

  /** Overall match complexity score [0-100]. Higher = harder to predict. */
  readonly complexityScore: Score100;

  readonly narrative: string;
}

// ── Market Intelligence output ────────────────────────────────────────────────

export interface MarketIntelligenceReport {
  readonly marketKey: string;
  readonly marketLabel: string;

  /** Raw odds offered by the bookmaker. */
  readonly bookmakerOdds: number;

  /** The engine's estimated true probability. */
  readonly estimatedProbability: number;

  readonly impliedProbability: number;  // 1 / bookmakerOdds
  readonly fairOdds: number;            // 1 / estimatedProbability
  readonly edge: number;                // estimatedProbability − impliedProbability

  readonly oddsValue:    WeightedVariable;
  readonly edgeStrength: WeightedVariable;
  readonly riskLevel:    WeightedVariable;
  readonly confidence:   WeightedVariable;
  readonly volatility:   WeightedVariable;

  readonly variables: readonly WeightedVariable[];

  /** Composite market attractiveness score [0-100]. */
  readonly attractivenessScore: Score100;

  readonly classification: "no_bet" | "low_value" | "medium_value" | "high_value_high_risk";

  readonly narrative: string;
}

// ── Explanation Engine output ─────────────────────────────────────────────────

/**
 * A single entry in the ranked list of variables that most influenced
 * the final prediction.
 */
export interface ExplainedVariable {
  readonly rank: number;
  readonly id: string;
  readonly label: string;
  readonly moduleSource: string;    // which module produced this variable
  readonly signal: "positive" | "negative" | "neutral";
  readonly contribution: number;    // weighted contribution value
  readonly description: string;
}

/**
 * A scenario that could invalidate the prediction at match time.
 */
export interface BreakingScenario {
  readonly id: string;
  readonly trigger: string;          // "Si X ocurre…"
  readonly impact: "low" | "medium" | "high" | "critical";
  readonly affectedPick: string;
  readonly description: string;
}

/**
 * The full, structured output of the Prediction Explanation Engine.
 *
 * This is the object that the dashboard renders as a "professional analyst report".
 * Future AI agents will enrich individual fields (e.g. richer narratives) without
 * changing the contract.
 */
export interface PredictionExplanation {
  readonly matchId: string;
  readonly generatedAt: string;  // ISO datetime

  /** ── Core recommendation ── */
  readonly recommendedPick: string;
  readonly recommendedMarket: string;
  readonly finalConfidence: Score100;    // [0-100]
  readonly confidenceLevel: "low" | "medium" | "high" | "very_high";
  readonly finalVerdict: string;         // one authoritative sentence

  /** ── Variable ranking ── */
  readonly top10Variables: readonly ExplainedVariable[];

  /**
   * Variables that raised confidence beyond the baseline.
   * Ordered by contribution descending.
   */
  readonly confidenceBuilders: readonly ExplainedVariable[];

  /**
   * Variables that reduced confidence or introduced risk.
   * Ordered by contribution descending (most damaging first).
   */
  readonly confidenceReducers: readonly ExplainedVariable[];

  /** ── Memory integration ── */
  readonly historicalErrorsConsidered: readonly {
    readonly matchLabel: string;
    readonly lesson: string;
    readonly adjustment: string;  // how it modified the current prediction
  }[];

  /** ── Risk scenarios ── */
  readonly breakingScenarios: readonly BreakingScenario[];

  /** ── Module sub-reports (for deep-dive views) ── */
  readonly homeTeamIntelligence:  TeamIntelligenceReport;
  readonly awayTeamIntelligence:  TeamIntelligenceReport;
  readonly homeSquadIntelligence: SquadIntelligenceReport;
  readonly awaySquadIntelligence: SquadIntelligenceReport;
  readonly matchIntelligence:     MatchIntelligenceReport;
  readonly marketIntelligence:    MarketIntelligenceReport;

  /** ── Narrative sections ── */
  readonly executiveSummary: string;   // 3-4 sentences — the "TL;DR" for the analyst
  readonly tacticalContext: string;    // why the tactical matchup matters
  readonly valueContext: string;       // why the market has/lacks edge
  readonly riskContext: string;        // what could go wrong
  readonly fullAnalysis: string;       // complete multi-paragraph professional report
}

// ── Weights registry ──────────────────────────────────────────────────────────
// Centralised so future agents / config files can override them without touching
// each module individually.

export interface IntelligenceWeights {
  readonly team: {
    readonly offensiveStrength: Weight;
    readonly defensiveStrength: Weight;
    readonly recentForm:        Weight;
    readonly stability:         Weight;
    readonly consistency:       Weight;
    readonly matchPressure:     Weight;
    readonly motivation:        Weight;
    readonly fatigue:           Weight;
    readonly rotationRisk:      Weight;
  };
  readonly player: {
    readonly importance:         Weight;
    readonly offensiveImpact:    Weight;
    readonly defensiveImpact:    Weight;
    readonly physicalCondition:  Weight;
    readonly tacticalInfluence:  Weight;
    readonly replacementQuality: Weight;
  };
  readonly market: {
    readonly oddsValue:    Weight;
    readonly edgeStrength: Weight;
    readonly riskLevel:    Weight;
    readonly confidence:   Weight;
    readonly volatility:   Weight;
  };
  readonly explanation: {
    /** How much team intelligence contributes to the final confidence. */
    readonly teamIntelligence:   Weight;
    /** How much squad intelligence contributes. */
    readonly squadIntelligence:  Weight;
    /** How much market intelligence contributes. */
    readonly marketIntelligence: Weight;
    /** Memory / historical adjustment multiplier (0 = ignore, 1 = full). */
    readonly memoryAdjustment:   Weight;
  };
}

/**
 * Default weight configuration.
 * Tuned for World Cup group stage matches with available data.
 * Adjust these as the system learns.
 */
export const DEFAULT_WEIGHTS: IntelligenceWeights = {
  team: {
    offensiveStrength: weight(0.18),
    defensiveStrength: weight(0.16),
    recentForm:        weight(0.16),
    stability:         weight(0.10),
    consistency:       weight(0.09),
    matchPressure:     weight(0.09),
    motivation:        weight(0.10),
    fatigue:           weight(0.06),
    rotationRisk:      weight(0.06),
    // sum = 1.00
  },
  player: {
    importance:         weight(0.25),
    offensiveImpact:    weight(0.20),
    defensiveImpact:    weight(0.18),
    physicalCondition:  weight(0.17),
    tacticalInfluence:  weight(0.12),
    replacementQuality: weight(0.08),
    // sum = 1.00
  },
  market: {
    oddsValue:    weight(0.28),
    edgeStrength: weight(0.30),
    riskLevel:    weight(0.18),
    confidence:   weight(0.16),
    volatility:   weight(0.08),
    // sum = 1.00
  },
  explanation: {
    teamIntelligence:   weight(0.40),
    squadIntelligence:  weight(0.20),
    marketIntelligence: weight(0.30),
    memoryAdjustment:   weight(0.10),
  },
};
