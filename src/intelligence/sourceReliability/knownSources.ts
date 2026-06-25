/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Source Reliability — Known Sources Registry
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Every source the system knows about is registered here.
 * When Supabase / external APIs are connected, new entries are added here
 * without touching the rest of the reliability module.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { DataSource, SourceTier } from "./types";

// ── Registry ──────────────────────────────────────────────────────────────────

const SOURCES_LIST: readonly DataSource[] = [

  // ── Official ──────────────────────────────────────────────────────────────

  {
    id:             "official_fifa",
    name:           "FIFA Oficial",
    tier:           "official",
    baseScore:      100,
    description:    "Fuente oficial de FIFA. Resultados, alineaciones y sanciones confirmadas.",
    authoritative:  ["match", "result", "lineup", "player"],
  },
  {
    id:             "official_confederation",
    name:           "Confederación (CONMEBOL/UEFA/etc.)",
    tier:           "official",
    baseScore:      98,
    description:    "Comunicados oficiales de la confederación organizadora.",
    authoritative:  ["match", "result", "injury", "player"],
  },
  {
    id:             "official_club",
    name:           "Club oficial",
    tier:           "official",
    baseScore:      95,
    description:    "Comunicado de prensa oficial del club (web o conferencia de prensa).",
    authoritative:  ["injury", "lineup", "news"],
  },

  // ── High trust ────────────────────────────────────────────────────────────

  {
    id:             "manual_admin",
    name:           "Registro manual (Admin Golvisión)",
    tier:           "high_trust",
    baseScore:      80,
    description:    "Datos introducidos manualmente por el analista de Golvisión. Alta confianza pero requiere verificación humana.",
    authoritative:  [],
  },
  {
    id:             "api_opta",
    name:           "API Opta / StatsPerform",
    tier:           "high_trust",
    baseScore:      95,
    description:    "Feed de datos de Opta. Estadísticas de partido y alineaciones en tiempo real.",
    authoritative:  ["match", "player", "lineup", "result"],
  },
  {
    id:             "api_statsbomb",
    name:           "API StatsBomb",
    tier:           "high_trust",
    baseScore:      93,
    description:    "Datos de eventos, presión y métricas avanzadas de StatsBomb.",
    authoritative:  ["player", "match"],
  },
  {
    id:             "api_fbref",
    name:           "FBref / Sports Reference",
    tier:           "high_trust",
    baseScore:      88,
    description:    "Estadísticas históricas y actuales de FBref.",
    authoritative:  ["team", "player"],
  },
  {
    id:             "api_odds_market",
    name:           "Mercado de cuotas (agregador)",
    tier:           "high_trust",
    baseScore:      85,
    description:    "Cuotas consolidadas de bookmakers regulados (Pinnacle, Bet365, etc.).",
    authoritative:  ["odds"],
  },

  // ── Medium trust ──────────────────────────────────────────────────────────

  {
    id:             "press_major",
    name:           "Prensa deportiva principal",
    tier:           "medium_trust",
    baseScore:      65,
    description:    "Medios reconocidos: The Athletic, Marca, L'Équipe, Globo Esporte.",
    authoritative:  ["news", "injury"],
  },
  {
    id:             "press_local",
    name:           "Prensa local del equipo",
    tier:           "medium_trust",
    baseScore:      58,
    description:    "Medios locales cubriendo al equipo directamente. Suelen tener acceso al club.",
    authoritative:  ["injury", "lineup", "news"],
  },
  {
    id:             "social_verified",
    name:           "Periodista verificado (X/Twitter)",
    tier:           "medium_trust",
    baseScore:      55,
    description:    "Cuentas verificadas de periodistas acreditados con historial comprobado.",
    authoritative:  ["injury", "news"],
  },

  // ── Low trust ─────────────────────────────────────────────────────────────

  {
    id:             "blog_unofficial",
    name:           "Blog / medio no oficial",
    tier:           "low_trust",
    baseScore:      30,
    description:    "Blogs, foros o medios sin acreditación. Requiere confirmación antes de usar.",
    authoritative:  [],
  },
  {
    id:             "social_unverified",
    name:           "Redes sociales (no verificado)",
    tier:           "low_trust",
    baseScore:      20,
    description:    "Cuentas no verificadas en X/Twitter, Instagram, etc.",
    authoritative:  [],
  },

  // ── Rumor ─────────────────────────────────────────────────────────────────

  {
    id:             "rumor_anonymous",
    name:           "Rumor anónimo",
    tier:           "rumor",
    baseScore:      5,
    description:    "Información sin fuente identificable. No afecta predicciones sin confirmación.",
    authoritative:  [],
  },
  {
    id:             "rumor_telegram",
    name:           "Rumor (Telegram / WhatsApp)",
    tier:           "rumor",
    baseScore:      8,
    description:    "Información circulando en grupos de mensajería. Sujeta a confirmación obligatoria.",
    authoritative:  [],
  },
];

// ── Lookup map ────────────────────────────────────────────────────────────────

export const SOURCE_BY_ID: ReadonlyMap<string, DataSource> =
  new Map(SOURCES_LIST.map((s) => [s.id, s]));

export const ALL_SOURCES: readonly DataSource[] = SOURCES_LIST;

/** Returns the source or a synthetic low-trust unknown source. */
export function getSource(id: string): DataSource {
  return (
    SOURCE_BY_ID.get(id) ?? {
      id,
      name:          `Fuente desconocida (${id})`,
      tier:          "low_trust" as SourceTier,
      baseScore:     20,
      description:   "Fuente no registrada en el sistema.",
      authoritative: [],
    }
  );
}

/** Returns all sources at or above the given tier. */
export function getSourcesAtTier(tier: SourceTier): readonly DataSource[] {
  const order: Record<SourceTier, number> = {
    official: 4, high_trust: 3, medium_trust: 2, low_trust: 1, rumor: 0,
  };
  return SOURCES_LIST.filter((s) => order[s.tier] >= order[tier]);
}
