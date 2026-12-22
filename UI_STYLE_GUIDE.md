# UI Style Guide

Use the shared `AppButton` component for buttons and apply a variant class to
communicate the action's importance and risk.

## Button variants

- `primary-button`: filled muted teal. Use for the main action in a view or
  form, such as saving, creating, or continuing.
- `secondary-button`: warm dark fill with a warm outline. Use for supporting
  actions such as cancel, back, edit, or adding another item.
- `danger-text-button`: red outlined destructive action. Use for removing,
  deleting, ending, or otherwise irreversible actions. Do not use a text-only
  button for destructive actions.
- `subtle-button`: text-only, low emphasis. Reserve for non-destructive inline
  actions that should not compete with primary or secondary actions.

Keep one primary action per form or decision area where practical. Do not
communicate importance or danger using color alone; keep the action label clear.

## Palette and type

- Use the warm dark brown surfaces as the base.
- Use brighter orange (`--accent`) for highlights and selected states.
- Use muted teal for primary buttons and secondary cool accents.
- Keep destructive actions red.
- Use Alegreya (`--font-display`) for display headings and DM Sans for body text
  and controls.

Prefer the existing CSS variables and button variants over one-off colors or
custom button styles.
