// ================= MAT.5.2.1 — Öğretmenler Günü Terazisi (owner, 23 Dec 2026: "BU ŞEKİLDE YAP") =================
EP_TITLE = 'ÖĞRETMENLER GÜNÜ TERAZİSİ';
function cookieBox(x, y) { g.fillStyle = '#e11d48'; rr(x - 26, y - 44, 52, 44, 6); g.fill(); g.fillStyle = '#ffd166'; g.fillRect(x - 5, y - 44, 10, 44); g.fillRect(x - 26, y - 26, 52, 9); }
function balance(x, y, s, tilt, L, R, o = {}) { // L, R: [{kind:'box'|'cat'|'pile', n}]
  const a = tilt * .22, arm = 300; g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#7a5a2a'; rr(-100, 250, 200, 32, 8); g.fill(); g.fillStyle = '#a07a3a'; g.fillRect(-12, 0, 24, 255);
  g.save(); g.rotate(-a); g.fillStyle = '#c9a24a'; rr(-arm, -12, 2 * arm, 22, 8); g.fill(); g.restore(); g.fillStyle = '#ffd166'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill();
  g.save(); g.rotate(-a * 2.2); g.fillStyle = '#e11d48'; g.beginPath(); g.moveTo(-6, -10); g.lineTo(6, -10); g.lineTo(0, -80); g.fill(); g.restore();
  for (const side of [-1, 1]) { const px = side * arm * Math.cos(a), py = -side * arm * Math.sin(a); g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 95, py + 140); g.moveTo(px, py); g.lineTo(px + 95, py + 140); g.stroke();
    g.fillStyle = '#c9a24a'; g.beginPath(); g.ellipse(px, py + 144, 118, 20, 0, 0, 7); g.fill();
    let k = 0; for (const it of (side < 0 ? L : R)) { if (it.kind === 'box') { cookieBox(px - 80 + (k % 4) * 54, py + 136 - Math.floor(k / 4) * 46); k++; }
      else if (it.kind === 'cat') kuantum(px, py + 140, .42, TNOW, {});
      else if (it.kind === 'pile') for (let i = 0; i < it.n; i++) { const cx = px - 70 + (i % 6) * 28, cy = py + 128 - Math.floor(i / 6) * 22; g.fillStyle = '#d97706'; g.beginPath(); g.arc(cx, cy, 12, 0, 7); g.fill(); g.fillStyle = '#7c2d12'; g.beginPath(); g.arc(cx - 4, cy - 3, 2.5, 0, 7); g.arc(cx + 4, cy + 3, 2.5, 0, 7); g.fill(); } }
    const lab = side < 0 ? o.ll : o.rl; if (lab) { g.fillStyle = '#ffffff'; rr(px - 70, py + 170, 140, 50, 14); g.fill(); g.strokeStyle = '#0e0c18'; g.lineWidth = 4; g.stroke(); txt(lab, px, py + 196, 32, '#0e0c18', F.disp); } }
  g.restore(); }
const BOX = (n) => Array.from({ length: n }, () => ({ kind: 'box' })), PILE = (n) => [{ kind: 'pile', n }];
const ROW = [['elif', 130], ['defne', 260], ['mete', 390], ['ali', 520], ['kenan', 760], ['can', 890], ['zeynep', 1020], ['aras', 1150]];
function class521(t, who, o = {}) { room5A(t, { board: o.balance ? ' ' : (o.board || '24 KASIM') }); if (o.balance) txt(o.board || '24 KASIM', 380, 96, 26, 'rgba(248,250,252,.85)', F.disp);
  if (o.balance) balance(640, 108, .84, o.balance.tilt, o.balance.L, o.balance.R, o.balance);
  deskRow(t, ROW.filter(([k]) => k !== who).map(([k, x]) => [k, x]));
  const st = who && ROW.find(([k]) => k === who); if (st) { const x = st[1] < 640 ? Math.min(st[1], 200) : Math.max(st[1], 1080);
    student(who, x, 705, .56, { ...STAND, la: talking() ? [1.3, .5] : [.3, .4], ra: o.point ? [1.6, .2] : [.3, .4] }, { expr: o.whoExpr || (talking() ? 'shout' : 'happy'), look: [x < 640 ? .6 : -.6, -.2], dir: x < 640 ? 1 : -1 }); } }
