import type { PickRankingResult } from "@/types";
import { rankAllPicks } from "@/src/engine/pickRanker";
import { getMatchAnalyses } from "./analysis";

export function getGlobalPickRanking(): PickRankingResult {
  return rankAllPicks(getMatchAnalyses());
}
