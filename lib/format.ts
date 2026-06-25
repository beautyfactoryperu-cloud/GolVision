import type { AnalysisPick, ConfidenceLevel, MatchStatus, PredictionOutcome } from "@/types";

const STATUS_LABELS: Record<MatchStatus, string> = {
  scheduled: "Programado",
  live: "En vivo",
  halftime: "Descanso",
  finished: "Finalizado",
  postponed: "Aplazado",
  cancelled: "Cancelado",
};

const OUTCOME_LABELS: Record<PredictionOutcome, string> = {
  home_win: "Victoria local",
  draw: "Empate",
  away_win: "Victoria visitante",
};

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  very_high: "Muy alta",
};

export function formatMatchStatus(status: MatchStatus): string {
  return STATUS_LABELS[status];
}

export function formatPredictionOutcome(outcome: PredictionOutcome): string {
  return OUTCOME_LABELS[outcome];
}

export function formatConfidenceLevel(level: ConfidenceLevel): string {
  return CONFIDENCE_LABELS[level];
}

export function formatDateTime(iso: string, locale = "es-ES"): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/New_York",
  }).format(new Date(iso));
}

export function formatDateHeading(isoDate: string, locale = "es-ES"): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T12:00:00.000Z`));
}

export function formatScore(home: number, away: number): string {
  return `${home} - ${away}`;
}

export function formatConfidence(score: number): string {
  return `${Math.round(score)}%`;
}

export function formatProbability(probability: number): string {
  return `${Math.round(probability * 100)}%`;
}

export function formatPickLabel(pick: AnalysisPick): string {
  return pick.label;
}

export function formatOdds(odds: number): string {
  return odds.toFixed(2);
}

export function formatEdge(edge: number): string {
  const pct = edge * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

export function formatValueClassification(
  classification: import("@/types").ValueClassification,
): string {
  const labels: Record<import("@/types").ValueClassification, string> = {
    no_bet: "NO BET",
    low_value: "Bajo valor",
    medium_value: "Valor medio",
    high_value_high_risk: "Alto valor / Riesgo",
  };
  return labels[classification];
}
