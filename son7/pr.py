import json, subprocess, sys, os, time
R = '/home/claude/yildiz-sinav'; S = json.load(open('/home/claude/seri/son7/stories.json')); TT = json.load(open('/home/claude/seri/son7/times.json'))
def sh(*a, **k): return subprocess.run(a, cwd=R, check=True, text=True, capture_output=True, **k).stdout.strip()
key = sys.argv[1]; s = S[key]; s['dur'] = round(TT[key]['dur'] - .05, 1)
for c, at_ in zip(s['cues'], TT[key]['cues']): c['at'] = at_; c['rewindTo'] = round(max(0, at_ - 14), 1)
src = f"/home/claude/seri/son7/{s['slug']}.mp4"
sh('git', 'checkout', '-q', 'main'); sh('git', 'pull', '-q'); br = f'video/{key}-{s["slug"]}'; sh('git', 'checkout', '-q', '-B', br)
d = f'{R}/public/video-hikaye/{key}'; os.makedirs(d, exist_ok=True)
subprocess.run(['cp', src, f'{d}/s1.mp4'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '16', '-i', src, '-frames:v', '1', '-q:v', '4', f'{d}/s1.jpg'], check=True)
story = {"id": f"vstory_{key}_{s['slug'].replace('-', '_')}", "outcomeCode": s['code'], "gradeLevel": 5, "tarz": s['tarz'], "title": s['title'], "summary": s['summary'], "rights": "OWNED",
  "onay": {"durum": "APPROVED", "kim": "Sahip", "tarih": "2026-12-24", "not": "bu 7 videoyu planla ve hazırla hepsini birden yap"},
  "note": json.load(open(f'{R}/data/video-stories/mat524-robot-yarismasi.json'))['note'].replace('Nibiru Hoca', 'Leyla Öğretmen, Nibiru Hoca, Mert'),
  "graph": {"start": "s1", "scenes": {"s1": {"title": s['title'].split(': ')[1], "media": f"/video-hikaye/{key}/s1.mp4", "poster": f"/video-hikaye/{key}/s1.jpg", "duration": s['dur'], "end": True, "cues": s['cues']}}}}
fn = f"{key}-{s['slug']}.json"; json.dump(story, open(f'{R}/data/video-stories/{fn}', 'w'), ensure_ascii=False, indent=1); open(f'{R}/data/video-stories/{fn}', 'a').write('\n')
checks = []
for c in s['cues']:
    if c['kind'] == 'NUMBER': checks.append(f"  expect(byId.{c['id']}.answer.numeric.value).toBe({c['answer']['numeric']['value']});")
    else: checks.append(f"  expect(byId.{c['id']}.answer.correct).toBe('{c['answer']['correct']}');")
test = f"""import {{ expect, it }} from 'vitest';
import {{ existsSync, readFileSync }} from 'node:fs';
import {{ validateGraph }} from '../worker/lib/video-stories';

/** {s['title']} (owner, 24 Dec 2026: "bu 7 videoyu planla ve hazırla hepsini birden yap"). */
it('{s['title'].split(': ')[1]} is whole, tied to {s['code']}, and has at least 4 questions inside the video', () => {{
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/{fn}', import.meta.url), 'utf8'));
  expect(s).toMatchObject({{ outcomeCode: '{s['code']}', gradeLevel: 5, rights: 'OWNED', onay: {{ durum: 'APPROVED' }} }});
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues.length).toBeGreaterThanOrEqual(4);
  const byId = Object.fromEntries(cues.map((c: any) => [c.id, c]));
{chr(10).join(checks)}
  for (const c of cues) {{ expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }}
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/{key}/${{f}}`, import.meta.url))).toBe(true);
}});
"""
tf = f'tests/video-hikaye-{key}.test.ts'; open(f'{R}/{tf}', 'w').write(test)
r = subprocess.run(['npx', 'vitest', 'run', tf, 'tests/video-kazanim-sirasi.test.ts', 'tests/video-etkilesim-matematik.test.ts'], cwd=R, text=True, capture_output=True)
print(r.stdout[-600:]); 
if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
sh('git', 'add', '-A'); sh('git', 'commit', '-qm', f"Videolu hikâye: {s['title']} ({s['code']}, {len(s['cues'])} soru)"); sh('git', 'push', '-q', '-u', 'origin', br)
n = sh('gh', 'api', 'repos/yildizyayin/yildiz-sinav/pulls', '-f', f"title=Videolu hikâye: {s['title']} ({s['code']}, {len(s['cues'])} soru)", '-f', f'head={br}', '-f', 'base=main', '-f', f"body={s['summary']}\n\nSahip onayı: \"devam edelim. kalanları yapalım\" (24.12.2026).", '--jq', '.number')
print('PR', n)
for i in range(40):
    r = subprocess.run(['gh', 'api', '-X', 'PUT', f'repos/yildizyayin/yildiz-sinav/pulls/{n}/merge', '-f', 'merge_method=squash'], cwd=R, text=True, capture_output=True)
    if r.returncode == 0: print('merged', n); break
    time.sleep(20)
else: print('NOT MERGED', r.stdout, r.stderr); sys.exit(1)
