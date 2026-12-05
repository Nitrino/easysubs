import { TSubItem } from "@src/models/types";

export type TTaggedWord = { text: string; tag: TSubItem["tag"]; color?: string };
type TStyle = Pick<TTaggedWord, "tag" | "color">;

const STYLE_TAGS = new Set(["i", "b", "u"]);

// WebVTT's color classes (<c.yellow>), https://www.w3.org/TR/webvtt1/#default-text-color
const VTT_COLORS: Record<string, string> = {
  white: "#ffffff",
  lime: "#00ff00",
  cyan: "#00ffff",
  red: "#ff0000",
  yellow: "#ffff00",
  magenta: "#ff00ff",
  blue: "#0000ff",
};

// A color from a stranger's file, if it's one: #hex (or hex without #, as some SRT files write it) or a color name.
// Black and colors close to it are dropped: they'd vanish on the subtitles' dark background
export const fileColor = (value: string | null | undefined): string | undefined => {
  const color = value?.trim().toLowerCase() ?? "";
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(color)?.[1];
  if (hex) {
    const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    const [r, g, b] = [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.15 ? undefined : `#${full}`;
  }
  return /^[a-z]{3,20}$/.test(color) && color !== "black" ? color : undefined;
};

const elementColor = (element: Element): string | undefined => {
  if (element.tagName.toLowerCase() === "font") return fileColor(element.getAttribute("color"));
  const classes = element.getAttribute("data-vtt-classes")?.split(" ") ?? [];
  return classes.map((name) => VTT_COLORS[name]).find(Boolean);
};

// The innermost <i>, <b> or <u> around a text node of the cue ("span" for plain text), and the innermost color the
// file gives it with <font color> or a WebVTT class
const styleOf = (textNode: Node, cue: Node): TStyle => {
  let tag: TSubItem["tag"] | undefined;
  let color: string | undefined;
  for (let element = textNode.parentElement; element && element !== cue; element = element.parentElement) {
    const name = element.tagName.toLowerCase();
    if (!tag && STYLE_TAGS.has(name)) tag = name as TSubItem["tag"];
    color ??= elementColor(element);
  }
  return { tag: tag ?? "span", ...(color && { color }) };
};

// The words of a node, each with the style of its first letter
const nodeWords = (node: Node, cue: Node): TTaggedWord[] => {
  const textNodes: Node[] = [];
  if (node.nodeType === Node.TEXT_NODE) {
    textNodes.push(node);
  } else {
    const walker = (node.ownerDocument ?? document).createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) textNodes.push(walker.currentNode);
  }

  const letterStyles = textNodes.flatMap((textNode) =>
    Array<TStyle>(textNode.textContent.length).fill(styleOf(textNode, cue)),
  );
  return Array.from((node.textContent || "").matchAll(/[^ ]+/g), (match) => ({
    text: match[0],
    ...letterStyles[match.index],
  }));
};

// Cue text is markup from subtitle files, some of them written by strangers: it's parsed in a document without a window,
// where images don't load and handlers (<img onerror>) don't run
let inertDocument: Document | null = null;
export const inertElement = () => {
  inertDocument ??= document.implementation.createHTMLDocument("");
  return inertDocument.createElement("div");
};

export const textToTaggedWords = (text: string): TTaggedWord[] => {
  const tmpDiv = inertElement();
  tmpDiv.innerHTML = text
    // WebVTT's word times, and its class spans (<c.yellow>, YouTube's timed <c>) as spans that keep their classes for
    // the colors
    .replace(/<(\d+:)?\d+:\d+\.\d+>/g, "")
    .replace(/<c((?:\.[\w-]+)*)(?:[\s.][^>]*)?>/g, (_, classes: string) =>
      classes ? `<span data-vtt-classes="${classes.slice(1).replace(/\./g, " ")}">` : "<span>",
    )
    .replace(/<\/c>/g, "</span>")
    .replace(/[\r\n]+/g, "\r\n ");

  return Array.from(tmpDiv.childNodes).flatMap((item) => nodeWords(item, tmpDiv));
};

export const textToWords = (text: string): string[] => textToTaggedWords(text).map((word) => word.text);
