// Local embeddings with transformers.js: no API key, runs on the CPU.
// The model (~25 MB) downloads once on first use and is cached afterwards.
import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

export const EMBEDDING_MODEL = "Xenova/all-MiniLM-L6-v2";

let extractor: Promise<FeatureExtractionPipeline> | null = null;

function getExtractor(): Promise<FeatureExtractionPipeline> {
  extractor ??= pipeline("feature-extraction", EMBEDDING_MODEL, {
    dtype: "q8",
  }) as Promise<FeatureExtractionPipeline>;
  return extractor;
}

export async function embed(texts: string[]): Promise<number[][]> {
  const ex = await getExtractor();
  const output = await ex(texts, { pooling: "mean", normalize: true });
  return output.tolist() as number[][];
}

export async function embedOne(text: string): Promise<number[]> {
  const [vector] = await embed([text]);
  return vector;
}
