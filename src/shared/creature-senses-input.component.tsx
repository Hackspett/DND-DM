import { NativeSelect, NumberInput } from "@mantine/core";
import AppButton from "./app-button.component";
import {
  CREATURE_PASSIVE_SCORES,
  CREATURE_SENSES,
  formatCreatureSenseEntries,
  getLegacyCreatureSenseEntries,
  getCreatureSenseEntries,
} from "./creature-stats.utils";
import type { CreatureSenseEntry } from "./creature-stats.utils";

export default function CreatureSensesInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const entries = getCreatureSenseEntries(value);

  function saveEntries(updated: CreatureSenseEntry[]) {
    const stored = [
      formatCreatureSenseEntries(updated),
      ...getLegacyCreatureSenseEntries(value),
    ].filter(Boolean);
    onChange(stored.join(", "));
  }

  function updateEntry(index: number, updatedEntry: CreatureSenseEntry) {
    const updated = entries.map((entry, currentIndex) =>
      currentIndex === index ? updatedEntry : entry,
    );
    saveEntries(updated);
  }

  function changeEntryName(index: number, name: string) {
    const currentEntry = entries[index];
    if (!currentEntry) return;
    const sense = CREATURE_SENSES.find((option) => option === name);
    if (sense) {
      updateEntry(index, { kind: "sense", name: sense, value: currentEntry.value });
      return;
    }

    const passiveScore = CREATURE_PASSIVE_SCORES.find((option) => option === name);
    if (passiveScore) {
      updateEntry(index, {
        kind: "passive",
        name: passiveScore,
        value: currentEntry.value,
      });
    }
  }

  return (
    <div className="creature-senses-input">
      {entries.map((entry, index) => (
        <div className="creature-sense-row" key={`${entry.name}-${index}`}>
          <NativeSelect
            className="form-field"
            label="Sense or passive score"
            value={entry.name}
            onChange={(event) => changeEntryName(index, event.currentTarget.value)}
          >
            <optgroup label="Senses">
              {CREATURE_SENSES.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </optgroup>
            <optgroup label="Passive scores">
              {CREATURE_PASSIVE_SCORES.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </optgroup>
          </NativeSelect>
          {entry.kind === "sense" ? (
            <div className="speed-input-field">
              <NumberInput
                className="form-field"
                label="Range"
                min={0}
                step={1}
                value={entry.value}
                onChange={(number) =>
                  updateEntry(index, {
                    ...entry,
                    value: Math.max(0, Number(number) || 0),
                  })
                }
              />
              <span>ft.</span>
            </div>
          ) : (
            <NumberInput
              className="form-field"
              label="Score"
              min={0}
              step={1}
              value={entry.value}
              onChange={(number) =>
                updateEntry(index, {
                  ...entry,
                  value: Math.max(0, Number(number) || 0),
                })
              }
            />
          )}
          <AppButton
            className="danger-text-button"
            type="button"
            aria-label={`Remove ${entry.name}`}
            onClick={() => saveEntries(
              entries.filter((_, currentIndex) => currentIndex !== index),
            )}
          >
            Remove
          </AppButton>
        </div>
      ))}
      <AppButton
        className="secondary-button"
        type="button"
        onClick={() => saveEntries([
            ...entries,
            { kind: "sense", name: "Darkvision", value: 60 },
          ])}
      >
        + Add sense or passive score
      </AppButton>
    </div>
  );
}
