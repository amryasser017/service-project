"""Builds the CS425 documentation: one document per team member, exactly the 10 required sections.

Output: docs/cs425/<member>.md (readable on GitHub) and docs/cs425/<member>.html (printed to PDF).
Request/response examples come from docs/cs425/api-examples.json, recorded from the running system.
Deployment URLs come from deploy/vercel/urls.json once the deploy script has run."""
import json, os, re, html
import markdown

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
DOCS = os.path.join(ROOT, 'docs/cs425')
EX = json.load(open(os.path.join(DOCS, 'api-examples.json')))
URLS_FILE = os.path.join(ROOT, 'deploy/vercel/urls.json')
URLS = json.load(open(URLS_FILE)) if os.path.exists(URLS_FILE) else {}
REPO = 'https://github.com/amryasser017/service-project'


def short(v, n=220):
    s = json.dumps(v, ensure_ascii=False)
    return s if len(s) <= n else s[:n] + ' …'


def trim(v, depth=0):
    """Keeps examples readable: long lists are cut to 1 item, long strings shortened."""
    if isinstance(v, list):
        if depth >= 2: return f'[… {len(v)} items]'
        return [trim(x, depth + 1) for x in v[:1]] + ([f'… {len(v) - 1} more'] if len(v) > 1 else [])
    if isinstance(v, dict):
        if depth >= 3: return '{…}'
        items = list(v.items())
        out = {k: trim(x, depth + 1) for k, x in items[:10]}
        if len(items) > 10: out['…'] = f'{len(items) - 10} more fields'
        return out
    if isinstance(v, str) and len(v) > 90:
        return v[:87] + '…'
    return v


def example(key, title=None):
    e = EX[key]
    req = f"{e['method']} {e['path']}"
    body = f"\n{json.dumps(e['body'], indent=2, ensure_ascii=False)}" if e.get('body') else ''
    resp = json.dumps(trim(e['data']), indent=2, ensure_ascii=False)
    return f"**{title or req}**\n\n```http\n{req}\nAuthorization: Bearer <JWT>{body}\n```\n\nResponse `{e['status']}`:\n\n```json\n{resp}\n```\n"


def url(key):
    u = URLS.get(key, {}).get('url')
    return u if u else '_(added after deployment)_'


# ----------------------------------------------------------------------------------- shared text
SHARED_INTRO = """SkillBridge is a skill-exchange, mentorship and experience-sharing platform built as a
service-oriented system: a Next.js web app, one API Gateway and eleven NestJS microservices, each
with its own MongoDB database. The team shares the **Next.js frontend, the API Gateway and the
Authentication Service**; every member owns their own microservices, real-time feature and pages."""

NEST_BLOCKS_INTRO = """The reusable blocks live in `packages/service-kit/src/building-blocks.ts` and are applied in each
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
"""

SERVICE_FILES = {
    'profile-service': ['profile/profile.service.ts'], 'mentorship-service': ['mentorship/mentorship.service.ts'], 'messaging-service': ['messaging/messaging.service.ts'],
    'ai-service': ['ai/ai.service.ts', 'ai/budget.service.ts', 'ai/claude.client.ts'], 'notification-service': ['notifications/notifications.service.ts'],
    'knowledge-service': ['knowledge/knowledge.service.ts'], 'media-service': ['media/media.service.ts'], 'exchange-service': ['exchange/exchange.service.ts'],
    'wallet-service': ['wallet/wallet.service.ts'], 'community-service': ['community/community.service.ts'],
}

ENV_COMMON = ['TRANSPORT', 'MONGODB_URI', 'INTERNAL_TOKEN', 'EVENT_SUBSCRIBER_URLS']

RUN_LOCAL = """**Requirements:** Node.js 22+, Docker Desktop (for MongoDB and Redis).

```bash
git clone {repo}.git && cd service-project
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
"""


def page_table(pages):
    rows = '\n'.join(f"| `{p}` | **{m}** | {how} | {why} |" for p, m, how, why in pages)
    return f"| Page | Method | How it is built | Why this method |\n|---|---|---|---|\n{rows}\n"


def endpoints_table(rows):
    out = '| Method | Path (via the gateway) | Purpose | Request → Response (short) |\n|---|---|---|---|\n'
    for m, p, purpose, ex in rows:
        out += f"| {m} | `{p}` | {purpose} | {ex} |\n"
    return out


def schema_table(coll, fields):
    out = f"**Collection `{coll}`**\n\n| Field | Type | Notes |\n|---|---|---|\n"
    for f, t, n in fields:
        out += f"| `{f}` | {t} | {n} |\n"
    return out + '\n'


def blocks_table(svc, controller_files, dtos, guards, extra=''):
    base = f'apps/services/{svc}/src'
    return (f"| Building block | Where (file) |\n|---|---|\n"
            f"| Module | `{base}/app.module.ts` (imports DatabaseModule, EventBusModule; registers controllers + providers) |\n"
            f"| Controller | {', '.join(f'`{base}/{c}`' for c in controller_files)} |\n"
            f"| Service (provider) | {', '.join(f'`{base}/{f}`' for f in SERVICE_FILES[svc])} |\n"
            f"| DTOs | {', '.join(f'`{d}`' for d in dtos)} (in `{base}/…/dto/`) |\n"
            f"| Pipes | `ZodValidationPipe` (`@Payload(new ZodValidationPipe(Dto))` / `@Body(...)`){extra} |\n"
            f"| Guard | {guards} |\n"
            f"| Interceptor | `LoggingInterceptor` on the controller class (`@UseInterceptors`) |\n"
            f"| Entry points | `{base}/service.ts` (start options), `src/main.ts` (server), `api/index.js` (Vercel) |\n")


def env_table(rows):
    out = '| Vercel project | Deployed URL | Environment variables (names only) |\n|---|---|---|\n'
    for key, name, env in rows:
        u = URLS.get(key, {}).get('url')
        if u: name = name.replace(f'skillbridge-…-{key}', u.split('//')[1].split('.')[0])
        out += f"| {name} | {url(key)} | {', '.join(f'`{e}`' for e in env)} |\n"
    return out


# ----------------------------------------------------------------------------------- members
MEMBERS = {}

