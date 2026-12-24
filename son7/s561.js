// ================= MAT.5.6.1 — Bilim Şenliği =================
EP_TITLE = 'BİLİM ŞENLİĞİ';
function jar(x, y, s, cols) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(186,230,253,.25)'; g.beginPath(); g.moveTo(-90, -120); g.lineTo(90, -120); g.quadraticCurveTo(110, -110, 110, -80); g.lineTo(110, 110); g.quadraticCurveTo(110, 140, 80, 140); g.lineTo(-80, 140); g.quadraticCurveTo(-110, 140, -110, 110); g.lineTo(-110, -80); g.quadraticCurveTo(-110, -110, -90, -120); g.fill(); g.strokeStyle = '#e0f2fe'; g.lineWidth = 6; g.stroke();
  cols.forEach((c, i) => marble(-76 + (i % 6) * 30 + (Math.floor(i / 6) % 2) * 14, 118 - Math.floor(i / 6) * 28, 14, c)); g.fillStyle = '#a16207'; rr(-96, -146, 192, 30, 8); g.fill(); g.restore(); }
const REDS = Array(24).fill('#ef4444');
function senlikBg(t) { dayYard(t); g.fillStyle = '#0ea5e9'; g.beginPath(); g.moveTo(300, 250); g.lineTo(980, 250); g.lineTo(940, 300); g.lineTo(340, 300); g.closePath(); g.fill(); txt('BİLİM ŞENLİĞİ', 640, 276, 34, '#ffffff', F.disp); g.fillStyle = '#b07a45'; rr(260, 560, 760, 30, 8); g.fill(); g.fillRect(290, 590, 14, 100); g.fillRect(976, 590, 14, 100); }
S.s1 = { d: SG.d.s1, sfx: [[0, 'jen-okul-full', 1.6], [12, 'sy-fon-yayin', .3], [at(SG.s1, 1), 'sy-kahkaha', .4], [at(SG.s1, 2), 'chalk', .5]],
  draw(t) { if (t < 12) return JEN2(t); const s = SG.s1;
    if (t < at(s, 2)) { senlikBg(t); jar(420, 470, .55, REDS); coin(640, 520, 40, t * 2); g.fillStyle = '#facc15'; g.beginPath(); g.arc(850, 500, 40, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { g.save(); g.translate(850, 500); g.rotate(i * PI / 4 + t * .5); g.fillRect(48, -4, 22, 8); g.restore(); } konusan(t, 'O'); }
    else { tahta(t, 'OLASILIK DOĞRUSU'); probLine(300, 980, 330, [], eOut(k01(t, at(s, 2) + 2, at(s, 2) + 3))); tahtaKisi(t); }
    son(t); } };
S.s2 = { d: SG.d.s2, sfx: [[0, 'chalk', .5], [at(SG.s2, 1), 'pop'], [en(SG.s2, 2), 'tick', .5], [at(SG.s2, 3), 'ding', .6]],
  draw(t) { const s = SG.s2; tahta(t, 'OLASILIK DOĞRUSU'); probLine(300, 980, 220, [[0, 'MAVİ BİLYE', '#93c5fd', k01(t, at(s, 3) + .5, at(s, 3) + .9)]]);
    if (t > at(s, 1)) { jar(640, 480, .8, REDS); txt('sadece kırmızı', 640, 640, 24, '#fecaca', F.heavy); marble(820, 470, 22, '#3b82f6'); txt('?', 860, 470, 40, '#ffffff', F.disp); }
    qBan(t, s, 2, 'Mavi bilye çıkma olasılığı kaçtır?', 380); tahtaKisi(t); son(t); } };
S.s3 = { d: SG.d.s3, sfx: [[0, 'pop'], [en(SG.s3, 1), 'tick', .5], [at(SG.s3, 2), 'ding', .6], [at(SG.s3, 3), 'whoosh'], [en(SG.s3, 4), 'tick', .5], [at(SG.s3, 5), 'ding', .6]],
  draw(t) { const s = SG.s3; tahta(t, 'OLASILIK DOĞRUSU');
    probLine(300, 980, 220, [[0, 'MAVİ BİLYE', '#93c5fd', 1], [1, 'KIRMIZI BİLYE', '#fca5a5', k01(t, at(s, 2) + .5, at(s, 2) + .9)], [.5, 'YAZI', '#fde68a', k01(t, at(s, 5) + .5, at(s, 5) + .9)]]);
    if (t < at(s, 3)) { jar(640, 480, .8, REDS); marble(820, 470, 22, '#ef4444'); txt('?', 860, 470, 40, '#ffffff', F.disp); qBan(t, s, 1, 'Kırmızı bilye çıkma olasılığı kaçtır?', 380); }
    else { const fl = t < at(s, 5) ? (t - at(s, 3)) * 9 : 0; const up = t < at(s, 5) ? Math.abs(Math.sin((t - at(s, 3)) * 1.6)) * 120 : 0; coin(640, 520 - up, 70, fl, t < at(s, 5) ? null : 'YAZI'); txt('YAZI', 500, 620, 30, '#fde68a', F.disp); txt('TURA', 780, 620, 30, '#fde68a', F.disp); txt('1 yüz', 500, 655, 20, '#ffffff', F.heavy); txt('1 yüz', 780, 655, 20, '#ffffff', F.heavy); qBan(t, s, 4, 'Yazı gelme olasılığı doğrunun neresinde?', 380); }
    tahtaKisi(t); son(t); } };
S.s4 = { d: SG.d.s4, sfx: [[0, 'sy-fon-yayin', .3], [en(SG.s4, 1), 'tick', .5], [at(SG.s4, 2), 'sy-zafer', .6], [at(SG.s4, 3), 'sy-devam', 1.1]],
  draw(t) { const s = SG.s4; if (t >= at(s, 3)) return endCard(t, at(s, 3), 'Yıl Sonu Pikniği');
    if (t < at(s, 2)) { const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1e3a8a'); sky.addColorStop(.6, '#f97316'); sky.addColorStop(1, '#fde68a'); g.fillStyle = sky; g.fillRect(0, 0, W, H); const sy = 560 - eOut(k01(t, .5, 5)) * 160; glowCircle(640, sy, 220, '#fde047', .6); g.fillStyle = '#fde047'; g.beginPath(); g.arc(640, sy, 80, 0, 7); g.fill(); g.fillStyle = '#14532d'; g.fillRect(0, 560, W, 160); txt('YARIN SABAH', 640, 110, 44, '#ffffff', F.disp, 'center', 1, { stroke: '#0e0c18', sw: 8 }); qBan(t, s, 1, 'Güneşin doğması nasıl bir olaydır?', 640); konusan(t, 'O'); }
    else { tahta(t, 'OLASILIK DOĞRUSU'); probLine(300, 980, 260, [[0, 'MAVİ BİLYE', '#93c5fd', 1], [.5, 'YAZI', '#fde68a', 1], [1, 'GÜNEŞ DOĞAR', '#fdba74', k01(t, at(s, 2) + .3, at(s, 2) + .7)]]); txt('Tahmin değil, matematik!', 640, 520, 40, '#facc15', F.disp, 'center', eOut(k01(t, at(s, 2) + 1.5, at(s, 2) + 2))); tahtaKisi(t); }
    son(t); } };
