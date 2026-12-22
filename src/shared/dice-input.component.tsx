import { NativeSelect, NumberInput } from "@mantine/core";
import AppButton from "./app-button.component";
import { DND_DICE } from "./dice.utils";
import type { DiceFormula } from "../workspace.types";

interface DiceInputProps {
  value: DiceFormula;
  onChange: (value: DiceFormula) => void;
  allowMultiple?: boolean;
  title?: string;
}

function DiceInput({ value, onChange, allowMultiple = true, title }: DiceInputProps) {
  return (
    <div className="dice-input">
      {title && <span className="dice-input-title">{title}</span>}
      {value.dice.map((term, index) => (
        <div className="dice-input-term" key={index}>
          <NumberInput
            className="form-field"
            label="Number of dice"
            min={1}
            step={1}
            value={term.count}
            onChange={(count) => onChange({
              ...value,
              dice: value.dice.map((current, currentIndex) =>
                currentIndex === index
                  ? { ...current, count: Math.max(1, Number(count) || 1) }
                  : current,
              ),
            })}
            required
          />
          <NativeSelect
            className="form-field"
            label="Die type"
            value={term.die}
            onChange={(event) => {
              const die = DND_DICE.find((candidate) => candidate === event.currentTarget.value);
              if (die) {
                onChange({
                  ...value,
                  dice: value.dice.map((current, currentIndex) =>
                    currentIndex === index ? { ...current, die } : current,
                  ),
                });
              }
            }}
          >
            {DND_DICE.map((die) => <option key={die} value={die}>{die}</option>)}
          </NativeSelect>
          {allowMultiple && value.dice.length > 1 && (
            <AppButton
              className="danger-text-button dice-remove-button"
              type="button"
              aria-label={`Remove die ${index + 1}`}
              onClick={() => onChange({
                ...value,
                dice: value.dice.filter((_, currentIndex) => currentIndex !== index),
              })}
            >
              Remove
            </AppButton>
          )}
        </div>
      ))}
      {allowMultiple && (
        <div className="dice-input-actions">
          <AppButton
            className="secondary-button"
            type="button"
            onClick={() => onChange({
              ...value,
              dice: [...value.dice, { count: 1, die: "d6" }],
            })}
          >
            + Add die
          </AppButton>
        </div>
      )}
      <div className="dice-input-modifier">
        <NumberInput
          className="form-field"
          label="Modifier"
          step={1}
          value={value.modifier}
          onChange={(modifier) => onChange({
            ...value,
            modifier: Number(modifier) || 0,
          })}
        />
      </div>
    </div>
  );
}

export default DiceInput;
