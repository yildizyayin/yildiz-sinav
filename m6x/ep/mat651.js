// PLATES: ["kutuphane"]
// MAT.6.5.1 · Okul Anketi (Ocak başı) — veriyle karar
const DATA = [['Bilim müzesi', 12, '#3b82f6'], ['Orman kampı', 9, '#22c55e'], ['Gözlemevi', 6, '#a855f7']];
function freqTable(t, t0, hideTotal = true) { const a = k01(t, t0, t0 + .4); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.95)'; rr(300, 70, 680, 300, 18); g.fill(); txt('SIKLIK TABLOSU', 640, 105, 26, '#1e293b', F.heavy);
  DATA.forEach(([n, v, c], i) => { const y = 160 + i * 56; txt(n, 470, y, 28, '#1e293b', F.heavy); txt('|'.repeat(Math.min(v, 12)), 700, y, 28, c, F.heavy); txt(String(v), 880, y, 34, c, F.disp); });
  txt('TOPLAM', 470, 336, 26, '#64748b', F.heavy); txt(hideTotal ? '?' : '27', 880, 336, 34, '#0f172a', F.disp); g.restore(); }
function barChart(t, t0, hl = -1) { const a = k01(t, t0, t0 + .4); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.95)'; rr(300, 60, 680, 330, 18); g.fill();
  g.strokeStyle = '#334155'; g.lineWidth = 3; g.beginPath(); g.moveTo(380, 90); g.lineTo(380, 340); g.lineTo(940, 340); g.stroke();
  for (let v = 0; v <= 12; v += 3) { const y = 340 - v * 19; txt(String(v), 360, y, 18, '#475569', F.heavy); g.strokeStyle = 'rgba(100,116,139,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(380, y); g.lineTo(940, y); g.stroke(); }
  DATA.forEach(([n, v, c], i) => { const x = 450 + i * 170, h = v * 19 * eOut(k01(t, t0 + .4 + i * .3, t0 + 1 + i * .3)); g.fillStyle = c; rr(x, 340 - h, 100, h, 6); g.fill(); if (hl === i) { g.strokeStyle = '#facc15'; g.lineWidth = 6; g.strokeRect(x - 4, 340 - h - 4, 108, h + 8); } txt(n, x + 50, 362, 18, '#1e293b', F.heavy); }); g.restore(); }
mk('s1', { bg: ['kutuphane', 1.03], lay: 'sinif', title: ['6. SINIF MATEMATİK', 'OKUL ANKETİ', 'Veriyle karar verelim'], items: [{ s: 1, k: 'chip', text: 'TAHMİN DEĞİL, VERİ!', y: 110 }, { s: 2, k: 'chip', text: 'ANKET + RÖPORTAJ', y: 110, col: '#f9a8d4' }], pre: (t) => { if (t < 4.4) nibiruCam(t); } });
mk('s2', { bg: ['kutuphane', 1.05], lay: 'sinif', sfx: [[0.6, 'type', .5]],
  pre: (t) => { if (t < 8) chip2(t, .6, 640, 110, 'GEZİDE NEREYE GİTMEK İSTERSİN?', '#f9a8d4', 26); else freqTable(t, 8.1, t < 21); },
  items: [{ s: 2, k: 'q', text: '', }, { s: 3, k: 'a', text: '12 + 9 + 6 = 27 ÖĞRENCİ', y: 420 }] });
mk('s3', { bg: ['kutuphane', 1.05], lay: 'sinif',
  pre: (t) => barChart(t, .5, t > 13.2 ? 0 : -1),
  items: [{ s: 1, k: 'q', text: 'EN ÇOK HANGİSİ SEÇİLDİ?', y: 430, opts: ['Bilim müzesi', 'Orman kampı', 'Gözlemevi'], oy: 500, osize: 22 }, { s: 2, k: 'a', text: 'BİLİM MÜZESİ: EN UZUN SÜTUN', y: 430 }] });
mk('s4', { bg: ['kutuphane', 1.04], lay: 'sinif',
  items: [{ s: 0, k: 'chip', text: 'KATEGORİK: GİDİLECEK YER', y: 110, col: '#fde68a' }, { s: 0, k: 'chip', text: 'NİCEL: SAYIYLA İFADE EDİLİR', y: 175, col: '#e0f2fe', until: 7.3 }, { s: 1, k: 'q', text: 'HANGİSİ NİCEL VERİDİR?', opts: ['Gidilecek yer', 'Okunan kitap sayısı', 'En sevilen renk'], osize: 22 }, { s: 2, k: 'a', text: 'OKUNAN KİTAP SAYISI (sayılabilir)', y: 110, size: 26 }] });
mk('s5', { bg: ['kutuphane', 1.04], lay: 'sinif', last: true, sfx: [[11.9, 'sy-alkis', .6]],
  pre: (t) => barChart(t, 0, t > 8 ? 0 : -1),
  items: [{ s: 0, k: 'q', text: 'BİLİM MÜZESİ, GÖZLEMEVİNİN KAÇ KATI?', y: 430, size: 24 }, { s: 1, k: 'a', text: '12 ÷ 6 = 2 KATI', y: 430 }, { s: 2, k: 'chip', text: 'KARAR: BİLİM MÜZESİ!', y: 430, col: '#ffd166' }], cast: { cheer: ['leyla', 'aras'] } });
