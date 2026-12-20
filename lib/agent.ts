// The support agent: an LLM with three tools, run in a tool-use loop.
// The model decides when to search the knowledge base, when an answer is grounded
// enough to give, and when to hand the case to a human by opening a ticket.
import type OpenAI from "openai";
import { searchKnowledgeBase } from "./knowledge-base";
import { getLlm } from "./llm";
import { CATEGORIES, PRIORITIES, createTicket, getTicket, type Category, type Priority, type Ticket } from "./tickets";

const MAX_TURNS = 6;

const SYSTEM_PROMPT = `You are the support assistant of CloudDial, a cloud phone system for businesses.

How to work:
- For any question about the product, call search_knowledge_base first. The knowledge base is in English, so always write the search query in English, even when the customer writes in another language.
- Answer only from the search results. Cite the results you used with their numbers, like [1] or [2][3]. Never invent features, prices, limits or steps.
- If the results don't answer the question, say so honestly and offer to open a ticket.
- Open a ticket with create_ticket when the customer asks for a human, reports something the knowledge base can't fix, has a billing dispute, or the issue affects many users. Before opening one, make sure you know what happened; ask one short question if a key detail is missing.
- Choose the priority by impact: "urgent" when the business can't make or receive calls at all, "high" when many users or a core feature are affected, "medium" for a single user's problem, "low" for questions and requests.
- When a customer asks about an existing ticket, use get_ticket.
- Never ask for passwords, card numbers or other secrets.
- Reply in the customer's language. Be brief and friendly; use short numbered steps for instructions.`;

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_knowledge_base",
      description:
        "Semantic search over CloudDial's help-center articles. Returns the most relevant passages, each with a citation number. Use an English query.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "What to look for, in English." },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_ticket",
      description:
        "Open a support ticket for the human support team. Use it when the knowledge base can't solve the issue or the customer asks for a person.",
      parameters: {
        type: "object",
        properties: {
          summary: { type: "string", description: "One-line summary of the issue." },
          details: {
            type: "string",
            description: "What the customer reported, what was already tried, and any numbers, times or error messages.",
          },
          category: { type: "string", enum: [...CATEGORIES] },
          priority: { type: "string", enum: [...PRIORITIES] },
          customer_email: { type: "string", description: "The customer's email, if they gave it." },
        },
        required: ["summary", "details", "category", "priority"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_ticket",
      description: "Look up an existing ticket by its id, for example CD-1003.",
      parameters: {
        type: "object",
        properties: { id: { type: "string" } },
        required: ["id"],
      },
    },
  },
];

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface Source {
  n: number;
  docId: string;
  title: string;
  heading: string;
  text: string;
  score: number;
}

export type TraceStep =
  | { type: "search"; query: string; resultCount: number }
  | { type: "ticket_created"; ticket: Ticket }
  | { type: "ticket_lookup"; id: string; found: boolean };

export interface AgentResult {
  answer: string;
  sources: Source[];
  trace: TraceStep[];
}

export async function runAgent(history: ChatMessage[]): Promise<AgentResult> {
  const { client, model } = getLlm();
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content })),
  ];
  const sources: Source[] = [];
  const trace: TraceStep[] = [];

  async function executeTool(name: string, input: Record<string, unknown>): Promise<string> {
    switch (name) {
      case "search_knowledge_base": {
        const query = String(input.query ?? "");
        const results = await searchKnowledgeBase(query);
        trace.push({ type: "search", query, resultCount: results.length });
        if (results.length === 0) return "No relevant articles found.";
        return results
          .map(({ chunk, score }) => {
            // Reuse the citation number if the same passage was already returned.
            let source = sources.find((s) => s.docId === chunk.docId && s.heading === chunk.heading && s.text === chunk.text);
            if (!source) {
              source = { n: sources.length + 1, docId: chunk.docId, title: chunk.title, heading: chunk.heading, text: chunk.text, score };
              sources.push(source);
            }
            return `[${source.n}] ${chunk.title} > ${chunk.heading}\n${chunk.text}`;
          })
          .join("\n\n---\n\n");
      }
      case "create_ticket": {
        const ticket = await createTicket({
          summary: String(input.summary),
          details: String(input.details),
          category: input.category as Category,
          priority: input.priority as Priority,
          customerEmail: input.customer_email ? String(input.customer_email) : undefined,
        });
        trace.push({ type: "ticket_created", ticket });
        return `Ticket ${ticket.id} created with priority ${ticket.priority}. Tell the customer the ticket id.`;
      }
      case "get_ticket": {
        const id = String(input.id ?? "");
        const ticket = await getTicket(id);
        trace.push({ type: "ticket_lookup", id, found: Boolean(ticket) });
        return ticket ? JSON.stringify(ticket) : `No ticket with id ${id}.`;
      }
      default:
        return `Unknown tool: ${name}`;
    }
  }

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await client.chat.completions.create({
      model,
      max_tokens: 1024,
      messages,
      tools,
      tool_choice: "auto",
    });

    const message = response.choices[0]?.message;
    if (!message) throw new Error("The model returned no message.");

    const toolCalls = message.tool_calls ?? [];
    if (toolCalls.length === 0) {
      const answer = (message.content ?? "").trim();
      return { answer, sources: citedSources(answer, sources), trace };
    }

    // Send the assistant turn back unchanged: some providers (Gemini) attach
    // extra fields to tool calls that must be returned on the next request.
    messages.push(message);

    for (const call of toolCalls) {
      if (call.type !== "function") continue;
      let content: string;
      try {
        const input = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
        content = await executeTool(call.function.name, input);
      } catch (err) {
        content = `Tool error: ${(err as Error).message}`;
      }
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }
  }

  return {
    answer: "Sorry, I couldn't finish this one. Please try rephrasing, or ask me to open a ticket.",
    sources,
    trace,
  };
}

// Show only the sources the answer actually cites; fall back to all of them.
function citedSources(answer: string, sources: Source[]): Source[] {
  const cited = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])));
  const filtered = sources.filter((s) => cited.has(s.n));
  return filtered.length > 0 ? filtered : sources;
}
