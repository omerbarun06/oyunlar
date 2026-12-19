'use strict';
// Ay Tozu: oyunun bütün sayıları ve metinleri burada. Başka dosyalar bunları okur, değiştirmez.
const AT = globalThis.AT = {};

// elde taşınan aletler: en = fırça genişliği (m), der = derinliği, eri = erişim, haz = hazne seviyeleri (kg), hf = seviye fiyatları
AT.ALET = {
  dis:    {ad:'Diş Fırçası',         f:0,   en:.34, der:.16, eri:2.6, haz:[1, 2, 3],       hf:[5, 12],       d:'Bütçe buna yetti. Her büyük iş küçük bir fırçayla başlar.'},
  tirnak: {ad:'Tırnak Fırçası',      f:5,   en:.46, der:.22, eri:2.8, haz:[1.5, 3, 5],     hf:[8, 18],       d:'Kıllar sert, sap yok. Diş fırçasından bir gömlek iyi.'},
  el:     {ad:'El Fırçası',          f:10,  en:.6,  der:.24, eri:3.1, haz:[2.5, 5, 8],        hf:[10, 25],      d:'Sonunda düzgün bir sap.'},
  ev:     {ad:'Ev Süpürgesi',        f:25,  en:.8,  der:.26, eri:3.9, haz:[5, 10, 18, 30],   hf:[30, 60, 110], d:'Dik durarak süpürmenin keyfi.'},
  genis:  {ad:'Geniş Süpürge',       f:75,  en:1.05,der:.3,  eri:4.6, haz:[6, 12, 24, 48],  hf:[50, 110, 220],d:'Tek geçişte iki kat şerit.'},
  ekstra: {ad:'Ekstra Geniş Süpürge',f:150, en:1.45,der:.34, eri:5.5, haz:[12, 24, 48, 96], hf:[90, 200, 420],d:'Bundan geniş süpürge yok: tek geçişte uzun şeritler.'}
};
AT.ALETLER = Object.keys(AT.ALET);

AT.EKIPMAN = {
  cekic:  {ad:'İnşa Aleti',        f:50,   d:'Yüzeye tesis kurar, taşır ve kaldırır. İki ya da Z ile eline al.'},
  lamba:  {ad:'Kask Lambası',      f:60,   d:'Stok fazlası lambadan geniş, beyaz ışık.'},
  jet:    {ad:'Sırt Roketi',       f:400,  d:'Havadayken zıplama tuşunu basılı tut. Yakıtı yerde dolar.'},
  gozluk: {ad:'Gece Görüşü',       f:350,  d:'N ile aç. Gece gündüze döner, biraz yeşil.'},
  bot:    {ad:'Ağırlık Botları',   f:250,  d:'Koşarken yerden kopmazsın; %15 daha hızlısın.'}
};

