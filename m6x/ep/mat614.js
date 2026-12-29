// PLATES: ["koridor","sinif","soyunma"]
// MAT.6.1.4 · Kartallar Yarışıyor 1: Antrenman Takvimi (28 Eylül – 4 Ekim)
function calendar(t, opts = {}) { // tahtada 1–24 gün takvimi
  const x0 = BOARD.x + 30, y0 = BOARD.y + 58, cw = 36, chh = 52;
  CH('GÜN', BOARD.x + 50, BOARD.y + 26, 18, '#fde047'); txt('● Kartallar', BOARD.x + 180, BOARD.y + 26, 16, '#fb923c', F.heavy); txt('● Şimşekler', BOARD.x + 320, BOARD.y + 26, 16, '#60a5fa', F.heavy);
  for (let d = 1; d <= 24; d++) { const i = (d - 1) % 12, j = Math.floor((d - 1) / 12), x = x0 + i * cw + cw / 2, y = y0 + j * chh + 20;
    const k3 = d % 3 === 0 && t > (opts.t3 ?? 0) + (d / 3) * .45, k4 = d % 4 === 0 && t > (opts.t4 ?? 99) + (d / 4) * .45;
    if (k3 && k4 && !opts.hideBoth) { g.save(); g.fillStyle = 'rgba(168,85,247,.85)'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.restore(); }
    else { if (k3) { g.save(); g.strokeStyle = '#fb923c'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 16, 0, 7); g.stroke(); g.restore(); } if (k4) { g.save(); g.strokeStyle = '#60a5fa'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 12, 0, 7); g.stroke(); g.restore(); } }
    CH(String(d), x, y, 20, '#f8fafc'); } }
