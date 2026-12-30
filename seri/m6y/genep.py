# Senaryodan bölüm kurgusu (ep/<key>.js) üretir: plaka, karakter dizilişi, panel, soru şıkları, cevap etiketi
import json, random, sys
sys.path.insert(0, '/home/claude/seri/m6y')
exec(open('/home/claude/seri/m6y/senaryo.py').read()); exec(open('/home/claude/seri/m6y/senaryo_a.py').read()); exec(open('/home/claude/seri/m6y/senaryo_b.py').read())
from vis import VIS
CHAR = {'K': 'kaan', 'E': 'ela', 'B': 'aras', 'M': 'kenan', 'A': 'ali', 'L': 'elif', 'T': 'mete', 'R': 'mert', 'O': 'leyla', 'Z': 'zeynep', 'C': 'can', 'D': 'defne', 'H': 'nehir'}
LEFT = [110, 240]; RIGHT = [1170, 1040]
J = lambda x: json.dumps(x, ensure_ascii=False)
def gen(key):
    e = EP[key]; v = VIS[key]; out = []; plates = sorted({p[0] for k2, p in v['s'].items() if k2 != 'kuantum'})
    out.append(f'// PLATES: {J(plates)}')
    out.append(f'// {e["code"]} · {e["title"]} — yeni kadro; genep.py ile üretildi')
    rnd = random.Random(key); qi = 0; sids = list(e['scenes'])
    for n, sid in enumerate(sids):
        lines = e['scenes'][sid]; spec = v['s'][sid]; plate, ptitle, plines = spec[0], spec[1], spec[2]; extra = spec[3] if len(spec) > 3 else None
        speakers = []
        for ln in lines:
            if ln[0] not in ('N',) and ln[0] not in speakers: speakers.append(ln[0])
        crew = []
        for i, w in enumerate(sorted(speakers, key=lambda w: -sum(1 for ln in lines if ln[0] == w))[:4]):
            k = CHAR[w]
            if i % 2 == 0: crew.append([k, LEFT[i // 2], .58 if k != 'leyla' else .64, {'look': [1, -.2]}])
            else: crew.append([k, RIGHT[i // 2], .58 if k != 'leyla' else .64, {'dir': -1, 'look': [-1, -.2]}])
        items = []
        qseg = [i for i, ln in enumerate(lines) if len(ln) > 2]
        if plines:
            until = f'SG.{sid}[{qseg[0]}][0] - .1' if qseg else '99'
            items.append(f"{{ s: [{4.3 if n == 0 else 0.2}, 99], k: 'panel', title: {J(ptitle)}, lines: {J(plines)}, py: 30, ph: 360, ls: {34 if len(plines) <= 3 else 28}, lh: {64 if len(plines) <= 3 else 46}, stag: .35 }}")
        for qs in qseg:
            opts = OPT[key][qi][:]; corr = opts[0]; rnd.shuffle(opts); qi += 1
            items.append(f"{{ s: {qs}, k: 'q', opts: {J(opts)}, oy: 345, osize: 24 }}")
            items.append(f"{{ s: {qs + 1}, k: 'a', text: {J('✓ ' + corr)}, y: 345, size: 30 }}")
        title = f", title: [{J(f'6. SINIF MATEMATİK · {e["no"]}. BÖLÜM')}, {J(e['title'].replace('i', 'İ').replace('ı', 'I').upper())}, {J(v['line2'])}]" if n == 0 else ''
        post = 'overlays'
        if extra == 'par': post = "(t) => { overlays(t); }"
        kq = ''
        if v['s'].get('kuantum') == sid: kq = f", pre: (t) => {{ if (t > SG.{sid}[SG.{sid}.length - 1][0]) kuantum(640, 600, .5, t); }}"
        last = ', last: true' if n == len(sids) - 1 else ''
        out.append(f"mk('{sid}', {{ bg: [{J(plate)}, 1.02, 640, 360], lay: (t) => crew({J(crew)}), post: {post}{title}{kq}{last},\n  items: [{', '.join(items)}] }});")
    open(f'/home/claude/seri/m6y/ep/{key}.js', 'w').write('\n'.join(out) + '\n')
if __name__ == '__main__':
    for k in sys.argv[1:]: gen(k); print('ep', k)
