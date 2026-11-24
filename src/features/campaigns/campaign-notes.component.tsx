import { useEffect, useState } from "react";
import { TextInput } from "@mantine/core";
import AppButton from "../../shared/app-button.component";
import ResourceNotes from "../../shared/resource-notes.component";
import { createEmptyResourceNotes } from "../../shared/resource-notes.utils";
import {
  createCampaignNote,
  deleteCampaignNote,
  loadCampaignNotes,
  updateCampaignNote,
} from "../../workspace-storage.service";
import {
  dailyNoteTitle,
  findDailyNote,
  notesFromStoredContent,
  serializeNotes,
} from "./campaign-notes.utils";
import type {
  Campaign,
  Note,
  ResourceLink,
  ResourceNotes as ResourceNotesValue,
  ResourceOption,
} from "../../workspace.types";

const legacyNoteId = "legacy-general-notes";

interface CampaignNotesProps {
  campaign: Campaign;
  resources: ResourceOption[];
  onUpdateCampaignNotes: (campaignId: string, notes: ResourceNotesValue) => void;
  onOpenResource: (resource: ResourceLink) => void;
}

interface NoteEditor {
  id: string | null;
  title: string;
  notes: ResourceNotesValue;
  legacy: boolean;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not save campaign note.";
}

export default function CampaignNotes({
  campaign,
  resources,
  onUpdateCampaignNotes,
  onOpenResource,
}: CampaignNotesProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [editor, setEditor] = useState<NoteEditor | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");
    setEditor(null);
    setSelectedNoteId(null);
    void loadCampaignNotes(campaign.id)
      .then((loadedNotes) => {
        if (!active) return;
        setNotes(loadedNotes);
        setSelectedNoteId(loadedNotes[0]?.id ?? (hasLegacyNotes(campaign.notes) ? legacyNoteId : null));
      })
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaign.id]);

  const showLegacyNote = hasLegacyNotes(campaign.notes);
  const selectedNote = notes.find((note) => note.id === selectedNoteId);
  const isLegacySelected = selectedNoteId === legacyNoteId && showLegacyNote;

  function startNewNote() {
    setError("");
    setEditor({ id: null, title: "", notes: createEmptyResourceNotes(), legacy: false });
  }

  function startDailyNote() {
    const today = new Date();
    const title = dailyNoteTitle(today);
    const existing = findDailyNote(notes, today);
    if (existing) {
      setSelectedNoteId(existing.id);
      setEditor(null);
      return;
    }
    setError("");
    setEditor({ id: null, title, notes: createEmptyResourceNotes(), legacy: false });
  }

  function startEditSelected() {
    if (isLegacySelected) {
      setEditor({ id: null, title: "General notes", notes: campaign.notes, legacy: true });
    } else if (selectedNote) {
      setEditor({
        id: selectedNote.id,
        title: selectedNote.title,
        notes: notesFromStoredContent(selectedNote.content),
        legacy: false,
      });
    }
    setError("");
  }

  function cancelEdit() {
    setEditor(null);
    setError("");
  }

  async function saveNote() {
    const title = editor?.title.trim();
    if (!editor || !title) {
      setError("A title is required.");
      return;
    }

    setError("");
    try {
      if (editor.legacy) {
        onUpdateCampaignNotes(campaign.id, editor.notes);
        setSelectedNoteId(legacyNoteId);
        setEditor(null);
        return;
      }

      const input = {
        campaignId: campaign.id,
        title,
        content: serializeNotes(editor.notes),
      };
      const saved = editor.id
        ? await updateCampaignNote(editor.id, input)
        : await createCampaignNote(input);
      setNotes((current) => [
        saved,
        ...current.filter((note) => note.id !== saved.id),
      ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setSelectedNoteId(saved.id);
      setEditor(null);
    } catch (saveError) {
      setError(errorMessage(saveError));
    }
  }

  async function deleteSelectedNote() {
    if (isLegacySelected) {
      if (!window.confirm("Delete the general notes and their links and images?")) return;
      onUpdateCampaignNotes(campaign.id, createEmptyResourceNotes());
      setSelectedNoteId(notes[0]?.id ?? null);
      return;
    }
    if (!selectedNote || !window.confirm(`Delete "${selectedNote.title}"?`)) return;
    setError("");
    try {
      await deleteCampaignNote(selectedNote.id);
      const remaining = notes.filter((note) => note.id !== selectedNote.id);
      setNotes(remaining);
      setSelectedNoteId(remaining[0]?.id ?? (showLegacyNote ? legacyNoteId : null));
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  const displayedNotes = editor?.notes ??
    (isLegacySelected ? campaign.notes : selectedNote ? notesFromStoredContent(selectedNote.content) : null);
  const displayedTitle = editor?.title ??
    (isLegacySelected ? "General notes" : selectedNote?.title ?? "");

  return (
    <section className="campaign-section campaign-notes">
      <div className="campaign-notes-heading">
        <div>
          <p className="eyebrow">CAMPAIGN JOURNAL</p>
          <h2>Notes</h2>
        </div>
        <div className="campaign-notes-create-actions">
          <AppButton className="secondary-button" type="button" onClick={startDailyNote}>
            ＋ Daily note
          </AppButton>
          <AppButton className="primary-button" type="button" onClick={startNewNote}>
            ＋ Add note
          </AppButton>
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {isLoading ? (
        <p className="muted-copy">Loading campaign notes…</p>
      ) : (
        <div className="campaign-notes-layout">
          <nav className="campaign-notes-list" aria-label="Campaign notes">
            {showLegacyNote && (
              <AppButton
                className={`campaign-note-list-item${isLegacySelected ? " selected" : ""}`}
                type="button"
                aria-pressed={isLegacySelected}
                onClick={() => {
                  setSelectedNoteId(legacyNoteId);
                  setEditor(null);
                }}
              >
                <strong>General notes</strong>
                <small>Earlier campaign notes</small>
              </AppButton>
            )}
            {notes.map((note) => (
              <AppButton
                className={`campaign-note-list-item${selectedNoteId === note.id && !editor ? " selected" : ""}`}
                type="button"
                key={note.id}
                aria-pressed={selectedNoteId === note.id && !editor}
                onClick={() => {
                  setSelectedNoteId(note.id);
                  setEditor(null);
                  setError("");
                }}
              >
                <strong>{note.title}</strong>
                <small>{new Date(note.updatedAt).toLocaleDateString()}</small>
              </AppButton>
            ))}
            {!showLegacyNote && notes.length === 0 && (
              <p className="muted-copy campaign-notes-empty">No notes yet. Create a note or start today’s daily note.</p>
            )}
          </nav>

          <div className="campaign-note-content">
            {editor ? (
              <>
                <TextInput
                  className="form-field"
                  label="Note title"
                  value={editor.title}
                  onChange={(event) => {
                    const title = event.currentTarget.value;
                    setEditor((current) => current ? { ...current, title } : current);
                  }}
                  placeholder="Give this note a title"
                  required
                  readOnly={editor.legacy}
                />
                <ResourceNotes
                  value={editor.notes}
                  resources={resources}
                  onOpenResource={onOpenResource}
                  onChange={(updatedNotes) =>
                    setEditor((current) => current ? { ...current, notes: updatedNotes } : current)
                  }
                  label="Note"
                />
                <div className="form-submit-row">
                  <AppButton className="primary-button" type="button" onClick={() => void saveNote()}>
                    Save note
                  </AppButton>
                  <AppButton className="secondary-button" type="button" onClick={cancelEdit}>
                    Cancel
                  </AppButton>
                </div>
              </>
            ) : displayedNotes ? (
              <>
                <div className="campaign-note-title-row">
                  <h3>{displayedTitle}</h3>
                  <div className="campaign-resource-actions">
                    <AppButton className="subtle-button" type="button" onClick={startEditSelected}>Edit</AppButton>
                    <AppButton className="danger-text-button" type="button" onClick={() => void deleteSelectedNote()}>Delete</AppButton>
                  </div>
                </div>
                <ResourceNotes
                  value={displayedNotes}
                  resources={resources}
                  onOpenResource={onOpenResource}
                  label="Note"
                />
              </>
            ) : (
              <p className="muted-copy campaign-note-placeholder">Select a note or create one.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function hasLegacyNotes(notes: ResourceNotesValue): boolean {
  return Boolean(notes.text.trim() || notes.links.length || notes.images.length);
}
