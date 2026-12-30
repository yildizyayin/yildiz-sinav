// PLATES: ["bahce_sabah", "lab"]
// MAT.6.3.1 · Lazer Labirenti — yeni kadro; genep.py ile üretildi
mk('s1', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["kaan", 110, 0.58, {"look": [1, -0.2]}], ["ela", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: overlays, title: ["6. SINIF MATEMATİK · 12. BÖLÜM", "LAZER LABİRENTİ", "Paralel doğrular ve açılar"],
  items: [] });
mk('s2', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["ela", 110, 0.58, {"look": [1, -0.2]}]]), post: (t) => { overlays(t); },
  items: [{ s: [0.2, 99], k: 'panel', title: "LAZER LABİRENTİ", lines: ["İki lazer paralel", "Üçüncü lazer ikisini kesiyor", "Üst kesişim, sol üst: 60°"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 3, k: 'q', opts: ["30°", "60°", "120°"], oy: 345, osize: 24 }, { s: 4, k: 'a', text: "✓ 60°", y: 345, size: 30 }] });
mk('s3', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["kaan", 110, 0.58, {"look": [1, -0.2]}], ["ela", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: (t) => { overlays(t); },
  items: [{ s: [0.2, 99], k: 'panel', title: "DIŞ TERS AÇILAR", lines: ["Paralel doğruların dışında", "kesenin zıt yanlarında"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 2, k: 'q', opts: ["İç ters açılar", "Dış ters açılar", "Yöndeş açılar"], oy: 345, osize: 24 }, { s: 3, k: 'a', text: "✓ Dış ters açılar", y: 345, size: 30 }] });
mk('s4', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["kaan", 110, 0.58, {"look": [1, -0.2]}]]), post: (t) => { overlays(t); },
  items: [{ s: [0.2, 99], k: 'panel', title: "ÇIKIŞ KAPISI", lines: ["Şifre: 60°’nin yanındaki açı"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["90°", "120°", "60°"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 120°", y: 345, size: 30 }] });
mk('s5', { bg: ["bahce_sabah", 1.02, 640, 360], lay: (t) => crew([["ela", 110, 0.58, {"look": [1, -0.2]}], ["kaan", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: overlays, last: true,
  items: [{ s: [0.2, 99], k: 'panel', title: "SON LAZER", lines: ["Paralel lazerler", "Bir açı: 70°"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["70°", "110°", "20°"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 70°", y: 345, size: 30 }] });
