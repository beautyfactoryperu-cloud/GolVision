/**
 * ─────────────────────────────────────────────────────────────────────────────
 * Golvisión · Data Contracts — 8 Input Contract Types
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Each contract describes the shape of data Golvisión ACCEPTS from any source
 * (manual form, future API, future scraper). All IDs are plain strings here —
 * the system mints branded IDs after validation passes.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { DataEnvelope } from "./base";

// ── 1 · TeamDataInput ─────────────────────────────────────────────────────────

export interface TeamDataInput extends DataEnvelope {
  readonly name:            string;
  readonly code:            string;   // 3-letter ISO code, e.g. "BRA"
  readonly fifaRanking:     number;   // 1-210
  readonly group:           string;   // "A"–"L"
  readonly flagEmoji:       string;
  /** Points accumulated up to this moment. */
  readonly currentPoints:   number;
  readonly goalsFor:        number;
  readonly goalsAgainst:    number;
  readonly matchesPlayed:   number;
}

// ── 2 · PlayerDataInput ───────────────────────────────────────────────────────

export interface PlayerDataInput extends DataEnvelope {
  readonly teamCode:        string;
  readonly name:            string;
  readonly position:        string;   // GK | CB | LB | RB | CDM | CM | CAM | LW | RW | ST
  readonly age:             number;
  /** FIFA / Transfermarkt market value in millions EUR. */
  readonly marketValueM:    number;
  /** Shirt number. */
  readonly shirtNumber:     number;
  readonly isStarter:       boolean;
}

// ── 3 · MatchDataInput ────────────────────────────────────────────────────────

export interface MatchDataInput extends DataEnvelope {
  readonly homeTeamCode:    string;
  readonly awayTeamCode:    string;
  readonly group:           string;
  readonly matchday:        number;   // 1–3 for group stage
  readonly scheduledAt:     string;   // ISO-8601
  readonly venueName:       string;
  readonly venueCity:       string;
  readonly venueCountry:    string;
  readonly stage:           string;   // "group" | "round_of_32" | …
  readonly status:          string;   // "scheduled" | "live" | "finished" | …
}

// ── 4 · OddsDataInput ────────────────────────────────────────────────────────

export interface OddsDataInput extends DataEnvelope {
  readonly matchIdentifier: string;   // matchId or "homeCode-awayCode-date"
  readonly homeWin:         number;   // decimal odds, e.g. 1.85
  readonly draw:            number;
  readonly awayWin:         number;
  readonly over15:          number;
  readonly under45:         number;
  readonly bttsYes:         number;
  /** Bookmaker offering these odds. */
  readonly bookmaker:       string;
}

// ── 5 · InjuryDataInput ──────────────────────────────────────────────────────

export interface InjuryDataInput extends DataEnvelope {
  readonly playerName:      string;
  readonly teamCode:        string;
  /** "out" | "doubtful" | "recovering" | "fit" */
  readonly status:          string;
  /** "minor" | "moderate" | "severe" */
  readonly severity:        string;
  /** Estimated return date, ISO-8601, null if unknown. */
  readonly expectedReturn:  string | null;
  /** Free-text description of the injury. */
  readonly description:     string;
  /** Injury type, e.g. "hamstring", "knee", "suspension" */
  readonly injuryType:      string | null;
}

// ── 6 · LineupDataInput ──────────────────────────────────────────────────────

export interface LineupDataInput extends DataEnvelope {
  readonly matchIdentifier: string;
  readonly teamCode:        string;
  /** Array of player names / shirt numbers in the starting XI. */
  readonly starters:        readonly string[];
  /** Array of substitutes (up to 12). */
  readonly substitutes:     readonly string[];
  /** "4-3-3" | "4-4-2" | … */
  readonly formation:       string;
  /** "confirmed" | "probable" | "rumoured" */
  readonly confirmationLevel: string;
}

// ── 7 · NewsDataInput ────────────────────────────────────────────────────────

export interface NewsDataInput extends DataEnvelope {
  readonly teamCode:        string | null;   // null = general tournament news
  readonly playerName:      string | null;
  readonly headline:        string;
  readonly body:            string;
  /** "tactical" | "administrative" | "disciplinary" | "weather" | "general" */
  readonly category:        string;
  /** Direct impact on match prediction: "none" | "low" | "medium" | "high" */
  readonly predictiveImpact: string;
}

// ── 8 · ResultDataInput ──────────────────────────────────────────────────────

export interface ResultDataInput extends DataEnvelope {
  readonly matchIdentifier: string;
  readonly homeGoals:       number;
  readonly awayGoals:       number;
  /** Whether the system's primary pick was correct. */
  readonly predictionCorrect: boolean;
  /** Only required when predictionCorrect is false. */
  readonly errorReason:     string | null;
  readonly lessonLearned:   string | null;
  readonly recommendedAdjustment: string | null;
  /** "low_block" | "rotation" | etc. */
  readonly failureType:     string | null;
  /** "underestimated_team" | "overestimated_goals" | etc. */
  readonly errorCategory:   string | null;
}
