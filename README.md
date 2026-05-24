# GenAI Hands-On — AI Customer Service Chatbot

An AI-powered customer service chatbot for a Swiss plumbing and handyman company. Customers describe their problem in natural language; the system identifies the right service, validates their address, finds an available technician, schedules the appointment in Odoo, generates a PDF confirmation, and sends it by email — all through a guided conversation.

Built as part of the **OST GenAI Course HS25 — Group 7**.

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│              React Client  :5173                │
│  WebSocket (Socket.IO) + REST (Axios)           │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│          NestJS Orchestrator  :3000             │
│                                                 │
│  ChatGateway (WebSocket)                        │
│  └─► ChatService  (pipeline logic)              │
│       ├─► SessionService  (state + history)     │
│       ├─► LlmService      (GPT-4.1 reasoning)   │
│       └─► ToolsService    (HTTP dispatcher)     │
└────────────────────┬────────────────────────────┘
                     │  HTTP POST  /run
       ┌─────────────┼──────────────────────┐
       ▼             ▼                      ▼
  Tool services  Tool services  ...  Tool services
  (Node.js)      (Node.js)           (Python FastAPI)
       │
       ▼
┌──────────────────────────┐
│  PostgreSQL + pgvector   │
│  Business DB  :5433      │
│  Chat DB      :5434      │
└──────────────────────────┘
```

### How it works

GPT-4.1 acts as a **pure reasoning engine** — it never executes actions directly. Every response it produces is strict JSON:

```json
{ "type": "message", "message": "..." }
```
```json
{ "type": "tool_call", "tool": { "name": "...", "arguments": { ... } } }
```

The orchestrator interprets that output and calls the appropriate microservice. This keeps the LLM's role clearly scoped and makes the pipeline deterministic and auditable.

---

## Conversation State Machine

```
WAITING_FOR_PROBLEM
       │  User describes a home-repair issue
       ▼
  determineProblemDetails ──► createServiceOrder
       │
       ▼
WAITING_FOR_CUSTOMER_INFO
       │  User provides name / address / phone / email
       ▼
  validateAddress ──► qualifiedEmployees ──► readCalendar
       │  (finds first available slot)
       ▼
  updateServiceOrder
       │
       ▼
APPOINTMENT_PENDING
       │  User confirms
       ▼
  createEvent ──► generatePDF ──► updateServiceOrder ──► sendEmail
       │
       ▼
APPOINTMENT_CONFIRMED
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 7, Socket.IO client |
| Orchestrator | NestJS 11, TypeScript, Socket.IO, TypeORM, Swagger |
| LLM | OpenAI GPT-4.1 (`openai` SDK) |
| Tool services | Node.js (Express) + Python 3 (FastAPI + Uvicorn) |
| Databases | PostgreSQL 15 + pgvector |
| Calendar | Odoo (via XML-RPC / REST API) |
| Address validation | OpenRouteService (ORS) API |
| Email | Mailtrap SMTP sandbox |
| Container | Docker + Docker Compose |

---

## Services & Ports

| Service | Port | Language | Purpose |
|---|---|---|---|
| `client` | 5173 | React | Chat UI |
| `orchestrator` | 3000 | NestJS | AI pipeline + WebSocket gateway |
| `qualified-employees-tool` | 3001 | Node.js | Fetch senior staff by skill level |
| `read-calendar-tool` | 3002 | Python | Read employee Odoo calendar |
| `create-event-tool` | 3003 | Python | Write appointment to Odoo calendar |
| `determine-problem-details-tool` | 3004 | Node.js | AI-classify problem → service type |
| `get-services-tool` | 3005 | Node.js | Fetch service catalogue from DB |
| `generate-pdf-tool` | 3006 | Node.js | Generate appointment PDF |
| `create-service-order-tool` | 3007 | Node.js | Create service order record |
| `update-service-order-tool` | 3008 | Node.js | Update order status / staff / dates |
| `validate-address-tool` | 3009 | Node.js | Geocode address + compute travel time |
| `get-service-order-tool` | 3010 | Node.js | Fetch service order by ID |
| `junior-employees-tool` | 3011 | Node.js | Fetch junior/trainee staff |
| `send-email-tool` | 3012 | Node.js | Send confirmation email (Mailtrap) |
| `db-business` | 5433 | PostgreSQL | Staff, services, orders |
| `db-chat` | 5434 | PostgreSQL | Chat sessions and messages |

---

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose v2+
- Git

### 1. Clone the repository

```bash
git clone <repo-url>
cd generativeai-hands
```

### 2. Configure environment variables

The `docker-compose.yml` references several external API keys. Before running, replace the placeholder values with your own credentials:

