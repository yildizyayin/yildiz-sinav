// PLATES: ["lab"]
// MAT.6.2.1 · Profesör Nibiru: Gizemli Kutu Makinesi (Mart ortası) — denge ve bilinmeyen
function scale(t, L, R, tilt = 0, cx = 800, cy = 250) { // L,R: [{t:'box'|'kg', v}]
  darkPanel(cx - 300, 60, 600, 330); const a = tilt * Math.PI / 180;
  g.save(); g.fillStyle = '#94a3b8'; g.fillRect(cx - 8, cy - 40, 16, 150); g.fillRect(cx - 70, cy + 105, 140, 14);
  g.translate(cx, cy - 40); g.rotate(a); g.fillStyle = '#e2e8f0'; g.fillRect(-230, -6, 460, 12); g.restore();
  const side = (items, sx) => { const y = cy - 40 + Math.sin(a) * sx; const px = cx + Math.cos(a) * sx;
    g.save(); g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, y); g.lineTo(px - 80, y + 90); g.moveTo(px, y); g.lineTo(px + 80, y + 90); g.stroke();
    g.fillStyle = '#64748b'; g.beginPath(); g.ellipse(px, y + 95, 95, 14, 0, 0, 7); g.fill();
    const w = 54, n = items.length; items.forEach((it, i) => { const x = px + (i - (n - 1) / 2) * (w + 6), yy = y + 60;
      if (it.t === 'box') { g.fillStyle = '#a855f7'; rr(x - w / 2, yy - 24, w, 50, 8); g.fill(); txt(it.v ?? '?', x, yy + 1, 26, '#fff', F.disp); }
      else { g.fillStyle = '#334155'; g.beginPath(); g.moveTo(x - 24, yy + 26); g.lineTo(x + 24, yy + 26); g.lineTo(x + 16, yy - 18); g.lineTo(x - 16, yy - 18); g.closePath(); g.fill(); txt(it.v + 'kg', x, yy + 6, 18, '#fde68a', F.heavy); } }); g.restore(); };
  side(L, -200); side(R, 200); }
const B = (v) => ({ t: 'box', v }), K = (v) => ({ t: 'kg', v });
mk('s1', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800, title: ['ÇILGIN PROFESÖR NİBİRU', 'GİZEMLİ KUTU MAKİNESİ', 'Denge ve bilinmeyen'], sfx: [[4.6, 'sy-whoosh', .5]],
  pre: (t) => { if (t > 4.4) scale(t, [B(), K(3)], [K(8)], t < 6 ? 8 * Math.cos((t - 4.4) * 6) * (6 - t) / 1.6 : 0); if (t < 3.9) nibiruCam(t); }, items: [{ s: 2, k: 'chip', text: 'TERAZİ DENGEDE ⚖', y: 430, col: '#fde68a' }] });
mk('s2', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800, pre: (t) => scale(t, [B(t > 11.2 ? '5' : null), K(3)], [K(8)]),
  items: [{ s: 0, k: 'chip', text: '□ + 3 = 8', y: 430, col: '#e9d5ff', size: 34 }, { s: 1, k: 'q', text: 'KUTU KAÇ KİLOGRAM?', y: 430 }, { s: 2, k: 'a', text: '□ = 8 − 3 = 5 kg', y: 430 }] });
mk('s3', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800, pre: (t) => scale(t, [B(t > 11.2 ? '6' : null), B(t > 11.2 ? '6' : null)], [K(12)]),
  items: [{ s: 0, k: 'chip', text: '□ + □ = 12', y: 430, col: '#e9d5ff', size: 34 }, { s: 1, k: 'q', text: 'BİR KUTU KAÇ KİLOGRAM?', y: 430 }, { s: 2, k: 'a', text: '12 ÷ 2 = 6 kg', y: 430 }] });
function simitler(t, ans) { darkPanel(500, 60, 600, 330); for (let i = 0; i < 3; i++) { const x = 600 + i * 110, y = 170; g.save(); g.strokeStyle = '#b45309'; g.lineWidth = 22; g.beginPath(); g.arc(x, y, 38, 0, 7); g.stroke(); g.strokeStyle = '#fef3c7'; g.setLineDash([3, 7]); g.lineWidth = 4; g.beginPath(); g.arc(x, y, 38, 0, 7); g.stroke(); g.restore(); txt(ans ? '5 ₺' : '? ₺', x, y + 72, 24, ans ? '#4ade80' : '#4dd4e6', F.disp); }
  g.save(); g.fillStyle = '#f8fafc'; rr(950, 120, 70, 110, 10); g.fill(); g.fillStyle = '#38bdf8'; g.fillRect(950, 140, 70, 26); g.restore(); txt('5 ₺', 985, 260, 24, '#fde68a', F.disp); txt('TOPLAM 20 ₺', 800, 340, 30, '#fff', F.disp); }
mk('s4', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800, pre: (t) => simitler(t, t > 11.0),
  items: [{ s: 0, k: 'chip', text: '3 × □ + 5 = 20', y: 430, col: '#e9d5ff', size: 34 }, { s: 1, k: 'q', text: 'BİR SİMİT KAÇ LİRA?', y: 430 }, { s: 2, k: 'a', text: '20 − 5 = 15 · 15 ÷ 3 = 5 ₺', y: 430 }] });
mk('s5', { bg: ['lab', 1.03, 900, 330], lay: 'sol', cx: 800, last: true, sfx: [[15.0, 'sy-miyav', .8], [14.7, 'sy-pop', .5]],
  pre: (t) => { scale(t, [B(t > 7 ? '7' : null), B(t > 7 ? '7' : null), B(t > 7 ? '7' : null), B(t > 7 ? '7' : null)], [K(28)]); if (t > 14.6) kuantum(800, 600, .5, t, { jump: true }); },
  items: [{ s: 0, k: 'q', text: '4 × □ = 28 · □ KAÇ?', y: 430 }, { s: 1, k: 'a', text: '28 ÷ 4 = 7', y: 430 }, { s: 3, k: 'chip', text: 'KUANTUM KUTUDAN ÇIKTI!', y: 430, col: '#ffd166' }] });
