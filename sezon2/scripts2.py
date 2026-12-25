# 5-A'da Bir Gün — 2. sezon, 2. paket (T.D.5.12, 13, 14, 15, 18, 20). Sitkomlar 2 soruda kalır.
import json
exec(open('/home/claude/seri/sezon2/scripts.py').read().split('EP = {')[0])
EP = {
'tur-sitkom14': ('T.D.5.12', 'Arılar Nasıl Haberleşir?', {
 's1': [('K', 'Okul radyosunda bilim köşesi başlıyor. Bugünkü başlığımız: Arılar nasıl haberleşir?'),
        ('O', 'Dinlerken metnin yapısına dikkat edin. Sıralama ve neden sonuç bildiren sözcükleri yakalayın.')],
 's2': [('K', 'Önce kâşif arı çiçekli bir tarla bulur. Sonra kovana döner ve dans etmeye başlar.', Q),
        ('K', 'En sonunda diğer arılar dansı izleyip tarlaya uçar. Çünkü dansın yönü, çiçeklerin yönünü gösterir.'),
        ('T', 'Önce, sonra, en sonunda... Bunlar sıralama sözcükleri!'),
        ('L', 'Çünkü sözcüğü de bir sonucun nedenini anlatıyor.')],
 's3': [('O', 'Bilgilendirici metinde sıralama ve neden sonuç yapıları, önemli bilgileri bulmamızı kolaylaştırır.', Q),
        ('A', 'Ben de dans ederek haber vereyim: Teneffüs geldi!'),
        ('O', 'Güzel deneme Ali. Görüşmek üzere çocuklar!')]}),
'tur-sitkom15': ('T.D.5.13', 'Anahtar Kelime Avı', {
 's1': [('O', 'Bugün kısa bir duyuru dinleyeceğiz. Sonra duyurunun anahtar kelimelerini bulacağız.')],
 's2': [('K', 'Dikkat dikkat! Bu cuma okul spor salonunda koro konseri var. Konser ücretsiz, ailenizle gelebilirsiniz.'),
        ('A', 'Anahtar kelimeyi buldum: dikkat! İki kere söylendi.'),
        ('O', 'Anahtar kelime, metnin konusunu taşıyan kelimedir. Duyuru en çok neyi anlatıyor?', Q),
        ('Z', 'Koro konserini! Ne zaman? Cuma. Nerede? Okul spor salonunda.')],
 's3': [('D', 'Anahtar kelimelerin altını çizdik: koro, konser, cuma, spor salonu.', Q),
        ('O', 'Doğru. Tekrar edilen her kelime anahtar kelime değildir. Asıl önemli olan, konuyu taşıyan kelimelerdir.'),
        ('A', 'Tamam, anlaştık. Benim yeni anahtar kelimem: konser! Ben de koroya katılıyorum.'),
        ('O', 'Harika Ali. Görüşmek üzere çocuklar!')]}),
'tur-sitkom16': ('T.D.5.14', 'Kayıp Defter', {
 's1': [('O', 'Zeynep bize başından geçen bir olayı anlatacak. Siz de olayın bölümlerini bulun: giriş, gelişme, sonuç.')],
 's2': [('Z', 'Geçen hafta kütüphaneye gittim. Masaya oturdum ve kitabımı okumaya başladım.'),
        ('Z', 'Çıkarken defterimi unutmuşum! Eve gelince fark ettim, çok üzüldüm. Ertesi sabah kütüphaneye koştum.'),
        ('Z', 'Görevli defterimi saklamıştı. Defterimi geri aldım ve ona teşekkür ettim.'),
        ('O', 'Sizce olayın en heyecanlı yeri neresi?', Q),
        ('Y', 'Defterin kaybolduğu yer. Orası gelişme bölümü!')],
 's3': [('O', 'Peki giriş ve sonuç bölümlerinde neler oluyor?', Q),
        ('D', 'Girişte Zeynep kütüphaneye gidiyor. Sonuçta defterini geri alıp teşekkür ediyor.'),
        ('O', 'Giriş olayı başlatır, gelişmede olay büyür, sonuçta çözülür.'),
        ('A', 'Benim defter hikâyemde sadece sonuç var: Defterimi evde unuttum!'),
        ('O', 'Yarın getir Ali. Görüşmek üzere çocuklar!')]}),
'tur-sitkom17': ('T.D.5.15', 'Ay\'da Zıplamak', {
 's1': [('K', 'Bilim köşesine hoş geldiniz. Bugünkü konumuz Ay!'),
        ('O', 'Dinlerken düşüncenin nasıl geliştirildiğine dikkat edin: tanımlama, karşılaştırma, sayısal veri ve örnekleme.')],
 's2': [('K', 'Ay, Dünya\'nın çevresinde dolanan doğal uydudur.'),
        ('K', 'Ay, Dünya\'dan çok daha küçüktür. Ay\'daki çekim gücü de Dünya\'dakinin yaklaşık altıda biridir.'),
        ('K', 'Örneğin Dünya\'da yarım metre zıplayan biri, Ay\'da yaklaşık üç metre zıplayabilir.'),
        ('O', 'İlk cümlede Ay\'ın ne olduğu açıklandı. Buna ne diyoruz?', Q),
        ('L', 'Tanımlama!')],
 's3': [('T', 'Altıda bir ifadesi sayısal veri. Ay ile Dünya\'yı kıyaslaması da karşılaştırma.'),
        ('O', 'Peki zıplama cümlesinde hangi yol kullanıldı?', Q),
        ('A', 'Örnekleme! Ben de Ay\'da basketbol oynamak istiyorum, smaç garanti!'),
        ('O', 'Önce Dünya\'da çalışalım Ali. Görüşmek üzere çocuklar!')]}),
'tur-sitkom18': ('T.D.5.18', 'Tanıtım Videosu', {
 's1': [('O', 'Kitap takas günü için kısa bir tanıtım videosu hazırladık. İzlerken videodaki ögelere dikkat edin.')],
 's2': [('K', 'Okuduğun kitap rafta beklemesin! Kitap takas gününe sen de gel.', Q),
        ('D', 'Videoda neşeli bir müzik vardı. Bir de uçan kitap çizimleri.'),
        ('Y', 'Ekranda büyük harflerle tarih yazıyordu: Cumartesi, okul bahçesi.'),
        ('O', 'Peki geçen yıl kaç kitap takas edildiğini hangi öge gösterdi?', Q)],
 's3': [('T', 'Grafik! Sütunlar her yıl biraz daha yükseliyor.'),
        ('O', 'Görsel, müzik, yazı ve grafik birlikte kullanılınca mesaj daha etkili olur.'),
        ('A', 'Ben olsam bir de ses efekti koyardım: sayfa çevirme sesi!'),
        ('O', 'Bu da bir çoklu ortam ögesi Ali. Görüşmek üzere çocuklar!')]}),
'tur-sitkom19': ('T.D.5.20', 'Nasıl Dinledik?', {
 's1': [('O', 'Az önce kısa bir konuşma dinledik. Şimdi de nasıl dinlediğimizi değerlendireceğiz.')],
 's2': [('O', 'Kendinize sorun: Dikkatimi ne dağıttı? Not aldım mı? Anlamadığımı sordum mu?'),
        ('A', 'Benim dikkatimi Kuantum dağıttı. Pencereden kuşları izliyordu, ben de onu izledim.'),
        ('L', 'Ben not aldım ama hızlı konuşulunca bazı yerleri kaçırdım.', Q),
        ('M', 'Ben anlamadığım bir kelimeyi konuşmanın sonunda sordum.')],
 's3': [('O', 'Bazı yerleri kaçırdığımızda ne yapabiliriz?', Q),
        ('D', 'Konuşmacıdan o yeri tekrar etmesini rica edebiliriz.'),
        ('O', 'Dinledikten sonra kendimizi değerlendirirsek, bir dahaki sefere daha iyi dinleriz.'),
        ('A', 'Ben de bir dahaki sefere pencereden uzak oturacağım. Kusura bakma Kuantum!'),
        ('O', 'Görüşmek üzere çocuklar!')]}),
}
plan = json.load(open('/home/claude/seri/sezon2/plan.json'))
for key, (code, title, scenes) in EP.items():
    spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
    for sid, lines in scenes.items():
        t = 10.5 if sid == 's1' else .5; segs = []
        for ln in lines:
            w, txt = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
            d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
            if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
            t += .6
        spec['scenes'][sid] = segs
    json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
    plan[key] = {"code": code, "title": title, "cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2, 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
    print(key, code, title, len(cues), plan[key]['d'])
json.dump(plan, open('/home/claude/seri/sezon2/plan.json', 'w'), ensure_ascii=False, indent=1)
