import type {
  AnalysisPick,
  EstimatedProbabilities,
  MatchEvalFactors,
  MatchWithTeams,
  PredictionOutcome,
} from "@/types";
import { probability } from "@/types";
import { teamPower } from "./factors";

interface PickContext {
  readonly match: MatchWithTeams;
  readonly factors: MatchEvalFactors;
  readonly probs: EstimatedProbabilities;
  readonly favorite: "home" | "away" | "even";
  readonly favoriteName: string;
  readonly underdogName: string;
  readonly tightMatch: boolean;
}

export function generatePicks(
  match: MatchWithTeams,
  factors: MatchEvalFactors,
  probs: EstimatedProbabilities,
): {
  conservativePick: AnalysisPick;
  valuePick: AnalysisPick;
  aggressivePick: AnalysisPick;
  picksToAvoid: AnalysisPick[];
} {
  const { homeTeam, awayTeam } = match;
  const favorite =
    probs.homeWin > probs.awayWin + 0.05
      ? "home"
      : probs.awayWin > probs.homeWin + 0.05
        ? "away"
        : "even";

  const favoriteName = favorite === "away" ? awayTeam.name : homeTeam.name;
  const underdogName = favorite === "away" ? homeTeam.name : awayTeam.name;
  const tightMatch = factors.tightMatchRisk >= 6;

  const ctx: PickContext = {
    match,
    factors,
    probs,
    favorite,
    favoriteName,
    underdogName,
    tightMatch,
  };

  return {
    conservativePick: buildConservativePick(ctx),
    valuePick: buildValuePick(ctx),
    aggressivePick: buildAggressivePick(ctx),
    picksToAvoid: buildPicksToAvoid(ctx),
  };
}

function buildConservativePick(ctx: PickContext): AnalysisPick {
  const { favoriteName, underdogName, probs, tightMatch, factors } = ctx;

  if (tightMatch || factors.lowBlockRisk >= 6) {
    return {
      market: "over_under_2_5",
      selection: "under_2_5",
      label: "Menos de 2.5 goles",
      estimatedProbability: probability(0.58 + (tightMatch ? 0.08 : 0)),
      rationale: `Partido cerrado proyectado entre ${ctx.match.homeTeam.name} y ${ctx.match.awayTeam.name}.`,
    };
  }

  if (ctx.favorite === "even") {
    return {
      market: "double_chance",
      selection: "draw_or_home",
      label: `Doble oportunidad: ${ctx.match.homeTeam.name} o empate`,
      estimatedProbability: probability(probs.homeWin + probs.draw),
      rationale: "Equilibrio de fuerzas; cubrir local y empate reduce riesgo.",
    };
  }

  const favProb =
    ctx.favorite === "home" ? probs.homeWin : probs.awayWin;

  return {
    market: "double_chance",
    selection: `dc_${ctx.favorite}`,
    label: `Doble oportunidad: ${favoriteName} o empate`,
    estimatedProbability: probability(favProb + probs.draw),
    rationale: `${favoriteName} es favorito pero ${underdogName} puede complicar; doble oportunidad protege el empate.`,
  };
}

function buildValuePick(ctx: PickContext): AnalysisPick {
  const { probs, tightMatch, favoriteName, underdogName } = ctx;

  if (tightMatch && probs.draw >= 0.22) {
    return {
      market: "draw",
      selection: "draw",
      label: "Empate",
      estimatedProbability: probability(probs.draw),
      rationale:
        "Riesgo de partido cerrado y motivación para sumar en ambos banquillos favorece el empate con valor.",
    };
  }

  const underdogProb =
    ctx.favorite === "home" ? probs.awayWin : probs.homeWin;

  if (underdogProb >= 0.2 && ctx.factors.away.drawSufficient) {
    return {
      market: "asian_handicap",
      selection: `ah_${ctx.favorite === "home" ? "away" : "home"}_plus_1`,
      label: `Hándicap +1: ${underdogName}`,
      estimatedProbability: probability(underdogProb + probs.draw * 0.7),
      rationale: `${underdogName} puede competir y le sirve sumar; +1 captura empate o sorpresa.`,
    };
  }

  return {
    market: "both_teams_score",
    selection: "btts_no",
    label: "Ambos no marcan",
    estimatedProbability: probability(
      0.45 + ctx.factors.home.defensiveStrength * 0.03,
    ),
    rationale: `Defensa sólida de ${favoriteName} y baja producción visitante sugiere que no marcarán ambos.`,
  };
}

