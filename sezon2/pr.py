import json, subprocess, sys, os, re
exec(open('/home/claude/seri/sezon2/qs.py').read())
plan = json.load(open('/home/claude/seri/sezon2/plan.json'))
REPO = '/home/claude/yildiz-sinav'
SLUG = {14: 'arilar-nasil-haberlesir', 15: 'anahtar-kelime-avi', 16: 'kayip-defter', 17: 'ayda-ziplamak', 18: 'tanitim-videosu', 19: 'nasil-dinledik', 7: 'not-tutma-yarisi', 8: 'basliktan-tahmin', 9: 'dedemin-sandigi', 10: 'okul-haberleri', 11: 'ayni-mac-iki-anlatim', 12: 'ses-avcilari', 13: 'agac-diken-dede'}
def sh(*a, **k): return subprocess.run(a, cwd=REPO, check=True, capture_output=True, text=True, **k).stdout.strip()
def story(n, cues, dur):
    k = f'tur-sitkom{n}'; p = plan[k]; summ, qs = QS[k]
    cl = []
    for i, ((pr, opts, cor, ex), at) in enumerate(zip(qs, cues)):
        rw = max(10.5, round(at - 25, 1)) if i == 0 else round(cues[0] + .2, 1)
        cl.append({"id": f"c{i+1}", "at": at, "rewindTo": rw, "kind": "CHOICE", "prompt": pr, "public": {"options": [{"key": "ABCD"[j], "text": o} for j, o in enumerate(opts)]}, "answer": {"correct": cor}, "show": opts["ABCD".index(cor)], "explain": ex})
    return {"id": f"vstory_tur5_sitkom{n}_{SLUG[n].replace('-', '_')}", "outcomeCode": p['code'], "gradeLevel": 5, "tarz": "MAC_ANLATIMI", "title": f"5-A'da Bir Gün {n}: {p['title']}", "summary": summ, "rights": "OWNED",
     "onay": {"durum": "APPROVED", "kim": "Sahip", "tarih": "2026-12-25", "not": "türkçeleride bitirelim"},
     "note": "ANUNEX’in kendi hazırladığı çizim ve animasyon (Türkçe sitkomu). Leyla Öğretmen, 5-A öğrencileri, Bulut, Kenan, Kaan ve kedi Kuantum uydurma karakterlerdir. Müzikler ANUNEX bestesidir. Seslendirme yapay zekâ sesidir (Gemini). Temsilî öğretim içeriğidir.",
     "graph": {"start": "s1", "scenes": {"s1": {"title": p['title'], "media": f"/video-hikaye/{k}/s1.mp4", "poster": f"/video-hikaye/{k}/s1.jpg", "duration": dur, "cues": cl, "end": True}}}}
def make(n, times):
    k = f'tur-sitkom{n}'; cues, dur = times['cues'], times['dur']
    br = f'video/{k}'; sh('git', 'checkout', '-q', 'main'); sh('git', 'pull', '-q'); sh('git', 'checkout', '-q', '-b', br)
    d = f'{REPO}/public/video-hikaye/{k}'; os.makedirs(d, exist_ok=True)
    subprocess.run(['cp', f'/home/claude/seri/sezon2/{k}.mp4', f'{d}/s1.mp4'], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', '16', '-i', f'{d}/s1.mp4', '-frames:v', '1', '-q:v', '3', f'{d}/s1.jpg'], check=True)
    js = f'{REPO}/data/video-stories/tur5-sitkom{n}-{SLUG[n]}.json'; json.dump(story(n, cues, dur), open(js, 'w'), ensure_ascii=False, indent=1)
    code = plan[k]['code']
    t = f"""import {{ expect, it }} from 'vitest';
import {{ existsSync, readFileSync }} from 'node:fs';
import {{ validateGraph }} from '../worker/lib/video-stories';

/** 5-A'da Bir Gün {n} (sahip, 25 Ara 2026: "türkçeleride bitirelim"). */
it('sitkom {n} is whole and tied to {code}', () => {{
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/tur5-sitkom{n}-{SLUG[n]}.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({{ outcomeCode: '{code}', gradeLevel: 5, rights: 'OWNED', onay: {{ durum: 'APPROVED' }} }});
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength(2);
  for (const c of cues) {{ expect(c.public.options.find((o: {{ key: string }}) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); }}
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/{k}/${{f}}`, import.meta.url))).toBe(true);
}});
"""
    open(f'{REPO}/tests/video-hikaye-{k}.test.ts', 'w').write(t)
    r = subprocess.run(['npx', 'vitest', 'run', f'tests/video-hikaye-{k}.test.ts', 'tests/video-dosya-boyutu.test.ts'], cwd=REPO, capture_output=True, text=True)
    if r.returncode: print(r.stdout[-2000:]); sys.exit(1)
    sh('git', 'add', '-A'); sh('git', 'commit', '-qm', f"Video hikâye: 5-A'da Bir Gün {n} — {plan[k]['title']} ({code})"); sh('git', 'push', '-q', '-u', 'origin', br)
    num = sh('gh', 'api', 'repos/yildizyayin/yildiz-sinav/pulls', '-f', f"title=Türkçe sitkom {n}: {plan[k]['title']} ({code})", '-f', f'head={br}', '-f', 'base=main', '-f', f"body=5-A'da Bir Gün 2. sezon. 2 soru, süre {dur} sn.", '--jq', '.number')
    import time
    for _ in range(30):
        if subprocess.run(['gh', 'api', '-X', 'PUT', f'repos/yildizyayin/yildiz-sinav/pulls/{num}/merge', '-f', 'merge_method=squash'], capture_output=True).returncode == 0: print(k, 'PR', num, 'merged'); break
        time.sleep(20)
    else: print(k, 'PR', num, 'NOT merged')
    sh('git', 'checkout', '-q', 'main'); sh('git', 'pull', '-q')
if __name__ == '__main__':
    times = json.load(open('/home/claude/seri/sezon2/times.json'))
    for n in map(int, sys.argv[1:]): make(n, times[f'tur-sitkom{n}'])
