# Eksik soru görselleri — ANUNEX kendi çizimi (cairo). Çıktı: out/<soru-id>.png + gorsel-paketi.json
import cairocffi as cairo, json, math, os
R = []

INK, MUTE, LINE, BG, ACC, ACC2, SOFT = (0.12, 0.14, 0.2), (0.42, 0.45, 0.52), (0.82, 0.84, 0.88), (1, 1, 1), (0.16, 0.39, 0.85), (0.93, 0.45, 0.13), (0.94, 0.96, 1.0)
FONT = 'Inter'
manifest = {}

def canvas(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h); c = cairo.Context(s)
    c.set_source_rgb(*BG); c.paint(); return s, c
def font(c, size, bold=False): c.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(size)
def text(c, s, x, y, size=26, bold=False, col=INK, align='left'):
    font(c, size, bold); e = c.text_extents(s)
    dx = {'left': 0, 'center': -e[2] / 2 - e[0], 'right': -e[2] - e[0]}[align]
    c.set_source_rgb(*col); c.move_to(x + dx, y); c.show_text(s); c.new_path(); return e[2]
def rrect(c, x, y, w, h, r=14):
    c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2); c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2); c.close_path()
def stroke(c, col=INK, w=3): c.set_source_rgb(*col); c.set_line_width(w); c.stroke()
def fill(c, col): c.set_source_rgb(*col); c.fill()
def line(c, x1, y1, x2, y2, col=INK, w=3): c.move_to(x1, y1); c.line_to(x2, y2); stroke(c, col, w)
def arrow(c, x1, y1, x2, y2, col=INK, w=3, head=14):
    line(c, x1, y1, x2, y2, col, w); a = math.atan2(y2 - y1, x2 - x1)
    c.move_to(x2, y2); c.line_to(x2 - head * math.cos(a - 0.4), y2 - head * math.sin(a - 0.4)); c.line_to(x2 - head * math.cos(a + 0.4), y2 - head * math.sin(a + 0.4)); c.close_path(); fill(c, col)
def wrap(c, s, maxw, size, bold=False):
    font(c, size, bold); words, lines, cur = s.split(), [], ''
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if c.text_extents(t)[2] > maxw and cur: lines.append(cur); cur = wd
        else: cur = t
    return lines + ([cur] if cur else [])
def save(i, s, alt):
    qid = R[i]['id']; s.write_to_png(f'out/{qid}.png'); manifest[qid] = alt

def table(i, title, head, rows, alt, colw=None, w=1200):
    n = len(head); colw = colw or [(w - 80) / n] * n; rh = 64
    h = 110 + rh * (len(rows) + 1) + 40
    s, c = canvas(w, h); text(c, title, 40, 62, 30, True)
    x0, y0 = 40, 100
    rrect(c, x0, y0, sum(colw), rh * (len(rows) + 1), 12); fill(c, SOFT)
    c.rectangle(x0, y0, sum(colw), rh); fill(c, (0.86, 0.91, 1.0))
    x = x0
    for k, hd in enumerate(head): text(c, hd, x + colw[k] / 2, y0 + 41, 24, True, align='center'); x += colw[k]
    for r, row in enumerate(rows):
        y = y0 + rh * (r + 1)
        line(c, x0, y, x0 + sum(colw), y, LINE, 2); x = x0
        for k, v in enumerate(row): text(c, str(v), x + colw[k] / 2, y + 41, 25, False, align='center'); x += colw[k]
    x = x0
    for k in range(1, n): x += colw[k - 1]; line(c, x, y0, x, y0 + rh * (len(rows) + 1), LINE, 2)
    rrect(c, x0, y0, sum(colw), rh * (len(rows) + 1), 12); stroke(c, (0.6, 0.66, 0.78), 2)
    save(i, s, alt)

def card(i, title, rows, alt, w=1200):
    s0, c0 = canvas(10, 10); body = [(k, wrap(c0, v, w - 470, 25)) for k, v in rows]
    h = 130 + sum(max(1, len(l)) * 36 + 30 for _, l in body) + 30
    s, c = canvas(w, h); rrect(c, 30, 30, w - 60, h - 60, 22); fill(c, SOFT); rrect(c, 30, 30, w - 60, h - 60, 22); stroke(c, (0.6, 0.66, 0.78), 2)
    text(c, title, 70, 92, 30, True, ACC); y = 140
    for k, l in body:
        text(c, k, 70, y + 8, 24, True)
        for j, ln in enumerate(l): text(c, ln, 420, y + 8 + j * 36, 25)
        y += max(1, len(l)) * 36 + 30
    save(i, s, alt)

