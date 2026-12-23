<p align="center"><img src="apps/client/public/logo-mark.svg" width="72" alt="SkillBridge logo"></p>

<h1 align="center">SkillBridge</h1>
<p align="center"><b>Your Experience Is Someone Else's Future.</b><br>
A community platform for exchanging skills, preserving professional experience, mentorship across generations and solving real problems together — built as a service-oriented system.</p>

---

| | Link |
|---|---|
| **Live web app (Vercel)** | https://skillbridge-1237-web.vercel.app |
| **API Gateway health (Vercel)** | https://skillbridge-1237-gateway.vercel.app/health |
| **GitHub repository** | https://github.com/amryasser017/service-project |
| **Team** | Amr Yasser 242537 · Shady Hany 245331 · Ahmed Alaa 212553 |
| **Documentation (one per member)** | [`docs/cs425/`](docs/cs425/README.md) |


## What it is

SkillBridge lets people **teach what they know and learn what they need** without money changing hands. Members exchange skills directly or with **Skill Credits** (earned by teaching and helping, never bought), publish their **experience** as structured stories and case studies (with video, audio or documents), ask the community about **real problems**, find **mentors** in both directions (traditional and reverse mentorship), join **learning communities** and **chat in real time**.

| Module | What members can do |
|---|---|
| Skill exchange & credits | List skills offered/wanted, get smart matches, request direct swaps or credit sessions, escrowed credits, confirmations, disputes, reviews |
| Experience Legacy | Publish experiences and case studies, attach media, like/save/comment, discover by field, tag and popularity |
| Problems | Publish problems, threaded answers, related experiences found automatically, accept a solution (helper earns a credit) |
| Mentorship | Mentor profiles, traditional & reverse mentorship requests, sessions, feedback and ratings |
| Communities | Groups with discussions, resources, projects and group sessions with RSVP |
| Real-time | Private live chat (typing, presence, read receipts) and live notifications over Socket.IO |
| AI (optional) | Organise an experience, understand a problem, learning path — with a hard $ budget and offline fallback |
| Administration | Analytics, service health, users, reports, content moderation, disputes, credit ledger, categories |

## Architecture in one picture

![SkillBridge architecture](docs/diagrams/architecture.png)

* **Browser → API Gateway only** (REST + Socket.IO on `:4000`). The gateway verifies JWTs, routes to services over **HTTP, TCP and gRPC**, composes responses and pushes live events.
* **11 independent NestJS services**, each with **its own MongoDB database**, its own port, `.env` and build.
* **Redis broker** for asynchronous domain events (`user.registered`, `exchange.completed`, `problem.solved`, `notification.created` …).
* **Turborepo** monorepo with two shared packages: `@skillbridge/contracts` (message patterns, events, `.proto`) and `@skillbridge/service-kit`.

The full technical documentation is in **[docs/DOCUMENTATION.md](docs/DOCUMENTATION.md)** (architecture, every service, API reference, events, data, security, AI cost design, testing, deployment).

## Run it

**Online (no setup):** https://skillbridge-1237-web.vercel.app · health of every service: https://skillbridge-1237-gateway.vercel.app/health

### Run locally, step by step

**Requirements:** Node.js 22.12+ and Docker Desktop (it runs MongoDB and Redis for you).

**1. Get the code** — unzip the submission ZIP, or clone the repository, and open a terminal in the project folder.

**2. Environment files** — the submission ZIP already contains a `.env` in every app (local development values only).
If you cloned from GitHub instead, create them from the examples (PowerShell on Windows):

```powershell
Get-ChildItem -Recurse -Filter .env.example -Exclude node_modules | ForEach-Object { Copy-Item $_.FullName ($_.FullName -replace '\.example$','') }
```

macOS / Linux:

```bash
for f in $(find . -name .env.example -not -path "*/node_modules/*"); do cp "$f" "${f%.example}"; done
```

**3. Start MongoDB and Redis** (once; Docker Desktop must be running):

```bash
docker run -d --name sb-mongo -p 27017:27017 mongo:8
```

```bash
docker run -d --name sb-redis -p 6379:6379 redis:7
```

Next time, start them again with `docker start sb-mongo sb-redis`.

**4. Install the dependencies:**

```bash
npm install
```

