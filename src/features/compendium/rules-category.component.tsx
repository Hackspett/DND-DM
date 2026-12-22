import { useState, type FormEvent } from "react";
import { TextInput } from "@mantine/core";
import AppButton from "../../shared/app-button.component";
import MarkdownEditor from "../../shared/markdown-editor.component";
import MarkdownPreview from "../../shared/markdown-preview.component";
import type {
  CompendiumRule,
  ResourceLink,
  ResourceOption,
} from "../../workspace.types";

interface RulesCategoryProps {
  entries: CompendiumRule[];
  resources: ResourceOption[];
  onSave: (rule: CompendiumRule) => void;
  onDelete: (ruleId: string) => void;
  onOpenResource: (resource: ResourceLink) => void;
}

interface RuleDraft {
  id?: string;
  name: string;
  content: string;
}

function createEmptyDraft(): RuleDraft {
  return { name: "", content: "" };
}

export default function RulesCategory({
  entries,
  resources,
  onSave,
  onDelete,
  onOpenResource,
}: RulesCategoryProps) {
  const [draft, setDraft] = useState<RuleDraft>(createEmptyDraft);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const sortedEntries = [...entries].sort((a, b) => a.name.localeCompare(b.name));

  function submitRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setFormError("A rule name is required.");
      return;
    }
    onSave({ id: draft.id ?? crypto.randomUUID(), name, content: draft.content });
    closeForm();
  }

  function editRule(rule: CompendiumRule) {
    setDraft({ ...rule });
    setFormError("");
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setDraft(createEmptyDraft());
    setFormError("");
    setIsFormOpen(false);
  }

  function deleteRule(rule: CompendiumRule) {
    if (window.confirm(`Delete ${rule.name} from the compendium?`)) {
      onDelete(rule.id);
      if (draft.id === rule.id) closeForm();
    }
  }

  return (
    <>
      {!isFormOpen ? (
        <AppButton className="primary-button" type="button" onClick={() => setIsFormOpen(true)}>
          + Add rule
        </AppButton>
      ) : (
        <form className="simple-entry-form card" onSubmit={submitRule}>
          <div className="form-heading">
            <div>
              <p className="eyebrow">{draft.id ? "EDIT RULE" : "ADD TO RULES"}</p>
              <h2>{draft.id ? `Edit ${draft.name}` : "New rule"}</h2>
            </div>
            <AppButton className="secondary-button" type="button" onClick={closeForm}>
              Cancel
            </AppButton>
          </div>
          <TextInput
            className="form-field"
            label="Name"
            value={draft.name}
            onChange={(event) => {
              const name = event.currentTarget.value;
              setDraft((current) => ({ ...current, name }));
              setFormError("");
            }}
            placeholder="Name this rule"
            required
          />
          <MarkdownEditor
            value={draft.content}
            label="Rule text"
            resources={resources}
            links={[]}
            onChange={(content) => setDraft((current) => ({ ...current, content }))}
            onLinkResource={(_resource, content) =>
              setDraft((current) => ({ ...current, content }))
            }
            onOpenResource={onOpenResource}
          />
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="form-submit-row">
            <AppButton className="primary-button" type="submit">
              {draft.id ? "Save changes" : "Add rule"}
            </AppButton>
          </div>
        </form>
      )}

      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR RULES</p>
          <h2>Saved rules</h2>
        </div>
      </div>

      {sortedEntries.length === 0 ? (
        <div className="empty-state card compact-empty">
          <h2>No rules yet</h2>
          <p>Add a named rule with Markdown text.</p>
        </div>
      ) : (
        <div className="simple-entry-list">
          {sortedEntries.map((rule) => (
            <article
              className="simple-entry-card card"
              key={rule.id}
              id={`resource-rule-${rule.id}`}
            >
              <div className="simple-entry-heading">
                <h3>{rule.name}</h3>
                <div className="monster-actions">
                  <AppButton className="secondary-button" type="button" onClick={() => editRule(rule)}>
                    Edit
                  </AppButton>
                  <AppButton className="danger-text-button" type="button" onClick={() => deleteRule(rule)}>
                    Delete
                  </AppButton>
                </div>
              </div>
              <MarkdownPreview
                value={rule.content}
                resources={resources}
                links={[]}
                onOpenResource={onOpenResource}
              />
            </article>
          ))}
        </div>
      )}
    </>
  );
}