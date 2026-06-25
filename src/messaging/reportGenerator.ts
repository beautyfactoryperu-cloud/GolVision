/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Professional Report Generator
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Pure functions — zero side effects, no I/O, fully testable.
 * Accepts ranked picks + system status → returns formatted strings
 * ready to be copied and shared with clients or subscribers.
 *
 * Three formats:
 *   "full"    → Complete professional report with all sections
 *   "compact" → Quick picks overview, one line per pick
 *   "brief"   → Executive premium brief — top pick + context
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { RankedPick } from "@/types";
import type { SystemStatus } from "@/lib/dashboard";

// ── Public types ──────────────────────────────────────────────────────────────

export type ReportFormat = "full" | "compact" | "brief";

export interface ReportInput {
  readonly picks: readonly RankedPick[];
  readonly avoidPicks: readonly RankedPick[];
  readonly systemStatus: SystemStatus;
  readonly avgEdge: number;
  /** Active (non-avoid) pick count. */
  readonly activePicks: number;
}

export interface GeneratedReport {
  readonly format: ReportFormat;
  readonly title: string;
  readonly text: string;
  readonly generatedAt: string;
  readonly characterCount: number;
  readonly lineCount: number;
}

// ── Internal helpers ──────────────────────────────────────────────────────────

const LINE = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━";
const THIN = "─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─";

function formatDate(iso: string, locale = "es-ES"): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/New_York",
  }).format(new Date(iso));
}

function formatShortDate(iso: string, locale = "es-ES"): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

