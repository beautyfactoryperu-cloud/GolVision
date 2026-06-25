import type { ManualInjuryNews } from "@/types";
import { injuryId, isoDateTime, teamId, type TeamId } from "@/types";
import { logActivity } from "./activityLogStore";

let counter = 0;
const entries: ManualInjuryNews[] = [];

function nextId(): string {
  counter += 1;
  return `manual-inj-${Date.now()}-${counter}`;
}

export function addInjuryOrNews(
  input: Omit<ManualInjuryNews, "id" | "reportedAt">,
): ManualInjuryNews {
  const entry: ManualInjuryNews = {
    ...input,
    id: nextId(),
    reportedAt: isoDateTime(new Date().toISOString()),
  };
  entries.unshift(entry);
  logActivity(
    "injury_news",
    `${input.type === "injury" ? "Lesión" : "Noticia"}: ${input.title} (${input.teamName})`,
  );
  return entry;
}

export function listInjuriesAndNews(limit?: number): readonly ManualInjuryNews[] {
  const list = [...entries];
  return limit ? list.slice(0, limit) : list;
}

export function getInjuriesNewsByTeam(
  teamIdValue: TeamId,
): readonly ManualInjuryNews[] {
  return entries.filter((e) => e.teamId === teamIdValue);
}

export function getInjuriesNewsCount(): number {
  return entries.length;
}

/** Compatibilidad con motor: cuenta lesiones manuales activas por equipo. */
export function countManualInjuriesForTeam(teamIdValue: TeamId): number {
  return entries.filter(
    (e) =>
      e.type === "injury" &&
      e.teamId === teamIdValue &&
      (e.status === "out" || e.status === "doubtful"),
  ).length;
}

export { teamId, injuryId };
