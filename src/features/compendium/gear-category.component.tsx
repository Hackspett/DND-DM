import { useState, type FormEvent } from "react";
import { NativeSelect, NumberInput, TextInput } from "@mantine/core";
import AppButton from "../../shared/app-button.component";
import DiceInput from "../../shared/dice-input.component";
import { formatDiceExpression } from "../../shared/dice.utils";
import ImageUpload from "../../shared/image-upload.component";
import ProfileAvatar from "../../shared/profile-avatar.component";
import ResourceNotes from "../../shared/resource-notes.component";
import { createEmptyResourceNotes } from "../../shared/resource-notes.utils";
import type {
  ArmorGearEntry,
  GearEntry,
  ResourceLink,
  ResourceNotes as ResourceNotesValue,
  ResourceOption,
  WeaponGearEntry,
} from "../../workspace.types";

type GearDraft =
  | (Omit<WeaponGearEntry, "id"> & { id?: string })
  | (Omit<ArmorGearEntry, "id"> & { id?: string });

const weaponDamageTypes = [
  "Slashing",
  "Piercing",
  "Bludgeoning",
  "Fire",
  "Cold",
  "Lightning",
  "Poison",
  "Necrotic",
  "Radiant",
  "Psychic",
  "Thunder",
  "Acid",
  "Force",
] as const;

interface GearCategoryProps {
  entries: GearEntry[];
  resources: ResourceOption[];
  onSave: (entry: GearEntry) => void;
  onDelete: (entryId: string) => void;
  onOpenResource: (resource: ResourceLink) => void;
}

function createGearDraft(kind: GearDraft["kind"]): GearDraft {
  const shared = {
    name: "",
    profileImageId: null,
    cost: "",
    notes: createEmptyResourceNotes(),
  };
  return kind === "weapon"
    ? {
        ...shared,
        kind,
        damageType: "",
      }
    : { ...shared, kind, armorClass: "" };
}

