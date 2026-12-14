"""Tiny SVG toolkit for SkillBridge diagrams, with a crossing checker.

Every connector is registered as a list of straight segments. check() verifies that
no two connectors intersect (except where they intentionally share an endpoint), so
the published diagrams never have overlapping or crossing lines."""
from itertools import combinations
from xml.sax.saxutils import escape

INK = '#13201f'; MUTED = '#5b6764'; LINE = '#7d8784'; PAPER = '#f7f6f2'
TEAL9 = '#0f463f'; TEAL6 = '#156c5f'; TEAL5 = '#1d8674'; TEAL1 = '#d5ede7'; TEAL0 = '#eef7f5'
AMB = '#c47f23'; AMB1 = '#f9e7c9'; AMB0 = '#fdf6eb'; INDIGO = '#3d4aa8'; INDIGO0 = '#eef0fc'
FONT = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif"
SERIF = "Newsreader, Georgia, 'Times New Roman', serif"

class Diagram:
    def __init__(self, w, h, title, desc):
        self.w, self.h, self.title, self.desc = w, h, title, desc
        self.parts = []
        self.connectors = []  # (name, [(x1,y1,x2,y2), ...])
        self._markers = set()

    def add(self, s): self.parts.append(s)

    def text(self, x, y, s, size=13, weight=400, color=INK, anchor='middle', family=FONT, italic=False):
        st = ' font-style="italic"' if italic else ''
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{family}" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}"{st}>{escape(s)}</text>')

    def rect(self, x, y, w, h, fill='#fff', stroke=LINE, rx=10, sw=1.2, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def ellipse(self, cx, cy, rx, ry, fill='#fff', stroke=TEAL6, sw=1.4):
        self.add(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')

    def cylinder(self, x, y, w, h, label, fill=TEAL0, stroke=TEAL6):
        e = 7
        self.add(f'<path d="M{x},{y+e} v{h-2*e} a{w/2},{e} 0 0 0 {w},0 v{-(h-2*e)} a{w/2},{e} 0 0 0 {-w},0 z" fill="{fill}" stroke="{stroke}" stroke-width="1.2"/>')
        self.add(f'<ellipse cx="{x+w/2}" cy="{y+e}" rx="{w/2}" ry="{e}" fill="{fill}" stroke="{stroke}" stroke-width="1.2"/>')
        self.text(x + w / 2, y + h / 2 + 8, label, 11, 500, TEAL9, family="'JetBrains Mono', Menlo, monospace")

    def actor(self, x, y, label, color=INK, sub=None, side='below'):
        """Stick figure; (x, y) is the top of the head. Returns the anchor point at the hands."""
        self.add(f'<g stroke="{color}" stroke-width="1.8" fill="none" stroke-linecap="round">'
                 f'<circle cx="{x}" cy="{y+9}" r="9" fill="#fff"/><line x1="{x}" y1="{y+18}" x2="{x}" y2="{y+44}"/>'
                 f'<line x1="{x-15}" y1="{y+28}" x2="{x+15}" y2="{y+28}"/><line x1="{x}" y1="{y+44}" x2="{x-13}" y2="{y+64}"/>'
                 f'<line x1="{x}" y1="{y+44}" x2="{x+13}" y2="{y+64}"/></g>')
        if side == 'below':
            self.text(x, y + 82, label, 13, 600, color)
            if sub: self.text(x, y + 97, sub, 11, 400, MUTED)
        else:  # beside the figure, away from the lines
            ax, anc = (x - 26, 'end') if side == 'left' else (x + 26, 'start')
            self.text(ax, y + 30, label, 13, 600, color, anc)
            if sub: self.text(ax, y + 46, sub, 11, 400, MUTED, anc)
        return (x, y + 28)

    def connector(self, name, points, color=LINE, width=1.4, dash=None, arrow_end=True, arrow_start=False, label=None, label_at=None, label_color=None, label_size=11, check=True):
        segs = [(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]) for i in range(len(points) - 1)]
        if check: self.connectors.append((name, segs))
        d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in points)
        mid = f'arr-{color.strip("#")}'
        me = f' marker-end="url(#{mid})"' if arrow_end else ''
        ms = f' marker-start="url(#{mid}-s)"' if arrow_start else ''
        da = f' stroke-dasharray="{dash}"' if dash else ''
        self.add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}"{da}{me}{ms} stroke-linejoin="round"/>')
        self._markers.add(color)
        if label:
            lx, ly = label_at if label_at else ((points[0][0] + points[-1][0]) / 2, (points[0][1] + points[-1][1]) / 2)
            wpx = len(label) * label_size * 0.58 + 10
            self.add(f'<rect x="{lx - wpx/2:.1f}" y="{ly - label_size + 1:.1f}" width="{wpx:.1f}" height="{label_size + 7}" rx="4" fill="{PAPER}" fill-opacity="0.96"/>')
            self.text(lx, ly + 3, label, label_size, 600, label_color or color)

    _markers = set()

    def check(self):
        def inter(a, b):
            (x1, y1, x2, y2), (x3, y3, x4, y4) = a, b
            def orient(ax, ay, bx, by, cx, cy):
                v = (by - ay) * (cx - bx) - (bx - ax) * (cy - by)
                return 0 if abs(v) < 1e-9 else (1 if v > 0 else 2)
            def on(ax, ay, bx, by, cx, cy):
                return min(ax, cx) - 1e-9 <= bx <= max(ax, cx) + 1e-9 and min(ay, cy) - 1e-9 <= by <= max(ay, cy) + 1e-9
            o1, o2, o3, o4 = orient(x1, y1, x2, y2, x3, y3), orient(x1, y1, x2, y2, x4, y4), orient(x3, y3, x4, y4, x1, y1), orient(x3, y3, x4, y4, x2, y2)
            if o1 != o2 and o3 != o4: return True
            if o1 == 0 and on(x1, y1, x3, y3, x2, y2): return True
            if o2 == 0 and on(x1, y1, x4, y4, x2, y2): return True
            if o3 == 0 and on(x3, y3, x1, y1, x4, y4): return True
            if o4 == 0 and on(x3, y3, x2, y2, x4, y4): return True
            return False
        problems = []
        for (n1, s1), (n2, s2) in combinations(self.connectors, 2):
            ends1 = {(s1[0][0], s1[0][1]), (s1[-1][2], s1[-1][3])}
            ends2 = {(s2[0][0], s2[0][1]), (s2[-1][2], s2[-1][3])}
            shared = ends1 & ends2
            for a in s1:
                for b in s2:
                    if inter(a, b):
                        # touching at a shared endpoint (e.g. fan-out from one actor) is allowed
                        pts = {(a[0], a[1]), (a[2], a[3])} & {(b[0], b[1]), (b[2], b[3])}
                        if pts and pts <= shared: continue
                        problems.append(f'{n1} x {n2}')
        return sorted(set(problems))

    def svg(self):
        defs = []
        for c in sorted(self._markers):
            mid = f'arr-{c.strip("#")}'
            defs.append(f'<marker id="{mid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>')
            defs.append(f'<marker id="{mid}-s" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M10,0 L0,5 L10,10 z" fill="{c}"/></marker>')
        head = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" role="img" aria-label="{escape(self.title)}">'
                f'<title>{escape(self.title)}</title><desc>{escape(self.desc)}</desc><defs>{"".join(defs)}</defs>'
                f'<rect width="{self.w}" height="{self.h}" fill="{PAPER}"/>')
        return head + ''.join(self.parts) + '</svg>'

    def save(self, path):
        problems = self.check()
        if problems:
            raise SystemExit(f'{path}: crossing connectors: {problems}')
        open(path, 'w').write(self.svg())
        print(f'wrote {path} ({len(self.connectors)} connectors, 0 crossings)')
