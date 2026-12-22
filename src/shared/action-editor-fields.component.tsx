import { NativeSelect, NumberInput, TextInput } from "@mantine/core";
import DiceInput from "./dice-input.component";
import MarkdownEditor from "./markdown-editor.component";
import type {
  CompendiumAction,
  CreatureActionEntry,
  ResourceLink,
  ResourceOption,
} from "../workspace.types";

export type ActionEditorDraft =
  | (Omit<Extract<CompendiumAction, { kind: "free" }>, "id" | "sourceMonsterId" | "sourceMonsterName"> & { id?: string })
  | (Omit<Extract<CompendiumAction, { kind: "attack" }>, "id" | "sourceMonsterId" | "sourceMonsterName"> & { id?: string });

export interface SavedActionOption {
  id: string;
  label: string;
  action: ActionEditorDraft;
}

interface ActionEditorFieldsProps {
  value: ActionEditorDraft;
  onChange: (value: ActionEditorDraft) => void;
  resources: ResourceOption[];
  onOpenResource: (resource: ResourceLink) => void;
  savedActions?: SavedActionOption[];
}

const damageTypes = [
  "Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning",
  "Necrotic", "Piercing", "Poison", "Psychic", "Radiant",
  "Slashing", "Thunder",
];

export function createActionDraft(
  kind: "free" | "attack",
  name = "",
): ActionEditorDraft {
  if (kind === "free") {
    return { kind, name, description: "", links: [] };
  }
  return {
    kind,
    name,
    attackBonus: 0,
    damage: { dice: [{ count: 1, die: "d6" }], modifier: 0 },
    damageType: "",
    attackType: "Melee",
    range: { normal: 5, long: 5 },
    reach: 5,
  };
}

