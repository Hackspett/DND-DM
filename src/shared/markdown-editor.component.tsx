import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Textarea } from "@mantine/core";
import AppButton from "./app-button.component";
import MarkdownPreview from "./markdown-preview.component";
import { normalizeNotesMarkdown } from "./markdown.utils";
import type { ResourceLink, ResourceOption } from "../workspace.types";

interface MarkdownEditorProps {
  value: string;
  label: string;
  resources: ResourceOption[];
  links: ResourceLink[];
  onChange: (value: string) => void;
  onLinkResource: (resource: ResourceOption, text: string) => void;
  onOpenResource: (resource: ResourceLink) => void;
}

const formattingTools = [
  { label: "Bold", before: "**", after: "**", placeholder: "bold text" },
  { label: "Italic", before: "*", after: "*", placeholder: "italic text" },
  { label: "Title", before: "## ", linePrefix: true, placeholder: "Title" },
  { label: "Subtitle", before: "### ", linePrefix: true, placeholder: "Subtitle" },
  { label: "Bulleted list", before: "- ", linePrefix: true, placeholder: "List item" },
  { label: "Link", before: "[", after: "](url)", placeholder: "link text" },
] as const;

export default function MarkdownEditor({
  value,
  label,
  resources,
  links,
  onChange,
  onLinkResource,
  onOpenResource,
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [wikiLinkQuery, setWikiLinkQuery] = useState<string | null>(null);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const markdown = normalizeNotesMarkdown(value);
  const suggestions = useMemo(() => {
    if (wikiLinkQuery === null) return [];
    const query = wikiLinkQuery.trim().toLocaleLowerCase();
    return resources.filter((resource) =>
      `${resource.label} ${resource.context}`.toLocaleLowerCase().includes(query),
    );
  }, [resources, wikiLinkQuery]);

  function insertFormatting(event: MouseEvent<HTMLButtonElement>, tool: (typeof formattingTools)[number]) {
    event.preventDefault();
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = markdown.slice(start, end);
    const content = selected || tool.placeholder;
    const before = tool.before;
    let replacement: string;
    let selectionStart: number;
    let selectionEnd: number;

    if ("linePrefix" in tool) {
      const lineStart = markdown.lastIndexOf("\n", start - 1) + 1;
      const lineEndIndex = markdown.indexOf("\n", end);
      const lineEnd = lineEndIndex === -1 ? markdown.length : lineEndIndex;
      const line = markdown.slice(lineStart, lineEnd);
      replacement = `${before}${line}`;
      selectionStart = lineStart + before.length;
      selectionEnd = lineStart + replacement.length;
      onChange(`${markdown.slice(0, lineStart)}${replacement}${markdown.slice(lineEnd)}`);
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(selectionStart, selectionEnd);
      });
      return;
    }

    replacement = `${before}${content}${"after" in tool ? tool.after : ""}`;
    selectionStart = start + before.length;
    selectionEnd = selectionStart + content.length;
    onChange(`${markdown.slice(0, start)}${replacement}${markdown.slice(end)}`);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  function updateWikiLinkQuery(text: string, cursor: number) {
    const match = text.slice(0, cursor).match(/\[\[([^\]\n]*)$/);
    setWikiLinkQuery(match?.[1] ?? null);
    setActiveSuggestion(0);
  }

  function insertWikiLink(resource: ResourceOption) {
    const textarea = textareaRef.current;
    if (!textarea || wikiLinkQuery === null) return;
    const cursor = textarea.selectionStart;
    const queryStart = cursor - wikiLinkQuery.length - 2;
    const duplicateLabel = resources.some(
      (candidate) =>
        JSON.stringify([candidate.type, candidate.campaignId, candidate.id]) !==
          JSON.stringify([resource.type, resource.campaignId, resource.id]) &&
        candidate.label.toLocaleLowerCase() === resource.label.toLocaleLowerCase(),
    );
    const target = duplicateLabel ? resource.context : resource.label;
    const before = markdown.slice(0, queryStart);
    const after = markdown.slice(cursor).replace(/^\]\]/, "");
    const next = `${before}[[${target}]]${after}`;
    const nextCursor = before.length + target.length + 4;
    onLinkResource(resource, next);
    setWikiLinkQuery(null);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextCursor, nextCursor);
    });
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (wikiLinkQuery === null) return;
    if (event.key === "Escape") {
      setWikiLinkQuery(null);
    } else if (suggestions.length && event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestion((current) => (current + 1) % suggestions.length);
    } else if (suggestions.length && event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion((current) => (current - 1 + suggestions.length) % suggestions.length);
    } else if (suggestions.length && event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      insertWikiLink(suggestions[activeSuggestion]);
    }
  }

  return (
    <div className="markdown-editor">
      <span className="markdown-editor-label">{label}</span>
      <div className="markdown-toolbar" role="toolbar" aria-label={`${label} formatting`}>
        {formattingTools.map((tool) => (
          <AppButton
            className="markdown-tool-button"
            type="button"
            key={tool.label}
            aria-label={`Insert ${tool.label.toLowerCase()}`}
            title={tool.label}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => insertFormatting(event, tool)}
          >
            {tool.label}
          </AppButton>
        ))}
        <span className="markdown-toolbar-spacer" />
        <AppButton
          className="markdown-tool-button"
          type="button"
          aria-pressed={showPreview}
          onClick={() => setShowPreview((current) => !current)}
        >
          {showPreview ? "Edit" : "Preview"}
        </AppButton>
      </div>
      {showPreview ? (
        <div className="markdown-preview-panel">
          <MarkdownPreview
            value={markdown}
            resources={resources}
            links={links}
            onOpenResource={onOpenResource}
          />
        </div>
      ) : (
        <div className="markdown-editor-source">
          <Textarea
            ref={textareaRef}
            className="form-field markdown-source"
            aria-label={`${label} Markdown`}
            aria-autocomplete="list"
            aria-expanded={wikiLinkQuery !== null}
            rows={8}
            value={markdown}
            onChange={(event) => {
              const next = event.currentTarget.value;
              const cursor = event.currentTarget.selectionStart;
              updateWikiLinkQuery(next, cursor);
              onChange(next);
            }}
            onClick={(event) => updateWikiLinkQuery(markdown, event.currentTarget.selectionStart)}
            onKeyUp={(event) => {
              if (!["ArrowDown", "ArrowUp", "Enter", "Escape"].includes(event.key)) {
                updateWikiLinkQuery(markdown, event.currentTarget.selectionStart);
              }
            }}
            onKeyDown={handleEditorKeyDown}
            placeholder={"Write notes in Markdown…\n\n## Heading\n**bold** · *italic* · - list item\n[[ to link a resource"}
            spellCheck
          />
          {wikiLinkQuery !== null && (
            <div className="wiki-link-suggestions" role="listbox" aria-label="Resources">
              {suggestions.length > 0 ? suggestions.map((resource, index) => (
                <button
                  className={`wiki-link-suggestion${index === activeSuggestion ? " active" : ""}`}
                  type="button"
                  role="option"
                  aria-selected={index === activeSuggestion}
                  key={JSON.stringify([resource.type, resource.campaignId, resource.id])}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertWikiLink(resource)}
                >
                  <strong>{resource.label}</strong>
                  <span>{resource.context}</span>
                </button>
              )) : (
                <p className="wiki-link-empty">No matching resources</p>
              )}
            </div>
          )}
        </div>
      )}
      <p className="markdown-editor-help">
        Markdown: # headings · **bold** · *italic* · - lists · [links](url)
      </p>
    </div>
  );
}
