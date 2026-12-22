import { useEffect, useState, type FormEvent } from "react";
import AppButton from "../../shared/app-button.component";
import MarkdownPreview from "../../shared/markdown-preview.component";
import ActionEditorFields, {
  createActionDraft,
} from "../../shared/action-editor-fields.component";
import type { ActionEditorDraft } from "../../shared/action-editor-fields.component";
import { formatCreatureActionEntries } from "../../shared/creature-actions.utils";
import type {
  CompendiumAction,
  ResourceLink,
  ResourceNavigation,
  ResourceOption,
} from "../../workspace.types";

interface ActionsCategoryProps {
  entries: CompendiumAction[];
  resources: ResourceOption[];
  onSave: (action: CompendiumAction) => void;
  onDelete: (actionId: string) => void;
  onOpenResource: (resource: ResourceLink) => void;
  resourceNavigation: ResourceNavigation | null;
  onFinishResourceNavigation: (requestId: string) => void;
}

export default function ActionsCategory({
  entries,
  resources,
  onSave,
  onDelete,
  onOpenResource,
  resourceNavigation,
  onFinishResourceNavigation,
}: ActionsCategoryProps) {
  const [draft, setDraft] = useState<ActionEditorDraft>(() => createActionDraft("free"));
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const sortedEntries = [...entries].sort((a, b) => a.name.localeCompare(b.name));

  useEffect(() => {
    if (resourceNavigation?.resource.type !== "action") return;
    document
      .getElementById(`resource-action-${resourceNavigation.resource.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    onFinishResourceNavigation(resourceNavigation.requestId);
  }, [onFinishResourceNavigation, resourceNavigation]);

  function submitAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setFormError("An action name is required.");
      return;
    }
    if (entries.some(
      (entry) =>
        !entry.sourceMonsterId &&
        entry.id !== draft.id &&
        entry.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
    )) {
      setFormError("An action with this name already exists.");
      return;
    }
    const action = { ...draft, id: draft.id ?? crypto.randomUUID(), name };
    onSave(action);
    closeForm();
  }

  function editAction(action: CompendiumAction) {
    setDraft({ ...action });
    setFormError("");
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openForm() {
    setDraft(createActionDraft("free"));
    setFormError("");
    setIsFormOpen(true);
  }

  function closeForm() {
    setDraft(createActionDraft("free"));
    setFormError("");
    setIsFormOpen(false);
  }

  function deleteAction(action: CompendiumAction) {
    if (window.confirm(`Delete ${action.name} from the compendium?`)) {
      onDelete(action.id);
      if (draft.id === action.id) closeForm();
    }
  }

  return (
    <>
      {!isFormOpen ? (
        <AppButton className="primary-button" type="button" onClick={openForm}>
          + Add action
        </AppButton>
      ) : (
        <form className="simple-entry-form card" onSubmit={submitAction}>
          <div className="form-heading">
            <div>
              <p className="eyebrow">{draft.id ? "EDIT ACTION" : "ADD TO ACTIONS"}</p>
              <h2>{draft.id ? `Edit ${draft.name}` : "New action"}</h2>
            </div>
            <AppButton className="secondary-button" type="button" onClick={closeForm}>
              Cancel
            </AppButton>
          </div>
          <ActionEditorFields
            value={draft}
            resources={resources}
            onOpenResource={onOpenResource}
            onChange={(nextDraft) => {
              setDraft(nextDraft);
              setFormError("");
            }}
          />
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="form-submit-row">
            <AppButton className="primary-button" type="submit">
              {draft.id ? "Save changes" : "Add action"}
            </AppButton>
          </div>
        </form>
      )}

      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR ACTIONS</p>
          <h2>Saved actions</h2>
        </div>
      </div>

      {sortedEntries.length === 0 ? (
        <div className="empty-state card compact-empty">
          <h2>No actions yet</h2>
          <p>Add an action to reuse it in creature stat blocks.</p>
        </div>
      ) : (
        <div className="simple-entry-list">
          {sortedEntries.map((entry) => (
            <article
              className="simple-entry-card card"
              key={entry.id}
              id={`resource-action-${entry.id}`}
            >
              <div className="simple-entry-heading">
                <div className="resource-card-title">
                  <h3>{entry.name}</h3>
                  <span>{entry.kind === "free" ? "Free-text action" : "Attack"}</span>
                </div>
                <div className="monster-actions">
                  <AppButton
                    className="secondary-button"
                    type="button"
                    disabled={Boolean(entry.sourceMonsterId)}
                    title={entry.sourceMonsterId
                      ? "Edit this action in its monster stat block."
                      : undefined}
                    onClick={() => editAction(entry)}
                  >
                    Edit
                  </AppButton>
                  <AppButton
                    className="danger-text-button"
                    type="button"
                    disabled={Boolean(entry.sourceMonsterId)}
                    title={entry.sourceMonsterId
                      ? "Remove this action from its monster stat block to remove it from the compendium."
                      : undefined}
                    onClick={() => deleteAction(entry)}
                  >
                    Delete
                  </AppButton>
                </div>
              </div>
              {entry.kind === "free" ? (
                <MarkdownPreview
                  value={entry.description}
                  resources={resources}
                  links={entry.links ?? []}
                  onOpenResource={onOpenResource}
                />
              ) : (
                <p className="resource-notes-text">
                  {formatCreatureActionEntries([entry])}
                </p>
              )}
              {entry.sourceMonsterId && (
                <p className="muted-copy source-action-note">
                  Saved from {entry.sourceMonsterName}'s stat block. Edit the monster to update this action.
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
