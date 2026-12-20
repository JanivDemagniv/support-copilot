// Retrieval evaluation: does the search find the right article for real questions?
// Reports hit@1, hit@3 and MRR (mean reciprocal rank). No API key needed.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { embedOne } from "../lib/embeddings";
import { loadIndex } from "../lib/knowledge-base";
import { rankChunks } from "../lib/vector-store";

interface EvalCase {
  question: string;
  expectedDoc: string;
}

async function main() {
  const cases = JSON.parse(
    await readFile(path.join(process.cwd(), "evals", "retrieval.json"), "utf8"),
  ) as EvalCase[];
  const index = await loadIndex();

  let hit1 = 0;
  let hit3 = 0;
  let reciprocalRankSum = 0;
  const misses: string[] = [];

  for (const c of cases) {
    const results = rankChunks(await embedOne(c.question), index.chunks, 10, -1);
    // Rank by document: the position of the first chunk from the expected article.
    const docsInOrder = [...new Set(results.map((r) => r.chunk.docId))];
    const rank = docsInOrder.indexOf(c.expectedDoc) + 1; // 0 = not found
    if (rank === 1) hit1++;
    if (rank >= 1 && rank <= 3) hit3++;
    if (rank > 0) reciprocalRankSum += 1 / rank;
    if (rank !== 1) misses.push(`  rank ${rank || "-"}  ${c.question}  (expected ${c.expectedDoc}, got ${docsInOrder[0]})`);
  }

  const n = cases.length;
  const pct = (x: number) => `${((x / n) * 100).toFixed(0)}%`;
  console.log(`Questions: ${n}`);
  console.log(`hit@1: ${pct(hit1)}   hit@3: ${pct(hit3)}   MRR: ${(reciprocalRankSum / n).toFixed(3)}`);
  if (misses.length) console.log(`\nNot ranked first:\n${misses.join("\n")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
