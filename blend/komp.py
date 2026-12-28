import cv2, numpy as np, json, sys
fg=cv2.imread('kare.png',cv2.IMREAD_UNCHANGED); H,W=fg.shape[:2]
sky=np.zeros((H,W,3),np.float32)
for y in range(H): t=min(1,y/(H*0.6)); sky[y]=np.array([240,190,110])*(1-t)+np.array([250,232,196])*t
for (cx,cy,r) in ((200,90,45),(260,80,60),(330,95,40),(950,70,50),(1020,60,65),(1090,78,42)): cv2.circle(sky,(cx,cy),r,(255,255,255),-1,cv2.LINE_AA)
a=fg[...,3:4].astype(np.float32)/255; img=fg[...,:3].astype(np.float32)*a+sky*(1-a)
Y=json.load(open('yerler.json'))
for k,f in (('aras','aras-wave'),('kenan','kenan-stand'),('leyla','leyla-point')):
    x,y,h=Y[k]; c=cv2.imread(f'kes/{f}.png',cv2.IMREAD_UNCHANGED); bb=cv2.boundingRect(c[...,3]); c=c[bb[1]:bb[1]+bb[3],bb[0]:bb[0]+bb[2]]
    s=h/c.shape[0]; c=cv2.resize(c,(max(1,int(c.shape[1]*s)),int(h)),interpolation=cv2.INTER_AREA)
    ov=img.copy(); cv2.ellipse(ov,(int(x),int(y)),(int(c.shape[1]*0.5),int(c.shape[1]*0.13)),0,0,360,(30,40,30),-1,cv2.LINE_AA); img=img*0.6+ov*0.4
    x0,y0=int(x-c.shape[1]/2),int(y-c.shape[0]); aa=c[...,3:4].astype(np.float32)/255
    reg=img[y0:y0+c.shape[0],x0:x0+c.shape[1]]; img[y0:y0+c.shape[0],x0:x0+c.shape[1]]=c[...,:3]*aa+reg*(1-aa)
cv2.imwrite(sys.argv[1] if len(sys.argv)>1 else 'stil.jpg',img.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,92])
