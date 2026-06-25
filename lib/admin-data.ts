import { ALL_TEAMS } from "@/src/data/worldCupGroups";
import { listErrors } from "@/src/memory/predictionErrorsStore";
import {
  getRecentActivity,
  listAllMatchesMerged,
  listInjuriesAndNews,
  listTacticalNotes,
} from "@/src/manual/stores";
import { enrichMatch } from "@/lib/matches";

export async function getAdminFormOptions() {
  const matches = listAllMatchesMerged();

  return {
    teams: ALL_TEAMS.map((t) => ({
      id: t.id,
      name: t.name,
      group: t.group,
      code: t.code,
    })),
    matches: matches.map((m) => {
      const enriched = enrichMatch(m);
      return {
        id: m.id,
        label: enriched
          ? `${enriched.homeTeam.name} vs ${enriched.awayTeam.name}`
          : m.id,
        group: m.group,
        status: m.status,
        scheduledAt: m.scheduledAt,
        venue: m.venue,
        matchday: m.matchday,
        score: m.score,
      };
    }),
    recentActivity: getRecentActivity(12),
    errors: listErrors().slice(0, 8),
    injuriesNews: listInjuriesAndNews(8),
    tacticalNotes: listTacticalNotes(5),
  };
}

export type AdminFormOptions = Awaited<ReturnType<typeof getAdminFormOptions>>;
