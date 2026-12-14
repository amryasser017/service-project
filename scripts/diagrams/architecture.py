"""SkillBridge architecture diagram (generated, crossing-checked)."""
from svg import *

W, H = 1680, 1110
d = Diagram(W, H, 'SkillBridge service-oriented architecture',
            'The browser talks only to the API Gateway over HTTPS and Socket.IO. The gateway reaches four HTTP services and seven TCP services '
            '(wallet also over gRPC). Each service owns its own MongoDB database. Domain events flow through the Redis broker.')

d.text(48, 52, 'SkillBridge — service-oriented architecture', 26, 500, INK, 'start', SERIF)
d.text(48, 78, 'One public entry point, independent services, database per service, events for everything asynchronous.', 13, 400, MUTED, 'start')

# --- Tier 1: browser + Next.js ---
BX, BW = 690, 300
d.rect(BX, 110, BW, 58, '#fff', LINE, 12)
d.text(BX + BW / 2, 135, 'Web browser', 14, 600)
d.text(BX + BW / 2, 154, 'members · mentors · administrators', 11, 400, MUTED)
d.rect(BX, 210, BW, 64, TEAL9, TEAL9, 12)
d.text(BX + BW / 2, 237, 'Next.js web app  :3000', 14, 600, '#fff')
d.text(BX + BW / 2, 256, 'apps/client · React 19 · Tailwind', 11, 400, TEAL1)
d.connector('browser-client', [(BX + BW / 2, 168), (BX + BW / 2, 210)], INK, label='loads pages', label_at=(BX + BW / 2 + 52, 190))

# --- Tier 2: API gateway ---
GX, GY, GW, GH = 150, 340, 1380, 140
d.rect(GX, GY, GW, GH, '#fff', TEAL6, 16, 2)
d.text(GX + 24, GY + 32, 'API Gateway  :4000', 18, 600, TEAL9, 'start', SERIF)
d.text(GX + 24, GY + 52, 'apps/api-gateway · the only backend address the browser knows', 11, 400, MUTED, 'start')
chips = ['JWT verification & roles', 'REST routing (HTTP · TCP · gRPC)', 'API composition', 'Socket.IO live chat & presence', 'Redis subscriber → push', 'CORS · rate limits · logging', 'Health of the whole mesh']
cx = GX + 24
for c in chips:
    w = len(c) * 6.4 + 26
    d.rect(cx, GY + 76, w, 34, TEAL0, TEAL1, 8)
    d.text(cx + w / 2, GY + 98, c, 11.5, 500, TEAL9)
    cx += w + 10
REST_X = BX + 90; WS_X = BX + 210
d.connector('client-gw-rest', [(REST_X, 274), (REST_X, GY)], INK, label='HTTPS · REST/JSON', label_at=(REST_X - 70, 308))
d.connector('client-gw-ws', [(WS_X, 274), (WS_X, GY)], TEAL5, 1.8, arrow_start=True, label='WebSocket · Socket.IO', label_at=(WS_X + 78, 308), label_color=TEAL6)

# --- Tier 3: services ---
services = [  # name, port, transport, db, publishes events?, subscribes?
    ('ai-service', 4110, 'HTTP', 'ai_db', False, False),
    ('auth-service', 4101, 'HTTP', 'auth_db', True, False),
    ('knowledge-service', 4105, 'HTTP', 'knowledge_db', True, False),
    ('media-service', 4111, 'HTTP', 'media_db + files', False, False),
    ('mentorship-service', 4106, 'TCP', 'mentorship_db', True, False),
    ('profile-service', 4102, 'TCP', 'profile_db', False, True),
    ('exchange-service', 4103, 'TCP', 'exchange_db', True, False),
    ('wallet-service', 4104, 'TCP + gRPC', 'wallet_db', True, True),
    ('community-service', 4107, 'TCP', 'community_db', True, False),
    ('messaging-service', 4108, 'TCP', 'messaging_db', False, False),
    ('notification-service', 4109, 'TCP', 'notification_db', True, True),
]
SY, SH, SW = 600, 92, 104
gaps = [12, 12, 12, 22, 44, 44, 44, 22, 12, 12]  # 11*104 + gaps = gateway width  # wider gaps where service-to-service arrows run
x = GX
boxes = {}
for i, (name, port, tr, db, pub, sub) in enumerate(services):
    http = tr == 'HTTP'
    d.rect(x, SY, SW, SH, '#fff' if http else TEAL0, LINE if http else TEAL5, 10, 1.4)
    d.text(x + SW / 2, SY + 28, name.replace('-service', ''), 13.5, 600)
    d.text(x + SW / 2, SY + 45, 'service', 11, 400, MUTED)
    d.text(x + SW / 2, SY + 70, f'{tr} :{port}'.replace('TCP + gRPC', 'TCP+gRPC'), 10 if '+' in tr else 10.5, 600, TEAL6 if not http else MUTED, family="'JetBrains Mono', Menlo, monospace")
    boxes[name] = (x, SY, SW, SH, pub, sub, db)
    if i < len(gaps): x += SW + gaps[i]

# gateway -> each service (straight down). wallet gets a second (gRPC) line.
for name, (bx, by, bw, bh, *_rest) in boxes.items():
    tr = [s for s in services if s[0] == name][0][2]
    cxs = bx + bw / 2 - (14 if name == 'wallet-service' else 0)
    color = INK if tr == 'HTTP' else TEAL6
    d.connector(f'gw-{name}', [(cxs, GY + GH), (cxs, by)], color, 1.4, label='HTTP' if tr == 'HTTP' else 'TCP', label_at=(cxs, GY + GH + 34), label_size=10)
