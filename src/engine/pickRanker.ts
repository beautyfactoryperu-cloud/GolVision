import type {
  MatchAnalysisWithMatch,
  PickCategory,
  PickRankingResult,
  PickRole,
  RankedPick,
  ScoreBreakdown,
  ValuedPick,
} from "@/types";
import {
  PICK_CATEGORY_LABELS,
  SCORE_FORMULA_EXPLANATION,
  SCORE_WEIGHTS,
  VALUE_CLASSIFICATION_LABELS,
} from "@/types";

const MAX_EDGE_FOR_SCORE = 0.15;

export function rankAllPicks(
  analyses: readonly MatchAnalysisWithMatch[],
): PickRankingResult {
  const all = analyses.flatMap(extractRankedPicksFromAnalysis);
  const ranked = [...all]
    .filter((pick) => pick.category !== "avoid")
    .sort((a, b) => b.finalScore - a.finalScore);
  const avoid = all
    .filter((pick) => pick.category === "avoid")
    .sort((a, b) => a.finalScore - b.finalScore);
  const top = ranked.slice(0, 5);

  const byCategory: PickRankingResult["byCategory"] = {
    super_safe: ranked.filter((p) => p.category === "super_safe"),
    conservative: ranked.filter((p) => p.category === "conservative"),
    value: ranked.filter((p) => p.category === "value"),
    aggressive: ranked.filter((p) => p.category === "aggressive"),
    avoid,
  };

  return { all, ranked, top, avoid, byCategory };
}

function extractRankedPicksFromAnalysis(
  analysis: MatchAnalysisWithMatch,
): RankedPick[] {
  const { match, homeTeam, awayTeam } = analysis.match;
  const matchLabel = `${homeTeam.name} vs ${awayTeam.name}`;
  const baseContext = {
    matchId: analysis.matchId,
    matchLabel,
    group: match.group,
    scheduledAt: match.scheduledAt,
    confidence: analysis.confidence,
    factors: analysis.factors,
  };

  const entries: Array<{ pick: ValuedPick; role: PickRole }> = [
    { pick: analysis.conservativePick, role: "conservative" },
    { pick: analysis.valuePick, role: "value" },
    { pick: analysis.aggressivePick, role: "aggressive" },
    ...analysis.picksToAvoid.map((pick) => ({ pick, role: "avoid" as PickRole })),
  ];

  return entries.map(({ pick, role }, index) =>
    buildRankedPick({
      ...baseContext,
      pick,
      role,
      idSuffix: `${role}-${index}`,
    }),
  );
}

interface BuildRankedPickInput {
  readonly idSuffix: string;
  readonly matchId: RankedPick["matchId"];
  readonly matchLabel: string;
  readonly group: RankedPick["group"];
  readonly scheduledAt: RankedPick["scheduledAt"];
  readonly pick: ValuedPick;
  readonly role: PickRole;
  readonly confidence: number;
  readonly factors: MatchAnalysisWithMatch["factors"];
}

function buildRankedPick(input: BuildRankedPickInput): RankedPick {
  const risk = computeRiskScore(input.role, input.pick, input.factors);
  const motivationScore = computeMotivationScore(input.factors);
  const scoreBreakdown = computeScoreBreakdown(
    input.confidence,
    input.pick.value.edge,
    risk,
    motivationScore,
  );
  const finalScore = Math.round(
    scoreBreakdown.confidenceComponent +
      scoreBreakdown.edgeComponent +
      scoreBreakdown.lowRiskComponent +
      scoreBreakdown.motivationComponent,
  );

  const category = classifyPickCategory({
    role: input.role,
    confidence: input.confidence,
    edge: input.pick.value.edge,
    risk,
    valueClassification: input.pick.value.classification,
  });

  return {
    id: `${input.matchId}-${input.idSuffix}`,
    matchId: input.matchId,
    matchLabel: input.matchLabel,
    group: input.group,
    scheduledAt: input.scheduledAt,
    market: input.pick.market,
    pickLabel: input.pick.label,
    selection: input.pick.selection,
    mockOdds: input.pick.value.mockOdds,
    estimatedProbability: input.pick.value.estimatedProbability,
    fairOdds: input.pick.value.fairOdds,
    edge: input.pick.value.edge,
    valueClassification: input.pick.value.classification,
    risk,
    confidence: input.confidence,
    motivationScore,
    finalScore,
    category,
    pickRole: input.role,
    primaryReason: buildPrimaryReason({
      category,
      pick: input.pick,
      confidence: input.confidence,
      risk,
      edge: input.pick.value.edge,
      scoreBreakdown,
    }),
    scoreBreakdown,
  };
}

