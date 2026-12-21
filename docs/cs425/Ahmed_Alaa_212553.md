# SkillBridge — Ahmed Alaa (212553)

**Course:** CS425 Service-Oriented Computing · **Team:** Amr Yasser (242537), Shady Hany (245331), Ahmed Alaa (212553)  
**Repository:** https://github.com/amryasser017/service-project · **My services:** exchange-service, wallet-service, community-service  
**Web app:** https://skillbridge-1237-web.vercel.app · **API Gateway:** https://skillbridge-1237-gateway.vercel.app

SkillBridge is a skill-exchange, mentorship and experience-sharing platform built as a
service-oriented system: a Next.js web app, one API Gateway and eleven NestJS microservices, each
with its own MongoDB database. The team shares the **Next.js frontend, the API Gateway and the
Authentication Service**; every member owns their own microservices, real-time feature and pages.

## 1. Overview of my microservices

I own three NestJS microservices, each deployed as its own Vercel project with its own MongoDB database.

| Service | Responsibility | Database |
|---|---|---|
| **exchange-service** | Skill exchanges between members: request (paid with credits or as a direct skill swap), accept/decline, cancel, both-sided confirmation, disputes and admin resolution, reviews, plus a small **status endpoint for short polling**. | `exchange_db` |
| **wallet-service** | Time-credits: accounts, starter credits, escrow holds for open exchanges, capture/release, contribution rewards, an append-only transaction ledger and admin adjustments. Idempotent operations (safe to retry). | `wallet_db` |
| **community-service** | Learning communities: groups with roles (owner, moderator, member), posts (discussion, resource, live session, project), replies and RSVPs. | `community_db` |

All three are reached by the gateway with message patterns (`exchange.*`, `wallet.*`, `community.*`); wallet-service also offers gRPC `GetBalance` in the long-running deployment.

## 2. Architecture diagram

