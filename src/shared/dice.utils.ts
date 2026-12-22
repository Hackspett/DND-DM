import type { DiceExpression, DiceFormula, DiceTerm, DndDie } from "../workspace.types.js";

export const DND_DICE: readonly DndDie[] = [
  "d4",
  "d6",
  "d8",
  "d10",
  "d12",
  "d20",
  "d100",
];

export function isDiceExpression(value: unknown): value is DiceExpression {
  return (
    typeof value === "object" &&
    value !== null &&
    "count" in value &&
    typeof value.count === "number" &&
    Number.isSafeInteger(value.count) &&
    value.count > 0 &&
    "die" in value &&
    typeof value.die === "string" &&
    DND_DICE.some((die) => die === value.die) &&
    "modifier" in value &&
    typeof value.modifier === "number" &&
    Number.isSafeInteger(value.modifier)
  );
}

export function formatDiceExpression(value: DiceExpression): string {
  if (value.modifier === 0) return `${value.count}${value.die}`;
  const sign = value.modifier > 0 ? "+" : "-";
  return `${value.count}${value.die} ${sign} ${Math.abs(value.modifier)}`;
}

export function formatDiceFormula(value: DiceFormula): string {
  const dice = value.dice.map((term) => `${term.count}${term.die}`).join(" + ");
  if (value.modifier === 0) return dice;
  const sign = value.modifier > 0 ? "+" : "-";
  return `${dice} ${sign} ${Math.abs(value.modifier)}`;
}

export function parseDiceFormula(value: string): DiceFormula | null {
  const expression = value.replace(/\s+/g, "");
  const match = /^(\d+)d(4|6|8|10|12|20|100)((?:\+\d+d(?:4|6|8|10|12|20|100))*)(?:([+-])(\d+))?$/i.exec(expression);
  if (!match) return null;

  const firstCount = Number(match[1]);
  const firstDie = toDndDie(match[2]);
  if (!Number.isSafeInteger(firstCount) || firstCount <= 0 || !firstDie) return null;
  const dice: DiceTerm[] = [{ count: firstCount, die: firstDie }];
  const additionalTerms = /\+(\d+)d(4|6|8|10|12|20|100)/gi;
  for (const term of match[3].matchAll(additionalTerms)) {
    const count = Number(term[1]);
    const die = toDndDie(term[2]);
    if (!Number.isSafeInteger(count) || count <= 0 || !die) return null;
    dice.push({ count, die });
  }
  const modifierMagnitude = Number(match[5] ?? 0);
  if (!Number.isSafeInteger(modifierMagnitude)) return null;

  return {
    dice,
    modifier: match[4] === "-" ? -modifierMagnitude : modifierMagnitude,
  };
}

function toDndDie(value: string): DndDie | null {
  return DND_DICE.find((die) => die.toLowerCase() === `d${value}`.toLowerCase()) ?? null;
}
