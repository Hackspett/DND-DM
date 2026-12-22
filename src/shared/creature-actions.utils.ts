import { formatDiceFormula } from "./dice.utils";
import type {
  CompendiumAction,
  CreatureActionEntry,
  CreatureFreeAction,
  Monster,
} from "../workspace.types";

export function getCreatureFreeActionEntries(
  legacyActions: string,
  entries?: CreatureFreeAction[],
): CreatureFreeAction[] {
  if (entries !== undefined) return entries;
  return legacyActions
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf(". ");
      return separator > 0
        ? {
            name: line.slice(0, separator).trim(),
            description: line.slice(separator + 2).trim(),
          }
        : { name: "", description: line };
    });
}

export function getCompendiumActionsForMonster(
  monster: Monster,
): CompendiumAction[] {
  const usedIds = new Set<string>();
  function ensureId(id?: string): string {
    if (id && !usedIds.has(id)) {
      usedIds.add(id);
      return id;
    }
    let generatedId = crypto.randomUUID();
    while (usedIds.has(generatedId)) generatedId = crypto.randomUUID();
    usedIds.add(generatedId);
    return generatedId;
  }

  const freeActions = getCreatureFreeActionEntries(
    monster.actions,
    monster.freeActions,
  )
    .filter((entry) => entry.name.trim() || entry.description.trim())
    .map((entry) => ({
      ...entry,
      id: ensureId(entry.id),
      kind: "free" as const,
      name: entry.name.trim() || getFreeActionLabel(entry.description),
      sourceMonsterId: monster.id,
      sourceMonsterName: monster.name,
    }));
  const attackActions = (monster.actionEntries ?? [])
    .filter((entry) => entry.name.trim())
    .map((entry) => ({
      ...entry,
      id: ensureId(entry.id),
      kind: "attack" as const,
      name: entry.name.trim(),
      sourceMonsterId: monster.id,
      sourceMonsterName: monster.name,
    }));
  return [...freeActions, ...attackActions];
}

export function formatCreatureFreeActions(entries: CreatureFreeAction[]): string {
  return entries
    .map(({ name, description }) => {
      const cleanName = name.trim();
      const cleanDescription = description.trim();
      if (!cleanName) return cleanDescription;
      return cleanDescription
        ? `${cleanName}. ${cleanDescription}`
        : `${cleanName}.`;
    })
    .filter(Boolean)
    .join("\n");
}

function getFreeActionLabel(description: string): string {
  const firstSentence = description.trim().split(/[\n.!?]/, 1)[0]?.trim();
  return firstSentence ? firstSentence.slice(0, 80) : "Unnamed action";
}

export function formatCreatureActionEntries(entries: CreatureActionEntry[]): string {
  return entries
    .filter((entry) => entry.name.trim())
    .map((entry) => {
      const attackBonus = entry.attackBonus >= 0
        ? `+${entry.attackBonus}`
        : String(entry.attackBonus);
      const range = typeof entry.range === "string"
        ? normalizeLegacyRange(entry.range)
        : entry.range;
      const reachText = `reach ${entry.reach ?? range.normal} ft`;
      const rangedText = `range ${range.normal}/${range.long} ft`;
      const rangeText = entry.attackType === "Melee"
        ? `, ${reachText}`
        : entry.attackType === "Ranged"
          ? `, ${rangedText}`
          : `, ${reachText} or ${rangedText}`;
      const damageType = entry.damageType.trim();
      return `${entry.name.trim()}. ${entry.attackType} Attack Roll: ${attackBonus}${rangeText}. Hit: ${formatDiceFormula(entry.damage)}${damageType ? ` ${damageType}` : ""} damage.`;
    })
    .join("\n");
}

function normalizeLegacyRange(range: string): { normal: number; long: number } {
  const values = range.match(/\d+/g)?.map(Number) ?? [];
  return { normal: values[0] ?? 5, long: values[1] ?? values[0] ?? 5 };
}

export function combineCreatureActions(
  freeText: string,
  entries: CreatureActionEntry[],
  freeActions: CreatureFreeAction[] = [],
): string {
  return [
    freeText.trim(),
    formatCreatureFreeActions(freeActions),
    formatCreatureActionEntries(entries),
  ]
    .filter(Boolean)
    .join("\n");
}
