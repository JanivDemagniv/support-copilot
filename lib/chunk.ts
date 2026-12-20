// Splits knowledge-base articles into chunks that fit an embedding model well.
// Strategy: one chunk per "## " section; long sections are split further on
// paragraph boundaries so no chunk is much longer than MAX_CHARS.

export interface Chunk {
  id: string; // e.g. "billing#2"
  docId: string; // file name without extension, e.g. "billing"
  title: string; // the article's "# " title
  heading: string; // the section's "## " heading
  text: string; // the section body
}

export interface EmbeddedChunk extends Chunk {
  embedding: number[];
}

export const MAX_CHARS = 1200;

export function chunkMarkdown(docId: string, markdown: string): Chunk[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const titleLine = lines.find((l) => l.startsWith("# "));
  const title = titleLine ? titleLine.slice(2).trim() : docId;

  const sections: { heading: string; body: string[] }[] = [];
  let current: { heading: string; body: string[] } | null = null;

  for (const line of lines) {
    if (line.startsWith("# ")) continue;
    if (line.startsWith("## ")) {
      current = { heading: line.slice(3).trim(), body: [] };
      sections.push(current);
      continue;
    }
    if (!current) {
      // Text before the first "## " belongs to an "Overview" section.
      current = { heading: "Overview", body: [] };
      sections.push(current);
    }
    current.body.push(line);
  }

  const chunks: Chunk[] = [];
  for (const section of sections) {
    const body = section.body.join("\n").trim();
    if (!body) continue;
    for (const part of splitLongText(body, MAX_CHARS)) {
      chunks.push({
        id: `${docId}#${chunks.length + 1}`,
        docId,
        title,
        heading: section.heading,
        text: part,
      });
    }
  }
  return chunks;
}

// Splits on blank lines and packs paragraphs into parts of at most maxChars.
// A single paragraph longer than maxChars is kept whole rather than cut mid-sentence.
export function splitLongText(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  const paragraphs = text.split(/\n\s*\n/);
  const parts: string[] = [];
  let buffer = "";
  for (const p of paragraphs) {
    const candidate = buffer ? `${buffer}\n\n${p}` : p;
    if (candidate.length > maxChars && buffer) {
      parts.push(buffer);
      buffer = p;
    } else {
      buffer = candidate;
    }
  }
  if (buffer) parts.push(buffer);
  return parts;
}

// The text that gets embedded: title and heading add context to short sections.
export function textForEmbedding(chunk: Chunk): string {
  return `${chunk.title} - ${chunk.heading}\n${chunk.text}`;
}