![Architecture of Ahmed Alaa's services](diagrams/architecture-ahmed.png)

Green: my services and their own databases. Blue (dashed): teammates' services I integrate with. Purple: my real-time path. The browser and the Next.js server only talk to the API Gateway. On Vercel the services exchange message patterns over HTTPS (`POST /_rpc`) and events as webhooks (`POST /_events`); locally the same handlers run over TCP and Redis.

## 3. API endpoints

All public paths go through the API Gateway. Every route except the public read routes needs `Authorization: Bearer <JWT>`. Errors always look like `{"statusCode": 400, "message": "…"}`.

### exchange-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/exchanges` | My exchanges | `?status=` → `{items[], people}` |
| GET | `/exchanges/:id/status` | **Short polling** status snapshot | → `{status, updatedAt, version, pollAfterMs:4000}` |
| GET | `/exchanges/:id` | One exchange with timeline | → `{exchange, people}` |
| POST | `/exchanges` | Request an exchange (CreateExchangeDto) | `{"providerId","skillId","type":"credit","durationMinutes":60,"format":"online","message"}` → exchange (credits held) |
| POST | `/exchanges/:id/respond` | Accept / decline (RespondExchangeDto) | `{"accept":true}` → exchange |
| POST | `/exchanges/:id/cancel` | Cancel (CancelExchangeDto) | `{"reason":"…"}` → exchange (credits released) |
| POST | `/exchanges/:id/confirm` | Confirm the session happened | → exchange (`completed` when both confirm; credits captured) |
| POST | `/exchanges/:id/dispute` | Open a dispute (DisputeExchangeDto) | `{"reason":"15+ chars"}` → exchange |
| POST | `/exchanges/:id/review` | Review the other member (ReviewExchangeDto) | `{"rating":5,"comment":"…"}` → exchange |
| POST | `/admin/exchanges/:id/resolve` | Admin resolves a dispute | `{"outcome":"refund_learner","note":"…"}` → exchange |

### wallet-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/wallet` | My balance (short-polled every 5 s) | → `{userId, balance, held, earned, spent, activeHolds[]}` |
| GET | `/wallet/transactions` | My ledger | `?page=1&pageSize=15` → `{items[], total}` |
| GET | `/wallet/balance` | Balance only (gRPC GetBalance locally, `wallet.get` on Vercel) | → `{balance, held, earned, spent}` |
| internal | `wallet.hold / capture / release` | Escrow used by exchange-service (HoldCreditsDto, SettleHoldDto) | `{"payerId","payeeId","amount","refId","idempotencyKey"}` → hold |
| POST | `/admin/wallet/adjust` | Admin adjustment (AdjustBalanceDto) | `{"userId","amount":5,"reason":"…"}` → account |
| GET | `/admin/ledger` | Admin ledger | → `{items[], total}` |

### community-service

| Method | Path (via the gateway) | Purpose | Request → Response (short) |
|---|---|---|---|
| GET | `/communities` | List communities | `?q=&category=` → `{items[], total}` |
| GET | `/communities/mine` | Communities I joined | → `{items[]}` |
| GET | `/communities/:idOrSlug` | Community with posts | → `{group, posts[], people}` |
| POST | `/communities` | Create (CreateCommunityDto) | `{"name","tagline","description","category","color"}` → group |
| PATCH / DELETE | `/communities/:id` | Edit / remove (owner) | → group / `{"removed":true}` |
| POST | `/communities/:id/join` | Join | → group (`myRole:"member"`) |
| POST | `/communities/:id/leave` | Leave | → group |
| POST | `/communities/:id/posts` | Post (CreatePostDto) | `{"kind":"discussion","title","body"}` → post |
| POST | `/communities/posts/:postId/replies` | Reply | `{"body":"…"}` → post |
| POST | `/communities/posts/:postId/rsvp` | RSVP to a live session | → post (`attending:true`) |
| DELETE | `/communities/posts/:postId` | Delete a post | → `{"removed":true}` |

**Internal message patterns** (gateway/services → my services): `exchange.create/list/get/status/respond/cancel/confirm/dispute/review`, `exchange.admin.resolve/list`, `wallet.get/transactions/hold/capture/release`, `wallet.admin.adjust/ledger`, `community.groups.list/get/create/update/remove/join/leave/mine`, `community.posts.list/create/reply/rsvp/remove`

### Full examples (recorded from the running system)

**GET /exchanges/exc_udgvqlamis8u/status**

```http
GET /exchanges/exc_udgvqlamis8u/status
Authorization: Bearer <JWT>
```

Response `200`:

```json
{
  "id": "exc_udgvqlamis8u",
  "status": "accepted",
  "updatedAt": "2026-12-21T22:24:16.466Z",
  "confirmations": {},
  "reviews": 0,
  "version": "accepted|2026-12-21T22:24:16.466Z|0|0",
  "pollAfterMs": 4000
}
```

**GET /wallet**

```http
GET /wallet
Authorization: Bearer <JWT>
```

Response `200`:

```json
{
  "userId": "usr_fvg7gg8n9mmz",
  "balance": 2,
  "createdAt": "2026-12-14T19:12:33.518Z",
  "earned": 0,
  "held": 1,
  "spent": 0,
  "updatedAt": "2026-12-21T22:24:08.191Z",
  "available": 2,
  "activeHolds": [
    {
      "id": "hold_b4zv8jld9h2t",
      "payerId": "usr_fvg7gg8n9mmz",
      "payeeId": "usr_vc7ie1kshd5p",
      "amount": 1,
      "status": "held",
      "refType": "exchange",
      "refId": "exc_udgvqlamis8u",
      "idempotencyKey": "exchange-hold:exc_udgvqlamis8u",
      "createdAt": "2026-12-21T22:24:08.192Z"
    }
  ]
}
```

**POST /communities/grp_axiaoi71vzjd/posts**

```http
POST /communities/grp_axiaoi71vzjd/posts
Authorization: Bearer <JWT>
{
  "kind": "discussion",
  "title": "Weekly study plan",
  "body": "Who wants to practise loops together on Thursday evening?"
}
```

Response `201`:

```json
{
  "id": "pst_7klglufpe1cb",
  "groupId": "grp_axiaoi71vzjd",
  "authorId": "usr_vc7ie1kshd5p",
  "kind": "discussion",
  "title": "Weekly study plan",
  "body": "Who wants to practise loops together on Thursday evening?",
  "attendees": [],
  "replies": [],
  "replyCount": 0,
  "pinned": false,
  "…": "3 more fields"
}
```

## 4. Database schemas

Each service owns its database; no other service reads it directly (database-per-service). Documents use string ids (`usr_…`, `msg_…`) instead of exposing MongoDB `_id`.

*Database `exchange_db`*

**Collection `exchanges`**

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique |
| `type` | enum | credit · direct |
| `status` | enum | pending · accepted · declined · cancelled · completed · disputed · resolved |
| `requesterId, providerId` | string |  |
| `participants` | string[] | index {participants, updatedAt} |
| `skill, returnSkill` | object | {id, name, category} copied from profile-service |
| `credits` | number | 1 per started hour |
| `holdId` | string? | wallet hold |
| `durationMinutes, scheduledAt, format, message` |  |  |
| `confirmations` | map | userId → ISO date |
| `reviews[]` | object[] | {fromId, toId, rating, comment, createdAt} |
| `dispute` | object? | {byId, reason, outcome, note, resolvedBy} |
| `timeline[]` | object[] | {at, by, action, note} |
| `createdAt, updatedAt` | ISO date | `updatedAt` is part of the short-polling version |


*Database `wallet_db`*

**Collection `accounts`**

| Field | Type | Notes |
|---|---|---|
| `userId` | string | unique |
| `balance, held, earned, spent` | number | balance never below 0 (conditional update) |
| `createdAt, updatedAt` | ISO date |  |


*Database `wallet_db`*

**Collection `holds`**

| Field | Type | Notes |
|---|---|---|
| `id` | string |  |
| `payerId, payeeId` | string |  |
| `amount` | number |  |
| `status` | enum | held · captured · released |
| `refType, refId` | string | e.g. exchange id |
| `idempotencyKey` | string | unique: a retried hold is not taken twice |
| `reason, settledAt` | string? |  |


*Database `wallet_db`*

**Collection `transactions`**

| Field | Type | Notes |
|---|---|---|
| `id, userId` | string |  |
| `type` | enum | welcome · hold · refund · earn · settled · contribution · admin_adjustment |
| `amount, balanceAfter` | number |  |
| `description` | string |  |
| `ref` | object? | {type, id} |
| `counterpartyId` | string? |  |
| `idempotencyKey` | string? | unique sparse |
| `createdAt` | ISO date |  |


*Database `community_db`*

**Collection `groups`**

| Field | Type | Notes |
|---|---|---|
| `id, slug` | string | slug unique |
| `name, tagline, description, category, color, icon, guidelines` | string |  |
| `ownerId` | string |  |
| `members[]` | object[] | {userId, role: owner · moderator · member, joinedAt} |
| `memberCount, postCount` | number |  |
| `status` | enum | active · archived |
| `lastActivityAt` | ISO date |  |


*Database `community_db`*

**Collection `posts`**

| Field | Type | Notes |
|---|---|---|
| `id, groupId, authorId` | string |  |
| `kind` | enum | discussion · resource · session · project |
| `title, body, link` | string |  |
| `eventAt` | ISO date? | live sessions |
| `attendees` | string[] | RSVPs |
| `replies[]` | object[] | {id, authorId, body, createdAt} |
| `replyCount` | number |  |
| `pinned` | boolean |  |


## 5. Real-time feature — HTTP short polling

**Method:** HTTP short polling

**Why this method**

An exchange changes state only a few times in its life (accepted, confirmed, completed …) and a wallet
balance changes rarely, so a delay of a few seconds is fine. Short polling is the simplest method that is
reliable everywhere: each check is an ordinary, short, cacheable request that fits serverless functions
perfectly (no connection is held open). To keep it cheap, the status endpoint returns a tiny snapshot with
a **version** string; the page re-downloads the full exchange only when the version changes. Polling also pauses
while the tab is hidden.

**Event flow**

1. The member opens an exchange (`/exchanges/[id]`, CSR) — the page loads the full exchange once.
2. Every **4 s** (`usePolling` hook in `apps/client/lib/hooks.ts`) it calls `GET /exchanges/:id/status`.
3. The gateway forwards `exchange.status` to exchange-service, which checks the user takes part and answers
   `{status, updatedAt, version:"pending|2026-…|0|0", pollAfterMs:4000}`.
4. The other member accepts (`POST /exchanges/:id/respond`) → exchange-service updates the document (`updatedAt`).
5. The next poll returns a different `version` → the page shows "This exchange was updated: accepted", reloads the
   exchange and the wallet balance. The header shows "Live status · checked 22:10:57".
6. The wallet page polls `GET /wallet` every **5 s**, so credits earned from a completed exchange appear without reload.

![HTTP short polling in action](screenshots/ahmed-csr-exchange-shortpoll.jpg)

**How to test it**

- Open an exchange you requested; in another browser sign in as the teacher and accept it. Within ≤4 s the first
  browser shows the toast and the new status. The *Live status · checked hh:mm:ss* label changes every 4 s.
- With curl, repeat the call and watch `version` change after the other member acts:

```bash
watch -n 4 'curl -s -H "Authorization: Bearer $TOKEN" $API/exchanges/$EXID/status'
```
- Automated: the browser test measured the update **4.3 s** after the other member accepted.

**Code:** `apps/services/exchange-service/src/exchange/exchange.service.ts` (`status`), `exchange.controller.ts` (`EXCHANGE.status`); gateway `apps/api-gateway/src/routes/exchange.routes.ts` (`GET exchanges/:id/status`); client `apps/client/lib/hooks.ts` (`usePolling`), `app/exchanges/[id]/page.tsx`, `app/wallet/page.tsx`.

The team uses three different methods: long polling (Amr), Server-Sent Events (Shady), short polling (Ahmed).

## 6. Next.js pages and rendering methods

| Page | Method | How it is built | Why this method |
|---|---|---|---|
| `/wallet · /exchanges/[id]` | **CSR** | `'use client'`; data fetched in the browser with the member's JWT; short polling with `usePolling` | Private, per-user data behind login that must refresh by itself |
| `/explore/communities/[slug]` | **SSR** | `dynamic = "force-dynamic"`, server `fetch(…, {cache:"no-store"})` to `/communities/:slug` | Member count and newest posts must be current; public and indexable |
| `/explore/communities` | **ISR** | `revalidate = 60` + `fetch(…, {next:{revalidate:60}})` | Same for everyone, changes rarely: static speed, refreshed each minute |
| `/guides/credits` | **SSG** | `generateStaticParams()` + `force-static` | Explains the credit rules; changes only with a deployment |

Every server-rendered page shows a badge with its method and generation time. The build output confirms the methods: `ƒ` dynamic (SSR), `○ … 1m` revalidated static (ISR), `●` generated with `generateStaticParams` (SSG).

![ahmed-csr-exchange-shortpoll](screenshots/ahmed-csr-exchange-shortpoll.jpg)

![ahmed-csr-wallet](screenshots/ahmed-csr-wallet.jpg)

![ahmed-ssr-community](screenshots/ahmed-ssr-community.jpg)

![ahmed-isr-communities](screenshots/ahmed-isr-communities.jpg)

![ahmed-ssg-guide](screenshots/ahmed-ssg-guide.jpg)

## 7. NestJS building blocks — where each one is used

### exchange-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/exchange-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/exchange-service/src/exchange/exchange.controller.ts` |
| Service (provider) | `apps/services/exchange-service/src/exchange/exchange.service.ts` |
| DTOs | `CreateExchangeDto`, `RespondExchangeDto`, `CancelExchangeDto`, `DisputeExchangeDto`, `ReviewExchangeDto` (in `apps/services/exchange-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`) |
| Guard | `ActorGuard` on every member handler |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/exchange-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

### wallet-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/wallet-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/wallet-service/src/wallet/wallet.controller.ts` |
| Service (provider) | `apps/services/wallet-service/src/wallet/wallet.service.ts` |
| DTOs | `HoldCreditsDto`, `SettleHoldDto`, `AdjustBalanceDto` (in `apps/services/wallet-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`) |
| Guard | `ActorGuard` on get/transactions/adjust/ledger (+ `requireAdmin` for admin) |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/wallet-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

### community-service

| Building block | Where (file) |
|---|---|
| Module | `apps/services/community-service/src/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |
| Controller | `apps/services/community-service/src/community/community.controller.ts` |
| Service (provider) | `apps/services/community-service/src/community/community.service.ts` |
| DTOs | `CreateCommunityDto`, `CreatePostDto` (in `apps/services/community-service/src/…/dto/`) |
| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`) |
| Guard | `ActorGuard` on all member actions |
| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |
| Entry points | `apps/services/community-service/src/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |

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
| **exchange-service** → profile-service | Amr Yasser | synchronous message pattern `profile.get` (`POST /_rpc`) | Before creating an exchange I fetch the teacher's offered skill from Amr's service, validate it and copy its name/category. |
| **exchange-service** → profile-service | Amr Yasser | events `exchange.completed`, `exchange.resolved` | Amr's service updates both members' teaching/learning statistics. |
| **exchange / wallet / community** → notification-service | Shady Hany | events `exchange.*`, `wallet.credited`, `community.joined/posted` | Shady's service notifies the right members, live over SSE. |
| knowledge-service → **wallet-service** | Shady Hany | event `problem.solved` (webhook `POST /_events`) | I give the helper 1 contribution credit (idempotent: a re-delivered event pays once). |
| auth-service → **wallet-service** (shared) | team | event `user.registered` | Every new member gets 3 starter credits. |

Example: `POST /exchanges` → exchange-service calls Amr's `profile.get` → asks my wallet-service to **hold** the credits
(`wallet.hold`) → saves the exchange → publishes `exchange.requested` → Shady's notification-service tells the teacher (SSE).
When both confirm, the hold is **captured**, `exchange.completed` updates Amr's statistics, and the learner's polling page shows *completed*.

Contracts are shared in `packages/contracts` (message patterns, event names and payload types), so a change in one service is checked by the TypeScript compiler in every service that uses it.

## 9. Deployment

**Platform:** Vercel (every app is its own Vercel project built from this monorepo) · **Database:** MongoDB Atlas, one database per service · **Builds:** `turbo run build --filter=<app>` · **Functions:** `api/index.js` + `vercel.json` in each app.

### My services

| Vercel project | Deployed URL | Environment variables (names only) |
|---|---|---|
| skillbridge-1237-exchange | https://skillbridge-1237-exchange.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS`, `PROFILE_SERVICE_URL`, `WALLET_SERVICE_URL` |
| skillbridge-1237-wallet | https://skillbridge-1237-wallet.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS` |
| skillbridge-1237-community | https://skillbridge-1237-community.vercel.app | `TRANSPORT`, `MONGODB_URI`, `INTERNAL_TOKEN`, `EVENT_SUBSCRIBER_URLS` |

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
