/**
 * Server-side helper: builds all report variants from the live dashboard data.
 * Called once per page render — no client-side I/O needed.
 */
import type { ReportFormat, GeneratedReport } from "@/src/messaging/reportGenerator";
import { generateAllReports } from "@/src/messaging/reportGenerator";
import { getDashboardData } from "@/lib/dashboard";

export type { ReportFormat, GeneratedReport };

export interface MessagingData {
  readonly reports: Record<ReportFormat, GeneratedReport>;
  readonly generatedAt: string;
}

export function getMessagingData(): MessagingData {
  const { pickRanking, systemStatus } = getDashboardData();

  const activePicks = pickRanking.ranked.filter((p) => p.category !== "avoid");
  const avgEdge =
    activePicks.length > 0
      ? activePicks.reduce((s, p) => s + p.edge, 0) / activePicks.length
      : 0;

  const now = new Date().toISOString();

  const reports = generateAllReports(
    {
      picks:       pickRanking.ranked.filter((p) => p.category !== "avoid"),
      avoidPicks:  pickRanking.avoid,
      systemStatus,
      avgEdge,
      activePicks: activePicks.length,
    },
    now,
  );

  return { reports, generatedAt: now };
}
