// A tiny file-based ticket store. Good enough for a demo; swap for a database
// (Postgres, Supabase) before running on serverless hosting.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const CATEGORIES = ["billing", "technical", "integrations", "account", "other"] as const;
export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];

export interface Ticket {
  id: string;
  createdAt: string;
  status: "open" | "in_progress" | "resolved";
  summary: string;
  details: string;
  category: Category;
  priority: Priority;
  customerEmail?: string;
}

const TICKETS_PATH = path.join(process.cwd(), "data", "tickets.json");

async function readAll(): Promise<Ticket[]> {
  try {
    return JSON.parse(await readFile(TICKETS_PATH, "utf8")) as Ticket[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

async function writeAll(tickets: Ticket[]): Promise<void> {
  await mkdir(path.dirname(TICKETS_PATH), { recursive: true });
  await writeFile(TICKETS_PATH, JSON.stringify(tickets, null, 2));
}

export async function listTickets(): Promise<Ticket[]> {
  const tickets = await readAll();
  return tickets.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getTicket(id: string): Promise<Ticket | undefined> {
  const tickets = await readAll();
  return tickets.find((t) => t.id.toLowerCase() === id.trim().toLowerCase());
}

export async function createTicket(
  input: Omit<Ticket, "id" | "createdAt" | "status">,
): Promise<Ticket> {
  const tickets = await readAll();
  const ticket: Ticket = {
    ...input,
    id: `CD-${1001 + tickets.length}`,
    createdAt: new Date().toISOString(),
    status: "open",
  };
  tickets.push(ticket);
  await writeAll(tickets);
  return ticket;
}