**5. Start everything** — the 11 services, the API Gateway (:4000) and the web app (:3000):

```bash
npm run dev
```

Wait until the terminal shows the services as ready (about 30 s). Check http://localhost:4000/health — every service should be `up`.

**6. Load the demo data** — in a second terminal, in the same folder:

```bash
npm run seed
```

**7. Open the app:** http://localhost:3000. Demo accounts (password `SkillBridge2026!`): `laila@skillbridge.dev` (student, reverse mentor), `ahmed@skillbridge.dev` (learner), `mahmoud@skillbridge.dev` (retired engineer, mentor), `hana@skillbridge.dev` (graduate), `omar@skillbridge.dev` (bakery owner), `admin@skillbridge.dev` (administrator).

**8. (Optional) Automated checks** — 23 end-to-end checks through the gateway:

```bash
npm run test:smoke
```

**Try the real-time features:** sign in as `laila@…` in one browser and as `ahmed@…` in a private window.
Chat between them (**long polling**), request an exchange (Laila gets a live **SSE** notification), then accept it as Laila
(Ahmed's exchange page updates by **short polling** within 4 s). Public pages for each rendering method: http://localhost:3000/explore

**Troubleshooting**

| Problem | Fix |
|---|---|
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running: `docker start sb-mongo` |
| Events/notifications missing | Redis is not running on 6379: `docker start sb-redis` |
| `port … already in use` | Another copy is running; close it, or restart the terminal |
| Too many login attempts (429) | Raise `RATE_LIMIT_AUTH_PER_MIN` in `apps/api-gateway/.env` |
| AI shows "offline suggestions" | Normal without a key; set `ANTHROPIC_API_KEY` in `apps/services/ai-service/.env` to enable it |

To use MongoDB Atlas instead of Docker, set `MONGODB_URI` in each service's `.env`.

## Run everything with Docker

```bash
cp .env.example .env
```

```bash
docker compose up --build
```

Only the web app (`:3000`) and the gateway (`:4000`) are published; services talk on the private Docker network.

## Repository layout

```
apps/
  client/                 Next.js 16 web app (design system, all pages)
  api-gateway/            NestJS API Gateway (REST, Socket.IO, JWT, composition)
  services/
    auth-service/         HTTP  :4101  identity, passwords, JWT, roles
    profile-service/      TCP   :4102  profiles, skills, mentors, matching, categories
    exchange-service/     TCP   :4103  skill exchanges lifecycle, disputes, reviews
    wallet-service/       TCP   :4104  credits, escrow holds, ledger  (+ gRPC :5104)
    knowledge-service/    HTTP  :4105  experiences, problems, responses, reports
    mentorship-service/   TCP   :4106  mentorships, sessions, feedback
    community-service/    TCP   :4107  groups, posts, group sessions
    messaging-service/    TCP   :4108  conversations and messages
    notification-service/ TCP   :4109  event-driven notifications
    ai-service/           HTTP  :4110  Claude API with budget guard + offline fallback
    media-service/        HTTP  :4111  uploads and range streaming
packages/
  contracts/              shared contracts: TCP patterns, event names, wallet.proto
  service-kit/            bootstrap, MongoDB, error mapping, event bus, JWT
docs/                     documentation and diagrams
infra/                    Dockerfiles
scripts/                  seed, smoke test, diagram generators
```

## Diagrams

| | |
|---|---|
| [Architecture](docs/diagrams/architecture.png) | [Complete use case diagram](docs/diagrams/use-case-overview.png) |
| [Use cases: skill exchange](docs/diagrams/use-case-skill-exchange.png) | [Use cases: Experience Legacy](docs/diagrams/use-case-experience-legacy.png) |
| [Use cases: problems](docs/diagrams/use-case-problems.png) | [Use cases: mentorship](docs/diagrams/use-case-mentorship.png) |
| [Use cases: communities & real time](docs/diagrams/use-case-communities-communication.png) | [Use cases: administration](docs/diagrams/use-case-administration.png) |
| [Sequence: credit session](docs/diagrams/sequence-credit-exchange.png) | [Sequence: live message](docs/diagrams/sequence-live-message.png) |

Diagrams are generated by `scripts/diagrams/*.py`, which refuse to write a diagram if any two lines cross.

---
<p align="center"><i>Knowledge grows when it moves.</i></p>