MEMBERS['amr'] = dict(
    name='Amr Yasser', sid='242537', file='Amr_Yasser_242537',
    services=['profile-service', 'mentorship-service', 'messaging-service', 'ai-service'],
    overview="""I own four NestJS microservices. Each is deployed as its own Vercel project and owns its own MongoDB database.

| Service | Responsibility | Database |
|---|---|---|
| **profile-service** | Member profiles, skills offered/wanted, skill search, matching, mentor directory, skill categories. Keeps teaching/learning statistics up to date from events. | `profile_db` |
| **mentorship-service** | Mentorship requests (traditional and reverse), accept/decline, sessions, feedback and mentor reviews. | `mentorship_db` |
| **messaging-service** | One-to-one conversations (direct, exchange or mentorship context), messages, unread counts and **long polling** for live chat. | `messaging_db` |
| **ai-service** | AI assistants (experience writer, problem analysis, learning path, match explanation) with a daily cost guard and an offline fallback when no API key is set. | `ai_db` |

The gateway calls them with message patterns (`profile.*`, `mentorship.*`, `messaging.*`) and HTTP routes (`/ai/*`).""",
    endpoints=[
        ('profile-service', [
            ('GET', '/profiles/me', 'My full profile', '→ `{userId, name, headline, skillsOffered[], skillsWanted[], mentor, stats}`'),
            ('PATCH', '/profiles/me', 'Edit my profile (UpdateProfileDto)', '`{"headline":"…"}` → updated profile'),
            ('POST', '/profiles/me/skills', 'Add a skill I offer or want', '`{"kind":"offered","name":"Python","category":"…","level":"advanced"}` → skill'),
            ('PATCH', '/profiles/me/skills/:kind/:skillId', 'Edit one of my skills', '`{"level":"expert"}` → skill'),
            ('DELETE', '/profiles/me/skills/:kind/:skillId', 'Remove a skill', '→ `{"removed":true}`'),
            ('PUT', '/profiles/me/mentor', 'Mentor settings (UpdateMentorDto)', '`{"enabled":true,"expertise":["Python"],"bio":"…"}` → mentor profile'),
            ('GET', '/profiles/:userId', 'Public profile (+ contributions)', '→ `{profile, contributions, reviews, experiences}`'),
            ('GET', '/people', 'Member directory with filters', '`?q=&careerStage=` → `{items[], total}`'),
            ('GET', '/skills', 'Search skills offered/wanted', '`?q=python` → `{items:[{skill, person}]}`'),
            ('GET', '/skills/categories', 'Skill categories', '→ `[{id, name, slug, skillCount}]`'),
            ('GET', '/matches', 'People whose skills match mine', '→ `{items:[{person, theyTeach[], youTeach[]}]}`'),
            ('GET', '/mentors', 'Mentor directory', '→ `{items:[{userId, name, mentorProfile}], total}`'),
        ]),
        ('mentorship-service', [
            ('POST', '/mentorships', 'Request mentorship (RequestMentorshipDto)', '`{"mentorId","direction","topic","goals","message"}` → mentorship'),
            ('GET', '/mentorships', 'My mentorships (as mentor or mentee)', '→ `{items[], people}`'),
            ('GET', '/mentorships/:id', 'One mentorship with sessions', '→ `{mentorship, sessions[], people}`'),
            ('POST', '/mentorships/:id/respond', 'Mentor accepts or declines', '`{"accept":true}` → mentorship'),
            ('POST', '/mentorships/:id/end', 'End a mentorship', '`{"note":"…"}` → mentorship'),
            ('POST', '/mentorships/:id/sessions', 'Schedule a session (ScheduleSessionDto)', '`{"scheduledAt","durationMinutes","agenda"}` → session'),
            ('PATCH', '/mentorships/sessions/:sessionId', 'Complete/cancel a session', '`{"status":"completed"}` → session'),
            ('POST', '/mentorships/sessions/:sessionId/feedback', 'Rate a session', '`{"rating":5,"comment":"…"}` → session'),
        ]),
        ('messaging-service', [
            ('GET', '/conversations', 'My conversations', '→ `{items:[{id, participantIds, lastMessage, unreadCount}], people}`'),
            ('POST', '/conversations', 'Open/reuse a conversation (OpenConversationDto)', '`{"userId":"usr_…"}` → `{conversation}`'),
            ('GET', '/conversations/unread', 'Unread message count', '→ `{"total":2}`'),
            ('GET', '/conversations/:id', 'Messages of a conversation (paged)', '`?before=` → `{conversation, messages:{items, hasMore}, people}`'),
            ('GET', '/conversations/:id/poll', '**Long polling** (PollMessagesDto)', '`?after=<ISO>` → held ≤25 s → `{items[], cursor, timedOut}`'),
            ('POST', '/conversations/:id/messages', 'Send a message (SendMessageDto)', '`{"body":"Hi","clientId":"c-1"}` → message'),
            ('POST', '/conversations/:id/read', 'Mark as read', '→ `{"unread":0}`'),
        ]),
        ('ai-service', [
            ('GET', '/ai/status', 'Is AI enabled, today\'s budget', '→ `{enabled, model, dailyLimitPerUser, budgetUsd, remainingUsd}`'),
            ('POST', '/ai/experience-assist', 'Turn notes into a structured experience', '`{"text":"…80+ chars"}` → `{source, result}`'),
            ('POST', '/ai/problem-assist', 'Analyse a problem + related experiences', '`{"title","description"}` → `{result, related[]}`'),
            ('POST', '/ai/learning-path', 'Suggested learning steps', '`{"goal":"…","interests":[]}` → `{result:{steps[]}}`'),
            ('POST', '/ai/match-explain', 'Why two members match', '`{"me":{…},"them":{…}}` → `{result:{summary, sessionIdeas[]}}`'),
        ]),
    ],
    examples=['profile.update', 'mentorship.request', 'messaging.send', 'messaging.poll', 'ai.learning'],
    patterns="`profile.me`, `profile.get`, `profile.batch`, `profile.update`, `profile.skill.add/update/remove`, `profile.skills.search`, `profile.matches`, `profile.mentors`, `profile.mentor.update`, `profile.categories`, `profile.directory`, `mentorship.request/list/get/respond/end`, `mentorship.session.schedule/update/feedback`, `mentorship.mentor.reviews`, `messaging.conversations/open/get/messages/send/read/unread/poll`",
    schemas=[
        ('profile_db', 'profiles', [('userId', 'string', 'unique, same id as the auth account'), ('name, headline, bio, location', 'string', ''), ('languages, fields, interests', 'string[]', ''),
            ('careerStage', 'enum', 'student · graduate · early_career · experienced · retired'), ('yearsExperience, avatarHue', 'number', ''),
            ('skillsOffered[]', 'object[]', '{id, key, name, category, level, description, teachingExperience, availability, format, language, createdAt}'),
            ('skillsWanted[]', 'object[]', '{id, key, name, category, currentLevel, objective, format, language, createdAt}'),
            ('mentor', 'object', '{enabled, expertise[], topics[], availability, format, bio, directions[], rating, ratingCount}'),
            ('stats', 'object', '{sessionsTaught, sessionsLearned} (updated by exchange events)'), ('createdAt, updatedAt', 'ISO date', '')]),
        ('mentorship_db', 'mentorships', [('id', 'string', 'unique'), ('mentorId, menteeId', 'string', 'user ids'), ('participants', 'string[]', 'for "my mentorships" queries'),
            ('direction', 'enum', 'traditional · reverse'), ('topic, goals, message', 'string', ''), ('status', 'enum', 'pending · active · declined · ended · cancelled'),
            ('responseNote, endNote', 'string?', ''), ('createdAt, updatedAt, startedAt, endedAt', 'ISO date', '')]),
        ('mentorship_db', 'sessions', [('id, mentorshipId', 'string', ''), ('mentorId, menteeId', 'string', ''), ('scheduledAt', 'ISO date', ''), ('durationMinutes', 'number', ''),
            ('agenda, meetingLink, notes', 'string', ''), ('status', 'enum', 'scheduled · completed · cancelled'), ('feedback[]', 'object[]', '{fromId, role, rating 1–5, comment, createdAt}'), ('createdBy, createdAt', '', '')]),
        ('messaging_db', 'conversations', [('id', 'string', 'unique'), ('key', 'string', 'unique: sorted participant ids + context, so a pair reuses one conversation'),
            ('kind', 'enum', 'direct · exchange · mentorship'), ('participantIds', 'string[]', 'indexed'), ('context', 'object?', '{type, id, title}'),
            ('lastMessage', 'object?', '{body, senderId, createdAt}'), ('unread', 'map', 'userId → unread count'), ('createdAt, updatedAt', 'ISO date', '')]),
        ('messaging_db', 'messages', [('id', 'string', 'unique'), ('conversationId', 'string', 'index {conversationId, createdAt} — used by long polling'), ('senderId', 'string', ''),
            ('body', 'string', '1–4000 chars'), ('clientId', 'string?', 'idempotency: the same send is stored once'), ('createdAt', 'ISO date', 'the long-poll cursor')]),
        ('ai_db', 'usage', [('task', 'string', 'experience · problem · learning · match'), ('userId, day', 'string', 'per-user daily limits'), ('inputTokens, outputTokens', 'number', ''),
            ('costUsd', 'number', 'summed for the daily budget'), ('model, at', 'string', '')]),
    ],
    realtime=dict(
        method='HTTP long polling',
        why="""Chat needs messages within about a second, but Vercel functions cannot keep WebSockets open.
Long polling gives near-instant delivery over ordinary HTTP requests: the server *holds* the request until
there is something new, so there is no wasted traffic while nobody writes (unlike short polling every second),
and it works through every proxy and on serverless hosting. Messages are stored in MongoDB first, so any
function instance can answer the poll (no shared memory needed).""",
        flow="""1. The browser opens a conversation (`/messages?c=…`, CSR page) and loads its history.
2. It sends `GET /conversations/:id/poll?after=<createdAt of the last message>` to the API Gateway.
3. The gateway verifies the JWT and calls messaging-service (`messaging.poll`, 30 s timeout).
4. messaging-service (`MessagingService.poll`) validates the input with `PollMessagesDto`, checks the user is a participant,
   then queries `{conversationId, createdAt > after}` every 0.8 s for up to **25 s**.
5. When the other member sends a message (`POST /conversations/:id/messages`), it is saved, and the waiting
   poll finds it on its next check and answers `{items:[message], cursor}`.
6. The browser shows the message, marks it read, and **immediately sends the next poll** with the new cursor.
   If nothing arrives in 25 s the poll answers `{items:[], timedOut:true}` and the loop continues.""",
        test="""- Open the app in two browsers (e.g. normal + private window) as two members, open the same conversation
  and send a message: it appears in the other window within about a second, without reload.
- Or with curl: start a poll, then send a message from another terminal; the first command returns at that moment:

```bash
curl -H "Authorization: Bearer $TOKEN_B" "$API/conversations/$CID/poll?after=2026-12-21T00:00:00.000Z"
curl -X POST -H "Authorization: Bearer $TOKEN_A" -H "content-type: application/json" \\
     -d '{"body":"hello"}' "$API/conversations/$CID/messages"
```
- Automated: Selenium `S3-SEL-10` (receiver sees the message live) and the smoke test step
  *"deliver a message live to the other member"* both pass.""",
        code='`apps/services/messaging-service/src/messaging/messaging.service.ts` (`poll`), `…/dto/poll-messages.dto.ts`, gateway `apps/api-gateway/src/routes/messaging.routes.ts` (`GET :id/poll`), client `apps/client/app/messages/page.tsx` (poll loop).',
        shot='amr-csr-messages-longpoll'),
    pages=[('/messages', 'CSR', "`'use client'` component; loads conversations with `fetch` in the browser and runs the long-poll loop", 'Private, per-user and constantly changing data behind login; must update live without reloading'),
           ('/explore/people/[id]', 'SSR', '`export const dynamic = "force-dynamic"`, server `fetch(…, {cache:"no-store"})` to `/profiles/:id`', 'Public profile must always show the latest skills/reviews and be fully indexable / shareable'),
           ('/explore/mentors', 'ISR', '`export const revalidate = 60`, server `fetch(…, {next:{revalidate:60}})` to `/mentors`', 'Same for every visitor and changes slowly: static speed, refreshed every minute'),
           ('/guides/mentorship', 'SSG', '`generateStaticParams()` + `dynamic = "force-static"`; HTML built once at build time', 'Content only changes with a new deployment')],
    page_shots=['amr-csr-messages-longpoll', 'amr-ssr-person', 'amr-isr-mentors', 'amr-ssg-guide'],
    blocks=[('profile-service', ['profile/profile.controller.ts'], ['UpdateProfileDto', 'OfferedSkillDto', 'WantedSkillDto', 'UpdateMentorDto'], '`ActorGuard` on every handler that needs the signed-in user (`@UseGuards(ActorGuard)`)'),
            ('mentorship-service', ['mentorship/mentorship.controller.ts'], ['RequestMentorshipDto', 'ScheduleSessionDto'], '`ActorGuard` on all member handlers'),
            ('messaging-service', ['messaging/messaging.controller.ts'], ['OpenConversationDto', 'SendMessageDto', 'PollMessagesDto'], '`ActorGuard` on all handlers except health'),
            ('ai-service', ['ai/ai.controller.ts'], ['ExperienceAssistDto', 'ProblemAssistDto', 'LearningPathDto', 'MatchExplainDto'], '`InternalOnlyGuard` (global, only the gateway may call) + `ActorGuard` on the assistants')],
    integration="""| With | Teammate | How | What happens |
|---|---|---|---|
| exchange-service → **profile-service** | Ahmed Alaa | synchronous message pattern `profile.get` (`POST /_rpc`) | When a member requests an exchange, exchange-service asks my service for the teacher's offered skill and name to validate the request and copy the skill. |
| exchange-service → **profile-service** | Ahmed Alaa | events `exchange.completed`, `exchange.resolved` (webhook `POST /_events`) | My service increases `stats.sessionsTaught` / `sessionsLearned` of both members. |
| **mentorship-service** → notification-service | Shady Hany | events `mentorship.requested`, `.responded`, `.session.scheduled`, `.feedback` | Shady's service creates the notifications; the member sees them live over SSE. |
| auth-service → **profile-service** (shared) | team | events `user.registered`, `user.updated` | A profile is created for every new account and kept in sync. |
| API Gateway composition | team | `GatewayService.people()` calls `profile.batch` | Every list in the app (experiences, exchanges, conversations) shows names/avatars from my profile-service. |

Example: `POST /exchanges` (Ahmed) → exchange-service calls `profile.get` on my service → `{ userId, name, skillsOffered[] }` →
exchange is created → `exchange.requested` event → notification for the teacher (Shady) → when completed, `exchange.completed` →
my profile-service updates both members' statistics.""",
    deploy_keys=[('profile', ENV_COMMON), ('mentorship', ENV_COMMON + ['PROFILE_SERVICE_URL']), ('messaging', ENV_COMMON), ('ai', ENV_COMMON + ['ANTHROPIC_API_KEY (optional)', 'AI_MODEL (optional)'])],
)

