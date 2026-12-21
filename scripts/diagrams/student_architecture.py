"""One architecture diagram per team member (CS425 documentation, section 2).

Each shows: the browser and the Next.js pages the member built (with their rendering method),
the shared API Gateway, the member's own services with their own MongoDB databases, the
member's real-time path, and the teammates' services they integrate with."""
from svg import *

W, H = 1640, 1000
SY, SH = 520, 96          # services row
DBY, DBH = 668, 60        # database row
LANE0 = 772               # first integration lane
RT = '#7a3fb0'            # real-time path colour

STUDENTS = {
    'amr': dict(
        name='Amr Yasser', sid='242537',
        rt=('Long polling', 'GET /conversations/:id/poll  ·  held open up to 25 s, then asked again'),
        pages=[('CSR', '/messages'), ('SSR', '/explore/people/[id]'), ('ISR', '/explore/mentors'), ('SSG', '/guides/mentorship')],
        own=[('profile-service', 'profile_db', 'profiles · skills · mentors'), ('mentorship-service', 'mentorship_db', 'requests · sessions · feedback'),
             ('messaging-service', 'messaging_db', 'conversations · messages'), ('ai-service', 'ai_db', 'assistants · cost guard')],
        mates=[('notification-service', 'Shady Hany'), ('exchange-service', 'Ahmed Alaa')],
        # (own index, start offset, mate index, end offset, kind, direction, label)
        links=[(1, 80, 0, 0, 'event', 'out', 'mentorship.* events (webhook /_events)'),
               (0, 80, 1, 0, 'rpc', 'in', 'exchange-service calls /_rpc + exchange.completed event')],
    ),
    'shady': dict(
        name='Shady Hany', sid='245331',
        rt=('Server-Sent Events', 'GET /notifications/stream  ·  text/event-stream, gateway pipes notification-service'),
        pages=[('CSR', '/notifications'), ('SSR', '/explore/experiences/[id]'), ('ISR', '/explore/experiences'), ('SSG', '/guides/sharing-knowledge')],
        own=[('notification-service', 'notification_db', 'notifications · SSE stream'), ('knowledge-service', 'knowledge_db', 'experiences · problems · reports'),
             ('media-service', 'media_db (GridFS)', 'uploads · streaming')],
        mates=[('wallet-service', 'Ahmed Alaa'), ('mentorship-service', 'Amr Yasser'), ('exchange-service', 'Ahmed Alaa')],
        links=[(1, 80, 0, 0, 'event', 'out', 'problem.solved → reward credits'),
               (0, 95, 1, 0, 'event', 'in', 'mentorship.* events'),
               (0, 70, 2, 0, 'event', 'in', 'exchange.* + wallet.credited events')],
    ),
    'ahmed': dict(
        name='Ahmed Alaa', sid='212553',
        rt=('Short polling', 'GET /exchanges/:id/status every 4 s  ·  GET /wallet every 5 s'),
        pages=[('CSR', '/wallet · /exchanges/[id]'), ('SSR', '/explore/communities/[slug]'), ('ISR', '/explore/communities'), ('SSG', '/guides/credits')],
        own=[('exchange-service', 'exchange_db', 'requests · status · reviews'), ('community-service', 'community_db', 'groups · posts · events'),
             ('wallet-service', 'wallet_db', 'credits · holds · ledger')],
        mates=[('knowledge-service', 'Shady Hany'), ('notification-service', 'Shady Hany'), ('profile-service', 'Amr Yasser')],
        links=[(2, 80, 0, 0, 'event', 'in', 'problem.solved → credits'),
               (1, 80, 1, -30, 'event', 'out', 'community.* events'),
               (0, 95, 1, 30, 'event', 'out', 'exchange.* events'),
               (0, 70, 2, 0, 'rpc', 'out', 'POST /_rpc: skill + member lookup')],
    ),
}

METHOD_COL = {'CSR': ('#f1ebfa', '#7a3fb0'), 'SSR': ('#e8f3fb', '#1f6fa8'), 'ISR': (AMB0, AMB), 'SSG': (TEAL0, TEAL6)}


