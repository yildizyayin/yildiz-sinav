import cv2, numpy as np, json
im = cv2.imread('sayfa.png')
bg = np.median(np.concatenate([im[:20].reshape(-1,3), im[-20:].reshape(-1,3)]), 0)
B = {'leyla':(120,45,395,428),'ali':(550,100,750,432),'can':(950,80,1120,432),'defne':(165,445,315,812),'elif':(550,465,710,812),
     'zeynep':(960,465,1130,814),'mete':(170,855,355,1168),'bulut':(560,850,730,1168),'kuantum':(770,1015,885,1160),'kenan':(950,850,1115,1168)}
feet = {}
for k,(x0,y0,x1,y1) in B.items():
    c = im[y0-4:y1+4, x0-4:x1+4].copy()
    d = np.linalg.norm(c.astype(float) - bg, axis=2)
    hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV)
    bgl = ((d < 30) | ((hsv[...,1] < 85) & (hsv[...,2] > 150) & ((hsv[...,0] < 25) | (hsv[...,0] > 160)) & (d < 130))).astype(np.uint8)
    n, lab = cv2.connectedComponents(bgl, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
    back = np.isin(lab, list(edge)) & (bgl == 1)
    m = (~back).astype(np.uint8)
    hole = ((d < 12) & (m == 1)).astype(np.uint8); nh, lh, sh2, _ = cv2.connectedComponentsWithStats(hole, connectivity=4)
    for j in range(1, nh):
        if sh2[j, cv2.CC_STAT_AREA] > 250: m[lh == j] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3,3),np.uint8))
    n2, lab2, st, _ = cv2.connectedComponentsWithStats(m)
    big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); m = (lab2 == big).astype(np.float32)
    a = cv2.GaussianBlur(m, (3,3), 0)
    ys, xs = np.where(m > 0); c = c[ys.min():ys.max()+1, xs.min():xs.max()+1]; a = a[ys.min():ys.max()+1, xs.min():xs.max()+1]
    cv2.imwrite(f'{k}.png', np.dstack([c, (a*255).astype(np.uint8)])); print(k, c.shape[:2])
