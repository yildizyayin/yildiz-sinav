# Yeni kadro 6. sınıf matematik: hikâye JSON'u, test ve medya. Kullanım: python3 build_pr_y.py <repo> key...
import json, os, sys, shutil, subprocess, random, re
exec(open('/home/claude/seri/m6y/senaryo.py').read()); exec(open('/home/claude/seri/m6y/senaryo_a.py').read()); exec(open('/home/claude/seri/m6y/senaryo_b.py').read())
REPO = sys.argv[1]; KEYS = sys.argv[2:]
NAMES = dict(l.split() for l in open('/home/claude/seri/m6y/kuyruk.txt') if l.strip())
SUM = {
 'mat613': 'Kulüp haftasında Kaan canlı yayın açar, Ela panoyu sunar. 6-A üyeleri eşit takımlara ayırmaya çalışırken asal ve bileşik sayıları, çarpan ağacını keşfeder.',
 'mat616': 'Müze gezisinde Kaan’ın kamerası parlayan bir bloğa yaklaşır ve sınıf yapı blokları evrenine geçer. Geri dönmek için ondalık gösterimleri kesirlerle ve basamak değerleriyle çözerler.',
 'mat617': '29 Ekim hazırlığında börek, pasta ve limonata masalara paylaştırılır. 6-A, paylaştırmanın bir bölme, bölmenin de bir kesir olduğunu görür.',
 'mat621': 'Doğa gezisinde Kaan’ın canlı yayınında bir define haritası çıkar. İpuçları kilometre, metre ve santimetreyle verilir; doğru birimi seçen defineyi bulur.',
 'mat622': 'Bahar gezisi için Ela anket duyurur, Kaan oyları grafiğe döker. 6-A kategorik veriyi tanır, sütun grafiğini okur ve kararı veriye göre verir.',
 'mat631': 'Nibiru Hoca’nın lazer labirentine Kaan girer, Ela dışarıdan yönlendirir. Paralel lazerler ve keseni yöndeş, iç ters ve dış ters açılarla çözülür.',
 'mat632': 'Okulun kedisi Kuantum kaybolur. Kaan’ın uçan kamerasından paralel sokaklara bakan 6-A, yamuk ve paralelkenarın özelliklerini kullanarak Kuantum’u bulur.',
 'mat633': 'Nibiru Hoca ile Defne dere için katlanır bir köprü yapar. Ortalarından birleşen çubuklarla köşegenlerin dörtgeni nasıl belirlediği keşfedilir.',
 'mat635': 'Nibiru Hoca’nın terazili gizemli kutu makinesinde Ali bilinmeyeni bulur. Kantinde ve sınıfta da denge kurarak bilinmeyen nicelikler hesaplanır.',
 'mat636': 'İp atlama finalinde Zeynep ile Nehir karşılaşır. Atlayış sayıları ve çubuk dizileri sayı ve şekil örüntüleri olarak yorumlanır.',
 'mat637': 'Okul teknoloji fuarında Defne’nin adım robotu sahneye çıkar. Komut sayısına bağlı adımlar cebirsel ifadelerle ve algoritmalarla yazılır.',
 'mat641': 'Göl kenarındaki pikniğe giden 6-A, piknik örtüsü ve çim alanlarıyla uzunluk ve alan birimleri arasındaki ilişkiyi kurar.',
 'mat642': 'Kaan ödevini evden canlı yayında çözer; Nibiru Hoca ekrandan kes-taşı yöntemini gösterir. Paralelkenarın ve üçgenin alanı dikdörtgenden çıkarılır.',
 'mat643': 'Bahçe kulübü üç çiçek tarhı yapar. Dikdörtgen, üçgen ve paralelkenar tarhların alanları ve gereken fide sayısı hesaplanır.',
 'mat644': 'Nibiru Hoca’nın pi makinesi tabak, tekerlek ve halkaları ölçer. Her çemberde çevrenin çapa oranının hep aynı sayı olduğu keşfedilir.',
 'mat646': 'Yıl sonu şenliğinde ANUNEX TV dönme dolaptan yayın yapar. Kabinler arasındaki merkez açılar ve gördükleri yaylar ilişkilendirilir; 7. sınıfa veda edilir.'}