export default function ActionEditorFields({
  value,
  onChange,
  resources,
  onOpenResource,
  savedActions,
}: ActionEditorFieldsProps) {
  const availableSavedActions = savedActions?.filter(
    (savedAction) => savedAction.action.kind === value.kind,
  );

  function changeKind(kind: "free" | "attack") {
    const nextDraft = createActionDraft(kind, value.name);
    onChange(value.id ? { ...nextDraft, id: value.id } : nextDraft);
  }

  function updateAttack<K extends keyof CreatureActionEntry>(
    key: K,
    nextValue: CreatureActionEntry[K],
  ) {
    if (value.kind === "attack") {
      onChange({ ...value, [key]: nextValue });
    }
  }

  function selectSavedAction(id: string) {
    const savedAction = availableSavedActions?.find((candidate) => candidate.id === id);
    if (!savedAction) return;
    onChange({
      ...savedAction.action,
      id: value.id ?? crypto.randomUUID(),
    });
  }

  function updateFreeAction<K extends keyof Extract<ActionEditorDraft, { kind: "free" }>>(
    key: K,
    nextValue: Extract<ActionEditorDraft, { kind: "free" }>[K],
  ) {
    if (value.kind === "free") onChange({ ...value, [key]: nextValue });
  }

  function linkResource(resource: ResourceOption, description: string) {
    if (value.kind !== "free") return;
    const link: ResourceLink = {
      type: resource.type,
      id: resource.id,
      campaignId: resource.campaignId,
      label: resource.label,
    };
    const alreadyLinked = (value.links ?? []).some(
      (existing) =>
        existing.type === link.type &&
        existing.id === link.id &&
        existing.campaignId === link.campaignId,
    );
    onChange({
      ...value,
      description,
      links: alreadyLinked ? value.links : [...(value.links ?? []), link],
    });
  }

  return (
    <>
      {savedActions && (
        <div className="creature-saved-action-row">
          <NativeSelect
            className="form-field"
            label={value.kind === "free" ? "Use saved action" : "Use saved attack"}
            value=""
            onChange={(event) => selectSavedAction(event.currentTarget.value)}
          >
            <option value="">
              {value.kind === "free" ? "Choose a saved action" : "Choose a saved attack"}
            </option>
            {availableSavedActions?.map((savedAction) => (
              <option key={savedAction.id} value={savedAction.id}>
                {savedAction.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      <div className={`action-editor-group${savedActions ? " creature-action-identity-row" : ""}`}>
        <NativeSelect
          className="form-field"
          label="Action type"
          value={value.kind}
          onChange={(event) =>
            changeKind(event.currentTarget.value === "attack" ? "attack" : "free")
          }
        >
          <option value="free">Free-text action</option>
          <option value="attack">Attack</option>
        </NativeSelect>
        <TextInput
          className="form-field"
          label="Action name"
          value={value.name}
          onChange={(event) => updateFreeOrAttackName(event.currentTarget.value)}
          required
        />
      </div>
      {value.kind === "free" ? (
        <div className={savedActions ? "creature-free-action-description" : undefined}>
          <MarkdownEditor
            value={value.description}
            label="Description"
            resources={resources}
            links={value.links ?? []}
            onChange={(description) => updateFreeAction("description", description)}
            onLinkResource={linkResource}
            onOpenResource={onOpenResource}
          />
        </div>
      ) : (
        <>
          <div className={`action-editor-group${savedActions ? " creature-action-profile-row" : ""}`}>
            <NativeSelect
              className="form-field"
              label="Attack type"
              value={value.attackType}
              onChange={(event) => {
                const attackType = event.currentTarget.value;
                if (
                  attackType === "Melee" ||
                  attackType === "Ranged" ||
                  attackType === "Melee or Ranged"
                ) {
                  updateAttack("attackType", attackType);
                }
              }}
            >
              <option>Melee</option>
              <option>Ranged</option>
              <option>Melee or Ranged</option>
            </NativeSelect>
            {value.attackType !== "Ranged" && (
              <NumberInput
                className="form-field"
                label="Reach (ft.)"
                min={0}
                step={1}
                value={value.reach ?? value.range.normal}
                onChange={(nextValue) => updateAttack("reach", Number(nextValue) || 0)}
              />
            )}
            {value.attackType !== "Melee" && (
              <>
                <NumberInput
                  className="form-field"
                  label="Normal (ft.)"
                  min={0}
                  step={1}
                  value={value.range.normal}
                  onChange={(nextValue) =>
                    updateAttack("range", {
                      ...value.range,
                      normal: Number(nextValue) || 0,
                    })
                  }
                />
                <NumberInput
                  className="form-field"
                  label="Long (ft.)"
                  min={0}
                  step={1}
                  value={value.range.long}
                  onChange={(nextValue) =>
                    updateAttack("range", {
                      ...value.range,
                      long: Number(nextValue) || 0,
                    })
                  }
                />
              </>
            )}
          </div>
          <div className={`action-editor-group${savedActions ? " creature-action-results-row" : ""}`}>
            <NumberInput
              className="form-field"
              label="Attack bonus"
              step={1}
              value={value.attackBonus}
              onChange={(nextValue) => updateAttack("attackBonus", Number(nextValue) || 0)}
            />
            <NativeSelect
              className="form-field"
              label="Damage type"
              value={value.damageType}
              onChange={(event) => updateAttack("damageType", event.currentTarget.value)}
            >
              <option value="">None selected</option>
              {damageTypes.map((type) => <option key={type}>{type}</option>)}
            </NativeSelect>
          </div>
          <div className={`action-editor-group${savedActions ? " creature-action-damage-row" : ""}`}>
            <DiceInput
              title="Damage dice"
              value={value.damage}
              allowMultiple={false}
              onChange={(damage) => updateAttack("damage", damage)}
            />
          </div>
        </>
      )}
    </>
  );

  function updateFreeOrAttackName(name: string) {
    if (value.kind === "free") onChange({ ...value, name });
    else onChange({ ...value, name });
  }
}
