import assert from "node:assert/strict";
import test from "node:test";
import {
  formatDiceExpression,
  formatDiceFormula,
  parseDiceFormula,
} from "../src/shared/dice.utils.ts";

test("parses and formats hit dice expressions including D100", () => {
  const formula = parseDiceFormula("2 d6 +1");
  assert.deepEqual(formula, {
    dice: [{ count: 2, die: "d6" }],
    modifier: 1,
  });
  assert.equal(formatDiceFormula(formula), "2d6 + 1");
  assert.deepEqual(parseDiceFormula("1d100 - 3"), {
    dice: [{ count: 1, die: "d100" }],
    modifier: -3,
  });
  assert.equal(formatDiceExpression({ count: 2, die: "d6", modifier: 1 }), "2d6 + 1");
});

test("rejects malformed or unsupported dice expressions", () => {
  assert.equal(parseDiceFormula("0d6"), null);
  assert.equal(parseDiceFormula("2d7"), null);
  assert.equal(parseDiceFormula("2d6 +"), null);
});

test("parses and formats multiple dice terms with a flat modifier", () => {
  const formula = parseDiceFormula("2 d6 + 1d8 +1");
  assert.deepEqual(formula, {
    dice: [
      { count: 2, die: "d6" },
      { count: 1, die: "d8" },
    ],
    modifier: 1,
  });
  assert.equal(formatDiceFormula(formula), "2d6 + 1d8 + 1");
  assert.equal(
    formatDiceFormula(parseDiceFormula("1d100 - 2")),
    "1d100 - 2",
  );
  assert.equal(parseDiceFormula("2d6 + d8"), null);
});
