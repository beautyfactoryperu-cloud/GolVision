import type { PredictionOutcome } from "@/types";

export function validateRequired(
  value: string,
  fieldName: string,
): string | null {
  if (!value || value.trim().length === 0) {
    return `${fieldName} es obligatorio.`;
  }
  return null;
}

export function validateOdds(value: number, fieldName = "Cuota"): string | null {
  if (Number.isNaN(value)) return `${fieldName} debe ser un número.`;
  if (value <= 1) return `${fieldName} debe ser mayor a 1.`;
  return null;
}

export function validateProbabilityPercent(
  value: number,
  fieldName = "Probabilidad",
): string | null {
  if (Number.isNaN(value)) return `${fieldName} debe ser un número.`;
  if (value < 0 || value > 100) {
    return `${fieldName} debe estar entre 0 y 100.`;
  }
  return null;
}

export function validateScoreGoals(
  home: number,
  away: number,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (Number.isNaN(home) || home < 0 || !Number.isInteger(home)) {
    errors.homeGoals = "Goles local: entero ≥ 0.";
  }
  if (Number.isNaN(away) || away < 0 || !Number.isInteger(away)) {
    errors.awayGoals = "Goles visitante: entero ≥ 0.";
  }

  return errors;
}

export function parseScoreString(
  score: string,
): { home: number; away: number } | null {
  const trimmed = score.trim();
  const match = /^(\d+)\s*[-:]\s*(\d+)$/.exec(trimmed);
  if (!match) return null;
  return { home: Number(match[1]), away: Number(match[2]) };
}

export function validateScoreString(score: string): string | null {
  if (!score.trim()) return "Resultado es obligatorio (ej. 2-1).";
  const parsed = parseScoreString(score);
  if (!parsed) return "Formato inválido. Usa ej. 2-1 o 2:1.";
  const errors = validateScoreGoals(parsed.home, parsed.away);
  if (Object.keys(errors).length > 0) {
    return "Goles inválidos en el resultado.";
  }
  return null;
}

export function deriveOutcomeFromScore(
  home: number,
  away: number,
): PredictionOutcome {
  if (home > away) return "home_win";
  if (away > home) return "away_win";
  return "draw";
}

export function parseNumber(value: FormDataEntryValue | null): number {
  if (value === null || value === "") return NaN;
  return Number(String(value).replace(",", "."));
}

export function parseOptionalNumber(
  value: FormDataEntryValue | null,
): number | null {
  if (value === null || value === "") return null;
  const n = Number(String(value).replace(",", "."));
  return Number.isNaN(n) ? null : n;
}

export function collectErrors(
  checks: Array<[string, string | null]>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [field, message] of checks) {
    if (message) errors[field] = message;
  }
  return errors;
}
