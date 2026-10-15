# Recruiting — a mock HR ERP over Meridian

Where an HR executive works a job requisition from start to finish. Each step runs one of
Meridian's published HR agents and shows what it returned:

1. **Job description** — *JD Generator* writes it; the hiring manager approves it in Meridian.
2. **Find candidates** — *Candidate Sourcing* finds people matching the approved JD.
3. **Score candidates** — *Candidate Scoring* rates each one against the requisition.
4. **Interviews** — tick candidates; *Candidate Outreach* drafts each message, a person approves
   it in Meridian, and the interview invite goes out.

When a step waits for an approval it says so, links to Meridian's Approvals, and carries on by
itself once someone approves. Requisitions and candidates are Meridian's own `Requisitions` and
`Candidates` tables — this app keeps no data of its own.

## Run it

```bash
cp .env.example .env.local     # then fill in the shared ERP account
npm install
npm run dev                    # http://localhost:3005
```

## Configuration — one address

| Variable | What |
|---|---|
| `MERIDIAN_URL` | the Meridian console this app calls (server-side only). Locally `http://localhost:3001`; in production its public https URL |
| `MERIDIAN_PUBLIC_URL` | where a person's browser opens Meridian's Approvals (usually the same) |
| `MERIDIAN_KEY` | this app's own key, from an agent's **Invoke** page in Meridian (Add a system → "HR ERP", then allow it on each agent). Every run is recorded as started by HR ERP |
| `MERIDIAN_EMAIL` / `MERIDIAN_PASSWORD` | the shared ERP account — a Meridian login, for TABLES only (a key does not open them) |

Moving to production is changing `MERIDIAN_URL` and `MERIDIAN_PUBLIC_URL`. The account must
exist on that installation (`make add-user` there).

## Deploy (Vercel)

A demo, so the smallest host that runs Next.js: import this repo into Vercel (framework
auto-detected, no build settings), add the variables above — both URLs set to the Meridian
console's public https address, e.g. `https://meridian.southindia.cloudapp.azure.com` — and
deploy. Every push to `main` redeploys. Nothing is added to Meridian's own servers except the
shared account and this app's calling system (`MERIDIAN_KEY`, from the Invoke page of the
installation it calls — ⚠️ that installation must have Invoke before this app is pushed). Agent
runs can take minutes, so the functions are allowed 300 s (`maxDuration` in `src/app/layout.tsx`).

## How it talks to Meridian

Only `src/lib/meridian.ts` does, from the server — the browser never sees the key, the account or a token.

| Call | Meridian route |
|---|---|
| sign in (cached until near expiry) | `POST /api/auth/token` |
| read / save rows | `GET` · `PUT /api/create/tables/{table}/rows` |
| the table's columns and choices | `GET /api/create/tables` |
| start an agent | `POST /api/agents/{agent}/runs` `{inputs, run_id}` → `{activity_id, status, returns?}` — the run is `{agent}-{run_id}`, chosen here, so it is watched while this is still open |
| how a run is going, and what it returned | `GET /api/agents/{agent}/runs/{id}` → `{status, returns, waiting[]}` |

## Layout

```
src/lib/meridian.ts          the Meridian client (server-only)
src/app/actions.ts           saving a requisition, reading candidates (server actions)
src/app/api/runs/            start a run and read one — routes, not actions: Next.js runs a page's
                             actions one at a time, and a start can be open for minutes
src/app/page.tsx             job requisitions
src/app/requisitions/new     a new requisition
src/app/requisitions/[id]    one requisition: details + the hiring flow
src/components/use-step.ts   one step's run: start, watch from the first second (through approvals,
                             past a failed check, at once on returning to the tab), remember on reload
src/components/steps/        the four steps
```
