# Nibiru Hoca konuşan avatar kareleri: sahibin görselinden (yeniden çizim yok)
from PIL import Image
import numpy as np, cv2, json
SRC = Image.open('avatar_kaynak.png').convert('RGBA'); A = np.array(SRC)
AV = (21, 144, 679, 810)
lum = A[:, :, :3].astype(float).mean(axis=2)
H, W = lum.shape
yy, xx = np.mgrid[0:H, 0:W]
dark = (lum < 110)
box = (xx >= 300) & (xx <= 446) & (yy >= 524) & (yy <= 556)
must = (dark & box).astype(np.uint8)
must = cv2.morphologyEx(must, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
must = cv2.dilate(must, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
# büyük bileşeni al
n, lab, st, _ = cv2.connectedComponentsWithStats(must)
if n > 1: k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); must = (lab == k).astype(np.uint8)
must = cv2.dilate(must, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))

# boyanacak bölge: bıyık hariç gülümseme alanı
curl = ((lum < 140) & ((xx < 322) | (xx > 424)) & (xx >= 296) & (xx <= 450) & (yy >= 520) & (yy <= 552)).astype(np.uint8) & (1 - must)
curl = cv2.dilate(curl, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) & (1 - must)
reg = (((xx >= 298) & (xx <= 448) & (yy <= 570) & (yy >= 544)).astype(np.uint8) | curl) & (1 - must)
reg &= (1 - must)
# bölgeyi sadece koyu çizgi + dudak tonuyla sınırla değil, tamamen yeniden doldur
top_row = np.where(((np.arange(W) < 324) | (np.arange(W) > 422))[:, None], A[519, :, :3], A[541, :, :3]).astype(float); bot_row = A[569, :, :3].astype(float)
k = np.clip((yy - 519) / 50.0, 0, 1)[..., None]
grad = (top_row[None, :, :] * (1 - k) + bot_row[None, :, :] * k)
grad = cv2.GaussianBlur(grad.astype(np.float32), (9, 9), 0)
top_row = cv2.GaussianBlur(top_row[None].astype(np.float32), (1, 0), 6)[0] if False else top_row
grad = cv2.GaussianBlur(grad.astype(np.float32), (0, 0), 4)
feather = cv2.GaussianBlur(reg.astype(np.float32), (0, 0), 1.5); feather = np.maximum(feather, reg * 1.0) * (1 - must)
cfix = cv2.inpaint(cv2.cvtColor(A[:, :, :3], cv2.COLOR_RGB2BGR), ((curl | must) * 255).astype(np.uint8), 5, cv2.INPAINT_TELEA)
cfix = cv2.cvtColor(cfix, cv2.COLOR_BGR2RGB).astype(np.float32); grad = np.where((curl > 0)[..., None] & (yy < 544)[..., None], cfix, grad)
base = A.copy(); base[:, :, :3] = (grad * feather[..., None] + A[:, :, :3] * (1 - feather[..., None])).astype(np.uint8)
base_img = Image.fromarray(base)
must_img = Image.fromarray(np.dstack([A[:, :, :3], (must * A[:, :, 3])]).astype(np.uint8))
# keçi sakal (küçük üçgen) ayrı katman: çene inince aşağı kayar
soul = ((xx >= 338) & (xx <= 404) & (yy >= 572) & (yy <= 600) & (lum < 150)).astype(np.uint8)
soul = cv2.dilate(soul, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
soul_img = Image.fromarray(np.dstack([A[:, :, :3], soul * A[:, :, 3]]).astype(np.uint8))
soul_fill = cv2.inpaint(cv2.cvtColor(base[:, :, :3], cv2.COLOR_RGB2BGR), soul * 255, 7, cv2.INPAINT_TELEA)
base_ns = base.copy(); base_ns[:, :, :3] = np.where(soul[..., None] > 0, cv2.cvtColor(soul_fill, cv2.COLOR_BGR2RGB), base[:, :, :3])
CX, TOP, SX, SY = 373, 546, .58, .46
out = {}
for k in ['MBP', 'A', 'E', 'O', 'U', 'FV', 'L', 'S']:
    m = Image.open(f'agiz/{k}.png'); m = m.resize((round(m.size[0] * SX), round(m.size[1] * SY)), Image.LANCZOS)
    bottom = TOP + m.size[1]; drop = max(0, bottom - 576) + (2 if bottom > 576 else 0)
    f = Image.fromarray(base_ns.copy() if drop else base.copy())
    if drop: f.alpha_composite(soul_img.transform(soul_img.size, Image.AFFINE, (1, 0, 0, 0, 1, -drop)))
    f.alpha_composite(m, (CX - m.size[0] // 2, TOP - (4 if k in ('MBP', 'FV', 'S') else 0)))
    f.alpha_composite(must_img)
    f.crop(AV).save(f'kare_{k}.png'); out[k] = drop
SRC.crop(AV).save('kare_X.png')
print(out)
