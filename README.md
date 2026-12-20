# Support Copilot

An AI support agent for a fictional cloud phone company, **CloudDial**. It answers customer questions from a help center with cited sources, and when the help center can't solve the problem it opens a triaged ticket for the human team.

Built with Next.js, TypeScript and LLM tool use. The model is pluggable: Gemini or Groq (both have free tiers) or Claude, switched with one environment variable. Retrieval runs on local embeddings, so no extra key is needed for search.

> I spent 6+ years in technical support, 1.5 of them as a team lead. This project is the tool I wished my team had: one that answers the repetitive questions with sources, and hands everything else to people with the details already collected.

## What it does

- **Cited answers (RAG):** help-center articles are chunked, embedded and searched semantically. The model answers only from the passages it retrieved and cites them as `[1]`, `[2]`; the UI shows each cited passage.
- **An agent, not a single prompt:** the model decides in a tool-use loop when to search, when it has enough to answer, and when to escalate. Tools: `search_knowledge_base`, `create_ticket`, `get_ticket`.
- **Ticket triage:** escalations get a category (billing, technical, integrations, account, other) and a priority from the impact on the business. A `/tickets` page shows the queue.
- **Any language in, English search:** customers can write in Hebrew or any other language; the agent searches the English knowledge base in English and answers in the customer's language.
- **Measured retrieval:** `npm run eval` scores the search on 18 labelled questions (hit@1, hit@3, MRR), so changes to chunking or models are judged by numbers, not by feel.
- **Guardrails:** input validation on the API, a cap on agent turns, tool errors returned to the model instead of crashing, and a system prompt that refuses to invent features or ask for secrets.

## How it works

```
Customer message
      │
      ▼
 LLM (tool-use loop, up to 6 turns)
      │  search_knowledge_base("calls drop after 30 seconds")
      ▼
 Local embedding (all-MiniLM-L6-v2) ──► cosine search over data/index.json ──► top passages, numbered
      │
      ├─ enough information ──► answer with citations [1][2]
      └─ not solvable / needs a human ──► create_ticket(category, priority) ──► data/tickets.json
```

| Part | File |
|---|---|
| Agent loop, tools, system prompt | `lib/agent.ts` |
| Provider switch (Gemini / Groq / Claude) | `lib/llm.ts` |
| Chunking by section | `lib/chunk.ts` |
| Embeddings (transformers.js) | `lib/embeddings.ts` |
| Vector search | `lib/vector-store.ts`, `lib/knowledge-base.ts` |
| Ticket store | `lib/tickets.ts` |
| Index builder / retrieval eval | `scripts/ingest.ts`, `scripts/eval.ts` |
| Chat UI / tickets page / API | `app/page.tsx`, `app/tickets/page.tsx`, `app/api/chat/route.ts` |

## Run it

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local      # then add a free Gemini key (aistudio.google.com/apikey)
npm run ingest                  # builds the search index (first run downloads a ~25 MB model)
npm run dev                     # http://localhost:3000
```

Other commands:

```bash
npm test          # unit tests (chunking, vector search)
npm run eval      # retrieval quality
npm run typecheck
```

Try these in the chat: "Calls drop after exactly 30 seconds", "השיחות לא מועברות לנייד שלי", "I was charged twice and want a refund" (opens a billing ticket), then "What's the status of CD-1001?".

## Design decisions

- **Local embeddings instead of an embeddings API:** no second key, no cost, and the index for a few dozen articles builds in seconds. The trade-off is CPU load and a native dependency, which is why the app targets a Node server rather than serverless functions.
- **Brute-force search instead of a vector database:** a help center has hundreds of chunks, not millions; a linear scan takes well under a millisecond. `rankChunks` is a single function to replace with pgvector when that changes.
- **Chunk by section:** help articles are already organized by `##` headings, which match how people ask questions. Each chunk is embedded with its article title and heading for context.
- **One OpenAI-compatible client for every provider:** Gemini, Groq and Anthropic all offer an OpenAI-compatible endpoint, so the agent loop is written once and the provider is chosen with `LLM_PROVIDER`. Gemini Flash is the default: fast, cheap and free to start.

## Next steps

- Hybrid search (BM25 + embeddings) for exact terms like error codes.
- An answer-quality eval: check that every claim in an answer is supported by a cited passage.
- Streaming responses.
- Postgres/pgvector storage and deployment.

The knowledge base is invented for this demo; CloudDial is not a real company.
