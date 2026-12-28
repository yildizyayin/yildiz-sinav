# Bloom + renk düzenlemesi (color grading) + hafif vinyet
import cv2, numpy as np, sys
for p in sys.argv[1:]:
    im = cv2.imread(p).astype(np.float32) / 255
    br = np.clip(im - 0.72, 0, 1)                                   # parlak bölgeler
    bloom = sum(cv2.GaussianBlur(br, (0, 0), s) for s in (6, 18, 40)) * 0.9
    im = im + bloom
    im = np.clip(im, 0, 1)
    lum = im.mean(2, keepdims=True)
    warm = np.array([0.92, 1.0, 1.08]); cool = np.array([1.06, 1.0, 0.94])   # BGR: sıcak ışık, serin gölge
    im = im * (lum * warm + (1 - lum) * cool)
    im = lum + (im - lum) * 1.18                                    # doygunluk
    im = np.clip((im - 0.5) * 1.08 + 0.52, 0, 1)                    # kontrast + hafif kaldırma
    h, w = im.shape[:2]; y, x = np.ogrid[:h, :w]
    v = 1 - 0.28 * (((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2) / 2
    im = im * v[..., None]
    cv2.imwrite(p.replace('.png', '_post.png'), (np.clip(im, 0, 1) * 255).astype(np.uint8))
