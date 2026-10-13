import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = { title: "Recruiting", description: "Job requisitions and hiring." };

// Starting an agent answers only when it finishes or first waits for an approval, so a server
// action can take minutes. On Vercel that is the function's time limit; elsewhere it is ignored.
export const maxDuration = 300;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <header className="sticky top-0 z-10 border-b border-line bg-card">
          <div className="mx-auto flex h-12 max-w-6xl items-center gap-3 px-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-sm font-semibold text-white">R</span>
              <span className="text-[15px] font-semibold">Recruiting</span>
            </Link>
            <span className="ml-auto flex items-center gap-2 text-sm text-muted">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">HR</span>
              HR Executive
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
