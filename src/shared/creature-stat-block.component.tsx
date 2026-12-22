import { spellUsageLabel } from "./spells.utils";
import {
  ABILITIES,
  type CreatureStats,
  type GearEntry,
  type MonsterSpell,
  type ResourceLink,
  type ResourceOption,
  type SpellSlotCapacity,
} from "../workspace.types";
import {
  formatCreatureSkillBonuses,
  getProficiencyBonusForChallengeRating,
} from "./creature-stats.utils";
import { combineCreatureActions } from "./creature-actions.utils";
import MarkdownPreview from "./markdown-preview.component";

interface CreatureStatBlockProps {
  stats: CreatureStats;
  gear?: GearEntry[];
  spellSlots?: SpellSlotCapacity[];
  spells?: MonsterSpell[];
  resources?: ResourceOption[];
  onOpenResource?: (resource: ResourceLink) => void;
  speedLabel?: string;
  speedValue?: string;
}

function CreatureStatBlock({
  stats,
  gear = [],
  spellSlots = [],
  spells = [],
  resources = [],
  onOpenResource = () => {},
  speedLabel = "Speed",
  speedValue,
}: CreatureStatBlockProps) {
  const slotsDescription = [...spellSlots]
    .sort((first, second) => first.level - second.level)
    .map((slot) => `${spellLevelLabel(slot.level)}: ${slot.maximum}`)
    .join(" · ");
  const spellsDescription = spells
    .map((spell) => `${spell.name} (${spellUsageLabel(spell.usage)})`)
    .join(" · ");
  const proficiencyBonus =
    getProficiencyBonusForChallengeRating(stats.challengeRating) ??
    stats.proficiencyBonus;
  const skillsDescription = formatCreatureSkillBonuses(stats.skills);
  const equipmentDescription = (stats.equipment ?? [])
    .flatMap((equipment) => {
      const gearEntry = gear.find((entry) => entry.id === equipment.gearId);
      return gearEntry ? [gearEntry.name] : [];
    })
    .join(", ");

  return (
    <>
      <div className="ability-score-row">
        {ABILITIES.map((ability) => (
          <span key={ability}><strong>{ability}</strong>{stats.abilityScores[ability]}</span>
        ))}
      </div>
      <div className="stat-block-grid">
        <StatLine label="Size" value={stats.size} />
        <StatLine label="Creature type" value={stats.creatureType} />
        <StatLine label="Alignment" value={stats.alignment} />
        <StatLine label="Armor class" value={String(stats.armorClass)} />
        <StatLine label="Hit points" value={`${stats.hitPoints}${stats.hitDice ? ` (${stats.hitDice})` : ""}`} />
        <StatLine label={speedLabel} value={speedValue ?? `${stats.speed} ft.`} />
        <StatLine label="Challenge rating" value={stats.challengeRating} />
        <StatLine label="Proficiency bonus" value={formatModifier(proficiencyBonus)} />
        <StatLine label="Spell slots" value={slotsDescription} />
        <StatLine label="Spells" value={spellsDescription} />
        <StatLine label="Saving throws" value={stats.savingThrows} />
        <StatLine label="Skills" value={skillsDescription} />
        <StatLine label="Damage vulnerabilities" value={stats.damageVulnerabilities} />
        <StatLine label="Damage resistances" value={stats.damageResistances} />
        <StatLine label="Damage immunities" value={stats.damageImmunities} />
        <StatLine label="Condition immunities" value={stats.conditionImmunities} />
        <StatLine label="Equipment" value={equipmentDescription} />
        <StatLine label="Senses" value={stats.senses} />
        <StatLine label="Languages" value={stats.languages} />
        <StatLine
          label="Traits"
          value={stats.traits}
          markdown
          resources={resources}
          onOpenResource={onOpenResource}
        />
        <StatLine
          label="Actions"
          value={combineCreatureActions(
            stats.actions,
            stats.actionEntries ?? [],
            stats.freeActions ?? [],
          )}
          links={stats.freeActions?.flatMap((action) => action.links ?? [])}
          markdown
          wide
          resources={resources}
          onOpenResource={onOpenResource}
        />
        <StatLine
          label="Bonus actions"
          value={combineCreatureActions(
            stats.bonusActions,
            stats.bonusActionEntries ?? [],
            stats.bonusFreeActions ?? [],
          )}
          links={stats.bonusFreeActions?.flatMap((action) => action.links ?? [])}
          markdown
          wide
          resources={resources}
          onOpenResource={onOpenResource}
        />
        <StatLine
          label="Reactions"
          value={stats.reactions}
          markdown
          resources={resources}
          onOpenResource={onOpenResource}
        />
        <StatLine
          label="Legendary actions"
          value={stats.legendaryActions}
          markdown
          resources={resources}
          onOpenResource={onOpenResource}
        />
      </div>
    </>
  );
}

function StatLine({
  label,
  value,
  markdown = false,
  wide = false,
  resources = [],
  links = [],
  onOpenResource = () => {},
}: {
  label: string;
  value: string;
  markdown?: boolean;
  wide?: boolean;
  resources?: ResourceOption[];
  links?: ResourceLink[];
  onOpenResource?: (resource: ResourceLink) => void;
}) {
  if (!value) return null;
  if (markdown) {
    return (
      <div className={`stat-line stat-line-markdown${wide ? " stat-line-wide" : ""}`}>
        <strong>{label}:</strong>
        <MarkdownPreview
          value={value}
          resources={resources}
          links={links}
          onOpenResource={onOpenResource}
        />
      </div>
    );
  }
  return (
    <p className="stat-line">
      <strong>{label}:</strong> <span>{value}</span>
    </p>
  );
}

function spellLevelLabel(level: number): string {
  if (level === 0) return "Cantrip (0)";
  const suffix = level === 1 ? "st" : level === 2 ? "nd" : level === 3 ? "rd" : "th";
  return `${level}${suffix}`;
}

function formatModifier(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export default CreatureStatBlock;
