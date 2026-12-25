p='episodes.js'; s=open(p).read()
R=[
("wbList(t, 0, 330, 120, [['Defne","wbList(t, 0, 330, 200, [['Defne"),
("wbList(t, -5, 330, 120, [['Defne","wbList(t, -5, 330, 200, [['Defne"),
("A(s, 2) + 1]]);\n","A(s, 2) + 1]], '#f8fafc');\n"),
("['Ali: anahtarı yutmuş!', -1]]);","['Ali: anahtarı yutmuş!', -1]], '#f8fafc');"),
("txt('✔', 300, 120,","txt('✔', 305, 200,"),("txt('✔', 300, 160,","txt('✔', 305, 240,"),("txt('✘', 300, 200,","txt('✘', 305, 280,"),
("labelChip(t, a, 260 + i * 250, 560, s2, '#0ea5e9')","labelChip(t, a, 260 + i * 250, 470, s2, '#0ea5e9')"),
("sandik(980, 650, .7,","sandik(1000, 540, .7,"),
("sandik(980, 650, .6, 1); heybe(980, 470","sandik(1060, 540, .6, 1); heybe(1060, 380"),
("rr(200, 120, 400, 300, 16); g.fill(); rr(680, 120, 400, 300, 16); g.fill(); txt('BULUT', 400, 150,","rr(200, 190, 400, 230, 16); g.fill(); rr(680, 190, 400, 230, 16); g.fill(); txt('BULUT', 400, 220,"),
("txt('DEFNE', 880, 150,","txt('DEFNE', 880, 220,"),
("wbList(t, 0, 220, 190,","wbList(t, 0, 220, 260,"),("wbList(t, 0, 700, 190,","wbList(t, 0, 700, 260,"),
("g.ellipse(270, 270, 70, 24, 0, 0, 7); g.ellipse(750, 270, 70, 24, 0, 0, 7)","g.ellipse(270, 340, 70, 24, 0, 0, 7); g.ellipse(750, 340, 70, 24, 0, 0, 7)"),
("txt('ORTAK', 640, 460,","txt('ORTAK', 640, 470,"),
("rr(gx[k] - 140, 120, 280, 400, 16)","rr(gx[k] - 140, 150, 280, 310, 16)"),("txt(n, gx[k], 150, 26","txt(n, gx[k], 180, 24"),
("let x = 200 + i * 175, y = 600;","let x = 200 + i * 175, y = 525;"),("y = lerp(y, 230 + idx * 110, kk)","y = lerp(y, 250 + idx * 95, kk)"),
("soundIcon(t, t0, x, y, e, l, '#fde68a'); });","g.save(); if (y < 500) { g.translate(x, y); g.scale(.8, .8); g.translate(-x, -y); } soundIcon(t, t0, x, y, e, l, '#fde68a'); g.restore(); });"),
("{ ...STAND, la: [1.8, 1.4], lean: .4 }","{ ...STAND, la: [1.8, 1.4] }"),
("{ ...STAND, la: [1.8, 1.4], lean: .3 }","{ ...STAND, la: [1.8, 1.4] }"),
("kuantum(900, 640, .6, t);","kuantum(860, 520, .6, t);"),
("walnutTree(620, 640, .4, .35)","walnutTree(660, 600, .6, .35)"),("walnutTree(700, 660, .3, .3)","walnutTree(700, 600, .5, .3)"),
]
for a,b in R:
    assert a in s, a; s=s.replace(a,b)
open(p,'w').write(s)
