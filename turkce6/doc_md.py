import sys; sys.path.insert(0,'/home/claude/seri/t6b')
from senaryo2 import EP2, OPT2, LAUGH, DEC, V
NM = {k: v[0] for k, v in V.items()}; NM['H'] = 'Nehir (belgesel/anlatıcı sesi)'
FMT = {'YARISMA': 'Yıldızlar Yarışıyor', 'SITKOM': '6-A’da Bir Gün (sitkom)', 'ANALIZ': 'Kaan Analiz', 'SECIM': 'Seçimin Hikâyeyi Değiştirir'}
PL = {'studyo': 'Radyo stüdyosu', 'studyo_masa': 'Radyo stüdyosu, masa', 'lab': 'Nibiru Hoca’nın laboratuvarı', 'fuar': 'Teknoloji fuarı', 'bahce3d_0': 'Okul bahçesi (bahar)', 'bahce3d_2': 'Okul bahçesi (sonbahar)'}
def pl(p):
    if p in PL: return PL[p]
    for a, b in (('kaan_oda3d', 'Kaan’ın yayın köşesi'), ('koridor3d', 'Koridor'), ('sinif3d', 'Sınıf'), ('kutuphane3d', 'Kütüphane')):
        if p.startswith(a): return b + {'_ekim': ' (Ekim)', '_kis': ' (kış)', '_bahar': ' (bahar)', '_yaz': ' (Mayıs)', '_eylul': ''}.get(p[len(a):], '')
    return p
def ep(k):
    e = EP2[k]; o = [f"## Bölüm {e['no']} · {e['title']}", f"**{FMT[e['tarz']]} · {e['code']} · {e['week']} haftası · {len(OPT2[k]) + len(DEC.get(k, {}))} soru**"]
    qi = 0; lg = LAUGH.get(k, {}); docs = e.get('docs', {})
    for sid, lines in e['scenes'].items():
        tag = sid.upper(); extra = f" · ekranda belgesel" if sid in docs else ''
        if len(sid) > 2: tag = f"{sid[:2].upper()} dalı {sid[2]}"
        o.append(f"**{tag} · {pl(e['places'][sid])}{extra}**")
        for i, ln in enumerate(lines):
            s = f"- **{NM[ln[0]]}:** {ln[1]}"
            if (sid, i) in lg: s += ' *(gülme)*'
            o.append(s)
            if len(ln) > 2:
                opts = OPT2[k][qi]; qi += 1
                o += [f"    - ✓ {opts[0]}"] + [f"    - {x}" for x in opts[1:]]
        if sid in DEC.get(k, {}):
            did, who, text, opts = DEC[k][sid]
            o.append(f"- **Seçim ({NM[who]}):** {text}")
            o += [f"    - {'✓ ' if f == 'RIGHT' else ''}{t} → {to.upper()[:2]} dalı {to[2]}" for t, to, f in opts]
    return '\n\n'.join(o[:2]) + '\n\n' + '\n'.join(x if x.startswith('    ') or x.startswith('- ') else '\n' + x + '\n' for x in o[2:])
if __name__ == '__main__':
    for k in sys.argv[1:]: print(ep(k)); print()
