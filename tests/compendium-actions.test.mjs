import assert from "node:assert/strict";
import test from "node:test";
import { createCompendiumActions } from "../src/features/compendium/compendium.actions.ts";

function createStateSetter(state, key) {
  return (update) => {
    state[key] = typeof update === "function" ? update(state[key]) : update;
  };
}

test("saves monster free and attack actions into the compendium", () => {
  const state = { monsters: [], items: [], gear: [], effects: [], actions: [] };
  const compendium = createCompendiumActions({
    setMonsters: createStateSetter(state, "monsters"),
    setItems: createStateSetter(state, "items"),
    setGear: createStateSetter(state, "gear"),
    setEffects: createStateSetter(state, "effects"),
    setActions: createStateSetter(state, "actions"),
  });
  const monster = {
    id: "monster-1",
    name: "Goblin",
    actions: "",
    bonusActions: "Quick Step. Move 10 feet.",
    freeActions: [{
      id: "free-action-1",
      name: "Nimble Escape",
      description: "The goblin takes the Disengage action.",
      links: [],
    }],
    actionEntries: [{
      id: "attack-action-1",
      name: "Scimitar",
      attackBonus: 4,
      damage: { dice: [{ count: 1, die: "d6" }], modifier: 2 },
      damageType: "slashing",
      attackType: "Melee",
      range: { normal: 5, long: 5 },
      reach: 5,
    }],
  };

  compendium.saveMonster(monster);
  assert.equal(state.monsters[0].bonusActions, "");
  assert.equal(state.monsters[0].bonusFreeActions[0].name, "Quick Step");
  assert.equal(state.monsters[0].bonusFreeActions[0].description, "Move 10 feet.");
  assert.deepEqual(
    state.actions.map(({ id, kind, name }) => ({ id, kind, name })),
    [
      { id: "free-action-1", kind: "free", name: "Nimble Escape" },
      { id: "attack-action-1", kind: "attack", name: "Scimitar" },
    ],
  );
  assert.equal(state.actions[0].sourceMonsterId, monster.id);
  assert.equal(state.actions[0].sourceMonsterName, monster.name);

  compendium.saveMonster({
    ...state.monsters[0],
    actionEntries: [{
      ...state.monsters[0].actionEntries[0],
      attackBonus: 5,
    }],
  });
  assert.equal(state.actions.length, 2);
  assert.equal(state.actions.find(({ kind }) => kind === "attack").attackBonus, 5);

  compendium.deleteMonster(monster.id);
  assert.equal(state.actions.length, 2);
  assert.equal(state.actions[0].sourceMonsterId, undefined);
});
