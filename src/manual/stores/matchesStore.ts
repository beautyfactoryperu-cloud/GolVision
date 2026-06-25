import type { Match, MatchId } from "@/types";
import { isoDateTime, matchId } from "@/types";
import { UPCOMING_MATCHES } from "@/src/data/upcomingMatches";
import { logActivity } from "./activityLogStore";

let matchCounter = 0;
const addedMatches: Match[] = [];
const matchOverrides = new Map<MatchId, Match>();

function nextMatchId(): MatchId {
  matchCounter += 1;
  return matchId(`match-manual-${Date.now()}-${matchCounter}`);
}

export function listAllMatchesMerged(): Match[] {
  const byId = new Map<MatchId, Match>();

  for (const match of UPCOMING_MATCHES) {
    byId.set(match.id, match);
  }
  for (const match of addedMatches) {
    byId.set(match.id, match);
  }
  for (const [id, override] of matchOverrides) {
    const base = byId.get(id);
    if (base) {
      byId.set(id, { ...base, ...override, id });
    } else {
      byId.set(id, override);
    }
  }

  return [...byId.values()].sort(
    (a, b) =>
      new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );
}

export function getMatchByIdMerged(id: MatchId): Match | undefined {
  return listAllMatchesMerged().find((m) => m.id === id);
}

export function addManualMatch(
  input: Omit<Match, "id" | "createdAt" | "updatedAt" | "score" | "minute"> & {
    readonly score?: Match["score"];
    readonly minute?: Match["minute"];
  },
): Match {
  const now = isoDateTime(new Date().toISOString());
  const match: Match = {
    ...input,
    id: nextMatchId(),
    score: input.score ?? null,
    minute: input.minute ?? null,
    createdAt: now,
    updatedAt: now,
  };
  addedMatches.push(match);
  logActivity("match_add", `Partido añadido: ${match.id} (Grupo ${match.group})`);
  return match;
}

export function updateManualMatch(
  id: MatchId,
  patch: Partial<Omit<Match, "id" | "createdAt">>,
): Match | null {
  const existing = getMatchByIdMerged(id);
  if (!existing) return null;

  const now = isoDateTime(new Date().toISOString());
  const updated: Match = {
    ...existing,
    ...patch,
    id,
    updatedAt: now,
  };

  const isManualAdd = addedMatches.some((m) => m.id === id);
  if (isManualAdd) {
    const idx = addedMatches.findIndex((m) => m.id === id);
    addedMatches[idx] = updated;
  } else {
    matchOverrides.set(id, updated);
  }

  logActivity("match_edit", `Partido actualizado: ${id}`);
  return updated;
}

export function setMatchResult(
  id: MatchId,
  homeGoals: number,
  awayGoals: number,
  status: Match["status"] = "finished",
): Match | null {
  return updateManualMatch(id, {
    score: { home: homeGoals, away: awayGoals },
    status,
    minute: status === "finished" ? 90 : null,
  });
}

export function getManualMatchCount(): number {
  return addedMatches.length + matchOverrides.size;
}

export function getAddedMatches(): readonly Match[] {
  return [...addedMatches];
}

export function getMatchOverrides(): ReadonlyMap<MatchId, Match> {
  return matchOverrides;
}
