import { readFile } from "node:fs/promises";
import path from "node:path";
import type { EmbeddedChunk } from "./chunk";
import { embedOne, EMBEDDING_MODEL } from "./embeddings";
import { rankChunks, type SearchResult } from "./vector-store";

export const INDEX_PATH = path.join(process.cwd(), "data", "index.json");

export interface KnowledgeIndex {
  model: string;
  createdAt: string;
  chunks: EmbeddedChunk[];
}

let cached: Promise<KnowledgeIndex> | null = null;

export function loadIndex(): Promise<KnowledgeIndex> {
  if (cached) return cached;
  const loading = readFile(INDEX_PATH, "utf8")
    .then((raw) => {
      const index = JSON.parse(raw) as KnowledgeIndex;
      if (index.model !== EMBEDDING_MODEL) {
        throw new Error(
          `The index was built with ${index.model}, but the app uses ${EMBEDDING_MODEL}. Run "npm run ingest".`,
        );
      }
      return index;
    })
    .catch((err: NodeJS.ErrnoException) => {
      cached = null;
      if (err.code === "ENOENT") {
        throw new Error('No knowledge index found. Run "npm run ingest" first.');
      }
      throw err;
    });
  cached = loading;
  return loading;
}

export async function searchKnowledgeBase(query: string, topK = 4): Promise<SearchResult[]> {
  const [index, queryEmbedding] = await Promise.all([loadIndex(), embedOne(query)]);
  return rankChunks(queryEmbedding, index.chunks, topK);
}
