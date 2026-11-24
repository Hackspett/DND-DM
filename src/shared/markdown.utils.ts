import DOMPurify from "dompurify";
import { marked } from "marked";
import type { ResourceLink, ResourceOption } from "../workspace.types";

const legacyRichTextMarker = "<!--hearthside-rich-text-->";
const allowedMarkdownUriRegExp =
  /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i;

function legacyNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof Element)) return "";

  const content = Array.from(node.childNodes, legacyNodeToMarkdown).join("");
  switch (node.tagName) {
    case "B":
    case "STRONG":
      return `**${content}**`;
    case "EM":
    case "I":
      return `*${content}*`;
    case "H2":
      return `## ${content.trim()}\n\n`;
    case "H3":
      return `### ${content.trim()}\n\n`;
    case "BR":
      return "\n";
    case "LI":
      return `- ${content.trim()}\n`;
    case "P":
    case "DIV":
    case "BLOCKQUOTE":
      return `${content.trim()}\n\n`;
    default:
      return content;
  }
}

export function normalizeNotesMarkdown(value: string): string {
  if (!value.startsWith(legacyRichTextMarker)) return value;
  const parsed = new DOMParser().parseFromString(
    value.slice(legacyRichTextMarker.length),
    "text/html",
  );
  return legacyNodeToMarkdown(parsed.body).trim();
}

export function resolveWikiLink(
  target: string,
  resources: ResourceOption[],
  links: ResourceLink[],
): ResourceOption | undefined {
  const normalizedTarget = target.toLocaleLowerCase();
  const exactContext = resources.filter(
    (resource) => resource.context.toLocaleLowerCase() === normalizedTarget,
  );
  if (exactContext.length === 1) return exactContext[0];

  const linked = links.find(
    (link) => link.label.toLocaleLowerCase() === normalizedTarget,
  );
  if (linked) {
    const linkedResource = resources.find(
      (resource) =>
        resource.type === linked.type &&
        resource.id === linked.id &&
        resource.campaignId === linked.campaignId,
    );
    if (linkedResource) return linkedResource;
  }

  const exactLabel = resources.filter(
    (resource) => resource.label.toLocaleLowerCase() === normalizedTarget,
  );
  return exactLabel.length === 1 ? exactLabel[0] : undefined;
}

export function renderMarkdown(value: string): string {
  const markdown = normalizeNotesMarkdown(value);
  const html = marked.parse(markdown, { async: false, breaks: true, gfm: true });
  return DOMPurify.sanitize(html, {
    ALLOWED_URI_REGEXP: allowedMarkdownUriRegExp,
  });
}

export function isAllowedMarkdownUri(value: string): boolean {
  return allowedMarkdownUriRegExp.test(value);
}

export function markdownToPlainText(value: string): string {
  return normalizeNotesMarkdown(value)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(^|\n)\s{0,3}#{1,6}\s+/g, "$1")
    .replace(/(^|\n)\s*(?:[-*+]|\d+\.)\s+/g, "$1")
    .replace(/(\*\*|__|~~|\*|_|`)/g, "")
    .trim();
}
