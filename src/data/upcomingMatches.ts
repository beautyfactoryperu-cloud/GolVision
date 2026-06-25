import type {
  Match,
  MatchTeamContext,
  TacticalProfile,
  UpcomingMatchContext,
} from "@/types";
import {
  isoDateTime,
  matchId,
  teamId,
  type MatchId,
  type TeamId,
} from "@/types";
import { TEAM_BY_CODE } from "./worldCupGroups";

const NOW = isoDateTime("2026-06-01T00:00:00.000Z");

interface UpcomingMatchSeed {
  readonly id: string;
  readonly homeCode: string;
  readonly awayCode: string;
  readonly group: Match["group"];
  readonly matchday: number;
  readonly scheduledAt: string;
  readonly venue: Match["venue"];
  readonly home: Omit<MatchTeamContext, "teamId">;
  readonly away: Omit<MatchTeamContext, "teamId">;
  readonly lowBlockRisk: number;
  readonly goalExpectation: number;
  readonly tightMatchRisk: number;
}

const UPCOMING_SEEDS: readonly UpcomingMatchSeed[] = [
  {
    id: "match-sui-can",
    homeCode: "SUI",
    awayCode: "CAN",
    group: "A",
    matchday: 1,
    scheduledAt: "2026-06-11T17:00:00.000Z",
    venue: { name: "BC Place", city: "Vancouver", country: "Canadá" },
    home: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 2, tacticalProfile: "balanced" },
    away: { pointsBefore: 0, motivation: 8, needsWin: false, drawSufficient: true, rotationRisk: 2, tacticalProfile: "high_press" },
    lowBlockRisk: 4,
    goalExpectation: 2.4,
    tightMatchRisk: 5,
  },
  {
    id: "match-bih-qat",
    homeCode: "BIH",
    awayCode: "QAT",
    group: "B",
    matchday: 1,
    scheduledAt: "2026-06-11T20:00:00.000Z",
    venue: { name: "Levi's Stadium", city: "Santa Clara", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 3, tacticalProfile: "direct" },
    away: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 2, tacticalProfile: "low_block" },
    lowBlockRisk: 6,
    goalExpectation: 2.1,
    tightMatchRisk: 6,
  },
  {
    id: "match-bra-sco",
    homeCode: "BRA",
    awayCode: "SCO",
    group: "C",
    matchday: 1,
    scheduledAt: "2026-06-12T20:00:00.000Z",
    venue: { name: "MetLife Stadium", city: "East Rutherford", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 3, tacticalProfile: "possession_attack" },
    away: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 4, tacticalProfile: "low_block" },
    lowBlockRisk: 7,
    goalExpectation: 2.3,
    tightMatchRisk: 6,
  },
  {
    id: "match-mar-hti",
    homeCode: "MAR",
    awayCode: "HTI",
    group: "C",
    matchday: 1,
    scheduledAt: "2026-06-13T17:00:00.000Z",
    venue: { name: "Lincoln Financial Field", city: "Filadelfia", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 2, tacticalProfile: "possession_attack" },
    away: { pointsBefore: 0, motivation: 6, needsWin: false, drawSufficient: true, rotationRisk: 2, tacticalProfile: "low_block" },
    lowBlockRisk: 8,
    goalExpectation: 2.0,
    tightMatchRisk: 5,
  },
  {
    id: "match-cze-mex",
    homeCode: "CZE",
    awayCode: "MEX",
    group: "D",
    matchday: 1,
    scheduledAt: "2026-06-13T20:00:00.000Z",
    venue: { name: "AT&T Stadium", city: "Arlington", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 3, tacticalProfile: "counter_attack" },
    away: { pointsBefore: 0, motivation: 9, needsWin: true, drawSufficient: false, rotationRisk: 2, tacticalProfile: "high_press" },
    lowBlockRisk: 4,
    goalExpectation: 2.6,
    tightMatchRisk: 4,
  },
  {
    id: "match-rsa-kor",
    homeCode: "RSA",
    awayCode: "KOR",
    group: "E",
    matchday: 1,
    scheduledAt: "2026-06-14T14:00:00.000Z",
    venue: { name: "SoFi Stadium", city: "Inglewood", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 3, tacticalProfile: "balanced" },
    away: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 2, tacticalProfile: "high_press" },
    lowBlockRisk: 3,
    goalExpectation: 2.5,
    tightMatchRisk: 4,
  },
  {
    id: "match-ecu-ger",
    homeCode: "ECU",
    awayCode: "GER",
    group: "F",
    matchday: 1,
    scheduledAt: "2026-06-14T20:00:00.000Z",
    venue: { name: "Mercedes-Benz Stadium", city: "Atlanta", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 8, needsWin: false, drawSufficient: true, rotationRisk: 2, tacticalProfile: "low_block" },
    away: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 3, tacticalProfile: "possession_attack" },
    lowBlockRisk: 7,
    goalExpectation: 2.4,
    tightMatchRisk: 5,
  },
  {
    id: "match-cuw-civ",
    homeCode: "CUW",
    awayCode: "CIV",
    group: "G",
    matchday: 1,
    scheduledAt: "2026-06-15T14:00:00.000Z",
    venue: { name: "Hard Rock Stadium", city: "Miami", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 2, tacticalProfile: "low_block" },
    away: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 2, tacticalProfile: "counter_attack" },
    lowBlockRisk: 6,
    goalExpectation: 2.2,
    tightMatchRisk: 5,
  },
  {
    id: "match-tun-ned",
    homeCode: "TUN",
    awayCode: "NED",
    group: "H",
    matchday: 1,
    scheduledAt: "2026-06-15T17:00:00.000Z",
    venue: { name: "NRG Stadium", city: "Houston", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 2, tacticalProfile: "low_block" },
    away: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 3, tacticalProfile: "possession_attack" },
    lowBlockRisk: 8,
    goalExpectation: 2.1,
    tightMatchRisk: 6,
  },
  {
    id: "match-jpn-swe",
    homeCode: "JPN",
    awayCode: "SWE",
    group: "I",
    matchday: 1,
    scheduledAt: "2026-06-16T14:00:00.000Z",
    venue: { name: "Gillette Stadium", city: "Foxborough", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 2, tacticalProfile: "high_press" },
    away: { pointsBefore: 0, motivation: 7, needsWin: false, drawSufficient: true, rotationRisk: 3, tacticalProfile: "balanced" },
    lowBlockRisk: 3,
    goalExpectation: 2.7,
    tightMatchRisk: 4,
  },
  {
    id: "match-tur-usa",
    homeCode: "TUR",
    awayCode: "USA",
    group: "J",
    matchday: 1,
    scheduledAt: "2026-06-16T20:00:00.000Z",
    venue: { name: "Lumen Field", city: "Seattle", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 9, needsWin: true, drawSufficient: false, rotationRisk: 3, tacticalProfile: "direct" },
    away: { pointsBefore: 0, motivation: 9, needsWin: true, drawSufficient: false, rotationRisk: 2, tacticalProfile: "high_press" },
    lowBlockRisk: 2,
    goalExpectation: 2.8,
    tightMatchRisk: 3,
  },
  {
    id: "match-par-aus",
    homeCode: "PAR",
    awayCode: "AUS",
    group: "K",
    matchday: 1,
    scheduledAt: "2026-06-17T17:00:00.000Z",
    venue: { name: "Arrowhead Stadium", city: "Kansas City", country: "Estados Unidos" },
    home: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 2, tacticalProfile: "counter_attack" },
    away: { pointsBefore: 0, motivation: 8, needsWin: true, drawSufficient: false, rotationRisk: 3, tacticalProfile: "direct" },
    lowBlockRisk: 3,
    goalExpectation: 2.6,
    tightMatchRisk: 4,
  },
] as const;

