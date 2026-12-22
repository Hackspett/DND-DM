import {
  MultiSelect,
  NativeSelect,
  NumberInput,
  TextInput,
} from "@mantine/core";
import { useEffect, useState } from "react";
import AppButton from "./app-button.component";
import { ABILITIES } from "../workspace.types";
import type {
  CompendiumAction,
  CreatureStats,
  GearEntry,
  Monster,
  ResourceLink,
  ResourceOption,
} from "../workspace.types";
import CreatureEquipmentFields from "./creature-equipment-fields.component";
import CreatureSensesInput from "./creature-senses-input.component";
import CreatureActionFields from "./creature-action-fields.component";
import DiceInput from "./dice-input.component";
import { formatDiceFormula, parseDiceFormula } from "./dice.utils";
import {
  CREATURE_SKILLS,
  formatCreatureSkillModifiers,
  getCreatureSkillModifiers,
  getProficiencyBonusForChallengeRating,
} from "./creature-stats.utils";

const creatureTypes = [
  "Aberration",
  "Beast",
  "Celestial",
  "Construct",
  "Dragon",
  "Elemental",
  "Fey",
  "Fiend",
  "Giant",
  "Humanoid",
  "Monstrosity",
  "Ooze",
  "Plant",
  "Undead",
] as const;

const alignments = [
  "Lawful Good",
  "Neutral Good",
  "Chaotic Good",
  "Lawful Neutral",
  "True Neutral",
  "Chaotic Neutral",
  "Lawful Evil",
  "Neutral Evil",
  "Chaotic Evil",
] as const;

const challengeRatings = [
  "0",
  "1/8",
  "1/4",
  "1/2",
  ...Array.from({ length: 30 }, (_, index) => String(index + 1)),
];

const creatureLanguages = [
  "Abyssal",
  "Aquan",
  "Auran",
  "Celestial",
  "Common",
  "Common Sign Language",
  "Deep Speech",
  "Draconic",
  "Druidic",
  "Dwarvish",
  "Elvish",
  "Giant",
  "Gnomish",
  "Goblin",
  "Halfling",
  "Ignan",
  "Infernal",
  "Orc",
  "Primordial",
  "Sylvan",
  "Terran",
  "Thieves' Cant",
  "Undercommon",
];

const damageTypes = [
  "Acid",
  "Bludgeoning",
  "Cold",
  "Fire",
  "Force",
  "Lightning",
  "Necrotic",
  "Piercing",
  "Poison",
  "Psychic",
  "Radiant",
  "Slashing",
  "Thunder",
];

const conditionTypes = [
  "Blinded",
  "Charmed",
  "Deafened",
  "Exhaustion",
  "Frightened",
  "Grappled",
  "Incapacitated",
  "Invisible",
  "Paralyzed",
  "Petrified",
  "Poisoned",
  "Prone",
  "Restrained",
  "Stunned",
  "Unconscious",
];

interface CreatureStatsFieldsProps {
  stats: CreatureStats;
  gear: GearEntry[];
  monsters: Monster[];
  savedActions: CompendiumAction[];
  resources: ResourceOption[];
  onOpenResource: (resource: ResourceLink) => void;
  onChange: <K extends keyof CreatureStats>(
    key: K,
    value: CreatureStats[K],
  ) => void;
}

