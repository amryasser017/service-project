# SkillBridge — Shady Hany (245331)

**Course:** CS425 Service-Oriented Computing · **Team:** Amr Yasser (242537), Shady Hany (245331), Ahmed Alaa (212553)  
**Repository:** https://github.com/amryasser017/service-project · **My services:** notification-service, knowledge-service, media-service  
**Web app:** https://skillbridge-1237-web.vercel.app · **API Gateway:** https://skillbridge-1237-gateway.vercel.app

SkillBridge is a skill-exchange, mentorship and experience-sharing platform built as a
service-oriented system: a Next.js web app, one API Gateway and eleven NestJS microservices, each
with its own MongoDB database. The team shares the **Next.js frontend, the API Gateway and the
Authentication Service**; every member owns their own microservices, real-time feature and pages.

## 1. Overview of my microservices

I own three NestJS microservices, each deployed as its own Vercel project with its own MongoDB database.

| Service | Responsibility | Database |
|---|---|---|
| **notification-service** | Event-driven notifications: listens to the domain events of all other services, decides who must be told, stores notifications, and serves the **Server-Sent Events** stream that pushes them live to the browser. | `notification_db` |
| **knowledge-service** | Experience legacy (shared experiences and case studies), problems and solutions, comments, likes/saves/follows, related-content search and content reports for moderation. | `knowledge_db` |
| **media-service** | File uploads for experiences (images, video, audio, PDF) with type/size limits, stored in GridFS, streamed back with HTTP range support. | `media_db` (GridFS bucket `uploads`) |

notification-service is reached with message patterns (`notification.*`) plus an HTTP SSE route; knowledge and media are HTTP services behind the gateway.

## 2. Architecture diagram

