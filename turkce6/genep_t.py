# Türkçe 6 · bölüm 2–4: senaryo → ep/<key>.js + plan/<key>.json (m6x/make_y.py ile işlenir)
import json, random, sys
sys.path.insert(0, '/home/claude/seri/t6b'); from senaryo import EP, OPT
J = lambda x: json.dumps(x, ensure_ascii=False)
P = json.load(open('/home/claude/seri/t6b/plans.json'))
up = lambda s: s.replace('i', 'İ').replace('ı', 'I').upper()
L1, L2, R1, R2 = 110, 240, 1170, 1040
def c(k, x): return [k, x, .64 if k == 'leyla' else .58, {'look': [1, -.2]} if x < 640 else {'dir': -1, 'look': [-1, -.2]}]
VIS = {
'tur6-02': dict(no=2, line2='Yıldızlar Yarışıyor · Dinlerken not tutma', s={
  's1': ('studyo', [c('ela', L1), c('ali', L2), c('mert', R1), c('defne', R2)], 'YILDIZLAR YARIŞIYOR', ['6-A: Ali · Elif', '6-B: Mert · Defne', 'Her doğru cevap: 10 puan']),
  's2': ('studyo', [c('elif', L1), c('ali', L2), c('ela', R1), c('kaan', R2)], 'SÖYLEŞİ', ['Konuşan: Nibiru Hoca', 'Konu: yağmur suyu']),
  's3': ('studyo', [c('ali', L1), c('elif', L2), c('defne', R1), c('ela', R2)], 'PUAN TABLOSU', ['6-A: 10 puan', '6-B: 10 puan']),
  's4': ('studyo', [c('elif', L1), c('ali', L2), c('mert', R1), c('ela', R2)], 'PUAN TABLOSU', ['6-A: 20 puan', '6-B: 10 puan']),
  's5': ('studyo', [c('elif', L1), c('ali', L2), c('mert', R1), c('ela', R2)], 'PUAN TABLOSU', ['6-A: 30 puan', '6-B: 20 puan'])},
  sfx={('s5', 2): [['sy-alkis', 1], ['sy-zafer', .8]], ('s1', 0): [['sy-alkis', .7]]}),
'tur6-03': dict(no=3, line2='Kaan Analiz · Kelimenin anlamını cümleden tahmin', s={
  's1': ('kaan_oda3d', [c('kaan', L1), c('aras', R1)], 'BUGÜNÜN KURALI', ['Sözlük yasak!', 'Anlamı cümleden tahmin et']),
  's2': ('kaan_oda3d', [c('kaan', L1), c('ela', R1)], None, None, 'goc_gok'),
  's3': ('kaan_oda3d', [c('kaan', L1), c('aras', R1)], None, None, 'goc_kiyi'),
  's4': ('kaan_oda3d', [c('kaan', L1), c('ela', R1)], None, None, 'goc_golet'),
  's5': ('kaan_oda3d', [c('kaan', L1), c('aras', R1)], 'SÖZLÜK', ['göç: bir yerden başka yere gitme', 'kıyı: kara ile suyun birleştiği yer', 'konaklamak: geceyi bir yerde geçirmek'])},
  sfx={('s5', 0): [['page', .8]], ('s3', 1): [['t6-gul-a', .5]]}, kuantum='s5'),
'tur6-04': dict(no=4, line2='6-A’da Bir Gün · Kim, ne, nerede, ne zaman?', s={
  's1': ('koridor3d', [c('kaan', L1), c('ali', L2)], None, None, None, 'spk'),
  's2': ('sinif3d_eylul', [c('ali', L1), c('aras', L2), c('elif', R1), c('kaan', R2)], 'ALİ’NİN DUYDUKLARI', ['Pazartesi', 'Spor salonu', 'Ünlü bir sporcu']),
  's3': ('studyo_masa', [c('ela', L1), c('kaan', R1)], 'DÖRT SORU', ['Kim?   Ne?', 'Nerede?   Ne zaman?'], None, 'spk'),
  's4': ('sinif3d_eylul', [c('ali', L1), c('aras', L2), c('elif', R1), c('ela', R2)], 'DÖRT SORU', ['Nerede? → kütüphane', 'Ne zaman? → cuma saat 10', 'Kim? Ne? → ?']),
  's5': ('kutuphane3d_eylul', [c('ela', L1), c('aras', L2), c('ali', R1), c('kaan', R2)], 'DOĞRU BİLGİ', ['Kim: yazar Selin Aydın', 'Ne: söyleşi', 'Nerede: kütüphane · Ne zaman: cuma 10.00'])},
  laugh={('s1', 1): 't6-gul-d', ('s1', 3): 't6-gul-a', ('s2', 1): 't6-gul-d', ('s2', 3): 't6-kal-tez', ('s4', 3): 't6-gul-a', ('s5', 1): 't6-gul-d', ('s5', 2): 't6-kal-tez'},
  sfx={('s5', 3): [['t6-alkis-tez', 1], ['sy-devam', .7]]}, sfx0={'s1': [[0, 'sy-zil', .6]], 's2': [[0, 'sy-kapi', .6]], 's5': [[0, 'sy-kapi', .5]]}, kuantum='s5'),
}
HELP = r'''
// 1. bölümle aynı görünüm: Ela sarı üst ve yuvarlak gözlük; Ali'nin saç çizgisi
OUTFIT.ela.c1 = '#f4cc51'; OUTFIT.ela.c2 = '#fff9dd'; PAL.ela.top = '#f4cc51'; PAL.ela.topD = '#d6a83b';
for (const k of ['ali', 'ela', 'kaan']) OUTFIT[k].bottom = 'pants';
{ const _h = head; head = function (key, o = {}) { _h(key, o); if (key === 'ela') glasses(0, 4, 26, 19, '#14215a', 3.5); if (key === 'ali') { g.fillStyle = PAL.ali.hair; g.beginPath(); g.ellipse(0, -68, 42, 7, 0, 0, 7); g.fill(); } }; }
WHO.E = ['Ela', '#fcd34d']; WHO.A = ['Ali', '#fdba74'];
// şıklar alt alta
function optsV(t, t0, list) { const k = eOut(k01(t, t0, t0 + .35)); if (k <= 0) return; const w = 860, rh = 66, h = list.length * rh + 36, x = 640 - w / 2, y = 120;
  g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(8,14,32,.88)'; rr(x, y, w, h, 20); g.fill(); g.strokeStyle = '#4dd4e6'; g.lineWidth = 3; rr(x, y, w, h, 20); g.stroke(); g.restore();
  list.forEach((o, i) => { const a = k01(t, t0 + .3 + i * .2, t0 + .6 + i * .2); if (a <= 0) return; const yy = y + 18 + rh * i + rh / 2;
    g.save(); g.globalAlpha = a; g.fillStyle = '#fde68a'; g.beginPath(); g.arc(x + 46, yy, 21, 0, 7); g.fill(); txt('ABC'[i], x + 46, yy + 1, 22, '#0f172a', F.heavy);
    txt(o, x + 84, yy + 1, o.length > 44 ? 22 : 26, '#fff', F.heavy, 'left'); g.restore(); }); }
function docScreen(t, n, sid) { const x = 340, y = 36, w = 600, h = 338, z = 1.04 + .05 * k01(t, 0, SG.d[sid]);
  g.save(); g.fillStyle = '#0b1220'; rr(x - 14, y - 14, w + 28, h + 28, 16); g.fill(); g.beginPath(); rr(x, y, w, h, 6); g.clip();
  g.drawImage(IMG[n], x - (z - 1) * w / 2, y - (z - 1) * h / 2, w * z, h * z); g.restore();
  g.save(); g.fillStyle = 'rgba(15,23,42,.8)'; rr(x + 12, y + 12, 128, 30, 8); g.fill(); txt('BELGESEL', x + 76, y + 28, 16, '#fde68a', F.heavy); g.restore();
  if (who() === 'K') { g.save(); g.fillStyle = 'rgba(0,0,0,.35)'; rr(x, y, w, h, 6); g.fill(); g.fillStyle = '#fff'; rr(x + w / 2 - 34, y + h / 2 - 40, 24, 80, 6); g.fill(); rr(x + w / 2 + 10, y + h / 2 - 40, 24, 80, 6); g.fill(); txt('DURAKLATILDI', x + w / 2, y + h / 2 + 70, 22, '#fff', F.heavy); g.restore(); } }
function spk(t) { const on = who() === 'O', T = window.TNOW || t, x = 1180, y = 80; g.save(); g.fillStyle = '#334155'; rr(x - 40, y - 28, 80, 56, 10); g.fill(); g.fillStyle = '#0f172a'; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill();
  if (on) for (let i = 1; i <= 3; i++) { g.strokeStyle = `rgba(239,68,68,${.9 - i * .22})`; g.lineWidth = 5; const r = 30 + i * 16 + (T * 40 % 16); g.beginPath(); g.arc(x, y, r, Math.PI - .6, Math.PI + .6); g.stroke(); }
  if (on) { g.fillStyle = 'rgba(15,23,42,.85)'; rr(940, 130, 290, 40, 10); g.fill(); txt('📢 OKUL ANONSU', 1085, 150, 18, '#fde68a', F.heavy); } g.restore(); }
'''
def gen(key):
    e, v, p = EP[key], VIS[key], P[key]; plates = sorted({s[0] for s in v['s'].values()} | {s[4] for s in v['s'].values() if len(s) > 4 and s[4]})
    out = [f'// PLATES: {J(plates)}', f'// {e["code"]} · {e["title"]} — Türkçe 6; genep_t.py ile üretildi', HELP]
    rnd = random.Random(key); qi = 0; sids = list(e['scenes'])
    for n, sid in enumerate(sids):
        lines = e['scenes'][sid]; spec = v['s'][sid]; plate, crew, ptitle, plines = spec[:4]; doc = spec[4] if len(spec) > 4 else None; extra = spec[5] if len(spec) > 5 else None
        items = []; qseg = [i for i, ln in enumerate(lines) if len(ln) > 2]
        pend = f'SG.{sid}[{qseg[0]}][0] - .1' if qseg else '99'
        if plines: items.append(f"{{ s: [{4.3 if n == 0 else 0.2}, {pend}], k: 'panel', title: {J(ptitle)}, lines: {J(plines)}, py: 30, ph: 360, ls: {34 if max(len(x) for x in plines) < 26 else 26}, lh: {64 if len(plines) <= 3 else 46}, stag: .35 }}")
        for qs in qseg:
            opts = OPT[key][qi][:]; corr = opts[0]; rnd.shuffle(opts); qi += 1
            items.append(f"{{ s: {qs}, k: 'q' }}, {{ s: {qs}, k: 'fn', fn: (t, t0) => optsV(t, t0 + .6, {J(opts)}) }}")
            items.append(f"{{ s: {qs + 1}, k: 'a', text: {J('✓ ' + corr)}, y: 200, size: {24 if len(corr) > 40 else 30} }}")
        segs = p['segs'][sid]; sfx = []
        for i in range(len(lines)):
            lg = v.get('laugh', {})
            if (sid, i) in lg: sfx.append([round(segs[i][1] + .25, 2), lg[(sid, i)] if isinstance(lg, dict) else 't6-gul-a', .9])
            for nm, vol in v.get('sfx', {}).get((sid, i), []): sfx.append([round(segs[i][1] + .2, 2), nm, vol])
        if v.get('laugh') and n == 0: sfx.append([0, 'sy-fon-yayin', .25])
        sfx += v.get('sfx0', {}).get(sid, [])
        bg = f"(t) => {{ plateOnly({J(plate)}, 1.02 + .02 * k01(t, 0, SG.d.{sid})); docScreen(t, {J(doc)}, '{sid}'); }}" if doc else f"[{J(plate)}, 1.02, 640, 360]"
        post = "(t) => { overlays(t); spk(t); }" if extra == 'spk' else 'overlays'
        title = f", title: [{J(f'6. SINIF TÜRKÇE · {v["no"]}. BÖLÜM')}, {J(up(e['title']))}, {J(v['line2'])}]" if n == 0 else ''
        kq = f", pre: (t) => {{ if (t > SG.{sid}[SG.{sid}.length - 1][0]) kuantum(640, 600, .5, t); }}" if v.get('kuantum') == sid else ''
        last = ', last: true' if n == len(sids) - 1 else ''
        out.append(f"mk('{sid}', {{ bg: {bg}, lay: (t) => crew({J(crew)}), post: {post}, sfx: {J(sfx)}{title}{kq}{last},\n  items: [{', '.join(items)}] }});")
    open(f'/home/claude/seri/m6y/ep/{key}.js', 'w').write('\n'.join(out) + '\n')
    json.dump(p, open(f'/home/claude/seri/m6y/plan/{key}.json', 'w'), ensure_ascii=False)
for k in EP: gen(k); print('ep', k)
