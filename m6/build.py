import json
src = open('/home/claude/yildiz-sinav/scripts/video-stories/tur-sitkom6-render.html').read()
a = src.index('const EPNO = 6;'); b = src.index('window.S = S;')
p = json.load(open('plan.json'))['mat611']; SG = {'d': p['d'], **p['segs']}
html = src[:a] + f'const EPNO = 611;\nconst SG = {json.dumps(SG)};\nconst PROJ = {open("proj.json").read()};\n' + open('ep611.js').read() + '\n' + src[b:]
html = html.replace('</script>', 'window.ready = Promise.all([window.ready, platesReady]).then(() => true);\n</script>', 1) if html.count('</script>') == 1 else html
open('mat611.html', 'w').write(html); print(html.count('</script>'), len(html))
