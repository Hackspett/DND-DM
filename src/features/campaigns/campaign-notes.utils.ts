import { createEmptyResourceNotes, isResourceNotes } from "../../shared/resource-notes.utils.js";
import type { Note, ResourceNotes } from "../../workspace.types.js";

export function notesFromStoredContent(content: string): ResourceNotes {
  try {
    const parsed: unknown = JSON.parse(content);
    if (isResourceNotes(parsed)) return parsed;
  } catch {
    // Older notes stored their body as plain Markdown.
  }
  return { ...createEmptyResourceNotes(), text: content };
}

export function serializeNotes(notes: ResourceNotes): string {
  return JSON.stringify(notes);
}

export function dailyNoteTitle(date = new Date()): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function findDailyNote(notes: Note[], date = new Date()): Note | undefined {
  const title = dailyNoteTitle(date);
  return notes.find((note) => note.title === title);
}
