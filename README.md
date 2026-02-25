# Claude Code Activity Dashboard

A real-time activity monitor for [Claude Code](https://claude.ai/code) that visualises tool calls, agent spawns, token usage, and session events as they happen — powered by Claude Code hooks, Server-Sent Events, React, and Redis.

![Dashboard screenshot showing event feed, usage row and counter cards](https://via.placeholder.com/900x400?text=Claude+Code+Activity+Dashboard)

---

## Features

- **Live event feed** — streams every hook event (PreToolUse, PostToolUse, SubagentStart, Stop, …) with colour-coded cards, icons, mode badges, and human-friendly summaries
- **Filter bar** — slice the feed by Tools · Agents · Prompts · Sessions
- **Counter row** — Total Events · Tool Calls · Agents · Sessions updated in real time
- **Token & cost tracking** — reads `transcript_path` JSONL files locally; no API key needed
  - Input / Output / Cache-write / Cache-read token counts
  - Estimated USD cost using hardcoded public pricing
- **Agents graph** — interactive react-flow canvas showing parent → child session topology with dagre auto-layout
- **Reset** — clears all counters and the event feed without restarting the server
- **Redis-backed counters** — survive backend restarts within the same run; graceful no-op if Redis is unavailable
- **Docker Compose** — one-command production deploy

---

## Prerequisites

| Tool                    | Version                                             |
| ----------------------- | --------------------------------------------------- |
| Node.js                 | 22 +                                                |
| npm                     | 10 +                                                |
| Docker & Docker Compose | any recent version (for production or Redis in dev) |
| curl                    | any (used by the hook script)                       |

---

## Quick Start — Development

### 1. Install dependencies

```bash
# Backend
cd ./backend
bun i

```
and
```bash
# Frontend
cd ./frontend
bun i
```

### 2. Start Redis (optional but recommended)

Redis is used for per-run counter persistence. The dashboard falls back gracefully to in-memory state if Redis is unavailable.

```bash
docker compose up redis -d
```

### 3. Start the backend

```bash
# From the repo root
bun dev

```

The backend listens on **http://localhost:4242**.

### 4. Start the frontend

```bash
# From ./frontend
bun dev
```

Open **http://localhost:5173** — the Vite dev server proxies `/stream`, `/events`, and `/api` to the backend automatically.

---

## Hook Configuration

The dashboard receives events via `dashboard/hook.sh`. Register it in your Claude Code settings so every hook type fires it.

### Global hooks (`~/.claude/settings.json`)

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/absolute/path/to/dashboard/hook.sh" }] }
    ],
    "PostToolUse": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/absolute/path/to/dashboard/hook.sh" }] }
    ],
    "Notification": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/absolute/path/to/dashboard/hook.sh" }] }
    ],
    "Stop": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/absolute/path/to/dashboard/hook.sh" }] }
    ],
    "UserPromptSubmit": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/absolute/path/to/dashboard/hook.sh" }] }
    ],
    "SubagentStart": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/absolute/path/to/dashboard/hook.sh" }] }
    ],
    "SubagentStop": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/absolute/path/to/dashboard/hook.sh" }] }
    ]
  }
}
```

### Per-project hooks (`.claude/settings.json` in your project root)

Same structure as above — project-level hooks are merged with global hooks.

### Custom dashboard URL

By default `hook.sh` posts to `http://localhost:4242/events`. Override with an environment variable:

```bash
export CLAUDE_DASHBOARD_URL=http://my-server:4242/events
```

---

## Production Deploy (Docker)

### 1. Build the frontend

```bash
cd ./frontend
bun build
```

### 2. Start everything with Docker Compose

```bash
bun docker:up
# or directly:
docker compose up --build
```

This starts:
- **Redis** (`redis:7-alpine`) on port 6379
- **Dashboard** (Node + pre-built React) on port **4242**

Open **http://localhost:4242**.

### 3. Stop

```bash
bun docker:down
# or directly:
docker compose down
```

---

## Environment Variables

| Variable    | Default                  | Description                                         |
| ----------- | ------------------------ | --------------------------------------------------- |
| `PORT`      | `4242`                   | Backend HTTP port                                   |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection string; set to empty to disable    |
| `NODE_ENV`  | `development`            | Set to `production` to serve the pre-built frontend |

---

## API Reference

| Method | Path         | Description                                   |
| ------ | ------------ | --------------------------------------------- |
| `POST` | `/events`    | Receive a hook payload (JSON body)            |
| `GET`  | `/stream`    | SSE stream — events, snapshots, token updates |
| `GET`  | `/api/state` | Current snapshot (events + stats) as JSON     |
| `POST` | `/api/reset` | Reset all counters, clear event list          |

### SSE message types

```ts
{ type: 'snapshot', events: Event[], stats: Stats }   // sent on connect
{ type: 'event',    event: Event,    stats: Stats }   // new event
{ type: 'reset',    stats: Stats }                    // after /api/reset
{ type: 'tokens',   tokens: TokenTotals }             // token update
```

---

## Project Structure

```
./
├── backend/
│   ├── server.js          # Express server — events, SSE, Redis, transcript parsing
│   ├── redis.js           # ioredis wrapper with graceful fallback
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── types.ts
│   │   ├── constants.ts   # event colours, icons, filter groups
│   │   ├── hooks/useSSE.ts
│   │   ├── store/dashboardStore.ts
│   │   └── components/
│   │       ├── Header.tsx
│   │       ├── CounterRow.tsx
│   │       ├── UsageRow.tsx
│   │       ├── FilterBar.tsx
│   │       ├── EventFeed.tsx
│   │       ├── EventCard.tsx
│   │       ├── AgentsGraph.tsx
│   │       └── ResetModal.tsx
│   ├── vite.config.ts
│   └── package.json
├── hook.sh                # Claude Code hook script
├── docker-compose.yml
├── Dockerfile.dashboard
└── package.json           # root convenience scripts
```

---

## Tech Stack

| Layer        | Technology                                  |
| ------------ | ------------------------------------------- |
| Frontend     | React 18 + TypeScript + Vite                |
| Styling      | Tailwind CSS v4                             |
| State        | Zustand                                     |
| Icons        | lucide-react                                |
| Agents graph | @xyflow/react + @dagrejs/dagre              |
| Real-time    | Server-Sent Events (built-in `EventSource`) |
| Backend      | Node.js + Express                           |
| Cache        | Redis 7 (ioredis)                           |
| Container    | Docker Compose                              |

---

## Token Usage Tracking

Token data is parsed directly from the `transcript_path` JSONL files that Claude Code includes in every hook payload. No API key or external service is required.

Cost estimates use hardcoded public pricing (USD per 1 M tokens):

| Model family          | Input  | Output | Cache write | Cache read |
| --------------------- | ------ | ------ | ----------- | ---------- |
| claude-opus-4         | $15.00 | $75.00 | $18.75      | $1.50      |
| claude-sonnet-4 / 3.5 | $3.00  | $15.00 | $3.75       | $0.30      |
| claude-haiku-4 / 3.5  | $0.80  | $4.00  | $1.00       | $0.08      |
