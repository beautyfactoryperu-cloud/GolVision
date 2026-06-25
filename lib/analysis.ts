import type { MatchAnalysisWithMatch, MatchWithTeams } from "@/types";
import { analyzeMatch } from "@/src/engine/analyzeMatch";
import { getAllMatchesWithTeams } from "./matches";

export function getMatchAnalyses(): MatchAnalysisWithMatch[] {
  return getAllMatchesWithTeams().map((match) => ({
    ...analyzeMatch(match),
    match,
  }));
}

export function getAnalysisForMatch(
  matchWithTeams: MatchWithTeams,
): MatchAnalysisWithMatch {
  return {
    ...analyzeMatch(matchWithTeams),
    match: matchWithTeams,
  };
}

export function getFeaturedAnalysis(): MatchAnalysisWithMatch | null {
  const analyses = getMatchAnalyses();

  const live = analyses.find((a) => a.match.match.status === "live");
  if (live) return live;

  const upcoming = analyses
    .filter((a) => a.match.match.status === "scheduled")
    .sort(
      (a, b) =>
        new Date(a.match.match.scheduledAt).getTime() -
        new Date(b.match.match.scheduledAt).getTime(),
    );

  return upcoming[0] ?? null;
}