// yükseltmeler: sv = en çok seviye, f = seviye fiyatları, g = gereken (anahtar, seviye)
AT.SEKME = {hazne:'Hazneler', temizlik:'Temizlik', giysi:'Giysi', lojistik:'Lojistik', ekonomi:'Ekonomi'};
AT.YUK = {
  sikis:  {s:'hazne', ad:'Toz Sıkıştırıcı', f:[150, 400, 900], d:'Toplanan toz ezilir; her alete daha çok sığar.', e:'+%15 hazne, tüm aletler', i:'sik'},
  genis:  {s:'temizlik', ad:'Geniş Başlıklar', f:[40, 140, 400], d:'Daha geniş kıllar: her geçişte daha enli şerit.', e:'+%8 temizlik genişliği', i:'gen'},
  derin:  {s:'temizlik', ad:'Derin Başlıklar', f:[90, 220], d:'Yana doğru süpürürken daha çok alan kaplar.', e:'+%12 temizlik derinliği', g:['genis', 1], i:'der'},
  uzun:   {s:'temizlik', ad:'Uzun Erişim', f:[70, 160], d:'Teleskopik sapla daha uzaktaki toza uzan.', e:'+0,75 m erişim', g:['genis', 1], i:'uz'},
  guc:    {s:'temizlik', ad:'Güç Başlıkları', f:[1500], d:'Giysinin gücüyle dönen başlıklar: daha geniş, daha derin, daha uzak.', e:'+%25 genişlik ve derinlik', g:['derin', 2], i:'gu'},
  adim:   {s:'giysi', ad:'Servo Adım', f:[50, 120, 260, 500], d:'Ay çevresinde daha hızlı yürü.', e:'+%9 hareket hızı', i:'ad'},
  sicra:  {s:'giysi', ad:'Ay Sıçraması', f:[60, 150], d:'Dizlere yay takıldı.', e:'+%25 zıplama yüksekliği', g:['adim', 1], i:'zi'},
  yakit:  {s:'giysi', ad:'Roket Deposu', f:[200, 450], d:'Sırt roketi daha uzun yanar.', e:'+%50 yakıt', g:['sicra', 1], i:'ro'},
  aktar:  {s:'lojistik', ad:'Hızlı Aktarım', f:[30, 80, 180], d:'Toplayıcı ve paketleyici tozu daha hızlı çeker.', e:'-%30 boşaltma süresi', i:'ak'},
  kapsul: {s:'lojistik', ad:'Büyük Kapsül', f:[200, 500, 1200], d:'Her kapsüle daha çok toz sığar; bantlar daha az dolar.', e:'+5 kg kapsül', g:['aktar', 1], i:'ka'},
  bant:   {s:'lojistik', ad:'Bant Motoru', f:[300, 900], d:'Bütün bantlar hızlanır.', e:'+%30 bant hızı', g:['kapsul', 1], i:'ba'},
  robot:  {s:'lojistik', ad:'Robot Yazılımı', f:[400, 1200, 3000, 8000], d:'Bütün robotlar daha hızlı gezer ve temizler.', e:'+%20 robot hızı', g:['aktar', 2], i:'rb'},
  makine: {s:'lojistik', ad:'Seri Üretim', f:[800, 2500, 7000], d:'Basınç odaları ve presler hızlanır.', e:'+%25 üretim hızı', g:['robot', 1], i:'mk'},
  piyasa: {s:'ekonomi', ad:'Piyasa Sözleşmeleri', f:[120, 400, 1000, 4000], d:'Ay tozu için daha iyi sözleşmeler: fırlatılan her kilo için daha çok para.', e:'+%8 fırlatma kazancı', i:'pi'},
  tedarik:{s:'ekonomi', ad:'Tedarikçi Ağı', f:[250, 800], d:'Toptan anlaşma: bütün tesisler ve araçlar ucuzlar.', e:'-%5 tesis ve araç fiyatı', g:['piyasa', 1], i:'te'},
  bolge:  {s:'ekonomi', ad:'Bölge Ödülü', f:[200, 600, 1800], d:'Tamamen temizlenen her sektöre ikramiye.', e:'+15 $ sektör başına', g:['piyasa', 1], i:'bo'}
};
// her aletin haznesi de Hazneler sekmesinde durur
for(const k of AT.ALETLER){ const a = AT.ALET[k]; AT.YUK['h_' + k] = {s:'hazne', ad:a.ad + ' Haznesi', f:a.hf, d:'Aynı alet, daha büyük hazne. Anlık etki eder.', alet:k, i:'hz'}; }

