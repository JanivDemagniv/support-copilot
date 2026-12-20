import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Support Copilot",
  description: "AI support agent with cited answers and automatic ticket triage",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="logo">☎</span> CloudDial Support Copilot
          </Link>
          <nav>
            <Link href="/">Chat</Link>
            <Link href="/tickets">Tickets</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
