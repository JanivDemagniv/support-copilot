// One client for several LLM providers. Gemini, Groq and Anthropic all expose an
// OpenAI-compatible Chat Completions endpoint, so the agent code stays the same and
// switching provider is a matter of environment variables.
import OpenAI from "openai";

export type Provider = "gemini" | "groq" | "anthropic";

interface ProviderConfig {
  baseURL: string;
  keyVar: string;
  defaultModel: string;
  // Tried in order when the main model is overloaded (503) or rate-limited (429).
  fallbackModels: string[];
}

export const PROVIDERS: Record<Provider, ProviderConfig> = {
  // Free tier, no credit card: create a key at https://aistudio.google.com/apikey
  gemini: {
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    keyVar: "GEMINI_API_KEY",
    // Flash-Lite first: fastest, and plenty for support chat. Bigger Flash models as backup.
    defaultModel: "gemini-3.5-flash-lite",
    fallbackModels: ["gemini-3.8-flash", "gemini-3.6-flash"],
  },
  // Free tier, no credit card: create a key at https://console.groq.com/keys
  groq: {
    baseURL: "https://api.groq.com/openai/v1",
    keyVar: "GROQ_API_KEY",
    defaultModel: "llama-3.3-70b-versatile",
    fallbackModels: [],
  },
  // Paid: create a key at https://platform.claude.com
  anthropic: {
    baseURL: "https://api.anthropic.com/v1/",
    keyVar: "ANTHROPIC_API_KEY",
    defaultModel: "claude-haiku-5-5",
    fallbackModels: [],
  },
};

export function getProvider(): Provider {
  const name = (process.env.LLM_PROVIDER ?? "gemini").toLowerCase();
  if (!(name in PROVIDERS)) {
    throw new Error(`Unknown LLM_PROVIDER "${name}". Use one of: ${Object.keys(PROVIDERS).join(", ")}.`);
  }
  return name as Provider;
}

// Returns a readable error message when the key is missing, or null when all is set.
export function missingKeyMessage(): string | null {
  const provider = getProvider();
  const { keyVar } = PROVIDERS[provider];
  return process.env[keyVar] ? null : `${keyVar} is not set. Add it to .env.local (LLM_PROVIDER=${provider}).`;
}

let client: OpenAI | null = null;

function getClient(): OpenAI {
  const config = PROVIDERS[getProvider()];
  // No SDK retries and a short timeout: if a model is slow or busy we move on to the
  // next model instead of keeping the customer waiting.
  client ??= new OpenAI({ apiKey: process.env[config.keyVar], baseURL: config.baseURL, maxRetries: 0, timeout: 20_000 });
  return client;
}

// LLM_MODEL first (or the provider default), then LLM_FALLBACK_MODELS (comma-separated)
// or the provider's built-in fallbacks.
export function modelsToTry(): string[] {
  const config = PROVIDERS[getProvider()];
  const main = process.env.LLM_MODEL || config.defaultModel;
  const fromEnv = (process.env.LLM_FALLBACK_MODELS ?? "").split(",").map((m) => m.trim()).filter(Boolean);
  const fallbacks = fromEnv.length > 0 ? fromEnv : config.fallbackModels;
  return [...new Set([main, ...fallbacks])];
}

const RETRYABLE = new Set([429, 500, 502, 503, 504]);

// Worth trying another model: overload, rate limit, server error, timeout or a dropped connection.
// Not worth it: a bad key or a bad request, which would fail the same way on every model.
export function isRetryable(err: unknown): boolean {
  if (err instanceof OpenAI.APIConnectionError) return true; // includes APIConnectionTimeoutError
  const status = (err as { status?: number })?.status;
  return status !== undefined && RETRYABLE.has(status);
}

// Calls the main model and, if the provider is overloaded or rate-limited,
// the fallback models in turn. Other errors (bad key, bad request) fail at once.
export async function createChatCompletion(
  params: Omit<OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming, "model">,
): Promise<OpenAI.Chat.Completions.ChatCompletion> {
  const models = modelsToTry();
  let lastError: unknown;
  for (const model of models) {
    try {
      const started = Date.now();
      const completion = await getClient().chat.completions.create({ ...params, model });
      console.log(`[llm] ${model} answered in ${Date.now() - started} ms`);
      return completion;
    } catch (err) {
      lastError = err;
      if (!isRetryable(err)) throw err;
      const reason = (err as { status?: number }).status ?? (err as Error).message;
      console.warn(`[llm] ${model} unavailable (${reason}), trying the next model`);
    }
  }
  throw lastError;
}
