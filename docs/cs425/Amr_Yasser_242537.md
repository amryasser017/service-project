# SkillBridge — Amr Yasser (242537)

**Course:** CS425 Service-Oriented Computing · **Team:** Amr Yasser (242537), Shady Hany (245331), Ahmed Alaa (212553)  
**Repository:** https://github.com/amryasser017/service-project · **My services:** profile-service, mentorship-service, messaging-service, ai-service  
**Web app:** https://skillbridge-1237-web.vercel.app · **API Gateway:** https://skillbridge-1237-gateway.vercel.app

SkillBridge is a skill-exchange, mentorship and experience-sharing platform built as a
service-oriented system: a Next.js web app, one API Gateway and eleven NestJS microservices, each
with its own MongoDB database. The team shares the **Next.js frontend, the API Gateway and the
Authentication Service**; every member owns their own microservices, real-time feature and pages.

## 1. Overview of my microservices

I own four NestJS microservices. Each is deployed as its own Vercel project and owns its own MongoDB database.

| Service | Responsibility | Database |
|---|---|---|
| **profile-service** | Member profiles, skills offered/wanted, skill search, matching, mentor directory, skill categories. Keeps teaching/learning statistics up to date from events. | `profile_db` |
| **mentorship-service** | Mentorship requests (traditional and reverse), accept/decline, sessions, feedback and mentor reviews. | `mentorship_db` |
| **messaging-service** | One-to-one conversations (direct, exchange or mentorship context), messages, unread counts and **long polling** for live chat. | `messaging_db` |
| **ai-service** | AI assistants (experience writer, problem analysis, learning path, match explanation) with a daily cost guard and an offline fallback when no API key is set. | `ai_db` |

The gateway calls them with message patterns (`profile.*`, `mentorship.*`, `messaging.*`) and HTTP routes (`/ai/*`).

## 2. Architecture diagram

