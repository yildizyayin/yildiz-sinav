import json,sys
src=open('/home/claude/yildiz-sinav/scripts/video-stories/tur-sitkom6-render.html').read()
a=src.index('const EPNO = 6;'); b=src.index('window.S = S;')
ep=open('episodes.js').read()+'\n'+open('episodes2.js').read(); plan=json.load(open('plan.json'))
for n in range(7,20):
    k=f'tur-sitkom{n}'; p=plan[k]; SG={'d':p['d'],**p['segs']}
    if len(sys.argv)>2 and sys.argv[1]==k: SG=json.load(open(sys.argv[2]))
    open(f'{k}.html','w').write(src[:a]+f'const EPNO = {n};\nconst SG = {json.dumps(SG)};\n'+ep+'\n'+src[b:])
