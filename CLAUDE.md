# Support Copilot

Next.js 15 (App Router) + TypeScript (strict). AI support agent: RAG over `knowledge/*.md` + LLM tool use via an OpenAI-compatible client (`lib/llm.ts`: Gemini default, Groq, Anthropic).

- Agent loop and tools: `lib/agent.ts`. Retrieval: `lib/chunk.ts`, `lib/embeddings.ts`, `lib/vector-store.ts`, `lib/knowledge-base.ts`. Tickets: `lib/tickets.ts`.
- After editing anything in `knowledge/`, run `npm run ingest`, then `npm run eval` and compare hit@1 / MRR with the previous run.
- Before committing: `npm run typecheck && npm test`.
- Keep `lib/chunk.ts` and `lib/vector-store.ts` free of I/O so they stay unit-testable.
- Never commit `.env.local` or `data/tickets.json`.
