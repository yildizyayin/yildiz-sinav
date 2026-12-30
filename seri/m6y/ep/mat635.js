// PLATES: ["lab", "ogretmenler", "sinif"]
// MAT.6.2.1 · Gizemli Kutu Makinesi — yeni kadro; genep.py ile üretildi
mk('s1', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["ali", 110, 0.58, {"look": [1, -0.2]}], ["kaan", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: overlays, title: ["6. SINIF MATEMATİK · 16. BÖLÜM", "GİZEMLİ KUTU MAKİNESİ", "Bilinmeyeni bulma ve denge"],
  items: [{ s: [4.3, 99], k: 'panel', title: "GİZEMLİ KUTU MAKİNESİ", lines: ["Terazi dengede mi?"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }] });
mk('s2', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["ali", 110, 0.58, {"look": [1, -0.2]}]]), post: overlays,
  items: [{ s: [0.2, 99], k: 'panel', title: "TERAZİ", lines: ["Sol: kutu + 3 bilye", "Sağ: 10 bilye", "İki kefeden aynı şeyi al"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 2, k: 'q', opts: ["7", "3", "13"], oy: 345, osize: 24 }, { s: 3, k: 'a', text: "✓ 7", y: 345, size: 30 }] });
mk('s3', { bg: ["ogretmenler", 1.02, 640, 360], lay: (t) => crew([["ela", 110, 0.58, {"look": [1, -0.2]}], ["kenan", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: overlays,
  items: [{ s: [0.2, 99], k: 'panel', title: "KANTİN", lines: ["2 paket + 4 simit", "= 20 simit"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["16", "8", "10"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 8", y: 345, size: 30 }] });
mk('s4', { bg: ["sinif", 1.02, 640, 360], lay: (t) => crew([["leyla", 110, 0.64, {"look": [1, -0.2]}], ["elif", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: overlays,
  items: [{ s: [0.2, 99], k: 'panel', title: "TAHTA", lines: ["Bir sayının 3 katı = 15"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["45", "12", "5"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 5", y: 345, size: 30 }] });
mk('s5', { bg: ["lab", 1.02, 640, 360], lay: (t) => crew([["ali", 110, 0.58, {"look": [1, -0.2]}], ["kaan", 1170, 0.58, {"dir": -1, "look": [-1, -0.2]}]]), post: overlays, pre: (t) => { if (t > SG.s5[SG.s5.length - 1][0]) kuantum(640, 600, .5, t); }, last: true,
  items: [{ s: [0.2, 99], k: 'panel', title: "SON DENEME", lines: ["Sol: 2 kutu + 5 bilye", "Sağ: 1 kutu + 9 bilye"], py: 30, ph: 360, ls: 34, lh: 64, stag: .35 }, { s: 1, k: 'q', opts: ["9", "4", "14"], oy: 345, osize: 24 }, { s: 2, k: 'a', text: "✓ 4", y: 345, size: 30 }] });