function GearCategory({
  entries,
  resources,
  onSave,
  onDelete,
  onOpenResource,
}: GearCategoryProps) {
  const [draft, setDraft] = useState<GearDraft>(() => createGearDraft("weapon"));
  const [formError, setFormError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const sortedEntries = [...entries].sort((a, b) => a.name.localeCompare(b.name));

  function changeKind(kind: GearDraft["kind"]) {
    setDraft((current) => ({
      ...createGearDraft(kind),
      id: current.id,
      name: current.name,
      profileImageId: current.profileImageId,
      cost: current.cost ?? "",
      notes: current.notes,
    }));
    setFormError("");
  }

  function updateNotes(notes: ResourceNotesValue) {
    setDraft((current) => ({ ...current, notes }));
  }

  function submitEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setFormError("A name is required.");
      return;
    }

    onSave({
      ...draft,
      id: draft.id ?? crypto.randomUUID(),
      name,
      cost: (draft.cost ?? "").trim(),
    });
    setDraft(createGearDraft(draft.kind));
    setFormError("");
    setIsFormOpen(false);
  }

  function editEntry(entry: GearEntry) {
    setDraft(
      entry.kind === "weapon"
        ? {
            ...entry,
            damageType:
              weaponDamageTypes.find(
                (type) =>
                  type.toLowerCase() === (entry.damageType ?? "").trim().toLowerCase(),
              ) ?? entry.damageType ?? "",
          }
        : { ...entry },
    );
    setFormError("");
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setDraft(createGearDraft(draft.kind));
    setFormError("");
    setIsFormOpen(false);
  }

  function deleteEntry(entry: GearEntry) {
    if (window.confirm(`Delete ${entry.name} from gear?`)) {
      onDelete(entry.id);
      if (draft.id === entry.id) closeForm();
    }
  }

  return (
    <>
      {!isFormOpen ? (
        <AppButton className="primary-button" type="button" onClick={() => setIsFormOpen(true)}>
          ＋ Add gear
        </AppButton>
      ) : <form className="gear-form card" onSubmit={submitEntry}>
        <div className="form-heading">
          <div>
            <p className="eyebrow">{draft.id ? "EDIT GEAR" : "ADD TO GEAR"}</p>
            <h2>{draft.id ? `Edit ${draft.name}` : "New gear"}</h2>
          </div>
          <AppButton className="secondary-button" type="button" onClick={closeForm}>
            Cancel
          </AppButton>
        </div>

        <div className="form-grid form-grid-two">
          <NativeSelect
            className="form-field"
            label="Gear type"
            value={draft.kind}
            onChange={(event) => {
                if (event.currentTarget.value === "weapon" || event.currentTarget.value === "armor") {
                  changeKind(event.currentTarget.value);
                }
              }}
          >
              <option value="weapon">Weapon</option>
              <option value="armor">Armor</option>
          </NativeSelect>
          <TextInput
            className="form-field"
            label="Name"
            value={draft.name}
            onChange={(event) => {
              const name = event.currentTarget.value;
              setDraft((current) => ({ ...current, name }));
              setFormError("");
            }}
            placeholder="Name this gear"
            required
          />
          <ImageUpload
            imageId={draft.profileImageId}
            onChange={(profileImageId) => setDraft((current) => ({ ...current, profileImageId }))}
            label={draft.profileImageId ? "Change picture" : "Add picture"}
            variant="profile"
            avatarName={draft.name}
            avatarKind={draft.kind}
          />
          <TextInput
            className="form-field"
            label="Cost"
            value={draft.cost ?? ""}
            onChange={(event) => {
              const cost = event.currentTarget.value;
              setDraft((current) => ({ ...current, cost }));
            }}
            placeholder="e.g. 15 gp"
            required={draft.kind === "armor"}
          />

          {draft.kind === "weapon" ? (
            <>
              <div className="form-field gear-damage-field">
                <span>Damage</span>
                {draft.damage ? (
                  <>
                    <DiceInput
                      value={{
                        dice: [{ count: draft.damage.count, die: draft.damage.die }],
                        modifier: draft.damage.modifier,
                      }}
                      allowMultiple={false}
                      onChange={(formula) => setDraft((current) =>
                        current.kind === "weapon"
                          ? {
                              ...current,
                              damage: {
                                count: formula.dice[0].count,
                                die: formula.dice[0].die,
                                modifier: formula.modifier,
                              },
                            }
                          : current,
                      )}
                    />
                    <AppButton
                      className="subtle-button"
                      type="button"
                      onClick={() => setDraft((current) =>
                        current.kind === "weapon"
                          ? { ...current, damage: undefined }
                          : current,
                      )}
                    >
                      Remove damage
                    </AppButton>
                  </>
                ) : (
                  <AppButton
                    className="secondary-button"
                    type="button"
                    onClick={() => setDraft((current) =>
                      current.kind === "weapon"
                        ? { ...current, damage: { count: 1, die: "d6", modifier: 0 } }
                        : current,
                    )}
                  >
                    Add damage dice
                  </AppButton>
                )}
              </div>
              <NativeSelect
                className="form-field"
                label="Damage type"
                value={
                  weaponDamageTypes.find(
                    (type) =>
                      type.toLowerCase() === (draft.damageType ?? "").trim().toLowerCase(),
                  ) ?? draft.damageType ?? ""
                }
                onChange={(event) => {
                  const damageType = event.currentTarget.value;
                  if (
                    damageType === "" ||
                    weaponDamageTypes.some((type) => type === damageType) ||
                    damageType === (draft.damageType ?? "")
                  ) {
                    setDraft((current) =>
                      current.kind === "weapon"
                        ? { ...current, damageType }
                        : current,
                    );
                  }
                }}
              >
                <option value="">None selected</option>
                {!weaponDamageTypes.some(
                  (type) =>
                    type.toLowerCase() === (draft.damageType ?? "").trim().toLowerCase(),
                ) && draft.damageType && (
                  <option value={draft.damageType}>
                    Existing: {draft.damageType}
                  </option>
                )}
                {weaponDamageTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </NativeSelect>
              {draft.range ? (
                <div className="form-field gear-range-fields">
                  <span>Range (ft.)</span>
                  <div className="gear-range-inputs">
                    <NumberInput
                      className="form-field"
                      label="Normal"
                      min={0}
                      step={1}
                      value={draft.range.normal}
                      onChange={(normal) => setDraft((current) =>
                        current.kind === "weapon" && current.range
                          ? {
                              ...current,
                              range: {
                                ...current.range,
                                normal: Number(normal) || 0,
                              },
                            }
                          : current,
                      )}
                    />
                    <NumberInput
                      className="form-field"
                      label="Long"
                      min={0}
                      step={1}
                      value={draft.range.long}
                      onChange={(long) => setDraft((current) =>
                        current.kind === "weapon" && current.range
                          ? {
                              ...current,
                              range: {
                                ...current.range,
                                long: Number(long) || 0,
                              },
                            }
                          : current,
                      )}
                    />
                  </div>
                  <AppButton
                    className="subtle-button"
                    type="button"
                    onClick={() => setDraft((current) =>
                      current.kind === "weapon"
                        ? { ...current, range: undefined }
                        : current,
                    )}
                  >
                    Remove range
                  </AppButton>
                </div>
              ) : (
                <AppButton
                  className="secondary-button"
                  type="button"
                  onClick={() => setDraft((current) =>
                    current.kind === "weapon"
                      ? { ...current, range: { normal: 5, long: 5 } }
                      : current,
                  )}
                >
                  Add range
                </AppButton>
              )}
            </>
          ) : (
            <TextInput
              className="form-field"
              label="Armor class"
              value={draft.armorClass}
              onChange={(event) => {
                const armorClass = event.currentTarget.value;
                setDraft((current) =>
                  current.kind === "armor"
                    ? { ...current, armorClass }
                    : current,
                );
              }}
              placeholder="e.g. 12 + Dex modifier"
              required
            />
          )}
        </div>

        <ResourceNotes
          value={draft.notes}
          resources={resources}
          onOpenResource={onOpenResource}
          onChange={updateNotes}
        />
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <div className="form-submit-row">
          <AppButton className="primary-button" type="submit">
            {draft.id ? "Save changes" : "Add gear"}
          </AppButton>
        </div>
      </form>}

      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR GEAR</p>
          <h2>Saved gear</h2>
        </div>
      </div>

      {sortedEntries.length === 0 ? (
        <div className="empty-state card compact-empty">
          <h2>No gear yet</h2>
          <p>Add a weapon or armor to start your gear collection.</p>
        </div>
      ) : (
        <div className="simple-entry-list">
          {sortedEntries.map((entry) => (
            <article
              className="simple-entry-card card"
              key={entry.id}
              id={`resource-gear-${entry.id}`}
            >
              <div className="simple-entry-heading">
                <div className="resource-card-title">
                  <ProfileAvatar name={entry.name} imageId={entry.profileImageId ?? null} kind={entry.kind} />
                  <div>
                  <h3>{entry.name}</h3>
                  <p className="gear-kind">{entry.kind}</p>
                  </div>
                </div>
                <div className="monster-actions">
                  <AppButton className="secondary-button" type="button" onClick={() => editEntry(entry)}>Edit</AppButton>
                  <AppButton className="danger-text-button" type="button" onClick={() => deleteEntry(entry)}>Delete</AppButton>
                </div>
              </div>
              <div className="monster-summary">
                {entry.cost && <span><strong>Cost</strong> {entry.cost}</span>}
                {entry.kind === "weapon" ? (
                  <>
                    {(entry.damage || entry.damageType) && (
                      <span>
                        <strong>Damage</strong>
                        {entry.damage && ` ${formatDiceExpression(entry.damage)}`}
                        {entry.damageType && ` ${entry.damageType}`}
                      </span>
                    )}
                    {entry.range && (
                      <span>
                        <strong>Range</strong> {entry.range.normal}/{entry.range.long} ft
                      </span>
                    )}
                  </>
                ) : (
                  <span><strong>AC</strong> {entry.armorClass}</span>
                )}
              </div>
              <ResourceNotes
                value={entry.notes}
                resources={resources}
                onOpenResource={onOpenResource}
              />
            </article>
          ))}
        </div>
      )}
    </>
  );
}

export default GearCategory;
