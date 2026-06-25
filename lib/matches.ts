import { TEAM_BY_ID } from "@/src/data";
import {
  getMatchByIdMerged,
  listAllMatchesMerged,
} from "@/src/manual/stores/matchesStore";
import type { Match, MatchId, MatchWithTeams } from "@/types";

export function getAllMatches(): readonly Match[] {
  return listAllMatchesMerged();
}

export function getMatchById(id: MatchId): Match | undefined {
  return getMatchByIdMerged(id);
}

export function enrichMatch(match: Match): MatchWithTeams | null {
  const homeTeam = TEAM_BY_ID.get(match.homeTeamId);
  const awayTeam = TEAM_BY_ID.get(match.awayTeamId);

  if (!homeTeam || !awayTeam) {
    return null;
  }

  return { match, homeTeam, awayTeam };
}

export function getAllMatchesWithTeams(): MatchWithTeams[] {
  return getAllMatches()
    .map(enrichMatch)
    .filter((item): item is MatchWithTeams => item !== null);
}

export function getUpcomingMatches(): MatchWithTeams[] {
  return getAllMatchesWithTeams().filter(
    (item) => item.match.status === "scheduled" || item.match.status === "live",
  );
}

export function groupMatchesByDate(
  matches: MatchWithTeams[],
): Readonly<Record<string, MatchWithTeams[]>> {
  const grouped: Record<string, MatchWithTeams[]> = {};

  for (const match of matches) {
    const dateKey = match.match.scheduledAt.slice(0, 10);
    const list = grouped[dateKey] ?? [];
    list.push(match);
    grouped[dateKey] = list;
  }

  return grouped;
}
