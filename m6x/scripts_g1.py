# 6. sınıf matematik — grup 1 ses metinleri (sahip, 29.12.2026: "tüm matematik evreninin hikâyesini oluştur ... sen çalışmalarını yap")
import json
V = {"O": ["Leyla Öğretmen", "Vindemiatrix"], "B": ["Bulut", "Fenrir"], "M": ["Kenan", "Achird"], "N": ["Nibiru Hoca", "Charon"], "L": ["Elif", "Sulafat"]}
Q = 'Q'
EP = {
'mat614': {
 's1': [('N', 'Ekimin ilk haftası. Kartallar, Ortaokullar Ligi\'ne katıldı!'),
        ('B', 'Sahayı Şimşekler takımıyla paylaşıyoruz. Biz üç günde bir antrenman yapıyoruz.'),
        ('M', 'Şimşekler de dört günde bir. Aynı gün gelirsek saha karışır!'),
        ('O', 'O zaman takvime bakalım. İki takım ilk kez hangi gün çakışır?')],
 's2': [('N', 'Kartallar üç günde bir: üç, altı, dokuz, on iki. Şimşekler dört günde bir: dört, sekiz, on iki.'),
        ('L', 'On ikinci gün ikisi de sahada!'),
        ('N', 'On iki, üçün ve dördün ortak katıdır. İlk ortak kata en küçük ortak kat denir.'),
        ('N', 'Çakışmalar hangi günlerde tekrar eder?', Q),
        ('M', 'On iki, yirmi dört, otuz altı! Hepsi on ikinin katları.')],
 's3': [('O', 'Bir sorun daha var. Elimizde on sekiz top ve yirmi dört koni var.'),
        ('O', 'Bunları eşit gruplara ayırıp her gruba aynı sayıda top ve koni vereceğiz. En çok kaç grup yapabiliriz?'),
        ('N', 'On sekizin bölenleri: bir, iki, üç, altı, dokuz, on sekiz. Yirmi dördün bölenleri: bir, iki, üç, dört, altı, sekiz, on iki, yirmi dört.'),
        ('N', 'On sekiz ile yirmi dördün en büyük ortak böleni kaçtır?', Q),
        ('L', 'Altı! Altı grup olur. Her gruba üç top, dört koni düşer.')],
 's4': [('N', 'Kartallar iki günde bir, Şimşekler beş günde bir çalışsaydı ilk çakışma kaçıncı gün olurdu?', Q),
        ('B', 'Onuncu gün! İkinin ve beşin en küçük ortak katı on.')],
 's5': [('N', 'Hangisi on iki ile on sekizin ortak bölenidir?', Q),
        ('O', 'Altı! İkisini de kalansız böler.'),
        ('B', 'Takvim hazır! Kuantum, sen de sahaya ayda bir gel, tamam mı?')]},
'mat661': {
 's1': [('N', 'Ekimin ikinci haftası. Kartallar penaltı antrenmanında!'),
        ('B', 'Ben her penaltıyı atarım!'),
        ('M', 'Tahmin etmek için önce gözlem yapalım. Bulut yirmi penaltı atsın, Elif not alsın.')],
 's2': [('L', 'Yirmi atışta on beş gol, beş kaçan.'),
        ('N', 'Gözleme dayalı olasılık, olayın kaç kez gerçekleştiğinin toplam deneme sayısına oranıdır.'),
        ('N', 'Gözleme göre Bulut\'un gol atma olasılığı hangisidir?', Q),
        ('B', 'Gol atma olasılığım on beş bölü yirmi. Bu da dörtte üçe eşit!')],
 's3': [('M', 'Peki bir sonraki atışın gol olacağı kesin mi?'),
        ('N', 'Hayır. Olasılık kesinlik değil, tahmindir. Deneme sayısı arttıkça tahmin güçlenir.'),
        ('N', 'Bulut yüz penaltı atarsa yaklaşık kaç gol bekleriz?', Q),
        ('L', 'Yaklaşık yetmiş beş gol bekleriz, çünkü yüzün dörtte üçü yetmiş beştir.')],
 's4': [('M', 'Ben de kaleye geçtim. Yirmi atışın sekizini kurtardım.'),
        ('N', 'Gözleme göre Kenan\'ın kurtarış olasılığı hangisidir?', Q),
        ('O', 'Kenan\'ın kurtarış olasılığı sekiz bölü yirmi. Sadeleştirince beşte iki olur.')],
 's5': [('N', 'Elif beş atış gözlemledi ve beşi de gol oldu. Bulut her penaltıyı atar demek doğru mu?', Q),
        ('L', 'Doğru değil! Beş atış çok az, daha fazla gözlem gerekir.'),
        ('B', 'Tamam, yarın yüz penaltı daha!'),
        ('M', 'Kuantum da topun peşinde, o da antrenmana katıldı!')]},
'mat615': {
 's1': [('N', 'Ekim sonu. Altı A, bilim müzesinde!'),
        ('O', 'Dokunmak yasak çocuklar, sadece bakıyoruz.'),
        ('B', 'Şu parlak düğme ne işe yarıyor acaba?'),
        ('L', 'Bulut! Her yer bloklara dönüştü!')],
 's2': [('N', 'Yapı blokları evrenine hoş geldiniz! Çıkmak için kapıların şifresini çözmelisiniz.'),
        ('M', 'Kapıda bir ölçü yazıyor: bir virgül iki beş metre.'),
        ('N', 'Virgülden sonraki ilk basamak onda birler, ikinci basamak yüzde birler basamağıdır.'),
        ('O', 'Bir virgül iki beşte bir tam, onda iki ve yüzde beş var. Yani bu sayı bir tam yüzde yirmi beştir.'),
        ('N', 'Bir virgül iki beşte, iki rakamının basamak değeri hangisidir?', Q),
        ('L', 'İki rakamı onda birler basamağında, yani değeri onda iki!')],
 's3': [('N', 'İkinci kapı. Büyük kutu bir bütün, çubuk onda bir, küçük blok yüzde birdir.'),
        ('B', 'Elimde iki büyük kutu, üç çubuk ve yedi küçük blok var.'),
        ('N', 'Bulut\'un blokları hangi ondalık gösterimle yazılır?', Q),
        ('M', 'Bu sayı iki virgül otuz yedi! İki bütün, onda üç ve yüzde yedi var.')],
 's4': [('O', 'Üçüncü kapı soruyor: sıfır virgül beş ile sıfır virgül elli aynı mı?'),
        ('N', 'Sıfır virgül beş, onda beş demektir. Sıfır virgül elli ise yüzde ellidir. Onda beş ile yüzde elli aynı değerdedir.'),
        ('N', 'Hangisi sıfır virgül yedi ile aynı değeri gösterir?', Q),
        ('L', 'Yüzde yetmiş! Kapı açıldı!')],
 's5': [('N', 'Son kapı. Sıfır virgül otuz beşte, beş rakamı hangi basamaktadır?', Q),
        ('M', 'Yüzde birler basamağında!'),
        ('O', 'Müzeye döndük! Bulut, düğmeye bir daha dokunmak yok.'),
        ('B', 'Söz veriyorum! Ama galiba Kuantum dokundu...')]},
'mat616': {
 's1': [('N', 'Yirmi dört Kasım, Öğretmenler Günü! Altı A, öğretmenler odasına pasta getirdi.'),
        ('L', 'Üç pasta getirdik, odada da dört öğretmen var.'),
        ('B', 'Üç pastayı dört kişiye nasıl eşit böleriz? Kimseye tam pasta düşmüyor!'),
        ('O', 'Haydi deneyelim. Bir pastayı dört kişiye bölersek her birine ne düşer?')],
 's2': [('M', 'Her öğretmene bir pastanın dörtte biri düşer!'),
        ('N', 'İki pastayı dört kişiye bölersek her biri iki tane dörtte bir, yani dörtte iki alır.'),
        ('L', 'Üç pastada da dörtte üç!'),
        ('N', 'Bir desen var: a tane bütünü b kişiye paylaştırınca her biri a bölü b alır. Bölme işlemi kesirle gösterilebilir.'),
        ('N', 'Üç pasta dört öğretmene eşit paylaştırılırsa her biri ne kadar alır?', Q),
        ('B', 'Her öğretmen dörtte üç pasta alır, yani üç bölü dört!')],
 's3': [('O', 'Bir de börek var. Beş börek, iki öğretmene.'),
        ('N', 'Beş börek iki kişiye eşit paylaştırılırsa her biri kaç börek alır?', Q),
        ('M', 'Her biri beş bölü iki börek alır. Bu da iki buçuk börek eder!')],
 's4': [('N', 'Kesir çizgisi aslında bir bölme işaretidir. Yedi bölü sekiz, yedinin sekize bölümüdür.'),
        ('N', 'Hangi bölme işlemi beşte iki kesrini gösterir?', Q),
        ('L', 'Beşte iki kesri, iki bölü beş işlemini gösterir!')],
 's5': [('N', 'Altı pasta üç öğretmene eşit paylaştırılırsa her biri kaç pasta alır?', Q),
        ('B', 'İki tam pasta! Altı bölü üç, iki.'),
        ('O', 'Teşekkürler altı A, çok güzel bir sürpriz!'),
        ('M', 'Kuantum! O pasta öğretmenler için!')]}}
plans = {}
for key, SC in EP.items():
    spec = {"story": key, "voices": {}, "scenes": {}, "clips": {}}; cues = []
    for sid, lines in SC.items():
        t = .5; segs = []
        for ln in lines:
            w, txt = ln[0], ln[1]; spec['voices'][w] = {"name": V[w][0], "voice": V[w][1], "style": ""}
            d = max(2.2, len(txt) / 13.5); segs.append({"at": [round(t, 1), round(t + d, 1)], "lines": [[w, txt]]}); t += d
            if len(ln) > 2: cues.append([sid, round(t + .9, 1)]); t += 1.8
            t += .6
        spec['scenes'][sid] = segs
    json.dump(spec, open(f'/home/claude/wt-ses/data/video-stories/{key}-voice.json', 'w'), ensure_ascii=False, indent=1)
    plans[key] = {"cues": cues, "d": {sid: round(v[-1]['at'][1] + 1.2, 1) for sid, v in spec['scenes'].items()}, "segs": {sid: [s['at'] for s in v] for sid, v in spec['scenes'].items()}}
json.dump(plans, open('/home/claude/seri/m6x/plans_g1.json', 'w'), ensure_ascii=False, indent=1)
for k, p in plans.items(): print(k, p['cues'], p['d'])