const at = (t, list) => { let w = null; for (const [t0, k] of list) if (t >= t0) w = k; return w; };
const SP1 = [[12.3, 'elif'], [19.6, 'defne'], [25.1, 'mete'], [30.0, 'ali'], [34.6, 'can'], [39.1, 'zeynep']];
S.s1 = { d: 44.5, sfx: [[0, 'jen-okul-full', 1.0], [12, 'sy-fon-dusunme', .35], [19.9, 'pop'], [26, 'pop'], [26.4, 'pop'], [32.5, 'pop'], [33.2, 'sy-vurgu', .6], [39.4, 'sy-vurgu', .5]],
  draw(t) { if (t < 12) return JEN2(t); const L = t > 32.5 ? 4 : t > 19.9 ? 3 : 0, R = t > 19.9 ? 3 : 0, tilt = t > 32.5 ? eBack(k01(t, 32.5, 33.3)) : 0;
    class521(t, at(t, SP1), { balance: t > 19.8 ? { tilt, L: BOX(L), R: BOX(R), ll: t > 25.3 ? String(L) : '', rl: t > 25.3 ? String(R) : '' } : null, point: t > 34.6 && t < 39 });
    if (t < 19.8) { const k = eBack(k01(t, 13.5, 14.1)); g.save(); g.translate(640, 220); g.scale(k, k); g.fillStyle = '#e11d48'; rr(-120, -80, 240, 160, 14); g.fill(); g.fillStyle = '#ffd166'; g.fillRect(-14, -80, 28, 160); g.fillRect(-120, -14, 240, 28); g.restore(); }
    if (t > 34.8) animeTitle('DENGE BOZULDU!', 640, 120, 54, '#f97316', k01(t, 34.9, 35.2), { pop: true });
    if (t > 39.3) bannerQ(t, 39.4, 'Denge nasıl geri gelir?', 640, 470);
    fade(1 - k01(t, 12, 12.3)); vignette(.2); caption('tv'); } };
