import type { TacticalNote } from "@/types";
import { isoDateTime, type MatchId } from "@/types";
import { logActivity } from "./activityLogStore";

let counter = 0;
const notes: TacticalNote[] = [];

function nextId(): string {
  counter += 1;
  return `tact-${Date.now()}-${counter}`;
}

export function addTacticalNote(
  input: Omit<TacticalNote, "id" | "createdAt">,
): TacticalNote {
  const note: TacticalNote = {
    ...input,
    id: nextId(),
    createdAt: isoDateTime(new Date().toISOString()),
  };
  notes.unshift(note);
  logActivity("tactical_note", `Nota táctica: ${input.title} (${input.matchLabel})`);
  return note;
}

export function listTacticalNotes(limit?: number): readonly TacticalNote[] {
  const list = [...notes];
  return limit ? list.slice(0, limit) : list;
}

export function getTacticalNotesByMatch(
  matchIdValue: MatchId,
): readonly TacticalNote[] {
  return notes.filter((n) => n.matchId === matchIdValue);
}

export function getTacticalNotesCount(): number {
  return notes.length;
}
