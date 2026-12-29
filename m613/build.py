import json
src = open('/home/claude/yildiz-sinav/scripts/video-stories/tur-sitkom6-render.html').read()
a = src.index('const EPNO = 6;'); b = src.index('window.S = S;')
p = json.load(open('plan.json')); SG = {'d': p['d'], **p['segs']}
html = src[:a] + f'const EPNO = 613;\nconst SG = {json.dumps(SG)};\n' + open('ep613.js').read() + '\n' + src[b:]
open('mat613.html', 'w').write(html.replace('</script>', 'window.ready = Promise.all([window.ready, platesReady]).then(() => true);\n</script>', 1))