MEMBERS['shady'] = dict(
    name='Shady Hany', sid='245331', file='Shady_Hany_245331',
    services=['notification-service', 'knowledge-service', 'media-service'],
    overview="""I own three NestJS microservices, each deployed as its own Vercel project with its own MongoDB database.

| Service | Responsibility | Database |
|---|---|---|
| **notification-service** | Event-driven notifications: listens to the domain events of all other services, decides who must be told, stores notifications, and serves the **Server-Sent Events** stream that pushes them live to the browser. | `notification_db` |
| **knowledge-service** | Experience legacy (shared experiences and case studies), problems and solutions, comments, likes/saves/follows, related-content search and content reports for moderation. | `knowledge_db` |
| **media-service** | File uploads for experiences (images, video, audio, PDF) with type/size limits, stored in GridFS, streamed back with HTTP range support. | `media_db` (GridFS bucket `uploads`) |

notification-service is reached with message patterns (`notification.*`) plus an HTTP SSE route; knowledge and media are HTTP services behind the gateway.""",
    endpoints=[
        ('notification-service', [
            ('GET', '/notifications', 'My notifications (ListNotificationsDto)', '`?limit=40&unread=true` → `{items[], unread}`'),
            ('GET', '/notifications/stream', '**SSE stream** (StreamQueryDto)', '`?access_token=<JWT>&since=` → `text/event-stream`: `event: notifications` `data: {items[], unread}`'),
            ('POST', '/notifications/read-all', 'Mark all as read', '→ `{"unread":0}`'),
            ('POST', '/notifications/:id/read', 'Mark one as read', '→ `{"unread":3}`'),
        ]),
        ('knowledge-service', [
            ('GET', '/experiences', 'List/search experiences', '`?q=&category=&sort=recent` → `{items[], total, people}`'),
            ('GET', '/experiences/facets', 'Categories/fields for filters', '→ `{categories[], fields[]}`'),
            ('GET', '/experiences/saved', 'My saved experiences', '→ `{items[]}`'),
            ('GET', '/experiences/:id', 'One experience + comments + related', '→ `{experience, comments[], related[], people}`'),
            ('POST', '/experiences', 'Share an experience (CreateExperienceDto)', '`{"title","field","category","summary","challenge","approach","lessons"}` → experience'),
            ('PATCH', '/experiences/:id', 'Edit my experience', '`{"summary":"…"}` → experience'),
            ('DELETE', '/experiences/:id', 'Delete my experience', '→ `{"deleted":true}`'),
            ('POST', '/experiences/:id/like', 'Like / unlike', '→ `{"liked":true,"likeCount":4}`'),
            ('POST', '/experiences/:id/save', 'Save / unsave', '→ `{"saved":true}`'),
            ('POST', '/experiences/:id/comments', 'Comment (CreateResponseDto)', '`{"kind":"comment","body":"…"}` → response'),
            ('GET', '/problems', 'List problems', '`?status=open` → `{items[], total}`'),
            ('GET', '/problems/:id', 'Problem + responses + related experiences', '→ `{problem, responses[], related[], people}`'),
            ('POST', '/problems', 'Ask for help (CreateProblemDto)', '`{"title","field","category","context","challenge","tried","helpNeeded"}` → problem'),
            ('PATCH / DELETE', '/problems/:id', 'Edit / delete my problem', '→ problem / `{"deleted":true}`'),
            ('POST', '/problems/:id/follow', 'Follow a problem', '→ `{"following":true}`'),
            ('POST', '/problems/:id/responses', 'Answer (CreateResponseDto)', '`{"kind":"solution","body":"…"}` → response'),
            ('POST', '/problems/:id/accept', 'Accept a solution (author)', '`{"responseId"}` → problem `status:"solved"` + `problem.solved` event'),
            ('POST', '/responses/:id/helpful', 'Mark helpful', '→ `{"helpful":true}`'),
            ('GET', '/search/related', 'Related experiences for a text', '`?text=` → `{items[]}`'),
            ('POST', '/reports', 'Report content (CreateReportDto)', '`{"targetType","targetId","reason"}` → report'),
        ]),
        ('media-service', [
            ('POST', '/media', 'Upload a file (raw body)', 'headers `content-type`, `x-file-name` → `{id, url:"/media/med_…", kind, size}`'),
            ('GET', '/media/:id', 'Stream a file (Range supported)', '→ bytes (`206 Partial Content` for ranges)'),
            ('DELETE', '/media/:id', 'Delete my file', '→ `{"deleted":true}`'),
        ]),
    ],
    examples=['notification.list', 'knowledge.create', 'knowledge.report'],
    patterns='`notification.list`, `notification.read`, `notification.readAll`, `notification.unread` + HTTP `GET /notifications/stream`; knowledge-service and media-service expose REST routes (`/experiences`, `/problems`, `/responses`, `/reports`, `/media`).',
    schemas=[
        ('notification_db', 'notifications', [('id', 'string', 'unique'), ('userId', 'string', 'index {userId, createdAt}'), ('type', 'string', 'welcome · credits · exchange · mentorship · problem · experience · community'),
            ('title, body, link', 'string', ''), ('actorName', 'string?', ''), ('read', 'boolean', ''), ('dedupeKey', 'string?', 'unique sparse: a re-delivered event never creates a duplicate'),
            ('createdAt', 'ISO date', 'the SSE cursor'), ('createdAtDate', 'Date', 'TTL index: kept 180 days')]),
        ('knowledge_db', 'experiences', [('id, authorId', 'string', ''), ('kind', 'enum', 'experience · case_study'), ('title, field, industry, category, summary', 'string', ''),
            ('situation, challenge, approach, lessons, advice', 'string', 'the structured story'), ('tags', 'string[]', ''), ('media', 'object[]', '{id, url, kind, name, size} from media-service'),
            ('status', 'enum', 'published · hidden · removed'), ('views, likeCount, saveCount, commentCount', 'number', ''), ('likes', 'string[]', 'user ids'), ('createdAt, updatedAt', 'ISO date', 'weighted text index `experience_text` (title, tags, field, summary, …)')]),
        ('knowledge_db', 'problems', [('id, authorId, title, field, category', 'string', ''), ('context, challenge, tried, helpNeeded', 'string', ''), ('tags', 'string[]', ''),
            ('urgency', 'enum', 'low · normal · high'), ('status', 'enum', 'open · solved'), ('acceptedResponseId', 'string?', ''), ('followers', 'string[]', ''), ('views, responseCount', 'number', 'text index `problem_text`')]),
        ('knowledge_db', 'responses', [('id, targetType, targetId, authorId', 'string', 'targetType: problem · experience'), ('parentId', 'string?', 'threaded replies'), ('kind', 'enum', 'comment · solution · experience · question'),
            ('body', 'string', ''), ('linkedExperienceId', 'string?', ''), ('helpful', 'string[]', ''), ('helpfulCount', 'number', ''), ('accepted', 'boolean', '')]),
        ('knowledge_db', 'saves', [('userId, experienceId', 'string', 'compound unique index — who saved what (follows are stored in problems.followers)')]),
        ('knowledge_db', 'reports', [('id, reporterId', 'string', ''), ('targetType', 'enum', 'experience · problem · response · community_post · user'), ('targetId, reason, details', 'string', ''),
            ('status', 'enum', 'open · dismissed · actioned'), ('resolution, resolvedBy, resolvedAt', 'string?', '')]),
        ('media_db', 'files', [('id', 'string', 'unique, `med_…`'), ('ownerId', 'string', ''), ('name, type, kind', 'string', 'kind: image · video · audio · document'), ('size', 'number', 'bytes'), ('createdAt', 'ISO date', '')]),
        ('media_db', 'uploads.files / uploads.chunks', [('filename', 'string', '= file id; GridFS stores the bytes in 255 KB chunks'), ('length, uploadDate, metadata.type', '', 'managed by the MongoDB driver')]),
    ],
    realtime=dict(
        method='Server-Sent Events (SSE)',
        why="""Notifications only flow **from the server to the browser**, which is exactly what SSE is made for: one
long-lived HTTP response (`text/event-stream`) that the server writes events into. The browser's built-in
`EventSource` reconnects automatically and resends the last event id, so nothing is lost when the stream
ends — important on Vercel, where a function may run at most 60 s. It needs no extra library and,
unlike WebSockets, works on serverless hosting. The stream reads from MongoDB, so any instance can serve it.""",
        flow="""1. After sign-in the web app (RealtimeProvider in `components/providers.tsx`) opens
   `new EventSource(API + "/notifications/stream?access_token=<JWT>")` (EventSource cannot send headers).
2. The API Gateway's `JwtGuard` accepts the token from the query **only for `/stream` routes**, then the
   `NotificationRoutes.stream` handler opens the internal stream of notification-service and pipes the bytes through.
3. notification-service (`@Sse('stream')` in `notifications.stream.controller.ts`, guarded by `InternalOnlyGuard` + `ActorGuard`)
   returns an RxJS Observable: every 2 s it checks MongoDB for notifications newer than the cursor and the unread count.
4. Meanwhile another service publishes an event — e.g. Ahmed's exchange-service emits `exchange.requested`. It arrives
   at notification-service as a webhook (`POST /_events`), which stores a notification for the teacher.
5. The next check finds it and writes `event: notifications`, `id: <createdAt>`, `data: {"items":[…],"unread":4}`.
6. The browser updates the bell badge, shows a toast and refreshes the notifications page.
7. After 50 s the stream ends; EventSource reconnects with `Last-Event-ID`, so the stream resumes exactly where it stopped.""",
        test="""- Sign in as a member, keep any page open (the header shows **Live**). From another browser, as a second member,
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
  measured the toast **1.8 s** after the exchange request.""",
        code='`apps/services/notification-service/src/notifications/notifications.stream.controller.ts`, `notifications.service.ts` (`stream`), `dto/stream-query.dto.ts`; gateway `apps/api-gateway/src/routes/misc.routes.ts` (`GET notifications/stream`) and `core/auth.ts` (query token); client `apps/client/components/providers.tsx`, `app/notifications/page.tsx`.',
        shot='shady-csr-notifications-sse'),
    pages=[('/notifications', 'CSR', "`'use client'`; data from `/notifications` in the browser, live updates from the EventSource", 'Private per-user list that changes live; no SEO value'),
           ('/explore/experiences/[id]', 'SSR', '`dynamic = "force-dynamic"`, server `fetch(…, {cache:"no-store"})` to `/experiences/:id`, plus `generateMetadata`', 'Views, likes and comments must be current; the full story is in the HTML for search engines and link previews'),
           ('/explore/experiences', 'ISR', '`revalidate = 60` + `fetch(…, {next:{revalidate:60}})`', 'Same list for everyone; regenerated in the background so new posts appear within a minute while pages stay static-fast'),
           ('/guides/sharing-knowledge', 'SSG', '`generateStaticParams()` + `force-static`', 'Editorial content, changes only with a deployment')],
    page_shots=['shady-csr-notifications-sse', 'shady-ssr-experience', 'shady-isr-experiences', 'shady-ssg-guide'],
    blocks=[('notification-service', ['notifications/notifications.controller.ts', 'notifications/notifications.stream.controller.ts'], ['ListNotificationsDto', 'StreamQueryDto'], '`ActorGuard` on member handlers; `InternalOnlyGuard` + `ActorGuard` on the SSE controller'),
            ('knowledge-service', ['knowledge/experiences.controller.ts', 'knowledge/problems.controller.ts', 'knowledge/reports.controller.ts'], ['CreateExperienceDto', 'CreateProblemDto', 'CreateResponseDto', 'CreateReportDto'], '`InternalOnlyGuard` (global) + `ActorGuard` on create/answer/report routes'),
            ('media-service', ['media/media.controller.ts'], ['(raw upload: validated in MediaService — type + size)'], '`InternalOnlyGuard` (global) + `ActorGuard` on upload and delete')],
    blocks_extra=', `ParseIdPipe` on every `:id` route parameter',
    integration="""| With | Teammate | How | What happens |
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
"You earned a credit" → the helper's browser receives it through the SSE stream.""",
    deploy_keys=[('notification', ENV_COMMON), ('knowledge', ENV_COMMON), ('media', ENV_COMMON)],
)

