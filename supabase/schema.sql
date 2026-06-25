-- =============================================================================
-- Golvisión · Supabase Schema
-- Mundial de Fútbol 2026
-- =============================================================================
-- Run this entire file in the Supabase SQL Editor after creating your project.
--
-- RLS (Row Level Security) is NOT enabled in this initial schema.
-- Comments marked with [RLS] indicate where to add policies once auth is set up.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper: auto-update updated_at on every row change
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- 1. data_sources
--    Registry of known data providers. Mirrors src/intelligence/sourceReliability/knownSources.ts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS data_sources (
  id               text        PRIMARY KEY,
  name             text        NOT NULL,
  tier             text        NOT NULL
                               CHECK (tier IN ('official','high_trust','medium_trust','low_trust','rumor')),
  base_score       integer     NOT NULL CHECK (base_score BETWEEN 0 AND 100),
  description      text        NOT NULL DEFAULT '',
  authoritative_for text[]     NOT NULL DEFAULT '{}',
  created_at       timestamptz NOT NULL DEFAULT NOW()
);

-- [RLS] ALTER TABLE data_sources ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON data_sources FOR SELECT USING (true);
-- [RLS] CREATE POLICY "admin write" ON data_sources FOR ALL USING (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- 2. teams
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS teams (
  id                     text        PRIMARY KEY,   -- matches TypeScript TeamId (e.g. "team-bra")
  name                   text        NOT NULL,
  short_name             text        NOT NULL,
  code                   text        NOT NULL CHECK (char_length(code) = 3),
  fifa_ranking           integer     NOT NULL CHECK (fifa_ranking > 0),
  "group"                text        NOT NULL
                                     CHECK ("group" IN ('A','B','C','D','E','F','G','H','I','J','K','L')),
  coach                  text        NOT NULL DEFAULT '',
  flag_emoji             text        NOT NULL DEFAULT '',
  form                   text[]      NOT NULL DEFAULT '{}',    -- ['W','D','L',...]
  world_cup_appearances  integer     NOT NULL DEFAULT 0 CHECK (world_cup_appearances >= 0),
  best_finish            text        NOT NULL DEFAULT '',
  created_at             timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS teams_group_idx ON teams("group");

-- [RLS] ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON teams FOR SELECT USING (true);

-- ---------------------------------------------------------------------------
-- 3. players
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS players (
  id                 text        PRIMARY KEY,   -- matches TypeScript PlayerId
  team_id            text        NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name               text        NOT NULL,
  position           text        NOT NULL
                                 CHECK (position IN ('GK','CB','LB','RB','CDM','CM','CAM','LW','RW','ST')),
  jersey_number      integer     NOT NULL CHECK (jersey_number BETWEEN 1 AND 99),
  age                integer     NOT NULL CHECK (age BETWEEN 15 AND 50),
  club               text        NOT NULL DEFAULT '',
  nationality        text        NOT NULL DEFAULT '',
  is_captain         boolean     NOT NULL DEFAULT false,
  market_value_eur   bigint      NOT NULL DEFAULT 0 CHECK (market_value_eur >= 0),
  goals_season       integer     NOT NULL DEFAULT 0 CHECK (goals_season >= 0),
  assists_season     integer     NOT NULL DEFAULT 0 CHECK (assists_season >= 0),
  created_at         timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS players_team_id_idx ON players(team_id);

-- [RLS] ALTER TABLE players ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON players FOR SELECT USING (true);

-- ---------------------------------------------------------------------------
-- 4. group_standings
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS group_standings (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id          text        NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  "group"          text        NOT NULL
                               CHECK ("group" IN ('A','B','C','D','E','F','G','H','I','J','K','L')),
  played           integer     NOT NULL DEFAULT 0 CHECK (played >= 0),
  points           integer     NOT NULL DEFAULT 0 CHECK (points >= 0),
  goals_for        integer     NOT NULL DEFAULT 0 CHECK (goals_for >= 0),
  goals_against    integer     NOT NULL DEFAULT 0 CHECK (goals_against >= 0),
  goal_difference  integer     NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT NOW(),
  updated_at       timestamptz NOT NULL DEFAULT NOW(),
  UNIQUE (team_id, "group")
);

CREATE TRIGGER group_standings_updated_at
  BEFORE UPDATE ON group_standings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX IF NOT EXISTS group_standings_group_idx ON group_standings("group");

-- [RLS] ALTER TABLE group_standings ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON group_standings FOR SELECT USING (true);

-- ---------------------------------------------------------------------------
-- 5. matches
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS matches (
  id              text        PRIMARY KEY,   -- matches TypeScript MatchId
  home_team_id    text        NOT NULL REFERENCES teams(id),
  away_team_id    text        NOT NULL REFERENCES teams(id),
  scheduled_at    timestamptz NOT NULL,
  status          text        NOT NULL DEFAULT 'scheduled'
                              CHECK (status IN ('scheduled','live','halftime','finished','postponed','cancelled')),
  stage           text        NOT NULL DEFAULT 'group'
                              CHECK (stage IN ('group','round_of_32','round_of_16','quarter_final','semi_final','third_place','final')),
  "group"         text        NOT NULL
                              CHECK ("group" IN ('A','B','C','D','E','F','G','H','I','J','K','L')),
  matchday        integer     NOT NULL DEFAULT 1 CHECK (matchday BETWEEN 1 AND 10),
  venue_name      text        NOT NULL DEFAULT '',
  venue_city      text        NOT NULL DEFAULT '',
  venue_country   text        NOT NULL DEFAULT '',
  score_home      integer     CHECK (score_home >= 0),
  score_away      integer     CHECK (score_away >= 0),
  minute          integer     CHECK (minute BETWEEN 0 AND 120),
  created_at      timestamptz NOT NULL DEFAULT NOW(),
  updated_at      timestamptz NOT NULL DEFAULT NOW(),
  CHECK (
    (score_home IS NULL AND score_away IS NULL) OR
    (score_home IS NOT NULL AND score_away IS NOT NULL)
  )
);

CREATE TRIGGER matches_updated_at
  BEFORE UPDATE ON matches
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX IF NOT EXISTS matches_status_idx      ON matches(status);
CREATE INDEX IF NOT EXISTS matches_group_idx       ON matches("group");
CREATE INDEX IF NOT EXISTS matches_scheduled_at_idx ON matches(scheduled_at);
CREATE INDEX IF NOT EXISTS matches_home_team_idx   ON matches(home_team_id);
CREATE INDEX IF NOT EXISTS matches_away_team_idx   ON matches(away_team_id);

-- [RLS] ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON matches FOR SELECT USING (true);
-- [RLS] CREATE POLICY "admin write" ON matches FOR ALL USING (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- 6. match_context
--    Pre-match tactical context: motivation, rotation risk, tactical profile.
--    Mirrors types/match-context.ts → UpcomingMatchContext
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS match_context (
  id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id                text        NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
  "group"                 text        NOT NULL,

  -- Home team context
  home_points_before      integer     NOT NULL DEFAULT 0 CHECK (home_points_before >= 0),
  home_motivation         numeric(4,2) NOT NULL DEFAULT 0.5 CHECK (home_motivation BETWEEN 0 AND 1),
  home_needs_win          boolean     NOT NULL DEFAULT false,
  home_draw_sufficient    boolean     NOT NULL DEFAULT false,
  home_rotation_risk      numeric(4,2) NOT NULL DEFAULT 0.2 CHECK (home_rotation_risk BETWEEN 0 AND 1),
  home_tactical_profile   text        NOT NULL DEFAULT 'balanced'
                                      CHECK (home_tactical_profile IN ('possession_attack','counter_attack','low_block','high_press','balanced','direct')),

  -- Away team context
  away_points_before      integer     NOT NULL DEFAULT 0 CHECK (away_points_before >= 0),
  away_motivation         numeric(4,2) NOT NULL DEFAULT 0.5 CHECK (away_motivation BETWEEN 0 AND 1),
  away_needs_win          boolean     NOT NULL DEFAULT false,
  away_draw_sufficient    boolean     NOT NULL DEFAULT false,
  away_rotation_risk      numeric(4,2) NOT NULL DEFAULT 0.2 CHECK (away_rotation_risk BETWEEN 0 AND 1),
  away_tactical_profile   text        NOT NULL DEFAULT 'balanced'
                                      CHECK (away_tactical_profile IN ('possession_attack','counter_attack','low_block','high_press','balanced','direct')),

  -- Match-level context
  low_block_risk          numeric(4,2) NOT NULL DEFAULT 0.3 CHECK (low_block_risk BETWEEN 0 AND 1),
  goal_expectation        numeric(4,2) NOT NULL DEFAULT 2.5 CHECK (goal_expectation >= 0),
  tight_match_risk        numeric(4,2) NOT NULL DEFAULT 0.3 CHECK (tight_match_risk BETWEEN 0 AND 1),

  created_at              timestamptz NOT NULL DEFAULT NOW(),
  updated_at              timestamptz NOT NULL DEFAULT NOW()
);

CREATE TRIGGER match_context_updated_at
  BEFORE UPDATE ON match_context
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX IF NOT EXISTS match_context_match_id_idx ON match_context(match_id);

-- [RLS] ALTER TABLE match_context ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON match_context FOR SELECT USING (true);

-- ---------------------------------------------------------------------------
-- 7. odds_snapshots
--    One snapshot per match (upsert semantics). Full market map stored as JSONB.
--    Mirrors types/odds-value.ts → MatchOddsSnapshot
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS odds_snapshots (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id    text        NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
  markets     jsonb       NOT NULL DEFAULT '{}',
  -- markets keys: match_winner_home, match_winner_draw, match_winner_away,
  --   double_chance_home_draw, double_chance_away_draw, double_chance_home_away,
  --   over_1_5, under_4_5, win_home_under_4_5, win_away_under_4_5,
  --   draw_no_bet_home, draw_no_bet_away, btts_yes, btts_no
  created_at  timestamptz NOT NULL DEFAULT NOW(),
  updated_at  timestamptz NOT NULL DEFAULT NOW()
);

CREATE TRIGGER odds_snapshots_updated_at
  BEFORE UPDATE ON odds_snapshots
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX IF NOT EXISTS odds_snapshots_match_id_idx ON odds_snapshots(match_id);

-- [RLS] ALTER TABLE odds_snapshots ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON odds_snapshots FOR SELECT USING (true);
-- [RLS] CREATE POLICY "admin write" ON odds_snapshots FOR ALL USING (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- 8. prediction_errors
--    Memory of past prediction failures. Append-only by convention.
--    Mirrors types/prediction-error.ts → PredictionError
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prediction_errors (
  id                       text        PRIMARY KEY,   -- PredictionErrorId
  match_id                 text        NOT NULL REFERENCES matches(id),
  match_label              text        NOT NULL,
  prediction_id            text        NOT NULL,
  predicted_outcome        text        NOT NULL
                                       CHECK (predicted_outcome IN ('home_win','draw','away_win')),
  predicted_score_home     integer     NOT NULL CHECK (predicted_score_home >= 0),
  predicted_score_away     integer     NOT NULL CHECK (predicted_score_away >= 0),
  actual_outcome           text        NOT NULL
                                       CHECK (actual_outcome IN ('home_win','draw','away_win')),
  actual_score_home        integer     NOT NULL CHECK (actual_score_home >= 0),
  actual_score_away        integer     NOT NULL CHECK (actual_score_away >= 0),
  error_reason             text        NOT NULL DEFAULT '',
  category                 text        NOT NULL DEFAULT 'other'
                                       CHECK (category IN (
                                         'underestimated_team','overestimated_team',
                                         'injury_impact_missed','tactical_surprise',
                                         'weather_conditions','referee_influence',
                                         'home_advantage','fatigue_rotation',
                                         'overestimated_goals','other'
                                       )),
  failure_type             text        NOT NULL DEFAULT 'other',
  lesson_learned           text        NOT NULL DEFAULT '',
  recommended_adjustment   text        NOT NULL DEFAULT '',
  recorded_at              timestamptz NOT NULL DEFAULT NOW(),
  created_at               timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS prediction_errors_match_id_idx    ON prediction_errors(match_id);
CREATE INDEX IF NOT EXISTS prediction_errors_category_idx    ON prediction_errors(category);
CREATE INDEX IF NOT EXISTS prediction_errors_failure_type_idx ON prediction_errors(failure_type);
CREATE INDEX IF NOT EXISTS prediction_errors_recorded_at_idx  ON prediction_errors(recorded_at DESC);

-- [RLS] ALTER TABLE prediction_errors ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON prediction_errors FOR SELECT USING (true);
-- [RLS] CREATE POLICY "admin write" ON prediction_errors FOR ALL USING (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- 9. injury_news
--    Manual injuries and team news entries.
--    Mirrors types/manual-input.ts → ManualInjuryNews
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS injury_news (
  id           text        PRIMARY KEY,
  type         text        NOT NULL CHECK (type IN ('injury','news')),
  team_id      text        NOT NULL REFERENCES teams(id),
  team_name    text        NOT NULL,
  player_name  text,
  title        text        NOT NULL,
  description  text        NOT NULL DEFAULT '',
  severity     text        CHECK (severity IN ('minor','moderate','severe')),
  status       text        CHECK (status IN ('recovering','doubtful','out','fit')),
  reported_at  timestamptz NOT NULL DEFAULT NOW(),
  created_at   timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS injury_news_team_id_idx    ON injury_news(team_id);
CREATE INDEX IF NOT EXISTS injury_news_type_idx       ON injury_news(type);
CREATE INDEX IF NOT EXISTS injury_news_reported_at_idx ON injury_news(reported_at DESC);

-- [RLS] ALTER TABLE injury_news ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON injury_news FOR SELECT USING (true);
-- [RLS] CREATE POLICY "admin write" ON injury_news FOR ALL USING (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- 10. tactical_notes
--     Analyst notes per match/team.
--     Mirrors types/manual-input.ts → TacticalNote
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tactical_notes (
  id           text        PRIMARY KEY,
  match_id     text        NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  match_label  text        NOT NULL,
  team_id      text        REFERENCES teams(id),
  team_name    text,
  title        text        NOT NULL,
  content      text        NOT NULL DEFAULT '',
  created_at   timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS tactical_notes_match_id_idx ON tactical_notes(match_id);
CREATE INDEX IF NOT EXISTS tactical_notes_team_id_idx  ON tactical_notes(team_id);
CREATE INDEX IF NOT EXISTS tactical_notes_created_at_idx ON tactical_notes(created_at DESC);

-- [RLS] ALTER TABLE tactical_notes ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON tactical_notes FOR SELECT USING (true);
-- [RLS] CREATE POLICY "admin write" ON tactical_notes FOR ALL USING (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------------
-- 11. audit_events
--     Immutable append-only audit trail.
--     Mirrors src/audit/types.ts → AuditEvent
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_events (
  id                    text        PRIMARY KEY,
  "timestamp"           timestamptz NOT NULL DEFAULT NOW(),
  entity_type           text        NOT NULL
                                    CHECK (entity_type IN (
                                      'match','odds','result','injury','lineup',
                                      'tactical_note','prediction_error','player','team','news'
                                    )),
  entity_id             text        NOT NULL,
  entity_label          text        NOT NULL DEFAULT '',
  action                text        NOT NULL CHECK (action IN ('create','update','delete')),
  previous_value        jsonb,
  new_value             jsonb       NOT NULL DEFAULT '{}',
  source_id             text        NOT NULL DEFAULT 'manual_admin',
  source_name           text        NOT NULL DEFAULT '',
  source_tier           text        NOT NULL DEFAULT 'medium_trust'
                                    CHECK (source_tier IN ('official','high_trust','medium_trust','low_trust','rumor')),
  reliability_score     integer     NOT NULL DEFAULT 50 CHECK (reliability_score BETWEEN 0 AND 100),
  expected_impact       text        NOT NULL DEFAULT 'low'
                                    CHECK (expected_impact IN ('none','low','medium','high','critical')),
  requires_confirmation boolean     NOT NULL DEFAULT false,
  confirmed_by          text,
  confirmed_at          timestamptz,
  notes                 text,
  created_at            timestamptz NOT NULL DEFAULT NOW()
);

-- Audit events are immutable — no UPDATE trigger needed.
-- The only permitted UPDATE is confirming an event (confirmed_by + confirmed_at).

CREATE INDEX IF NOT EXISTS audit_events_entity_type_idx    ON audit_events(entity_type);
CREATE INDEX IF NOT EXISTS audit_events_entity_id_idx      ON audit_events(entity_id);
CREATE INDEX IF NOT EXISTS audit_events_timestamp_idx      ON audit_events("timestamp" DESC);
CREATE INDEX IF NOT EXISTS audit_events_pending_idx        ON audit_events(requires_confirmation)
  WHERE requires_confirmation = true AND confirmed_by IS NULL;
CREATE INDEX IF NOT EXISTS audit_events_source_id_idx      ON audit_events(source_id);

-- [RLS] ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
-- [RLS] CREATE POLICY "public read" ON audit_events FOR SELECT USING (true);
-- [RLS] CREATE POLICY "admin insert" ON audit_events FOR INSERT WITH CHECK (auth.role() = 'authenticated');
-- [RLS] CREATE POLICY "admin confirm" ON audit_events FOR UPDATE USING (
-- [RLS]   auth.role() = 'authenticated' AND confirmed_by IS NULL
-- [RLS] ) WITH CHECK (
-- [RLS]   -- only confirmed_by and confirmed_at may change
-- [RLS]   entity_type = OLD.entity_type AND entity_id = OLD.entity_id AND action = OLD.action
-- [RLS] );

-- =============================================================================
-- End of schema
-- =============================================================================