// tesisler: en/boy taban (m), g = kW ihtiyacı, port = [tür, yerel x, yerel z] (i giriş, o çıkış)
AT.TESIS = {
  robot1: {ad:'Robot Süpürge Mk I', s:'hizmet', f:250, en:2.5, boy:2.2, yuk:1.8, port:[['o', 0, 1.5]], halka:2, hiz:2.4, gen:1.1, depo:14, d:'Çevresindeki 19 sektörü temizler, tozu yuvaya getirir. Yuva kapsülleri banda bırakır.'},
  robot2: {ad:'Robot Süpürge Mk II', s:'hizmet', f:900, en:3, boy:2.8, yuk:2.4, port:[['o', 0, 1.8]], halka:4, hiz:3.6, gen:1.9, depo:50, d:'Güneş panelli büyük kardeş: 61 sektöre yetişir, iki kat geniş süpürür.'},
  ahtap:  {ad:'A.H.T.A.P.', s:'hizmet', f:9000, en:5.1, boy:5.1, yuk:2.8, port:[], d:'Ay Hizmetleri Toz Alma Platformu. Altı koluyla bütün Ay\'ı gezer, hep en yakın kirli sektörü seçer. Tozu kapsülle Kapsül Yakalayıcı\'ya fırlatır; yakalayıcı yoksa haznesi dolunca bekler.'},
  yakala: {ad:'Kapsül Yakalayıcı', s:'hizmet', f:1500, en:5, boy:5, yuk:6, port:[['o', 0, 2.9]], d:'A.H.T.A.P. kapsüllerini havada yakalar, banda dizer.'},
  garaj:  {ad:'Garaj', s:'hizmet', f:200, en:8, boy:9, yuk:5, port:[], d:'Araç al, geliştir, geri çağır. Araç deposunu burada da boşaltabilirsin.'},
  bant:   {ad:'Konveyör Bandı', s:'lojistik', f:.5, en:.9, boy:.9, yuk:.9, port:[], d:'Kapsülleri taşır. Önce başlangıcı, sonra bitişi seç; tek parça en çok 40 m.'},
  paket:  {ad:'Paketleyici', s:'lojistik', f:100, en:2.8, boy:3, yuk:2.4, port:[['o', 0, 1.9]], d:'Haznendeki ya da aracındaki tozu kapsüllere doldurup banda koyar.'},
  birles: {ad:'Birleştirici', s:'lojistik', f:5, en:1.6, boy:1.6, yuk:.9, port:[['i', -1.1, 0], ['i', 1.1, 0], ['i', 0, -1.1], ['o', 0, 1.1]], d:'Üç bandı tek banda toplar.'},
  ayir:   {ad:'Ayırıcı', s:'lojistik', f:5, en:1.6, boy:1.6, yuk:.9, port:[['i', 0, -1.1], ['o', -1.1, 0], ['o', 1.1, 0], ['o', 0, 1.1]], d:'Gelen kapsülleri çıkışlara sırayla dağıtır.'},
  oda:    {ad:'Basınç Odası', s:'uretim', f:500, en:8.2, boy:5.2, yuk:5, port:[['i', -2.2, -3.1], ['o', 2.2, 3.1]], g:10, d:'Ay tozunu sıkıştırıp ay kumuna çevirir: her 12 saniyede 10 kg. Kum, tozun 3 katı fiyata satılır. 10 kW ister.'},
  pres:   {ad:'Taş Presi', s:'uretim', f:1000, en:9.2, boy:6.4, yuk:6.1, port:[['i', -2.8, -3.7], ['i', .6, -3.7], ['o', 2.4, 3.7]], g:18, d:'Toz ve kumu pişirir: her 6 saniyede 2 + 2 kilodan 4 kiloluk ay taşı bloğu. Taş, tozun 7 katı fiyata satılır. 18 kW ister.'},
  gunes1: {ad:'Panel (S)', s:'enerji', f:75, en:2.2, boy:1.8, yuk:1.8, port:[], kw:4, bat:0, d:'Tam güneşte 4 kW. 34 m içindeki makinelere kablosuz enerji verir. Gece çalışmaz.'},
  gunes2: {ad:'İkiz Panel (M)', s:'enerji', f:150, en:3, boy:2.4, yuk:2.4, port:[], kw:8, bat:3, d:'Tam güneşte 8 kW, gece için 3 kWh batarya.'},
  gunes3: {ad:'Güneş Takipçisi (L)', s:'enerji', f:300, en:3.9, boy:3.4, yuk:3.5, port:[], kw:16, bat:10, d:'Tam güneşte 16 kW; Güneş\'i takip etmek için döner. Gece için 10 kWh batarya.'},
  rampa:  {ad:'Rampa', s:'yapi', f:20, en:6, boy:9, yuk:2.4, port:[], d:'Araçla gaz, üstünden uçuş. Taklaya para verilir.'},
  lambad: {ad:'Işık Direği', s:'yapi', f:25, en:.8, boy:.8, yuk:5, port:[], d:'Gece çevresini aydınlatır.'},
  bayrak: {ad:'Bayrak', s:'yapi', f:10, en:.5, boy:.5, yuk:3, port:[], d:'Burası temiz.'}
};
AT.TSEK = {hizmet:'Hizmetler', lojistik:'Lojistik', uretim:'Üretim', enerji:'Enerji', yapi:'Yapılar'};
AT.KAT = {toz:1, kum:3, tas:7};                 // satış katsayıları
AT.MALAD = {toz:'Ay tozu', kum:'Ay kumu', tas:'Ay taşı'};

