import type { PredictionError, RegisterPredictionErrorInput } from "@/types";

export interface MemoryStore<T> {
  readonly getAll: () => readonly T[];
  readonly getById: (id: string) => T | undefined;
  readonly add: (item: T) => T;
  readonly clear: () => void;
  readonly count: () => number;
}

export function createMemoryStore<T extends { readonly id: string }>(
  initial: readonly T[] = [],
): MemoryStore<T> {
  const items: T[] = [...initial];

  return {
    getAll: () => [...items],
    getById: (id) => items.find((item) => item.id === id),
    add: (item) => {
      items.push(item);
      return item;
    },
    clear: () => {
      items.length = 0;
    },
    count: () => items.length,
  };
}

export interface PredictionHistoryEntry {
  readonly id: string;
  readonly predictionId: string;
  readonly matchId: string;
  readonly snapshot: string;
  readonly recordedAt: string;
}

export const predictionHistoryStore = createMemoryStore<PredictionHistoryEntry>();
export const predictionErrorStore = createMemoryStore<PredictionError>();
