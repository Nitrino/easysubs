import { describe, expect, it, vi } from "vitest";
import { fileColor, inertElement, textToTaggedWords, textToWords } from "./textToWords";

describe("textToWords", () => {
  it("splits text on spaces and keeps punctuation", () => {
    expect(textToWords("Hello there! Are you ready to go?")).toEqual([
      "Hello",
      "there!",
      "Are",
      "you",
      "ready",
      "to",
      "go?",
    ]);
  });

  it("reads the text inside markup", () => {
    expect(textToWords("<i>She always says that.</i>")).toEqual(["She", "always", "says", "that."]);
  });

  it("finds no words in the spaces between tags", () => {
    expect(textToWords("<i>Hi</i> <i>there</i>")).toEqual(["Hi", "there"]);
  });

  it("keeps a line break at the end of the line's last word", () => {
    expect(textToWords("What if we run out of time\nat the station?")).toEqual([
      ...["What", "if", "we", "run", "out", "of", "time\n", "at", "the", "station?"],
    ]);
  });
});

describe("markup of strangers' files", () => {
  it("is read without loading images or running handlers", () => {
    const ran = vi.fn();
    Object.assign(window, { ran });
    const words = textToTaggedWords('<img src="x" onerror="window.ran()"><i>Hi</i> there');

    expect(words).toEqual([
      { text: "Hi", tag: "i" },
      { text: "there", tag: "span" },
    ]);
    expect(inertElement().ownerDocument).not.toBe(document);
    expect(inertElement().ownerDocument.defaultView).toBeNull();
    expect(ran).not.toHaveBeenCalled();
  });
});

describe("colors of the subtitle file", () => {
  it("come from SRT's <font color> for the words inside it", () => {
    expect(textToTaggedWords('<font color="#00ff00">What\'s</font> going on?')).toEqual([
      { text: "What's", tag: "span", color: "#00ff00" },
      { text: "going", tag: "span" },
      { text: "on?", tag: "span" },
    ]);
  });

  it("keep the style tag inside or outside the color", () => {
    expect(textToTaggedWords("<i><font color=yellow>Run</font></i> <font color=#F0F><b>now</b></font>")).toEqual([
      { text: "Run", tag: "i", color: "yellow" },
      { text: "now", tag: "b", color: "#ff00ff" },
    ]);
  });

  it("come from WebVTT's color classes, and YouTube's timed <c> stays plain", () => {
    expect(textToTaggedWords("<c.magenta.bg_black>Look</c> <00:00:01.500><c> out</c>")).toEqual([
      { text: "Look", tag: "span", color: "#ff00ff" },
      { text: "out", tag: "span" },
    ]);
  });

  it("take only what is a color, and not ones too dark to read", () => {
    expect(fileColor("00FF00")).toBe("#00ff00");
    expect(fileColor("Orange")).toBe("orange");
    expect(fileColor("red; background: url(x)")).toBeUndefined();
    expect(fileColor("black")).toBeUndefined();
    expect(fileColor("#101010")).toBeUndefined();
    expect(fileColor(null)).toBeUndefined();
  });
});
