import cv2, numpy as np, glob, os, math
def grade(im):
    f = im.astype(np.float32) / 255
    small = cv2.resize(f, None, fx=.25, fy=.25); br = np.clip(small - .75, 0, 1)
    bl = sum(cv2.GaussianBlur(br, (0, 0), s) for s in (2, 5, 10)) * .8; f = np.clip(f + cv2.resize(bl, (f.shape[1], f.shape[0])), 0, 1)
    lum = f.mean(2, keepdims=True); f = f * (lum * np.array([.94, 1, 1.06]) + (1 - lum) * np.array([1.05, 1, .95]))
    f = lum + (f - lum) * 1.15; f = np.clip((f - .5) * 1.06 + .51, 0, 1)
    return (f * 255).astype(np.uint8)
def flag(im):
    # düz kırmızı bayrağa ay-yıldız çiz
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); m = (((hsv[..., 0] < 8) | (hsv[..., 0] > 172)) & (hsv[..., 1] > 90) & (hsv[..., 2] > 150)).astype(np.uint8)
    m[im.shape[0] // 3:] = 0; n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2: return im
    j = 1 + np.argmax(st[1:, 4]); x, y, w, h = st[j, :4]
    if w < 12: return im
    im[y:y + h, x:x + w] = (36, 10, 227)
    cx, cy, r = x + w * .42, y + h / 2, h * .25; S = 4
    big = np.zeros((h * S, w * S), np.uint8)
    cv2.circle(big, (int((cx - x) * S), int((cy - y) * S)), int(r * S), 255, -1)
    cv2.circle(big, (int((cx - x + r * .25) * S), int((cy - y) * S)), int(r * .8 * S), 0, -1)
    sx, sy, sr = cx - x + r * 1.05, cy - y, r * .45
    pts = [(int((sx + (sr if k % 2 == 0 else sr * .4) * math.cos(-math.pi / 2 + k * math.pi / 5 + math.pi / 2)) * S), int((sy + (sr if k % 2 == 0 else sr * .4) * math.sin(-math.pi / 2 + k * math.pi / 5 + math.pi / 2)) * S)) for k in range(10)]
    cv2.fillPoly(big, [np.array(pts)], 255)
    a = cv2.resize(big, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255
    reg = im[y:y + h, x:x + w].astype(np.float32); im[y:y + h, x:x + w] = (reg * (1 - a) + 255 * a).astype(np.uint8)
    return im
for f in sorted(glob.glob('/home/claude/blend/m611/*/*.png')):
    mod = f.split('/')[-2]; nm = os.path.basename(f)[:-4]
    im = cv2.imread(f)
    if mod in ('genel', 'alcak'): im = flag(im)
    cv2.imwrite(f'plates/{mod}_{nm}.jpg', grade(im), [cv2.IMWRITE_JPEG_QUALITY, 90])
print(len(glob.glob('plates/*.jpg')))
