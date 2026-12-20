// One client for several LLM providers. Gemini, Groq and Anthropic all expose an
// OpenAI-compatible Chat Completions endpoint, so the agent code stays the same and
// switching provider is a matter of environment variables.
import OpenAI from "openai";

export type Provider = "gemini" | "groq" | "anthropic";

interface ProviderConfig {
  baseURL: string;
  keyVar: string;
  defaultModel: string;
}

export const PROVIDERS: Record<Provider, ProviderConfig> = {
  // Free tier, no credit card: create a key at https://aistudio.google.com/apikey
  gemini: {
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    keyVar: "GEMINI_API_KEY",
    defaultModel: "gemini-3.8-flash",
  },
  // Free tier, no credit card: create a key at https://console.groq.com/keys
  groq: {
    baseURL: "https://api.groq.com/openai/v1",
    keyVar: "GROQ_API_KEY",
    defaultModel: "llama-3.3-70b-versatile",
  },
  // Paid: create a key at https://platform.claude.com
  anthropic: {
    baseURL: "https://api.anthropic.com/v1/",
    keyVar: "ANTHROPIC_API_KEY",
    defaultModel: "claude-haiku-5-5",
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

export function getLlm(): { client: OpenAI; model: string } {
  const config = PROVIDERS[getProvider()];
  client ??= new OpenAI({ apiKey: process.env[config.keyVar], baseURL: config.baseURL });
  return { client, model: process.env.LLM_MODEL || config.defaultModel };
}
