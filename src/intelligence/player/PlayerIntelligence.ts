/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Intelligence Core — Player Intelligence Module
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Analyses individual players and produces a squad-level intelligence report.
 *
 * Six dimensions per player:
 *   importance          — how central the player is to the team system
 *   offensiveImpact     — contribution to goal creation
 *   defensiveImpact     — contribution to defensive solidity
 *   physicalCondition   — fitness / injury status
 *   tacticalInfluence   — versatility and positional intelligence
 *   replacementQuality  — how well the bench can cover this player's absence
 *
 * "Key risk" players are those with high importance AND doubtful/injured status.
 * The engine surfaces these explicitly because memory shows they are historically
 * the most underweighted variable in incorrect predictions.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { Player, InjuryStatus } from "@/types";
import type {
  PlayerImpactReport,
  SquadIntelligenceReport,
  WeightedVariable,
  IntelligenceWeights,
} from "../types";
import { score100, weight, DEFAULT_WEIGHTS } from "../types";

// ── Types ─────────────────────────────────────────────────────────────────────

/** Minimal injury record needed by this module. */
export interface PlayerInjuryInfo {
  readonly playerId: string;
  readonly status: InjuryStatus;
  readonly severity: "minor" | "moderate" | "severe";
}

export interface PlayerIntelligenceInput {
  readonly players: readonly Player[];
  readonly injuries: readonly PlayerInjuryInfo[];
  readonly weights?: IntelligenceWeights["player"];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function linearNorm(v: number, min: number, max: number): number {
  if (max === min) return 50;
  return clamp(((v - min) / (max - min)) * 100, 0, 100);
}

function makeVar(
  id: string,
  label: string,
  rawValue: number,
  unit: string,
  normalised: number,
  w: number,
  signal: "positive" | "negative" | "neutral",
  description: string,
): WeightedVariable {
  const ns = score100(normalised);
  return {
    id,
    label,
    rawValue,
    unit,
    normalised: ns,
    weight: weight(w),
    contribution: ns * w,
    signal,
    description,
  };
}

// ── Position constants ────────────────────────────────────────────────────────

/** Positions in attack order — used to estimate tactical centrality. */
const ATTACK_POSITIONS   = ["ST", "LW", "RW", "CAM"] as const;
const MID_POSITIONS      = ["CM", "CDM"] as const;
const DEFENSIVE_POSITIONS = ["CB", "LB", "RB", "GK"] as const;

function isAttacker(pos: string): boolean { return (ATTACK_POSITIONS as readonly string[]).includes(pos); }
function isMidfielder(pos: string): boolean { return (MID_POSITIONS as readonly string[]).includes(pos); }
function isDefender(pos: string): boolean { return (DEFENSIVE_POSITIONS as readonly string[]).includes(pos); }

// ── Market value percentile ───────────────────────────────────────────────────
// Within a squad, higher value → higher importance proxy

function marketValuePercentile(player: Player, allPlayers: readonly Player[]): number {
  const values = allPlayers.map((p) => p.marketValueEur);
  const max = Math.max(...values, 1);
  return linearNorm(player.marketValueEur, 0, max);
}

// ── Physical condition from injury ───────────────────────────────────────────

const CONDITION_SCORES: Record<InjuryStatus, number> = {
  fit:        100,
  recovering:  55,
  doubtful:    30,
  out:          0,
};

// ── Single-player analysis ────────────────────────────────────────────────────

function analysePlayer(
  player: Player,
  injury: PlayerInjuryInfo | undefined,
  allPlayers: readonly Player[],
  w: IntelligenceWeights["player"],
): PlayerImpactReport {
  const injuryStatus = injury?.status ?? "fit";
  const injurySeverity = injury?.severity ?? "minor";

  // ── 1. Importance ─────────────────────────────────────────────────────────
  const valuePct = marketValuePercentile(player, allPlayers);
  const captainBonus = player.isCaptain ? 12 : 0;
  const positionBonus = isAttacker(player.position) ? 8 : isMidfielder(player.position) ? 5 : 2;
  const importanceRaw = clamp(valuePct * 0.65 + captainBonus + positionBonus, 0, 100);
  const impSig: WeightedVariable["signal"] =
    importanceRaw >= 70 ? "positive" : importanceRaw <= 35 ? "negative" : "neutral";
  const impVar = makeVar(
    "importance",
    "Importancia en el sistema",
    Math.round(importanceRaw),
    "%",
    importanceRaw,
    w.importance,
    impSig,
    player.isCaptain
      ? `Capitán del equipo. Referente táctico y emocional; su presencia organiza el sistema.`
      : importanceRaw >= 70
        ? `Jugador clave por valor de mercado (€${(player.marketValueEur / 1e6).toFixed(0)}M) y posición crítica (${player.position}).`
        : `Jugador de rotación. Impacto moderado en el esquema titular.`,
  );

  // ── 2. Offensive impact ───────────────────────────────────────────────────
  const goalContrib = player.goalsSeason + player.assistsSeason * 0.6;
  const attackWeight = isAttacker(player.position) ? 1.0 : isMidfielder(player.position) ? 0.55 : 0.15;
  const offRaw = clamp(goalContrib * 6 * attackWeight + (isAttacker(player.position) ? 10 : 0), 0, 100);
  const offSig: WeightedVariable["signal"] = offRaw >= 50 ? "positive" : offRaw <= 15 ? "negative" : "neutral";
  const offVar = makeVar(
    "offensive_impact",
    "Impacto ofensivo",
    goalContrib,
    "G+A",
    offRaw,
    w.offensiveImpact,
    offSig,
    `${player.goalsSeason} goles y ${player.assistsSeason} asistencias esta temporada. ` +
      (offRaw >= 60
        ? "Desequilibrante en ataque; capaz de decidir por sí solo."
        : offRaw >= 30
          ? "Contribución ofensiva moderada; parte del mecanismo colectivo."
          : "Impacto ofensivo limitado; no es su función principal."),
  );

  // ── 3. Defensive impact ───────────────────────────────────────────────────
  const defWeight = isDefender(player.position) ? 1.0 : isMidfielder(player.position) ? 0.55 : 0.20;
  const defRaw = clamp(
    defWeight * 70 +
    linearNorm(Math.max(0, 35 - player.age), 0, 35) * 0.15 +
    (player.isCaptain ? 8 : 0),
    0, 100,
  );
  const defSig: WeightedVariable["signal"] =
    isDefender(player.position) ? (defRaw >= 55 ? "positive" : "neutral") : "neutral";
  const defVar = makeVar(
    "defensive_impact",
    "Impacto defensivo",
    Math.round(defRaw),
    "%",
    defRaw,
    w.defensiveImpact,
    defSig,
    isDefender(player.position)
      ? `Posición defensiva clave (${player.position}). Impacto directo en la solidez del bloque.`
      : isMidfielder(player.position)
        ? `Mediocampista con responsabilidad defensiva dual. Organiza la presión.`
        : `Rol ofensivo; impacto defensivo secundario pero colabora en recuperación.`,
  );

  // ── 4. Physical condition ─────────────────────────────────────────────────
  const condRaw = CONDITION_SCORES[injuryStatus];
  const condSig: WeightedVariable["signal"] =
    condRaw >= 80 ? "positive" : condRaw <= 30 ? "negative" : "negative";
  const condVar = makeVar(
    "physical_condition",
    "Estado físico",
    condRaw,
    "%",
    condRaw,
    w.physicalCondition,
    condSig,
    injuryStatus === "fit"
      ? "Jugador en plenas condiciones físicas; listo para participar al 100%."
      : injuryStatus === "recovering"
        ? `En recuperación (lesión ${injurySeverity}). Participación probable pero con limitaciones.`
        : injuryStatus === "doubtful"
          ? `Dudoso (lesión ${injurySeverity}). Alta incertidumbre sobre su presencia en el once.`
          : `Baja confirmada. Ausencia que impacta directamente en el potencial del equipo.`,
  );

  // ── 5. Tactical influence ─────────────────────────────────────────────────
  const positionVersatility = isMidfielder(player.position) ? 70 : isAttacker(player.position) ? 60 : 50;
  const experienceBonus = player.age >= 28 && player.age <= 34 ? 15 : player.age < 23 ? -10 : 5;
  const tactRaw = clamp(positionVersatility + experienceBonus + (player.isCaptain ? 15 : 0), 0, 100);
  const tactSig: WeightedVariable["signal"] = tactRaw >= 65 ? "positive" : "neutral";
  const tactVar = makeVar(
    "tactical_influence",
    "Influencia táctica",
    tactRaw,
    "%",
    tactRaw,
    w.tacticalInfluence,
    tactSig,
    player.age >= 28 && player.age <= 34
      ? `Edad óptima para liderar sistemas complejos. ${player.age} años, experiencia consolidada.`
      : player.age < 23
        ? `Joven promesa (${player.age} años); talento alto pero experiencia limitada a nivel mundial.`
        : `Jugador en madurez (${player.age} años). Comprensión táctica sólida.`,
  );

  // ── 6. Replacement quality ────────────────────────────────────────────────
  // If the player is fit → replacement quality doesn't matter now (score 100)
  // If injured → estimate how replaceable the role is
  let repRaw = 100;
  if (injuryStatus !== "fit") {
    if (isAttacker(player.position) && importanceRaw >= 60) repRaw = 30;
    else if (isAttacker(player.position)) repRaw = 55;
    else if (isMidfielder(player.position)) repRaw = 60;
    else repRaw = 70;
    if (player.isCaptain) repRaw -= 15;
    repRaw = clamp(repRaw, 0, 100);
  }
  const repSig: WeightedVariable["signal"] =
    injuryStatus === "fit" ? "positive" : repRaw <= 40 ? "negative" : "neutral";
  const repVar = makeVar(
    "replacement_quality",
    "Calidad del sustituto",
    Math.round(repRaw),
    "%",
    repRaw,
    w.replacementQuality,
    repSig,
    injuryStatus === "fit"
      ? "El jugador está disponible; la calidad del sustituto no es relevante."
      : repRaw <= 40
        ? "Sustitución de baja calidad. La ausencia degradará notablemente el rendimiento del equipo."
        : repRaw <= 65
          ? "Sustituto competente disponible. Impacto manejable en el rendimiento colectivo."
          : "El equipo cuenta con un sustituto de calidad similar.",
  );

  // ── Assemble ──────────────────────────────────────────────────────────────
  const vars: WeightedVariable[] = [impVar, offVar, defVar, condVar, tactVar, repVar]
    .sort((a, b) => b.contribution - a.contribution);

  const totalContrib = vars.reduce((s, v) => s + v.contribution, 0);
  const overallImpact = score100(totalContrib);

  const isKeyRisk =
    importanceRaw >= 60 && (injuryStatus === "doubtful" || injuryStatus === "out");

  const narrative = buildPlayerNarrative(player, overallImpact, isKeyRisk, injuryStatus, vars);

  return {
    playerId: player.id,
    playerName: player.name,
    position: player.position,
    importance: impVar,
    offensiveImpact: offVar,
    defensiveImpact: defVar,
    physicalCondition: condVar,
    tacticalInfluence: tactVar,
    replacementQuality: repVar,
    variables: vars,
    overallImpact,
    isKeyRisk,
    narrative,
  };
}

function buildPlayerNarrative(
  player: Player,
  score: number,
  isKeyRisk: boolean,
  injuryStatus: InjuryStatus,
  vars: readonly WeightedVariable[],
): string {
  const topVar = vars[0];
  const riskFlag = isKeyRisk
    ? ` ⚠ RIESGO CLAVE: ${player.name} es dudoso/baja y su ausencia impacta significativamente.`
    : "";
  return (
    `${player.name} (${player.position}) — Impacto global: ${score}/100. ` +
    `Variable más determinante: ${topVar?.label ?? "N/A"} (${topVar?.description ?? ""}) ` +
    `Estado físico: ${injuryStatus}.${riskFlag}`
  );
}

// ── Squad-level analysis ──────────────────────────────────────────────────────

/**
 * Produces a `SquadIntelligenceReport` with individual player reports,
 * key players ranked by impact, injury risks surfaced, and overall squad scores.
 */
export function analyseSquad(input: PlayerIntelligenceInput): SquadIntelligenceReport {
  const { players, injuries } = input;
  const w = input.weights ?? DEFAULT_WEIGHTS.player;

  const injuryMap = new Map(injuries.map((i) => [i.playerId, i]));

  const playerReports: PlayerImpactReport[] = players
    .map((p) => analysePlayer(p, injuryMap.get(p.id), players, w))
    .sort((a, b) => b.overallImpact - a.overallImpact);

  const keyPlayers = playerReports.slice(0, 3);

  const injuryRisks = playerReports
    .filter((r) => r.isKeyRisk)
    .sort((a, b) => b.importance.normalised - a.importance.normalised);

  const avgImpact = playerReports.length > 0
    ? playerReports.reduce((s, r) => s + r.overallImpact, 0) / playerReports.length
    : 50;

  const avgReplacement = playerReports.length > 0
    ? playerReports.reduce((s, r) => s + r.replacementQuality.normalised, 0) / playerReports.length
    : 50;

  const squadScore  = score100(avgImpact);
  const depthScore  = score100(avgReplacement);

  const narrative = buildSquadNarrative(playerReports, keyPlayers, injuryRisks, squadScore, depthScore);

  return {
    teamId: players[0]?.teamId ?? "",
    players: playerReports,
    keyPlayers,
    injuryRisks,
    squadScore,
    depthScore,
    narrative,
  };
}

function buildSquadNarrative(
  all: readonly PlayerImpactReport[],
  key: readonly PlayerImpactReport[],
  risks: readonly PlayerImpactReport[],
  squadScore: number,
  depthScore: number,
): string {
  const keyNames = key.map((p) => p.playerName).join(", ");
  const riskText =
    risks.length > 0
      ? `Riesgos de ausencia confirmados: ${risks.map((r) => r.playerName).join(", ")}. Estas bajas reducen significativamente el potencial del equipo.`
      : "Sin bajas significativas en el grupo principal.";

  return (
    `Plantilla de ${all.length} jugadores analizados. Índice de calidad de plantilla: ${squadScore}/100. ` +
    `Jugadores clave: ${keyNames}. ` +
    riskText +
    ` Profundidad de banco: ${depthScore}/100.`
  );
}
