# closecopy

![Next.js](https://img.shields.io/badge/Next.js-16-blue) ![React](https://img.shields.io/badge/React-19-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-4-blue) ![Express](https://img.shields.io/badge/Express-5-blue) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-blue) ![Prisma](https://img.shields.io/badge/Prisma-7-blue)

A source-grounded research and study workspace. Add your own material, ask questions and get answers grounded in it with inline citations, then turn those sources into learning artifacts.

The app has a marketing homepage with an interactive demo (`/`) and the real authenticated application (`/login`, `/register`, `/workspaces`).

## Features

- **Workspaces** — each user gets private workspaces with their own sources, conversations and artifacts.
- **Sources** — paste text or Markdown, upload PDFs, or import websites (Firecrawl) and YouTube transcripts. Sources are chunked and embedded into Pinecone for retrieval.
- **Cited chat** — streaming AI answers over Pinecone-retrieved passages with numbered citations, saved conversation history, optional web search (Tavily), rolling conversation summaries and user memories (Mem0).
- **Learning artifacts** — generate summaries, key takeaways, flashcards, quizzes, mind maps and reports from selected sources. Rendering and Markdown export are available in the UI.
- **Auth** — email/password and Google sign-in via Better Auth with cookie sessions.
- **Plans** — Free, Plus and Pro quotas for workspaces and artifacts, enforced by the API and reflected in the workspace UI.
- **Local-first demo** — the homepage playground is a visual demo that uses bundled sample data and makes no API calls.

## Plans and limits

Every user has a `plan` field on the `user` record: `FREE`, `PLUS`, or `PRO`. New users default to `FREE`.

| Plan | Workspaces per user | Artifacts per workspace | Workspace deletion |
| --- | --- | --- | --- |
| Free | 2 | 3 | No |
| Plus | 10 | 50 | Yes |
| Pro | 30 | 150 | Yes |

- Each artifact type can be created only once per workspace. Duplicate creation returns `409`.
- Artifact quotas are lifetime per workspace. Deleting an artifact does not reset the quota.
- Requests beyond a plan limit return `402` with an upgrade message.
- Workspace deletion is restricted to paid plans. Free users receive `403`.
- Paid plans can be activated with Razorpay Standard Checkout from the pricing section. Successful signature verification updates `user.plan` to `PLUS` or `PRO`.
- For local testing without checkout, you can still set the plan directly in the database:

  ```bash
  psql "$DATABASE_URL" -c "UPDATE \"user\" SET plan = 'PLUS' WHERE email = 'you@example.com';"
  ```

## Architecture

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Base UI/shadcn, TanStack Query, Zustand |
| API | Express 5, Better Auth, Zod validation |
| Data | PostgreSQL via Prisma 7, Pinecone vectors |
| Background jobs | Inngest (source processing, artifact generation, conversation summaries) |
| Integrations | OpenAI (chat + embeddings), Cloudinary (PDF storage), Firecrawl, Tavily, Mem0, Razorpay (checkout) |

Data flow: the frontend calls the Express API; sources are processed asynchronously by Inngest into chunks and vectors; chat queries retrieve relevant chunks from Pinecone and stream an AI SDK message stream back to the client; artifacts are generated as background jobs and stored as structured JSON in Postgres.

## Repository layout

```
closecopy/
├── client/           # Next.js frontend (app router, landing page, workspace UI, browser tests)
│   └── vercel.json   # Vercel config when deploying the frontend on Vercel
├── server/           # Express API, Prisma schema/migrations, Inngest functions, services
└── docker-compose.yml # Local PostgreSQL (pgvector) for development
```

Detailed frontend notes are in [`client/README.md`](client/README.md).

## Prerequisites

- Node.js 20.9+ and npm.
- PostgreSQL database. Use the **direct/unpooled** connection string for hosted Postgres (e.g. Neon); the Neon pooler enforces an empty `search_path` that breaks unqualified queries.
- Pinecone index with `1536` dimensions and cosine similarity.
- OpenAI API key (chat + embeddings).
- Cloudinary credentials for PDF uploads (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
- Optional: Firecrawl (website import), Tavily (web search), Mem0 (user memories).
- Inngest for background jobs: local dev server/Docker, or Inngest Cloud event/signing keys.

## Local development

1. **Install dependencies**

   ```bash
   (cd server && npm install)
   (cd client && npm install)
   ```

2. **Create environment files**

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env.local
   ```

3. **Start local PostgreSQL (optional, via Docker)**

   ```bash
   docker compose up -d
   ```

   This starts `pgvector/pgvector:pg16` on `localhost:5435` (`closecopy` / `postgres` / `postgres`). Set:

   ```env
   DATABASE_URL=postgresql://postgres:postgres@localhost:5435/closecopy
   ```

   You can also use Neon or another Postgres; prefer a direct/unpooled connection string.

4. **Configure server env (`server/.env`)**

   | Variable | Purpose |
   | --- | --- |
   | `DATABASE_URL` | Direct Postgres connection string |
   | `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
   | `BETTER_AUTH_URL` | API origin, default `http://localhost:8080` |
   | `CLIENT_URL` | Frontend origin for CORS, default `http://localhost:3000` |
   | `OPENAI_API_KEY` | Chat + embeddings |
   | `PINECONE_API_KEY`, `PINECONE_INDEX` | Vector index (1536 dims, cosine) |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | PDF uploads |
   | `FIRECRAWL_API_KEY` | Website import (optional) |
   | `TAVILY_API_KEY` | Web search in chat (optional) |
   | `MEM0_API_KEY` | User memories (optional) |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in (optional) |
   | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Server-side Razorpay credentials |
   | `RAZORPAY_CURRENCY` | Checkout currency, default `INR` |
   | `RAZORPAY_*_AMOUNT_PAISE` | Optional monthly/yearly Plus/Pro order amounts |

   The pricing page loads amounts from the public `GET /api/pricing` endpoint, so the displayed INR prices always match the running API's `RAZORPAY_*_AMOUNT_PAISE` values. Amounts are stored in the smallest unit (paise for INR).

   Set `NEXT_RAZORPAY_KEY_ID` in `client/.env.local` to the Razorpay key ID (never the key secret). The client only receives the publishable key ID; signature verification and plan updates happen on the API.

   **Inngest (background jobs)** — required for source processing and artifact generation:
   - **Local Docker dev server (recommended for localhost):**
     ```bash
     docker run -d --name closecopy-inngest --add-host=host.docker.internal:host-gateway \
       -p 8288:8288 -p 8289:8289 inngest/inngest \
       inngest dev --no-discovery -u http://host.docker.internal:8080/api/inngest
     ```
     ```env
     INNGEST_DEV=1
     INNGEST_BASE_URL=http://127.0.0.1:8288
     ```
   - **Or Inngest CLI:** `npm install` in `server/` once to download the CLI binary, then `npm run dev:jobs` with `INNGEST_DEV=1`. The first install downloads a ~100 MB platform binary; `server/.npmrc` allows the required install script on npm versions that block install scripts by default.
   - **Or Inngest Cloud:** set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY`, and make `/api/inngest` publicly reachable for callbacks.

5. **Apply database schema**

   ```bash
   cd server
   npx prisma migrate deploy
   npm run prisma:generate
   ```

6. **Start services**

   ```bash
   # API — http://localhost:8080
   cd server && npm run dev

   # Frontend — http://localhost:3000
   cd client && npm run dev
   ```

   If using local Inngest CLI instead of Docker, also run `cd server && npm run dev:jobs`.

## Useful scripts

Server (`cd server`):

| Script | Purpose |
| --- | --- |
| `npm run dev` | Run the API with watch mode |
| `npm run dev:jobs` | Run the Inngest dev server against `/api/inngest` |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run build` / `npm start` | Compile and run the API |
| `npm run typecheck` | TypeScript check |
| `npm run test:processors` | Test extraction, embedding, retrieval and artifact processing (`-- --vectors-only` for retrieval only) |

Client (`cd client`):

| Script | Purpose |
| --- | --- |
| `npm run dev` / `npm run build` / `npm start` | Develop, build, and serve the frontend |
| `npm run lint` | ESLint |
| `npm run test:smoke` | Browser smoke check (requires Playwright Chromium) |
| `npm run test:auth-workspace` | Auth/workspace smoke check against running servers |
| `npm run test:frontend` | UI checks with synthetic API fixtures |
| `npm run test:e2e` | Live frontend/backend flow using temporary test accounts |

## API overview

All `/api/workspaces/*` and `/api/memories/*` routes require a Better Auth session. Nested workspace routes are scoped to the authenticated user.

| Base path | Method(s) | Description |
| --- | --- | --- |
| `/` | GET | API status JSON |
| `/health` | GET | Health check |
| `/api/keepalive` | GET | Lightweight no-DB ping for uptime schedulers |
| `/api/auth/*` | ALL | Better Auth handlers (email/password, Google, sessions) |
| `/api/create-order` | POST | Create a Razorpay order for a Plus/Pro plan |
| `/api/verify-payment` | POST | Verify the Razorpay signature and activate the plan |
| `/api/workspaces` | GET, POST | List/create workspaces (plan limit) |
| `/api/workspaces/:workspaceId` | GET, PATCH, DELETE | Get/update workspace; delete requires a paid plan |
| `/api/workspaces/:workspaceId/sources` | GET, POST | List sources; create TEXT/MARKDOWN source |
| `/api/workspaces/:workspaceId/sources/upload` | POST | Upload PDF (`multipart/form-data`, field `file`) |
| `/api/workspaces/:workspaceId/sources/import/website` | POST | Import website via Firecrawl |
| `/api/workspaces/:workspaceId/sources/import/youtube` | POST | Import YouTube transcript |
| `/api/workspaces/:workspaceId/sources/bulk-delete` | POST | Bulk delete sources |
| `/api/workspaces/:workspaceId/sources/reprocess` | POST | Reprocess sources |
| `/api/workspaces/:workspaceId/sources/:sourceId` | GET, DELETE | Get/delete source |
| `/api/workspaces/:workspaceId/chat` | POST | Stream AI response (UI message stream); returns `X-Conversation-Id` |
| `/api/workspaces/:workspaceId/conversations` | GET, POST | List/create conversations |
| `/api/workspaces/:workspaceId/conversations/:conversationId/messages` | GET | Get conversation messages |
| `/api/workspaces/:workspaceId/conversations/:conversationId` | DELETE | Delete conversation |
| `/api/workspaces/:workspaceId/artifacts` | GET, POST | List/create learning artifacts (one per type, plan limit) |
| `/api/workspaces/:workspaceId/artifacts/:artifactId` | GET, DELETE | Get/delete artifact |
| `/api/memories` | GET, POST | List/create user memories |
| `/api/memories/:memoryId` | PATCH, DELETE | Update/delete memory |
| `/api/inngest` | GET/POST/PUT | Inngest serve endpoint |

Background functions: `source/created` (extract → chunk → embed/index), `artifact/generate`, `conversation/summarize`.

## Deployment notes

- **Frontend (Vercel)**: set Vercel Root Directory to `client/`. `client/vercel.json` contains the framework config. Set `NEXT_API_URL=https://closecopy-fggd.onrender.com` and `NEXT_SITE_URL=https://closecopy.abhijeetrao.tech`. These are exposed to browser code through `env` in `client/next.config.ts`.
- **Backend (Render)**: this repo's `render.yaml` deploys `server/` as `closecopy-api`. The deployed API origin is `https://closecopy-fggd.onrender.com`. Set `BETTER_AUTH_URL=https://closecopy-fggd.onrender.com` and `CLIENT_URL=https://closecopy.abhijeetrao.tech`. Provide a direct Neon `DATABASE_URL`.
- **Inngest**: for cloud jobs, register `https://closecopy-fggd.onrender.com/api/inngest` and set `INNGEST_EVENT_KEY`/`INNGEST_SIGNING_KEY`. For local processing, Inngest must be able to reach the API.
- **Google OAuth**: add `https://closecopy-fggd.onrender.com/api/auth/callback/google` as an authorized redirect URI.
- **CORS/auth**: set `CLIENT_URL=https://closecopy.abhijeetrao.tech` and `BETTER_AUTH_URL=https://closecopy-fggd.onrender.com`; keep credentials enabled. `CLIENT_URL` is the frontend origin, not the API URL.
- **Keeping the free Render API awake**: Render spins free web services down after ~15 minutes without traffic. `.github/workflows/keepalive.yml` calls `GET /api/keepalive` every 10 minutes on the default branch to prevent that. The endpoint intentionally does not touch the database so it does not consume Neon compute hours. GitHub's scheduler can be delayed and is disabled after 60 days of repository inactivity in public repos; for a stricter guarantee, point an uptime service (UptimeRobot, cron-job.org) at the same URL. A route alone cannot keep itself alive — the schedule must come from outside the server.

## Troubleshooting

- **`tsx: command not found` / Prisma client missing**: run `npm install` in `server/`, then `npm run prisma:generate`.
- **Sources stuck `PENDING`, source upload returns `503`, or a new source appears `FAILED`**: Inngest is not processing. For localhost use Docker/CLI Inngest with `INNGEST_DEV=1` and keep `npm run dev:jobs` running in its own terminal; for cloud, ensure `/api/inngest` is publicly reachable and keys are valid. Chat cannot cite a source until its status is `READY`.
- **PDF upload fails with Cloudinary error**: verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- **Neon DB errors with pooler**: use direct/unpooled connection string.
- **401 on API routes**: expected without Better Auth session; sign in via client.

## Verification

```bash
cd server && npm run typecheck && npm run build
cd client && npm run build
```
