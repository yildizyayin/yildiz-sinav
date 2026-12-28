import json, os, sys, urllib.request
op=urllib.request.build_opener(); op.addheaders=[('User-Agent','ANUNEX-egitim/1.0')]; urllib.request.install_opener(op)
OUT='/home/claude/varlik/ph'
def get(u, p):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if not os.path.exists(p): urllib.request.urlretrieve(u, p)
def files(i): return json.load(urllib.request.urlopen(f'https://api.polyhaven.com/files/{i}'))
kind, res = sys.argv[1], sys.argv[2]
for i in sys.argv[3:]:
    f = files(i)
    if kind == 'model':
        g = f['gltf'][res]['gltf']; get(g['url'], f'{OUT}/m/{i}/{i}.gltf')
        for rel, v in g.get('include', {}).items(): get(v['url'], f'{OUT}/m/{i}/{rel}')
    elif kind == 'hdri':
        get(f['hdri'][res]['hdr']['url'], f'{OUT}/hdri/{i}.hdr')
    else:
        g = f['blend'][res]['blend']
        for rel, v in g.get('include', {}).items(): get(v['url'], f'{OUT}/t/{i}/{rel}')
    print('OK', i, flush=True)