def build(key, s):
    d = Diagram(W, H, f"{s['name']} — services, databases and integrations",
                f"Architecture of {s['name']}'s part of SkillBridge: pages, API Gateway, owned services with their databases, real-time path and teammate integrations.")
    d.text(48, 50, f"{s['name']} ({s['sid']}) — architecture of my services", 24, 500, INK, 'start', SERIF)
    d.text(48, 74, 'Deployed on Vercel: every box below is its own Vercel project. Services talk over HTTPS (message patterns on /_rpc, events as webhooks on /_events).', 12.5, 400, MUTED, 'start')

    # Browser and Next.js
    d.rect(60, 110, 250, 64, '#fff', LINE, 12)
    d.text(185, 137, 'Web browser', 14, 600)
    d.text(185, 156, 'React client components', 11, 400, MUTED)
    NX, NW = 400, W - 460
    d.rect(NX, 100, NW, 104, TEAL9, TEAL9, 14)
    d.text(NX + 22, 128, 'Next.js web app  (Vercel)', 15, 600, '#fff', 'start')
    cx = NX + 22
    for method, path in s['pages']:
        bg, fg = METHOD_COL[method]
        w = len(path) * 7.1 + 64
        d.rect(cx, 146, w, 38, bg, fg, 8)
        d.text(cx + 26, 170, method, 12, 700, fg)
        d.text(cx + 50, 170, path, 12, 500, INK, 'start', "'JetBrains Mono', Menlo, monospace")
        cx += w + 12
    d.connector('browser-next', [(310, 142), (NX, 142)], INK, label='loads pages', label_at=(355, 132), label_size=10)

    # API Gateway
    GX, GY, GW, GH = 60, 310, W - 120, 112
    d.rect(GX, GY, GW, GH, '#fff', TEAL6, 16, 2)
    d.text(GX + 24, GY + 34, 'API Gateway  (shared, Vercel)', 17, 600, TEAL9, 'start', SERIF)
    d.text(GX + 24, GY + 56, 'the only backend address the browser and the Next.js server use', 11, 400, MUTED, 'start')
    chips = ['JWT verified once (auth-service issues tokens)', 'routing: REST → service message patterns', 'API composition', 'CORS · rate limits · health']
    cx = GX + 24
    for c in chips:
        w = len(c) * 6.3 + 24
        d.rect(cx, GY + 70, w, 30, TEAL0, TEAL1, 8)
        d.text(cx + w / 2, GY + 90, c, 11, 500, TEAL9)
        cx += w + 10
    d.connector('next-gw', [(NX + NW - 160, 204), (NX + NW - 160, GY)], INK, label='SSR / ISR: server-side fetch', label_at=(NX + NW - 160, 262), label_size=10.5)
    d.connector('browser-gw', [(120, 174), (120, GY)], INK, label='CSR: REST + JWT', label_at=(120, 214), label_size=10.5)
    rt_name, rt_detail = s['rt']
    d.connector('browser-gw-rt', [(250, 174), (250, GY)], RT, 2.4, arrow_start=True)
    d.rect(268, 236, 470, 44, '#fff', RT, 8, 1.4)
    d.text(282, 254, f'Real-time feature: {rt_name}', 12.5, 700, RT, 'start')
    d.text(282, 271, rt_detail, 10.5, 500, INK, 'start')

    # Own services and their databases
    SW, GAP = 210, 18
    n = len(s['own'])
    own_x = [60 + i * (SW + GAP) for i in range(n)]
    own_right = own_x[-1] + SW
    d.rect(44, SY - 44, own_right - 28, DBY + DBH - SY + 66, 'none', TEAL5, 14, 1.2, dash='6 5')
    d.text(60, SY - 20, f"Owned by {s['name']}", 12, 700, TEAL6, 'start')
    for i, (name, db, sub) in enumerate(s['own']):
        x = own_x[i]
        d.rect(x, SY, SW, SH, '#fff', TEAL6, 12, 1.6)
        d.text(x + SW / 2, SY + 34, name, 14, 700, TEAL9)
        d.text(x + SW / 2, SY + 55, sub, 11, 400, MUTED)
        d.text(x + SW / 2, SY + 78, 'NestJS · Vercel function', 10.5, 500, TEAL5)
        d.connector(f'gw-{name}', [(x + SW - 34, GY + GH), (x + SW - 34, SY)], TEAL6, 1.5)
        cw = 124
        d.cylinder(x + SW / 2 - cw / 2, DBY, cw, DBH, db)
        d.connector(f'db-{name}', [(x + SW / 2, SY + SH), (x + SW / 2, DBY)], TEAL6, 1.3, arrow_end=False)

    # Teammates' services
    mates_x0 = own_right + 60
    k = len(s['mates']); mgap = 18
    MW = (W - 60 - mates_x0 - (k - 1) * mgap) / k
    mate_x = [mates_x0 + i * (MW + mgap) for i in range(len(s['mates']))]
    d.text(mates_x0, SY - 20, "Teammates' services I integrate with", 12, 700, INDIGO, 'start')
    for i, (name, owner) in enumerate(s['mates']):
        x = mate_x[i]
        d.rect(x, SY, MW, SH, INDIGO0, INDIGO, 12, 1.4, dash='6 4')
        d.text(x + MW / 2, SY + 40, name, 13, 700, INDIGO)
        d.text(x + MW / 2, SY + 62, f'owned by {owner}', 11, 500, MUTED)

    # Integration links on lanes under the databases (shortest span = top lane, so nothing crosses)
    links = sorted(s['links'], key=lambda l: (mate_x[l[2]] + l[3]) - (own_x[l[0]] + l[1]))
    for lane, (oi, so, mi, eo, kind, direction, label) in enumerate(links):
        y = LANE0 + lane * 34
        x1 = own_x[oi] + SW / 2 + so
        x2 = mate_x[mi] + MW / 2 + eo
        color, dash = (AMB, '5 4') if kind == 'event' else (INK, None)
        pts = [(x1, SY + SH), (x1, y), (x2, y), (x2, SY + SH)]
        d.connector(f'link-{lane}', pts, color, 1.6, dash=dash, arrow_end=(direction == 'out'), arrow_start=(direction == 'in'),
                    label=label, label_at=((x1 + x2) / 2, y), label_size=10.5)

    # Legend
    LY = H - 40
    items = [(TEAL6, None, 'gateway → my service (HTTPS /_rpc or REST); each service has its own MongoDB database'), (INK, None, 'synchronous call between services'),
             (AMB, '5 4', 'asynchronous event (webhook to /_events)'), (RT, None, 'real-time path')]
    lx = 60
    for c, dash, label in items:
        da = f' stroke-dasharray="{dash}"' if dash else ''
        d.add(f'<line x1="{lx}" y1="{LY}" x2="{lx + 34}" y2="{LY}" stroke="{c}" stroke-width="2"{da}/>')
        d.text(lx + 42, LY + 4, label, 12, 400, INK, 'start')
        lx += 42 + len(label) * 6.5 + 36
    d.save(f'../../docs/cs425/diagrams/architecture-{key}.svg')


if __name__ == '__main__':
    import os
    os.makedirs('../../docs/cs425/diagrams', exist_ok=True)
    for k, v in STUDENTS.items():
        build(k, v)