function resolveTeamId(code: string): TeamId {
  const team = TEAM_BY_CODE.get(code);
  if (!team) throw new Error(`Unknown team code: ${code}`);
  return team.id;
}

function buildContext(seed: UpcomingMatchSeed): UpcomingMatchContext {
  const homeTeamId = resolveTeamId(seed.homeCode);
  const awayTeamId = resolveTeamId(seed.awayCode);

  return {
    matchId: matchId(seed.id),
    group: seed.group,
    home: { teamId: homeTeamId, ...seed.home },
    away: { teamId: awayTeamId, ...seed.away },
    lowBlockRisk: seed.lowBlockRisk,
    goalExpectation: seed.goalExpectation,
    tightMatchRisk: seed.tightMatchRisk,
  };
}

function buildMatch(seed: UpcomingMatchSeed): Match {
  return {
    id: matchId(seed.id),
    homeTeamId: resolveTeamId(seed.homeCode),
    awayTeamId: resolveTeamId(seed.awayCode),
    scheduledAt: isoDateTime(seed.scheduledAt),
    status: "scheduled",
    stage: "group",
    group: seed.group,
    matchday: seed.matchday,
    venue: seed.venue,
    score: null,
    minute: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

export const UPCOMING_MATCH_CONTEXTS: readonly UpcomingMatchContext[] =
  UPCOMING_SEEDS.map(buildContext);

export const UPCOMING_MATCHES: readonly Match[] = UPCOMING_SEEDS.map(buildMatch);

export const MATCH_BY_ID = new Map(UPCOMING_MATCHES.map((m) => [m.id, m]));

export const MATCH_CONTEXT_BY_ID = new Map<MatchId, UpcomingMatchContext>(
  UPCOMING_MATCH_CONTEXTS.map((c) => [c.matchId, c]),
);

export function getMatchContext(matchIdValue: MatchId): UpcomingMatchContext | undefined {
  return MATCH_CONTEXT_BY_ID.get(matchIdValue);
}

export function getAllUpcomingMatches(): readonly Match[] {
  return [...UPCOMING_MATCHES].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );
}
