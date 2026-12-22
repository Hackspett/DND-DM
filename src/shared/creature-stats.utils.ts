import type { CreatureStats } from "../workspace.types.js";

export const CREATURE_SKILLS = [
  "Acrobatics",
  "Animal Handling",
  "Arcana",
  "Athletics",
  "Deception",
  "History",
  "Insight",
  "Intimidation",
  "Investigation",
  "Medicine",
  "Nature",
  "Perception",
  "Performance",
  "Persuasion",
  "Religion",
  "Sleight of Hand",
  "Stealth",
  "Survival",
] as const;

export const CREATURE_SENSES = [
  "Blindsight",
  "Darkvision",
  "Tremorsense",
  "Truesight",
] as const;

export const CREATURE_PASSIVE_SCORES = [
  "Passive Perception",
  "Passive Investigation",
  "Passive Insight",
] as const;

export type CreatureSenseEntry =
  | {
      kind: "sense";
      name: (typeof CREATURE_SENSES)[number];
      value: number;
    }
  | {
      kind: "passive";
      name: (typeof CREATURE_PASSIVE_SCORES)[number];
      value: number;
    };

function parseCreatureSenseEntry(entry: string): CreatureSenseEntry | null {
  const rangeMatch =
    /^\s*(.+?)\s+(\d+(?:\.\d+)?)\s*(?:ft\.?|feet)\s*$/i.exec(entry);
  if (rangeMatch) {
    const sense = CREATURE_SENSES.find(
      (candidate) => candidate.toLowerCase() === rangeMatch[1].trim().toLowerCase(),
    );
    if (sense) return { kind: "sense", name: sense, value: Number(rangeMatch[2]) };
  }

  const scoreMatch = /^\s*(.+?)\s+(\d+(?:\.\d+)?)\s*$/.exec(entry);
  if (!scoreMatch) return null;
  const score = CREATURE_PASSIVE_SCORES.find(
    (candidate) => candidate.toLowerCase() === scoreMatch[1].trim().toLowerCase(),
  );
  return score ? { kind: "passive", name: score, value: Number(scoreMatch[2]) } : null;
}

export function createEmptyCreatureStats(): CreatureStats {
  return {
    size: "Medium",
    creatureType: "Humanoid",
    alignment: "True Neutral",
    armorClass: 10,
    hitPoints: 1,
    hitDice: "",
    speed: 30,
    abilityScores: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
    savingThrows: "",
    skills: "",
    damageVulnerabilities: "",
    damageResistances: "",
    damageImmunities: "",
    conditionImmunities: "",
    senses: "",
    languages: "",
    challengeRating: "",
    proficiencyBonus: 2,
    traits: "",
    actions: "",
    freeActions: [],
    bonusActions: "",
    bonusFreeActions: [],
    bonusActionEntries: [],
    reactions: "",
    legendaryActions: "",
    actionEntries: [],
    equipment: [],
  };
}

export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export interface CreatureSkillModifier {
  name: string;
  modifier: number;
}

export function getCreatureSkillModifiers(value: string): CreatureSkillModifier[] {
  const entries = value
    .split(/[,;]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
  const modifiers = new Map<string, number>();
  for (const entry of entries) {
    const lowerEntry = entry.toLowerCase();
    const skill = CREATURE_SKILLS.find((name) =>
      lowerEntry === name.toLowerCase() ||
      lowerEntry.startsWith(`${name.toLowerCase()} `),
    );
    if (!skill) continue;

    const modifierText = entry.slice(skill.length).trim();
    const modifierMatch = /^([+-])\s*(\d+)$/.exec(modifierText);
    const modifier = modifierMatch
      ? Number(`${modifierMatch[1]}${modifierMatch[2]}`)
      : 0;
    modifiers.set(skill, Number.isSafeInteger(modifier) ? modifier : 0);
  }

  return CREATURE_SKILLS
    .filter((name) => modifiers.has(name))
    .map((name) => ({ name, modifier: modifiers.get(name) ?? 0 }));
}

export function getSelectedCreatureSkills(value: string): string[] {
  return getCreatureSkillModifiers(value).map(({ name }) => name);
}

export function formatCreatureSkillModifiers(
  skills: CreatureSkillModifier[],
): string {
  const modifiers = new Map(skills.map(({ name, modifier }) => [name, modifier]));
  return CREATURE_SKILLS
    .filter((name) => modifiers.has(name))
    .map((name) => {
      const modifier = modifiers.get(name) ?? 0;
      return `${name} ${modifier >= 0 ? `+${modifier}` : modifier}`;
    })
    .join(", ");
}

export function formatCreatureSkillBonuses(skills: string): string {
  return formatCreatureSkillModifiers(getCreatureSkillModifiers(skills));
}

export function getCreatureSenseEntries(value: string): CreatureSenseEntry[] {
  return value
    .split(/[,;]/)
    .map(parseCreatureSenseEntry)
    .filter((entry): entry is CreatureSenseEntry => entry !== null);
}

export function getLegacyCreatureSenseEntries(value: string): string[] {
  return value
    .split(/[,;]/)
    .map((entry) => entry.trim())
    .filter((entry) => entry && parseCreatureSenseEntry(entry) === null);
}

export function formatCreatureSenseEntries(entries: CreatureSenseEntry[]): string {
  return entries
    .map(({ kind, name, value }) =>
      kind === "sense" ? `${name} ${value} ft.` : `${name} ${value}`,
    )
    .join(", ");
}

export function getProficiencyBonusForChallengeRating(
  challengeRating: string,
): number | null {
  const rating = challengeRating.trim();
  if (["0", "1/8", "1/4", "1/2"].includes(rating)) return 2;

  const cr = Number(rating);
  if (!Number.isInteger(cr) || cr < 0 || cr > 30) return null;
  if (cr <= 4) return 2;
  if (cr <= 8) return 3;
  if (cr <= 12) return 4;
  if (cr <= 16) return 5;
  if (cr <= 20) return 6;
  if (cr <= 24) return 7;
  if (cr <= 28) return 8;
  return 9;
}
