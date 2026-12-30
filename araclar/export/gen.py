import json, glob, os, re, subprocess, collections, shutil, hashlib, csv
P = '/home/claude/export/P'; Y = '/home/claude/yildiz-sinav'; VS = '/home/claude/wt-ses'
BASE = 'https://app.anunex.com'
def dur(p):
    try: return round(float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p],capture_output=True,text=True).stdout),1)
    except: return None
SUBJ = {'mat':'Matematik','fb':'Fen Bilimleri','tur':'Türkçe','td':'Türkçe'}
def subj_of(k):
    for p in ('mat','fb','tur','td'):
        if k.startswith(p): return SUBJ[p]
    return '?'
# ---------- voice specs ----------
voice = {}
for f in glob.glob(f'{VS}/data/video-stories/*-voice.json'):
    try: v = json.load(open(f))
    except: continue
    voice[os.path.basename(f)[:-11]] = v
def spec_for(key):
    for cand in (key, key.rstrip('abcdefghijklmnopqrstuvwxyz')):
        if cand in voice: return cand, voice[cand]
    for k in voice:
        if k.startswith(key): return k, voice[k]
    return None, None
# ---------- series ----------
def series_of(s, key):
    t = s['title']
    if key.startswith('tur') or key.startswith('td'):
        m = re.match(r"(\d)-A'da Bir Gün", t); return f"{m.group(1)}-A'da Bir Gün" if m else 'Türkçe tekli bölüm'
    if key.startswith('fb'): return f"Fen Bilimleri {s['gradeLevel']}. sınıf (Nibiru Hoca laboratuvarı)"
    if t.startswith('Şampiyonluk Yolu') or 'Final' in t: return 'Şampiyonluk Yolu (Kartallar)'
    if t.startswith('ANUNEX Sınıfı'): return 'ANUNEX Sınıfı'
    if s['gradeLevel'] == 6: return '6-A (Kartallar Yarışıyor / 6. sınıf matematik)'
    return 'Matematik tekli bölüm'
