// Builds data/index.json: reads every article in knowledge/, chunks it,
// embeds each chunk locally and saves the vectors. Run again after editing articles.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chunkMarkdown, textForEmbedding, type Chunk } from "../lib/chunk";
import { embed, EMBEDDING_MODEL } from "../lib/embeddings";
import { INDEX_PATH, type KnowledgeIndex } from "../lib/knowledge-base";

const KNOWLEDGE_DIR = path.join(process.cwd(), "knowledge");
const BATCH_SIZE = 16;

async function main() {
  const files = (await readdir(KNOWLEDGE_DIR)).filter((f) => f.endsWith(".md")).sort();
  const chunks: Chunk[] = [];
  for (const file of files) {
    const markdown = await readFile(path.join(KNOWLEDGE_DIR, file), "utf8");
    const docChunks = chunkMarkdown(path.basename(file, ".md"), markdown);
    chunks.push(...docChunks);
    console.log(`${file}: ${docChunks.length} chunks`);
  }

  console.log(`Embedding ${chunks.length} chunks with ${EMBEDDING_MODEL} (first run downloads the model)...`);
  const embedded: KnowledgeIndex["chunks"] = [];
  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE);
    const vectors = await embed(batch.map(textForEmbedding));
    batch.forEach((chunk, j) => embedded.push({ ...chunk, embedding: vectors[j].map((v) => Number(v.toFixed(6))) }));
  }

  const index: KnowledgeIndex = { model: EMBEDDING_MODEL, createdAt: new Date().toISOString(), chunks: embedded };
  await mkdir(path.dirname(INDEX_PATH), { recursive: true });
  await writeFile(INDEX_PATH, JSON.stringify(index));
  console.log(`Saved ${embedded.length} chunks to ${path.relative(process.cwd(), INDEX_PATH)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
