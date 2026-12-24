import sys, cv2, numpy as np
fs = sys.argv[2:]; ims = []
for f in fs:
    im = cv2.imread(f'st/{f}.jpg')
    if im is None: im = np.zeros((720, 1280, 3), np.uint8)
    im = cv2.resize(im, (426, 240)); cv2.putText(im, f, (6, 232), 0, .6, (0, 255, 255), 2); ims.append(im)
while len(ims) % 3: ims.append(np.zeros_like(ims[0]))
cv2.imwrite(sys.argv[1], np.vstack([np.hstack(ims[i:i + 3]) for i in range(0, len(ims), 3)]))
