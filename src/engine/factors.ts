import { INJURIES_BY_TEAM, PLAYERS_BY_TEAM } from "@/data";
import { getGroupStanding } from "@/data/group-standings";
import { getMatchContext } from "@/src/data/upcomingMatches";
import type { MatchEvalFactors, MatchWithTeams, Team, TeamEvalFactors } from "@/types";
import type { TacticalProfile } from "@/types";

export function evaluateMatchFactors(
  matchWithTeams: MatchWithTeams,
): MatchEvalFactors {
  const { match } = matchWithTeams;
  const context = getMatchContext(match.id);

  const home = evaluateTeamFactors(
    matchWithTeams.homeTeam,
    matchWithTeams,
    true,
    context?.home,
  );
  const away = evaluateTeamFactors(
    matchWithTeams.awayTeam,
    matchWithTeams,
    false,
    context?.away,
  );

  const tightMatchRisk =
    context?.tightMatchRisk ?? computeTightMatchRisk(home, away);
  const lowBlockRisk =
    context?.lowBlockRisk ?? computeLowBlockRisk(home, away, matchWithTeams);
  const goalExpectation =
    context?.goalExpectation ?? estimateGoalExpectation(home, away);
  const homeTacticalProfile =
    context?.home.tacticalProfile ?? inferTacticalProfile(home);
  const awayTacticalProfile =
    context?.away.tacticalProfile ?? inferTacticalProfile(away);

  return {
    home,
    away,
    tightMatchRisk,
    lowBlockRisk,
    goalExpectation,
    homeTacticalProfile,
    awayTacticalProfile,
  };
}

export function evaluateTeamFactors(
  team: Team,
  matchWithTeams: MatchWithTeams,
  isHome: boolean,
  teamContext?: {
    readonly pointsBefore: number;
    readonly motivation: number;
    readonly needsWin: boolean;
    readonly drawSufficient: boolean;
    readonly rotationRisk: number;
    readonly tacticalProfile: TacticalProfile;
  },
): TeamEvalFactors {
  const { match } = matchWithTeams;
  const standing = getGroupStanding(team.id, match.group, match.matchday);
  const players = PLAYERS_BY_TEAM.get(team.id) ?? [];
  const injuries = INJURIES_BY_TEAM.get(team.id) ?? [];

  const recentFormScore = formToPoints(team.form);
  const goalsFor =
    standing.played > 0
      ? standing.goalsFor / standing.played
      : estimateGoalsFor(players);
  const goalsAgainst =
    standing.played > 0
      ? standing.goalsAgainst / standing.played
      : estimateGoalsAgainst(team);
  const offensiveStrength = computeOffensiveStrength(players, goalsFor);
  const defensiveStrength = computeDefensiveStrength(team, goalsAgainst, injuries);

  if (teamContext) {
    return {
      teamId: team.id,
      recentFormScore,
      goalsFor,
      goalsAgainst,
      groupPoints: teamContext.pointsBefore,
      motivation: teamContext.motivation,
      needsWin: teamContext.needsWin,
      drawSufficient: teamContext.drawSufficient,
      rotationRisk: teamContext.rotationRisk,
      offensiveStrength,
      defensiveStrength,
    };
  }

  const rotationRisk = computeRotationRisk(team, injuries, standing);
  const { needsWin, drawSufficient, motivation } = computeMotivation(
    team,
    standing,
    match.matchday,
    isHome,
  );

  return {
    teamId: team.id,
    recentFormScore,
    goalsFor,
    goalsAgainst,
    groupPoints: standing.points,
    motivation,
    needsWin,
    drawSufficient,
    rotationRisk,
    offensiveStrength,
    defensiveStrength,
  };
}

export function computeTightMatchRisk(
  home: TeamEvalFactors,
  away: TeamEvalFactors,
): number {
  const powerGap = Math.abs(teamPower(home) - teamPower(away));
  const defensiveSum = home.defensiveStrength + away.defensiveStrength;
  const drawIncentive = (home.drawSufficient ? 1 : 0) + (away.drawSufficient ? 1 : 0);

  let risk = 5;

  if (powerGap < 1.5) risk += 2;
  if (defensiveSum >= 14) risk += 2;
  if (drawIncentive >= 1) risk += 1;
  if (home.rotationRisk > 5 || away.rotationRisk > 5) risk += 1;

  return Math.min(10, risk);
}

function computeLowBlockRisk(
  home: TeamEvalFactors,
  away: TeamEvalFactors,
  match: MatchWithTeams,
): number {
  const rankingGap = Math.abs(
    match.homeTeam.fifaRanking - match.awayTeam.fifaRanking,
  );
  const underdogDef =
    match.homeTeam.fifaRanking > match.awayTeam.fifaRanking
      ? home.defensiveStrength
      : away.defensiveStrength;

  let risk = 3;
  if (rankingGap >= 20) risk += 2;
  if (underdogDef >= 6) risk += 2;
  if (home.drawSufficient || away.drawSufficient) risk += 1;

  return Math.min(10, risk);
}

