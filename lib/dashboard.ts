import type { MatchAnalysisWithMatch, MatchWithTeams, PickRankingResult, PredictionError } from "@/types";
import { getFeaturedAnalysis, getMatchAnalyses } from "./analysis";
import { getAllMatchesWithTeams } from "./matches";
import { getGlobalPickRanking } from "./pick-ranking";
import { getPredictionErrorsData, type PredictionErrorsData } from "./prediction-errors-data";

export interface DashboardData {
  readonly matches: MatchWithTeams[];
  readonly analyses: MatchAnalysisWithMatch[];
  readonly featuredAnalysis: MatchAnalysisWithMatch | null;
  readonly pickRanking: PickRankingResult;
  readonly predictionErrors: PredictionErrorsData;
  readonly systemStatus: SystemStatus;
}

export interface SystemStatus {
  readonly phase: "pre_tournament" | "group_stage" | "knockout";
  readonly teamsLoaded: number;
  readonly matchesLoaded: number;
  readonly activeAnalyses: number;
  readonly recordedErrors: number;
  readonly modelVersion: string;
  readonly lastUpdated: string;
}

export function getDashboardData(): DashboardData {
  const matches = getAllMatchesWithTeams();
  const analyses = getMatchAnalyses();
  const featuredAnalysis = getFeaturedAnalysis();
  const pickRanking = getGlobalPickRanking();
  const predictionErrors = getPredictionErrorsData();

  return {
    matches,
    analyses,
    featuredAnalysis,
    pickRanking,
    predictionErrors,
    systemStatus: {
      phase: "group_stage",
      teamsLoaded: new Set(
        matches.flatMap((m) => [m.homeTeam.id, m.awayTeam.id]),
      ).size,
      matchesLoaded: matches.length,
      activeAnalyses: analyses.length,
      recordedErrors: predictionErrors.totalErrors,
      modelVersion: featuredAnalysis?.modelVersion ?? "v0.4.0-rules+memory+value",
      lastUpdated: new Date().toISOString(),
    },
  };
}

export type { PredictionError };
