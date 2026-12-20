import type { EmbeddedChunk } from "./chunk";

export interface SearchResult {
  chunk: EmbeddedChunk;
  score: number; // cosine similarity, -1..1
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error(`Vector size mismatch: ${a.length} vs ${b.length}`);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Brute-force nearest neighbours. For a knowledge base of a few hundred chunks this
// takes well under a millisecond; a real deployment would move to pgvector or similar.
export function rankChunks(
  queryEmbedding: number[],
  chunks: EmbeddedChunk[],
  topK = 4,
  minScore = 0.25,
): SearchResult[] {
  return chunks
    .map((chunk) => ({ chunk, score: cosineSimilarity(queryEmbedding, chunk.embedding) }))
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