# ---------- episodes ----------
eps = []; chars_in = collections.defaultdict(set); story_md = []
for f in sorted(glob.glob(f'{Y}/data/video-stories/*.json')):
    if f.endswith('-voice.json'): continue
    s = json.load(open(f)); key = os.path.basename(f)[:-5]
    g = s['graph']; scenes = []; short = g['scenes'][g['start']]['media'].split('/')[2]
    for sid, sc in g['scenes'].items():
        loc = f"{Y}/public{sc['media']}"
        scenes.append({'id': sid, 'title': sc.get('title'), 'media_repo_path': 'public' + sc['media'], 'media_url': BASE + sc['media'], 'poster_url': BASE + sc.get('poster', ''),
                       'duration_s': sc.get('duration'), 'file_bytes': os.path.getsize(loc) if os.path.exists(loc) else None,
                       'next': sc.get('next'), 'end': bool(sc.get('end')), 'decision': sc.get('decision'),
                       'cues': [{'id': c['id'], 'kind': c['kind'], 'at': c['at'], 'prompt': c['prompt'], 'options': c.get('public', {}).get('options'), 'answer': c.get('answer'), 'show': c.get('show'), 'explain': c.get('explain')} for c in sc.get('cues', [])]})
    vk, v = spec_for(short)
    cast = sorted({x['name'] for x in (v or {}).get('voices', {}).values()}) if v else []
    m = re.search(r'kadro: ([^.]*)\.', s.get('note') or ''); 
    if m: cast = sorted(set(cast) | {c.strip() for c in re.split(r',| ve ', m.group(1).replace('futbolcular', '')) if c.strip()})
    for c in cast: chars_in[c].add(short)
    # main path duration
    path, sid, seen = 0, g['start'], set()
    while sid and sid not in seen:
        seen.add(sid); sc = g['scenes'][sid]; path += sc.get('duration') or 0
        sid = sc.get('next') or ((sc.get('decision') or {}).get('options') or [{}])[0].get('to')
    ep = {'key': short, 'story_id': s['id'], 'file': 'data/video-stories/' + os.path.basename(f), 'outcome_code': s['outcomeCode'], 'grade': s['gradeLevel'], 'subject': subj_of(short),
          'series': series_of(s, short), 'style': s.get('tarz'), 'title': s['title'], 'summary': s.get('summary'), 'status_in_repo': 'yayında (onay: ' + (s.get('onay', {}) or {}).get('durum', '?') + ')',
          'scene_count': len(scenes), 'first_path_duration_s': round(path, 1), 'all_scenes_duration_s': round(sum((x['duration_s'] or 0) for x in scenes), 1),
          'question_count': sum(len(x['cues']) for x in scenes), 'decision_count': sum(1 for x in scenes if x['decision']), 'characters': cast,
          'voice_spec': (f'data/video-stories/{vk}-voice.json (dal ses/td51)' if vk else None), 'note': s.get('note'), 'scenes': scenes}
    eps.append(ep)
    # episode markdown with full script
    L = [f"# {s['title']}", '', f"- Anahtar: `{short}` · Kazanım: **{s['outcomeCode']}** · Sınıf: {s['gradeLevel']} · Ders: {ep['subject']} · Dizi: {ep['series']}", f"- Özet: {s.get('summary') or '-'}", f"- Karakterler: {', '.join(cast) or 'kayıt yok'}", f"- Sahne: {len(scenes)} · İlk yol süresi: {ep['first_path_duration_s']} sn · Soru: {ep['question_count']} · Karar noktası: {ep['decision_count']}", '']
    who = {k: x['name'] for k, x in (v or {}).get('voices', {}).items()}
    for sc in scenes:
        L += [f"## Sahne {sc['id']}: {sc['title']}", f"Video: {sc['media_url']} ({sc['duration_s']} sn)", '']
        if v and sc['id'] in v.get('scenes', {}):
            for seg in v['scenes'][sc['id']]:
                for ln in seg.get('lines', []):
                    w, t = ln[0], ln[1]; L.append(f"- **{who.get(w.split(':')[0], w)}:** {t}")
            L.append('')
        else: L += ['_Bu sahnenin konuşma metni ses dosyasında bulunamadı._', '']
        for c in sc['cues']:
            opts = ' / '.join(f"{o['key']}) {o['text']}" for o in (c['options'] or [])) if c['options'] else 'sayı cevabı'
            L += [f"**Soru {c['id']} ({c['at']} sn):** {c['prompt']}", f"Seçenekler: {opts} · Doğru: {c.get('show')}", f"Açıklama: {c.get('explain') or '-'}", '']
        if sc['decision']:
            L.append(f"**Karar: {sc['decision']['prompt']}**")
            for o in sc['decision']['options']: L.append(f"- {o['text']} → {o['to']} ({o.get('fit','')})")
            L.append('')
        if sc['next']: L += [f"Sonraki sahne: {sc['next']}", '']
        if sc['end']: L += ['Bölüm sonu.', '']
    d = f"{P}/03_HIKAYELER/{ep['grade']}_sinif/{ep['subject'].replace(' ', '_')}"; os.makedirs(d, exist_ok=True)
    open(f"{d}/{short}.md", 'w').write('\n'.join(L))
json.dump(eps, open(f'{P}/episode_registry.json', 'w'), ensure_ascii=False, indent=1)
# ---------- curriculum ----------
cat = json.load(open(f'{Y}/data/question-branch-catalog-2028.json'))
cov = collections.defaultdict(list)
for e in eps: cov[e['outcome_code']].append(e['key'])
cur = []
for prog in cat['programs']:
    slug, grade, url, subj, units = prog[0], prog[1], prog[2], prog[3], prog[4]
    for u in units:
        for code, title in u[2]:
            cur.append({'grade': grade, 'subject': subj, 'program': slug, 'theme': u[1], 'outcome_code': code, 'outcome_title': title, 'source': url, 'videos': cov.get(code, [])})
math = json.load(open(f'{Y}/data/question-full-math-target-2028.json'))
for gr in math['grades']:
    for th in gr['themes']:
        for code in th['codes']:
            cur.append({'grade': gr['grade'], 'subject': 'MAT', 'program': gr.get('course'), 'theme': th['title'], 'outcome_code': code, 'outcome_title': None, 'source': th.get('url'), 'videos': cov.get(code, [])})
