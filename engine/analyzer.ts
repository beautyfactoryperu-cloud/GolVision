import { INJURIES_BY_TEAM } from "@/data";
import type {
  MatchWithTeams,
  Prediction,
  PredictionOutcome,
  Team,
} from "@/types";
import {
  confidenceScore,
  isoDateTime,
  predictionId,
  probability,
} from "@/types";
import { calculateConfidence, formToScore } from "./confidence";

const MODEL_VERSION = "v0.1.0-rules";

export function analyzeMatch(matchWithTeams: MatchWithTeams): Prediction {
  const { match, homeTeam, awayTeam } = matchWithTeams;

  const homeStrength = teamStrength(homeTeam);
  const awayStrength = teamStrength(awayTeam);
  const total = homeStrength + awayStrength;

  const homeWinProb = probability(homeStrength / total);
  const awayWinProb = probability(awayStrength / total);
  const drawProb = probability(Math.max(0.15, 1 - homeWinProb - awayWinProb + 0.1));

  const normalizedHome = homeWinProb / (homeWinProb + drawProb + awayWinProb);
  const normalizedDraw = drawProb / (homeWinProb + drawProb + awayWinProb);
  const normalizedAway = awayWinProb / (homeWinProb + drawProb + awayWinProb);

  const predictedOutcome = pickOutcome(
    normalizedHome,
    normalizedDraw,
    normalizedAway,
  );
  const predictedScore = predictScore(
    homeTeam,
    awayTeam,
    predictedOutcome,
    normalizedHome,
    normalizedAway,
  );

  const rankingGap = Math.abs(homeTeam.fifaRanking - awayTeam.fifaRanking);
  const formGap = Math.abs(
    formToScore(homeTeam.form) - formToScore(awayTeam.form),
  );
  const injuryPenalty =
    countActiveInjuries(homeTeam) + countActiveInjuries(awayTeam);

  const { score, level } = calculateConfidence({
    rankingGap,
    formGap,
    injuryPenalty,
    dataCompleteness: 0.7,
  });

  const reasoning = buildReasoning(
    homeTeam,
    awayTeam,
    predictedOutcome,
    injuryPenalty,
  );

  return {
    id: predictionId(`pred-${match.id}`),
    matchId: match.id,
    predictedOutcome,
    predictedScore,
    confidence: confidenceScore(score),
    confidenceLevel: level,
    homeWinProbability: probability(normalizedHome),
    drawProbability: probability(normalizedDraw),
    awayWinProbability: probability(normalizedAway),
    reasoning,
    modelVersion: MODEL_VERSION,
    isActive: match.status === "scheduled" || match.status === "live",
    createdAt: isoDateTime(new Date().toISOString()),
    expiresAt: match.status === "scheduled" ? match.scheduledAt : null,
  };
}

function teamStrength(team: Team): number {
  const rankingScore = Math.max(1, 120 - team.fifaRanking);
  const formScore = formToScore(team.form);
  const injuryPenalty = countActiveInjuries(team) * 8;
  return rankingScore + formScore - injuryPenalty;
}

function countActiveInjuries(team: Team): number {
  const injuries = INJURIES_BY_TEAM.get(team.id) ?? [];
  return injuries.filter(
    (injury) => injury.status === "out" || injury.status === "doubtful",
  ).length;
}

function pickOutcome(
  home: number,
  draw: number,
  away: number,
): PredictionOutcome {
  const max = Math.max(home, draw, away);
  if (max === home) return "home_win";
  if (max === away) return "away_win";
  return "draw";
}

function predictScore(
  home: Team,
  away: Team,
  outcome: PredictionOutcome,
  homeProb: number,
  awayProb: number,
): { home: number; away: number } {
  if (outcome === "draw") {
    return { home: 1, away: 1 };
  }

  const favoriteIsHome = homeProb > awayProb;
  const favorite = favoriteIsHome ? home : away;
  const underdog = favoriteIsHome ? away : home;

  const gap = Math.abs(home.fifaRanking - away.fifaRanking);
  const goalsFavorite = gap > 40 ? 3 : gap > 20 ? 2 : 1;
  const goalsUnderdog = gap > 40 ? 0 : 1;

  if (outcome === "home_win") {
    return { home: goalsFavorite, away: goalsUnderdog };
  }
  return { home: goalsUnderdog, away: goalsFavorite };
}

function buildReasoning(
  home: Team,
  away: Team,
  outcome: PredictionOutcome,
  injuryPenalty: number,
): readonly string[] {
  const reasons: string[] = [
    `Ranking FIFA: ${home.name} (#${home.fifaRanking}) vs ${away.name} (#${away.fifaRanking}).`,
    `Forma reciente ponderada en el modelo de reglas ${MODEL_VERSION}.`,
  ];

  if (injuryPenalty > 0) {
    reasons.push(
      `Se detectaron ${injuryPenalty} incidencias médicas relevantes que reducen confianza.`,
    );
  }

  if (outcome === "home_win") {
    reasons.push(`${home.name} parte como favorito en casa.`);
  } else if (outcome === "away_win") {
    reasons.push(`${away.name} tiene ventaja proyectada como visitante.`);
  } else {
    reasons.push("Equilibrio táctico sugiere resultado igualado.");
  }

  return reasons;
}
