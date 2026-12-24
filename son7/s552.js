// ================= MAT.5.5.2 — Mert'in Vlogu (Şampiyonluk Yolu) =================
EP_TITLE = "MERT'İN VLOGU";
function mertVlog(t, chat) { mertBg(t); bust('mert', 470, 930 + Math.abs(Math.sin(t * 6)) * 8, 1.8, { arms: 'thumb', expr: talking('X') ? 'happy' : 'calm' }); vlogFrame(t, t); streamUI(t, { name: 'ŞİMŞEK MERT', viewers: '9 120', col: '#0369a1', chat: chat || [] }); }
function fans(x0, y0, cols, rows, colFn, s = 1) { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + c * 34 * s + (r % 2) * 17 * s, y = y0 + r * 40 * s, col = colFn(r, c); g.fillStyle = col; g.beginPath(); g.arc(x, y, 13 * s, PI, 0); g.lineTo(x + 13 * s, y + 18 * s); g.lineTo(x - 13 * s, y + 18 * s); g.fill(); g.fillStyle = '#f1c29c'; g.beginPath(); g.arc(x, y - 14 * s, 9 * s, 0, 7); g.fill(); } }
S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-futbol-full', 1.3], [12, 'sy-fon-yayin', .3], [at(SG.s1, 1), 'pop'], [at(SG.s1, 2), 'sy-kahkaha', .4]],
  draw(t) { if (t < 12) return JEN(t); const s = SG.s1;
    if (t < at(s, 2)) { mertVlog(t, [['@simsek_fan', 'Mert kaptan!!', 13.6], ['@ece_k', 'derbi 4-2 bitmişti ama 🙂', 16.4], ['@bulut10', '👀', 21.5]]);
      if (t > at(s, 1)) { g.fillStyle = 'rgba(6,10,30,.9)'; rr(740, 140, 460, 360, 20); g.fill(); txt("MERT'İN GRAFİĞİ: ŞUT", 970, 175, 24, '#7dd3fc', F.disp); barChart(800, 450, 360, 220, 15, 5, [['Şimşekler', 15, '#38bdf8'], ['Kartallar', 12, '#dc2626']], k01(t, at(s, 1) + .3, at(s, 1) + 1.5)); } }
    else { tahta(t, "NİBİRU HOCA'NIN TAHTASI"); txt('"Biz daha çok şut attık, demek ki daha iyi oynadık!"', 640, 320, 34, '#7dd3fc', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 6 }); txt('— Mert', 900, 380, 26, '#ffffff', F.heavy); txt('HADİ İNCELEYELİM', 640, 480, 46, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 2) + 1, at(s, 2) + 1.4))); facecam('kaan', 1170, 150, 80, { name: 'KAAN', ring: '#2fb37a', talk: true }); }
    son(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0, 'sy-fon-dusunme', .3], [1.0, 'pop'], [en(SG.s2, 1), 'tick', .5], [at(SG.s2, 2), 'ding', .6], [at(SG.s2, 3), 'whoosh']],
  draw(t) { const s = SG.s2;
    if (t < at(s, 3)) { tahta(t, 'ŞUTLAR: HEPSİ VE İSABETLİ OLANLAR'); const X0 = 340, Y0 = 500, Hh = 320; g.strokeStyle = '#e2e8f0'; g.lineWidth = 3; g.beginPath(); g.moveTo(X0, Y0 - Hh); g.lineTo(X0, Y0); g.lineTo(X0 + 620, Y0); g.stroke();
      for (let v = 0; v <= 15; v += 3) { const yy = Y0 - Hh * v / 15; txt(String(v), X0 - 14, yy, 20, '#e2e8f0', F.heavy, 'right'); }
      [['Şimşekler', 15, 3], ['Kartallar', 12, 6]].forEach(([lab, a, b], i) => { const x = X0 + 60 + i * 300, ka = eOut(k01(t, 1 + i * .5, 1.6 + i * .5)), kb = eOut(k01(t, 3 + i * .5, 3.6 + i * .5)); g.fillStyle = '#94a3b8'; g.fillRect(x, Y0 - Hh * a / 15 * ka, 90, Hh * a / 15 * ka); g.fillStyle = '#22c55e'; g.fillRect(x + 100, Y0 - Hh * b / 15 * kb, 90, Hh * b / 15 * kb); txt(lab, x + 95, Y0 + 30, 26, '#ffffff', F.disp); if (ka >= 1) txt(String(a), x + 45, Y0 - Hh * a / 15 - 20, 26, '#e2e8f0', F.disp); if (kb >= 1) txt(String(b), x + 145, Y0 - Hh * b / 15 - 20, 26, '#bbf7d0', F.disp); });
      g.fillStyle = '#94a3b8'; g.fillRect(990, 220, 24, 24); txt('tüm şutlar', 1022, 232, 20, '#ffffff', F.heavy, 'left'); g.fillStyle = '#22c55e'; g.fillRect(990, 256, 24, 24); txt('isabetli', 1022, 268, 20, '#ffffff', F.heavy, 'left');
      if (t > at(s, 2)) txt('Tek veriyle karar verilmez!', 640, 600, 34, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 2) + 2, at(s, 2) + 2.4)));
      qBan(t, s, 1, 'Hangi yorum verilerin tamamına dayanıyor?', 600); tahtaKisi(t); }
    else { mertVlog(t, [['@simsek_fan', 'anket sonucu süper!', at(s, 3) + 3]]); g.fillStyle = 'rgba(6,10,30,.9)'; rr(740, 150, 460, 330, 20); g.fill(); txt("MERT'İN ANKETİ", 970, 185, 24, '#7dd3fc', F.disp); txt('En iyi takım?', 970, 220, 22, '#ffffff', F.heavy);
      for (let i = 0; i < 10; i++) { const k = k01(t, at(s, 3) + 1 + i * .15, at(s, 3) + 1.3 + i * .15); if (k <= 0) continue; const x = 800 + (i % 5) * 80, y = 290 + Math.floor(i / 5) * 90; g.globalAlpha = k; g.fillStyle = i < 9 ? '#38bdf8' : '#dc2626'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillRect(x - 20, y + 20, 40, 34); g.globalAlpha = 1; } txt("10 kişiden 9'u: ŞİMŞEKLER", 970, 455, 22, '#facc15', F.heavy); }
    son(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0, 'sy-fon-dusunme', .3], [at(SG.s3, 1), 'sy-kahkaha', .4], [en(SG.s3, 2), 'tick', .5], [at(SG.s3, 3), 'sy-vurgu', .5]],
  draw(t) { const s = SG.s3;
    if (t < at(s, 3)) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0c4a6e'); bg.addColorStop(1, '#082f49'); g.fillStyle = bg; g.fillRect(0, 0, W, H); txt('ANKETE KATILANLAR', 640, 90, 36, '#ffffff', F.disp);
      fans(200, 200, 26, 7, () => '#38bdf8', 1); if (t > at(s, 1)) { txt('SADECE ŞİMŞEKLER TRİBÜNÜ!', 640, 560, 44, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 1) + .3, at(s, 1) + .7)), { stroke: '#0e0c18', sw: 8 }); bust('mert', 1100, 820, .6, { arms: 'down', expr: 'shock' }); } else facecam('defne', 1170, 150, 80, { name: 'DEFNE', ring: '#f59e0b', talk: true });
      qBan(t, s, 2, 'Bu sonuç bütün okulun görüşünü gösterir mi?', 640); }
    else { dayYard(t); txt('BÜTÜN OKUL', 640, 100, 40, '#ffffff', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 8 }); fans(200, 470, 26, 5, (r, c) => ['#38bdf8', '#dc2626', '#dc2626', '#a3a3a3', '#38bdf8', '#dc2626'][(r * 7 + c * 3) % 6], 1); txt('Herkese sormak gerekir!', 640, 400, 38, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 3) + 1, at(s, 3) + 1.4)), { stroke: '#0e0c18', sw: 8 }); facecam('elif', 1170, 150, 80, { name: 'ELİF', ring: '#a78bfa', talk: true }); }
    son(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0, 'chalk', .5], [en(SG.s4, 1), 'tick', .5], [at(SG.s4, 2), 'ding', .6], [en(SG.s4, 3), 'tick', .5], [at(SG.s4, 4), 'ding', .6], [at(SG.s4, 6), 'sy-devam', 1.1]],
  draw(t) { const s = SG.s4; if (t >= at(s, 6)) return endCard(t, at(s, 6), 'Bilim Şenliği');
    if (t < at(s, 5)) { tahta(t, 'SINIF ANKETİ · EN İYİ TAKIM'); barChart(340, 470, 600, 300, 16, 2, [['Kartallar', 16, '#dc2626'], ['Şimşekler', 9, '#38bdf8'], ['Kararsız', 5, '#a3a3a3']], k01(t, .8, 3.2), { label: 'kişi sayısı' });
      if (t > at(s, 2)) bigEq('16 − 9 = 7', 640, 560, k01(t, at(s, 2) + .5, at(s, 2) + 1), '#facc15', 44); if (t > at(s, 4)) bigEq('16 + 9 + 5 = 30 kişi', 640, 620, k01(t, at(s, 4) + .5, at(s, 4) + 1), '#86efac', 44);
      qBan(t, s, 1, 'Kartallar ile Şimşekler arasında kaç oy fark var?', 610); qBan(t, s, 3, 'Bu ankete kaç kişi katıldı?', 640); tahtaKisi(t); }
    else mertVlog(t, [['@ece_k', 'helal Mert 👏', at(s, 5) + 1], ['@bulut10', 'rövanşta görüşürüz!', at(s, 5) + 2.5]]);
    son(t); } };