S.s1 = { d: SG.d.s1, sfx: [[0, 'whistle', .6], [0.3, 'chant-kartallar', .5], [5.8, 'pop', .5], [7.0, 'pop', .5], [12.0, 'sy-vurgu', .5], [17.2, 'tick', .3]],
  draw(t) { plate('koridor', 1.03 + .05 * k01(t, 0, 22.6), 900, 290);
    noteText('ana', 'ORTAOKULLAR', 'LİGİ', k01(t, .4, .8), 0, 22);
    noteText('bilim', 'KARTALLAR', '3', k01(t, 6.0, 6.3), t > 6 && t < 11 ? .8 : 0); noteText('muzik', 'ŞİMŞEKLER', '4', k01(t, 7.2, 7.5), t > 7.2 && t < 11 ? .8 : 0);
    endPlate(); cast(t, 'sol', { expr: { aras: 'happy' } });
    if (t > 16.9) chip2(t, 17.2, 640, 110, 'İLK ÇAKIŞMA HANGİ GÜN?', '#ffd166', 30);
    if (t < 5) nibiruCam(t); titleCard(t, 'KARTALLAR YARIŞIYOR · 1', 'ANTRENMAN TAKVİMİ', 'Ortak kat ve ortak bölen'); std(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0.6, 'chalk', .4], [8.2, 'ding', .5], [11.2, 'sparkle', .5], [17.4, 'tick', .3], [22.8, 'ding', .6]],
  draw(t) { plate('sinif', 1.03, 836, 240);
    if (t < 17.2 || t > 22.5) calendar(t, { t3: .6, t4: 3.6 });
    else { boardCover(1); CH('ÇAKIŞMALAR?', BX, BOARD.y + 90, 40, '#4dd4e6'); }
    endPlate();
    if (t > 11 && t < 17.2) chip2(t, 11.3, 400, 100, 'EN KÜÇÜK ORTAK KAT = 12', '#a855f7', 26);
    if (t > 17.2 && t < 22.5) { qCard(t, 17.3); options(t, 17.6, ['12 · 24 · 36', '12 · 15 · 18', '7 · 14 · 21'], 110, '#e0f2fe', 24); }
    if (t > 22.6) chip2(t, 22.9, 400, 100, '12 · 24 · 36 …', '#a855f7', 30);
    cast(t, 'sinif', { cheer: ['elif', 'kenan'] }); nibiruIfTalking(t); std(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0.6, 'whistle', .4], [1.2, 'sy-top', .6], [14.2, 'chalk', .4], [24.8, 'tick', .3], [31.2, 'ding', .6], [32.5, 'sparkle', .5]],
  draw(t) { plateOnly('soyunma', 1.02 + .04 * k01(t, 0, 36));
    if (t < 14) { chip2(t, .8, 640, 100, '18 TOP · 24 KONİ', '#ffd166', 36); if (t > 6) chip2(t, 6.3, 640, 170, 'EŞİT GRUPLAR · EN ÇOK KAÇ GRUP?', '#fde68a', 22); cast(t, 'saha'); }
    else { bigBoard(t, 'BÖLENLER', k01(t, 14, 14.3));
      const hi = t > 31; const show = (y, n, list, t0) => { CH(n, 270, y, 40, '#fde047', k01(t, t0, t0 + .3)); list.forEach((v, i) => { const x = 380 + i * 82, common = [1, 2, 3, 6].includes(v); const a = k01(t, t0 + .3 + i * .25, t0 + .6 + i * .25);
          if (hi && common) { g.save(); g.fillStyle = v === 6 ? 'rgba(250,204,21,.45)' : 'rgba(250,204,21,.18)'; g.beginPath(); g.arc(x, y, v === 6 ? 30 : 24, 0, 7); g.fill(); g.restore(); } CH(String(v), x, y, 34, '#fff', a); }); };
      show(200, '18', [1, 2, 3, 6, 9, 18], 14.4); show(300, '24', [1, 2, 3, 4, 6, 8, 12, 24], 18.6);
      if (t > 24.6 && t < 31) qCard(t, 24.7);
      if (t > 31) chip2(t, 32.4, 640, 400, 'EBOB = 6 → 6 GRUP: 3 TOP + 4 KONİ', '#4ade80', 24);
      cast(t, 'saha', { cheer: ['elif'] }); }
    nibiruIfTalking(t); std(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0.6, 'tick', .3], [9.7, 'ding', .6]],
  draw(t) { plate('koridor', 1.05, 900, 290); noteText('ana', 'ORTAOKULLAR', 'LİGİ', 1, 0, 22); noteText('bilim', 'KARTALLAR', '2', 1, .8); noteText('muzik', 'ŞİMŞEKLER', '5', 1, .8); endPlate();
    if (t < 9.5) { qCard(t, .6); chip2(t, 1.0, 640, 110, '2 GÜNDE 1 · 5 GÜNDE 1 → İLK ÇAKIŞMA?', '#e0f2fe', 26); }
    else chip2(t, 9.8, 640, 110, 'EKOK(2, 5) = 10. GÜN', '#a855f7', 30);
    cast(t, 'sol', { cheer: ['aras'] }); nibiruIfTalking(t); std(t); } };
S.s5 = { d: SG.d.s5, sfx: [[0.6, 'tick', .3], [6.4, 'ding', .6], [9.6, 'chant-kartallar', .5], [11.0, 'sy-miyav', .7]],
  draw(t) { plate('sinif', 1.03, 836, 240); boardCover(1); CH('12 ve 18', BX, BOARD.y + 60, 40, '#fff');
    if (t > 6.2) { CH('12 ÷ 6 = 2   ·   18 ÷ 6 = 3', BX, BOARD.y + 130, 28, '#4ade80', k01(t, 6.4, 6.8)); } else CH('ORTAK BÖLEN?', BX, BOARD.y + 130, 32, '#4dd4e6');
    endPlate();
    if (t < 6.2) { qCard(t, .6); options(t, .9, ['4', '6', '9'], 110, '#e0f2fe', 34); }
    if (t > 9.2) { kuantum(640, 592, .5, t); chip2(t, 9.5, 640, 110, 'TAKVİM HAZIR!', '#ffd166', 32); }
    cast(t, 'sinif', { cheer: ['aras', 'leyla'] }); nibiruIfTalking(t); std(t, S.s5.d); } };