const SP2 = [[.3, 'elif'], [13.6, 'aras'], [18.3, 'kenan'], [24.0, 'ali'], [28.9, 'can'], [33.4, 'zeynep']];
S.s2 = { d: 38.5, sfx: [[0, 'sy-fon-dusunme', .3], [2.4, 'pop'], [3.2, 'ding', .6], [13.8, 'sy-miyav'], [14.2, 'thump', .7], [21.2, 'whoosh'], [27, 'sy-kalem', .4], [27.3, 'sy-vurgu', .6], [29.2, 'sy-kahkaha', .5]],
  draw(t) { const nib = t > 5.6 && t < 13.4, catIn = t > 14.0 && t < 21.2, R = t > 27 ? 3 : 4;
    const tilt = t < 2.4 ? 1 : t < 14 ? 1 - eOut(k01(t, 2.4, 3.2)) : catIn ? -eBack(k01(t, 14, 14.6)) : t < 27 ? -(1 - eOut(k01(t, 21.2, 22))) : eBack(k01(t, 27, 27.6));
    if (nib) { room5A(t, { board: ' ' }); balance(640, 108, .84, 0, BOX(4), BOX(4), { ll: '4', rl: '4' }); deskRow(t, ROW.map(([k, x]) => [k, x])); bust('nibiru', 1080, 790, 1.0, { arms: 'point', look: [-.6, -.2], expr: 'happy' });
      eqLine(t, 7, '4 = 4', 450, 56); eqLine(t, 9, '4 + 1 = 4 + 1', 520, 56); eqLine(t, 11, '4 − 1 = 4 − 1', 590, 56); }
    else class521(t, at(t, SP2), { board: 'EŞİTLİK', balance: { tilt, L: BOX(t < 2.4 ? 4 : 4), R: [...BOX(t < 2.4 ? 3 : R), ...(catIn ? [{ kind: 'cat' }] : [])], ll: '4', rl: catIn ? '4 + kedi' : String(t < 2.4 ? 3 : R) }, whoExpr: at(t, SP2) === 'ali' ? 'calm' : null, point: t > 28.9 && t < 33 });
    if (t > 13.6 && t < 14.0) { const q = k01(t, 13.6, 14.0); kuantum(lerp(1200, 830, q), 300 - Math.sin(q * Math.PI) * 160, .5, t, { jump: true }); }
    if (t > 24.2 && t < 29) { const k = k01(t, 26.6, 27.2); if (k > 0) cookieBox(lerp(830, 1100, k), lerp(300, 520, k)); if (t < 26.6) animeTitle('ŞŞŞ...', 1080, 300, 40, '#a78bfa', k01(t, 24.4, 24.7)); }
    if (t > 29.1) animeTitle('SOLA YATTI!', 640, 110, 54, '#f97316', k01(t, 29.2, 29.5), { pop: true });
    if (t > 33.6) bannerQ(t, 33.7, 'Soldan kaç paket almalıyız?', 640, 470);
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
const SP3 = [[.3, 'ali'], [4.7, 'leyla'], [19.0, 'elif'], [28.8, 'defne']];
S.s3 = { d: 35.6, sfx: [[0, 'sy-fon-dusunme', .3], [2.2, 'pop'], [5.2, 'sy-alkis', .4], [12, 'pop'], [13, 'pop'], [14, 'pop'], [15, 'pop'], [19.3, 'ding', .7], [25, 'sy-vurgu', .5], [29.2, 'pop'], [34.6, 'sy-vurgu', .5]],
  draw(t) { const nib = (t > 10.2 && t < 19.0) || (t > 24.4 && t < 28.8), who = at(t, SP3);
    if (nib) { room5A(t, { board: ' ' }); deskRow(t, ROW.map(([k, x]) => [k, x])); const ex = t > 24.4, ln = (t > 12 ? 3 : 0) + (t > 14 ? 5 : 0), rn = (t > 13 ? 5 : 0) + (t > 15 ? 3 : 0);
      balance(640, 108, .84, ex ? 0 : t < 15 ? Math.max(-1, Math.min(1, (ln - rn) / 6)) : .35 * Math.sin(t * 6), PILE(ex ? 8 : ln), PILE(ex ? 8 : rn), { ll: t > 12 ? '3 + 5' : '', rl: t > 13 ? '5 + 3' : '' });
      bust('nibiru', 1080, 790, 1.0, { arms: 'point', look: [-.6, -.2], expr: 'happy' }); if (ex) eqLine(t, 25, '3 + 5 = 5 + 3 = 8', 560, 58); else if (t > 16) bannerQ(t, 16.2, 'Sizce ne olur?', 640, 520); }
    else if (who === 'leyla') { room5A(t, { board: ' ' }); balance(640, 108, .84, 0, BOX(3), BOX(3), { ll: '3', rl: '3' }); deskRow(t, ROW.filter(([k]) => k !== 'ali').map(([k, x]) => [k, x]));
      student('leyla', 900, 705, .6, { ...STAND, ra: [1.2, .4], la: [.3, .4] }, { expr: 'happy', look: [-.6, -.2], dir: -1 }); student('ali', 380, 705, .56, { ...STAND, la: [.3, .3], ra: [.3, .3] }, { expr: 'calm', look: [.6, -.1] }); confetti(t, 6, 640, 200, 60); }
    else if (who === 'ali') class521(t, 'ali', { balance: { tilt: 1 - eOut(k01(t, 2.2, 3.0)), L: BOX(t > 2.2 ? 3 : 4), R: BOX(3), ll: t > 2.2 ? '3' : '4', rl: '3' }, whoExpr: 'sad' });
    else if (who === 'elif') class521(t, 'elif', { board: 'İŞLEM ÖZELLİĞİ', balance: { tilt: 0, L: PILE(8), R: PILE(8), ll: '3 + 5', rl: '5 + 3' } });
    else { class521(t, 'defne', { balance: { tilt: 0, L: PILE(12), R: PILE(12), ll: '12', rl: '12' } }); if (t > 34.6) bannerQ(t, 34.7, 'İkisinden de 4 alırsak?', 640, 470); }
    fade(1 - k01(t, 0, .3)); vignette(.2); caption('tv'); } };
S.s4 = { d: 22.4, sfx: [[0, 'sy-fon-dusunme', .3], [1, 'whoosh'], [6.1, 'sy-alkis', 1], [6.3, 'firework', .5], [13.5, 'sy-miyav'], [14, 'sy-kahkaha', .7], [16.7, 'sy-devam', 1.2]],
  draw(t) { if (t < 6) { class521(t, 'mete', { board: 'EŞİTLİK', balance: { tilt: 0, L: PILE(t > 1.2 ? 8 : 12), R: PILE(t > 1.6 ? 8 : 12), ll: t > 1.2 ? '12 − 4' : '12', rl: t > 1.6 ? '12 − 4' : '12' } }); eqLine(t, 3, '8 = 8', 480, 64); }
    else if (t < 16.6) { room5A(t, { board: 'İYİ Kİ VARSINIZ!' }); student('leyla', 470, 705, .6, { ...STAND, la: [1.0, .4], ra: [1.0, .4] }, { expr: 'happy', look: [.3, -.2] }); bust('nibiru', 820, 790, 1.0, { arms: 'thumb', expr: 'happy' });
      cookieBox(400, 470); cookieBox(900, 520); deskRow(t, ROW.map(([k, x]) => [k, x]), { raise: 'elif' }); confetti(t, 6.2, 640, 120, 160);
      if (t > 13.5) { const q = k01(t, 13.5, 14.3), cx = lerp(380, 120, q), cy = 470 - Math.sin(q * Math.PI) * 80; kuantum(cx, cy, .55, t, { jump: true }); g.fillStyle = '#d97706'; g.beginPath(); g.arc(cx + 30, cy - 40, 12, 0, 7); g.fill(); } }
    else { classroom(t, { dark: true, boardText: '24 KASIM' }); g.fillStyle = 'rgba(4,6,18,.7)'; g.fillRect(0, 0, W, H); const k2 = eBack(k01(t, 16.9, 17.4)); g.save(); g.translate(640, 300); g.scale(k2, k2); txt('DEVAM EDECEK…', 0, 0, 96, '#ffd166', F.disp, 'center', 1, { glow: '#ffb020', stroke: '#0e0c18', sw: 12, ls: 4 }); g.restore(); txt('Gelecek bölüm: Kızlar Takımı Maçı', 640, 420, 34, '#ffffff', F.heavy, 'center', eOut(k01(t, 17.6, 18.1))); fade(k01(t, 21.9, 22.4)); }
    vignette(.2); caption('tv'); } };
