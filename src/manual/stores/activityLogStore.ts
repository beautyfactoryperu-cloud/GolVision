import type { ISODateTime } from "@/types";
import { isoDateTime } from "@/types";

export interface ActivityLogEntry {
  readonly id: string;
  readonly type: import("@/types").ManualActivityType;
  readonly summary: string;
  readonly recordedAt: ISODateTime;
}

let counter = 0;
const entries: ActivityLogEntry[] = [];

function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

export function logActivity(
  type: ActivityLogEntry["type"],
  summary: string,
): ActivityLogEntry {
  const entry: ActivityLogEntry = {
    id: nextId("act"),
    type,
    summary,
    recordedAt: isoDateTime(new Date().toISOString()),
  };
  entries.unshift(entry);
  if (entries.length > 100) entries.pop();
  return entry;
}

export function getRecentActivity(limit = 15): readonly ActivityLogEntry[] {
  return entries.slice(0, limit);
}

export function getActivityCount(): number {
  return entries.length;
}