wx, wy, ww, wh, *_ = boxes['wallet-service']
d.connector('gw-wallet-grpc', [(wx + ww / 2 + 22, GY + GH), (wx + ww / 2 + 22, wy)], INDIGO, 1.6, dash='6 4', label='gRPC', label_at=(wx + ww / 2 + 22, GY + GH + 64), label_size=10)

# service -> service over TCP (neighbours, short horizontal arrows)
def side(name, s):
    bx, by, bw, bh, *_ = boxes[name]
    return (bx if s == 'l' else bx + bw, by + bh / 2)
for a, b, lbl, yoff in [('mentorship-service', 'profile-service', 'TCP', -18), ('exchange-service', 'profile-service', 'TCP', 0), ('exchange-service', 'wallet-service', 'TCP', 0)]:
    pa = side(a, 'r' if boxes[a][0] < boxes[b][0] else 'l'); pb = side(b, 'l' if boxes[a][0] < boxes[b][0] else 'r')
    d.connector(f'{a}-{b}', [(pa[0], pa[1] + yoff), (pb[0], pb[1] + yoff)], TEAL6, 1.6, label=lbl, label_at=((pa[0] + pb[0]) / 2, pa[1] + yoff - 12), label_size=9.5)

# databases under each service
DBY = 742
for name, (bx, by, bw, bh, pub, sub, db) in boxes.items():
    cw = 90
    cx0 = bx + (bw - cw) / 2 - 8
    d.cylinder(cx0, DBY, cw, 58, db.split(' ')[0].replace('notification_db', 'notif_db').replace('mentorship_db', 'mentor_db').replace('community_db', 'comm_db').replace('messaging_db', 'msg_db').replace('knowledge_db', 'know_db'))
    d.connector(f'db-{name}', [(cx0 + cw / 2, by + bh), (cx0 + cw / 2, DBY)], TEAL6, 1.2, arrow_end=False)
d.text(GX, 1062, 'Database per service (MongoDB). No service reads another service’s database: data is shared only through contracts.', 11.5, 400, MUTED, 'start')

# Redis broker bar
RY, RH = 880, 56
RX0, RX1 = GX, GX + GW
d.rect(RX0, RY, RX1 - RX0, RH, AMB0, AMB, 12, 1.6)
d.text(RX0 + 24, RY + 24, 'Redis message broker', 15, 600, '#7f4f18', 'start', SERIF)
d.text(RX0 + 24, RY + 42, 'emit() / @EventPattern · fire-and-forget domain events (user.registered, exchange.completed, problem.solved, notification.created …)', 11, 400, '#7f4f18', 'start')
for name, (bx, by, bw, bh, pub, sub, db) in boxes.items():
    if not (pub or sub): continue
    ex = bx + bw - 10
    d.connector(f'evt-{name}', [(ex, by + bh), (ex, RY)], AMB, 1.5, dash='5 4', arrow_end=pub, arrow_start=sub)
# gateway subscribes (right lane)
LANE = RX1 + 60
d.connector('evt-gateway', [(GX + GW, GY + GH / 2), (LANE, GY + GH / 2), (LANE, RY + RH / 2), (RX1, RY + RH / 2)], AMB, 1.5, dash='5 4', arrow_end=False, arrow_start=True,
            )
d.add(f'<text x="{LANE + 16}" y="{(GY + RY) / 2 + 40}" font-family="{FONT}" font-size="11" font-weight="600" fill="{AMB}" text-anchor="middle" transform="rotate(-90 {LANE + 16} {(GY + RY) / 2 + 40})">notification.created → live push</text>')

# Claude API (external, optional) on the left
ax, ay, aw, ah, *_ = boxes['ai-service']
d.rect(16, SY + 6, 104, 80, '#fff', INK, 10, 1.2, dash='4 3')
d.text(68, SY + 34, 'Claude API', 12.5, 600)
d.text(68, SY + 51, 'external', 10.5, 400, MUTED)
d.text(68, SY + 66, 'optional · $ guard', 10.5, 400, MUTED)
d.connector('ai-claude', [(ax, SY + 46), (120, SY + 46)], INK, 1.3, dash='4 3', label='HTTPS', label_at=(135, SY + 34), label_size=9.5)

# Legend
LY = 990
items = [(INK, None, 'synchronous HTTP (REST/JSON)'), (TEAL6, None, 'synchronous TCP message patterns'), (INDIGO, '6 4', 'gRPC (wallet.proto contract)'), (TEAL5, None, 'WebSocket (Socket.IO)'), (AMB, '5 4', 'asynchronous events via Redis')]
lx = GX
for c, dash, label in items:
    da = f' stroke-dasharray="{dash}"' if dash else ''
    d.add(f'<line x1="{lx}" y1="{LY}" x2="{lx + 34}" y2="{LY}" stroke="{c}" stroke-width="2"{da}/>')
    d.text(lx + 42, LY + 4, label, 12, 400, INK, 'start')
    lx += 42 + len(label) * 6.6 + 34
d.text(GX, LY + 40, 'Monorepo: Turborepo + npm workspaces · NestJS 12 (ESM) services · shared packages: @skillbridge/contracts (patterns, events, .proto) and @skillbridge/service-kit (bootstrap, Mongo, errors, JWT).', 11.5, 400, MUTED, 'start')
d.text(GX, LY + 60, 'Deployment: every app has its own build and environment. docker-compose.yml runs the whole system; only :3000 and :4000 are published.', 11.5, 400, MUTED, 'start')
d.save('../../docs/diagrams/architecture.svg')