MEMBERS['ahmed'] = dict(
    name='Ahmed Alaa', sid='212553', file='Ahmed_Alaa_212553',
    services=['exchange-service', 'wallet-service', 'community-service'],
    overview="""I own three NestJS microservices, each deployed as its own Vercel project with its own MongoDB database.

| Service | Responsibility | Database |
|---|---|---|
| **exchange-service** | Skill exchanges between members: request (paid with credits or as a direct skill swap), accept/decline, cancel, both-sided confirmation, disputes and admin resolution, reviews, plus a small **status endpoint for short polling**. | `exchange_db` |
| **wallet-service** | Time-credits: accounts, starter credits, escrow holds for open exchanges, capture/release, contribution rewards, an append-only transaction ledger and admin adjustments. Idempotent operations (safe to retry). | `wallet_db` |
| **community-service** | Learning communities: groups with roles (owner, moderator, member), posts (discussion, resource, live session, project), replies and RSVPs. | `community_db` |

All three are reached by the gateway with message patterns (`exchange.*`, `wallet.*`, `community.*`); wallet-service also offers gRPC `GetBalance` in the long-running deployment.""",
    endpoints=[
        ('exchange-service', [
            ('GET', '/exchanges', 'My exchanges', '`?status=` → `{items[], people}`'),
            ('GET', '/exchanges/:id/status', '**Short polling** status snapshot', '→ `{status, updatedAt, version, pollAfterMs:4000}`'),
            ('GET', '/exchanges/:id', 'One exchange with timeline', '→ `{exchange, people}`'),
            ('POST', '/exchanges', 'Request an exchange (CreateExchangeDto)', '`{"providerId","skillId","type":"credit","durationMinutes":60,"format":"online","message"}` → exchange (credits held)'),
            ('POST', '/exchanges/:id/respond', 'Accept / decline (RespondExchangeDto)', '`{"accept":true}` → exchange'),
            ('POST', '/exchanges/:id/cancel', 'Cancel (CancelExchangeDto)', '`{"reason":"…"}` → exchange (credits released)'),
            ('POST', '/exchanges/:id/confirm', 'Confirm the session happened', '→ exchange (`completed` when both confirm; credits captured)'),
            ('POST', '/exchanges/:id/dispute', 'Open a dispute (DisputeExchangeDto)', '`{"reason":"15+ chars"}` → exchange'),
            ('POST', '/exchanges/:id/review', 'Review the other member (ReviewExchangeDto)', '`{"rating":5,"comment":"…"}` → exchange'),
            ('POST', '/admin/exchanges/:id/resolve', 'Admin resolves a dispute', '`{"outcome":"refund_learner","note":"…"}` → exchange'),
        ]),
        ('wallet-service', [
            ('GET', '/wallet', 'My balance (short-polled every 5 s)', '→ `{userId, balance, held, earned, spent, activeHolds[]}`'),
            ('GET', '/wallet/transactions', 'My ledger', '`?page=1&pageSize=15` → `{items[], total}`'),
            ('GET', '/wallet/balance', 'Balance only (gRPC GetBalance locally, `wallet.get` on Vercel)', '→ `{balance, held, earned, spent}`'),
            ('internal', 'wallet.hold / capture / release', 'Escrow used by exchange-service (HoldCreditsDto, SettleHoldDto)', '`{"payerId","payeeId","amount","refId","idempotencyKey"}` → hold'),
            ('POST', '/admin/wallet/adjust', 'Admin adjustment (AdjustBalanceDto)', '`{"userId","amount":5,"reason":"…"}` → account'),
            ('GET', '/admin/ledger', 'Admin ledger', '→ `{items[], total}`'),
        ]),
        ('community-service', [
            ('GET', '/communities', 'List communities', '`?q=&category=` → `{items[], total}`'),
            ('GET', '/communities/mine', 'Communities I joined', '→ `{items[]}`'),
            ('GET', '/communities/:idOrSlug', 'Community with posts', '→ `{group, posts[], people}`'),
            ('POST', '/communities', 'Create (CreateCommunityDto)', '`{"name","tagline","description","category","color"}` → group'),
            ('PATCH / DELETE', '/communities/:id', 'Edit / remove (owner)', '→ group / `{"removed":true}`'),
            ('POST', '/communities/:id/join', 'Join', '→ group (`myRole:"member"`)'),
            ('POST', '/communities/:id/leave', 'Leave', '→ group'),
            ('POST', '/communities/:id/posts', 'Post (CreatePostDto)', '`{"kind":"discussion","title","body"}` → post'),
            ('POST', '/communities/posts/:postId/replies', 'Reply', '`{"body":"…"}` → post'),
            ('POST', '/communities/posts/:postId/rsvp', 'RSVP to a live session', '→ post (`attending:true`)'),
            ('DELETE', '/communities/posts/:postId', 'Delete a post', '→ `{"removed":true}`'),
        ]),
    ],
    examples=['exchange.status', 'wallet.get', 'community.post'],
    patterns='`exchange.create/list/get/status/respond/cancel/confirm/dispute/review`, `exchange.admin.resolve/list`, `wallet.get/transactions/hold/capture/release`, `wallet.admin.adjust/ledger`, `community.groups.list/get/create/update/remove/join/leave/mine`, `community.posts.list/create/reply/rsvp/remove`',
    schemas=[
        ('exchange_db', 'exchanges', [('id', 'string', 'unique'), ('type', 'enum', 'credit · direct'), ('status', 'enum', 'pending · accepted · declined · cancelled · completed · disputed · resolved'),
            ('requesterId, providerId', 'string', ''), ('participants', 'string[]', 'index {participants, updatedAt}'), ('skill, returnSkill', 'object', '{id, name, category} copied from profile-service'),
            ('credits', 'number', '1 per started hour'), ('holdId', 'string?', 'wallet hold'), ('durationMinutes, scheduledAt, format, message', '', ''),
            ('confirmations', 'map', 'userId → ISO date'), ('reviews[]', 'object[]', '{fromId, toId, rating, comment, createdAt}'), ('dispute', 'object?', '{byId, reason, outcome, note, resolvedBy}'),
            ('timeline[]', 'object[]', '{at, by, action, note}'), ('createdAt, updatedAt', 'ISO date', '`updatedAt` is part of the short-polling version')]),
        ('wallet_db', 'accounts', [('userId', 'string', 'unique'), ('balance, held, earned, spent', 'number', 'balance never below 0 (conditional update)'), ('createdAt, updatedAt', 'ISO date', '')]),
        ('wallet_db', 'holds', [('id', 'string', ''), ('payerId, payeeId', 'string', ''), ('amount', 'number', ''), ('status', 'enum', 'held · captured · released'), ('refType, refId', 'string', 'e.g. exchange id'),
            ('idempotencyKey', 'string', 'unique: a retried hold is not taken twice'), ('reason, settledAt', 'string?', '')]),
        ('wallet_db', 'transactions', [('id, userId', 'string', ''), ('type', 'enum', 'welcome · hold · refund · earn · settled · contribution · admin_adjustment'), ('amount, balanceAfter', 'number', ''),
            ('description', 'string', ''), ('ref', 'object?', '{type, id}'), ('counterpartyId', 'string?', ''), ('idempotencyKey', 'string?', 'unique sparse'), ('createdAt', 'ISO date', '')]),
        ('community_db', 'groups', [('id, slug', 'string', 'slug unique'), ('name, tagline, description, category, color, icon, guidelines', 'string', ''), ('ownerId', 'string', ''),
            ('members[]', 'object[]', '{userId, role: owner · moderator · member, joinedAt}'), ('memberCount, postCount', 'number', ''), ('status', 'enum', 'active · archived'), ('lastActivityAt', 'ISO date', '')]),
        ('community_db', 'posts', [('id, groupId, authorId', 'string', ''), ('kind', 'enum', 'discussion · resource · session · project'), ('title, body, link', 'string', ''), ('eventAt', 'ISO date?', 'live sessions'),
            ('attendees', 'string[]', 'RSVPs'), ('replies[]', 'object[]', '{id, authorId, body, createdAt}'), ('replyCount', 'number', ''), ('pinned', 'boolean', '')]),
    ],
    realtime=dict(
        method='HTTP short polling',
        why="""An exchange changes state only a few times in its life (accepted, confirmed, completed …) and a wallet
balance changes rarely, so a delay of a few seconds is fine. Short polling is the simplest method that is
reliable everywhere: each check is an ordinary, short, cacheable request that fits serverless functions
perfectly (no connection is held open). To keep it cheap, the status endpoint returns a tiny snapshot with
a **version** string; the page re-downloads the full exchange only when the version changes. Polling also pauses
while the tab is hidden.""",
        flow="""1. The member opens an exchange (`/exchanges/[id]`, CSR) — the page loads the full exchange once.
2. Every **4 s** (`usePolling` hook in `apps/client/lib/hooks.ts`) it calls `GET /exchanges/:id/status`.
3. The gateway forwards `exchange.status` to exchange-service, which checks the user takes part and answers
   `{status, updatedAt, version:"pending|2026-…|0|0", pollAfterMs:4000}`.
4. The other member accepts (`POST /exchanges/:id/respond`) → exchange-service updates the document (`updatedAt`).
5. The next poll returns a different `version` → the page shows "This exchange was updated: accepted", reloads the
   exchange and the wallet balance. The header shows "Live status · checked 22:10:57".
6. The wallet page polls `GET /wallet` every **5 s**, so credits earned from a completed exchange appear without reload.""",
        test="""- Open an exchange you requested; in another browser sign in as the teacher and accept it. Within ≤4 s the first
  browser shows the toast and the new status. The *Live status · checked hh:mm:ss* label changes every 4 s.
- With curl, repeat the call and watch `version` change after the other member acts:

```bash
watch -n 4 'curl -s -H "Authorization: Bearer $TOKEN" $API/exchanges/$EXID/status'
```
- Automated: the browser test measured the update **4.3 s** after the other member accepted.""",
        code='`apps/services/exchange-service/src/exchange/exchange.service.ts` (`status`), `exchange.controller.ts` (`EXCHANGE.status`); gateway `apps/api-gateway/src/routes/exchange.routes.ts` (`GET exchanges/:id/status`); client `apps/client/lib/hooks.ts` (`usePolling`), `app/exchanges/[id]/page.tsx`, `app/wallet/page.tsx`.',
        shot='ahmed-csr-exchange-shortpoll'),
    pages=[('/wallet · /exchanges/[id]', 'CSR', "`'use client'`; data fetched in the browser with the member's JWT; short polling with `usePolling`", 'Private, per-user data behind login that must refresh by itself'),
           ('/explore/communities/[slug]', 'SSR', '`dynamic = "force-dynamic"`, server `fetch(…, {cache:"no-store"})` to `/communities/:slug`', 'Member count and newest posts must be current; public and indexable'),
           ('/explore/communities', 'ISR', '`revalidate = 60` + `fetch(…, {next:{revalidate:60}})`', 'Same for everyone, changes rarely: static speed, refreshed each minute'),
           ('/guides/credits', 'SSG', '`generateStaticParams()` + `force-static`', 'Explains the credit rules; changes only with a deployment')],
    page_shots=['ahmed-csr-exchange-shortpoll', 'ahmed-csr-wallet', 'ahmed-ssr-community', 'ahmed-isr-communities', 'ahmed-ssg-guide'],
    blocks=[('exchange-service', ['exchange/exchange.controller.ts'], ['CreateExchangeDto', 'RespondExchangeDto', 'CancelExchangeDto', 'DisputeExchangeDto', 'ReviewExchangeDto'], '`ActorGuard` on every member handler'),
            ('wallet-service', ['wallet/wallet.controller.ts'], ['HoldCreditsDto', 'SettleHoldDto', 'AdjustBalanceDto'], '`ActorGuard` on get/transactions/adjust/ledger (+ `requireAdmin` for admin)'),
            ('community-service', ['community/community.controller.ts'], ['CreateCommunityDto', 'CreatePostDto'], '`ActorGuard` on all member actions')],
    integration="""| With | Teammate | How | What happens |
|---|---|---|---|
| **exchange-service** → profile-service | Amr Yasser | synchronous message pattern `profile.get` (`POST /_rpc`) | Before creating an exchange I fetch the teacher's offered skill from Amr's service, validate it and copy its name/category. |
| **exchange-service** → profile-service | Amr Yasser | events `exchange.completed`, `exchange.resolved` | Amr's service updates both members' teaching/learning statistics. |
| **exchange / wallet / community** → notification-service | Shady Hany | events `exchange.*`, `wallet.credited`, `community.joined/posted` | Shady's service notifies the right members, live over SSE. |
| knowledge-service → **wallet-service** | Shady Hany | event `problem.solved` (webhook `POST /_events`) | I give the helper 1 contribution credit (idempotent: a re-delivered event pays once). |
| auth-service → **wallet-service** (shared) | team | event `user.registered` | Every new member gets 3 starter credits. |

Example: `POST /exchanges` → exchange-service calls Amr's `profile.get` → asks my wallet-service to **hold** the credits
(`wallet.hold`) → saves the exchange → publishes `exchange.requested` → Shady's notification-service tells the teacher (SSE).
When both confirm, the hold is **captured**, `exchange.completed` updates Amr's statistics, and the learner's polling page shows *completed*.""",
    deploy_keys=[('exchange', ENV_COMMON + ['PROFILE_SERVICE_URL', 'WALLET_SERVICE_URL']), ('wallet', ENV_COMMON), ('community', ENV_COMMON)],
)

