import type { MatchOddsSnapshot } from "@/types";
import { matchId, type MatchId } from "@/types";

/** Margen de la casa aplicado sobre probabilidades justas. */
const BOOK_MARGIN = 1.06;

interface MatchOddsSeed {
  readonly id: string;
  readonly homeCode: string;
  readonly awayCode: string;
  readonly homeWin: number;
  readonly draw: number;
  readonly awayWin: number;
  readonly over15: number;
  readonly under45: number;
  readonly bttsYes: number;
}

function roundOdds(value: number): number {
  return Math.round(value * 100) / 100;
}

function withMargin(trueProb: number): number {
  return roundOdds(Math.max(1.05, BOOK_MARGIN / trueProb));
}

function buildMarkets(seed: MatchOddsSeed): MatchOddsSnapshot["markets"] {
  const homeWinP = 1 / seed.homeWin;
  const drawP = 1 / seed.draw;
  const awayWinP = 1 / seed.awayWin;

  return {
    match_winner_home: seed.homeWin,
    match_winner_draw: seed.draw,
    match_winner_away: seed.awayWin,
    double_chance_home_draw: roundOdds(1 / Math.min(0.92, homeWinP + drawP)),
    double_chance_away_draw: roundOdds(1 / Math.min(0.92, awayWinP + drawP)),
    double_chance_home_away: roundOdds(1 / Math.min(0.92, homeWinP + awayWinP)),
    over_1_5: seed.over15,
    under_4_5: seed.under45,
    win_home_under_4_5: roundOdds(seed.homeWin * 1.18),
    win_away_under_4_5: roundOdds(seed.awayWin * 1.22),
    draw_no_bet_home: roundOdds(seed.homeWin * 0.72),
    draw_no_bet_away: roundOdds(seed.awayWin * 0.74),
    btts_yes: seed.bttsYes,
    btts_no: roundOdds(1 / (1 - 1 / seed.bttsYes)),
  };
}

const ODDS_SEEDS: readonly MatchOddsSeed[] = [
  { id: "match-sui-can", homeCode: "SUI", awayCode: "CAN", homeWin: 2.45, draw: 3.20, awayWin: 2.90, over15: 1.32, under45: 1.18, bttsYes: 1.75 },
  { id: "match-bih-qat", homeCode: "BIH", awayCode: "QAT", homeWin: 2.20, draw: 3.10, awayWin: 3.40, over15: 1.38, under45: 1.15, bttsYes: 1.95 },
  { id: "match-bra-sco", homeCode: "BRA", awayCode: "SCO", homeWin: 1.45, draw: 4.50, awayWin: 7.00, over15: 1.22, under45: 1.25, bttsYes: 2.10 },
  { id: "match-mar-hti", homeCode: "MAR", awayCode: "HTI", homeWin: 1.35, draw: 4.80, awayWin: 9.50, over15: 1.28, under45: 1.22, bttsYes: 2.40 },
  { id: "match-cze-mex", homeCode: "CZE", awayCode: "MEX", homeWin: 3.10, draw: 3.25, awayWin: 2.30, over15: 1.30, under45: 1.20, bttsYes: 1.80 },
  { id: "match-rsa-kor", homeCode: "RSA", awayCode: "KOR", homeWin: 3.60, draw: 3.30, awayWin: 2.05, over15: 1.35, under45: 1.18, bttsYes: 1.85 },
  { id: "match-ecu-ger", homeCode: "ECU", awayCode: "GER", homeWin: 4.20, draw: 3.60, awayWin: 1.85, over15: 1.33, under45: 1.17, bttsYes: 1.90 },
  { id: "match-cuw-civ", homeCode: "CUW", awayCode: "CIV", homeWin: 5.50, draw: 3.80, awayWin: 1.62, over15: 1.36, under45: 1.16, bttsYes: 2.00 },
  { id: "match-tun-ned", homeCode: "TUN", awayCode: "NED", homeWin: 6.50, draw: 4.20, awayWin: 1.48, over15: 1.30, under45: 1.19, bttsYes: 2.05 },
  { id: "match-jpn-swe", homeCode: "JPN", awayCode: "SWE", homeWin: 2.15, draw: 3.30, awayWin: 3.25, over15: 1.28, under45: 1.21, bttsYes: 1.72 },
  { id: "match-tur-usa", homeCode: "TUR", awayCode: "USA", homeWin: 2.80, draw: 3.20, awayWin: 2.50, over15: 1.26, under45: 1.23, bttsYes: 1.68 },
  { id: "match-par-aus", homeCode: "PAR", awayCode: "AUS", homeWin: 3.40, draw: 3.15, awayWin: 2.15, over15: 1.34, under45: 1.17, bttsYes: 1.78 },
] as const;

export const MOCK_ODDS: readonly MatchOddsSnapshot[] = ODDS_SEEDS.map((seed) => ({
  matchId: matchId(seed.id),
  markets: buildMarkets(seed),
}));

export const MOCK_ODDS_BY_MATCH = new Map<MatchId, MatchOddsSnapshot>(
  MOCK_ODDS.map((snapshot) => [snapshot.matchId, snapshot]),
);

export function getMatchOdds(matchIdValue: MatchId): MatchOddsSnapshot | undefined {
  return MOCK_ODDS_BY_MATCH.get(matchIdValue);
}

export function getMarketOdds(
  matchIdValue: MatchId,
  market: import("@/types").OddsMarketKey,
): number | undefined {
  return MOCK_ODDS_BY_MATCH.get(matchIdValue)?.markets[market];
}

/** Cuota por defecto cuando no hay mercado exacto para un pick. */
export function getDefaultOddsForMatch(matchIdValue: MatchId): number {
  return getMarketOdds(matchIdValue, "double_chance_home_draw") ?? 1.5;
}

export { withMargin, roundOdds };
