"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AgentResult, ChatMessage } from "@/lib/agent";

interface UiMessage extends ChatMessage {
  result?: AgentResult;
  error?: boolean;
}

const SUGGESTIONS = [
  "Calls drop after exactly 30 seconds",
  "How do I connect Salesforce?",
  "השיחות לא מועברות לנייד שלי",
  "I was charged twice this month and want a refund",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const next: UiMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const history = next.filter((m) => !m.error).map(({ role, content }) => ({ role, content }));
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      const result = data as AgentResult;
      setMessages([...next, { role: "assistant", content: result.answer, result }]);
    } catch (err) {
      setMessages([...next, { role: "assistant", content: (err as Error).message, error: true }]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <div className="chat">
      {messages.length === 0 && (
        <div className="empty">
          <h1>How can we help?</h1>
          <p>Ask about CloudDial. Answers come from the help center with citations, and the agent opens a ticket when a human is needed.</p>
          <div className="suggestions">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => void send(s)} dir="auto">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`message ${m.role}${m.error ? " error" : ""}`}>
            <div className="bubble" dir="auto">
              {m.role === "assistant" ? renderBold(m.content) : m.content}
            </div>
            {m.result && <AgentDetails result={m.result} />}
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="bubble typing">Searching the help center…</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your issue…"
          dir="auto"
          maxLength={4000}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

// The model writes **bold** for menu paths and ticket ids; show it as bold text.
// Splitting into React nodes (instead of injecting HTML) keeps the output safe.
function renderBold(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  );
}

function AgentDetails({ result }: { result: AgentResult }) {
  return (
    <div className="details">
      {result.trace.length > 0 && (
        <ul className="trace">
          {result.trace.map((step, i) => (
            <li key={i}>
              {step.type === "search" && (
                <>🔎 Searched “{step.query}” · {step.resultCount} results</>
              )}
              {step.type === "ticket_created" && (
                <>
                  🎫 Opened ticket <strong>{step.ticket.id}</strong> · {step.ticket.category} ·{" "}
                  <span className={`priority ${step.ticket.priority}`}>{step.ticket.priority}</span>
                </>
              )}
              {step.type === "ticket_lookup" && (
                <>📋 Looked up {step.id} · {step.found ? "found" : "not found"}</>
              )}
            </li>
          ))}
        </ul>
      )}
      {result.sources.length > 0 && (
        <div className="sources">
          {result.sources.map((s) => (
            <details key={s.n}>
              <summary>
                [{s.n}] {s.title} › {s.heading} <span className="score">{(s.score * 100).toFixed(0)}% match</span>
              </summary>
              <p>{s.text}</p>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