SHARED_DEPLOY = [('gateway', 'skillbridge-…-gateway (shared)', ['TRANSPORT', 'JWT_SECRET', 'INTERNAL_TOKEN', 'FRONTEND_ORIGIN', 'EVENT_SUBSCRIBER_URLS', 'AUTH_SERVICE_URL', 'PROFILE_SERVICE_URL', 'MENTORSHIP_SERVICE_URL', 'MESSAGING_SERVICE_URL', 'AI_SERVICE_URL', 'NOTIFICATION_SERVICE_URL', 'KNOWLEDGE_SERVICE_URL', 'MEDIA_SERVICE_URL', 'EXCHANGE_SERVICE_URL', 'WALLET_SERVICE_URL', 'COMMUNITY_SERVICE_URL']),
                 ('auth', 'skillbridge-…-auth (shared)', ENV_COMMON + ['JWT_SECRET', 'ADMIN_EMAILS (optional)']),
                 ('web', 'skillbridge-…-web (shared, Next.js)', ['NEXT_PUBLIC_API_URL', 'API_INTERNAL_URL'])]


def build(key, m):
    first = m['name'].split()[0]
    md = [f"# SkillBridge — {m['name']} ({m['sid']})", '',
          f"**Course:** CS425 Service-Oriented Computing · **Team:** Amr Yasser (242537), Shady Hany (245331), Ahmed Alaa (212553)  ",
          f"**Repository:** {REPO} · **My services:** {', '.join(m['services'])}  ",
          f"**Web app:** {url('web')} · **API Gateway:** {url('gateway')}", '', SHARED_INTRO, '']

    md += ['## 1. Overview of my microservices', '', m['overview'], '']

    md += ['## 2. Architecture diagram', '',
           f"![Architecture of {m['name']}'s services](diagrams/architecture-{key}.png)", '',
           'Green: my services and their own databases. Blue (dashed): teammates\' services I integrate with. '
           'Purple: my real-time path. The browser and the Next.js server only talk to the API Gateway. '
           'On Vercel the services exchange message patterns over HTTPS (`POST /_rpc`) and events as webhooks (`POST /_events`); '
           'locally the same handlers run over TCP and Redis.', '']

    md += ['## 3. API endpoints', '', 'All public paths go through the API Gateway. Every route except the public read routes needs `Authorization: Bearer <JWT>`. '
           'Errors always look like `{"statusCode": 400, "message": "…"}`.', '']
    for svc, rows in m['endpoints']:
        md += [f'### {svc}', '', endpoints_table(rows)]
    md += [f"**Internal message patterns** (gateway/services → my services): {m['patterns']}", '',
           '### Full examples (recorded from the running system)', '']
    md += [example(k) for k in m['examples']]

    md += ['## 4. Database schemas', '', 'Each service owns its database; no other service reads it directly (database-per-service). '
           'Documents use string ids (`usr_…`, `msg_…`) instead of exposing MongoDB `_id`.', '']
    for db, coll, fields in m['schemas']:
        md += [f'*Database `{db}`*', '', schema_table(coll, fields)]

    rt = m['realtime']
    md += [f"## 5. Real-time feature — {rt['method']}", '', '**Method:** ' + rt['method'], '', '**Why this method**', '', rt['why'], '',
           '**Event flow**', '', rt['flow'], '', f"![{rt['method']} in action](screenshots/{rt['shot']}.jpg)", '',
           '**How to test it**', '', rt['test'], '', '**Code:** ' + rt['code'], '',
           'The team uses three different methods: long polling (Amr), Server-Sent Events (Shady), short polling (Ahmed).', '']

    md += ['## 6. Next.js pages and rendering methods', '', page_table(m['pages']),
           'Every server-rendered page shows a badge with its method and generation time. The build output confirms the methods: '
           '`ƒ` dynamic (SSR), `○ … 1m` revalidated static (ISR), `●` generated with `generateStaticParams` (SSG).', '']
    for s in m['page_shots']:
        md += [f'![{s}](screenshots/{s}.jpg)', '']

    md += ['## 7. NestJS building blocks — where each one is used', '']
    for svc, ctrls, dtos, guards in m['blocks']:
        md += [f'### {svc}', '', blocks_table(svc, ctrls, dtos, guards, m.get('blocks_extra', ''))]
    md += [NEST_BLOCKS_INTRO, '']

    md += ['## 8. Integration with teammates', '', m['integration'], '',
           'Contracts are shared in `packages/contracts` (message patterns, event names and payload types), so a change '
           'in one service is checked by the TypeScript compiler in every service that uses it.', '']

    md += ['## 9. Deployment', '',
           '**Platform:** Vercel (every app is its own Vercel project built from this monorepo) · **Database:** MongoDB Atlas, '
           'one database per service · **Builds:** `turbo run build --filter=<app>` · **Functions:** `api/index.js` + `vercel.json` in each app.', '',
           '### My services', '', env_table([(k, f'skillbridge-…-{k}', env) for k, env in m['deploy_keys']]),
           '### Shared (team)', '', env_table(SHARED_DEPLOY),
           'Secrets (`MONGODB_URI`, `JWT_SECRET`, `INTERNAL_TOKEN`, `ANTHROPIC_API_KEY`) are stored only as encrypted Vercel environment variables. '
           'All projects are created and configured by `node deploy/vercel/deploy.mjs`; `--check` re-tests every `/health` URL.', '',
           f"Health check: {url('gateway')}/health lists every service and its status. "
           'After deployment the online smoke test (`API_URL=<gateway> npm run test:smoke`) passed 23/23, including long polling and SSE.', '',
           '![Health of the deployed system](screenshots/online-health.jpg)', '',
           '![The deployed web app](screenshots/online-explore.jpg)', '']

    md += ['## 10. Run and test locally', '', RUN_LOCAL.format(repo=REPO),
           '**Screenshots**', '', '![Health of all services](screenshots/health.jpg)', '',
           '![Rendering methods of the team](screenshots/explore-index.jpg)', '',
           f"My real-time feature running locally is shown in section 5, and my pages in section 6.", '']
    text = '\n'.join(md)
    open(os.path.join(DOCS, f"{m['file']}.md"), 'w').write(text)

    body = markdown.markdown(text, extensions=['tables', 'fenced_code'])
    page = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>{html.escape(m['name'])} — CS425</title><style>
