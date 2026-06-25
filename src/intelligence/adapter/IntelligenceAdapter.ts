/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Engine Adapter
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Bridges the existing `analyzeMatch` engine output with the Intelligence Core.
 *
 * The existing engine produces `MatchAnalysisResult`.
 * The Intelligence Core needs `PredictionExplanationInput`.
 * This adapter translates between the two without modifying either.
 *
 * Call `buildExplanationFromAnalysis()` to get a full `PredictionExplanation`
 * for any match that the engine has already analysed.
 *
 * IMPORTANT: This file is the ONLY coupling point between the legacy engine
 * and the new Intelligence Core. If the engine changes, only this file needs
 * to be updated.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { MatchAnalysisWithMatch } from "@/types";
import type { PredictionError } from "@/types";
import type { TacticalProfile } from "@/types";
import { PLAYERS_BY_TEAM, INJURIES_BY_TEAM } from "@/data";

import { analyseTeam }       from "../team/TeamIntelligence";
import { analyseSquad }      from "../player/PlayerIntelligence";
import { analyseMatch }      from "../match/MatchIntelligence";
import { analyseMarket }     from "../market/MarketIntelligence";
import { explainPrediction } from "../explanation/PredictionExplanationEngine";
import type { PredictionExplanation } from "../types";
import type { PlayerInjuryInfo } from "../player/PlayerIntelligence";

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Map InjuryStatus from the existing type to the Intelligence Core's type. */
function mapInjuryStatus(status: string): PlayerInjuryInfo["status"] {
  const map: Record<string, PlayerInjuryInfo["status"]> = {
    fit:        "fit",
    recovering: "recovering",
    doubtful:   "doubtful",
    out:        "out",
  };
  return map[status] ?? "fit";
}

/** Infer a tactical profile for the explanation context. */
function inferProfile(
  offensiveStrength: number,
  defensiveStrength: number,
): TacticalProfile {
  if (offensiveStrength >= 7) return "possession_attack";
  if (defensiveStrength >= 7 && offensiveStrength <= 4) return "low_block";
  if (offensiveStrength >= 5) return "balanced";
  return "counter_attack";
}

// ── Main export ───────────────────────────────────────────────────────────────

export interface AdapterOptions {
  /** Past prediction errors to surface as memory context. */
  readonly predictionErrors?: readonly PredictionError[];
  /** Head-to-head record if available. */
  readonly headToHead?: {
    readonly homeWins?: number;
    readonly draws?: number;
    readonly awayWins?: number;
  };
}

/**
 * Takes an already-computed `MatchAnalysisWithMatch` (output of the existing
 * `analyzeMatch` engine) and produces a full `PredictionExplanation` from the
 * Intelligence Core.
 *
 * No engine logic is duplicated — this adapter only reads from the analysis
 * result and feeds the Intelligence Core modules.
 */
export function buildExplanationFromAnalysis(
  analysis: MatchAnalysisWithMatch,
  opts: AdapterOptions = {},
): PredictionExplanation {
  const { match: matchWithTeams, factors } = analysis;
  const { homeTeam, awayTeam, match } = matchWithTeams;

  const homePlayers  = PLAYERS_BY_TEAM.get(homeTeam.id)  ?? [];
  const awayPlayers  = PLAYERS_BY_TEAM.get(awayTeam.id)  ?? [];
  const homeInjuries = INJURIES_BY_TEAM.get(homeTeam.id) ?? [];
  const awayInjuries = INJURIES_BY_TEAM.get(awayTeam.id) ?? [];

  const toPlayerInjuryInfo = (inj: import("@/types").Injury): PlayerInjuryInfo => ({
    playerId: inj.playerId,
    status:   mapInjuryStatus(inj.status),
    severity: (inj.severity as PlayerInjuryInfo["severity"]) ?? "minor",
  });

  // ── 1. Team Intelligence ───────────────────────────────────────────────────
  const homeTacticalProfile = factors.homeTacticalProfile ??
    inferProfile(factors.home.offensiveStrength, factors.home.defensiveStrength);
  const awayTacticalProfile = factors.awayTacticalProfile ??
    inferProfile(factors.away.offensiveStrength, factors.away.defensiveStrength);

  const homeTeamIntelligence = analyseTeam({
    team: homeTeam,
    factors: factors.home,
    tacticalProfile: homeTacticalProfile,
  });

  const awayTeamIntelligence = analyseTeam({
    team: awayTeam,
    factors: factors.away,
    tacticalProfile: awayTacticalProfile,
  });

  // ── 2. Squad Intelligence ──────────────────────────────────────────────────
  const homeSquadIntelligence = analyseSquad({
    players: homePlayers,
    injuries: homeInjuries.map(toPlayerInjuryInfo),
  });

  const awaySquadIntelligence = analyseSquad({
    players: awayPlayers,
    injuries: awayInjuries.map(toPlayerInjuryInfo),
  });

  // ── 3. Relevant memory errors ─────────────────────────────────────────────
  const relevantErrors = (opts.predictionErrors ?? [])
    .filter((e) =>
      e.matchId === match.id ||
      // Also surface errors for similar failure patterns
      e.category === "underestimated_team" ||
      e.category === "overestimated_goals" ||
      e.category === "fatigue_rotation",
    )
    .slice(0, 4)
    .map((e) => ({
      matchLabel:    e.matchLabel,
      errorReason:   e.errorReason,
      lessonLearned: e.lessonLearned,
      category:      e.category,
    }));

  // ── 4. Match Intelligence ──────────────────────────────────────────────────
  const matchIntelligence = analyseMatch({
    matchId:             match.id,
    homeTeamReport:      homeTeamIntelligence,
    awayTeamReport:      awayTeamIntelligence,
    homeSquadReport:     homeSquadIntelligence,
    awaySquadReport:     awaySquadIntelligence,
    tightMatchRisk:      factors.tightMatchRisk,
    lowBlockRisk:        factors.lowBlockRisk,
    goalExpectation:     factors.goalExpectation,
    relevantErrors,
    headToHead:          opts.headToHead,
  });

  // ── 5. Market Intelligence (using the conservative pick as primary market) ─
  const primaryPick = analysis.conservativePick;
  const marketIntelligence = analyseMarket({
    marketKey:            primaryPick.market,
    marketLabel:          primaryPick.label,
    bookmakerOdds:        primaryPick.value.mockOdds,
    estimatedProbability: primaryPick.value.estimatedProbability,
    matchComplexity:      matchIntelligence.complexityScore,
  });

  // ── 6. Prediction Explanation Engine ──────────────────────────────────────
  return explainPrediction({
    matchId:              match.id,
    recommendedPick:      primaryPick.label,
    recommendedMarket:    primaryPick.market,
    homeTeamIntelligence,
    awayTeamIntelligence,
    homeSquadIntelligence,
    awaySquadIntelligence,
    matchIntelligence,
    marketIntelligence,
  });
}
