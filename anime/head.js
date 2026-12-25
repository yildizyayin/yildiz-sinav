// ANUNEX — spor animesi tarzı kafa çizimi (kendi tasarımımız). Bulut, Kenan, Mert'in kimlik işaretleri korunur.
const CH = {
  bulut: { skin: '#f6d2b4', skinSh: '#e0a98a', hair: '#6b4428', hairSh: '#45291a', hairHi: '#a8774e', iris: '#6b3f1f', irisLo: '#b07a45', style: 'messy' },
  kenan: { skin: '#b97a52', skinSh: '#93593a', hair: '#1c1412', hairSh: '#0c0807', hairHi: '#4a3a33', iris: '#2b1a10', irisLo: '#7a4a2a', style: 'curly' },
  mert: { skin: '#f3cfae', skinSh: '#dba487', hair: '#1a1d26', hairSh: '#0b0d12', hairHi: '#4b5568', iris: '#1e3a8a', irisLo: '#4f8ee0', style: 'swept' },
};
const EX = {
  kararli: { brow: .32, open: .85, look: [0, 0], mouth: 'line', mw: .1 },
  saskin: { brow: -.25, open: 1.12, look: [0, 0], mouth: 'o', mw: .07, pup: .7, sweat: true },
  aci: { brow: -.35, open: .45, look: [0, .1], mouth: 'grit', mw: .14, sweat: true },
  sevinc: { brow: -.15, open: .2, look: [0, 0], mouth: 'smile', mw: .2, closed: true },
  dusunceli: { brow: .1, open: .7, look: [-.35, .05], mouth: 'line', mw: .07 },
  bagir: { brow: .45, open: .95, look: [0, 0], mouth: 'shout', mw: .18 },
  alayci: { brow: .2, open: .7, look: [.2, 0], mouth: 'smirk', mw: .12 },
};
function animeHead(g, x, y, s, who, exName, o = {}) {
  const C = CH[who], E = { ...EX[exName], ...(o.ex || {}) }; g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
  const INK = '#2a1a14'; const ln = (w) => { g.lineWidth = w; g.strokeStyle = INK; };
  // neck + collar
  g.fillStyle = C.skin; g.beginPath(); g.moveTo(-.13, .38); g.lineTo(-.14, .78); g.lineTo(.14, .78); g.lineTo(.13, .38); g.closePath(); g.fill(); ln(.012); g.stroke();
  g.fillStyle = C.skinSh; g.beginPath(); g.moveTo(-.13, .4); g.quadraticCurveTo(0, .6, .13, .4); g.lineTo(.13, .5); g.quadraticCurveTo(0, .68, -.13, .5); g.closePath(); g.fill();
  if (o.jersey) { g.fillStyle = o.jersey[0]; g.beginPath(); g.moveTo(-.6, 1.05); g.quadraticCurveTo(-.55, .76, -.18, .7); g.lineTo(0, .82); g.lineTo(.18, .7); g.quadraticCurveTo(.55, .76, .6, 1.05); g.closePath(); g.fill(); ln(.012); g.stroke();
    if (o.jersey[1]) { g.save(); g.clip(); g.fillStyle = o.jersey[1]; for (let i = -3; i <= 3; i++) g.fillRect(i * .18 - .04, .6, .08, .6); g.restore(); g.beginPath(); g.moveTo(-.6, 1.05); g.quadraticCurveTo(-.55, .76, -.18, .7); g.lineTo(0, .82); g.lineTo(.18, .7); g.quadraticCurveTo(.55, .76, .6, 1.05); ln(.012); g.stroke(); }
    g.strokeStyle = '#ffffff'; g.lineWidth = .025; g.beginPath(); g.moveTo(-.18, .71); g.lineTo(0, .83); g.lineTo(.18, .71); g.stroke(); }
  // back hair (behind face)
  g.fillStyle = C.hairSh; g.beginPath(); g.ellipse(0, -.1, .47, .5, 0, 0, Math.PI * 2); g.fill();
  // ears
  for (const sx of [-1, 1]) { g.fillStyle = C.skin; g.beginPath(); g.ellipse(sx * .41, .1, .055, .09, sx * .2, 0, Math.PI * 2); g.fill(); ln(.01); g.stroke(); g.strokeStyle = C.skinSh; g.lineWidth = .012; g.beginPath(); g.arc(sx * .41, .1, .03, sx > 0 ? -1.2 : 1.9, sx > 0 ? 1.2 : 4.3); g.stroke(); }
  // face shape: rounded skull, cheek, pointed-soft chin (sports anime boy)
  const face = new Path2D(); face.moveTo(-.4, -.12); face.bezierCurveTo(-.41, .12, -.37, .3, -.25, .42); face.quadraticCurveTo(-.1, .54, 0, .56); face.quadraticCurveTo(.1, .54, .25, .42); face.bezierCurveTo(.37, .3, .41, .12, .4, -.12); face.bezierCurveTo(.38, -.5, -.38, -.5, -.4, -.12); face.closePath();
  g.fillStyle = C.skin; g.fill(face); ln(.014); g.stroke(face);
  // cel shadow: under the hair line and one side of the face
  g.save(); g.clip(face); g.fillStyle = C.skinSh; g.beginPath(); g.moveTo(-.5, -.5); g.lineTo(.5, -.5); g.lineTo(.5, -.06); g.bezierCurveTo(.2, -.02, -.2, .02, -.5, -.08); g.closePath(); g.fill();
  g.globalAlpha = .55; g.beginPath(); g.moveTo(.3, -.1); g.bezierCurveTo(.36, .15, .3, .35, .12, .52); g.lineTo(.5, .6); g.lineTo(.5, -.1); g.closePath(); g.fill(); g.restore();
  if (o.blush || E.mouth === 'smile') { g.fillStyle = 'rgba(240,120,110,.35)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * .22, .27, .07, .03, 0, 0, Math.PI * 2); g.fill(); } }
  // eyes
  for (const sx of [-1, 1]) { const ex = sx * .175, ey = .12, w = .125, h = .14 * E.open; g.save(); g.translate(ex, ey);
    if (E.closed) { ln(.022); g.beginPath(); g.moveTo(-w, .01); g.quadraticCurveTo(0, -.07, w, .01); g.stroke(); g.restore(); continue; }
    const eye = new Path2D(); eye.moveTo(-w, 0); eye.bezierCurveTo(-w * .7, -h * 1.05, w * .7, -h * 1.15, w, -h * .15 * sx); eye.bezierCurveTo(w * .8, h * .8, -w * .6, h * .9, -w, 0); g.fillStyle = '#ffffff'; g.fill(eye);
    g.save(); g.clip(eye); const ix = E.look[0] * w * .55, iy = E.look[1] * h + h * .05, ir = w * .58; const gr = g.createLinearGradient(0, iy - ir * 1.2, 0, iy + ir * 1.2); gr.addColorStop(0, C.iris); gr.addColorStop(.55, C.iris); gr.addColorStop(1, C.irisLo);
      g.fillStyle = gr; g.beginPath(); g.ellipse(ix, iy, ir * .82, ir * 1.15, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#120a06'; g.beginPath(); g.ellipse(ix, iy, ir * .4 * (E.pup || 1), ir * .6 * (E.pup || 1), 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-w, -h * 1.3, w * 2, h * .55); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ix - ir * .35, iy - ir * .45, ir * .26, ir * .32, -.3, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(ix + ir * .35, iy + ir * .45, ir * .12, 0, Math.PI * 2); g.fill(); g.restore();
    // upper lash line (thick), lower line (thin)
    g.lineWidth = .028; g.strokeStyle = INK; g.beginPath(); g.moveTo(-w * 1.08, h * .05); g.bezierCurveTo(-w * .7, -h * 1.1, w * .7, -h * 1.2, w * 1.1, -h * .18 * sx); g.stroke();
    g.lineWidth = .01; g.beginPath(); g.moveTo(-w * .55, h * .78); g.quadraticCurveTo(0, h * .95, w * .7, h * .62); g.stroke(); g.restore(); }
  // brows (angle = determination)
  for (const sx of [-1, 1]) { const b = E.brow; g.fillStyle = C.hairSh; g.beginPath(); g.moveTo(sx * .06, -.035 + b * .05); g.quadraticCurveTo(sx * .17, -.075 - b * .02, sx * .29, -.05 - b * .07); g.lineTo(sx * .29, -.035 - b * .07); g.quadraticCurveTo(sx * .17, -.05 - b * .02, sx * .06, -.015 + b * .05); g.closePath(); g.fill(); }
  // nose: a small shadow
  g.strokeStyle = C.skinSh; g.lineWidth = .016; g.beginPath(); g.moveTo(.01, .2); g.lineTo(-.012, .27); g.lineTo(.015, .275); g.stroke();
  // mouth
  ln(.014); const my = .38, mw = E.mw;
  if (E.mouth === 'line') { g.beginPath(); g.moveTo(-mw / 2, my); g.quadraticCurveTo(0, my + .008, mw / 2, my - .004); g.stroke(); }
  else if (E.mouth === 'smirk') { g.beginPath(); g.moveTo(-mw / 2, my + .01); g.quadraticCurveTo(0, my + .01, mw / 2, my - .03); g.stroke(); }
  else { g.fillStyle = '#5a1e18'; g.beginPath(); if (E.mouth === 'o') g.ellipse(0, my + .01, mw / 2, mw * .6, 0, 0, Math.PI * 2); else if (E.mouth === 'smile') { g.moveTo(-mw / 2, my - .01); g.quadraticCurveTo(0, my + .12, mw / 2, my - .01); g.closePath(); } else if (E.mouth === 'shout') { g.moveTo(-mw / 2, my - .02); g.quadraticCurveTo(0, my - .045, mw / 2, my - .02); g.quadraticCurveTo(mw * .4, my + .12, 0, my + .13); g.quadraticCurveTo(-mw * .4, my + .12, -mw / 2, my - .02); } else { g.rect(-mw / 2, my - .02, mw, .045); }
    g.fill(); g.stroke(); if (E.mouth === 'grit' || E.mouth === 'shout' || E.mouth === 'smile') { g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(-mw / 2, my - .05, mw, E.mouth === 'grit' ? .07 : .035); if (E.mouth === 'grit') { g.strokeStyle = '#bbb'; g.lineWidth = .006; g.beginPath(); g.moveTo(-mw / 2, my + .003); g.lineTo(mw / 2, my + .003); g.stroke(); } g.restore(); } }
  // front hair
  hair(g, C, INK);
  if (E.sweat || o.rain) { for (const [dx, dy, r] of (o.rain ? [[-.3, -.05, .022], [.33, .1, .018], [.12, .3, .016], [-.2, .35, .014], [.28, .42, .018]] : [[.36, -.12, .03]])) { g.fillStyle = o.rain ? 'rgba(210,235,255,.85)' : '#9fd6ff'; g.beginPath(); g.moveTo(dx, dy - r * 2.2); g.quadraticCurveTo(dx + r, dy, dx, dy + r); g.quadraticCurveTo(dx - r, dy, dx, dy - r * 2.2); g.fill(); g.strokeStyle = 'rgba(40,80,120,.7)'; g.lineWidth = .006; g.stroke(); } }
  g.restore(); }
function hair(g, C, INK) {
  const clump = (pts, fill) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]); else g.lineTo(p[0], p[1]); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = .012; g.strokeStyle = INK; g.stroke(); };
  if (C.style === 'messy') { // Bulut: brown, messy bangs to the brows, volume on top, side locks
    clump([[-.47, .1], [-.5, -.3, -.3, -.5], [0, -.62, .3, -.5], [.5, -.3, .47, .1], [.42, -.02], [.4, .18], [.34, -.05], [.3, .02], [.27, -.12], [.18, .02], [.14, -.1], [.08, .04], [0, -.12], [-.06, .03], [-.12, -.1], [-.17, .04], [-.24, -.1], [-.3, .0], [-.35, -.06], [-.4, .2]], C.hair);
    g.save(); g.globalAlpha = .9; clump([[-.28, -.42], [-.05, -.56, .22, -.44], [.12, -.42], [.0, -.47, -.18, -.38]], C.hairHi); g.restore();
    g.strokeStyle = C.hairSh; g.lineWidth = .01; for (const [a, b, c2, d] of [[-.2, -.4, -.24, -.12], [.05, -.48, .08, -.14], [.25, -.38, .28, -.1], [-.05, -.44, -.08, -.16]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c2) / 2 + .03, (b + d) / 2, c2, d); g.stroke(); }
    clump([[-.44, -.28], [-.5, -.42], [-.36, -.4]], C.hair); clump([[.2, -.52], [.3, -.62], [.32, -.48]], C.hair); clump([[-.06, -.58], [0, -.66], [.07, -.57]], C.hair); }
  else if (C.style === 'curly') { // Kenan: dark tight curls, short sides, rounded top clumps
    clump([[-.43, .02], [-.47, -.3, -.3, -.46], [0, -.56, .3, -.46], [.47, -.3, .43, .02], [.4, -.1], [.3, -.18], [.15, -.2], [0, -.18], [-.15, -.2], [-.3, -.18], [-.4, -.1]], C.hair);
    for (let i = 0; i < 16; i++) { const a = Math.PI * (1.05 + i * .06), r = .42 + (i % 3) * .04; const cx = Math.cos(a) * r * 1.02, cy = -.12 + Math.sin(a) * r * .95; g.fillStyle = C.hair; g.beginPath(); g.arc(cx, cy, .075, 0, Math.PI * 2); g.fill(); g.lineWidth = .01; g.strokeStyle = INK; g.stroke(); g.strokeStyle = C.hairHi; g.lineWidth = .012; g.beginPath(); g.arc(cx - .01, cy - .01, .04, 3.6, 5.2); g.stroke(); }
    for (let i = 0; i < 7; i++) { const cx = -.24 + i * .08, cy = -.24 - Math.sin(i / 6 * Math.PI) * .12; g.fillStyle = C.hair; g.beginPath(); g.arc(cx, cy, .07, 0, Math.PI * 2); g.fill(); g.strokeStyle = INK; g.lineWidth = .01; g.stroke(); g.strokeStyle = C.hairHi; g.beginPath(); g.arc(cx - .01, cy - .01, .035, 3.6, 5.2); g.stroke(); } }
  else { // Mert: black, side-swept sharp spikes, parting on his left
    clump([[-.46, .12], [-.52, -.3, -.3, -.52], [.05, -.64, .36, -.46], [.52, -.26, .46, .08], [.42, -.04], [.38, .15], [.3, -.08], [.22, -.02], [.1, -.14], [-.02, -.06], [-.14, -.16], [-.3, -.04], [-.24, -.16], [-.38, -.02], [-.42, .2]], C.hair);
    clump([[-.1, -.5], [.3, -.62], [.62, -.34], [.4, -.36], [.5, -.2], [.25, -.34]], C.hair);
    g.save(); g.globalAlpha = .85; clump([[-.22, -.44], [.05, -.56, .3, -.46], [.18, -.43], [0, -.49, -.12, -.4]], C.hairHi); g.restore(); }
}
window.animeHead = animeHead; window.CH = CH; window.EX = EX;
