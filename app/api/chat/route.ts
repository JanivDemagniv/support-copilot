import { NextResponse } from "next/server";
import { runAgent, type ChatMessage } from "@/lib/agent";
import { isRetryable, missingKeyMessage } from "@/lib/llm";

export const runtime = "nodejs";

const MAX_MESSAGES = 30;
const MAX_CHARS = 4000;

function isValidHistory(value: unknown): value is ChatMessage[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_MESSAGES &&
    value.every(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0 &&
        m.content.length <= MAX_CHARS,
    ) &&
    value[value.length - 1].role === "user"
  );
}

export async function POST(request: Request) {
  let keyError: string | null;
  try {
    keyError = missingKeyMessage();
  } catch (err) {
    keyError = (err as Error).message;
  }
  if (keyError) return NextResponse.json({ error: keyError }, { status: 500 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages = (body as { messages?: unknown })?.messages;
  if (!isValidHistory(messages)) {
    return NextResponse.json(
      { error: `messages must be 1-${MAX_MESSAGES} non-empty turns ending with a user turn, each up to ${MAX_CHARS} characters.` },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(await runAgent(messages));
  } catch (err) {
    console.error(err);
    if (isRetryable(err)) {
      return NextResponse.json(
        { error: "The AI service is busy right now. Please try again in a minute." },
        { status: 503 },
      );
    }
    const status = (err as { status?: number }).status;
    if (status === 401 || status === 403) {
      return NextResponse.json({ error: "The API key was rejected. Check the key in .env.local." }, { status: 500 });
    }
    return NextResponse.json({ error: (err as Error).message ?? "Something went wrong." }, { status: 500 });
  }
}
