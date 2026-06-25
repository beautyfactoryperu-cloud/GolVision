import type { Prediction } from "@/types";
import { predictionHistoryStore } from "./store";

export function recordPredictionSnapshot(prediction: Prediction): void {
  predictionHistoryStore.add({
    id: `hist-${prediction.id}-${Date.now()}`,
    predictionId: prediction.id,
    matchId: prediction.matchId,
    snapshot: JSON.stringify(prediction),
    recordedAt: new Date().toISOString(),
  });
}

export function getPredictionHistory(matchId?: string) {
  const all = predictionHistoryStore.getAll();
  if (!matchId) return all;
  return all.filter((entry) => entry.matchId === matchId);
}

export function getHistoryCount(): number {
  return predictionHistoryStore.count();
}
