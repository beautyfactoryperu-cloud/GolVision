/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Data Contracts — Validators
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * One `validate*` function per input type.
 * Each function returns a `ValidationResult<T>` — never throws.
 * All coercions are explicit and logged as warnings.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import {
  ok, fail,
  collectFieldErrors,
  requireString, requireNumber, requirePositiveNumber,
  requireRange, requireOdds, requireISODate,
  validateEnvelope,
} from "./base";
import type { ValidationResult } from "./base";
import type {
  TeamDataInput,
  PlayerDataInput,
  MatchDataInput,
  OddsDataInput,
  InjuryDataInput,
  LineupDataInput,
  NewsDataInput,
  ResultDataInput,
} from "./inputs";

// ── Shared allowed-value sets ─────────────────────────────────────────────────

const VALID_GROUPS   = new Set(["A","B","C","D","E","F","G","H","I","J","K","L"]);
const VALID_STAGES   = new Set(["group","round_of_32","round_of_16","quarter_final","semi_final","third_place","final"]);
const VALID_STATUSES = new Set(["scheduled","live","halftime","finished","postponed","cancelled"]);
const VALID_POSITIONS= new Set(["GK","CB","LB","RB","CDM","CM","CAM","LW","RW","ST"]);
const VALID_INJURY_STATUS  = new Set(["out","doubtful","recovering","fit"]);
const VALID_SEVERITY       = new Set(["minor","moderate","severe"]);
const VALID_CONFIRMATION   = new Set(["confirmed","probable","rumoured"]);
const VALID_NEWS_CATEGORIES= new Set(["tactical","administrative","disciplinary","weather","general"]);
const VALID_IMPACT         = new Set(["none","low","medium","high"]);

function requireEnum(value: unknown, field: string, allowed: Set<string>): string | null {
  if (typeof value !== "string" || !allowed.has(value))
    return `${field} debe ser uno de: ${[...allowed].join(", ")}.`;
  return null;
}

// ── 1 · Team ──────────────────────────────────────────────────────────────────

export function validateTeamDataInput(
  raw: unknown,
): ValidationResult<TeamDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["name",          requireString(r.name,          "name")],
    ["code",          requireString(r.code,          "code")],
    ["fifaRanking",   requireRange(r.fifaRanking,    "fifaRanking", 1, 250)],
    ["group",         requireEnum(r.group,           "group", VALID_GROUPS)],
    ["flagEmoji",     requireString(r.flagEmoji,     "flagEmoji")],
    ["currentPoints", requireRange(r.currentPoints,  "currentPoints", 0, 9)],
    ["goalsFor",      requireRange(r.goalsFor,       "goalsFor", 0, 100)],
    ["goalsAgainst",  requireRange(r.goalsAgainst,   "goalsAgainst", 0, 100)],
    ["matchesPlayed", requireRange(r.matchesPlayed,  "matchesPlayed", 0, 3)],
  ]);

  const errors = { ...envErrors, ...fieldErrors };
  if (Object.keys(errors).length > 0) return fail(errors);

  const warnings: string[] = [];
  if (typeof r.code === "string" && r.code.length !== 3)
    warnings.push("code debería tener 3 letras (ej. BRA).");

  return ok(raw as TeamDataInput, warnings);
}

// ── 2 · Player ────────────────────────────────────────────────────────────────

export function validatePlayerDataInput(
  raw: unknown,
): ValidationResult<PlayerDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["teamCode",     requireString(r.teamCode,    "teamCode")],
    ["name",         requireString(r.name,        "name")],
    ["position",     requireEnum(r.position,      "position", VALID_POSITIONS)],
    ["age",          requireRange(r.age,           "age", 15, 50)],
    ["marketValueM", requireRange(r.marketValueM, "marketValueM", 0, 300)],
    ["shirtNumber",  requireRange(r.shirtNumber,  "shirtNumber", 1, 99)],
  ]);

  const errors = { ...envErrors, ...fieldErrors };
  if (Object.keys(errors).length > 0) return fail(errors);
  return ok(raw as PlayerDataInput);
}

// ── 3 · Match ─────────────────────────────────────────────────────────────────

export function validateMatchDataInput(
  raw: unknown,
): ValidationResult<MatchDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["homeTeamCode", requireString(r.homeTeamCode, "homeTeamCode")],
    ["awayTeamCode", requireString(r.awayTeamCode, "awayTeamCode")],
    ["group",        requireEnum(r.group,          "group", VALID_GROUPS)],
    ["matchday",     requireRange(r.matchday,      "matchday", 1, 7)],
    ["scheduledAt",  requireISODate(r.scheduledAt, "scheduledAt")],
    ["venueName",    requireString(r.venueName,    "venueName")],
    ["venueCity",    requireString(r.venueCity,    "venueCity")],
    ["venueCountry", requireString(r.venueCountry, "venueCountry")],
    ["stage",        requireEnum(r.stage,          "stage", VALID_STAGES)],
    ["status",       requireEnum(r.status,         "status", VALID_STATUSES)],
  ]);

  const errors = { ...envErrors, ...fieldErrors };
  if (Object.keys(errors).length > 0) return fail(errors);

  const warnings: string[] = [];
  if (r.homeTeamCode === r.awayTeamCode)
    warnings.push("homeTeamCode y awayTeamCode son iguales — ¿es correcto?");

  return ok(raw as MatchDataInput, warnings);
}

// ── 4 · Odds ──────────────────────────────────────────────────────────────────

