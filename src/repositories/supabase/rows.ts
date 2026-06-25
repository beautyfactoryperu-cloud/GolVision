/**
 * Golvisión · Supabase Row Types
 *
 * Plain interfaces that mirror each table's column layout.
 * These are NOT auto-generated — they are manually maintained and should
 * stay in sync with supabase/schema.sql.
 *
 * When you add a column to schema.sql, add it here too.
 */

// ---------------------------------------------------------------------------
// matches
// ---------------------------------------------------------------------------
export interface MatchRow {
  id:            string;
  home_team_id:  string;
  away_team_id:  string;
  scheduled_at:  string;
  status:        string;
  stage:         string;
  group:         string;
  matchday:      number;
  venue_name:    string;
  venue_city:    string;
  venue_country: string;
  score_home:    number | null;
  score_away:    number | null;
  minute:        number | null;
  created_at:    string;
  updated_at:    string;
}

// ---------------------------------------------------------------------------
// odds_snapshots
// ---------------------------------------------------------------------------
export interface OddsSnapshotRow {
  id:         string;
  match_id:   string;
  markets:    Record<string, number>;  // OddsMarketKey → number
  created_at: string;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// prediction_errors
// ---------------------------------------------------------------------------
export interface PredictionErrorRow {
  id:                     string;
  match_id:               string;
  match_label:            string;
  prediction_id:          string;
  predicted_outcome:      string;
  predicted_score_home:   number;
  predicted_score_away:   number;
  actual_outcome:         string;
  actual_score_home:      number;
  actual_score_away:      number;
  error_reason:           string;
  category:               string;
  failure_type:           string;
  lesson_learned:         string;
  recommended_adjustment: string;
  recorded_at:            string;
  created_at:             string;
}

// ---------------------------------------------------------------------------
// injury_news
// ---------------------------------------------------------------------------
export interface InjuryNewsRow {
  id:          string;
  type:        string;
  team_id:     string;
  team_name:   string;
  player_name: string | null;
  title:       string;
  description: string;
  severity:    string | null;
  status:      string | null;
  reported_at: string;
  created_at:  string;
}

// ---------------------------------------------------------------------------
// tactical_notes
// ---------------------------------------------------------------------------
export interface TacticalNoteRow {
  id:          string;
  match_id:    string;
  match_label: string;
  team_id:     string | null;
  team_name:   string | null;
  title:       string;
  content:     string;
  created_at:  string;
}

// ---------------------------------------------------------------------------
// audit_events
// ---------------------------------------------------------------------------
export interface AuditEventRow {
  id:                    string;
  timestamp:             string;
  entity_type:           string;
  entity_id:             string;
  entity_label:          string;
  action:                string;
  previous_value:        unknown | null;
  new_value:             unknown;
  source_id:             string;
  source_name:           string;
  source_tier:           string;
  reliability_score:     number;
  expected_impact:       string;
  requires_confirmation: boolean;
  confirmed_by:          string | null;
  confirmed_at:          string | null;
  notes:                 string | null;
  created_at:            string;
}
