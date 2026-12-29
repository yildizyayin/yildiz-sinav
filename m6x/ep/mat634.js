// PLATES: ["soyunma","saha"]
// MAT.6.3.4 · Kartallar Yarışıyor 5: Taktik Açıları (Mart başı)
function tri(t, A, labs, col = '#facc15') { const [p, q, r] = A; darkPanel(300, 60, 680, 330); g.save(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.lineTo(...r); g.closePath(); g.stroke();
  [p, q, r].forEach(([x, y], i) => { g.fillStyle = ['#f97316', '#60a5fa', '#f472b6'][i]; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); if (labs[i]) txt(labs[i], x + (i === 0 ? 0 : i === 1 ? -60 : 60), y + (i === 0 ? -36 : 30), 30, col, F.disp); }); g.restore(); }
function quad(t, P, labs) { darkPanel(300, 60, 680, 330); g.save(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke();
  P.forEach(([x, y], i) => { if (labs[i]) txt(labs[i], x + (x < 640 ? 50 : -50), y + (y < 220 ? 30 : -24), 28, labs[i] === '?' ? '#4dd4e6' : '#facc15', F.disp); }); g.restore(); }
const TRI = [[640, 100], [430, 350], [850, 350]];
mk('s1', { bg: ['soyunma'], lay: 'sinif', title: ['KARTALLAR YARIŞIYOR · 5', 'TAKTİK AÇILARI', 'Üçgen ve dörtgen açıları'], sfx: [[0.3, 'whistle', .5]],
  pre: (t) => { if (t > 5.1) tri(t, TRI, ['?', '60°', '50°']); if (t < 4.6) nibiruCam(t); }, items: [] });
mk('s2', { bg: ['soyunma'], lay: 'sinif', pre: (t) => tri(t, TRI, [t > 9.8 ? '70°' : '?', '60°', '50°']),
  items: [{ s: 0, k: 'chip', text: 'İÇ AÇILAR TOPLAMI 180°', y: 420, col: '#fde68a' }, { s: 1, k: 'q', text: 'ÜÇÜNCÜ AÇI?', y: 420 }, { s: 2, k: 'a', text: '180° − 110° = 70°', y: 420 }] });
const PAR = [[420, 330], [520, 110], [900, 110], [800, 330]];
mk('s3', { bg: ['saha'], lay: 'saha', pre: (t) => { if (t > 6.9) quad(t, PAR, ['120°', '', '', t > 20.7 ? '60°' : '?']); },
  items: [{ s: 0, k: 'chip', text: 'DÖRTGEN İÇ AÇILARI TOPLAMI 360°', y: 110, col: '#fde68a' }, { s: 1, k: 'chip', text: 'PARALELKENAR: KOMŞU AÇILAR 180°', y: 420, col: '#bfdbfe', size: 24 }, { s: 2, k: 'q', text: 'DİĞER KOMŞU AÇI?', y: 420 }, { s: 3, k: 'a', text: '180° − 120° = 60°', y: 420 }] });
const TRAP = [[400, 330], [400, 110], [720, 110], [880, 330]];
mk('s4', { bg: ['saha'], lay: 'saha', pre: (t) => quad(t, TRAP, ['90°', '90°', '120°', t > 16.1 ? '60°' : '?']),
  items: [{ s: 1, k: 'q', text: 'YAMUĞUN 4. AÇISI?', y: 420 }, { s: 2, k: 'a', text: '360° − 300° = 60°', y: 420 }] });
const RH = [[640, 90], [880, 220], [640, 350], [400, 220]];
mk('s5', { bg: ['saha'], lay: 'saha', last: true, sfx: [[17.0, 'chant-kartallar', .6]],
  pre: (t) => quad(t, RH, ['40°', '', t > 8.4 ? '40°' : '?', '']),
  items: [{ s: 0, k: 'q', text: 'KARŞISINDAKİ AÇI?', y: 420 }, { s: 1, k: 'a', text: 'KARŞILIKLI AÇILAR EŞİT: 40°', y: 420 }, { s: 3, k: 'chip', text: 'FİNALE HAZIRIZ!', y: 420, col: '#ffd166' }], cast: { cheer: ['kenan', 'aras'] } });