![Architecture of Shady Hany's services](diagrams/architecture-shady.png)

Green: my services and their own databases. Blue (dashed): teammates' services I integrate with. Purple: my real-time path. The browser and the Next.js server only talk to the API Gateway. On Vercel the services exchange message patterns over HTTPS (`POST /_rpc`) and events as webhooks (`POST /_events`); locally the same handlers run over TCP and Redis.

## 3. API endpoints

All public paths go through the API Gateway. Every route except the public read routes needs `Authorization: Bearer <JWT>`. Errors always look like `{"statusCode": 400, "message": "…"}`.

### notification-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/notifications` | My notifications (ListNotificationsDto) | `?limit=40&unread=true` → `{items[], unread}` |
| GET | `/notifications/stream` | **SSE stream** (StreamQueryDto) | `?access_token=<JWT>&since=` → `text/event-stream`: `event: notifications` `data: {items[], unread}` |
| POST | `/notifications/read-all` | Mark all as read | → `{"unread":0}` |
| POST | `/notifications/:id/read` | Mark one as read | → `{"unread":3}` |

### knowledge-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/experiences` | List/search experiences | `?q=&category=&sort=recent` → `{items[], total, people}` |
| GET | `/experiences/facets` | Categories/fields for filters | → `{categories[], fields[]}` |
| GET | `/experiences/saved` | My saved experiences | → `{items[]}` |
| GET | `/experiences/:id` | One experience + comments + related | → `{experience, comments[], related[], people}` |
| POST | `/experiences` | Share an experience (CreateExperienceDto) | `{"title","field","category","summary","challenge","approach","lessons"}` → experience |
| PATCH | `/experiences/:id` | Edit my experience | `{"summary":"…"}` → experience |
| DELETE | `/experiences/:id` | Delete my experience | → `{"deleted":true}` |
| POST | `/experiences/:id/like` | Like / unlike | → `{"liked":true,"likeCount":4}` |
| POST | `/experiences/:id/save` | Save / unsave | → `{"saved":true}` |
| POST | `/experiences/:id/comments` | Comment (CreateResponseDto) | `{"kind":"comment","body":"…"}` → response |
| GET | `/problems` | List problems | `?status=open` → `{items[], total}` |
| GET | `/problems/:id` | Problem + responses + related experiences | → `{problem, responses[], related[], people}` |
| POST | `/problems` | Ask for help (CreateProblemDto) | `{"title","field","category","context","challenge","tried","helpNeeded"}` → problem |
| PATCH / DELETE | `/problems/:id` | Edit / delete my problem | → problem / `{"deleted":true}` |
| POST | `/problems/:id/follow` | Follow a problem | → `{"following":true}` |
| POST | `/problems/:id/responses` | Answer (CreateResponseDto) | `{"kind":"solution","body":"…"}` → response |
| POST | `/problems/:id/accept` | Accept a solution (author) | `{"responseId"}` → problem `status:"solved"` + `problem.solved` event |
| POST | `/responses/:id/helpful` | Mark helpful | → `{"helpful":true}` |
| GET | `/search/related` | Related experiences for a text | `?text=` → `{items[]}` |
| POST | `/reports` | Report content (CreateReportDto) | `{"targetType","targetId","reason"}` → report |

### media-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| POST | `/media` | Upload a file (raw body) | headers `content-type`, `x-file-name` → `{id, url:"/media/med_…", kind, size}` |
| GET | `/media/:id` | Stream a file (Range supported) | → bytes (`206 Partial Content` for ranges) |
| DELETE | `/media/:id` | Delete my file | → `{"deleted":true}` |

**Internal message patterns** (gateway/services → my services): `notification.list`, `notification.read`, `notification.readAll`, `notification.unread` + HTTP `GET /notifications/stream`; knowledge-service and media-service expose REST routes (`/experiences`, `/problems`, `/responses`, `/reports`, `/media`).

### Full examples (recorded from the running system)

**GET /notifications?limit=2**

```http
GET /notifications?limit=2
Authorization: Bearer <JWT>
```

Response `200`:

```json
{
  "items": [
    {
      "id": "ntf_qjb0rss17414",
      "userId": "usr_vc7ie1kshd5p",
      "type": "exchange",
      "title": "Ahmed Nabil wants to learn Python for beginners",
      "body": "Credits are already reserved for this session.",
      "link": "/exchanges/exc_udgvqlamis8u",
      "actorName": "Ahmed Nabil",
      "read": false,
      "createdAt": "2026-12-21T22:24:08.197Z"
    },
    "… 1 more"
  ],
  "unread": 25
}
```

**POST /experiences**

```http
POST /experiences
Authorization: Bearer <JWT>
{
  "title": "How I organised my first study group",
  "field": "Education",
  "category": "Education & Teaching",
  "summary": "Small weekly goals kept six students motivated for a whole term.",
  "challenge": "Students joined with different levels and lost interest after two weeks.",
  "approach": "We met every Thursday, each session had one small goal and a different student explained it.",
  "lessons": "Give every session one small, visible goal and rotate who explains.",
  "tags": [
    "study",
    "teaching"
  ]
}
```

Response `201`:

```json
{
  "kind": "experience",
  "title": "How I organised my first study group",
  "field": "Education",
  "industry": "",
  "category": "Education & Teaching",
  "summary": "Small weekly goals kept six students motivated for a whole term.",
  "situation": "",
  "challenge": "Students joined with different levels and lost interest after two weeks.",
  "approach": "We met every Thursday, each session had one small goal and a different student explaine…",
  "lessons": "Give every session one small, visible goal and rotate who explains.",
  "…": "14 more fields"
}
```

**POST /reports**

```http
POST /reports
Authorization: Bearer <JWT>
{
  "targetType": "experience",
  "targetId": "exp_w3k5xeh6anap",
  "reason": "spam",
  "details": "Documentation example report"
}
```

Response `201`:

```json
{
  "id": "rpt_pvymk4mkj7ek",
  "status": "open"
}
```

## 4. Database schemas

Each service owns its database; no other service reads it directly (database-per-service). Documents use string ids (`usr_…`, `msg_…`) instead of exposing MongoDB `_id`.

*Database `notification_db`*

**Collection `notifications`**

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique |
| `userId` | string | index {userId, createdAt} |
| `type` | string | welcome · credits · exchange · mentorship · problem · experience · community |
| `title, body, link` | string |  |
| `actorName` | string? |  |
| `read` | boolean |  |
| `dedupeKey` | string? | unique sparse: a re-delivered event never creates a duplicate |
| `createdAt` | ISO date | the SSE cursor |
| `createdAtDate` | Date | TTL index: kept 180 days |


*Database `knowledge_db`*

**Collection `experiences`**

| Field | Type | Notes |
|---|---|---|
| `id, authorId` | string |  |
| `kind` | enum | experience · case_study |
| `title, field, industry, category, summary` | string |  |
| `situation, challenge, approach, lessons, advice` | string | the structured story |
| `tags` | string[] |  |
| `media` | object[] | {id, url, kind, name, size} from media-service |
| `status` | enum | published · hidden · removed |
| `views, likeCount, saveCount, commentCount` | number |  |
| `likes` | string[] | user ids |
| `createdAt, updatedAt` | ISO date | weighted text index `experience_text` (title, tags, field, summary, …) |


*Database `knowledge_db`*

**Collection `problems`**

| Field | Type | Notes |
|---|---|---|
| `id, authorId, title, field, category` | string |  |
| `context, challenge, tried, helpNeeded` | string |  |
| `tags` | string[] |  |
| `urgency` | enum | low · normal · high |
| `status` | enum | open · solved |
| `acceptedResponseId` | string? |  |
| `followers` | string[] |  |
| `views, responseCount` | number | text index `problem_text` |


*Database `knowledge_db`*

**Collection `responses`**

| Field | Type | Notes |
|---|---|---|
| `id, targetType, targetId, authorId` | string | targetType: problem · experience |
| `parentId` | string? | threaded replies |
| `kind` | enum | comment · solution · experience · question |
| `body` | string |  |
| `linkedExperienceId` | string? |  |
| `helpful` | string[] |  |
| `helpfulCount` | number |  |
| `accepted` | boolean |  |


*Database `knowledge_db`*

**Collection `saves`**

| Field | Type | Notes |
|---|---|---|
| `userId, experienceId` | string | compound unique index — who saved what (follows are stored in problems.followers) |


*Database `knowledge_db`*

**Collection `reports`**

| Field | Type | Notes |
|---|---|---|
| `id, reporterId` | string |  |
| `targetType` | enum | experience · problem · response · community_post · user |
| `targetId, reason, details` | string |  |
| `status` | enum | open · dismissed · actioned |
| `resolution, resolvedBy, resolvedAt` | string? |  |


*Database `media_db`*

**Collection `files`**

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique, `med_…` |
| `ownerId` | string |  |
| `name, type, kind` | string | kind: image · video · audio · document |
| `size` | number | bytes |
| `createdAt` | ISO date |  |


*Database `media_db`*

**Collection `uploads.files / uploads.chunks`**

| Field | Type | Notes |
|---|---|---|
| `filename` | string | = file id; GridFS stores the bytes in 255 KB chunks |
| `length, uploadDate, metadata.type` |  | managed by the MongoDB driver |


## 5. Real-time feature — Server-Sent Events (SSE)

**Method:** Server-Sent Events (SSE)

**Why this method**

Notifications only flow **from the server to the browser**, which is exactly what SSE is made for: one
long-lived HTTP response (`text/event-stream`) that the server writes events into. The browser's built-in
`EventSource` reconnects automatically and resends the last event id, so nothing is lost when the stream
ends — important on Vercel, where a function may run at most 60 s. It needs no extra library and,
unlike WebSockets, works on serverless hosting. The stream reads from MongoDB, so any instance can serve it.

**Event flow**

1. After sign-in the web app (RealtimeProvider in `components/providers.tsx`) opens
   `new EventSource(API + "/notifications/stream?access_token=<JWT>")` (EventSource cannot send headers).
2. The API Gateway's `JwtGuard` accepts the token from the query **only for `/stream` routes**, then the
   `NotificationRoutes.stream` handler opens the internal stream of notification-service and pipes the bytes through.
3. notification-service (`@Sse('stream')` in `notifications.stream.controller.ts`, guarded by `InternalOnlyGuard` + `ActorGuard`)
   returns an RxJS Observable: every 2 s it checks MongoDB for notifications newer than the cursor and the unread count.
4. Meanwhile another service publishes an event — e.g. Ahmed's exchange-service emits `exchange.requested`. It arrives
   at notification-service as a webhook (`POST /_events`), which stores a notification for the teacher.
5. The next check finds it and writes `event: notifications`, `id: <createdAt>`, `data: {"items":[…],"unread":4}`.
6. The browser updates the bell badge, shows a toast and refreshes the notifications page.
7. After 50 s the stream ends; EventSource reconnects with `Last-Event-ID`, so the stream resumes exactly where it stopped.

![Server-Sent Events (SSE) in action](screenshots/shady-csr-notifications-sse.jpg)

**How to test it**

- Sign in as a member, keep any page open (the header shows **Live**). From another browser, as a second member,
  request an exchange with the first member: a toast and the badge update appear within ~2 s, without reload.
- With curl (shows the raw stream):

```bash
curl -N "$API/notifications/stream?access_token=$TOKEN"
# event: notifications
# id: 2026-12-21T22:10:54.245Z
# retry: 1000
# data: {"items":[],"unread":3}
```
- Automated: the smoke test step *"the notification stream (SSE) sends the unread count"* passes, and the browser test
  measured the toast **1.8 s** after the exchange request.

**Code:** `apps/services/notification-service/src/notifications/notifications.stream.controller.ts`, `notifications.service.ts` (`stream`), `dto/stream-query.dto.ts`; gateway `apps/api-gateway/src/routes/misc.routes.ts` (`GET notifications/stream`) and `core/auth.ts` (query token); client `apps/client/components/providers.tsx`, `app/notifications/page.tsx`.

The team uses three different methods: long polling (Amr), Server-Sent Events (Shady), short polling (Ahmed).

## 6. Next.js pages and rendering methods

| Page | Method | How it is built | Why this method |
|---|---|---|---|
| `/notifications` | **CSR** | `'use client'`; data from `/notifications` in the browser, live updates from the EventSource | Private per-user list that changes live; no SEO value |
| `/explore/experiences/[id]` | **SSR** | `dynamic = "force-dynamic"`, server `fetch(…, {cache:"no-store"})` to `/experiences/:id`, plus `generateMetadata` | Views, likes and comments must be current; the full story is in the HTML for search engines and link previews |
| `/explore/experiences` | **ISR** | `revalidate = 60` + `fetch(…, {next:{revalidate:60}})` | Same list for everyone; regenerated in the background so new posts appear within a minute while pages stay static-fast |
| `/guides/sharing-knowledge` | **SSG** | `generateStaticParams()` + `force-static` | Editorial content, changes only with a deployment |

Every server-rendered page shows a badge with its method and generation time. The build output confirms the methods: `ƒ` dynamic (SSR), `○ … 1m` revalidated static (ISR), `●` generated with `generateStaticParams` (SSG).

![shady-csr-notifications-sse](screenshots/shady-csr-notifications-sse.jpg)

![shady-ssr-experience](screenshots/shady-ssr-experience.jpg)

![shady-isr-experiences](screenshots/shady-isr-experiences.jpg)

![shady-ssg-guide](screenshots/shady-ssg-guide.jpg)

## 7. NestJS building blocks — where each one is used

### notification-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/notification-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/notification-service/src/notifications/notifications.controller.ts`, `apps/services/notification-service/src/notifications/notifications.stream.controller.ts` |
| Service (provider) | `apps/services/notification-service/src/notifications/notifications.service.ts` |
| DTOs | `ListNotificationsDto`, `StreamQueryDto` (in `apps/services/notification-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`), `ParseIdPipe` on every `:id` route parameter |
| Guard | `ActorGuard` on member handlers; `InternalOnlyGuard` + `ActorGuard` on the SSE controller |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/notification-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

### knowledge-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/knowledge-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/knowledge-service/src/knowledge/experiences.controller.ts`, `apps/services/knowledge-service/src/knowledge/problems.controller.ts`, `apps/services/knowledge-service/src/knowledge/reports.controller.ts` |
| Service (provider) | `apps/services/knowledge-service/src/knowledge/knowledge.service.ts` |
| DTOs | `CreateExperienceDto`, `CreateProblemDto`, `CreateResponseDto`, `CreateReportDto` (in `apps/services/knowledge-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`), `ParseIdPipe` on every `:id` route parameter |
| Guard | `InternalOnlyGuard` (global) + `ActorGuard` on create/answer/report routes |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/knowledge-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

### media-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/media-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/media-service/src/media/media.controller.ts` |
| Service (provider) | `apps/services/media-service/src/media/media.service.ts` |
| DTOs | `(raw upload: validated in MediaService — type + size)` (in `apps/services/media-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`), `ParseIdPipe` on every `:id` route parameter |
| Guard | `InternalOnlyGuard` (global) + `ActorGuard` on upload and delete |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/media-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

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
| exchange-service → **notification-service** | Ahmed Alaa | events `exchange.requested/accepted/declined/cancelled/completed/disputed/resolved` | Each member involved gets a notification, pushed live over my SSE stream. |
| wallet-service → **notification-service** | Ahmed Alaa | event `wallet.credited` | "You earned N credits" notification. |
| community-service → **notification-service** | Ahmed Alaa | events `community.joined`, `community.posted` | Owners/members are told about new members and posts. |
| mentorship-service → **notification-service** | Amr Yasser | events `mentorship.requested/responded/session.scheduled/feedback` | Mentor/mentee notifications. |
| **knowledge-service** → wallet-service | Ahmed Alaa | event `problem.solved` (webhook) | When an author accepts a solution, Ahmed's wallet gives the helper **1 contribution credit**. |
| **knowledge-service** ↔ ai-service | Amr Yasser | gateway composition `POST /ai/problem-assist` | Amr's AI extracts keywords, then my `GET /search/related` finds related experiences. |
| **knowledge-service** → profile-service | Amr Yasser | gateway `profile.batch` | Author names and avatars on every experience/problem. |

Example: a member accepts a solution (`POST /problems/:id/accept`) → knowledge-service stores `status:"solved"` and publishes
`problem.solved` → Ahmed's wallet-service credits the helper and publishes `wallet.credited` → my notification-service stores
"You earned a credit" → the helper's browser receives it through the SSE stream.

Contracts are shared in `packages/contracts` (message patterns, event names and payload types), so a change in one service is checked by the TypeScript compiler in every service that uses it.

## 9. Deployment

**Platform:** Vercel (every app is its own Vercel project built from this monorepo) · **Database:** MongoDB Atlas, one database per service · **Builds:** `turbo run build --filter=<app>` · **Functions:** `api/index.js` + `vercel.json` in each app.

### My services

| Vercel project | Deployed URL | Environment variables (names only) |
|---|---|---|
| skillbridge-1237-notification | https://skillbridge-1237-notification.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS` |
| skillbridge-1237-knowledge | https://skillbridge-1237-knowledge.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS` |
| skillbridge-1237-media | https://skillbridge-1237-media.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS` |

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
