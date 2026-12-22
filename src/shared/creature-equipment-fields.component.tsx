import { MultiSelect } from "@mantine/core";
import type { CreatureEquipment, CreatureStats, GearEntry } from "../workspace.types";

export default function CreatureEquipmentFields({
  stats,
  gear,
  onChange,
}: {
  stats: CreatureStats;
  gear: GearEntry[];
  onChange: (equipment: CreatureEquipment[]) => void;
}) {
  const equipment = stats.equipment ?? [];
  const gearOptions = [
    ...gear.map((entry) => ({ value: entry.id, label: entry.name })),
    ...equipment
      .filter((entry) => !gear.some((gearEntry) => gearEntry.id === entry.gearId))
      .map((entry) => ({
        value: entry.gearId,
        label: `Unavailable gear (${entry.gearId})`,
      })),
  ];

  return (
    <div className="form-section">
      <h3>Equipment</h3>
      <MultiSelect
        className="form-field"
        label="Gear"
        data={gearOptions}
        value={equipment.map((entry) => entry.gearId)}
        onChange={(gearIds) => onChange(gearIds.map((gearId) => ({ gearId })))}
        searchable
        clearable
        nothingFoundMessage="No matching gear"
      />
      {gear.length === 0 && (
        <p className="muted-copy">Add weapons or armor in the Gear compendium first.</p>
      )}
    </div>
  );
}
