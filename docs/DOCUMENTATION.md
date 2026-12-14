# SkillBridge — Technical Documentation

> **Your Experience Is Someone Else's Future.**
> A service-oriented platform for skill exchange, experience preservation, mentorship across generations and community problem solving.

| | |
|---|---|
| Course | CS425 — Service-Oriented Computing |
| Stack | NestJS 12 (ESM) microservices · Next.js 16 · MongoDB · Redis · Socket.IO · gRPC · Turborepo |
| Repository layout | `apps/client`, `apps/api-gateway`, `apps/services/*`, `packages/*` |
| Short guide | [README.md](../README.md) |

## Contents

1. [Product overview](#1-product-overview)
2. [Analysis, assumptions and decisions](#2-analysis-assumptions-and-decisions)
3. [Architecture](#3-architecture)
4. [Service catalogue](#4-service-catalogue)
5. [Communication: which method, where and why](#5-communication-which-method-where-and-why)
6. [The API Gateway](#6-the-api-gateway)
7. [Domain events (message broker)](#7-domain-events-message-broker)
8. [Data ownership and models](#8-data-ownership-and-models)
9. [Skill Credits: integrity by design](#9-skill-credits-integrity-by-design)
10. [Real-time communication](#10-real-time-communication)
11. [AI: simple, useful and cost-conscious](#11-ai-simple-useful-and-cost-conscious)
12. [Security](#12-security)
13. [Use cases](#13-use-cases)
14. [Key flows (sequence diagrams)](#14-key-flows-sequence-diagrams)
15. [Frontend and design system](#15-frontend-and-design-system)
16. [API reference](#16-api-reference)
17. [Testing and quality](#17-testing-and-quality)
18. [Running, configuration and deployment](#18-running-configuration-and-deployment)
19. [How the project applies the course material](#19-how-the-project-applies-the-course-material)
20. [Limitations and future work](#20-limitations-and-future-work)

---

## 1. Product overview

People spend years building skills, solving real problems and learning from mistakes, but most of that knowledge is never written down and disappears when they change jobs or retire. At the same time, many people who want to learn cannot afford courses. SkillBridge addresses both problems in one community where everyone is both a teacher and a learner.

### 1.1 Principles

| Principle | How the product implements it |
|---|---|
| Knowledge should never be lost | **Experience Legacy**: structured experiences and case studies (situation, challenge, approach, lessons, advice) with optional video, audio, images and PDFs. |
| Skills can be exchanged, not just purchased | **Direct swaps** and **Skill Credits** earned by teaching or helping. Credits cannot be bought. |
| Learn from every generation | Career stage on every profile, **traditional and reverse mentorship**, cross-generation bonus in matching. |
| Experience is more valuable when shared | Problems automatically surface related experiences; helpers can link their experience to an answer. |
| Collaboration creates better knowledge | Problems with threaded answers and accepted solutions, communities with discussions, resources and group sessions. |

### 1.2 Users and roles

Roles are not fixed: any member can be learner, teacher, mentor, mentee and author at the same time. Two technical roles exist: `user` and `admin`. Visitors (guests) can browse public content.

### 1.3 Modules

| Module | Main capabilities | Owning service(s) |
|---|---|---|
| A — Skill exchange | Skills offered/wanted, explore, matching, direct swaps, credit sessions, confirmations, disputes, reviews | profile, exchange, wallet |
| Skill Credits | Welcome credits, escrow, transfer, refunds, contribution credits, ledger, admin adjustments | wallet |
| B — Experience Legacy | Publish, attach media, explore by field/tag/popularity, like, save, comment | knowledge, media |
| C — Problems | Publish, threaded responses, related experiences, follow, accept solution | knowledge (+ wallet reward) |
| D — Mentorship | Mentor profiles, requests (traditional/reverse), sessions, feedback, ratings | profile, mentorship |
| E — Communities | Groups, membership, discussions, resources, projects, group sessions with RSVP | community |
| F — Real-time | Private chat, typing indicator, presence, read receipts, live notifications | gateway (Socket.IO), messaging, notification |
| AI | Experience organisation, problem understanding, learning path, match explanation | ai |
| Administration | Analytics, health, users, reports, moderation, disputes, ledger, categories | gateway composition over all services |

---

## 2. Analysis, assumptions and decisions

The brief asked for an analysis before implementation. This section records it.

### 2.1 Inputs studied

* **Product brief** (SkillBridge master brief): modules A–F, AI constraints, design expectations, phases.
* **Course material**: lectures 1–6 and 10 (SOA, contemporary SOA, SOA evolution, XML/XSD, WSDL/SOAP, REST) and labs 1, 5, 6, 7, 8 and 9 (NestJS, independent services with an API Gateway, service communication with HTTP/TCP/WebSocket/SSE/webhooks/gRPC/brokers, deployment, Turborepo monorepo).
* **Repository**: empty at the start (new branch).

### 2.2 Architecture source

A separate architecture document/image was announced but had not been received when implementation started. The architecture therefore follows the reference architecture taught in the labs, which is also what the brief describes (service boundaries, gateway, database ownership):

* Week 6: one NestJS app per capability, each with its own port, `.env` and **database per service**, and an **API Gateway** as the only address the browser knows; CORS only at the gateway.
* Week 7: mixing transports behind the gateway (HTTP for some services, **TCP message patterns** for others, **gRPC** with a `.proto` contract), **Socket.IO** chat hosted in the gateway, **Redis broker** with `emit()`/`@EventPattern`, errors over TCP as `{ statusCode, message }` mapped back to HTTP.
* Week 8 (deployment): bind `0.0.0.0`, read `PORT` from the environment, `FRONTEND_ORIGIN` list for CORS, NestJS 12 as native **ESM**, deploy each folder independently, never keep data in memory.
* Week 9: **Turborepo** monorepo with npm workspaces and a root `turbo dev`.
* Next lab announced on the slides: **JWT login at the API Gateway** — implemented.

If the separate architecture diagram introduces different boundaries, the design is easy to adapt: services only share contracts from `packages/contracts`.

### 2.3 Key decisions

| Decision | Reason |
|---|---|
| 11 services split by business capability (not by technical layer) | High cohesion, loose coupling; each module of the brief maps to one owner. |
| Mixed transports | Demonstrates each method where it fits: HTTP for public-style REST resources (auth, knowledge, ai, media), TCP for internal high-frequency calls, gRPC for a typed read contract, Redis for events, WebSocket for live features. |
| Authentication once, at the gateway | Services trust the verified actor that the gateway forwards; HTTP services additionally require an internal token so nobody can call them directly with a forged identity. |
| Event-driven side effects | Registration, notifications, ratings, rewards and statistics react to events; the request path stays short and services stay decoupled. |
| Credits as a separate wallet service with escrow | The only owner of balances; atomic conditional updates, append-only ledger, idempotency keys. |
| AI behind its own service with a dollar budget | Cost control in one place; the platform keeps working without AI. |
| MongoDB native driver (as in the labs) | Simple, explicit queries; each service opens its own connection to its own database. |

### 2.4 Ambiguities and how they were resolved

| Ambiguity | Resolution |
|---|---|
| Fair start for new members without credits | 3 starter credits on registration, plus direct swaps that need no credits, plus contribution credits for accepted answers. |
| Credit price of a session | 1 credit per started hour (30–60 min = 1, 90–120 min = 2). Simple and shown in the UI. |
| When are credits paid? | Only when **both** participants confirm. Cancel/decline refunds; a dispute keeps credits reserved until an administrator decides. |
| What does AI do with media? | Nothing. Media is stored and streamed as-is; no transcription (explicit cost constraint). |
| Who can see what | Content is public to browse; actions require an account; admin actions require the admin role (gateway + service). |
| Admin accounts | Emails listed in `ADMIN_EMAILS` become admins at registration; admins can promote others. |

### 2.5 Risks identified

| Risk | Mitigation |
|---|---|
| Partial failures between services | Timeouts on every call (5–8 s), 503 mapping, `soft()` composition returns partial pages, compensation in exchange creation. |
| Double spending / duplicate requests | Conditional `$inc` updates, unique idempotency keys, duplicate-open-request check. |
| Broker unavailable | `emit()` is fire-and-forget with a warning; business actions still succeed. |
| AI cost overrun | Worst-case cost checked before each call, per-user daily limit, cache, offline fallback. |
| Forged identities on internal ports | Internal token for HTTP services; TCP ports are private in Docker. |

---

## 3. Architecture

![Architecture](diagrams/architecture.png)

### 3.1 Layers

1. **Presentation** — `apps/client` (Next.js). Talks only to `NEXT_PUBLIC_API_URL` (the gateway).
2. **Entry / integration** — `apps/api-gateway`. REST + Socket.IO, authentication, routing, composition, rate limiting, health, broker subscriber for live push.
3. **Business services** — 11 NestJS apps in `apps/services/*`, each a separate process with its own database.
4. **Infrastructure** — MongoDB (one database per service), Redis (events), file storage (media).

### 3.2 Monorepo

* **Turborepo + npm workspaces** (`package.json`, `turbo.json`). `npm run dev` runs every app; `dev` depends on `^build` so shared packages compile first.
* **`@skillbridge/contracts`** — the shared *contract*: service registry and ports, TCP message patterns, event names and payload types, and `proto/wallet.proto`. Renaming a pattern is a breaking change and is visible in one place.
* **`@skillbridge/service-kit`** — shared plumbing only (no business logic): `bootstrapService()` (hybrid HTTP/TCP/Redis app, `0.0.0.0`, `PORT`), `DatabaseModule`, `ServiceErrorFilter`, `EventBus`, `rpc()` helper, JWT sign/verify, `InternalOnlyGuard`, validation with zod.

### 3.3 Service independence

Each service can be built, configured, started, stopped and deployed on its own (own `package.json`, `tsconfig.json`, `nest-cli.json`, `.env.example`, Docker image). No service imports another service's code or opens another service's database. When a service is down, only the features that need it fail (the gateway answers 503 and composed pages degrade gracefully).

---

## 4. Service catalogue

| Service | Transport · port | Database | Responsibility | Calls | Publishes | Subscribes |
|---|---|---|---|---|---|---|
| api-gateway | HTTP + Socket.IO :4000 | — | Single entry point, JWT, routing, composition, live push | all | — | `notification.created`, `wallet.credited`, `exchange.accepted` |
| auth-service | HTTP :4101 | auth_db | Accounts, scrypt password hashing, JWT issuing, roles, suspension | — | `user.registered`, `user.updated` | — |
| profile-service | TCP :4102 | profile_db | Profiles, skills offered/wanted, mentor profiles, categories, deterministic matching, directory | — | — | `user.registered`, `user.updated`, `exchange.completed`, `exchange.resolved`, `mentorship.feedback` |
| exchange-service | TCP :4103 | exchange_db | Exchange lifecycle (pending → accepted → completed / declined / cancelled / disputed → resolved), reviews | profile (TCP), wallet (TCP) | `exchange.*` | — |
| wallet-service | TCP :4104 + gRPC :5104 | wallet_db | Balances, escrow holds, append-only ledger, idempotency, admin adjustments | — | `wallet.credited` | `user.registered`, `problem.solved` |
| knowledge-service | HTTP :4105 | knowledge_db | Experiences, case studies, problems, threaded responses, saves, reports, moderation | — | `experience.*`, `problem.*` | — |
| mentorship-service | TCP :4106 | mentorship_db | Mentorship requests, sessions, feedback | profile (TCP) | `mentorship.*` | — |
| community-service | TCP :4107 | community_db | Groups, membership, posts, replies, group sessions, RSVP | — | `community.*` | — |
| messaging-service | TCP :4108 | messaging_db | Conversations (direct / exchange / mentorship), messages, unread counts, idempotent send | — | — | — |
| notification-service | TCP :4109 + Redis | notification_db | Turns domain events into notifications (with de-duplication, 180-day TTL) | — | `notification.created` | all domain events |
| ai-service | HTTP :4110 | ai_db | Claude API calls, budget guard, cache, usage ledger, offline fallback | Claude API | — | — |
| media-service | HTTP :4111 | media_db + files | Upload (streamed, type/size checked) and range streaming | — | — | — |

### 4.1 TCP message patterns (contract)

Defined in `packages/contracts/src/patterns.ts`. Every payload carries the verified `actor` (`{ id, role, name }`) when the call is on behalf of a member.

| Service | Patterns |
|---|---|
| profile | `profile.me`, `profile.get`, `profile.batch`, `profile.update`, `profile.skill.add/update/remove`, `profile.skills.search`, `profile.directory`, `profile.matches`, `profile.mentors`, `profile.mentor.update`, `profile.categories`, `profile.category.create/delete`, `profile.stats`, `profile.health` |
| wallet | `wallet.get`, `wallet.transactions`, `wallet.hold`, `wallet.capture`, `wallet.release`, `wallet.admin.adjust`, `wallet.admin.ledger`, `wallet.stats`, `wallet.health` |
| exchange | `exchange.create/list/get/respond/cancel/confirm/dispute/review`, `exchange.admin.resolve`, `exchange.admin.list`, `exchange.stats`, `exchange.health` |
| mentorship | `mentorship.request/list/get/respond/end`, `mentorship.session.schedule/update/feedback`, `mentorship.mentor.reviews`, `mentorship.stats`, `mentorship.health` |
| community | `community.groups.list/get/create/update/remove/join/leave/mine`, `community.posts.list/create/reply/rsvp/remove`, `community.stats`, `community.health` |
| messaging | `messaging.conversations/open/get/messages/send/read/unread`, `messaging.health` |
| notification | `notification.list/read/readAll/unread`, `notification.health` |

### 4.2 gRPC contract

```proto
service WalletService { rpc GetBalance (BalanceRequest) returns (Balance); }
message BalanceRequest { string userId = 1; }
message Balance { string userId = 1; int32 balance = 2; int32 held = 3; int32 earned = 4; int32 spent = 5; }
```

The gateway exposes it as `GET /wallet/balance` and uses it in `GET /auth/me` and the health check.

### 4.3 Errors across transports

* HTTP services throw `ServiceError(status, message)` → JSON `{ statusCode, message }`.
* TCP services throw the same error; the shared `ServiceErrorFilter` sends `{ statusCode, message }` over TCP; `rpc()` turns it back into the same status at the caller; network failures and timeouts become **503**, gateway HTTP timeouts **504**, invalid downstream JSON **502** (as in Week 6/7).

---

## 5. Communication: which method, where and why

| Method (Week 7) | Where in SkillBridge | Why this method |
|---|---|---|
| **HTTP / REST** | Browser → gateway; gateway → auth, knowledge, ai, media | Resource-oriented, cacheable, easy to test; media needs streaming and range requests. |
| **TCP message patterns** | Gateway → profile, exchange, wallet, mentorship, community, messaging, notification; exchange → profile & wallet; mentorship → profile | Internal, frequent request–response calls between services we control; connection reuse, low overhead; no HTTP surface to expose. |
| **gRPC** | Gateway → wallet `GetBalance` | Typed contract-first call (`wallet.proto`) for a read used on every page header. |
| **WebSocket (Socket.IO)** | Browser ↔ gateway: chat, typing, presence, read receipts, notifications, wallet updates | Two-way, instant, one connection per tab. |
| **Message broker (Redis)** | All domain events | Publish now, react later; publishers do not know subscribers; survives a subscriber being down. |
| **SSE / webhooks** | Not needed | Every push need is covered by the Socket.IO connection that is already open; no third party calls us. Both remain easy additions (e.g. a payment-style webhook if credits were ever purchasable — deliberately not the case). |

The rule of thumb from the lab was followed: *start with HTTP, switch only when there is a reason* — every non-HTTP link above has one.

---

## 6. The API Gateway

`apps/api-gateway` is the only process the browser talks to.

* **Routing** — `GatewayService.http()` forwards to REST services with internal headers; `GatewayService.tcp()` sends message patterns; `GatewayService.balance()` calls gRPC. Controllers never know transports.
* **Authentication** — a global `JwtGuard` verifies HS256 tokens issued by auth-service. `@Public()` marks public routes (the actor is still attached when a token is present); `@AdminOnly()` marks admin routes.
* **API composition** — the gateway assembles views from several services so the browser makes one request: `/dashboard` (8 services), `/auth/me` (auth + profile + gRPC wallet), `/profiles/:id` (profile + knowledge + mentorship), `/problems/:id` (problem + responses + related experiences + people), `/ai/problem-assist` (AI + knowledge search), `/admin/overview` (8 services). Services return only user IDs; the gateway resolves people in **one** `profile.batch` call.
* **Graceful degradation** — `soft()` replaces a failed optional part with a fallback, so a page still renders if, for example, notifications are down.
* **Cross-cutting concerns** — CORS for the listed origins only, request logging with request id and timing, fixed-window rate limiting on login/register and AI routes, 1 MB JSON limit, `trust proxy`, no `x-powered-by`.
* **Realtime** — `RealtimeGateway` (Socket.IO) authenticates the handshake with the same JWT and keeps presence.
* **Broker subscriber** — `EventsBridge` listens to Redis and pushes `notification`, `wallet:update`, `exchange:update` to the right user room.
* **Health** — `GET /health` checks every service over the transport it really uses (TCP, HTTP and gRPC) with latency.

---

## 7. Domain events (message broker)

Published with `EventBus.publish()` (`emit`, fire-and-forget, 3 s timeout, warning if Redis is down). Consumed with `@EventPattern`.

| Event | Publisher | Subscribers and reaction |
|---|---|---|
| `user.registered` | auth | profile (create profile), wallet (3 welcome credits, idempotent), notification (welcome) |
| `user.updated` | auth | profile (rename) |
| `exchange.requested / accepted / declined / cancelled / disputed` | exchange | notification (tell the other person); gateway (accepted → live refresh) |
| `exchange.completed` | exchange | profile (sessions taught/learned), notification (both) |
| `exchange.resolved` | exchange | profile (counts if the teacher was paid), notification |
| `wallet.credited` | wallet | notification (credits earned), gateway (live balance) |
| `mentorship.requested / responded / session.scheduled` | mentorship | notification |
| `mentorship.feedback` | mentorship | profile (mentor rating), notification |
| `problem.responded` | knowledge | notification (followers) |
| `problem.solved` | knowledge | wallet (+1 contribution credit, idempotent), notification (helper) |
| `experience.liked` | knowledge | notification (author) |
| `community.joined / posted` | community | notification (owner / members for group sessions) |
| `notification.created` | notification | gateway → Socket.IO push to the user's tabs |

Handlers are idempotent where it matters (welcome credits and contribution credits use unique idempotency keys; notifications use de-duplication keys), so a redelivered event never credits twice.

---

## 8. Data ownership and models

Each service selects its own database with `MONGODB_DB_NAME` (`auth_db`, `profile_db`, …). They may live on the same MongoDB/Atlas cluster, but no service reads another's database. Public identifiers are short prefixed IDs (`usr_…`, `exc_…`, `txn_…`); MongoDB's internal `_id` is hidden from every response.

| Database | Collections (main fields) |
|---|---|
| auth_db | `accounts` (id, email unique, name, passwordHash, role, status, createdAt, lastLoginAt) |
| profile_db | `profiles` (userId, headline, bio, careerStage, yearsExperience, fields, languages, skillsOffered[], skillsWanted[], mentor{…, rating}, stats), `categories` |
| exchange_db | `exchanges` (type credit/direct, status, requesterId, providerId, skill, returnSkill, credits, holdId, confirmations, reviews[], dispute, timeline[]) |
| wallet_db | `accounts` (userId, balance, held, earned, spent), `transactions` (append-only, idempotencyKey unique), `holds` (held/captured/released, idempotencyKey unique) |
| knowledge_db | `experiences` (text index), `problems` (text index), `responses` (threaded via parentId), `saves`, `reports` |
| mentorship_db | `mentorships`, `sessions` (feedback[]) |
| community_db | `groups` (slug unique, members[]), `posts` (replies[], attendees[]) |
| messaging_db | `conversations` (key unique: one per pair or per exchange/mentorship, unread per user), `messages` (clientId unique per sender) |
| notification_db | `notifications` (dedupeKey unique, TTL 180 days) |
| ai_db | `cache` (TTL 30 days), `usage` (tokens and cost per call) |
| media_db | `files` (owner, type, kind, size) + files on disk / volume |

Indexes are created by each service at start-up (`DatabaseModule.forRoot({ setup })`).

---

## 9. Skill Credits: integrity by design

The wallet is the single owner of balances. Nobody, including the frontend, can set a balance.

1. **Escrow** — booking a credit session calls `wallet.hold`: an atomic conditional update `balance ≥ amount → balance −= amount, held += amount`. Insufficient credits → 409, and exchange-service deletes the pending exchange (compensation).
2. **Settlement** — when both participants confirm, `wallet.capture` moves held credits to the teacher. Declines and cancellations call `wallet.release`. Disputes keep credits held until an administrator chooses refund or pay.
3. **Idempotency** — every hold has a unique key (`exchange-hold:<exchangeId>`); a retried request returns the existing hold instead of charging twice. Capture/release only transition holds in state `held`; repeating them returns the same result.
4. **Traceability** — every movement appends a ledger entry with type (`welcome`, `hold`, `settled`, `earn`, `refund`, `contribution`, `admin_adjustment`), signed amount, balance after, description and reference; admins can browse the full ledger.
5. **Fair start** — 3 welcome credits; direct swaps need no credits; accepted answers to problems earn a contribution credit (author cannot accept their own answer).
6. **Admin adjustments** — limited to ±50, require a reason, cannot make a balance negative, and are recorded with the administrator's id.

*Note:* MongoDB multi-document transactions require a replica set; the design deliberately uses single-document atomic updates plus idempotent ledger keys so it is correct on a standalone server too.

---

## 10. Real-time communication

* **Connection** — the browser opens one Socket.IO connection to the gateway with `auth: { token }`. Unauthenticated sockets are disconnected. Each socket joins `user:<id>`.
* **Messages** — `message:send` → gateway → `messaging.send` (TCP, persisted first) → `message:new` to every participant's user room → acknowledgement to the sender. Messages carry a `clientId` so a resend never duplicates; the UI shows the message optimistically and replaces it on acknowledgement. If the socket is down, the REST fallback `POST /conversations/:id/messages` still delivers live.
* **Typing and read receipts** — `typing` and `conversation:read` are broadcast to the conversation room except the sender (the "is typing…" exercise from the lab, implemented).
* **Presence** — the gateway counts open tabs per user and emits `presence` events; conversation lists show who is online.
* **Notifications** — notification-service stores a notification and publishes `notification.created`; the gateway pushes it to the user's tabs, the bell counter increments and a toast appears.
* **Context chats** — each exchange and mentorship has its own conversation (unique key `exchange:<id>` / `mentorship:<id>`).

---

## 11. AI: simple, useful and cost-conscious

AI is an optional enhancement isolated in **ai-service**, called through the gateway only when a member presses an *Assist* button. Browsing never triggers AI.

| Feature | Endpoint | What the AI returns | Deterministic part (free) |
|---|---|---|---|
| Experience organisation | `POST /ai/experience-assist` | title, summary, category, tags, five sections | Author reviews and edits everything; nothing is published automatically |
| Problem understanding | `POST /ai/problem-assist` | category, keywords, fields, improved title/description, clarifying questions — never a solution | Related experiences via MongoDB text search (also live while typing, without AI) |
| Learning path | `POST /ai/learning-path` | 4–6 skills with reasons and levels | Links straight into skill search |
| Match explanation | `POST /ai/match-explain` | two-sentence summary and first-session ideas | Matching itself is a transparent deterministic score in profile-service |

**Cost controls** (budget of about $2):

* Official Anthropic TypeScript SDK, server-side only; the key lives in `ANTHROPIC_API_KEY` of ai-service and never reaches the browser or Git.
* Short focused prompts, `effort: "low"`, structured JSON output validated against a schema (`messages.parse` + zod).
* **Worst-case check before every call**: spent + (estimated input + full `max_tokens`) × price ≤ `AI_BUDGET_USD` (default 1.8). Measured token usage of each call is recorded in `ai_db.usage`.
* Per-user daily limit (`AI_DAILY_LIMIT_PER_USER`, default 8), gateway rate limit (12/min), 30-day cache keyed by a hash of task + model + input, one SDK retry.
* **Offline fallback**: no key, budget used up, daily limit, refusal, timeout or any error → deterministic suggestions (keyword extraction, category dictionary, paragraph structuring, learning graph). Responses say which source was used (`ai`, `cache`, `offline`), and the UI labels it.
* Model is configurable (`AI_MODEL`, default `claude-opus-5-5`; prices configurable with `AI_INPUT_USD_PER_MTOK` / `AI_OUTPUT_USD_PER_MTOK`). A cheaper model such as `claude-haiku-5-5` would make the same budget last much longer; that is a deployment choice.
* The admin console shows spent / remaining budget and cost per task.

---

## 12. Security

| Area | Measure |
|---|---|
| Passwords | scrypt with random salt (Node.js crypto), timing-safe comparison; same error for unknown email and wrong password |
| Sessions | HS256 JWT (7 days default) signed by auth-service, verified only at the gateway; expired/invalid tokens → 401 and the client signs out |
| Authorisation | Gateway guard + `@AdminOnly()`; services re-check ownership and roles (defence in depth): only participants see an exchange or conversation, only authors edit content, only teachers accept, only problem authors accept solutions |
| Internal trust | HTTP services require `x-internal-token` (timing-safe) in addition to the forwarded identity; TCP services are not published outside the private network |
| Input validation | Every service validates its own input with zod schemas (lengths, enums, formats); server-side validation is authoritative |
| Injection | Search strings are regex-escaped; MongoDB queries are built from validated values; React escapes all rendered text |
| Uploads | Allow-listed MIME types, per-kind size limits enforced while streaming, sanitised file names, files served with explicit content type |
| Abuse | Rate limits on login/register and AI; duplicate request guards; reporting and moderation tools; suspended accounts cannot sign in |
| Secrets | Only `.env.example` files are committed; `.gitignore` excludes `.env` |
| CORS | Enabled only on the gateway for the origins in `FRONTEND_ORIGIN` |

---

## 13. Use cases

All use-case diagrams are generated by `scripts/diagrams/usecases.py`. The generator refuses to write a diagram if any two lines cross or if a line passes through a use case it does not belong to.

### 13.1 Complete use case diagram

![Complete use case diagram](diagrams/use-case-overview.png)

### 13.2 Per module

| Skill exchange and credits | Experience Legacy |
|---|---|
| ![](diagrams/use-case-skill-exchange.png) | ![](diagrams/use-case-experience-legacy.png) |
| **Problems** | **Mentorship** |
| ![](diagrams/use-case-problems.png) | ![](diagrams/use-case-mentorship.png) |
| **Communities and real-time communication** | **Administration** |
| ![](diagrams/use-case-communities-communication.png) | ![](diagrams/use-case-administration.png) |

### 13.3 Main use case descriptions

**UC-1 Request a credit session**
*Actor:* Member (learner). *Precondition:* signed in, teacher offers the skill, learner has enough credits.
1. Learner opens a skill or a match and chooses *Request* → *Use credits*, length, format, time and message.
2. Gateway verifies the JWT and calls `exchange.create` (TCP).
3. exchange-service checks the skill with profile-service and that no open request exists, stores the exchange and asks wallet-service to **hold** the credits.
4. `exchange.requested` is published; the teacher receives a live notification.
*Alternatives:* not enough credits → 409 and nothing is stored; wallet unavailable → 503 and the exchange is removed.

**UC-2 Confirm a session and transfer credits**
*Actors:* both participants. Each presses *The session took place*. On the second confirmation exchange-service calls `wallet.capture`; status becomes *completed*; `exchange.completed` updates profile statistics and notifies both. Reviews open.

**UC-3 Publish an experience (with optional AI organisation)**
*Actor:* Member. The author fills the structured form or pastes a story into the assistant, reviews the suggestion, edits, attaches media and publishes. Related experiences appear for future problems through full-text search.

**UC-4 Publish a problem and accept a solution**
*Actors:* Member (asker), Members (helpers). Related experiences are shown while typing. Helpers answer (solution / experience / question) and reply in threads; followers are notified. The asker accepts one answer; the helper earns a contribution credit.

**UC-5 Reverse mentorship**
*Actors:* experienced Member (mentee), younger Member (mentor). The mentor enables mentorship with direction *reverse*. The mentee requests mentorship; the mentor accepts; sessions are scheduled with an agenda and meeting link; after each completed session feedback updates the mentor rating.

**UC-6 Resolve a dispute** — *Actor:* Administrator. Opens *Disputes*, reads both sides, chooses *refund learner* or *pay teacher* with a note; wallet settles the hold and both members are notified.

---

## 14. Key flows (sequence diagrams)

![Credit session sequence](diagrams/sequence-credit-exchange.png)

![Live message sequence](diagrams/sequence-live-message.png)

---

## 15. Frontend and design system

### 15.1 Identity

* **Logo** — two arches over a shared horizon: a large teal arch and a smaller amber arch (two generations, one bridge) with a point of light above (knowledge crossing it). Files: `apps/client/public/logo-mark.svg`, `apps/client/components/logo.tsx`, favicon `app/icon.svg`.
* **Colour** — deep teal for trust and growth (`brand-50 … brand-900`, primary `#12584e`), legacy amber for experience and warmth (`legacy-50 … legacy-700`), a warm paper background (`#f7f6f2`) instead of cold grey so the product feels like a library rather than a dashboard. Text colours meet WCAG AA contrast.
* **Typography** — *Newsreader* (serif) for headings and long-form reading, *Inter* for interface text, *JetBrains Mono* for small labels and numbers.
* **Motion** — short fade/pop transitions (150–450 ms), hover elevation on cards, and `prefers-reduced-motion` disables animation.

The design direction was produced with the UI/UX Pro Max skill (community/knowledge SaaS, minimal Swiss style, 4.5:1 contrast, SVG icons, visible focus states) and then given its own warmer identity.

### 15.2 Components (`apps/client/components`)

`ui.tsx` (Button, Field, Input, Textarea, Select, TagInput, Avatar with presence, Badge, Card, PageHeader, EmptyState, ErrorState, Skeletons, Stars, Tabs, Modal with focus handling, Stat), `shell.tsx` (sidebar navigation, mobile drawer, top bar with live status, credits and notification bell), `marketing.tsx`, `cards.tsx`, `skill-forms.tsx`, `experience-form.tsx`, `media.tsx`, `ai.tsx`, `report.tsx`, `providers.tsx` (auth, Socket.IO realtime context, toasts).

### 15.3 Pages

Public: landing, about, how it works, login, register, explore skills, people, mentors, Experience Legacy, experience detail, problems, problem detail, communities, community detail, public profiles.
Members: onboarding, dashboard, profile & skills (with mentor settings), exchanges and exchange detail, credits wallet, publish/edit experience, publish problem, mentorship and mentorship detail, messages, notifications, settings.
Administrators: console with overview (statistics, service health, AI budget, generations), users, reports, content, disputes, credit ledger and skill categories.

Every data view has loading skeletons, empty states with a next step and error states with retry. Layouts are responsive from 375 px to wide screens; forms have visible labels, inline errors and keyboard support.

---

## 16. API reference

All routes are served by the API Gateway on `:4000`. *Member* routes need `Authorization: Bearer <token>`. Errors are JSON `{ statusCode, message }`.

| Method | Path | Access | Served by |
|---|---|---|---|
| GET | `/admin/overview` | admin | several (composition) |
| GET | `/admin/users` | admin | several (composition) |
| PATCH | `/admin/users/:id` | admin | several (composition) |
| GET | `/admin/reports` | admin | several (composition) |
| PATCH | `/admin/reports/:id` | admin | several (composition) |
| GET | `/admin/content` | admin | several (composition) |
| PATCH | `/admin/content/:type/:id` | admin | several (composition) |
| GET | `/admin/exchanges` | admin | several (composition) |
| POST | `/admin/exchanges/:id/resolve` | admin | several (composition) |
| GET | `/admin/ledger` | admin | several (composition) |
| POST | `/admin/wallet/adjust` | admin | several (composition) |
| POST | `/admin/categories` | admin | several (composition) |
| DELETE | `/admin/categories/:id` | admin | several (composition) |
| DELETE | `/admin/communities/:id` | admin | several (composition) |
| POST | `/auth/register` | public | auth-service (HTTP) |
| POST | `/auth/login` | public | auth-service (HTTP) |
| GET | `/auth/me` | member | auth-service (HTTP) |
| PATCH | `/auth/me` | member | auth-service (HTTP) |
| POST | `/auth/me/password` | member | auth-service (HTTP) |
| GET | `/communities` | public | community-service (TCP) |
| GET | `/communities/mine` | member | community-service (TCP) |
| GET | `/communities/:idOrSlug` | public | community-service (TCP) |
| POST | `/communities` | member | community-service (TCP) |
| PATCH | `/communities/:id` | member | community-service (TCP) |
| DELETE | `/communities/:id` | member | community-service (TCP) |
| POST | `/communities/:id/join` | member | community-service (TCP) |
| POST | `/communities/:id/leave` | member | community-service (TCP) |
| POST | `/communities/:id/posts` | member | community-service (TCP) |
| POST | `/communities/posts/:postId/replies` | member | community-service (TCP) |
| POST | `/communities/posts/:postId/rsvp` | member | community-service (TCP) |
| DELETE | `/communities/posts/:postId` | member | community-service (TCP) |
| GET | `/exchanges` | member | exchange-service (TCP) |
| GET | `/exchanges/:id` | member | exchange-service (TCP) |
| POST | `/exchanges` | member | exchange-service (TCP) |
| POST | `/exchanges/:id/respond` | member | exchange-service (TCP) |
| POST | `/exchanges/:id/cancel` | member | exchange-service (TCP) |
| POST | `/exchanges/:id/confirm` | member | exchange-service (TCP) |
| POST | `/exchanges/:id/dispute` | member | exchange-service (TCP) |
| POST | `/exchanges/:id/review` | member | exchange-service (TCP) |
| GET | `/wallet` | member | wallet-service (TCP · gRPC for /balance) |
| GET | `/wallet/transactions` | member | wallet-service (TCP · gRPC for /balance) |
| GET | `/wallet/balance` | member | wallet-service (TCP · gRPC for /balance) |
| GET | `/health` | public | all services |
| GET | `/experiences` | public | knowledge-service (HTTP) |
| GET | `/experiences/facets` | public | knowledge-service (HTTP) |
| GET | `/experiences/saved` | member | knowledge-service (HTTP) |
| GET | `/experiences/:id` | public | knowledge-service (HTTP) |
| POST | `/experiences` | member | knowledge-service (HTTP) |
| PATCH | `/experiences/:id` | member | knowledge-service (HTTP) |
| DELETE | `/experiences/:id` | member | knowledge-service (HTTP) |
| POST | `/experiences/:id/like` | member | knowledge-service (HTTP) |
| POST | `/experiences/:id/save` | member | knowledge-service (HTTP) |
| POST | `/experiences/:id/comments` | member | knowledge-service (HTTP) |
| GET | `/problems` | public | knowledge-service (HTTP) |
| GET | `/problems/:id` | public | knowledge-service (HTTP) |
| POST | `/problems` | member | knowledge-service (HTTP) |
| PATCH | `/problems/:id` | member | knowledge-service (HTTP) |
| DELETE | `/problems/:id` | member | knowledge-service (HTTP) |
| POST | `/problems/:id/follow` | member | knowledge-service (HTTP) |
| POST | `/problems/:id/responses` | member | knowledge-service (HTTP) |
| POST | `/problems/:id/accept` | member | knowledge-service (HTTP) |
| POST | `/responses/:id/helpful` | member | knowledge-service (HTTP) |
| DELETE | `/responses/:id` | member | knowledge-service (HTTP) |
| GET | `/search/related` | public | knowledge-service (HTTP) |
| POST | `/reports` | member | knowledge-service (HTTP) |
| GET | `/mentorships` | member | mentorship-service (TCP) |
| GET | `/mentorships/:id` | member | mentorship-service (TCP) |
| POST | `/mentorships` | member | mentorship-service (TCP) |
| POST | `/mentorships/:id/respond` | member | mentorship-service (TCP) |
| POST | `/mentorships/:id/end` | member | mentorship-service (TCP) |
| POST | `/mentorships/:id/sessions` | member | mentorship-service (TCP) |
| PATCH | `/mentorships/sessions/:sessionId` | member | mentorship-service (TCP) |
| POST | `/mentorships/sessions/:sessionId/feedback` | member | mentorship-service (TCP) |
| GET | `/conversations` | member | messaging-service (TCP) |
| POST | `/conversations` | member | messaging-service (TCP) |
| GET | `/conversations/unread` | member | messaging-service (TCP) |
| GET | `/conversations/:id` | member | messaging-service (TCP) |
| POST | `/conversations/:id/messages` | member | messaging-service (TCP) |
| POST | `/conversations/:id/read` | member | messaging-service (TCP) |
| GET | `/notifications` | member | notification-service (TCP) |
| POST | `/notifications/read-all` | member | notification-service (TCP) |
| POST | `/notifications/:id/read` | member | notification-service (TCP) |
| GET | `/ai/status` | member | ai-service (HTTP) + knowledge for problem-assist |
| POST | `/ai/experience-assist` | member | ai-service (HTTP) + knowledge for problem-assist |
| POST | `/ai/learning-path` | member | ai-service (HTTP) + knowledge for problem-assist |
| POST | `/ai/match-explain` | member | ai-service (HTTP) + knowledge for problem-assist |
| POST | `/ai/problem-assist` | member | ai-service (HTTP) + knowledge for problem-assist |
| POST | `/media` | member | media-service (HTTP, streamed) |
| GET | `/media/:id` | public | media-service (HTTP, streamed) |
| DELETE | `/media/:id` | member | media-service (HTTP, streamed) |
| GET | `/dashboard` | member | 8 services (composition) |
| GET | `/stats/public` | public | 4 services (composition, cached 60 s) |
| GET | `/profiles/me` | member | profile-service (TCP); /profiles/:id composes 3 services |
| PATCH | `/profiles/me` | member | profile-service (TCP); /profiles/:id composes 3 services |
| POST | `/profiles/me/skills` | member | profile-service (TCP); /profiles/:id composes 3 services |
| PATCH | `/profiles/me/skills/:kind/:skillId` | member | profile-service (TCP); /profiles/:id composes 3 services |
| DELETE | `/profiles/me/skills/:kind/:skillId` | member | profile-service (TCP); /profiles/:id composes 3 services |
| PUT | `/profiles/me/mentor` | member | profile-service (TCP); /profiles/:id composes 3 services |
| GET | `/profiles/:userId` | public | profile-service (TCP); /profiles/:id composes 3 services |
| GET | `/people` | public | profile-service (TCP) |
| GET | `/skills` | public | profile-service (TCP) |
| GET | `/skills/categories` | public | profile-service (TCP) |
| GET | `/matches` | member | profile-service (TCP) |
| GET | `/mentors` | public | profile-service (TCP) |

### 16.1 Socket.IO events (gateway `:4000`)

| Direction | Event | Payload |
|---|---|---|
| client → server | `conversation:join` / `conversation:leave` | conversationId (ack `{ ok }`) |
| client → server | `message:send` | `{ conversationId, body, clientId }` (ack `{ ok, message }`) |
| client → server | `typing` | conversationId |
| client → server | `conversation:read` | conversationId |
| client → server | `presence:query` | userIds (ack: online ids) |
| server → client | `message:new` | `{ message, conversation }` |
| server → client | `typing` | `{ conversationId, userId, name }` |
| server → client | `conversation:read` | `{ conversationId, userId, at }` |
| server → client | `presence` | `{ userId, online }` |
| server → client | `notification` | notification |
| server → client | `wallet:update` | `{ balance, amount }` |

---

## 17. Testing and quality

* **End-to-end smoke test** — `npm run test:smoke` runs 22 checks through the gateway only, exactly like the browser: mesh health over HTTP/TCP/gRPC, 401 on protected routes, registration events (profile + 3 credits), validation (weak passwords, duplicates, wrong password), skills and reciprocal matching, escrow on request, duplicate and overspending prevention, teacher-only acceptance, two-sided confirmation and credit transfer, ledger and gRPC agreement, direct swaps without credits, experiences and related-experience discovery for problems, accepted solution reward, live Socket.IO delivery and persistence, privacy of conversations and event-driven notifications, admin protection. Result on the reference run: **22 passed, 0 failed**.
* **Type safety** — strict TypeScript in every app and package (`npm run typecheck`); the Next.js production build compiles every route.
* **Seed** — `npm run seed` builds a realistic community through real workflows (accounts, skills, mentors, experiences, an accepted solution, completed/accepted/pending exchanges, traditional and reverse mentorships, communities, conversations).
* **Visual review** — pages were reviewed in a headless browser at desktop and mobile sizes.
* **Containers** — service and client Docker images were built and started successfully.

---

## 18. Running, configuration and deployment

### 18.1 Local

```bash
npm install
npm run dev          # turbo: 11 services + gateway + web app
npm run seed         # optional demo data
npm run test:smoke   # end-to-end checks
```

MongoDB defaults to `mongodb://127.0.0.1:27017` and Redis to `127.0.0.1:6379`. For MongoDB Atlas set `MONGODB_URI` in each service's `.env` (see `.env.example`), keeping `MONGODB_DB_NAME` different per service.

### 18.2 Environment variables

| Variable | Used by | Meaning |
|---|---|---|
| `PORT` / `TCP_PORT` / `GRPC_PORT` | services | listening ports (bind `0.0.0.0`) |
| `MONGODB_URI`, `MONGODB_DB_NAME` | services | connection and the service's own database |
| `REDIS_HOST`, `REDIS_PORT` | services, gateway | message broker |
| `JWT_SECRET` | auth, gateway | token signing (must match) |
| `INTERNAL_TOKEN` | gateway, HTTP services | proves a request came through the gateway |
| `ADMIN_EMAILS` | auth | comma-separated emails that become administrators |
| `FRONTEND_ORIGIN` | gateway | allowed browser origins, comma-separated, no trailing slash |
| `*_SERVICE_URL`, `*_SERVICE_HOST/PORT`, `WALLET_GRPC_PORT` | gateway, exchange, mentorship | where to reach each service |
| `ANTHROPIC_API_KEY`, `AI_MODEL`, `AI_BUDGET_USD`, `AI_*_USD_PER_MTOK`, `AI_DAILY_LIMIT_PER_USER` | ai | optional AI and its spending guard |
| `UPLOAD_DIR` | media | file storage directory or volume |
| `NEXT_PUBLIC_API_URL` | client (build time) | public gateway URL |

### 18.3 Docker

`docker-compose.yml` runs MongoDB, Redis, the 11 services, the gateway and the web app. One generic `infra/service.Dockerfile` builds any NestJS app (`--build-arg APP=apps/services/<name>`); `infra/client.Dockerfile` builds the standalone Next.js server. Only ports 3000 and 4000 are published.

### 18.4 Cloud (following the Week 8 deployment lab)

* Deploy each folder as its own project/service (root directory per app). Order: services → gateway (with all service addresses) → web app (`NEXT_PUBLIC_API_URL` = public gateway URL, a new value needs a rebuild) → add the web origins to `FRONTEND_ORIGIN` and redeploy the gateway.
* Everything already listens on `0.0.0.0` and reads its port from the environment, and NestJS apps are native ESM (the `ERR_REQUIRE_ESM` lesson).
* Data is never kept in memory: every service persists to MongoDB (Atlas works out of the box).
* TCP/gRPC/WebSocket need always-on processes (containers, e.g. Render/Railway/Fly/a VM); serverless functions suit only the HTTP services. Socket.IO across several gateway instances would add the Redis adapter.

---

## 19. How the project applies the course material

| Course concept | Where it appears |
|---|---|
| Service = responsibility + contract + hidden data (Week 1) | 11 capability services; contracts in `packages/contracts`; database per service |
| Loose coupling, high cohesion | Services only know patterns/URLs and events; skills, profiles and mentor data live together in profile-service |
| Facade / Gateway pattern | API Gateway as the single front door |
| Repository / DTO / Adapter / Observer patterns | `DatabaseService`, zod DTO schemas, `ClaudeClient` adapter, event subscribers |
| SOA principles (Lecture 2/3/4): contract, autonomy, abstraction, reusability, composability, statelessness, discoverability | Explicit contracts; autonomous deployable services with own data; internal logic hidden; profile.batch and wallet reused by several services; gateway composition; stateless JWT; `/health` and service registry |
| Contemporary SOA: open standards, interoperability, federation, extensibility | HTTP/JSON, gRPC/protobuf, WebSocket, Redis; new services can subscribe to events without changing publishers |
| REST (Lecture 10): resources, uniform interface, status codes, statelessness | Gateway routes are resource-oriented (`/experiences/:id`, `/problems/:id/responses`), correct verbs and status codes (201, 400, 401, 403, 404, 409, 429, 503, 504) |
| WSDL/SOAP and XML Schema (Lectures 6) | Same idea of a formal, machine-readable contract realised with `wallet.proto` (gRPC IDL) and zod schemas; SOAP itself is not used because every consumer is our own JSON/TCP client |
| NestJS modules, controllers, services, DI, guards, middleware (Week 5) | Every service; `JwtGuard`, `InternalOnlyGuard`, `RequestLogger`, `rateLimit` |
| Independent services + gateway + Atlas (Week 6) | Whole system; `MONGODB_URI` + `MONGODB_DB_NAME` per service |
| HTTP, TCP, WebSockets, gRPC, broker; RpcException mapping (Week 7) | Section 5; `ServiceErrorFilter` + `rpc()` |
| Deployment lessons (Week 8) | Section 18.4 |
| Turborepo monorepo (Week 9) | Root `package.json` workspaces, `turbo.json`, `npm run dev` |

---

## 20. Limitations and future work

* **Single gateway instance for Socket.IO** — horizontal scaling needs the Socket.IO Redis adapter and sticky sessions.
* **No MongoDB transactions** — correctness relies on single-document atomic updates and idempotent ledger keys; a replica set would allow multi-document transactions as an extra safety net.
* **Automatic completion** — sessions where one participant never confirms stay *accepted*; a scheduled job could auto-complete after a grace period.
* **Search** — MongoDB text and regex search are enough at this scale; a dedicated search engine would add typo tolerance and ranking.
* **Media** — files are stored on a volume; production would use object storage (S3-compatible) with signed URLs.
* **Accessibility & i18n** — the UI follows WCAG practices; Arabic right-to-left support would be the next step for the target audience.
* **Observability** — request ids and logs exist; distributed tracing (OpenTelemetry) would help with more traffic.

---

*SkillBridge — Knowledge grows when it moves.*
