import json, sys
plan = json.load(open('/home/claude/seri/son7/plan.json'))
h = open('/home/claude/seri/tema3/mat531-render.html').read(); a = h.index('// ================= MAT.5.3.1'); b = h.index('\nwindow.S = S;')
common = open('/home/claude/seri/son7/common.js').read()
for key in sys.argv[1:]:
    p = plan[key]; sg = dict(p['segs']); sg['d'] = p['d']
    sc = open(f'/home/claude/seri/son7/s{key[3:]}.js').read()
    open(f'/home/claude/seri/son7/{key}.html', 'w').write(h[:a] + common + f'\nconst SG = {json.dumps(sg)};\n' + sc + h[b:])
    print('built', key)
