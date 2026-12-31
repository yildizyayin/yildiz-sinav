# Türkçe 6 bölüm 2–4: hikâye JSON'u, test ve medya. Kullanım: python3 build_pr_t.py <repo> key...
import json, os, sys, shutil, subprocess, random, re
sys.path.insert(0, '/home/claude/seri/t6b'); from senaryo import EP, OPT
REPO = sys.argv[1]; KEYS = sys.argv[2:]
NAME = {'tur6-02': '6_Turkce_02_Not_Tutma_Rovansi', 'tur6-03': '6_Turkce_03_Kaanin_Sozluk_Kanali', 'tur6-04': '6_Turkce_04_Karisik_Anons'}
SLUG = {'tur6-02': 'tur6-yarisma02-not-tutma-rovansi', 'tur6-03': 'tur6-analiz03-kaanin-sozluk-kanali', 'tur6-04': 'tur6-sitkom04-karisik-anons'}
TARZ = {'tur6-02': 'MAC_ANLATIMI', 'tur6-03': 'CANLI_YAYIN', 'tur6-04': 'DIZI'}
TITLE = {'tur6-02': 'Yıldızlar Yarışıyor 2: Not Tutma Rövanşı', 'tur6-03': 'Kaan Analiz 3: Kaan’ın Sözlük Kanalı', 'tur6-04': '6-A’da Bir Gün 4: Karışık Anons'}
SUM = {'tur6-02': 'Geçen yılki not tutma yarışmasının rövanşı: 6-A ile 6-B Nibiru Hoca’nın yağmur suyu söyleşisini dinleyip not tutar. Her kelimeyi yazmaya çalışan Ali geride kalır; anahtar kelime, kısaltma ve oklarla not alan Elif takımını kazandırır.',
       'tur6-03': 'Kaan leyleklerin göçünü anlatan bir belgeseli durdura durdura izler. Göç, kıyı ve konaklamak kelimelerinin anlamını sözlüğe bakmadan cümlenin gelişinden tahmin eder, sonunda sözlükle karşılaştırır.',
       'tur6-04': 'Ali okul anonsunu yarım dinleyip sınıfa yanlış aktarır: kütüphanedeki yazar söyleşisi pazartesi spor salonuna gelecek bir sporcuya dönüşür. Ela anonsu yeniden dinletir; sınıf kim, ne, nerede, ne zaman sorularıyla doğru bilgiyi bulur.'}
NOTE = ("ANUNEX’in kendi hazırladığı çizim ve animasyon (6. sınıf Türkçe). Ela, Kaan, Ali, Elif, Bulut, Mert, Defne, Nehir, Leyla Öğretmen, Nibiru Hoca ve kedi Kuantum uydurma karakterlerdir; "
        "belgesel ve yazar Selin Aydın da uydurmadır. Arka plan görselleri ANUNEX için üretildi (bir kısmı MIT lisanslı açık kaynak bir 3B çizim aracıyla). ANUNEX TV giriş ve çıkışı ile müzik ve efektlerin bir kısmı ANUNEX’in kendi sentezidir; "
        "seyirci gülmesi ve alkış sesleri Pixabay İçerik Lisansı ile kullanılmıştır. Seslendirme yapay zekâ sesidir (Gemini). Temsilî öğretim içeriğidir.")
def dur(p): return round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout), 1)
for k in KEYS:
    e = EP[k]; mp4 = f'/home/claude/cikti/{NAME[k]}.mp4'; slug = SLUG[k]
    log = open(f'/tmp/render_{k}.log').read(); ats = [float(t) + 5.4 for t in re.findall(r'^s\d:[\d.]+ ([\d.]+)$', log, re.M)]
    nq = len(OPT[k]); assert len(ats) == nq, (k, ats)
    pub = f'{REPO}/public/video-hikaye/{k}'; os.makedirs(pub, exist_ok=True); shutil.copy(mp4, f'{pub}/s1.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '12', '-i', mp4, '-frames:v', '1', '-q:v', '4', f'{pub}/s1.jpg'], check=True)
    assert os.path.getsize(f'{pub}/s1.mp4') < 25 * 1024 * 1024, k
    rnd = random.Random(k); qs = []; qi = 0
    for sid, lines in e['scenes'].items():
        for i, ln in enumerate(lines):
            if len(ln) > 2:
                opts = OPT[k][qi][:]; corr = opts[0]; rnd.shuffle(opts); qi += 1
                qs.append((ln[1], opts, corr, lines[i + 1][1]))
    cues = []
    for i, ((prompt, opts, corr, expl), at) in enumerate(zip(qs, ats)):
        o = [{'key': 'ABC'[j], 'text': t} for j, t in enumerate(opts)]
        cues.append({'id': f'c{i + 1}', 'at': round(at, 2), 'rewindTo': round(at - 14, 1), 'kind': 'CHOICE', 'prompt': prompt, 'public': {'options': o}, 'answer': {'correct': 'ABC'[opts.index(corr)]}, 'show': corr, 'explain': expl})
    code = e['code']; title = TITLE[k]
    s = {'id': f"vstory_{slug.replace('-', '_')}", 'outcomeCode': code, 'gradeLevel': 6, 'tarz': TARZ[k], 'title': title, 'summary': SUM[k], 'rights': 'OWNED',
         'onay': {'durum': 'APPROVED', 'kim': 'Sahip', 'tarih': '2026-12-31', 'not': 'tamamdır sen bunlarıda ekle'}, 'note': NOTE,
         'graph': {'start': 's1', 'scenes': {'s1': {'title': e['title'], 'media': f'/video-hikaye/{k}/s1.mp4', 'poster': f'/video-hikaye/{k}/s1.jpg', 'duration': dur(mp4), 'end': True, 'cues': cues}}}}
    fn = f'{REPO}/data/video-stories/{slug}.json'; json.dump(s, open(fn, 'w'), ensure_ascii=False, indent=1); open(fn, 'a').write('\n')
    exp = '\n'.join(f"  expect(byId.c{i + 1}.answer.correct).toBe({json.dumps('ABC'[q[1].index(q[2])])});" for i, q in enumerate(qs))
    t = f"""import {{ expect, it }} from 'vitest';
import {{ existsSync, readFileSync }} from 'node:fs';
import {{ validateGraph }} from '../worker/lib/video-stories';

/** {title} (sahip, 31 Ara 2026: "tamamdır sen bunlarıda ekle"). */
it('{slug} is whole, tied to {code}, and has {nq} questions inside the video', () => {{
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/{slug}.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({{ outcomeCode: '{code}', gradeLevel: 6, rights: 'OWNED', onay: {{ durum: 'APPROVED' }} }});
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues).toHaveLength({nq});
  const byId = Object.fromEntries(cues.map((c: {{ id: string }}) => [c.id, c]));
{exp}
  for (const c of cues) {{ expect(c.public.options.find((o: {{ key: string }}) => o.key === c.answer.correct).text).toBe(c.show); expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }}
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/{k}/${{f}}`, import.meta.url))).toBe(true);
}});
"""
    open(f'{REPO}/tests/video-hikaye-{slug}.test.ts', 'w').write(t); print('ok', k, ats)
