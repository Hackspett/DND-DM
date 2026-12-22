import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCreatureSkillBonuses,
  formatCreatureSkillModifiers,
  formatCreatureSenseEntries,
  getCreatureSenseEntries,
  getLegacyCreatureSenseEntries,
  getCreatureSkillModifiers,
  getProficiencyBonusForChallengeRating,
  getSelectedCreatureSkills,
} from "../src/shared/creature-stats.utils.ts";

test("derives proficiency bonus from challenge rating", () => {
  for (const [challengeRating, expectedBonus] of [
    ["0", 2],
    ["1/8", 2],
    ["1/4", 2],
    ["1/2", 2],
    ["4", 2],
    ["5", 3],
    ["8", 3],
    ["9", 4],
    ["12", 4],
    ["13", 5],
    ["16", 5],
    ["17", 6],
    ["20", 6],
    ["21", 7],
    ["24", 7],
    ["25", 8],
    ["28", 8],
    ["29", 9],
    ["30", 9],
  ]) {
    assert.equal(getProficiencyBonusForChallengeRating(challengeRating), expectedBonus);
  }
  assert.equal(getProficiencyBonusForChallengeRating("special"), null);
});

test("selects skills and preserves manually entered modifiers", () => {
  assert.deepEqual(
    getSelectedCreatureSkills("Perception +4, Stealth +6, Acrobatics +3"),
    ["Acrobatics", "Perception", "Stealth"],
  );
  assert.deepEqual(
    getCreatureSkillModifiers("Perception +4, Stealth -2, Acrobatics"),
    [
      { name: "Acrobatics", modifier: 0 },
      { name: "Perception", modifier: 4 },
      { name: "Stealth", modifier: -2 },
    ],
  );
  assert.equal(
    formatCreatureSkillBonuses("Perception +4, Stealth -2"),
    "Perception +4, Stealth -2",
  );
  assert.equal(
    formatCreatureSkillModifiers([
      { name: "Perception", modifier: 5 },
      { name: "Stealth", modifier: -1 },
    ]),
    "Perception +5, Stealth -1",
  );
});

test("parses and formats sense ranges and passive scores while retaining legacy text", () => {
  const stored =
    "darkvision 60 ft., blindsight 10 ft., passive Perception 12, passive Insight 14, old note";
  assert.deepEqual(getCreatureSenseEntries(stored), [
    { kind: "sense", name: "Darkvision", value: 60 },
    { kind: "sense", name: "Blindsight", value: 10 },
    { kind: "passive", name: "Passive Perception", value: 12 },
    { kind: "passive", name: "Passive Insight", value: 14 },
  ]);
  assert.deepEqual(getLegacyCreatureSenseEntries(stored), ["old note"]);
  assert.equal(
    formatCreatureSenseEntries([
      { kind: "sense", name: "Darkvision", value: 60 },
      { kind: "sense", name: "Blindsight", value: 10 },
      { kind: "passive", name: "Passive Perception", value: 12 },
      { kind: "passive", name: "Passive Investigation", value: 13 },
      { kind: "passive", name: "Passive Insight", value: 14 },
    ]),
    "Darkvision 60 ft., Blindsight 10 ft., Passive Perception 12, Passive Investigation 13, Passive Insight 14",
  );
});
