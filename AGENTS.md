<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Recruiting (mock HR ERP)

See `README.md`. Rules this app keeps:

- **Only `src/lib/meridian.ts` talks to Meridian**, server-side — agents as this app's own calling
  system (a key pair: `MERIDIAN_CLIENT_ID` + `MERIDIAN_PRIVATE_KEY`, a 5-minute token signed per call), tables as the shared account. Never call
  Meridian from a client component, and never put the account or a token in the browser.
- **No data of its own.** Requisitions and candidates are Meridian's tables; in-flight run ids are
  kept in the browser (localStorage) only so a reload picks the watch back up.
- **One step = one published agent**, started with that agent's run inputs and shown from what it
  RETURNS (its End card). Outreach takes the candidate ROWS the person ticked.
- Keep it small and readable: short files, Tailwind only, colour means state.
