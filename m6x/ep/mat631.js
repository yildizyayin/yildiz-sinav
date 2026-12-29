// PLATES: ["lab"]
// MAT.6.3.1 · Profesör Nibiru: Lazer Labirenti (Şubat başı)
const NEG = (a) => a; // yardımcı
function laserScene(t, t0, marks) { parallels(t, t0, marks); }
// açı sektörleri: kesen eğimi
const A70 = [{ at: 'top', q: 1, col: '#facc15', label: '70°' }];
mk('s1', { cx: 800, bg: ['lab', 1.03, 640, 330], lay: 'sol', title: ['ÇILGIN PROFESÖR NİBİRU', 'LAZER LABİRENTİ', 'Paralel doğrular ve kesen'], sfx: [[9.4, 'sparkle', .6], [9.6, 'alert', .4]],
  pre: (t) => { if (t > 9.3) laserScene(t, 9.4, t > 15.6 ? [0, 1, 2, 3].flatMap((q) => [{ at: 'top', q, col: ['#f472b6', '#facc15', '#60a5fa', '#4ade80'][q] }, { at: 'bot', q, col: ['#f472b6', '#facc15', '#60a5fa', '#4ade80'][q] }]) : []); if (t < 9) nibiruCam(t); },
  items: [{ s: 2, k: 'chip', text: '8 AÇI!', y: 400, col: '#ffd166' }] });
mk('s2', { cx: 800, bg: ['lab', 1.04, 640, 330], lay: 'sol',
  pre: (t) => laserScene(t, 0, t < 10 ? [{ at: 'top', q: 0, col: '#facc15' }, { at: 'bot', q: 0, col: '#facc15' }] : [{ at: 'top', q: 0, col: '#facc15', label: '70°' }, { at: 'bot', q: 0, col: '#facc15', label: t > 23.3 ? '70°' : '?' }]),
  items: [{ s: 0, k: 'chip', text: 'YÖNDEŞ AÇILAR', y: 400, col: '#facc15' }, { s: 2, k: 'q', text: 'YÖNDEŞ AÇILAR İÇİN NE SÖYLENEBİLİR?', y: 400, opts: ['Eşittir', 'Toplamları 90°', 'Toplamları 180°'], oy: 470, size: 24 }, { s: 3, k: 'a', text: 'YÖNDEŞ AÇILAR EŞİTTİR', y: 400 }] });
mk('s3', { cx: 800, bg: ['lab', 1.04, 640, 330], lay: 'sol',
  pre: (t) => laserScene(t, 0, [{ at: 'top', q: 2, col: '#60a5fa', label: '70°' }, { at: 'bot', q: 0, col: '#60a5fa', label: t > 16.3 ? '70°' : '?' }]),
  items: [{ s: 0, k: 'chip', text: 'İÇ TERS AÇILAR EŞİTTİR', y: 400, col: '#93c5fd' }, { s: 1, k: 'q', text: 'DİĞER İÇ TERS AÇI KAÇ DERECE?', y: 400 }, { s: 2, k: 'a', text: '70°', y: 400 }] });
mk('s4', { cx: 800, bg: ['lab', 1.04, 640, 330], lay: 'sol',
  pre: (t) => laserScene(t, 0, [{ at: 'top', q: 0, col: '#facc15', label: '70°' }, { at: 'top', q: 1, col: '#f472b6', label: t > 14.7 ? '110°' : '?' }]),
  items: [{ s: 0, k: 'chip', text: 'KOMŞU AÇILAR: TOPLAM 180°', y: 400, col: '#fbcfe8' }, { s: 1, k: 'q', text: 'KOMŞU AÇI KAÇ DERECE?', y: 400 }, { s: 2, k: 'a', text: '180° − 70° = 110°', y: 400 }] });
mk('s5', { cx: 800, bg: ['lab', 1.03, 640, 330], lay: 'sol', last: true, sfx: [[13.7, 'unlock', .7], [17.7, 'sy-miyav', .7]],
  pre: (t) => { laserScene(t, 0, [{ at: 'top', q: 1, col: '#4ade80' }, { at: 'bot', q: 3, col: '#4ade80' }]); if (t > 17.5) { const x = 640 + Math.sin(t * 4) * 200, y = 560; g.save(); g.fillStyle = '#ef4444'; g.shadowColor = '#ef4444'; g.shadowBlur = 20; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.restore(); kuantum(x - 60, 610, .42, t, { jump: true }); } },
  items: [{ s: 0, k: 'q', text: 'DIŞARIDA, FARKLI TARAFTAKİ AÇILAR?', y: 400, opts: ['Dış ters açılar', 'Yöndeş açılar', 'İç ters açılar'], oy: 470, size: 24, osize: 24 }, { s: 1, k: 'a', text: 'DIŞ TERS AÇILAR (EŞİT)', y: 400 }, { s: 2, k: 'chip', text: 'ŞİFRE ÇÖZÜLDÜ!', y: 400, col: '#ffd166' }] });