function CreatureStatsFields({
  stats,
  gear,
  monsters,
  savedActions,
  resources,
  onOpenResource,
  onChange,
}: CreatureStatsFieldsProps) {
  const hitDice = parseDiceFormula(stats.hitDice);
  const skillModifiers = getCreatureSkillModifiers(stats.skills);
  const selectedSkillNames = new Set(skillModifiers.map(({ name }) => name));
  const availableSkillNames = CREATURE_SKILLS.filter(
    (name) => !selectedSkillNames.has(name),
  );
  const [traitEntries, setTraitEntries] = useState(() =>
    getTraitEntries(stats.traits),
  );

  useEffect(() => {
    setTraitEntries(getTraitEntries(stats.traits));
  }, [stats.traits]);

  return (
    <>
      <div className="form-section">
        <h3>Identity</h3>
        <div className="form-grid form-grid-three">
          <NativeSelect
            className="form-field"
            label="Size"
            value={stats.size}
            onChange={(event) => onChange("size", event.currentTarget.value)}
          >
            {["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"].map((size) => (
              <option key={size}>{size}</option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="form-field"
            label="Creature type"
            value={creatureTypes.find(
              (creatureType) =>
                creatureType.toLowerCase() === stats.creatureType.trim().toLowerCase(),
            ) ?? ""}
            onChange={(event) => onChange("creatureType", event.currentTarget.value)}
          >
            <option value="" disabled>Select creature type</option>
            {creatureTypes.map((creatureType) => (
              <option key={creatureType} value={creatureType}>{creatureType}</option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="form-field"
            label="Alignment"
            value={alignments.find(
              (alignment) =>
                alignment.toLowerCase() === stats.alignment.trim().toLowerCase(),
            ) ?? ""}
            onChange={(event) => onChange("alignment", event.currentTarget.value)}
          >
            <option value="" disabled>Select alignment</option>
            {alignments.map((alignment) => (
              <option key={alignment} value={alignment}>{alignment}</option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="form-section">
        <h3>Hit points</h3>
        <div className="form-grid form-grid-two">
          <NumberInput
            className="form-field"
            label="Hit points"
            min={1}
            value={stats.hitPoints}
            onChange={(value) => onChange("hitPoints", Number(value) || 0)}
            required
          />
          <div className="form-field hit-dice-field">
            <span>Hit point dice</span>
            {hitDice ? (
              <>
                <DiceInput
                  value={hitDice}
                  onChange={(value) => onChange("hitDice", formatDiceFormula(value))}
                />
                <AppButton
                  className="danger-text-button hit-dice-remove-button"
                  type="button"
                  onClick={() => onChange("hitDice", "")}
                >
                  Remove hit dice
                </AppButton>
              </>
            ) : (
              <>
                {stats.hitDice.trim() && (
                  <p className="muted-copy">
                    This saved value is not a standard dice expression. Replace it to edit the dice.
                  </p>
                )}
                <AppButton
                  className="secondary-button"
                  type="button"
                  onClick={() => onChange("hitDice", "1d6")}
                >
                  {stats.hitDice.trim() ? "Replace hit dice" : "Add hit dice"}
                </AppButton>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Combat statistics</h3>
        <div className="form-grid form-grid-three">
          <NumberInput
            className="form-field"
            label="Armor class"
            min={0}
            value={stats.armorClass}
            onChange={(value) => onChange("armorClass", Number(value) || 0)}
          />
          <div className="speed-input-field">
            <NumberInput
              className="form-field"
              label="Speed"
              min={0}
              step={1}
              value={stats.speed}
              onChange={(speed) => onChange("speed", Math.max(0, Number(speed) || 0))}
            />
            <span>ft.</span>
          </div>
          <NativeSelect
            className="form-field"
            label="Challenge rating"
            value={challengeRatings.includes(stats.challengeRating) ? stats.challengeRating : ""}
            onChange={(event) => {
              const challengeRating = event.currentTarget.value;
              onChange("challengeRating", challengeRating);
              const proficiencyBonus =
                getProficiencyBonusForChallengeRating(challengeRating);
              if (proficiencyBonus !== null) {
                onChange("proficiencyBonus", proficiencyBonus);
              }
            }}
          >
            <option value="" disabled>Select challenge rating</option>
            {challengeRatings.map((challengeRating) => (
              <option key={challengeRating} value={challengeRating}>{challengeRating}</option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="form-section">
        <h3>Ability scores</h3>
        <div className="ability-input-grid">
          {ABILITIES.map((ability) => (
            <NumberInput
              className="form-field ability-field"
              key={ability}
              label={ability}
              min={1}
              max={30}
              value={stats.abilityScores[ability]}
              onChange={(value) =>
                onChange("abilityScores", {
                  ...stats.abilityScores,
                  [ability]: Number(value) || 0,
                })
              }
            />
          ))}
        </div>
      </div>

      <div className="form-section">
        <h3>Skills</h3>
        <div className="creature-skill-list">
          {skillModifiers.map(({ name, modifier }) => (
            <div className="creature-skill-row" key={name}>
              <NativeSelect
                className="form-field"
                label="Skill"
                value={name}
                onChange={(event) => {
                  const selectedName = CREATURE_SKILLS.find(
                    (skill) => skill === event.currentTarget.value,
                  );
                  if (!selectedName) return;

                  const skills = getCreatureSkillModifiers(stats.skills).map((skill) =>
                    skill.name === name
                      ? { ...skill, name: selectedName }
                      : skill,
                  );
                  onChange("skills", formatCreatureSkillModifiers(skills));
                }}
              >
                {CREATURE_SKILLS
                  .filter((skill) => skill === name || !selectedSkillNames.has(skill))
                  .map((skill) => <option key={skill} value={skill}>{skill}</option>)}
              </NativeSelect>
              <NumberInput
                className="form-field"
                label="Modifier"
                step={1}
                value={modifier}
                onChange={(value) => {
                  const skills = getCreatureSkillModifiers(stats.skills).map((skill) =>
                    skill.name === name
                      ? { ...skill, modifier: Number(value) || 0 }
                      : skill,
                  );
                  onChange("skills", formatCreatureSkillModifiers(skills));
                }}
              />
              <AppButton
                className="danger-text-button creature-skill-remove"
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => onChange(
                  "skills",
                  formatCreatureSkillModifiers(
                    skillModifiers.filter((skill) => skill.name !== name),
                  ),
                )}
              >
                Remove
              </AppButton>
            </div>
          ))}
          <AppButton
            className="secondary-button"
            type="button"
            disabled={availableSkillNames.length === 0}
            onClick={() => {
              const name = availableSkillNames[0];
              if (!name) return;
              onChange(
                "skills",
                formatCreatureSkillModifiers([
                  ...skillModifiers,
                  { name, modifier: 0 },
                ]),
              );
            }}
          >
            + Add skill
          </AppButton>
        </div>
      </div>

      <CreatureEquipmentFields
        stats={stats}
        gear={gear}
        onChange={(equipment) => onChange("equipment", equipment)}
      />

      <div className="form-section">
        <h3>Languages</h3>
        <MultiSelect
          className="form-field"
          label="Languages"
          data={creatureLanguages}
          value={getSelectedLanguages(stats.languages)}
          onChange={(selectedLanguages) =>
            onChange("languages", selectedLanguages.join(", "))
          }
          searchable
          clearable
        />
      </div>

      <div className="form-section">
        <h3>Senses</h3>
          <CreatureSensesInput
            value={stats.senses}
            onChange={(senses) => onChange("senses", senses)}
          />
      </div>

      <div className="form-section">
        <h3>Traits</h3>
        <div className="form-grid form-grid-two">
          <MultiSelect
            className="form-field"
            label="Damage vulnerabilities"
            data={damageTypes}
            value={getSelectedOptions(stats.damageVulnerabilities, damageTypes)}
            onChange={(selected) => onChange("damageVulnerabilities", selected.join(", "))}
            searchable
            clearable
          />
          <MultiSelect
            className="form-field"
            label="Damage resistances"
            data={damageTypes}
            value={getSelectedOptions(stats.damageResistances, damageTypes)}
            onChange={(selected) => onChange("damageResistances", selected.join(", "))}
            searchable
            clearable
          />
          <MultiSelect
            className="form-field"
            label="Damage immunities"
            data={damageTypes}
            value={getSelectedOptions(stats.damageImmunities, damageTypes)}
            onChange={(selected) => onChange("damageImmunities", selected.join(", "))}
            searchable
            clearable
          />
          <MultiSelect
            className="form-field"
            label="Condition immunities"
            data={conditionTypes}
            value={getSelectedOptions(stats.conditionImmunities, conditionTypes)}
            onChange={(selected) => onChange("conditionImmunities", selected.join(", "))}
            searchable
            clearable
          />
        </div>

        {traitEntries.map((trait, index) => (
          <div className="creature-trait-row" key={index}>
            <TextInput
              className="form-field"
              label="Trait"
              value={trait}
              onChange={(event) => {
                const updated = [...traitEntries];
                updated[index] = event.currentTarget.value;
                setTraitEntries(updated);
                onChange("traits", updated.join("\n"));
              }}
              placeholder="Name and description"
            />
            <AppButton
              className="danger-text-button"
              type="button"
              aria-label={`Remove trait ${index + 1}`}
              onClick={() => {
                const updated = traitEntries.filter(
                  (_, currentIndex) => currentIndex !== index,
                );
                setTraitEntries(updated);
                onChange("traits", updated.join("\n"));
              }}
            >
              Remove
            </AppButton>
          </div>
        ))}
        <AppButton
          className="secondary-button creature-trait-add"
          type="button"
          onClick={() => {
            const updated = [...traitEntries, ""];
            setTraitEntries(updated);
            onChange("traits", updated.join("\n"));
          }}
        >
          + Add trait
        </AppButton>
      </div>

      <div className="form-section">
        <h3>Actions</h3>
        <CreatureActionFields
          stats={stats}
          monsters={monsters}
          savedActions={savedActions}
          resources={resources}
          onOpenResource={onOpenResource}
          onChange={onChange}
        />
      </div>

      <div className="form-section">
        <h3>Bonus Actions</h3>
        <CreatureActionFields
          actionGroup="bonusActions"
          stats={stats}
          monsters={monsters}
          savedActions={savedActions}
          resources={resources}
          onOpenResource={onOpenResource}
          onChange={onChange}
        />
      </div>
    </>
  );
}

function getSelectedLanguages(value: string): string[] {
  return getSelectedOptions(value, creatureLanguages);
}

function getTraitEntries(value: string): string[] {
  if (!value.trim()) return [];
  return value.split("\n");
}

function getSelectedOptions(value: string, options: readonly string[]): string[] {
  const selected = new Set(
    value.split(",").map((option) => option.trim().toLowerCase()),
  );
  return options.filter((option) => selected.has(option.toLowerCase()));
}

export default CreatureStatsFields;