function computeRiskScore(
  role: PickRole,
  pick: ValuedPick,
  factors: MatchAnalysisWithMatch["factors"],
): number {
  let risk =
    factors.tightMatchRisk * 7 +
    factors.lowBlockRisk * 5 +
    ((factors.home.rotationRisk + factors.away.rotationRisk) / 2) * 4;

  if (role === "aggressive") risk += 25;
  if (role === "avoid") risk += 15;
  if (pick.value.classification === "high_value_high_risk") risk += 15;
  if (pick.market === "match_winner") risk += 10;
  if (pick.market === "asian_handicap") risk += 8;

  return clamp(Math.round(risk), 0, 100);
}

function computeMotivationScore(
  factors: MatchAnalysisWithMatch["factors"],
): number {
  const avgMotivation = (factors.home.motivation + factors.away.motivation) / 2;
  let score = avgMotivation * 10;

  if (factors.home.needsWin && factors.away.needsWin) score += 10;
  else if (factors.home.needsWin || factors.away.needsWin) score += 5;

  return clamp(Math.round(score), 0, 100);
}

function computeScoreBreakdown(
  confidence: number,
  edge: number,
  risk: number,
  motivationScore: number,
): ScoreBreakdown {
  const positiveEdge = Math.max(0, edge);
  const edgeNormalized = clamp(positiveEdge / MAX_EDGE_FOR_SCORE, 0, 1) * 100;
  const lowRiskScore = 100 - risk;

  return {
    confidenceComponent: round(confidence * SCORE_WEIGHTS.confidence),
    edgeComponent: round(edgeNormalized * SCORE_WEIGHTS.edge),
    lowRiskComponent: round(lowRiskScore * SCORE_WEIGHTS.lowRisk),
    motivationComponent: round(motivationScore * SCORE_WEIGHTS.motivation),
  };
}

interface ClassifyInput {
  readonly role: PickRole;
  readonly confidence: number;
  readonly edge: number;
  readonly risk: number;
  readonly valueClassification: ValuedPick["value"]["classification"];
}

function classifyPickCategory(input: ClassifyInput): PickCategory {
  if (
    input.role === "avoid" ||
    input.valueClassification === "no_bet" ||
    input.edge <= 0
  ) {
    return "avoid";
  }

  if (
    input.role === "aggressive" ||
    input.risk >= 65 ||
    input.valueClassification === "high_value_high_risk"
  ) {
    return "aggressive";
  }

  if (input.confidence >= 70 && input.risk <= 40) {
    return "super_safe";
  }

  if (input.confidence >= 45 && input.edge > 0) {
    return "value";
  }

  if (input.role === "conservative") {
    return "conservative";
  }

  return input.edge > 0 ? "value" : "conservative";
}

function buildPrimaryReason(params: {
  category: PickCategory;
  pick: ValuedPick;
  confidence: number;
  risk: number;
  edge: number;
  scoreBreakdown: ScoreBreakdown;
}): string {
  const { category, pick, confidence, risk, edge, scoreBreakdown } = params;

  if (category === "avoid") {
    return `Sin valor (${VALUE_CLASSIFICATION_LABELS[pick.value.classification]}): cuota ${pick.value.mockOdds} por debajo de la justa ${pick.value.fairOdds}.`;
  }

  if (category === "super_safe") {
    return `Alta confianza (${Math.round(confidence)}%) con riesgo bajo (${risk}/100) y edge ${formatEdgePct(edge)}.`;
  }

  if (category === "aggressive") {
    return `Edge ${formatEdgePct(edge)} pero riesgo elevado (${risk}/100); solo para exposición agresiva.`;
  }

  if (category === "value") {
    return `Edge positivo ${formatEdgePct(edge)} con confianza media (${Math.round(confidence)}%); componente valor ${scoreBreakdown.edgeComponent.toFixed(1)} pts.`;
  }

  return `Pick conservador equilibrado: confianza ${Math.round(confidence)}%, riesgo ${risk}/100, ${PICK_CATEGORY_LABELS[category].toLowerCase()}.`;
}

function formatEdgePct(edge: number): string {
  const pct = edge * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export {
  SCORE_WEIGHTS,
  SCORE_FORMULA_EXPLANATION,
  PICK_CATEGORY_LABELS,
};