| Variable | Service | Where to get it |
|---|---|---|
| `OPENAI_API_KEY` | orchestrator, determine-problem-details-tool | [platform.openai.com](https://platform.openai.com) |
| `ORS_API_KEY` | validate-address-tool | [openrouteservice.org](https://openrouteservice.org) |
| `ODOO_API_KEY` | read-calendar-tool, create-event-tool | Your Odoo instance → Settings → API Keys |
| `ODOO_API_BASE` | read-calendar-tool, create-event-tool | Your Odoo instance URL |
| `EMAIL_USER` / `EMAIL_PASSWORD` | send-email-tool | [mailtrap.io](https://mailtrap.io) inbox credentials |

> **Tip:** Move secrets to a `.env` file and reference them in `docker-compose.yml` via `${VAR_NAME}` to avoid committing credentials.

### 3. Start all services

```bash
docker compose up --build
```

The first build downloads base images and installs dependencies — this takes a few minutes. Subsequent starts are faster.

### 4. Open the app

Navigate to [http://localhost:5173](http://localhost:5173).

The Swagger API docs for the orchestrator are available at [http://localhost:3000/api](http://localhost:3000/api).

---

## Project Structure

```
.
├── client/                  # React frontend (Vite)
│   └── src/
│       ├── pages/           # ChatPage (main view)
│       ├── components/      # TopBar, Input, Dropdown, Menu
│       └── utils/           # Axios API helpers
│
├── orchestrator/            # NestJS backend
│   └── src/
│       ├── chat/            # WebSocket gateway, REST controller, ChatService
│       ├── session/         # SessionService (conversation state & history)
│       ├── llm/             # LlmService (GPT-4.1 wrapper)
│       ├── tools/           # ToolsService, tool-registry.ts
│       └── database/        # TypeORM module
│
├── tools/                   # Tool microservices (one folder per tool)
│   ├── determineProblemDetails/
│   ├── validateAddress/
│   ├── getServices/
│   ├── createServiceOrder/
│   ├── getServiceOrder/
│   ├── updateServiceOrder/
│   ├── qualifiedEmployees/
│   ├── juniorEmployees/
│   ├── readCalendar/        # Python FastAPI
│   ├── createEvent/         # Python FastAPI
│   ├── generatePDF/
│   └── sendEmail/
│
├── db/
│   ├── initBusiness.sql     # Staff, services, seed data (schema + inserts)
│   └── initChat.sql         # Chats and messages tables
│
└── docker-compose.yml
```

---

## Database Schema

### Business DB (`generativeai-hands-business`)

| Table | Description |
|---|---|
| `staff` | Employees with skill level, type, and priority |
| `skills` | Skill levels (Trainee → Chief Technician, levels 1–10) |
| `service_offer` | Service catalogue with time estimates and urgency |
| `service_orders` | Appointment records (customer info, staff, dates, status) |
| `service_category` | Room/area categories (bathroom, kitchen, basement, etc.) |
| `service_urgency` | SLA tiers from emergency (1 day) to standard (5 days) |

### Chat DB (`generativeai-hands-chat`)

| Table | Description |
|---|---|
| `chats` | Conversation sessions with current state |
| `messages` | All messages (user + assistant + metadata) per chat |

---

## Development

### Running a single service locally

Each tool service can be run independently outside Docker:

```bash
cd tools/getServices
npm install
PORT=3005 DB_HOST=localhost DB_PORT=5433 DB_USER=mambauser DB_PASSWORD=mambapass DB_NAME=generativeai-hands-business npm run dev
```

For Python tools:

```bash
cd tools/readCalendar
pip install -r requirements.txt
uvicorn app.server:app --reload --port 3002
```

### Orchestrator in watch mode

```bash
cd orchestrator
npm install
npm run dev   # starts nest with --watch
```

### Adding a new tool

1. Create a folder under `tools/` with a `src/server.ts` (or `app/server.py`) that exposes `POST /run`.
2. Add its entry to [`orchestrator/src/tools/tool-registry.ts`](orchestrator/src/tools/tool-registry.ts).
3. Add a service block in `docker-compose.yml`.
4. Update the LLM system prompt in [`orchestrator/src/llm/llm.service.ts`](orchestrator/src/llm/llm.service.ts) if the tool is directly callable by the LLM.

---

## Key Design Decisions

**Reasoning-only LLM** — The LLM describes *what* should happen; the orchestrator decides *how*. This prevents hallucinated tool calls from having side effects and keeps the system auditable.

**Microservice tools** — Each tool is a standalone HTTP service. They can be developed, tested, and scaled independently, and swapped without touching the orchestrator.

**State machine over free-form conversation** — Explicit states (`WAITING_FOR_PROBLEM`, `WAITING_FOR_CUSTOMER_INFO`, etc.) constrain the LLM and prevent it from skipping steps or re-triggering actions already completed.

**Scheduling algorithm** — The orchestrator iterates over qualified employees in priority order, reads each calendar from Odoo, and finds the first available time slot that fits within the service's SLA window, respecting work hours (08:00–18:00) and weekends.
