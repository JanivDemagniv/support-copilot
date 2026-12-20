import { describe, expect, it } from "vitest";
import type { EmbeddedChunk } from "../lib/chunk";
import { cosineSimilarity, rankChunks } from "../lib/vector-store";

const chunk = (id: string, embedding: number[]): EmbeddedChunk => ({
  id,
  docId: id,
  title: id,
  heading: "h",
  text: id,
  embedding,
});

describe("cosineSimilarity", () => {
  it("is 1 for identical directions and 0 for orthogonal vectors", () => {
    expect(cosineSimilarity([1, 2], [2, 4])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it("returns 0 for a zero vector instead of NaN", () => {
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
  });

  it("throws on mismatched sizes", () => {
    expect(() => cosineSimilarity([1], [1, 2])).toThrow();
  });
});

describe("rankChunks", () => {
  const chunks = [chunk("near", [1, 0.1]), chunk("far", [0, 1]), chunk("nearest", [1, 0])];

  it("orders results by similarity and respects topK", () => {
    const results = rankChunks([1, 0], chunks, 2, -1);
    expect(results.map((r) => r.chunk.id)).toEqual(["nearest", "near"]);
  });

  it("drops results under the minimum score", () => {
    const results = rankChunks([1, 0], chunks, 10, 0.5);
    expect(results.map((r) => r.chunk.id)).not.toContain("far");
  });
});
