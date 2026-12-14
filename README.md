<p align="center"><img src="apps/client/public/logo-mark.svg" width="72" alt="SkillBridge logo"></p>

<h1 align="center">SkillBridge</h1>
<p align="center"><b>Your Experience Is Someone Else's Future.</b><br>
A community platform for exchanging skills, preserving professional experience, mentorship across generations and solving real problems together — built as a service-oriented system.</p>

---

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

## Quick start (local development)

Requirements: **Node.js 22.12+**, **MongoDB** (local or Atlas) and **Redis** (optional but needed for events).

```bash
npm install
```

```bash
docker run -d -p 27017:27017 mongo:8 && docker run -d -p 6379:6379 redis:7
```

```bash
npm run dev
```

`npm run dev` starts all 13 apps with Turborepo (the 11 services, the gateway and the web app). Every app works with its defaults; copy `.env.example` to `.env` inside an app to change them (for example `MONGODB_URI` for MongoDB Atlas, or `ANTHROPIC_API_KEY` in `apps/services/ai-service`).

Then load the demo community and run the end-to-end checks:

```bash
npm run seed
```

```bash
npm run test:smoke
```

Open **http://localhost:3000**. Demo accounts (password `SkillBridge2026!`): `mahmoud@skillbridge.dev` (retired engineer, mentor), `laila@skillbridge.dev` (student, reverse mentor), `hana@skillbridge.dev` (graduate), `omar@skillbridge.dev` (bakery owner), `admin@skillbridge.dev` (administrator).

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