function buildAggressivePick(ctx: PickContext): AnalysisPick {
  const { probs, favoriteName } = ctx;
  const offensive = ctx.factors.home.offensiveStrength + ctx.factors.away.offensiveStrength;
  const bothNeedWin = ctx.factors.home.needsWin && ctx.factors.away.needsWin;

  if (bothNeedWin) {
    return {
      market: "over_under_1_5",
      selection: "over_1_5",
      label: "Más de 1.5 goles",
      estimatedProbability: probability(0.65 + ctx.factors.goalExpectation * 0.05),
      rationale:
        "Ambos necesitan ganar; memoria y contexto elevan probabilidad de más de 1.5 goles.",
    };
  }

  if (offensive >= 14 && !ctx.tightMatch && ctx.factors.lowBlockRisk < 6) {
    return {
      market: "over_under_2_5",
      selection: "over_2_5",
      label: "Más de 2.5 goles",
      estimatedProbability: probability(0.52 + offensive * 0.02),
      rationale: "Ambos equipos muestran fortaleza ofensiva; se espera partido abierto.",
    };
  }

  const favProb = ctx.favorite === "home" ? probs.homeWin : probs.awayWin;

  return {
    market: "match_winner",
    selection: ctx.favorite === "home" ? "home_win" : "away_win",
    label: `Victoria de ${favoriteName}`,
    estimatedProbability: probability(favProb),
    rationale: `Modelo de reglas da ${Math.round(favProb * 100)}% al favorito; pick directo de alto riesgo/recompensa.`,
  };
}

function buildPicksToAvoid(ctx: PickContext): AnalysisPick[] {
  const avoids: AnalysisPick[] = [];
  const { probs, underdogName, favoriteName, tightMatch } = ctx;

  if (tightMatch) {
    avoids.push({
      market: "match_winner",
      selection: "away_win",
      label: `Victoria de ${underdogName}`,
      estimatedProbability: probability(
        ctx.favorite === "home" ? probs.awayWin : probs.homeWin,
      ),
      rationale: "Partido cerrado: victoria visitante tiene probabilidad baja y varianza alta.",
    });
  }

  if (ctx.factors.home.rotationRisk >= 5 || ctx.factors.away.rotationRisk >= 5) {
    avoids.push({
      market: "over_under_2_5",
      selection: "over_2_5",
      label: "Más de 2.5 goles",
      estimatedProbability: probability(0.35),
      rationale: "Riesgo de rotaciones y bajas reduce fiabilidad de un partido con muchos goles.",
    });
  }

  avoids.push({
    market: "both_teams_score",
    selection: "btts_yes",
    label: "Ambos marcan",
    estimatedProbability: probability(0.4),
    rationale: `Sin señal clara de goles en ambas porterías entre ${favoriteName} y ${underdogName}.`,
  });

  return avoids;
}

export function deriveOutcome(probs: EstimatedProbabilities): PredictionOutcome {
  const max = Math.max(probs.homeWin, probs.draw, probs.awayWin);
  if (max === probs.homeWin) return "home_win";
  if (max === probs.awayWin) return "away_win";
  return "draw";
}

export function deriveScore(
  outcome: PredictionOutcome,
  factors: MatchEvalFactors,
): { home: number; away: number } {
  const homePower = teamPower(factors.home);
  const awayPower = teamPower(factors.away);
  const gap = Math.abs(homePower - awayPower);

  if (outcome === "draw") {
    const goals = factors.tightMatchRisk >= 7 ? 0 : 1;
    return { home: goals, away: goals };
  }

  const winnerGoals = gap > 4 ? 3 : gap > 2 ? 2 : 1;
  const loserGoals = gap > 4 ? 0 : gap > 2 ? 0 : 1;

  if (outcome === "home_win") {
    return { home: winnerGoals, away: loserGoals };
  }
  return { home: loserGoals, away: winnerGoals };
}

export function computeProbabilities(
  factors: MatchEvalFactors,
): EstimatedProbabilities {
  const homePower = teamPower(factors.home);
  const awayPower = teamPower(factors.away);
  const total = Math.max(0.1, homePower + awayPower);

  let homeRaw = homePower / total;
  let awayRaw = awayPower / total;
  let drawRaw = 0.18 + factors.tightMatchRisk * 0.025;

  if (factors.home.drawSufficient || factors.away.drawSufficient) {
    drawRaw += 0.06;
  }

  if (factors.lowBlockRisk >= 6) {
    drawRaw += 0.04;
    homeRaw *= 0.97;
    awayRaw *= 0.97;
  }

  if (factors.home.needsWin && factors.away.needsWin) {
    homeRaw *= 1.03;
    awayRaw *= 1.03;
    drawRaw *= 0.92;
  }

  const sum = homeRaw + awayRaw + drawRaw;
  return {
    homeWin: probability(homeRaw / sum),
    draw: probability(drawRaw / sum),
    awayWin: probability(awayRaw / sum),
  };
}
