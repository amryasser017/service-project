"""SkillBridge use case diagrams (generated). Checks: no two lines cross, and no line
passes through a use-case ellipse it does not belong to."""
from svg import *

RX, RY = 168, 19

def build(path, title, subtitle, left, cases, right=(), extra=(), includes=(), groups=None, generalize=None, width=None, gap=50, colB=None):
    """left/right: [(actor, sub, [case ids])]. cases: [(id, label)]. extra: [(id, label)] in column B.
    includes: [(from_id, to_id, 'include'|'extend')]. groups: [(label, [ids])] for column A."""
    n = len(cases)
    top = 150
    ys, y = {}, top
    group_of = {}
    if groups:
        for gl, ids in groups:
            for i in ids: group_of[i] = gl
    prev_g = None
    order = [c[0] for c in cases]
    for cid in order:
        g = group_of.get(cid)
        if groups and g != prev_g:
            y += 30 if prev_g else 18
            prev_g = g
        ys[cid] = y; y += gap
    colA = 600
    colBx = colB or (colA + 2 * RX + 150)
    by, yb = {}, None
    if extra:
        # place each B case at the average y of the A cases that point to it, keeping order & spacing
        want = []
        for bid, _ in extra:
            src = [ys[a] for a, b, _k in includes if b == bid] or [top]
            want.append(sum(src) / len(src))
        last = -1e9
        for (bid, _), w in zip(extra, want):
            yy = max(w, last + gap); by[bid] = yy; last = yy
    bottom = max(list(ys.values()) + list(by.values())) + 60
    rightmost = (colBx + RX) if extra else (colA + RX)
    W = width or int(rightmost + (330 if right else 80))
    H = int(bottom + 60)
    d = Diagram(W, H, title, subtitle)
    d.text(40, 48, title, 24, 500, INK, 'start', SERIF)
    d.text(40, 72, subtitle, 12.5, 400, MUTED, 'start')
    # system boundary
    bx0 = colA - RX - 40; bx1 = rightmost + 40
    d.rect(bx0, top - 60, bx1 - bx0, bottom - top + 60 + 10, '#ffffff', TEAL6, 18, 1.6)
    d.text(bx0 + 18, top - 34, 'SkillBridge platform', 13, 700, TEAL9, 'start')
    # group labels, centred above the first case of each group (no line ever reaches that spot)
    if groups:
        for gl, ids in groups:
            first = min(ys[i] for i in ids)
            d.text(colA, first - RY - 8, gl.upper(), 10, 600, AMB, family="'JetBrains Mono', Menlo, monospace")
    obstacles = []
    labels = dict(cases)
    for cid, yy in ys.items():
        d.ellipse(colA, yy, RX, RY, '#fff', TEAL6)
        d.text(colA, yy + 4.5, labels[cid], 12.5, 500)
        obstacles.append((cid, colA - RX + 6, yy - RY + 4, colA + RX - 6, yy + RY - 4))
    elabels = dict(extra)
    for bid, yy in by.items():
        d.ellipse(colBx, yy, RX, RY, TEAL0, TEAL5)
        d.text(colBx, yy + 4.5, elabels[bid], 12.5, 500, TEAL9)
        obstacles.append((bid, colBx - RX + 6, yy - RY + 4, colBx + RX - 6, yy + RY - 4))
    pos = {**{c: (colA, y) for c, y in ys.items()}, **{c: (colBx, y) for c, y in by.items()}}

    def place_actors(actors, x, side):
        res = []
        for name, sub, ids in actors:
            yy = sum(pos[i][1] for i in ids) / len(ids)
            res.append([name, sub, ids, yy])
        # keep actors apart vertically
        res.sort(key=lambda r: r[3])
        for i in range(1, len(res)):
            if res[i][3] < res[i - 1][3] + 130: res[i][3] = res[i - 1][3] + 130
        for name, sub, ids, yy in res:
            hx, hy = d.actor(x, yy - 28, name, INK if side == 'l' else '#7f4f18', sub, 'left' if side == 'l' else 'right')
            ordered = sorted(ids, key=lambda c: pos[c][1])
            spread = min(36, 4 * len(ids))
            for k, cid in enumerate(ordered):
                cx, cy = pos[cid]
                end = (cx - RX, cy) if side == 'l' else (cx + RX, cy)
                off = (k / (len(ordered) - 1) - 0.5) * 2 * spread if len(ordered) > 1 else 0
                start = (hx + 20, hy + off) if side == 'l' else (hx - 20, hy + off)
                d.connector(f'{name}->{cid}', [start, end], INK if side == 'l' else AMB, 1.2, arrow_end=False)
        return {r[0]: r for r in res}
    L = place_actors(left, 190, 'l')
    R = place_actors(right, rightmost + 140, 'r') if right else {}
    for a, b, kind in includes:
        (ax, ay), (bxx, byy) = pos[a], pos[b]
        p1, p2 = (ax + RX, ay), (bxx - RX, byy)
        if kind == 'extend': p1, p2 = p2, p1  # «extend» points from the extension to the base use case
        d.connector(f'{kind}:{a}-{b}', [p1, p2], TEAL6, 1.2, dash='5 4', label=f'«{kind}»', label_at=((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 - 3), label_size=10)
    if generalize:
        child, parent = generalize
        cx_, cy_ = 190, L[child][3] - 28
        px_, py_ = 190, L[parent][3] - 28 + 68
        d.connector(f'gen:{child}-{parent}', [(cx_, cy_ - 4), (px_, py_)], INK, 1.3, arrow_end=False, check=True)
        d.add(f'<path d="M{px_ - 8},{py_ + 12} L{px_},{py_} L{px_ + 8},{py_ + 12} z" fill="#fff" stroke="{INK}" stroke-width="1.3"/>')
        d.text(px_ - 12, (cy_ + py_) / 2, 'is a', 11, 500, MUTED, 'end', italic=True)
    # obstacle check: a line may only touch its own two ellipses
    problems = d.check()
    for name, segs in d.connectors:
        own = set(name.replace('->', ' ').replace(':', ' ').replace('-', ' ').split())
        for (x1, y1, x2, y2) in segs:
            for oid, ox0, oy0, ox1, oy1 in obstacles:
                if oid in name.split('->')[-1].split('-') or oid == name.split('->')[-1]: continue
                if f'-{oid}' in name or f':{oid}-' in name: continue
                steps = 60
                for k in range(1, steps):
                    t = k / steps; px, py = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t
                    if ox0 < px < ox1 and oy0 < py < oy1: problems.append(f'{name} crosses ellipse {oid}'); break
    if problems: raise SystemExit(f'{path}: {sorted(set(problems))}')
    d.save(path)

OUT = '../../docs/diagrams/'

# ------------------------------------------------------------------ The big overall diagram
guest_cases = [('browse', 'Browse skills, people and mentors'), ('read', 'Read the Experience Legacy'), ('explore', 'Explore problems and communities'), ('register', 'Register an account'), ('login', 'Sign in')]
member_cases = [
    ('profile', 'Manage profile and skills'), ('matches', 'Get smart skill matches'), ('request', 'Request a skill exchange'), ('respond', 'Accept or decline a request'),
    ('confirm', 'Confirm session and transfer credits'), ('canceldispute', 'Cancel or dispute an exchange'), ('review', 'Review an exchange partner'), ('wallet', 'View credits wallet and ledger'),
    ('publishexp', 'Publish an experience or case study'), ('media', 'Attach video, audio or documents'), ('engage', 'Like, save and comment'), ('publishprob', 'Publish a problem'),
    ('answer', 'Answer or share a related experience'), ('accept', 'Accept a solution'), ('reqmentor', 'Request (reverse) mentorship'), ('sessions', 'Accept and schedule mentorship sessions'),
    ('feedback', 'Give session feedback'), ('community', 'Create or join a community'), ('posts', 'Post discussions, resources, sessions'), ('chat', 'Chat in real time'),
    ('notify', 'Receive live notifications'), ('report', 'Report content'),
    ('aiexp', 'Organise an experience with AI'), ('aiprob', 'Understand a problem with AI'), ('aipath', 'Get a personal learning path'),
]
admin_cases = [('moderate', 'Moderate reports and content'), ('users', 'Manage users and roles'), ('disputes', 'Resolve exchange disputes'), ('ledger', 'Monitor ledger and adjust credits'), ('categories', 'Manage skill categories'), ('analytics', 'View analytics and service health')]
build(OUT + 'use-case-overview.svg', 'SkillBridge — complete use case diagram',
      'All actors and use cases. A member can do everything a guest can; AI use cases use the external Claude API.',
      left=[('Guest', 'visitor', [c for c, _ in guest_cases]), ('Member', 'learner · teacher · mentor', [c for c, _ in member_cases])],
      cases=guest_cases + member_cases + admin_cases,
      right=[('Claude API', 'external · optional', ['aiexp', 'aiprob', 'aipath']), ('Administrator', 'moderation team', [c for c, _ in admin_cases])],
      groups=[('Public access', [c for c, _ in guest_cases]), ('Skill exchange & credits', ['profile', 'matches', 'request', 'respond', 'confirm', 'canceldispute', 'review', 'wallet']),
              ('Experience Legacy', ['publishexp', 'media', 'engage']), ('Problems & collaboration', ['publishprob', 'answer', 'accept']), ('Mentorship', ['reqmentor', 'sessions', 'feedback']),
              ('Communities & real-time communication', ['community', 'posts', 'chat', 'notify', 'report']), ('AI assistance (optional)', ['aiexp', 'aiprob', 'aipath']), ('Administration', [c for c, _ in admin_cases])],
      generalize=('Member', 'Guest'), gap=46)

# ------------------------------------------------------------------ Per-module diagrams
build(OUT + 'use-case-skill-exchange.svg', 'Use cases — Skill exchange and credits', 'Credits are reserved when a session is booked and move only when both people confirm. Any member can be learner or teacher.',
      left=[('Member', 'learner or teacher', ['find', 'request', 'confirm', 'respond', 'cancel', 'dispute', 'review', 'wallet'])],
      cases=[('find', 'Find skills and matches'), ('request', 'Request an exchange (swap or credits)'), ('confirm', 'Confirm the session took place'), ('respond', 'Accept or decline a request'),
             ('cancel', 'Cancel an exchange'), ('dispute', 'Open a dispute'), ('review', 'Review the other person'), ('wallet', 'View wallet and ledger')],
      extra=[('reserve', 'Reserve credits (escrow)'), ('transfer', 'Transfer credits to the teacher'), ('refund', 'Refund reserved credits'), ('resolve', 'Resolve the dispute')],
      includes=[('request', 'reserve', 'include'), ('confirm', 'transfer', 'include'), ('respond', 'refund', 'include'), ('cancel', 'refund', 'include'), ('dispute', 'resolve', 'extend')],
      right=[('Administrator', '', ['resolve'])])

build(OUT + 'use-case-experience-legacy.svg', 'Use cases — Experience Legacy', 'Experienced people preserve what they learned. AI help is optional and the author reviews everything before publishing.',
      left=[('Member', 'author or reader', ['publish', 'edit', 'search', 'like', 'comment', 'report'])],
      cases=[('publish', 'Publish an experience or case study'), ('edit', 'Edit or delete own experience'), ('search', 'Explore and filter experiences'), ('like', 'Value or save an experience'),
             ('comment', 'Comment or ask the author'), ('report', 'Report content')],
      extra=[('attach', 'Attach video, audio, images, PDF'), ('organise', 'Organise text with the AI assistant'), ('hide', 'Hide reported content')],
      includes=[('publish', 'attach', 'extend'), ('publish', 'organise', 'extend'), ('report', 'hide', 'extend')],
      right=[('Claude API', 'optional', ['organise']), ('Administrator', '', ['hide'])])

build(OUT + 'use-case-problems.svg', 'Use cases — Problems and community collaboration', 'Real problems meet past experience: related experiences are suggested automatically and accepted helpers earn a credit.',
      left=[('Member', 'asker or helper', ['publish', 'browse', 'respond', 'reply', 'helpful', 'accept', 'report'])],
      cases=[('publish', 'Publish a problem'), ('browse', 'Browse and follow problems'), ('respond', 'Respond: solution, experience, question'), ('reply', 'Reply in a thread'),
             ('helpful', 'Mark a response helpful'), ('accept', 'Accept a solution'), ('report', 'Report a response')],
      extra=[('ai', 'Understand the problem with AI'), ('related', 'See related experiences'), ('notifyf', 'Notify followers'), ('credit', 'Earn a contribution credit')],
      includes=[('publish', 'ai', 'extend'), ('publish', 'related', 'include'), ('respond', 'notifyf', 'include'), ('accept', 'credit', 'include')],
      right=[('Claude API', 'optional', ['ai'])])

build(OUT + 'use-case-mentorship.svg', 'Use cases — Mentorship', 'Structured, long-term guidance in both directions: traditional and reverse mentorship.',
      left=[('Member', 'mentor or mentee', ['become', 'find', 'request', 'respond', 'schedule', 'complete', 'feedback', 'chat', 'end'])],
      cases=[('become', 'Offer mentorship (mentor profile)'), ('find', 'Find a mentor'), ('request', 'Request traditional or reverse mentorship'), ('respond', 'Accept or decline a mentee'),
             ('schedule', 'Schedule a session'), ('complete', 'Complete or cancel a session'), ('feedback', 'Give session feedback'), ('chat', 'Chat with mentor or mentee'), ('end', 'End the mentorship')],
      extra=[('notifyp', 'Notify the other person'), ('rating', 'Update the mentor rating')],
      includes=[('request', 'notifyp', 'include'), ('respond', 'notifyp', 'include'), ('schedule', 'notifyp', 'include'), ('feedback', 'rating', 'include')])

build(OUT + 'use-case-communities-communication.svg', 'Use cases — Communities and real-time communication', 'Learning groups, live private chat and live notifications delivered over Socket.IO by the API Gateway.',
      left=[('Member', '', ['create', 'join', 'post', 'session', 'rsvp', 'reply', 'message', 'typing', 'notify'])],
      cases=[('create', 'Create a community'), ('join', 'Join or leave a community'), ('post', 'Post a discussion, resource or project'), ('session', 'Organise a group session'),
             ('rsvp', 'Attend a group session'), ('reply', 'Reply to a post'), ('message', 'Send a private message'), ('typing', 'See typing and online status'), ('notify', 'Receive live notifications')],
      extra=[('notifym', 'Notify members of the session'), ('persist', 'Save message history'), ('push', 'Push to every open tab')],
      includes=[('session', 'notifym', 'include'), ('message', 'persist', 'include'), ('notify', 'push', 'include')])

build(OUT + 'use-case-administration.svg', 'Use cases — Administration', 'Administrative functions are reachable only with the admin role, checked at the gateway and again in each service.',
      left=[('Administrator', '', ['analytics', 'users', 'reports', 'content', 'disputes', 'ledger', 'adjust', 'categories', 'archive'])],
      cases=[('analytics', 'View analytics and service health'), ('users', 'Suspend users or change roles'), ('reports', 'Review reported content'), ('content', 'Hide or restore content'),
             ('disputes', 'Resolve exchange disputes'), ('ledger', 'Monitor the credit ledger'), ('adjust', 'Adjust a member’s credits'), ('categories', 'Manage skill categories'), ('archive', 'Archive a community')],
      extra=[('settle', 'Refund learner or pay teacher'), ('record', 'Record an audited ledger entry')],
      includes=[('disputes', 'settle', 'include'), ('adjust', 'record', 'include')])
