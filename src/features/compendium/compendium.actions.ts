import type {
  CompendiumAction,
  CompendiumCategory,
  CompendiumEntry,
  CompendiumRule,
  GearEntry,
  Monster,
} from "../../workspace.types";
import type { Dispatch, SetStateAction } from "react";
import {
  getCompendiumActionsForMonster,
  getCreatureFreeActionEntries,
} from "../../shared/creature-actions.utils";

export function createCompendiumActions({
  setMonsters,
  setItems,
  setGear,
  setEffects,
  setActions,
  setRules,
}: {
  setMonsters: Dispatch<SetStateAction<Monster[]>>;
  setItems: Dispatch<SetStateAction<CompendiumEntry[]>>;
  setGear: Dispatch<SetStateAction<GearEntry[]>>;
  setEffects: Dispatch<SetStateAction<CompendiumEntry[]>>;
  setActions: Dispatch<SetStateAction<CompendiumAction[]>>;
  setRules: Dispatch<SetStateAction<CompendiumRule[]>>;
}) {
  function saveMonster(monster: Monster) {
    const usedActionIds = new Set<string>();
    function ensureActionId(id?: string): string {
      if (id && !usedActionIds.has(id)) {
        usedActionIds.add(id);
        return id;
      }
      let generatedId = crypto.randomUUID();
      while (usedActionIds.has(generatedId)) generatedId = crypto.randomUUID();
      usedActionIds.add(generatedId);
      return generatedId;
    }
    const savedMonster: Monster = {
      ...monster,
      actions: "",
      bonusActions: "",
      freeActions: (monster.freeActions?.length
        ? monster.freeActions
        : getCreatureFreeActionEntries(monster.actions)).map((action) => ({
          ...action,
          id: ensureActionId(action.id),
        })),
      bonusFreeActions: (monster.bonusFreeActions?.length
        ? monster.bonusFreeActions
        : getCreatureFreeActionEntries(monster.bonusActions ?? "")).map((action) => ({
          ...action,
          id: ensureActionId(action.id),
        })),
      actionEntries: (monster.actionEntries ?? []).map((action) => ({
        ...action,
        id: ensureActionId(action.id),
      })),
      bonusActionEntries: (monster.bonusActionEntries ?? []).map((action) => ({
        ...action,
        id: ensureActionId(action.id),
      })),
    };
    setMonsters((current) =>
      [...current.filter((item) => item.id !== savedMonster.id), savedMonster].sort(
        (a, b) => a.name.localeCompare(b.name),
      ),
    );
    const sourcedActions = getCompendiumActionsForMonster(savedMonster);
    setActions((current) =>
      [...current.filter((action) => action.sourceMonsterId !== savedMonster.id), ...sourcedActions]
        .sort((a, b) => a.name.localeCompare(b.name)),
    );
  }

  function deleteMonster(monsterId: string) {
    setMonsters((current) => current.filter((monster) => monster.id !== monsterId));
    setActions((current) => current.map((action) => {
      if (action.sourceMonsterId !== monsterId) return action;
      const { sourceMonsterId: _sourceMonsterId, ...preservedAction } = action;
      return preservedAction;
    }));
  }

  function saveCompendiumEntry(
    category: CompendiumCategory,
    entry: CompendiumEntry,
  ) {
    const updateEntries = (current: CompendiumEntry[]) =>
      [...current.filter((item) => item.id !== entry.id), entry].sort(
        (a, b) => a.name.localeCompare(b.name),
      );
    if (category === "items") {
      setItems(updateEntries);
    } else {
      setEffects(updateEntries);
    }
  }

  function deleteCompendiumEntry(
    category: CompendiumCategory,
    entryId: string,
  ) {
    if (category === "items") {
      setItems((current) => current.filter((entry) => entry.id !== entryId));
    } else {
      setEffects((current) => current.filter((entry) => entry.id !== entryId));
    }
  }

  function saveGearEntry(entry: GearEntry) {
    setGear((current) =>
      [...current.filter((item) => item.id !== entry.id), entry].sort(
        (a, b) => a.name.localeCompare(b.name),
      ),
    );
  }

  function deleteGearEntry(entryId: string) {
    setGear((current) => current.filter((entry) => entry.id !== entryId));
  }

  function saveCompendiumAction(action: CompendiumAction) {
    setActions((current) =>
      [...current.filter((entry) => entry.id !== action.id), action].sort(
        (a, b) => a.name.localeCompare(b.name),
      ),
    );
  }

  function deleteCompendiumAction(actionId: string) {
    setActions((current) => current.filter((action) => action.id !== actionId));
  }

  function saveCompendiumRule(rule: CompendiumRule) {
    setRules((current) =>
      [...current.filter((entry) => entry.id !== rule.id), rule].sort(
        (a, b) => a.name.localeCompare(b.name),
      ),
    );
  }

  function deleteCompendiumRule(ruleId: string) {
    setRules((current) => current.filter((rule) => rule.id !== ruleId));
  }

  return {
    saveMonster,
    deleteMonster,
    saveCompendiumEntry,
    deleteCompendiumEntry,
    saveGearEntry,
    deleteGearEntry,
    saveCompendiumAction,
    deleteCompendiumAction,
    saveCompendiumRule,
    deleteCompendiumRule,
  };
}
