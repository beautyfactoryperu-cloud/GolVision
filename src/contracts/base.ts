/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Data Contracts — Base primitives
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Every external datum entering Golvisión must be wrapped in a DataEnvelope
 * before reaching any store or engine. The envelope captures provenance
 * (where the data came from), timestamp, and confidence so that the system
 * can decide whether to trust the datum, flag it for review, or reject it.
 *
 * No external dependencies — pure TypeScript.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ── Provenance ────────────────────────────────────────────────────────────────

/**
 * Unique identifier for a known data source.
 * Registered sources live in `sourceReliability/knownSources.ts`.
 */
export type SourceId = string & { readonly __brand: "SourceId" };

export function sourceId(raw: string): SourceId {
  if (!raw.trim()) throw new Error("SourceId cannot be empty.");
  return raw as SourceId;
}

// ── Validation result ─────────────────────────────────────────────────────────

/**
 * Discriminated union returned by every contract validator.
 *
 * On success `data` is the typed, narrowed payload.
 * `warnings` are informational — they don't block ingestion but should be
 * surfaced in the audit log (e.g. "field X was coerced from string to number").
 */
export type ValidationResult<T> =
  | { readonly ok: true;  readonly data: T;     readonly warnings: readonly string[] }
  | { readonly ok: false; readonly data?: never; readonly errors: Readonly<Record<string, string>>; readonly warnings: readonly string[] };

export function ok<T>(data: T, warnings: readonly string[] = []): ValidationResult<T> {
  return { ok: true, data, warnings };
}

export function fail<T = never>(
  errors: Readonly<Record<string, string>>,
  warnings: readonly string[] = [],
): ValidationResult<T> {
  return { ok: false, errors, warnings };
}

// ── Data envelope ─────────────────────────────────────────────────────────────

/**
 * Every input contract must extend or embed this envelope.
 * It is the minimal provenance record the system needs.
 */
export interface DataEnvelope {
  /**
   * Which system produced this datum.
   * Must match a registered SourceId.
   */
  readonly sourceId: SourceId;

  /**
   * ISO-8601 timestamp of when the datum was collected / observed.
   * Not the time it was submitted to Golvisión — the time it was true.
   */
  readonly observedAt: string;

  /**
   * Caller-supplied confidence that this datum is accurate, 0–100.
   * For automated sources this comes from the feed; for manual entries
   * it defaults to the source's baseline reliability score.
   */
  readonly confidence: number;

  /**
   * Optional free-text note: "confirmed via official press conference",
   * "rumour from local journalist", etc.
   */
  readonly notes?: string;
}

// ── Helper validators ─────────────────────────────────────────────────────────

/** Collect field-level errors from a series of [fieldName, errorOrNull] pairs. */
export function collectFieldErrors(
  checks: ReadonlyArray<readonly [string, string | null]>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [field, msg] of checks) {
    if (msg !== null) errors[field] = msg;
  }
  return errors;
}

export function requireString(value: unknown, field: string): string | null {
  if (typeof value !== "string" || !value.trim())
    return `${field} es obligatorio y debe ser texto.`;
  return null;
}

export function requireNumber(value: unknown, field: string): string | null {
  if (typeof value !== "number" || Number.isNaN(value))
    return `${field} debe ser un número válido.`;
  return null;
}

export function requirePositiveNumber(value: unknown, field: string): string | null {
  const base = requireNumber(value, field);
  if (base) return base;
  if ((value as number) <= 0) return `${field} debe ser mayor que 0.`;
  return null;
}

export function requireRange(
  value: unknown,
  field: string,
  min: number,
  max: number,
): string | null {
  const base = requireNumber(value, field);
  if (base) return base;
  const n = value as number;
  if (n < min || n > max) return `${field} debe estar entre ${min} y ${max}.`;
  return null;
}

export function requireOdds(value: unknown, field: string): string | null {
  const base = requireNumber(value, field);
  if (base) return base;
  if ((value as number) <= 1) return `${field} debe ser mayor que 1.00.`;
  return null;
}

export function requireISODate(value: unknown, field: string): string | null {
  if (typeof value !== "string" || !value.trim()) return `${field} es obligatorio.`;
  const d = Date.parse(value);
  if (Number.isNaN(d)) return `${field} debe ser una fecha ISO válida (YYYY-MM-DDThh:mm:ssZ).`;
  return null;
}

export function validateEnvelope(env: Partial<DataEnvelope>): Record<string, string> {
  return collectFieldErrors([
    ["sourceId",   requireString(env.sourceId,   "sourceId")],
    ["observedAt", requireISODate(env.observedAt, "observedAt")],
    ["confidence", requireRange(env.confidence,   "confidence", 0, 100)],
  ]);
}
