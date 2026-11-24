import assert from "node:assert/strict";
import test from "node:test";
import {
  dailyNoteTitle,
  findDailyNote,
  notesFromStoredContent,
  serializeNotes,
} from "../src/features/campaigns/campaign-notes.utils.ts";

test("campaign notes retain resource links and images in stored content", () => {
  const value = {
    text: "Meet [[Mira]]",
    links: [{ type: "npc", id: "mira", campaignId: "campaign-1", label: "Mira" }],
    images: [{ id: "map", altText: "A map" }],
  };
  assert.deepEqual(notesFromStoredContent(serializeNotes(value)), value);
});

test("campaign notes can still read older plain Markdown content", () => {
  assert.deepEqual(notesFromStoredContent("## Arrival"), {
    text: "## Arrival",
    links: [],
    images: [],
  });
});

test("daily note titles use the local calendar date and reuse today's note", () => {
  const date = new Date(2025, 0, 9, 23, 30);
  const note = {
    id: "daily",
    campaignId: "campaign-1",
    title: "2025-01-09",
    content: "",
    createdAt: "",
    updatedAt: "",
  };
  assert.equal(dailyNoteTitle(date), "2025-01-09");
  assert.equal(findDailyNote([note], date), note);
  assert.equal(findDailyNote([], date), undefined);
});
