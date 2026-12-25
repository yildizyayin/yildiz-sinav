import sys,json,re,collections,hashlib,os; sys.path.insert(0,'/home/claude'); from paket_tools import *
Q=[q for q in load_all() if 'Fen' not in q['_pkg']]
seen=set(); U=[]
for q in Q:
    if q['id'] in seen: continue
    seen.add(q['id']); U.append(q)
def norm(s): return re.sub(r'\W+',' ',str(s).lower()).strip()
issues=collections.defaultdict(list)
VIS=re.compile(r'(görsel|tablo|grafik|kroki|harita|şekil|resim|afiş|kart(?!on)|fotoğraf|çizelge|diyagram)',re.I)
for q in U:
    o=q.get('secenekler') or {}; a=q.get('dogru_cevap'); sol=q.get('yazili_cozum') or ''; st=q.get('soru') or ''
    if sorted(o)!=['A','B','C','D'] or any(not str(v).strip() for v in o.values()): issues['şık yapısı'].append(q['id'])
    if a not in o: issues['cevap şıklarda yok'].append(q['id'])
    if len(set(norm(v) for v in o.values()))<len(o): issues['aynı şık iki kez'].append(q['id'])
    if len(sol.strip())<15: issues['çözüm eksik'].append(q['id'])
    if VIS.search(st) and not q.get('gorsel') and not re.search(r'(aşağıdaki|verilen) (bilgi|ifade|cümle)',st,re.I): issues['görsel geçiyor ama yok'].append(q['id'])
    g=q.get('gorsel')
    if g:
        p=os.path.join(BASE,q['_pkg'],g['dosya'])
        if not os.path.exists(p): issues['görsel dosyası yok'].append(q['id'])
        elif hashlib.sha256(open(p,'rb').read()).hexdigest()!=g['sha256']: issues['görsel özeti tutmuyor'].append(q['id'])
    # çözüm başka şıkkın metnini birebir içerip doğru şıkkı içermiyor mu
    if a in o:
        ca=norm(o[a]); ns=norm(sol)
        others=[k for k,v in o.items() if k!=a and len(norm(v))>12 and norm(v) in ns]
        if len(ca)>12 and ca not in ns and others: issues['çözüm başka şıkkı anlatıyor'].append(q['id'])
        m=re.search(r'(doğru (cevap|yanıt|seçenek)|cevap)\s*[:\-]?\s*\(?([A-D])\)',sol)
        if m and m.group(3)!=a: issues['çözümdeki harf farklı'].append(q['id'])
    # uzunluk yanlılığı
    if a in o:
        L={k:len(str(v)) for k,v in o.items()}
        if L[a]>1.6*max(v for k,v in L.items() if k!=a) and L[a]>40: issues['doğru şık belirgin uzun'].append(q['id'])
# tekrarlanan kök
stems=collections.defaultdict(list)
for q in U: stems[norm(q['soru'])+'|'+'|'.join(sorted(norm(v) for v in q['secenekler'].values()))].append(q['id'])
for k,v in stems.items():
    if len(v)>1: issues['aynı soru tekrar'].append(','.join(v))
dist=collections.defaultdict(collections.Counter)
for q in U: dist[q['_pkg'][:30]][q['dogru_cevap']]+=1
print('Benzersiz soru:',len(U))
for k,v in dist.items(): print(' cevap dağılımı',k,dict(v))
for k,v in issues.items(): print(f'{k}: {len(v)}  örn: {v[:4]}')
json.dump({k:v for k,v in issues.items()},open('/home/claude/paket/sorunlar.json','w'),ensure_ascii=False,indent=1)
