import openpyxl, glob, re, json, collections
AY = [('EYL',9),('EKİ',10),('KAS',11),('ARA',12),('OCA',1),('ŞUB',2),('MAR',3),('NİS',4),('MAY',5),('HAZ',6),('SEP',9),('OCT',10),('NOV',11),('DEC',12),('JAN',1),('FEB',2),('MARC',3),('APR',4),('JUN',6)]
def mon(s):
    s = s.replace('i', 'İ').replace('ı', 'I').upper()
    for k, v in AY:
        if s.startswith(k): return v
    return None
def week_start(t):
    t = ' '.join(str(t).split())
    m = re.search(r'(\d{1,2})\s*([A-Za-zÇĞİÖŞÜçğıöşü]*)\s*-\s*(\d{1,2})\s*([A-Za-zÇĞİÖŞÜçğıöşü]+)', t)
    if not m: return None
    d1, m1, d2, m2 = m.groups(); mo = mon(m1) if m1 else mon(m2)
    if not mo: return None
    return f'{2026 if mo >= 9 else 2027}-{mo:02d}-{int(d1):02d}'
CODE = re.compile(r'((?:MAT|FB|T\.[DOKY]|ENG|SB)\.\d{1,2}(?:\.[A-Z]?\d{1,2}){1,3})')
OUTH = ('ÇIKTI', 'KAZANIM', 'LEARNING OUTCOMES', 'DİNLEME', 'OKUMA', 'KONUŞMA', 'YAZMA')
out = {}
for f in glob.glob('x/**/*.xlsx', recursive=True):
    if 'Hecce' in f: continue
    wb = openpyxl.load_workbook(f, data_only=True)
    for ws in wb.worksheets:
        g = re.search(r'(\d+)', ws.title)
        if not g: continue
        grade = int(g.group(1))
        if grade < 5 or grade > 8: continue
        rows = list(ws.iter_rows(values_only=True))
        hi = next((i for i, r in enumerate(rows[:10]) if any(str(c or '').strip().upper() in ('HAFTA', 'WEEK') for c in r)), None)
        if hi is None: continue
        hdr = [str(c or '').upper() for c in rows[hi]]
        wcol = next(i for i, h in enumerate(hdr) if h.strip() in ('HAFTA', 'WEEK'))
        ocols = [i for i, h in enumerate(hdr) if any(k in h for k in OUTH) and 'AÇIKLAMA' not in h and 'SÜREÇ' not in h]
        if not ocols:  # math: header split over two rows
            up = [str(c or '').upper() for c in rows[hi - 1]] if hi else []
            ocols = [i for i, h in enumerate(up) if 'ÇIKTI' in h]
        cur = None
        for r in rows[hi + 1:]:
            if wcol < len(r) and r[wcol]:
                ws_ = week_start(r[wcol]); cur = ws_ or cur
            if not cur: continue
            for i in ocols:
                if i < len(r) and r[i]:
                    for code in CODE.findall(str(r[i])):
                        k = (grade, code)
                        if k not in out or cur < out[k]: out[k] = cur
res = [{'grade': g, 'code': c, 'startsOn': d} for (g, c), d in sorted(out.items())]
json.dump(res, open('parsed.json', 'w'), ensure_ascii=False, indent=0)
print(collections.Counter((r['grade'], r['code'].split('.')[0] + ('.' + r['code'].split('.')[1] if r['code'].startswith('T.') else '')) for r in res))
print([ (r['code'],r['startsOn']) for r in res if r['grade'] == 6 and r['code'].startswith('MAT')])
print([ (r['code'],r['startsOn']) for r in res if r['grade'] == 5 and r['code'].startswith('FB')][:6])
