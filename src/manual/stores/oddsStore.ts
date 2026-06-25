import type { MatchId, MatchOddsSnapshot, OddsMarketKey } from "@/types";
import { matchId as toMatchId } from "@/types";
import { MOCK_ODDS_BY_MATCH } from "@/src/data/mockOdds";
import { logActivity } from "./activityLogStore";

const manualOdds = new Map<MatchId, MatchOddsSnapshot>();

function roundOdds(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildMarketsFromInput(input: {
  readonly homeWin: number;
  readonly draw: number;
  readonly awayWin: number;
  readonly over15: number;
  readonly under45: number;
  readonly bttsYes: number;
}): MatchOddsSnapshot["markets"] {
  const homeWinP = 1 / input.homeWin;
  const drawP = 1 / input.draw;
  const awayWinP = 1 / input.awayWin;

  return {
    match_winner_home: input.homeWin,
    match_winner_draw: input.draw,
    match_winner_away: input.awayWin,
    double_chance_home_draw: roundOdds(1 / Math.min(0.92, homeWinP + drawP)),
    double_chance_away_draw: roundOdds(1 / Math.min(0.92, awayWinP + drawP)),
    double_chance_home_away: roundOdds(1 / Math.min(0.92, homeWinP + awayWinP)),
    over_1_5: input.over15,
    under_4_5: input.under45,
    win_home_under_4_5: roundOdds(input.homeWin * 1.18),
    win_away_under_4_5: roundOdds(input.awayWin * 1.22),
    draw_no_bet_home: roundOdds(input.homeWin * 0.72),
    draw_no_bet_away: roundOdds(input.awayWin * 0.74),
    btts_yes: input.bttsYes,
    btts_no: roundOdds(1 / Math.max(0.05, 1 - 1 / input.bttsYes)),
  };
}

export function addManualOdds(
  matchIdValue: MatchId,
  input: {
    readonly homeWin: number;
    readonly draw: number;
    readonly awayWin: number;
    readonly over15: number;
    readonly under45: number;
    readonly bttsYes: number;
  },
): MatchOddsSnapshot {
  const snapshot: MatchOddsSnapshot = {
    matchId: matchIdValue,
    markets: buildMarketsFromInput(input),
  };
  manualOdds.set(matchIdValue, snapshot);
  logActivity("odds", `Cuotas añadidas/actualizadas para ${matchIdValue}`);
  return snapshot;
}

export function getMergedMatchOdds(
  matchIdValue: MatchId,
): MatchOddsSnapshot | undefined {
  return manualOdds.get(matchIdValue) ?? MOCK_ODDS_BY_MATCH.get(matchIdValue);
}

export function getManualOddsEntries(): readonly MatchOddsSnapshot[] {
  return [...manualOdds.values()];
}

export function getMarketOddsMerged(
  matchIdValue: MatchId,
  market: OddsMarketKey,
): number | undefined {
  return getMergedMatchOdds(matchIdValue)?.markets[market];
}

export function getManualOddsCount(): number {
  return manualOdds.size;
}