export function validateOddsDataInput(
  raw: unknown,
): ValidationResult<OddsDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["matchIdentifier", requireString(r.matchIdentifier, "matchIdentifier")],
    ["homeWin",         requireOdds(r.homeWin,   "homeWin")],
    ["draw",            requireOdds(r.draw,      "draw")],
    ["awayWin",         requireOdds(r.awayWin,   "awayWin")],
    ["over15",          requireOdds(r.over15,    "over15")],
    ["under45",         requireOdds(r.under45,   "under45")],
    ["bttsYes",         requireOdds(r.bttsYes,   "bttsYes")],
    ["bookmaker",       requireString(r.bookmaker, "bookmaker")],
  ]);

  const errors = { ...envErrors, ...fieldErrors };
  if (Object.keys(errors).length > 0) return fail(errors);

  const warnings: string[] = [];
  // Sanity check: implied probabilities should sum close to 1.10-1.25 (margin)
  if (typeof r.homeWin === "number" && typeof r.draw === "number" && typeof r.awayWin === "number") {
    const impliedSum = 1/r.homeWin + 1/r.draw + 1/r.awayWin;
    if (impliedSum < 1.0) warnings.push("Las probabilidades implícitas suman < 100% — verificar cuotas.");
    if (impliedSum > 1.4) warnings.push("Margen implícito > 40% — cuotas inusualmente bajas.");
  }

  return ok(raw as OddsDataInput, warnings);
}

// ── 5 · Injury ────────────────────────────────────────────────────────────────

export function validateInjuryDataInput(
  raw: unknown,
): ValidationResult<InjuryDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["playerName", requireString(r.playerName, "playerName")],
    ["teamCode",   requireString(r.teamCode,   "teamCode")],
    ["status",     requireEnum(r.status,       "status", VALID_INJURY_STATUS)],
    ["severity",   requireEnum(r.severity,     "severity", VALID_SEVERITY)],
    ["description",requireString(r.description,"description")],
    ["expectedReturn", r.expectedReturn !== null ? requireISODate(r.expectedReturn, "expectedReturn") : null],
  ]);

  const errors = { ...envErrors, ...fieldErrors };
  if (Object.keys(errors).length > 0) return fail(errors);

  const warnings: string[] = [];
  if (r.status === "out" && r.expectedReturn === null)
    warnings.push("Jugador 'out' sin fecha estimada de regreso.");

  return ok(raw as InjuryDataInput, warnings);
}

// ── 6 · Lineup ────────────────────────────────────────────────────────────────

export function validateLineupDataInput(
  raw: unknown,
): ValidationResult<LineupDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["matchIdentifier",    requireString(r.matchIdentifier,    "matchIdentifier")],
    ["teamCode",           requireString(r.teamCode,           "teamCode")],
    ["formation",          requireString(r.formation,          "formation")],
    ["confirmationLevel",  requireEnum(r.confirmationLevel, "confirmationLevel", VALID_CONFIRMATION)],
  ]);

  const errors = { ...envErrors, ...fieldErrors };

  const warnings: string[] = [];
  if (!Array.isArray(r.starters))        errors["starters"]  = "starters debe ser un array.";
  else if (r.starters.length !== 11)     warnings.push(`starters tiene ${r.starters.length} jugadores (se esperan 11).`);
  if (!Array.isArray(r.substitutes))     errors["substitutes"] = "substitutes debe ser un array.";
  else if (r.substitutes.length > 12)    warnings.push("substitutes supera los 12 permitidos.");

  if (Object.keys(errors).length > 0) return fail(errors, warnings);
  return ok(raw as LineupDataInput, warnings);
}

// ── 7 · News ──────────────────────────────────────────────────────────────────

export function validateNewsDataInput(
  raw: unknown,
): ValidationResult<NewsDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["headline",         requireString(r.headline,  "headline")],
    ["body",             requireString(r.body,      "body")],
    ["category",         requireEnum(r.category,    "category",  VALID_NEWS_CATEGORIES)],
    ["predictiveImpact", requireEnum(r.predictiveImpact, "predictiveImpact", VALID_IMPACT)],
  ]);

  const errors = { ...envErrors, ...fieldErrors };
  if (Object.keys(errors).length > 0) return fail(errors);

  const warnings: string[] = [];
  if (r.predictiveImpact === "high" && (r.body as string).length < 30)
    warnings.push("Noticia de alto impacto con descripción muy corta — considera ampliarla.");

  return ok(raw as NewsDataInput, warnings);
}

// ── 8 · Result ────────────────────────────────────────────────────────────────

export function validateResultDataInput(
  raw: unknown,
): ValidationResult<ResultDataInput> {
  if (!raw || typeof raw !== "object") return fail({ _root: "Se esperaba un objeto." });
  const r = raw as Record<string, unknown>;
  const envErrors = validateEnvelope(r as never);

  const fieldErrors = collectFieldErrors([
    ["matchIdentifier", requireString(r.matchIdentifier, "matchIdentifier")],
    ["homeGoals",       requireRange(r.homeGoals,  "homeGoals",  0, 30)],
    ["awayGoals",       requireRange(r.awayGoals,  "awayGoals",  0, 30)],
  ]);

  if (r.predictionCorrect === false) {
    if (!r.errorReason || (r.errorReason as string).trim() === "")
      fieldErrors["errorReason"] = "errorReason es obligatorio cuando la predicción falló.";
    if (!r.lessonLearned || (r.lessonLearned as string).trim() === "")
      fieldErrors["lessonLearned"] = "lessonLearned es obligatorio cuando la predicción falló.";
  }

  const errors = { ...envErrors, ...fieldErrors };
  if (Object.keys(errors).length > 0) return fail(errors);
  return ok(raw as ResultDataInput);
}
