import type {
  AnalysisPick,
  MatchEvalFactors,
  Probability,
  ValueAssessment,
  ValueClassification,
  ValuedPick,
} from "@/types";
import { probability } from "@/types";
import type { MatchId, OddsMarketKey } from "@/types";
import { getMergedMatchOdds } from "@/src/manual/stores/oddsStore";

export interface ValueCalculationInput {
  readonly matchId: MatchId;
  readonly pick: AnalysisPick;
  readonly isAggressive?: boolean;
  readonly isAvoid?: boolean;
  readonly factors?: MatchEvalFactors;
}

const LOW_EDGE = 0.03;
const MEDIUM_EDGE = 0.08;

export function impliedProbabilityFromOdds(decimalOdds: number): Probability {
  if (decimalOdds <= 1) {
    throw new RangeError(`Decimal odds must be > 1, got ${decimalOdds}`);
  }
  return probability(1 / decimalOdds);
}

export function fairOddsFromProbability(estimatedProbability: number): number {
  if (estimatedProbability <= 0 || estimatedProbability >= 1) {
    return 999;
  }
  return Math.round((1 / estimatedProbability) * 100) / 100;
}

export function calculateEdge(
  estimatedProbability: number,
  decimalOdds: number,
): number {
  return estimatedProbability * decimalOdds - 1;
}

export function hasPositiveValue(
  estimatedProbability: number,
  decimalOdds: number,
): boolean {
  const fair = fairOddsFromProbability(estimatedProbability);
  return decimalOdds >= fair && calculateEdge(estimatedProbability, decimalOdds) > 0;
}

export function classifyValue(
  estimatedProbability: number,
  decimalOdds: number,
  options: {
    readonly isAggressive?: boolean;
    readonly isAvoid?: boolean;
    readonly highRisk?: boolean;
  } = {},
): ValueClassification {
  const fair = fairOddsFromProbability(estimatedProbability);
  const edge = calculateEdge(estimatedProbability, decimalOdds);

  if (options.isAvoid || decimalOdds < fair || edge <= 0) {
    return "no_bet";
  }

  if (edge < LOW_EDGE) {
    return "low_value";
  }

  if (edge < MEDIUM_EDGE) {
    return "medium_value";
  }

  if (options.isAggressive || options.highRisk) {
    return "high_value_high_risk";
  }

  return "medium_value";
}

export function assessPickValue(input: ValueCalculationInput): ValueAssessment {
  const mockOdds = resolveOddsForPick(input.matchId, input.pick);
  const estimatedProbability = input.pick.estimatedProbability;
  const impliedProbability = impliedProbabilityFromOdds(mockOdds);
  const fairOdds = fairOddsFromProbability(estimatedProbability);
  const edge = calculateEdge(estimatedProbability, mockOdds);

  const highRisk =
    (input.factors?.tightMatchRisk ?? 0) >= 6 ||
    (input.factors?.lowBlockRisk ?? 0) >= 7 ||
    Boolean(input.isAggressive);

  const classification = classifyValue(estimatedProbability, mockOdds, {
    isAggressive: input.isAggressive,
    isAvoid: input.isAvoid,
    highRisk,
  });

  return {
    mockOdds,
    estimatedProbability,
    impliedProbability,
    fairOdds,
    edge: Math.round(edge * 1000) / 1000,
    hasPositiveValue: classification !== "no_bet",
    classification,
  };
}

export function enrichPickWithValue(
  matchIdValue: MatchId,
  pick: AnalysisPick,
  options: Omit<ValueCalculationInput, "matchId" | "pick"> = {},
): ValuedPick {
  const value = assessPickValue({
    matchId: matchIdValue,
    pick,
    ...options,
  });

  return { ...pick, value };
}

export function enrichPicksWithValue(
  matchIdValue: MatchId,
  picks: {
    conservativePick: AnalysisPick;
    valuePick: AnalysisPick;
    aggressivePick: AnalysisPick;
    picksToAvoid: AnalysisPick[];
  },
  factors: MatchEvalFactors,
): {
  conservativePick: ValuedPick;
  valuePick: ValuedPick;
  aggressivePick: ValuedPick;
  picksToAvoid: ValuedPick[];
} {
  return {
    conservativePick: enrichPickWithValue(matchIdValue, picks.conservativePick, {
      factors,
    }),
    valuePick: enrichPickWithValue(matchIdValue, picks.valuePick, { factors }),
    aggressivePick: enrichPickWithValue(matchIdValue, picks.aggressivePick, {
      factors,
      isAggressive: true,
    }),
    picksToAvoid: picks.picksToAvoid.map((pick) =>
      enrichPickWithValue(matchIdValue, pick, { factors, isAvoid: true }),
    ),
  };
}

function resolveOddsForPick(
  matchIdValue: MatchId,
  pick: AnalysisPick,
): number {
  const snapshot = getMergedMatchOdds(matchIdValue);
  if (!snapshot) return 2.0;

  const key = mapPickToOddsKey(pick);
  return snapshot.markets[key] ?? fallbackOdds(snapshot, pick);
}

function mapPickToOddsKey(pick: AnalysisPick): OddsMarketKey {
  const { market, selection } = pick;

  if (market === "match_winner") {
    if (selection === "home_win") return "match_winner_home";
    if (selection === "away_win") return "match_winner_away";
    return "match_winner_draw";
  }

  if (market === "double_chance") {
    if (selection.includes("away") && !selection.includes("home")) {
      return "double_chance_away_draw";
    }
    if (selection === "draw_or_home" || selection.includes("home")) {
      return "double_chance_home_draw";
    }
    return "double_chance_home_away";
  }

  if (market === "draw") return "match_winner_draw";

  if (market === "over_under_1_5") {
    return selection === "over_1_5" ? "over_1_5" : "under_4_5";
  }

  if (market === "over_under_2_5") {
    return selection === "over_2_5" ? "over_1_5" : "under_4_5";
  }

  if (market === "over_under_4_5") {
    return selection === "under_4_5" ? "under_4_5" : "over_1_5";
  }

  if (market === "both_teams_score") {
    return selection === "btts_yes" ? "btts_yes" : "btts_no";
  }

  if (market === "asian_handicap") {
    return selection.includes("away")
      ? "draw_no_bet_away"
      : "draw_no_bet_home";
  }

  return "double_chance_home_draw";
}

function fallbackOdds(
  snapshot: NonNullable<ReturnType<typeof getMergedMatchOdds>>,
  pick: AnalysisPick,
): number {
  if (pick.market === "over_under_4_5") return snapshot.markets.under_4_5;
  if (pick.market === "over_under_1_5") return snapshot.markets.over_1_5;
  return snapshot.markets.double_chance_home_draw;
}
