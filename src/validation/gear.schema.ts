import type { GearEntry } from "../workspace.types.js";
import { isDiceExpression } from "../shared/dice.utils.js";
import { isResourceNotes } from "../shared/resource-notes.utils.js";
import { isOptionalImageId, isRecord } from "./primitives.utils.js";

export function isGearEntry(value: unknown): value is GearEntry {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    (value.profileImageId !== undefined && !isOptionalImageId(value.profileImageId)) ||
    !isResourceNotes(value.notes)
  ) {
    return false;
  }
  if (value.kind === "weapon") {
    const range = value.range;
    return (
      (value.cost === undefined || typeof value.cost === "string") &&
      (value.damage === undefined || isDiceExpression(value.damage)) &&
      (value.damageType === undefined || typeof value.damageType === "string") &&
      (range === undefined ||
        (isRecord(range) &&
          typeof range.normal === "number" &&
          Number.isSafeInteger(range.normal) &&
          range.normal >= 0 &&
          typeof range.long === "number" &&
          Number.isSafeInteger(range.long) &&
          range.long >= 0))
    );
  }
  return (
    value.kind === "armor" &&
    typeof value.cost === "string" &&
    typeof value.armorClass === "string"
  );
}

