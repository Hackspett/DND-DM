import assert from "node:assert/strict";
import test from "node:test";
import {
  isAllowedMarkdownUri,
  markdownToPlainText,
  resolveWikiLink,
} from "../src/shared/markdown.utils.ts";

const resourceOptions = [
  {
    type: "gear",
    id: "sword",
    campaignId: null,
    label: "Moon Sword",
    context: "Moon Sword",
  },
  {
    type: "item",
    id: "potion",
    campaignId: null,
    label: "Healing Potion",
    context: "Healing Potion",
  },
  {
    type: "monster",
    id: "wolf",
    campaignId: "campaign-1",
    label: "Wolf",
    context: "The Wilds / Wolf",
  },
];

test("converts formatted Markdown to readable resource-link preview text", () => {
  assert.equal(
    markdownToPlainText("## Arrival\n**The party** meets *Mira*.\n- At the inn"),
    "Arrival\nThe party meets Mira.\nAt the inn",
  );
});

test("keeps link labels and removes formatting syntax from preview text", () => {
  assert.equal(
    markdownToPlainText("Read [the letter](https://example.com) and `keep watch`."),
    "Read the letter and keep watch.",
  );
});

test("resolves wiki links across resource types without category filtering", () => {
  assert.equal(resolveWikiLink("Healing Potion", resourceOptions, [])?.id, "potion");
  assert.equal(resolveWikiLink("The Wilds / Wolf", resourceOptions, [])?.id, "wolf");
});

test("uses existing linked resource ids to resolve duplicate names", () => {
  const resources = [
    { ...resourceOptions[2], campaignId: "campaign-1" },
    { ...resourceOptions[2], id: "wolf-2", campaignId: "campaign-2", context: "Other / Wolf" },
  ];
  const links = [{
    type: "monster",
    id: "wolf-2",
    campaignId: "campaign-2",
    label: "Wolf",
  }];
  assert.equal(resolveWikiLink("Wolf", resources, links)?.id, "wolf-2");
});

test("allows web and relative Markdown links but blocks local-file links", () => {
  assert.equal(isAllowedMarkdownUri("https://example.com"), true);
  assert.equal(isAllowedMarkdownUri("/api/images/example"), true);
  assert.equal(isAllowedMarkdownUri("file:///etc/passwd"), false);
});