function formatEdge(edge: number): string {
  const pct = edge * 100;
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

function formatOdds(odds: number): string {
  return odds.toFixed(2);
}

function stars(finalScore: number): string {
  if (finalScore >= 85) return "⭐⭐⭐";
  if (finalScore >= 65) return "⭐⭐";
  return "⭐";
}

function categoryIcon(category: RankedPick["category"]): string {
  const icons: Record<RankedPick["category"], string> = {
    super_safe:   "🔒",
    conservative: "✅",
    value:        "💎",
    aggressive:   "⚡",
    avoid:        "❌",
  };
  return icons[category];
}

function categoryLabel(category: RankedPick["category"]): string {
  const labels: Record<RankedPick["category"], string> = {
    super_safe:   "SÚPER SEGURA",
    conservative: "CONSERVADORA",
    value:        "VALOR",
    aggressive:   "AGRESIVA",
    avoid:        "EVITAR",
  };
  return labels[category];
}

function confidenceBar(score: number, width = 10): string {
  const filled = Math.round((score / 100) * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

// ── Format builders ───────────────────────────────────────────────────────────

/**
 * FULL REPORT
 * Complete professional document with header, ranked picks, avoidance list,
 * system summary, and disclaimer. Suitable for premium subscribers.
 */
function buildFull(input: ReportInput, now: string): string {
  const { picks, avoidPicks, systemStatus, avgEdge, activePicks } = input;
  const topPicks = picks.slice(0, 5);

  const lines: string[] = [];

  // ── Header ──
  lines.push(LINE);
  lines.push("📊  G O L V I S I Ó N  S P O R T S  A I");
  lines.push(`     Análisis del día · Mundial 2026`);
  lines.push(`     ${formatDate(now)}`);
  lines.push(`     Motor IA ${systemStatus.modelVersion}`);
  lines.push(LINE);
  lines.push("");

  // ── Top Picks ──
  if (topPicks.length === 0) {
    lines.push("⚠️  No hay picks activos en este momento.");
  } else {
    lines.push(`🏆  TOP PICKS — ALTA CONFIANZA (${topPicks.length}/${activePicks} activos)`);
    lines.push(LINE);
    lines.push("");

    topPicks.forEach((pick, idx) => {
      lines.push(`#${idx + 1}  ${categoryIcon(pick.category)}  ${categoryLabel(pick.category)}  ·  Score ${pick.finalScore}/100`);
      lines.push(`     ${pick.pickLabel}`);
      lines.push(`     ⚽ Grupo ${pick.group}  ·  ${pick.matchLabel}`);
      lines.push(`     💰 Cuota ${formatOdds(pick.mockOdds)}  ·  Cuota justa ${formatOdds(pick.fairOdds)}  ·  Edge ${formatEdge(pick.edge)}`);
      lines.push(`     📊 Confianza ${pick.confidence}/100  [${confidenceBar(pick.confidence, 8)}]`);
      lines.push(`     📝 ${pick.primaryReason}`);
      lines.push("");
    });
  }

  // ── Full ranking summary ──
  if (picks.length > 5) {
    lines.push(THIN);
    lines.push(`📋  RANKING COMPLETO (${picks.length} picks)`);
    lines.push("");
    picks.slice(5).forEach((pick, idx) => {
      const edge = formatEdge(pick.edge);
      lines.push(`  ${idx + 6}. ${pick.pickLabel}  ·  @${formatOdds(pick.mockOdds)}  ·  Edge ${edge}  ·  ${pick.confidence}/100`);
    });
    lines.push("");
  }

  // ── Avoid list ──
  if (avoidPicks.length > 0) {
    lines.push(LINE);
    lines.push("⚠️  PICKS A EVITAR");
    lines.push(LINE);
    lines.push("");
    avoidPicks.forEach((pick) => {
      lines.push(`  ❌  ${pick.pickLabel}  ·  @${formatOdds(pick.mockOdds)}  ·  ${pick.primaryReason}`);
    });
    lines.push("");
  }

  // ── System summary ──
  lines.push(LINE);
  lines.push("📈  RESUMEN DEL SISTEMA");
  lines.push(LINE);
  lines.push("");
  lines.push(`  • Partidos analizados  : ${systemStatus.matchesLoaded}`);
  lines.push(`  • Picks activos        : ${activePicks}`);
  lines.push(`  • Edge promedio        : ${formatEdge(avgEdge)}`);
  lines.push(`  • Errores aprendidos   : ${systemStatus.recordedErrors}`);
  lines.push(`  • Precisión del modelo : ${systemStatus.modelVersion}`);
  lines.push("");

  // ── Disclaimer ──
  lines.push(THIN);
  lines.push("⚠️  Este análisis es generado por inteligencia artificial con fines");
  lines.push("    informativos. Las cuotas son indicativas. Apuesta con responsabilidad.");
  lines.push("🔒  Uso exclusivo para suscriptores de Golvisión Sports AI.");
  lines.push(LINE);

  return lines.join("\n");
}

/**
 * COMPACT REPORT
 * Quick overview — one line per pick, no explanations.
 * Suitable for channels, groups, or daily digests.
 */
function buildCompact(input: ReportInput, now: string): string {
  const { picks, avoidPicks, systemStatus } = input;

  const lines: string[] = [];

  lines.push(`📊  GOLVISIÓN SPORTS AI  ·  ${formatShortDate(now)}`);
  lines.push(`⚡ Motor IA ${systemStatus.modelVersion}  ·  ${systemStatus.matchesLoaded} partidos analizados`);
  lines.push("");

  if (picks.length === 0) {
    lines.push("No hay picks activos hoy.");
  } else {
    lines.push("🏆  PICKS DEL DÍA:");
    lines.push("");
    picks.slice(0, 8).forEach((pick, idx) => {
      const edgeStr = formatEdge(pick.edge);
      const icon = categoryIcon(pick.category);
      lines.push(`  ${idx + 1}. ${icon} ${pick.pickLabel}  @${formatOdds(pick.mockOdds)}  (Edge ${edgeStr})  ${stars(pick.finalScore)}`);
    });
  }

  if (avoidPicks.length > 0) {
    lines.push("");
    lines.push("⚠️  EVITAR:");
    avoidPicks.slice(0, 4).forEach((pick) => {
      lines.push(`  ❌ ${pick.pickLabel}  @${formatOdds(pick.mockOdds)}`);
    });
  }

  lines.push("");
  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push("🔒 Golvisión Sports AI");

  return lines.join("\n");
}

/**
 * PREMIUM BRIEF
 * Executive-style report: one lead pick, context, complementary markets.
 * One page, high-signal, no noise. For high-value clients.
 */
function buildBrief(input: ReportInput, now: string): string {
  const { picks, avoidPicks, systemStatus, avgEdge } = input;

  const lead = picks[0];
  const complementary = picks.slice(1, 4);
  const lines: string[] = [];

  lines.push(LINE);
  lines.push("  G O L V I S I Ó N  ·  INFORME PREMIUM");
  lines.push(`  ${formatDate(now)}`);
  lines.push(`  Motor IA ${systemStatus.modelVersion}  ·  Edge promedio ${formatEdge(avgEdge)}`);
  lines.push(LINE);
  lines.push("");

  if (!lead) {
    lines.push("  Sin picks de alta confianza disponibles hoy.");
    lines.push("");
    lines.push(LINE);
    lines.push("  Golvisión Sports AI  ·  Motor IA");
    lines.push(LINE);
    return lines.join("\n");
  }

  // ── Lead pick ──
  lines.push("  PICK PRINCIPAL DEL DÍA");
  lines.push(THIN);
  lines.push("");
  lines.push(`  ${lead.pickLabel}`);
  lines.push(`  Partido:    ${lead.matchLabel}  ·  Grupo ${lead.group}`);
  lines.push(`  Cuota:      ${formatOdds(lead.mockOdds)}  (Justa: ${formatOdds(lead.fairOdds)})`);
  lines.push(`  Edge:       ${formatEdge(lead.edge)}`);
  lines.push(`  Confianza:  ${lead.confidence}/100  [${confidenceBar(lead.confidence, 12)}]`);
  lines.push(`  Categoría:  ${categoryLabel(lead.category)}`);
  lines.push("");

  // ── Justification ──
  lines.push("  JUSTIFICACIÓN");
  lines.push(THIN);
  lines.push("");
  lines.push(`  ${lead.primaryReason}`);
  lines.push("");

  // ── Complementary ──
  if (complementary.length > 0) {
    lines.push("  MERCADOS COMPLEMENTARIOS");
    lines.push(THIN);
    lines.push("");
    complementary.forEach((pick) => {
      lines.push(`  • ${pick.pickLabel}  —  ${categoryLabel(pick.category)}  —  Edge ${formatEdge(pick.edge)}`);
    });
    lines.push("");
  }

  // ── Avoid ──
  if (avoidPicks.length > 0) {
    lines.push("  PICKS A EVITAR HOY");
    lines.push(THIN);
    lines.push("");
    avoidPicks.slice(0, 3).forEach((pick) => {
      lines.push(`  ❌ ${pick.pickLabel}  @${formatOdds(pick.mockOdds)}`);
    });
    lines.push("");
  }

  lines.push(LINE);
  lines.push("  Golvisión Sports AI  ·  Motor IA");
  lines.push("  Uso exclusivo para suscriptores.");
  lines.push(LINE);

  return lines.join("\n");
}

// ── Public API ────────────────────────────────────────────────────────────────

export function generateReport(
  input: ReportInput,
  format: ReportFormat,
  now = new Date().toISOString(),
): GeneratedReport {
  let text: string;
  let title: string;

  switch (format) {
    case "full":
      text  = buildFull(input, now);
      title = "Reporte completo";
      break;
    case "compact":
      text  = buildCompact(input, now);
      title = "Picks rápidos";
      break;
    case "brief":
      text  = buildBrief(input, now);
      title = "Informe premium";
      break;
  }

  return {
    format,
    title,
    text,
    generatedAt: now,
    characterCount: text.length,
    lineCount: text.split("\n").length,
  };
}

/** Convenience: generate all three formats at once. */
export function generateAllReports(
  input: ReportInput,
  now = new Date().toISOString(),
): Record<ReportFormat, GeneratedReport> {
  return {
    full:    generateReport(input, "full",    now),
    compact: generateReport(input, "compact", now),
    brief:   generateReport(input, "brief",   now),
  };
}
