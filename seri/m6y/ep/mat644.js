// PLATES: ["bahce_sabah", "lab"]
// MAT.6.4.4 · Pi Makinesi — yeni kadro; genep.py ile üretildi
mk('s1', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["kaan", 110, 0.58, {"look": [1, -0.2]}]]), post: overlays, title: ["6. SINIF MATEMATİK · 22. BÖLÜM", "Pİ MAKİNESİ", "Çember ve pi sayısı"],
  items: [{ s: [4.3, 99], k: 'panel', title: "Pİ MAKİNESİ", lines: ["Çevre ve çap ölçer"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }] });
mk('s2', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["ela", 110, 0.58, {"look": [1, -0.2]}]]), post: overlays,
  items: [{ s: [0.2, 99], k: 'panel', title: "TABAK", lines: ["Çap: 20 cm", "Çevre: 62,8 cm", "Çevre ÷ çap = ?"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["3,14", "40", "2"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 3,14", y: 345, size: 30 }] });
mk('s3', { bg: ["bahce_sabah", 1.02, 640, 360], lay: (t) => crew([["aras", 110, 0.58, {"look": [1, -0.2]}]]), post: overlays,
  items: [{ s: [0.2, 99], k: 'panel', title: "BİSİKLET TEKERLEĞİ", lines: ["Çap: 50 cm", "Çevre: 157 cm"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["107", "3,14", "3,5"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 3,14", y: 345, size: 30 }] });
mk('s4', { bg: ["bahce_sabah", 1.02, 640, 360], lay: (t) => crew([["kaan", 110, 0.58, {"look": [1, -0.2]}]]), post: overlays,
  items: [{ s: [0.2, 99], k: 'panel', title: "Pİ SAYISI", lines: ["Çevre ÷ çap ≈ 3,14"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["Büyük çemberde daha büyüktür", "Küçük çemberde daha büyüktür", "Hep aynı sayıdır (π)"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ Hep aynı sayıdır (π)", y: 345, size: 30 }] });
mk('s5', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["ela", 110, 0.58, {"look": [1, -0.2]}], ["kaan", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: overlays, pre: (t) => { if (t > SG.s5[SG.s5.length - 1][0]) kuantum(640, 600, .5, t); }, last: true,
  items: [{ s: [0.2, 99], k: 'panel', title: "HALKA", lines: ["Çap: 10 cm", "π ≈ 3,14"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["314 cm", "31,4 cm", "13,14 cm"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 31,4 cm", y: 345, size: 30 }] });
