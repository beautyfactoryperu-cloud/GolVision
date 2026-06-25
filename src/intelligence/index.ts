/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Public API
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Entry point for the Intelligence Core. Re-exports all public types and
 * functions from each module.
 *
 * Usage pattern:
 *   import { analyseTeam, analyseSquad, analyseMarket,
 *            analyseMatch, explainPrediction } from "@/src/intelligence";
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ── Types ─────────────────────────────────────────────────────────────────────
export type {
  Score100,
  Weight,
  WeightedVariable,
  IntelligenceModuleResult,
  TeamIntelligenceReport,
  PlayerImpactReport,
  SquadIntelligenceReport,
  HeadToHeadRecord,
  MatchIntelligenceReport,
  MarketIntelligenceReport,
  ExplainedVariable,
  BreakingScenario,
  PredictionExplanation,
  IntelligenceWeights,
} from "./types";

export { score100, weight, DEFAULT_WEIGHTS } from "./types";

// ── Team module ───────────────────────────────────────────────────────────────
export type { TeamIntelligenceInput } from "./team/TeamIntelligence";
export { analyseTeam } from "./team/TeamIntelligence";

// ── Player module ─────────────────────────────────────────────────────────────
export type { PlayerInjuryInfo, PlayerIntelligenceInput } from "./player/PlayerIntelligence";
export { analyseSquad } from "./player/PlayerIntelligence";

// ── Match module ──────────────────────────────────────────────────────────────
export type { RelevantError, MatchIntelligenceInput } from "./match/MatchIntelligence";
export { analyseMatch } from "./match/MatchIntelligence";

// ── Market module ─────────────────────────────────────────────────────────────
export type { MarketIntelligenceInput } from "./market/MarketIntelligence";
export { analyseMarket } from "./market/MarketIntelligence";

// ── Explanation Engine ────────────────────────────────────────────────────────
export type { PredictionExplanationInput } from "./explanation/PredictionExplanationEngine";
export { explainPrediction } from "./explanation/PredictionExplanationEngine";
