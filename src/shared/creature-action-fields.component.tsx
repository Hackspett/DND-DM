import AppButton from "./app-button.component";
import ActionEditorFields, {
  createActionDraft,
} from "./action-editor-fields.component";
import type {
  ActionEditorDraft,
  SavedActionOption,
} from "./action-editor-fields.component";
import {
  getCreatureFreeActionEntries,
} from "./creature-actions.utils";
import type {
  CompendiumAction,
  CreatureActionEntry,
  CreatureFreeAction,
  CreatureStats,
  Monster,
  ResourceLink,
  ResourceOption,
} from "../workspace.types";

const damageTypes = [
  "Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning",
  "Necrotic", "Piercing", "Poison", "Psychic", "Radiant",
  "Slashing", "Thunder",
];

function normalizeActionRange(
  range: CreatureActionEntry["range"] | string,
): CreatureActionEntry["range"] {
  if (typeof range !== "string") return range;
  const values = range.match(/\d+/g)?.map(Number) ?? [];
  return { normal: values[0] ?? 5, long: values[1] ?? values[0] ?? 5 };
}

function normalizeActionEntry(entry: CreatureActionEntry): CreatureActionEntry {
  return {
    ...(entry.id ? { id: entry.id } : {}),
    name: entry.name,
    attackBonus: entry.attackBonus,
    damage: entry.damage,
    damageType: entry.damageType,
    attackType: entry.attackType,
    range: normalizeActionRange(entry.range),
    reach: entry.reach ?? normalizeActionRange(entry.range).normal,
  };
}

interface CreatureActionFieldsProps {
  actionGroup?: "actions" | "bonusActions";
  stats: CreatureStats;
  monsters: Monster[];
  savedActions: CompendiumAction[];
  resources: ResourceOption[];
  onOpenResource: (resource: ResourceLink) => void;
  onChange: <K extends keyof CreatureStats>(
    key: K,
    value: CreatureStats[K],
  ) => void;
}

export default function CreatureActionFields({
  actionGroup = "actions",
  stats,
  monsters,
  savedActions: compendiumActions,
  resources,
  onOpenResource,
  onChange,
}: CreatureActionFieldsProps) {
  const isBonusActionGroup = actionGroup === "bonusActions";
  const legacyActions = isBonusActionGroup ? stats.bonusActions : stats.actions;
  const actionEntries = isBonusActionGroup
    ? stats.bonusActionEntries
    : stats.actionEntries;
  const entries = (actionEntries ?? []).map(normalizeActionEntry);
  const freeActions = getCreatureFreeActionEntries(
    legacyActions,
    isBonusActionGroup ? stats.bonusFreeActions : stats.freeActions,
  );
  const syncedActionIds = new Set(
    compendiumActions
      .filter((action) => action.sourceMonsterId)
      .map((action) => action.id),
  );
  const savedAttacks = [
    ...compendiumActions
      .filter((action) => action.kind === "attack")
      .map((action) => ({
        id: `action:${action.id}`,
        label: `${action.name} (${action.sourceMonsterName ?? "Compendium"})`,
        action: { ...normalizeActionEntry(action), kind: "attack" as const },
      })),
    ...monsters.flatMap((monster) =>
      [
        { group: "actions", entries: monster.actionEntries ?? [] },
        { group: "bonusActions", entries: monster.bonusActionEntries ?? [] },
      ].flatMap(({ group, entries: monsterEntries }) =>
        monsterEntries
          .filter((entry) => entry.name.trim() && !syncedActionIds.has(entry.id ?? ""))
          .map((entry, index) => ({
            id: `monster:${monster.id}:${group}:${index}`,
            label: `${entry.name.trim()} (${monster.name})`,
            action: { ...normalizeActionEntry(entry), kind: "attack" as const },
          })),
      ),
    ),
  ];
  const savedFreeActions = [
    ...compendiumActions
      .filter((action) => action.kind === "free")
      .map((entry) => ({
        id: `action:${entry.id}`,
        label: `${entry.name} (${entry.sourceMonsterName ?? "Compendium"})`,
        action: {
          kind: "free" as const,
          name: entry.name,
          description: entry.description,
          links: entry.links,
        },
      })),
    ...monsters.flatMap((monster) => [
      {
        group: "actions",
        entries: getCreatureFreeActionEntries(monster.actions, monster.freeActions),
      },
      {
        group: "bonusActions",
        entries: getCreatureFreeActionEntries(
          monster.bonusActions,
          monster.bonusFreeActions,
        ),
      },
    ].flatMap(({ group, entries: monsterEntries }) =>
      monsterEntries
        .filter((entry) => !syncedActionIds.has(entry.id ?? ""))
        .map((entry, index) => ({
          id: `monster:${monster.id}:${group}:${index}`,
          label: `${entry.name.trim() || "Unnamed action"} (${monster.name})`,
          action: { ...entry, kind: "free" as const },
        })),
    )),
  ];

  const actions: ActionEditorDraft[] = [
    ...freeActions.map((entry) => ({ ...entry, kind: "free" as const })),
    ...entries.map((entry) => ({ ...entry, kind: "attack" as const })),
  ];
  const savedActions: SavedActionOption[] = [...savedFreeActions, ...savedAttacks];

  function updateActions(updated: ActionEditorDraft[]) {
    const updatedFreeActions = updated.filter(
      (action): action is Extract<ActionEditorDraft, { kind: "free" }> =>
        action.kind === "free",
    );
    const updatedAttackEntries = updated.filter(
      (action): action is Extract<ActionEditorDraft, { kind: "attack" }> =>
        action.kind === "attack",
    );
    if (isBonusActionGroup) {
      onChange("bonusFreeActions", updatedFreeActions);
      onChange("bonusActionEntries", updatedAttackEntries);
      if (stats.bonusActions) onChange("bonusActions", "");
    } else {
      onChange("freeActions", updatedFreeActions);
      onChange("actionEntries", updatedAttackEntries);
      if (stats.actions) onChange("actions", "");
    }
  }

  function updateAction(index: number, updated: ActionEditorDraft) {
    updateActions(actions.map((action, currentIndex) =>
      currentIndex === index ? updated : action,
    ));
  }

  return (
    <div className="creature-actions-editor">
      {actions.map((action, index) => (
        <div
          className={action.kind === "free" ? "creature-free-action-row" : "creature-attack-row"}
          key={action.id ?? `${action.kind}-${index}`}
        >
          <ActionEditorFields
            value={action}
            resources={resources}
            onOpenResource={onOpenResource}
            savedActions={savedActions}
            onChange={(updated) => updateAction(index, updated)}
          />
          <div className="creature-action-remove-row">
            <AppButton
              className="danger-text-button"
              type="button"
              aria-label={`Remove ${action.name || "action"}`}
              onClick={() => updateActions(actions.filter((_, currentIndex) => currentIndex !== index))}
            >
              Remove
            </AppButton>
          </div>
        </div>
      ))}
      <AppButton
        className="secondary-button"
        type="button"
        onClick={() => updateActions([
          ...actions,
          { ...createActionDraft("free"), id: crypto.randomUUID() },
        ])}
      >
        + Add action
      </AppButton>
    </div>
  );
}
