# Golvisión · Supabase Setup Guide

This guide explains how to connect Golvisión to a real Supabase database.  
The app continues to work with in-memory data until you complete this setup.

---

## Prerequisites

- A free [Supabase](https://supabase.com) account
- Node.js 18+ and the project running locally

---

## Step 1 — Create a Supabase project

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Click **New project**
3. Choose a name (e.g. `golvision-wc2026`), region, and database password
4. Wait for the project to be provisioned (~60 seconds)

---

## Step 2 — Run the schema

1. In your Supabase project, go to **SQL Editor** (left sidebar)
2. Click **+ New query**
3. Copy the entire contents of [`supabase/schema.sql`](./supabase/schema.sql)
4. Paste it into the editor and click **Run**
5. Verify: go to **Table Editor** — you should see 11 tables:
   - `data_sources`, `teams`, `players`, `group_standings`
   - `matches`, `match_context`
   - `odds_snapshots`, `prediction_errors`
   - `injury_news`, `tactical_notes`, `audit_events`

---

## Step 3 — Get your API keys

1. In your Supabase project, go to **Settings → API**
2. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ Keep secret

---

## Step 4 — Configure .env.local

```bash
# In the project root:
cp .env.example .env.local
```

Fill in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_USE_SUPABASE=true
```

---

## Step 5 — Restart the dev server

```bash
npm run dev
```

The app will now use Supabase for all data operations (matches, odds, errors, injuries, notes, audit log).

The in-memory mock data (upcoming matches, mock odds) is still used by the **analysis engine** for the dashboard — it reads from `src/data/upcomingMatches.ts` and `src/data/mockOdds.ts`.  
Data entered via `/admin` will be saved to Supabase and persist across restarts.

---

## Step 6 — Verify it works

1. Go to `/admin` and add a match
2. Check the Supabase **Table Editor → matches** — the row should appear
3. Add odds for the match → check `odds_snapshots`
4. Register a result → check `prediction_errors` (if prediction was wrong)
5. Check `audit_events` — every admin action should create a row

---

## Reverting to local mode

Set `NEXT_PUBLIC_USE_SUPABASE=false` in `.env.local` and restart.  
The app reverts to in-memory stores instantly — no data is lost from either backend.

---

## Enabling RLS (after adding auth)

The schema includes commented `[RLS]` blocks for every table.  
Once you add authentication:

1. Uncomment the `ENABLE ROW LEVEL SECURITY` lines in `supabase/schema.sql`
2. Run the policy statements in the SQL Editor
3. Update `src/lib/supabase/server.ts` to pass the user JWT for row-level access

---

## Table reference

| Table | Domain type | Notes |
|-------|-------------|-------|
| `teams` | `Team` | Seed from `src/data/worldCupGroups.ts` |
| `players` | `Player` | FK → teams |
| `matches` | `Match` | Main entity |
| `match_context` | `UpcomingMatchContext` | Pre-match tactical context |
| `odds_snapshots` | `MatchOddsSnapshot` | JSONB markets; one per match |
| `prediction_errors` | `PredictionError` | Append-only memory |
| `injury_news` | `ManualInjuryNews` | Injuries and team news |
| `tactical_notes` | `TacticalNote` | Analyst notes |
| `audit_events` | `AuditEvent` | Immutable audit trail |
| `data_sources` | `DataSource` | Source reliability registry |
| `group_standings` | `GroupStanding` | WC group table |

---

## Future steps (not yet implemented)

- Seed script: push mock data from `src/data/` to Supabase tables
- Auth: Supabase Auth + RLS for `/admin` protection
- Realtime: subscribe to `matches` changes for live score updates
- Edge Functions: run the analysis engine server-side on a schedule