json.dump({'academicYear': cat['academicYear'], 'source': 'data/question-branch-catalog-2028.json (MEB TYMM)', 'outcomes': cur}, open(f'{P}/curriculum_registry.json', 'w'), ensure_ascii=False, indent=1)
with open(f'{P}/04_KAZANIMLAR/kazanimlar_5_6_7_8.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['sinif', 'ders', 'tema', 'kazanim_kodu', 'kazanim', 'video_hikayeler'])
    for c in cur:
        if 5 <= c['grade'] <= 8: w.writerow([c['grade'], c['subject'], c['theme'], c['outcome_code'], c['outcome_title'], ' '.join(c['videos'])])
# coverage per grade/subject
covtab = collections.defaultdict(lambda: [0, 0])
for c in cur:
    k = (c['grade'], c['subject']); covtab[k][0] += 1; covtab[k][1] += 1 if c['videos'] else 0
# ---------- voices ----------
vr = collections.defaultdict(lambda: {'voice': None, 'episodes': set(), 'sample': None})
for k, v in voice.items():
    for code, x in v.get('voices', {}).items():
        n = x['name']; r = vr[(n, x['voice'])]; r['voice'] = x['voice']; r['episodes'].add(k)
        if not r['sample']:
            for sid, segs in v.get('scenes', {}).items():
                for i, seg in enumerate(segs):
                    for j, ln in enumerate(seg.get('lines', [])):
                        w, t = ln[0], ln[1]
                        if w.split(':')[0] == code and not r['sample']:
                            wav = f'{VS}/voice-out/{k}/{sid}-{i}-{j}.wav'
                            if os.path.exists(wav): r['sample'] = (wav, t)
out = []
for (n, vid), r in sorted(vr.items()):
    samp = None
    if r['sample']:
        fn = re.sub(r'[^a-z0-9]+', '_', (n + '_' + vid).lower()) + '.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', r['sample'][0], '-b:a', '64k', f'{P}/06_SESLER/ornekler/{fn}'])
        samp = {'file': f'06_SESLER/ornekler/{fn}', 'text': r['sample'][1]}
    out.append({'character_or_role': n, 'google_voice': vid, 'episodes': sorted(r['episodes']), 'sample': samp})
json.dump({'engine': 'Google Gemini TTS (generateContent, responseModalities AUDIO, prebuiltVoiceConfig.voiceName)', 'model_selection': 'scripts/video-stories/voice.mjs: listedeki *tts* modelleri sırayla; kota dolunca sıradaki modele geçer. Konuşma hızı ayrı bir parametre değil; metin uzunluğuna göre hız kontrolü (okPace) yapılır, uygunsuzsa yeniden üretilir.', 'workflow': '.github/workflows (ses/td51 dalı) → voice-out/<bölüm>/<sahne>-<i>-<j>.wav; sahip onayıyla çalışır', 'api_key': 'pakette yok (GitHub secret)', 'voices': out}, open(f'{P}/voice_registry.json', 'w'), ensure_ascii=False, indent=1)
# ---------- production status ----------
st = collections.defaultdict(lambda: {'stories': 0, 'scenes': 0, 'questions': 0, 'duration_s': 0})
for e in eps:
    k = f"{e['grade']}_{e['subject']}"; st[k]['stories'] += 1; st[k]['scenes'] += e['scene_count']; st[k]['questions'] += e['question_count']; st[k]['duration_s'] += e['all_scenes_duration_s']
prod = {'generated': '2026-12-30', 'published_stories': len(eps), 'by_grade_subject': st,
        'outcome_coverage': {f'{g}_{s}': {'outcomes': a, 'with_video': b} for (g, s), (a, b) in sorted(covtab.items()) if g <= 8},
        'unfinished': [
          {'what': '6. sınıf matematik 22 bölüm (6.1.4–6.6.1)', 'state': 'Ses ve görüntü üretildi ama sahip yeni kadro istediği için iptal; yeniden yazılacak (bkz. 01_PROJE_DURUMU/6_sinif_yapim_dosyasi.md)', 'files': '/home/claude/cikti (sistemde değil)'},
          {'what': 'Kulüp Seçimi (MAT.6.1.3)', 'state': 'Bitti, sisteme eklenmedi; yeni kadroyla yeniden yapılacak'},
          {'what': 'ANUNEX TV giriş-çıkışı', 'state': '141 hikâyenin 2\'sinde var; 5. sınıf matematik için hazırlanan dal video/anunex-giris-mat5 henüz birleştirilmedi'},
          {'what': 'Akademik takvim kilidi', 'state': 'Yok; planlandı'},
          {'what': '6. sınıf soru havuzu', 'state': 'Yok (0 soru)'}],
        'question_pool_grade5_approved': {'MAT': [1150, 16], 'FEN': [1306, 397], 'SOS': [650, 214], 'DIN': [200, 60], 'ING': [87, 31], 'TUR': [0, 0], '_note': '[onaylı soru, görselli soru]; canlı veritabanından salt okunur sorgu, 30 Aralık 2026'}}
json.dump(prod, open(f'{P}/production_status.json', 'w'), ensure_ascii=False, indent=1)
print(len(eps), 'bölüm;', len(cur), 'kazanım;', len(out), 'ses')
