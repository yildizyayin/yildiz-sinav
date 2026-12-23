# JEN2 kadrosuna Aras Bulut Yıldız ve Kenan Marini kartları (owner, 23 Dec 2026). Usage: python3 jen2-kadro.py page.html
import sys
p = sys.argv[1]; s = open(p).read()
R = [("['ali', 'ALİ', '#f97316', 'calc'], ['can', 'CAN', '#16a34a', 'book'], ['elif', 'ELİF', '#0ea5e9', 'bow'], ['mete', 'METE', '#0d9488', 'ball'],",
      "['ali', 'ALİ', '#f97316', 'calc'], ['can', 'CAN', '#16a34a', 'book'], ['aras', 'ARAS BULUT YILDIZ', '#dc2626', 'ball'], ['kenan', 'KENAN MARİNİ', '#2563eb', 'wave'], ['elif', 'ELİF', '#0ea5e9', 'bow'], ['mete', 'METE', '#0d9488', 'calc2'],"),
     ("const idx = Math.min(3, Math.floor((t - 1.6) / 1.75)), lt = t - 1.6 - idx * 1.75;", "const idx = Math.min(4, Math.floor((t - 1.6) / 1.4)), lt = t - 1.6 - idx * 1.4;"),
     ("outK = eInOut(k01(lt, 1.45, 1.75));", "outK = eInOut(k01(lt, 1.15, 1.4));"),
     ("rr(-140, 220, 280, 64, 14); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 5; g.stroke(); txt(name, 0, 252, 40, col, F.disp, 'center', 1, { ls: 4 });",
      "const lw = name.length > 10 ? 420 : 280; rr(-lw / 2, 220, lw, 64, 14); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 5; g.stroke(); txt(name, 0, 252, name.length > 10 ? 32 : 40, col, F.disp, 'center', 1, { ls: name.length > 10 ? 2 : 4 });"),
     ("prop === 'ball' ? { ...STAND, la: [1.2, .6] } :", "prop === 'ball' ? { ...STAND, la: [1.2, .6] } : prop === 'thumb' ? { ...STAND, ra: [2.2, .4], la: [.3, .5] } :")]
for a, b in R:
    assert a in s, a[:70]; s = s.replace(a, b)
open(p, 'w').write(s); print('ok', p)