AT.ARAC = {
  itmeli: {ad:'İtmeli Süpürge', f:250,  en:1.32, der:.5, depo:100,  hiz:4.2, d:'Arkasından yürü: 1,32 m süpürge, 100 kg depo.'},
  binmeli:{ad:'Binmeli Süpürge',f:800,  en:2.0,  der:.7, depo:500,  hiz:8,   d:'Otur ve sür: iki yan fırça, 500 kg depo.'},
  ay:     {ad:'Ay Süpürgesi',   f:2500, en:2.8,  der:.8, depo:1200, hiz:9.5, d:'Kabinden sür: üç fırça 2,8 m\'lik şeridi 1.200 kg\'lık depoya süpürür.'},
  mega:   {ad:'Mega Vakum Gezgini',f:6000,en:4.0,der:1.1,depo:3000, hiz:10.5,d:'Altı tekerlek, iki hortum, 4 m\'lik vakum ağzı, 3.000 kg depo.'},
  minibus:{ad:'Ekip Minibüsü',  f:700,  en:0,    der:0,  depo:400,  hiz:13,  d:'Süpürmez ama hızlıdır. Yakınındayken el aletin 400 kg\'lık deposuna kendiliğinden boşalır.'}
};
AT.ARACLAR = Object.keys(AT.ARAC);
AT.AYUK = {
  firca: {ad:'Geniş Fırça',   f:[.25, .5, .9], e:'+%10 süpürme genişliği', no:['minibus']},
  depo:  {ad:'Büyük Depo',    f:[.2, .4, .7], e:'+%25 depo'},
  turbo: {ad:'Turbo Kiti',    f:[.3, .6], e:'Turboda %30 daha hızlı'},
  motor: {ad:'Güçlü Motor',   f:[.25, .5], e:'+%12 seyir hızı'},
  bosalt:{ad:'Hızlı Boşaltma',f:[.15, .3], e:'-%40 boşaltma süresi'},
  far:   {ad:'Projektör Farlar',f:[.12, .25], e:'Daha uzağı aydınlatan far'}
};

AT.SEKTOR_KG = 60;        // bir sektördeki toz
AT.SEKTOR_ODUL = 10;      // bir sektörü bitirme ödülü
AT.GUN = 900;             // bir Ay günü, saniye
AT.ISIN = 50;             // ışınlanma ücreti
AT.KILAVUZ = [
  ['Temizlik', 'Aletin ucu baktığın yere uzanır. Sol tuşu (telefonda SÜPÜR düğmesini) basılı tut ve bakışını gezdir. Hazne dolunca süpürge toz almaz. <b>L</b> ile fırçanın yönünü kilitleyebilirsin.'],
  ['Para', 'İstasyondaki turuncu Toplayıcı\'ya boşalt, düğmeye basıp fırlat. 1 kg toz 1 $ eder. Bir sektörü tamamen bitirince ikramiye gelir.'],
  ['Gelişme', 'Malzeme Duvarı alet ve ekipman satar. Yükseltmeler ekranı hazneleri, başlıkları, giysini ve sözleşmeleri geliştirir.'],
  ['Kapsül', '<b>Q</b> haznendeki tozu kapsüle koyar. Kapsülü <b>E</b> ile taşı; sol tuşla fırlat. İstasyonun duvarındaki girişe ya da bir banda atarsan satılır.'],
  ['İnşa', 'İnşa Aleti\'ni alınca <b>Z</b> inşa menüsünü açar. <b>R</b> ve tekerlek döndürür, <b>X</b> kaldırma modudur. Kaldırılan tesisin parası tam iade edilir.'],
  ['Otomasyon', 'Robotların ve paketleyicinin çıkışını bantla istasyonun duvar girişlerine bağla. Yola basınç odası ve pres koyarsan aynı toz çok daha pahalıya satılır. Makinelerin yanına güneş paneli koy.'],
  ['Araçlar', 'Garaj kur, araç al. <b>F</b> biner ve iner. Dolu aracı istasyona ya da garaja yanaştırıp <b>E</b> ile boşalt. Havada W ve S ile takla atarsan ikramiye alırsın.'],
  ['Bütün Ay', 'Harita (<b>M</b>) temizlenen sektörleri yeşil gösterir. Dört istasyon vardır; birine bir kez gidince oraya ışınlanabilirsin. Ay\'ın tamamını A.H.T.A.P. robotları ile bitirirsin.']
];
