# Ortak çizim düzeltmeleri ve Nibiru Hoca avatar modülü
def patch(html):
    a = "g.lineCap = 'round'; g.strokeStyle = skin ? P.skin : F2.b; g.lineWidth = skin ? 34 : 46; g.beginPath(); g.moveTo(0, 0); g.lineTo(kx, ky); g.stroke();"
    b = "g.lineCap = 'butt'; g.strokeStyle = skin ? P.skin : F2.b; g.lineWidth = skin ? 34 : 46; g.beginPath(); g.moveTo(0, 0); g.lineTo(kx, ky); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(kx, ky, g.lineWidth / 2, 0, 7); g.fill();"
    assert a in html, 'leg kodu bulunamadı'
    html = html.replace(a, b)
    mod = open('/home/claude/seri/nibiru/nibiru_avatar.js').read()
    i = html.rindex('</script>')
    return html[:i] + '\n' + mod + '\n' + html[i:]