![Architecture of Amr Yasser's services](diagrams/architecture-amr.png)

Green: my services and their own databases. Blue (dashed): teammates' services I integrate with. Purple: my real-time path. The browser and the Next.js server only talk to the API Gateway. On Vercel the services exchange message patterns over HTTPS (`POST /_rpc`) and events as webhooks (`POST /_events`); locally the same handlers run over TCP and Redis.

## 3. API endpoints

All public paths go through the API Gateway. Every route except the public read routes needs `Authorization: Bearer <JWT>`. Errors always look like `{"statusCode": 400, "message": "…"}`.

### profile-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/profiles/me` | My full profile | → `{userId, name, headline, skillsOffered[], skillsWanted[], mentor, stats}` |
| PATCH | `/profiles/me` | Edit my profile (UpdateProfileDto) | `{"headline":"…"}` → updated profile |
| POST | `/profiles/me/skills` | Add a skill I offer or want | `{"kind":"offered","name":"Python","category":"…","level":"advanced"}` → skill |
| PATCH | `/profiles/me/skills/:kind/:skillId` | Edit one of my skills | `{"level":"expert"}` → skill |
| DELETE | `/profiles/me/skills/:kind/:skillId` | Remove a skill | → `{"removed":true}` |
| PUT | `/profiles/me/mentor` | Mentor settings (UpdateMentorDto) | `{"enabled":true,"expertise":["Python"],"bio":"…"}` → mentor profile |
| GET | `/profiles/:userId` | Public profile (+ contributions) | → `{profile, contributions, reviews, experiences}` |
| GET | `/people` | Member directory with filters | `?q=&careerStage=` → `{items[], total}` |
| GET | `/skills` | Search skills offered/wanted | `?q=python` → `{items:[{skill, person}]}` |
| GET | `/skills/categories` | Skill categories | → `[{id, name, slug, skillCount}]` |
| GET | `/matches` | People whose skills match mine | → `{items:[{person, theyTeach[], youTeach[]}]}` |
| GET | `/mentors` | Mentor directory | → `{items:[{userId, name, mentorProfile}], total}` |

### mentorship-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| POST | `/mentorships` | Request mentorship (RequestMentorshipDto) | `{"mentorId","direction","topic","goals","message"}` → mentorship |
| GET | `/mentorships` | My mentorships (as mentor or mentee) | → `{items[], people}` |
| GET | `/mentorships/:id` | One mentorship with sessions | → `{mentorship, sessions[], people}` |
| POST | `/mentorships/:id/respond` | Mentor accepts or declines | `{"accept":true}` → mentorship |
| POST | `/mentorships/:id/end` | End a mentorship | `{"note":"…"}` → mentorship |
| POST | `/mentorships/:id/sessions` | Schedule a session (ScheduleSessionDto) | `{"scheduledAt","durationMinutes","agenda"}` → session |
| PATCH | `/mentorships/sessions/:sessionId` | Complete/cancel a session | `{"status":"completed"}` → session |
| POST | `/mentorships/sessions/:sessionId/feedback` | Rate a session | `{"rating":5,"comment":"…"}` → session |

### messaging-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/conversations` | My conversations | → `{items:[{id, participantIds, lastMessage, unreadCount}], people}` |
| POST | `/conversations` | Open/reuse a conversation (OpenConversationDto) | `{"userId":"usr_…"}` → `{conversation}` |
| GET | `/conversations/unread` | Unread message count | → `{"total":2}` |
| GET | `/conversations/:id` | Messages of a conversation (paged) | `?before=` → `{conversation, messages:{items, hasMore}, people}` |
| GET | `/conversations/:id/poll` | **Long polling** (PollMessagesDto) | `?after=<ISO>` → held ≤25 s → `{items[], cursor, timedOut}` |
| POST | `/conversations/:id/messages` | Send a message (SendMessageDto) | `{"body":"Hi","clientId":"c-1"}` → message |
| POST | `/conversations/:id/read` | Mark as read | → `{"unread":0}` |

### ai-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/ai/status` | Is AI enabled, today's budget | → `{enabled, model, dailyLimitPerUser, budgetUsd, remainingUsd}` |
| POST | `/ai/experience-assist` | Turn notes into a structured experience | `{"text":"…80+ chars"}` → `{source, result}` |
| POST | `/ai/problem-assist` | Analyse a problem + related experiences | `{"title","description"}` → `{result, related[]}` |
| POST | `/ai/learning-path` | Suggested learning steps | `{"goal":"…","interests":[]}` → `{result:{steps[]}}` |
| POST | `/ai/match-explain` | Why two members match | `{"me":{…},"them":{…}}` → `{result:{summary, sessionIdeas[]}}` |

**Internal message patterns** (gateway/services → my services): `profile.me`, `profile.get`, `profile.batch`, `profile.update`, `profile.skill.add/update/remove`, `profile.skills.search`, `profile.matches`, `profile.mentors`, `profile.mentor.update`, `profile.categories`, `profile.directory`, `mentorship.request/list/get/respond/end`, `mentorship.session.schedule/update/feedback`, `mentorship.mentor.reviews`, `messaging.conversations/open/get/messages/send/read/unread/poll`

### Full examples (recorded from the running system)

**PATCH /profiles/me**

```http
PATCH /profiles/me
Authorization: Bearer <JWT>
{
  "headline": "Computer science student · AI & Python"
}
```

Response `200`:

```json
{
  "userId": "usr_vc7ie1kshd5p",
  "avatarHue": 156,
  "bio": "Final-year CS student. I love making tools that save people time and I enjoy teaching t…",
  "careerStage": "student",
  "createdAt": "2026-12-14T19:12:33.454Z",
  "fields": [
    "Software",
    "… 1 more"
  ],
  "headline": "Computer science student · AI & Python",
  "interests": [
    "manufacturing",
    "… 1 more"
  ],
  "languages": [
    "Arabic",
    "… 1 more"
  ],
  "location": "Cairo, Egypt",
  "…": "7 more fields"
}
```

**POST /mentorships**

```http
POST /mentorships
Authorization: Bearer <JWT>
{
  "mentorId": "usr_h6001zzrm0ta",
  "direction": "traditional",
  "topic": "First job in a factory",
  "goals": "Understand how a production line is organised",
  "message": "Hello, I would love your guidance as I start my first engineering job."
}
```

Response `201`:

```json
{
  "id": "mnt_57qm3smxw30x",
  "mentorId": "usr_h6001zzrm0ta",
  "direction": "traditional",
  "topic": "First job in a factory",
  "goals": "Understand how a production line is organised",
  "message": "Hello, I would love your guidance as I start my first engineering job.",
  "menteeId": "usr_fvg7gg8n9mmz",
  "participants": [
    "usr_h6001zzrm0ta",
    "… 1 more"
  ],
  "status": "pending",
  "createdAt": "2026-12-21T22:21:30.545Z",
  "…": "1 more fields"
}
```

**POST /conversations/cnv_75m7snn6svog/messages**

```http
POST /conversations/cnv_75m7snn6svog/messages
Authorization: Bearer <JWT>
{
  "body": "Hi Laila, are you free on Saturday?",
  "clientId": "c-doc-1797892108800"
}
```

Response `201`:

```json
{
  "id": "msg_59qg8pb5z1uu",
  "conversationId": "cnv_75m7snn6svog",
  "senderId": "usr_fvg7gg8n9mmz",
  "body": "Hi Laila, are you free on Saturday?",
  "clientId": "c-doc-1797892108800",
  "createdAt": "2026-12-21T22:28:28.806Z"
}
```

**GET /conversations/cnv_75m7snn6svog/poll?after=2026-12-21T22:28:27.598Z**

```http
GET /conversations/cnv_75m7snn6svog/poll?after=2026-12-21T22:28:27.598Z
Authorization: Bearer <JWT>
```

Response `200`:

```json
{
  "items": [
    {
      "id": "msg_59qg8pb5z1uu",
      "conversationId": "cnv_75m7snn6svog",
      "senderId": "usr_fvg7gg8n9mmz",
      "body": "Hi Laila, are you free on Saturday?",
      "clientId": "c-doc-1797892108800",
      "createdAt": "2026-12-21T22:28:28.806Z"
    }
  ],
  "cursor": "2026-12-21T22:28:28.806Z",
  "timedOut": false
}
```

**POST /ai/learning-path**

```http
POST /ai/learning-path
Authorization: Bearer <JWT>
{
  "goal": "Become a junior data analyst",
  "interests": [
    "python",
    "excel"
  ]
}
```

Response `200`:

```json
{
  "source": "offline",
  "result": {
    "summary": "A starter data path based on your goal. Ask a mentor to refine it for you.",
    "steps": "[… 5 items]"
  },
  "notice": "AI is not configured on this server, these are automatic suggestions."
}
```

## 4. Database schemas

Each service owns its database; no other service reads it directly (database-per-service). Documents use string ids (`usr_…`, `msg_…`) instead of exposing MongoDB `_id`.

*Database `profile_db`*

**Collection `profiles`**

| Field | Type | Notes |
|---|---|---|
| `userId` | string | unique, same id as the auth account |
| `name, headline, bio, location` | string |  |
| `languages, fields, interests` | string[] |  |
| `careerStage` | enum | student · graduate · early_career · experienced · retired |
| `yearsExperience, avatarHue` | number |  |
| `skillsOffered[]` | object[] | {id, key, name, category, level, description, teachingExperience, availability, format, language, createdAt} |
| `skillsWanted[]` | object[] | {id, key, name, category, currentLevel, objective, format, language, createdAt} |
| `mentor` | object | {enabled, expertise[], topics[], availability, format, bio, directions[], rating, ratingCount} |
| `stats` | object | {sessionsTaught, sessionsLearned} (updated by exchange events) |
| `createdAt, updatedAt` | ISO date |  |


*Database `mentorship_db`*

**Collection `mentorships`**

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique |
| `mentorId, menteeId` | string | user ids |
| `participants` | string[] | for "my mentorships" queries |
| `direction` | enum | traditional · reverse |
| `topic, goals, message` | string |  |
| `status` | enum | pending · active · declined · ended · cancelled |
| `responseNote, endNote` | string? |  |
| `createdAt, updatedAt, startedAt, endedAt` | ISO date |  |


*Database `mentorship_db`*

**Collection `sessions`**

| Field | Type | Notes |
|---|---|---|
| `id, mentorshipId` | string |  |
| `mentorId, menteeId` | string |  |
| `scheduledAt` | ISO date |  |
| `durationMinutes` | number |  |
| `agenda, meetingLink, notes` | string |  |
| `status` | enum | scheduled · completed · cancelled |
| `feedback[]` | object[] | {fromId, role, rating 1–5, comment, createdAt} |
| `createdBy, createdAt` |  |  |


*Database `messaging_db`*

**Collection `conversations`**

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique |
| `key` | string | unique: sorted participant ids + context, so a pair reuses one conversation |
| `kind` | enum | direct · exchange · mentorship |
| `participantIds` | string[] | indexed |
| `context` | object? | {type, id, title} |
| `lastMessage` | object? | {body, senderId, createdAt} |
| `unread` | map | userId → unread count |
| `createdAt, updatedAt` | ISO date |  |


*Database `messaging_db`*

**Collection `messages`**

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique |
| `conversationId` | string | index {conversationId, createdAt} — used by long polling |
| `senderId` | string |  |
| `body` | string | 1–4000 chars |
| `clientId` | string? | idempotency: the same send is stored once |
| `createdAt` | ISO date | the long-poll cursor |


*Database `ai_db`*

**Collection `usage`**

| Field | Type | Notes |
|---|---|---|
| `task` | string | experience · problem · learning · match |
| `userId, day` | string | per-user daily limits |
| `inputTokens, outputTokens` | number |  |
| `costUsd` | number | summed for the daily budget |
| `model, at` | string |  |


## 5. Real-time feature — HTTP long polling

**Method:** HTTP long polling

**Why this method**

Chat needs messages within about a second, but Vercel functions cannot keep WebSockets open.
Long polling gives near-instant delivery over ordinary HTTP requests: the server *holds* the request until
there is something new, so there is no wasted traffic while nobody writes (unlike short polling every second),
and it works through every proxy and on serverless hosting. Messages are stored in MongoDB first, so any
function instance can answer the poll (no shared memory needed).

**Event flow**

1. The browser opens a conversation (`/messages?c=…`, CSR page) and loads its history.
2. It sends `GET /conversations/:id/poll?after=<createdAt of the last message>` to the API Gateway.
3. The gateway verifies the JWT and calls messaging-service (`messaging.poll`, 30 s timeout).
4. messaging-service (`MessagingService.poll`) validates the input with `PollMessagesDto`, checks the user is a participant,
   then queries `{conversationId, createdAt > after}` every 0.8 s for up to **25 s**.
5. When the other member sends a message (`POST /conversations/:id/messages`), it is saved, and the waiting
   poll finds it on its next check and answers `{items:[message], cursor}`.
6. The browser shows the message, marks it read, and **immediately sends the next poll** with the new cursor.
   If nothing arrives in 25 s the poll answers `{items:[], timedOut:true}` and the loop continues.

![HTTP long polling in action](screenshots/amr-csr-messages-longpoll.jpg)

**How to test it**

- Open the app in two browsers (e.g. normal + private window) as two members, open the same conversation
  and send a message: it appears in the other window within about a second, without reload.
- Or with curl: start a poll, then send a message from another terminal; the first command returns at that moment:

```bash
curl -H "Authorization: Bearer $TOKEN_B" "$API/conversations/$CID/poll?after=2026-12-21T00:00:00.000Z"
curl -X POST -H "Authorization: Bearer $TOKEN_A" -H "content-type: application/json" \
     -d '{"body":"hello"}' "$API/conversations/$CID/messages"
```
- Automated: Selenium `S3-SEL-10` (receiver sees the message live) and the smoke test step
  *"deliver a message live to the other member"* both pass.

**Code:** `apps/services/messaging-service/src/messaging/messaging.service.ts` (`poll`), `…/dto/poll-messages.dto.ts`, gateway `apps/api-gateway/src/routes/messaging.routes.ts` (`GET :id/poll`), client `apps/client/app/messages/page.tsx` (poll loop).

The team uses three different methods: long polling (Amr), Server-Sent Events (Shady), short polling (Ahmed).

## 6. Next.js pages and rendering methods

| Page | Method | How it is built | Why this method |
|---|---|---|---|
| `/messages` | **CSR** | `'use client'` component; loads conversations with `fetch` in the browser and runs the long-poll loop | Private, per-user and constantly changing data behind login; must update live without reloading |
| `/explore/people/[id]` | **SSR** | `export const dynamic = "force-dynamic"`, server `fetch(…, {cache:"no-store"})` to `/profiles/:id` | Public profile must always show the latest skills/reviews and be fully indexable / shareable |
| `/explore/mentors` | **ISR** | `export const revalidate = 60`, server `fetch(…, {next:{revalidate:60}})` to `/mentors` | Same for every visitor and changes slowly: static speed, refreshed every minute |
| `/guides/mentorship` | **SSG** | `generateStaticParams()` + `dynamic = "force-static"`; HTML built once at build time | Content only changes with a new deployment |

Every server-rendered page shows a badge with its method and generation time. The build output confirms the methods: `ƒ` dynamic (SSR), `○ … 1m` revalidated static (ISR), `●` generated with `generateStaticParams` (SSG).

![amr-csr-messages-longpoll](screenshots/amr-csr-messages-longpoll.jpg)

![amr-ssr-person](screenshots/amr-ssr-person.jpg)

![amr-isr-mentors](screenshots/amr-isr-mentors.jpg)

![amr-ssg-guide](screenshots/amr-ssg-guide.jpg)

## 7. NestJS building blocks — where each one is used

### profile-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/profile-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/profile-service/src/profile/profile.controller.ts` |
| Service (provider) | `apps/services/profile-service/src/profile/profile.service.ts` |
| DTOs | `UpdateProfileDto`, `OfferedSkillDto`, `WantedSkillDto`, `UpdateMentorDto` (in `apps/services/profile-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`) |
| Guard | `ActorGuard` on every handler that needs the signed-in user (`@UseGuards(ActorGuard)`) |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/profile-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

### mentorship-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/mentorship-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/mentorship-service/src/mentorship/mentorship.controller.ts` |
| Service (provider) | `apps/services/mentorship-service/src/mentorship/mentorship.service.ts` |
| DTOs | `RequestMentorshipDto`, `ScheduleSessionDto` (in `apps/services/mentorship-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`) |
| Guard | `ActorGuard` on all member handlers |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/mentorship-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

### messaging-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/messaging-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/messaging-service/src/messaging/messaging.controller.ts` |
| Service (provider) | `apps/services/messaging-service/src/messaging/messaging.service.ts` |
| DTOs | `OpenConversationDto`, `SendMessageDto`, `PollMessagesDto` (in `apps/services/messaging-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`) |
| Guard | `ActorGuard` on all handlers except health |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/messaging-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

### ai-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/ai-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/ai-service/src/ai/ai.controller.ts` |
| Service (provider) | `apps/services/ai-service/src/ai/ai.service.ts`, `apps/services/ai-service/src/ai/budget.service.ts`, `apps/services/ai-service/src/ai/claude.client.ts` |
| DTOs | `ExperienceAssistDto`, `ProblemAssistDto`, `LearningPathDto`, `MatchExplainDto` (in `apps/services/ai-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`) |
| Guard | `InternalOnlyGuard` (global, only the gateway may call) + `ActorGuard` on the assistants |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/ai-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

The reusable blocks live in `packages/service-kit/src/building-blocks.ts` and are applied in each
service's controllers. Validation rules are written once, in the DTO, and enforced by the pipe before
the handler runs. Example of all blocks together (`messaging.controller.ts`):

```ts
@Controller()
@UseInterceptors(LoggingInterceptor)                      // interceptor: logs + times every handler
export class MessagingController {
  constructor(private readonly m: MessagingService) {}   // service injected by the module
  @MessagePattern(MESSAGING.send) @UseGuards(ActorGuard)  // guard: only a signed-in user
  send(@Payload(new ZodValidationPipe(SendMessageDto)) dto: SendMessageDto) {   // pipe + DTO
    return this.m.send(requireActor(dto.actor), dto);
  }
}
```

Proof that they run (real responses through the gateway):

| Block | Request | Result |
|---|---|---|
| Pipe + DTO | `POST /conversations/:id/messages` with `{"body":"   "}` | `400 {"message":"body: Message cannot be empty"}` |
| Pipe + DTO | `GET /conversations/:id/poll?after=yesterday` | `400 {"message":"after: Invalid ISO datetime"}` |
| Pipe (id) | `GET /experiences/bad id!` | `400 {"message":"Invalid id"}` |
| Guard | `POST /_rpc` (messaging.send) without a user | `401 {"message":"Authentication required"}` |
| Interceptor | any call | log line `[Handler] MessagingController.send 4ms` |


## 8. Integration with teammates

| With | Teammate | How | What happens |
|---|---|---|---|
| exchange-service → **profile-service** | Ahmed Alaa | synchronous message pattern `profile.get` (`POST /_rpc`) | When a member requests an exchange, exchange-service asks my service for the teacher's offered skill and name to validate the request and copy the skill. |
| exchange-service → **profile-service** | Ahmed Alaa | events `exchange.completed`, `exchange.resolved` (webhook `POST /_events`) | My service increases `stats.sessionsTaught` / `sessionsLearned` of both members. |
| **mentorship-service** → notification-service | Shady Hany | events `mentorship.requested`, `.responded`, `.session.scheduled`, `.feedback` | Shady's service creates the notifications; the member sees them live over SSE. |
| auth-service → **profile-service** (shared) | team | events `user.registered`, `user.updated` | A profile is created for every new account and kept in sync. |
| API Gateway composition | team | `GatewayService.people()` calls `profile.batch` | Every list in the app (experiences, exchanges, conversations) shows names/avatars from my profile-service. |

Example: `POST /exchanges` (Ahmed) → exchange-service calls `profile.get` on my service → `{ userId, name, skillsOffered[] }` →
exchange is created → `exchange.requested` event → notification for the teacher (Shady) → when completed, `exchange.completed` →
my profile-service updates both members' statistics.

Contracts are shared in `packages/contracts` (message patterns, event names and payload types), so a change in one service is checked by the TypeScript compiler in every service that uses it.

## 9. Deployment

**Platform:** Vercel (every app is its own Vercel project built from this monorepo) · **Database:** MongoDB Atlas, one database per service · **Builds:** `turbo run build --filter=<app>` · **Functions:** `api/index.js` + `vercel.json` in each app.

### My services

| Vercel project | Deployed URL | Environment variables (names only) |
|---|---|---|
| skillbridge-1237-profile | https://skillbridge-1237-profile.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS` |
| skillbridge-1237-mentorship | https://skillbridge-1237-mentorship.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS`, `PROFILE_SERVICE_URL` |
| skillbridge-1237-messaging | https://skillbridge-1237-messaging.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS` |
| skillbridge-1237-ai | https://skillbridge-1237-ai.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS`, `ANTHROPIC_API_KEY (optional)`, `AI_MODEL (optional)` |

### Shared (team)

| Vercel project | Deployed URL | Environment variables (names only) |
|---|---|---|
| skillbridge-1237-gateway (shared) | https://skillbridge-1237-gateway.vercel.app | `TRANSPORT`, `JWT_SECRET`, `INTERNAL_TOKEN`, `FRONTEND_ORIGIN`, `EVENT_SUBSCRIBER_URLS`, `AUTH_SERVICE_URL`, `PROFILE_SERVICE_URL`, `MENTORSHIP_SERVICE_URL`, `MESSAGING_SERVICE_URL`, `AI_SERVICE_URL`, `NOTIFICATION_SERVICE_URL`, `KNOWLEDGE_SERVICE_URL`, `MEDIA_SERVICE_URL`, `EXCHANGE_SERVICE_URL`, `WALLET_SERVICE_URL`, `COMMUNITY_SERVICE_URL` |
| skillbridge-1237-auth (shared) | https://skillbridge-1237-auth.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS`, `JWT_SECRET`, `ADMIN_EMAILS (optional)` |
| skillbridge-1237-web (shared, Next.js) | https://skillbridge-1237-web.vercel.app | `NEXT_PUBLIC_API_URL`, `API_INTERNAL_URL` |

Secrets (`MONGODB_URI`, `JWT_SECRET`, `INTERNAL_TOKEN`, `ANTHROPIC_API_KEY`) are stored only as encrypted Vercel environment variables. All projects are created and configured by `node deploy/vercel/deploy.mjs`; `--check` re-tests every `/health` URL.

Health check: https://skillbridge-1237-gateway.vercel.app/health lists every service and its status. After deployment the online smoke test (`API_URL=<gateway> npm run test:smoke`) passed 23/23, including long polling and SSE.

![Health of the deployed system](screenshots/online-health.jpg)

![The deployed web app](screenshots/online-explore.jpg)

## 10. Run and test locally

**Requirements:** Node.js 22+, Docker Desktop (for MongoDB and Redis).

```bash
git clone https://github.com/amryasser017/service-project.git && cd service-project
docker compose up -d mongo redis     # databases + broker for local mode
npm install
npm run build
npm run dev                          # 11 services + gateway (:4000) + web app (:3000)
npm run seed                         # demo members, skills, experiences, communities
```

Open http://localhost:3000 and sign in with a seeded member (for example `laila@skillbridge.dev` /
`SkillBridge2026!`). The health of every service is at http://localhost:4000/health.

**Run exactly like Vercel (HTTP transport, no Redis):** set `TRANSPORT=http` and the `*_SERVICE_URL`
variables; each service then accepts its message patterns on `POST /_rpc` and events on `POST /_events`.
Every app also has `api/index.js` (the serverless entry) and `vercel.json`; `npx vercel build` in an
app folder produces the same function Vercel deploys.

**Automated tests**

```bash
npm run test:smoke                   # 23 end-to-end checks through the gateway (incl. long polling + SSE)
cd qa/api-tests && npx jest          # 60 API tests (Jest + Supertest)
```

**Screenshots**

![Health of all services](screenshots/health.jpg)

![Rendering methods of the team](screenshots/explore-index.jpg)

My real-time feature running locally is shown in section 5, and my pages in section 6.
