import type { MouseEvent } from "react";
import type { ResourceLink, ResourceOption } from "../workspace.types";
import { imageUrl } from "../workspace-storage.service";
import { renderMarkdown, resolveWikiLink } from "./markdown.utils";

interface MarkdownPreviewProps {
  value: string;
  resources: ResourceOption[];
  links: ResourceLink[];
  onOpenResource: (resource: ResourceLink) => void;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function renderPreviewDescription(
  value: string,
  resources: ResourceOption[],
  links: ResourceLink[],
  targets: ResourceOption[],
): string {
  const wikiLinkPattern = /\[\[([^\]\n]+)\]\]/g;
  let html = "";
  let previousEnd = 0;

  for (const match of value.matchAll(wikiLinkPattern)) {
    const matchStart = match.index ?? 0;
    html += escapeHtml(value.slice(previousEnd, matchStart));
    const target = match[1].trim();
    const resource = resolveWikiLink(target, resources, links);
    if (resource) {
      const index = targets.push(resource) - 1;
      html += `<a class="resource-note-preview-link" href="#resource" data-resource-index="${index}">${escapeHtml(resource.label)}</a>`;
    } else {
      html += escapeHtml(target);
    }
    previousEnd = matchStart + match[0].length;
  }

  return html + escapeHtml(value.slice(previousEnd));
}

function renderWikiLinks(
  value: string,
  resources: ResourceOption[],
  links: ResourceLink[],
): { html: string; targets: ResourceOption[] } {
  const targets: ResourceOption[] = [];
  const markdown = value.replace(/\[\[([^\]\n]+)\]\]/g, (match, rawTarget: string) => {
    const resource = resolveWikiLink(rawTarget.trim(), resources, links);
    if (!resource) return match;
    const index = targets.push(resource) - 1;
    return `WIKILINKPLACEHOLDER${index}END`;
  });
  const html = renderMarkdown(markdown).replace(
    /WIKILINKPLACEHOLDER(\d+)END/g,
    (_match, rawIndex: string) => {
      const index = Number(rawIndex);
      const resource = targets[index];
      if (!resource) return "";
      const preview = resource.preview;
      const previewDescription = preview
        ? renderPreviewDescription(
            preview.description || "No notes yet.",
            resources,
            links,
            targets,
          )
        : "";
      const previewCard = preview
        ? `<span class="resource-note-link-preview" id="markdown-resource-preview-${index}" role="tooltip">${
            preview.imageId
              ? `<img src="${escapeHtml(imageUrl(preview.imageId))}" alt="">`
              : ""
          }<span class="resource-note-link-preview-copy"><strong>${escapeHtml(resource.label)}</strong><small>${escapeHtml(preview.subtitle)}</small>${
            resource.context !== resource.label
              ? `<small class="resource-note-link-preview-context">${escapeHtml(resource.context)}</small>`
              : ""
          }${
            preview.details.length
              ? `<span class="resource-note-link-preview-details">${preview.details.map((detail) => `<span>${escapeHtml(detail)}</span>`).join("")}</span>`
              : ""
          }<span class="resource-note-link-preview-description">${previewDescription}</span></span></span>`
        : "";
      return `<span class="resource-note-link markdown-resource-link"><a href="#resource" data-resource-index="${index}"${
        preview ? ` aria-describedby="markdown-resource-preview-${index}"` : ""
      }>${escapeHtml(resource.label)}</a>${previewCard}</span>`;
    },
  );
  return { html, targets };
}

export default function MarkdownPreview({
  value,
  resources,
  links,
  onOpenResource,
}: MarkdownPreviewProps) {
  if (!value.trim()) return <p className="resource-notes-text">Nothing to preview yet.</p>;
  const { html, targets } = renderWikiLinks(value, resources, links);

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest<HTMLAnchorElement>("a[data-resource-index]");
    if (!anchor) return;
    const resource = targets[Number(anchor.dataset.resourceIndex)];
    if (!resource) return;
    event.preventDefault();
    onOpenResource(resource);
  }

  return (
    <div
      className="resource-notes-text markdown-content"
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
