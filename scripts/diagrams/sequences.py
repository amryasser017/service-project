"""Sequence diagrams for the two most important cross-service flows."""
from svg import *

def sequence(path, title, subtitle, lanes, steps, height_per=44):
    W = 160 + 200 * (len(lanes) - 1) + 160
    H = 170 + height_per * len(steps) + 60
    d = Diagram(W, H, title, subtitle)
    d.text(40, 46, title, 24, 500, INK, 'start', SERIF)
    d.text(40, 70, subtitle, 12.5, 400, MUTED, 'start')
    xs = {}
    for i, (key, label, sub, kind) in enumerate(lanes):
        x = 160 + 200 * i; xs[key] = x
        fill, stroke, color = {'gw': (TEAL9, TEAL9, '#fff'), 'svc': (TEAL0, TEAL5, INK), 'ext': ('#fff', LINE, INK), 'bus': (AMB0, AMB, '#7f4f18')}[kind]
        d.rect(x - 84, 96, 168, 50, fill, stroke, 10, 1.3)
        d.text(x, 117, label, 13, 600, color)
        d.text(x, 134, sub, 10.5, 400, TEAL1 if kind == 'gw' else MUTED)
        d.add(f'<line x1="{x}" y1="146" x2="{x}" y2="{H - 40}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
    y = 180
    for s in steps:
        a, b, label, kind = s[0], s[1], s[2], s[3] if len(s) > 3 else 'sync'
        color = {'sync': INK, 'tcp': TEAL6, 'reply': MUTED, 'event': AMB, 'ws': TEAL5, 'grpc': INDIGO}[kind]
        dash = {'reply': '4 4', 'event': '5 4'}.get(kind)
        if a == b:
            x = xs[a]
            d.add(f'<path d="M{x},{y - 8} h36 v16 h-34" fill="none" stroke="{color}" stroke-width="1.3" marker-end="url(#arr-{color.strip("#")})"/>')
            d._markers.add(color)
            d.text(x + 44, y + 4, label, 11.5, 500, color, 'start')
        else:
            d.connector(f'{label}-{y}', [(xs[a], y), (xs[b], y)], color, 1.4, dash=dash, check=False)
            mid = (xs[a] + xs[b]) / 2
            d.text(mid, y - 7, label, 11.5, 500, color)
        y += height_per
    d.save(path)

OUT = '../../docs/diagrams/'
sequence(OUT + 'sequence-credit-exchange.svg', 'Sequence — booking and completing a credit session',
         'Escrow keeps credits safe: reserved on request, transferred only after both people confirm. Notifications are event-driven.',
         [('br', 'Learner (browser)', 'Next.js', 'ext'), ('gw', 'API Gateway', 'JWT · routing', 'gw'), ('ex', 'exchange-service', 'TCP :4103', 'svc'), ('pr', 'profile-service', 'TCP :4102', 'svc'),
          ('wa', 'wallet-service', 'TCP :4104', 'svc'), ('bus', 'Redis broker', 'events', 'bus'), ('no', 'notification-service', 'TCP + Redis', 'svc'), ('te', 'Teacher (browser)', 'Socket.IO', 'ext')],
         [('br', 'gw', 'POST /exchanges  (Bearer JWT)'), ('gw', 'gw', 'verify JWT → actor'), ('gw', 'ex', 'exchange.create {actor, …}', 'tcp'), ('ex', 'pr', 'profile.get (teacher offers skill?)', 'tcp'),
          ('pr', 'ex', 'profile', 'reply'), ('ex', 'wa', 'wallet.hold {amount, idempotencyKey}', 'tcp'), ('wa', 'wa', 'balance ≥ amount → balance−, held+'), ('wa', 'ex', 'hold', 'reply'),
          ('ex', 'bus', 'emit exchange.requested', 'event'), ('ex', 'gw', 'exchange (pending)', 'reply'), ('gw', 'br', '201 Created', 'reply'), ('bus', 'no', 'exchange.requested', 'event'),
          ('no', 'bus', 'emit notification.created', 'event'), ('bus', 'gw', 'notification.created', 'event'), ('gw', 'te', 'socket "notification"', 'ws'),
          ('te', 'gw', 'accept · later both confirm'), ('gw', 'ex', 'exchange.confirm (second confirmation)', 'tcp'), ('ex', 'wa', 'wallet.capture {holdId}', 'tcp'),
          ('wa', 'wa', 'learner held−, teacher balance+ · ledger'), ('wa', 'ex', 'captured', 'reply'), ('ex', 'bus', 'emit exchange.completed', 'event')])

sequence(OUT + 'sequence-live-message.svg', 'Sequence — sending a live chat message',
         'Messages are persisted by messaging-service before the gateway delivers them to the other person’s open tabs.',
         [('a', 'Sara (browser)', 'socket.io-client', 'ext'), ('gw', 'API Gateway', 'RealtimeGateway', 'gw'), ('ms', 'messaging-service', 'TCP :4108', 'svc'), ('db', 'messaging_db', 'MongoDB', 'svc'), ('b', 'Ahmed (browser)', 'socket.io-client', 'ext')],
         [('a', 'gw', 'connect {auth: token}', 'ws'), ('gw', 'gw', 'verify JWT · join room user:<id>'), ('a', 'gw', 'emit conversation:join', 'ws'), ('gw', 'ms', 'messaging.get (is member?)', 'tcp'),
          ('ms', 'gw', 'conversation', 'reply'), ('a', 'gw', 'emit message:send {body, clientId}', 'ws'), ('gw', 'ms', 'messaging.send {actor, …}', 'tcp'), ('ms', 'db', 'insert message · unread+1', 'sync'),
          ('ms', 'gw', 'message + conversation', 'reply'), ('gw', 'b', 'emit message:new → room user:<Ahmed>', 'ws'), ('gw', 'a', 'ack {ok, message}', 'reply'),
          ('b', 'gw', 'emit typing / conversation:read', 'ws'), ('gw', 'a', 'typing · read receipt (broadcast)', 'ws')])
