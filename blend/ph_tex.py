import json, os, sys, urllib.request
op=urllib.request.build_opener(); op.addheaders=[('User-Agent','ANUNEX-egitim/1.0')]; urllib.request.install_opener(op)
for i in sys.argv[1:]:
    f=json.load(urllib.request.urlopen(f'https://api.polyhaven.com/files/{i}'))
    os.makedirs(f'/home/claude/varlik/ph/t/{i}',exist_ok=True)
    for k,nm in (('Diffuse','diff'),('nor_gl','nor'),('Rough','rough'),('Displacement','disp'),('AO','ao')):
        if k in f: urllib.request.urlretrieve(f[k]['2k']['jpg']['url'] if 'jpg' in f[k]['2k'] else f[k]['2k']['png']['url'], f'/home/claude/varlik/ph/t/{i}/{nm}.jpg')
    print('OK',i,flush=True)