function estimateGoalExpectation(home: TeamEvalFactors, away: TeamEvalFactors): number {
  return Math.round((home.goalsFor + away.goalsFor + 1.2) * 10) / 10;
}

function inferTacticalProfile(factors: TeamEvalFactors): TacticalProfile {
  if (factors.defensiveStrength >= 7 && factors.offensiveStrength <= 5) {
    return "low_block";
  }
  if (factors.offensiveStrength >= 7) return "possession_attack";
  if (factors.offensiveStrength >= 5) return "balanced";
  return "counter_attack";
}

export function teamPower(factors: TeamEvalFactors): number {
  return (
    factors.recentFormScore * 0.18 +
    factors.goalsFor * 1.8 -
    factors.goalsAgainst * 1.2 +
    factors.groupPoints * 0.35 +
    factors.motivation * 0.25 +
    (factors.needsWin ? 1.5 : 0) +
    (factors.drawSufficient ? 0.4 : 0) -
    factors.rotationRisk * 0.2 +
    factors.offensiveStrength * 0.22 +
    factors.defensiveStrength * 0.15
  );
}

function formToPoints(form: readonly ("W" | "D" | "L")[]): number {
  return form.reduce((acc, result) => {
    if (result === "W") return acc + 3;
    if (result === "D") return acc + 1;
    return acc;
  }, 0);
}

function estimateGoalsFor(
  players: readonly { readonly goalsSeason: number }[],
): number {
  if (players.length === 0) return 1;
  const total = players.reduce((sum, p) => sum + p.goalsSeason, 0);
  return Math.min(2.5, total / players.length / 4 + 0.8);
}

function estimateGoalsAgainst(team: Team): number {
  return Math.max(0.6, team.fifaRanking / 60);
}

function computeOffensiveStrength(
  players: readonly { readonly goalsSeason: number; readonly assistsSeason: number }[],
  goalsFor: number,
): number {
  const attackOutput = players.reduce(
    (sum, p) => sum + p.goalsSeason + p.assistsSeason * 0.5,
    0,
  );
  const raw = goalsFor * 2 + attackOutput / 15;
  return clamp(Math.round(raw), 1, 10);
}

function computeDefensiveStrength(
  team: Team,
  goalsAgainst: number,
  injuries: readonly { readonly status: string }[],
): number {
  const rankingFactor = Math.max(1, 10 - team.fifaRanking / 12);
  const concededFactor = Math.max(0, 6 - goalsAgainst * 2);
  const injuryPenalty = injuries.filter(
    (i) => i.status === "out" || i.status === "doubtful",
  ).length;
  return clamp(Math.round(rankingFactor * 0.6 + concededFactor * 0.4 - injuryPenalty), 1, 10);
}

function computeRotationRisk(
  team: Team,
  injuries: readonly { readonly status: string }[],
  standing: { readonly points: number; readonly played: number },
): number {
  let risk = 2;
  const doubtful = injuries.filter((i) => i.status === "doubtful").length;
  const out = injuries.filter((i) => i.status === "out").length;

  risk += doubtful * 1.5 + out * 2;

  if (standing.played > 0 && standing.points >= 3) {
    risk += 1.5;
  }

  if (team.fifaRanking <= 10) {
    risk += 0.5;
  }

  return clamp(Math.round(risk), 0, 10);
}

function computeMotivation(
  team: Team,
  standing: { readonly points: number; readonly played: number; readonly goalDifference: number },
  matchday: number,
  isHome: boolean,
): { needsWin: boolean; drawSufficient: boolean; motivation: number } {
  let motivation = 6;
  let needsWin = false;
  let drawSufficient = false;

  if (matchday === 1) {
    motivation = team.fifaRanking <= 20 ? 7 : 8;
    needsWin = team.fifaRanking <= 30;
    drawSufficient = team.fifaRanking > 50;
  } else if (matchday === 2) {
    if (standing.points === 0) {
      needsWin = true;
      motivation = 9;
    } else if (standing.points === 3) {
      motivation = 8;
      drawSufficient = true;
      needsWin = standing.goalDifference < 2;
    } else {
      motivation = 7;
      drawSufficient = true;
    }
  } else {
    needsWin = standing.points < 4;
    drawSufficient = standing.points >= 4;
    motivation = needsWin ? 9 : 6;
  }

  if (isHome) motivation += 0.5;

  return {
    needsWin,
    drawSufficient,
    motivation: clamp(Math.round(motivation), 1, 10),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
