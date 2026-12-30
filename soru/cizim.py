# Ortak çizim yardımcıları (PIL). Görseller 1000×560, beyaz zemin, sade.
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(s, b=False): return ImageFont.truetype(FB if b else F, s)
INK = (30, 41, 59); MUTED = (100, 116, 139); BLUE = (37, 99, 235); ORANGE = (234, 88, 12); GREEN = (22, 163, 74)
PURPLE = (124, 58, 237); RED = (220, 38, 38); LIGHT = (241, 245, 249); LINE = (203, 213, 225); YEL = (250, 204, 21)
W, H = 1000, 560
def canvas(title=None):
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
    if title: d.text((40, 26), title, font=font(30, True), fill=INK)
    return im, d
def ctext(d, xy, s, size=26, fill=INK, bold=False, anchor='mm'): d.text(xy, s, font=font(size, bold), fill=fill, anchor=anchor)
def box(d, x, y, w, h, fill=LIGHT, outline=LINE, r=14, width=2): d.rounded_rectangle([x, y, x + w, y + h], r, fill=fill, outline=outline, width=width)
def card(d, x, y, w, h, s, size=34, fill='white', outline=BLUE, color=INK):
    box(d, x, y, w, h, fill=fill, outline=outline, width=3); ctext(d, (x + w / 2, y + h / 2), s, size, color, True)
def save(im, path): im.save(path, 'JPEG', quality=92)