NOTE = ("ANUNEX’in kendi hazırladığı çizim ve animasyon; öğrenciler (Kaan, Ela, Bulut, Kenan ve sınıf arkadaşları), Leyla Öğretmen, Nibiru Hoca ve kedi Kuantum "
        "uydurma karakterlerdir. Arka plan görselleri ANUNEX için üretildi. Müzikler ANUNEX bestesidir. Seslendirme yapay zekâ sesidir (Gemini). Başında ve sonunda ANUNEX TV tanıtımı vardır. Temsilî öğretim içeriğidir.")
def dur(p): return round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout), 1)
for k in KEYS:
    e = EP[k]; name = NAMES[k]; mp4 = f'/home/claude/cikti/{name}.mp4'
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower().split('_', 3)[3].replace('_', '-')).strip('-')
    log = open(f'/tmp/render_{k}.log').read(); ats = [float(t) + 5.4 for t in re.findall(r'^s\d:[\d.]+ ([\d.]+)$', log, re.M)]
    assert len(ats) == 4, (k, ats)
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
        cues.append({'id': f'c{i + 1}', 'kind': 'CHOICE', 'prompt': prompt, 'public': {'options': o}, 'answer': {'correct': 'ABC'[opts.index(corr)]}, 'show': corr,
                     'explain': expl, 'at': round(at, 2), 'rewindTo': round(at - 14, 1)})
    code = e['code']; title = e['title']
    s = {'id': f"vstory_{k}_{slug.replace('-', '_')}", 'outcomeCode': code, 'gradeLevel': 6, 'tarz': 'SINIF_MACERASI', 'title': f'6-A: {title}', 'summary': SUM[k],
         'rights': 'OWNED', 'onay': {'durum': 'APPROVED', 'kim': 'Sahip', 'tarih': '2026-12-30', 'not': 'senaryolar onaylandı; "bu şekilde bitirelim videoları ama maç videolarını ayır"'},
         'note': NOTE, 'graph': {'start': 's1', 'scenes': {'s1': {'title': title, 'media': f'/video-hikaye/{k}/s1.mp4', 'poster': f'/video-hikaye/{k}/s1.jpg', 'duration': dur(mp4), 'end': True, 'cues': cues}}}}
    fn = f'{REPO}/data/video-stories/{k}-{slug}.json'; json.dump(s, open(fn, 'w'), ensure_ascii=False, indent=1); open(fn, 'a').write('\n')
    exp = '\n'.join(f"  expect(byId.c{i + 1}.answer.correct).toBe({json.dumps('ABC'[q[1].index(q[2])])});" for i, q in enumerate(qs))
    t = f"""import {{ expect, it }} from 'vitest';
import {{ existsSync, readFileSync }} from 'node:fs';
import {{ validateGraph }} from '../worker/lib/video-stories';

/** 6-A: {title} — yeni kadro (owner, 30 Dec 2026). */
it('{title.replace("'", "")} is whole, tied to {code}, and has 4 questions inside the video', () => {{
  const s = JSON.parse(readFileSync(new URL('../data/video-stories/{k}-{slug}.json', import.meta.url), 'utf8'));
  expect(s).toMatchObject({{ outcomeCode: '{code}', gradeLevel: 6, rights: 'OWNED', onay: {{ durum: 'APPROVED' }} }});
  expect(validateGraph(s.graph)).toEqual([]);
  const cues = s.graph.scenes.s1.cues; expect(cues.length).toBeGreaterThanOrEqual(4);
  const byId = Object.fromEntries(cues.map((c: any) => [c.id, c]));
{exp}
  for (const c of cues) {{ expect(c.at).toBeLessThan(s.graph.scenes.s1.duration); expect(c.rewindTo).toBeLessThan(c.at); }}
  for (const f of ['s1.mp4', 's1.jpg']) expect(existsSync(new URL(`../public/video-hikaye/{k}/${{f}}`, import.meta.url))).toBe(true);
}});
"""
    tf = f'{REPO}/tests/video-hikaye-{k}-yeni-kadro.test.ts'; open(tf, 'w').write(t); print('ok', k, s['graph']['scenes']['s1']['duration'], slug)