@page {{ size: A4; margin: 16mm 14mm; }}
body {{ font-family: Inter, 'Segoe UI', Helvetica, Arial, sans-serif; color: #13201f; font-size: 10.5pt; line-height: 1.5; }}
h1 {{ font-family: Georgia, serif; font-weight: 500; font-size: 22pt; color: #0f463f; margin: 0 0 6px; }}
h2 {{ font-family: Georgia, serif; font-weight: 500; font-size: 16pt; color: #0f463f; border-bottom: 2px solid #d5ede7; padding-bottom: 4px; margin-top: 26px; page-break-after: avoid; }}
h2:not(:first-of-type) {{ page-break-before: always; }}
h3 {{ font-size: 12pt; color: #156c5f; margin-top: 18px; page-break-after: avoid; }}
table {{ border-collapse: collapse; width: 100%; margin: 8px 0 14px; font-size: 8.6pt; page-break-inside: auto; }}
th, td {{ border: 1px solid #cfd8d5; padding: 4px 6px; vertical-align: top; text-align: left; }}
th {{ background: #eef7f5; }} tr {{ page-break-inside: avoid; }}
code {{ font-family: 'JetBrains Mono', Menlo, Consolas, monospace; font-size: 8.4pt; background: #f2f4f3; padding: 0 3px; border-radius: 3px; word-break: break-word; }}
pre {{ background: #13201f; color: #e8efe9; padding: 9px 11px; border-radius: 6px; font-size: 8pt; white-space: pre-wrap; page-break-inside: avoid; }}
pre code {{ background: none; color: inherit; padding: 0; }}
img {{ max-width: 100%; border: 1px solid #dde3e1; border-radius: 6px; margin: 6px 0; page-break-inside: avoid; }}
p {{ margin: 6px 0; }}
</style></head><body>{body}</body></html>"""
    open(os.path.join(DOCS, f"{m['file']}.html"), 'w').write(page)
    print('wrote', m['file'])


if __name__ == '__main__':
    for k, v in MEMBERS.items():
        build(k, v)
