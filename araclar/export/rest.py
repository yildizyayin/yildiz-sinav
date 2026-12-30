import json, os, hashlib, shutil, collections, glob
P='/home/claude/export/P'
eps=json.load(open(f'{P}/episode_registry.json'))
ser=collections.defaultdict(list)
for e in eps: ser[e['series']].append({'key':e['key'],'title':e['title'],'outcome':e['outcome_code']})
series={'universe':'ANUNEX TV evreni: bütün diziler aynı okul ve şehirde geçer; ANUNEX TV (Ela spiker, Kaan YouTuber) ortak yayın çatısıdır; Nibiru Hoca ve kedi Kuantum bütün dizilerde konuk olabilir.',
 'seasons':[{'season':1,'grade':5,'class':'5-A','note':'Yayında.'},{'season':2,'grade':6,'class':'6-A ve 6-B (turnuvada 6-C, 6-D)','note':'Fen ve 2 matematik bölümü yayında; matematik 22 bölüm yeniden yazılıyor.'},{'season':3,'grade':7,'note':'Fen 33 bölüm yayında (eski tarz); yeni sinematik sistem planlanıyor.'}],
 'series':[{'name':k,'episode_count':len(v),'episodes':v} for k,v in ser.items()],
 'planned_6th_math':'01_PROJE_DURUMU/6_sinif_yapim_dosyasi.md',
 'style_targets':{'5-6':'mevcut 2D animasyon standardı korunur','7-8':'gelişmiş modern 2D çizgi dizi','9-10':'sinematik 2D','11-12':'yarı gerçekçi sinematik'}}
json.dump(series,open(f'{P}/series_bible.json','w'),ensure_ascii=False,indent=1)
# sample videos
S=f'{P}/11_ORNEK_VIDEOLAR'
for src,dst in [('/home/claude/wt-giris/public/video-hikaye/mat511b/s1.mp4','matematik_5_mat511b_s1_giris_ekli.mp4'),('/home/claude/yildiz-sinav/public/video-hikaye/tur6/s1.mp4','turkce_6_yanlis_yayin_sitkom.mp4'),('/home/claude/yildiz-sinav/public/video-hikaye/fb511/s1.mp4','fen_5_fb511_s1.mp4'),('/home/claude/cikti/nibiru-hoca-test.mp4','nibiru_avatar_dudak_senkron_testi.mp4'),('/home/claude/cikti/nibiru-tam-boy-test.mp4','nibiru_tam_boy_parca_animasyon_testi.mp4'),('/home/claude/cikti/bulut-mac-test.mp4','bulut_mac_sprite_testi.mp4'),('/home/claude/cikti/1236-kitap.mp4','matematik_6_1236_kitap.mp4')]:
    if os.path.exists(src): shutil.copy(src,f'{S}/{dst}')
    else: print('yok',src)
# asset manifest
items=[]
for root,_,files in os.walk(P):
    for fn in files:
        p=os.path.join(root,fn); rel=os.path.relpath(p,P)
        if rel.endswith('.json') and '/' not in rel: continue
        items.append({'path':rel,'bytes':os.path.getsize(p),'sha256':hashlib.sha256(open(p,'rb').read()).hexdigest()[:16]})
ext=[{'story':e['key'],'scene':s['id'],'url':s['media_url'],'repo_path':s['media_repo_path'],'bytes':s['file_bytes']} for e in eps for s in e['scenes']]
json.dump({'in_package':items,'external_videos':{'note':'Videoların tamamı ZIP\'e konmadı. Adresler canlı sitenin yoludur (app.anunex.com); bu ortamdan erişim doğrulanamadı. Aynı dosyalar GitHub yildizyayin/yildiz-sinav deposunda repo_path yolunda (özel depo, erişim gerekir).','count':len(ext),'items':ext}},open(f'{P}/asset_manifest.json','w'),ensure_ascii=False,indent=1)
print(len(items),len(ext))
