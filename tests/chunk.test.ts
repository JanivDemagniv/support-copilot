import { describe, expect, it } from "vitest";
import { chunkMarkdown, splitLongText, textForEmbedding } from "../lib/chunk";

const ARTICLE = `# Billing

Intro text before any section.

## Plans

Starter costs $15.

## Invoices

Invoices are issued monthly.
`;

describe("chunkMarkdown", () => {
  it("creates one chunk per section, with the article title", () => {
    const chunks = chunkMarkdown("billing", ARTICLE);
    expect(chunks.map((c) => c.heading)).toEqual(["Overview", "Plans", "Invoices"]);
    expect(chunks.every((c) => c.title === "Billing" && c.docId === "billing")).toBe(true);
    expect(chunks[1].text).toBe("Starter costs $15.");
  });

  it("gives every chunk a unique id", () => {
    const ids = chunkMarkdown("billing", ARTICLE).map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("skips empty sections and handles Windows line endings", () => {
    const chunks = chunkMarkdown("x", "# T\r\n\r\n## Empty\r\n\r\n## Full\r\nBody\r\n");
    expect(chunks).toHaveLength(1);
    expect(chunks[0].heading).toBe("Full");
  });
});

describe("splitLongText", () => {
  it("keeps short text whole", () => {
    expect(splitLongText("short", 100)).toEqual(["short"]);
  });

  it("splits on paragraph boundaries without exceeding the limit", () => {
    const text = ["a".repeat(60), "b".repeat(60), "c".repeat(60)].join("\n\n");
    const parts = splitLongText(text, 130);
    expect(parts).toHaveLength(2);
    expect(parts.every((p) => p.length <= 130)).toBe(true);
    expect(parts.join("\n\n")).toBe(text);
  });
});

describe("textForEmbedding", () => {
  it("prefixes the title and heading", () => {
    const [chunk] = chunkMarkdown("billing", "# Billing\n## Plans\nStarter costs $15.");
    expect(textForEmbedding(chunk)).toBe("Billing - Plans\nStarter costs $15.");
  });
});
