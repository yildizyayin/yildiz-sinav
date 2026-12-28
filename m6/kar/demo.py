import numpy as np, math, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, FPS, D = 1280, 720, 24, 10.0
bg0 = Image.open('/home/claude/blend/r3_alcak_post.png').convert('RGB').resize((1440, 810), Image.LANCZOS)
F = ImageFont.truetype('/home/claude/seri/sezon2/rx-poppins-bold.ttf', 30); Fn = ImageFont.truetype('/home/claude/seri/sezon2/rx-poppins-bold.ttf', 22)
def load(k, h):
    im = Image.open(f'{k}.png').convert('RGBA'); s = h / im.height; return im.resize((int(im.width * s), h), Image.LANCZOS)
C = {'leyla': load('leyla', 470), 'bulut': load('bulut', 400), 'kenan': load('kenan', 410), 'kuantum': load('kuantum', 120)}
POS = {'leyla': 250, 'kenan': 900, 'bulut': 1110, 'kuantum': 1000}
LINES = [(0.8, 4.0, 'leyla', 'Leyla Öğretmen', 'Çocuklar, yirmi dört sandalyemiz var!'),
         (4.3, 6.8, 'kenan', 'Kenan', 'Kolay! Tek sıra yaparız.'),
         (7.0, 9.6, 'bulut', 'Bulut', 'O zaman arkadakiler dürbünle izler!')]
COL = {'leyla': (13, 148, 136), 'kenan': (30, 58, 138), 'bulut': (220, 38, 38)}
p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', 'hareket-denemesi.mp4'], stdin=subprocess.PIPE)
for i in range(int(D * FPS)):
    t = i / FPS; z = 1 + 0.04 * t / D
    bw, bh = int(1440 / z * 0.889), int(810 / z * 0.889)
    bg = bg0.crop(((1440 - bw) // 2, (810 - bh) // 2, (1440 - bw) // 2 + bw, (810 - bh) // 2 + bh)).resize((W, H))
    fr = bg.copy(); sh = Image.new('RGBA', (W, H)); sd = ImageDraw.Draw(sh)
    talk = next((l for l in LINES if l[0] <= t <= l[1]), None)
    for k, im in C.items():
        x = POS[k]; enter = {'leyla': 0.0, 'kenan': 3.9, 'bulut': 6.6, 'kuantum': 8.6}[k]
        u = min(1, max(0, (t - enter) / 0.5)); u = u * u * (3 - 2 * u)
        if u <= 0: continue
        if k == 'kuantum': x = int(1300 - 300 * u)
        else: x = int(x + (1 - u) * (-260 if x < 640 else 260))
        speaking = talk and talk[2] == k
        bob = abs(math.sin((t - (talk[0] if talk else 0)) * 8.5)) * 7 if speaking else 0
        br = 1 + 0.006 * math.sin(t * 2.4 + x)
        ang = math.sin(t * 4.2) * 1.4 if speaking else 0
        sc = 1.04 if speaking else 1.0
        w2, h2 = int(im.width * sc), int(im.height * sc * br)
        im2 = im.resize((w2, h2), Image.BILINEAR).rotate(ang, resample=Image.BICUBIC, expand=True, center=(w2 // 2, h2))
        if not speaking and talk and k != 'kuantum':
            a = im2.split()[3]; im2 = Image.merge('RGBA', [c.point(lambda v: int(v * 0.88)) for c in im2.split()[:3]] + [a])
        if u < 1: a = im2.split()[3].point(lambda v: int(v * u)); im2.putalpha(a)
        fy = 712
        sd.ellipse((x - im.width * 0.42, fy - 14, x + im.width * 0.42, fy + 10), fill=(0, 0, 0, int(90 * u)))
        fr.paste(im2, (x - im2.width // 2, int(fy - im2.height - bob)), im2)
    shb = sh.filter(ImageFilter.GaussianBlur(8)); base = bg.convert('RGBA'); base.alpha_composite(shb); base.alpha_composite(fr.convert('RGBA').copy() if False else Image.new('RGBA',(W,H),(0,0,0,0)))
    out = Image.alpha_composite(base, Image.new('RGBA', (W, H)))
    # karakterleri gölgenin üstüne tekrar bindir
    out = Image.composite(fr, out.convert('RGB'), Image.new('L', (W, H), 0))
    # basitçe: gölge + karakterler
    final = bg.convert('RGBA'); final.alpha_composite(shb)
    for k in []: pass
    final = final.convert('RGB')
    # fr içinde arka plan + karakterler var; gölgeyi karakterlerin altına koymak için fr'yi maskeyle bindir
    diff = np.any(np.asarray(fr) != np.asarray(bg), axis=2)
    fa = np.asarray(final).copy(); fa[diff] = np.asarray(fr)[diff]; final = Image.fromarray(fa)
    d = ImageDraw.Draw(final)
    if talk:
        k, nm, tx = talk[2], talk[3], talk[4]
        tw = d.textlength(tx, font=F); x0 = (W - tw) / 2 - 24
        d.rounded_rectangle((x0, 610, x0 + tw + 48, 672), 16, fill=(15, 23, 42))
        d.text((W / 2, 641), tx, font=F, fill='white', anchor='mm')
        nw = d.textlength(nm, font=Fn); d.rounded_rectangle((x0, 576, x0 + nw + 30, 612), 10, fill=COL[k]); d.text((x0 + 15, 594), nm, font=Fn, fill='white', anchor='lm')
    p.stdin.write(final.tobytes())
p.stdin.close(); p.wait()
