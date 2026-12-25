import json,glob,os,re,collections
BASE='/home/claude/paket'
def load_all():
    out=[]
    for f in sorted(glob.glob(BASE+'/*/Kazanimlar/*/Sorular.json')):
        pkg=f.split('/')[4]
        try: d=json.load(open(f))
        except Exception as e: print('BOZUK',f,e); continue
        for q in d['sorular']:
            q['_pkg']=pkg; q['_dir']=os.path.dirname(f); out.append(q)
    return out
