'use strict';
/* Fener Filosu - sayılar, haritalar, görevler ve kayıt. */
const $ = id => document.getElementById(id), M = MOTOR, {C, hex} = M;
const rnd = (a, b) => a + Math.random() * (b - a), kis = (v, a, b) => v < a ? a : v > b ? b : v, uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), sec = a => a[Math.random() * a.length | 0];
const aciF = (a, b) => { let d = (b - a) % 6.28318; if(d > Math.PI) d -= 6.28318; if(d < -Math.PI) d += 6.28318; return d; };
const don = (a, b, h) => a + kis(aciF(a, b), -h, h), say = n => Math.round(n).toLocaleString('tr');

const GEMILER = [
  {m: 0, ad: 'Kırlangıç', bil: 'Her pilotun ilk gemisi. Hafif gövdeli, az yuvalı ama çevik.', fiyat: 0, can: 4000, hiz: 30, laz: 3, jen: 3, mod: 1, kargo: 100, r: 3.4, namlu: [[1.23, 2], [-1.23, 2]]},
  {m: 3, ad: 'Orak', bil: 'Öne kıvrılan kanatlarıyla hızlı avcı. İlk büyük adım.', fiyat: 30000, can: 9000, hiz: 31, laz: 6, jen: 6, mod: 2, kargo: 200, r: 4.2, namlu: [[2.4, 3], [-2.4, 3]]},
  {m: 1, ad: 'Şahin', bil: 'Ağır silahlı dövüş gemisi. Dikenli avına hazırdır.', fiyat: 150000, sv: 4, can: 18000, hiz: 29, laz: 9, jen: 8, mod: 3, kargo: 350, r: 4.4, namlu: [[2.5, 2.6], [-2.5, 2.6], [.6, 4], [-.6, 4]]},
  {m: 4, ad: 'Yaba', bil: 'Üç dişli gövde, geniş omuz. Lord avcılarının tercihi.', fiyat: 420000, sv: 7, can: 32000, hiz: 28, laz: 12, jen: 10, mod: 4, kargo: 500, r: 5, namlu: [[2.3, 3], [-2.3, 3], [3.5, 4.6], [-3.5, 4.6]]},
  {m: 5, ad: 'Hale', bil: 'Gövdesini saran kırık halka, kalkan jeneratörlerini besler.', kehribar: 4000, sv: 9, can: 60000, hiz: 29, laz: 15, jen: 14, mod: 5, kargo: 700, r: 5.2, namlu: [[1.7, 3.4], [-1.7, 3.4], [4.2, 3], [-4.2, 3]]},
  {m: 2, ad: 'Albatros', bil: 'Filonun en büyüğü. Yirmi lazer, on beş jeneratör taşır.', kehribar: 9000, sv: 12, can: 110000, hiz: 26, laz: 20, jen: 15, mod: 6, kargo: 1000, r: 6.2, namlu: [[4.2, 2.2], [-4.2, 2.2], [1.1, 5], [-1.1, 5]]}];
const BOYALAR = [{ad: 'Fabrika', k: 0}, {ad: 'Gökmavi', k: 250}, {ad: 'Altın varak', k: 900}, {ad: 'Mor gece', k: 400}, {ad: 'Yosun', k: 250}, {ad: 'Kızıl is', k: 600}];
const ESYA = {
  l1: {tur: 'laz', ad: 'Lazer L-1', kad: 1, g: 60, fiyat: 4000}, l2: {tur: 'laz', ad: 'Lazer L-2', kad: 2, g: 110, fiyat: 22000, sv: 3}, l3: {tur: 'laz', ad: 'Lazer L-3', kad: 3, g: 180, fiyat: 90000, sv: 7}, l4: {tur: 'laz', ad: 'Fener Lazeri', kad: 4, g: 260, muhur: 350, sv: 9},
  k1: {tur: 'jen', ad: 'Kalkan K-1', kad: 1, kal: 1000, fiyat: 3000}, k2: {tur: 'jen', ad: 'Kalkan K-2', kad: 2, kal: 3000, fiyat: 18000, sv: 3}, k3: {tur: 'jen', ad: 'Kalkan K-3', kad: 3, kal: 7000, fiyat: 75000, sv: 7},
  h1: {tur: 'jen', ad: 'İtici H-1', kad: 1, hiz: .5, fiyat: 2500}, h2: {tur: 'jen', ad: 'İtici H-2', kad: 2, hiz: .9, fiyat: 15000, sv: 4},
  mh: {tur: 'mod', ad: 'Odak merceği', kad: 2, o: 'hasar', y: .08, fiyat: 40000, sv: 3}, mg: {tur: 'mod', ad: 'Gövde kaburgası', kad: 2, o: 'can', y: .12, fiyat: 30000, sv: 2}, mk: {tur: 'mod', ad: 'Kalkan bobini', kad: 2, o: 'kalkan', y: .12, fiyat: 30000, sv: 2}, mz: {tur: 'mod', ad: 'Uzun namlu', kad: 2, o: 'menzil', y: .08, fiyat: 35000, sv: 4}, mp: {tur: 'mod', ad: 'Ganimet kancası', kad: 3, o: 'kazanc', y: .1, fiyat: 60000, sv: 5}, mf: {tur: 'mod', ad: 'Komutan çekirdeği', kad: 4, o: 'hasar', y: .16, muhur: 250, sv: 6}};
const OZN = {hasar: 'lazer hasarı', can: 'gövde', kalkan: 'kalkan', menzil: 'menzil', kazanc: 'kazanç'};
const DRONF = [300, 600, 1200, 2000, 3200, 4800, 6500, 8500];
const CEP = {
  x1: {ad: 'Kızıl demet', kis: '×1', c: 1, r: C(5, .55, .25), css: '#ff6a4a', bil: 'Sınırsız standart cephane'}, x2: {ad: 'Kehribar demet', kis: '×2', c: 2, r: C(5, 2.3, .4), css: '#ffb84d', fiyat: 400, bil: 'İki kat hasar'}, x3: {ad: 'Yeşil demet', kis: '×3', c: 3, r: C(.7, 4.6, 1.1), css: '#5cf08a', fiyat: 1500, sv: 3, bil: 'Üç kat hasar'}, x4: {ad: 'Ak demet', kis: '×4', c: 4, r: C(4, 4.2, 5), css: '#eef3ff', kehribar: 12, sv: 6, bil: 'Dört kat hasar'}, em: {ad: 'Emici demet', kis: 'EM', c: 1.2, em: .7, r: C(.4, 1.7, 5), css: '#5aa8ff', kehribar: 8, sv: 4, bil: 'Vurduğunun %70\'ini kalkanına katar'}};
const ROKET = {r1: {ad: 'Kıvılcım roketi', g: 1000, fiyat: 1500, bil: '1.000 hasar'}, r2: {ad: 'Köz roketi', g: 4000, fiyat: 6000, sv: 4, bil: '4.000 hasar'}, r3: {ad: 'Çoban roketi', g: 11000, alan: 12, kehribar: 25, sv: 7, bil: '11.000 hasar, çevresini de vurur'}};
const YET = {onar: {ad: 'Anında tamir', sure: 30}, kubbe: {ad: 'Mutlak kalkan', sure: 45}, sis: {ad: 'Sis perdesi', sure: 40}, itici: {ad: 'İtici patlaması', sure: 22}};
const CUBUK = ['x1', 'x2', 'x3', 'x4', 'em', 'roket', 'onar', 'kubbe', 'sis', 'itici'];
const TUR = {
  sonda: {ad: 'Sonda', can: 800, has: 45, hiz: 11, r: 2.6, b: 1, kr: 400, xp: 400, ke: 2, sn: 1, cv: {demir: 4}, renk: C(5, .6, .3), say: 2}, kiskac: {ad: 'Kıskaç', can: 2400, has: 110, hiz: 14, r: 4, b: 1.05, kr: 1000, xp: 900, ke: 4, sn: 2, cv: {demir: 8}, renk: C(1, 4.4, 1), say: 2},
  delici: {ad: 'Delici', can: 7000, has: 300, hiz: 17, r: 3.6, b: 1.15, kr: 2800, xp: 2200, ke: 9, sn: 5, cv: {demir: 10, kobalt: 4}, sal: 1, renk: C(.5, 2, 5), say: 2}, dikenli: {ad: 'Dikenli', can: 18000, has: 700, hiz: 9, r: 4.4, b: 1.2, kr: 7000, xp: 5000, ke: 20, sn: 10, cv: {kobalt: 12}, sal: 1, renk: C(5, 2, .4), say: 4},
  burc: {ad: 'Burç', can: 45000, has: 1500, hiz: 6, r: 7, b: 1.1, kr: 15000, xp: 11000, ke: 42, sn: 20, cv: {kobalt: 16, safir: 5}, sal: 1, renk: C(.5, 2, 5), say: 4}, golge: {ad: 'Gölge', can: 90000, has: 2800, hiz: 18, r: 7.4, b: 1, kr: 32000, xp: 22000, ke: 85, sn: 40, cv: {safir: 14}, sal: 1, renk: C(3.4, .7, 5), say: 4},
  korsan: {ad: 'Korsan', hiz: 20, r: 4, b: 1.05, sal: 1, renk: C(5, .5, .3), say: 2}, kamikaze: {ad: 'Kamikaze', hiz: 25, r: 2.2, b: 1.1, sal: 1, renk: C(5, .4, .3), say: 0}, karakol: {ad: 'Korsan Karakolu', hiz: 0, r: 19, b: 1.15, sal: 1, renk: C(5, 1.2, .3), say: 5}, komutan: {ad: 'Kızıl Komutan', hiz: 15, r: 10, b: 1.15, sal: 1, renk: C(5, .4, .25), say: 6}};
const CEVHER = {demir: {ad: 'Demir tozu', f: 12, css: '#c9a58a'}, kobalt: {ad: 'Kobalt', f: 55, css: '#6fa8ff'}, safir: {ad: 'Safir', f: 190, css: '#7ff0e0'}};
const EN = 640, BOY = 420;
// t: gökyüzü teması, gec: geçitler [x, z, hedef], yar: yaratık sayıları, x/y: yıldız haritasındaki yeri
const HARITA = [
  {ad: 'Liman', kod: 'L-1', sv: 1, t: 0, us: [-210, 110], gec: [[270, -160, 1]], yar: {sonda: 18, kiskac: 5}, lord: 'sonda', kut: 10, x: 10, y: 66, ek: {gok: ['#0b3c4c', '#7a3a34', '#ffce94'], yer: [-60, -120, -70], r: 66}},
  {ad: 'Mercan Geçidi', kod: 'M-2', sv: 1, t: 0, gec: [[-270, 160, 0], [270, -150, 2], [250, 160, 3]], yar: {sonda: 8, kiskac: 14, delici: 3}, lord: 'kiskac', kut: 11, x: 29, y: 42, ek: {gok: ['#3a1230', '#c4472f', '#ffc07a'], t: 8.7, gr: ['#4a1a1c', '#c2552f', '#f0b27a'], atm: C(1.4, .55, .28), yer: [60, -118, -40], r: 60, kaya: '#6b4d45'}},
  {ad: 'Buz Yarığı', kod: 'B-3', sv: 3, t: 1, gec: [[-270, 150, 1], [270, 0, 4]], yar: {kiskac: 9, delici: 14}, lord: 'delici', kut: 11, x: 52, y: 20},
  {ad: 'Kor Ocağı', kod: 'K-4', sv: 5, t: 2, gec: [[-270, -150, 1], [270, 60, 4]], yar: {delici: 8, dikenli: 13}, lord: 'dikenli', kut: 11, x: 50, y: 74},
  {ad: 'Mor Girdap', kod: 'G-5', sv: 8, t: 1, gec: [[-270, -130, 2], [-270, 140, 3], [270, 0, 5]], yar: {dikenli: 9, burc: 10}, lord: 'burc', kut: 12, x: 72, y: 44, ek: {gok: ['#1b0f3d', '#7a35c4', '#ffb3e6'], t: 17.3, gun: ['#f0d4ff', 2.4, [-.5, .5, .3]], dolgu: ['#4f8dff', 1.2], gr: ['#3a2370', '#b06ad8', '#ffc4ec'], atm: C(1, .5, 1.6), yer: [40, -115, -62], r: 58, kaya: '#5d5378'}},
  {ad: 'Kara Göl', kod: 'S-6', sv: 11, t: 2, gec: [[-270, 0, 4]], yar: {burc: 8, golge: 11}, lord: 'golge', kut: 13, x: 90, y: 66, ek: {gok: ['#04070f', '#0f3a52', '#8fd6e8'], t: 29.4, gun: ['#bfe6ff', 2.2, [.5, .45, -.4]], dolgu: ['#ff7a4a', .9], gez: 'buz', gr: ['#0c1622', '#24445c', '#7fb0c4'], atm: C(.3, 1, 1.4), yer: [-52, -112, -48], r: 62, kaya: '#4a5560', halka: 1}}];
const ESIK = n => Math.round(2000 * (n - 1) ** 2.3), seviye = () => { let n = 1; while(n < 30 && S.xp >= ESIK(n + 1)) n++; return n; };
const GOREV = [
  {ad: '3 Sonda yok et', t: 'yok', k: 'sonda', n: 3, kr: 3000, ke: 40, cep: {x2: 200}}, {ad: '3 kargo kutusu topla', t: 'kutu', n: 3, kr: 3000, ke: 60}, {ad: 'Lazer ya da kalkan tak', t: 'tak', n: 1, kr: 4000, ke: 40},
  {ad: '4 Kıskaç yok et', t: 'yok', k: 'kiskac', n: 4, kr: 8000, ke: 80, cep: {x2: 300}}, {ad: 'Yeni bir gemi al', t: 'gemi', n: 1, kr: 8000, ke: 120, cep: {r1: 10}}, {ad: 'Mercan Geçidi\'ne atla', t: 'git', k: 1, n: 1, kr: 5000, ke: 60},
  {ad: '10 Kıskaç yok et', t: 'yok', k: 'kiskac', n: 10, kr: 15000, ke: 120, cep: {x3: 200}}, {ad: 'Bir korsan baskınına katıl', t: 'etk', n: 1, kr: 25000, ke: 200}, {ad: 'İlk dronunu al', t: 'dron', n: 1, kr: 15000, ke: 150}, {ad: '8 Delici yok et', t: 'yok', k: 'delici', n: 8, kr: 35000, ke: 200, cep: {x3: 400}},
  {ad: 'Bir Lord yok et', t: 'lord', n: 1, kr: 40000, ke: 300, cep: {r2: 10}}, {ad: '10 Dikenli yok et', t: 'yok', k: 'dikenli', n: 10, kr: 80000, ke: 350, cep: {x4: 300}}, {ad: '3 korsan baskını tamamla', t: 'etk', n: 3, kr: 120000, ke: 500}, {ad: '10 Burç yok et', t: 'yok', k: 'burc', n: 10, kr: 180000, ke: 600, cep: {r3: 10}}, {ad: '10 Gölge yok et', t: 'yok', k: 'golge', n: 10, kr: 350000, ke: 1200}, {ad: '5 Lord yok et', t: 'lord', n: 5, kr: 400000, ke: 1500}];
const PILOTAD = ['Poyraz', 'Gece Kuşu', 'Demirkan', 'Yakamoz', 'Tuna', 'Kartal61', 'Mavi Ay', 'Zıpkın', 'Çakmak', 'Umay', 'Sarp', 'Kuzgun', 'Lodos', 'Alaz', 'Pusula', 'Bora35', 'Tayfun', 'Ferman', 'Asena', 'Ufuk'], KLAN = ['KOR', 'AY', 'TUNÇ', 'RZG', 'ÇPA', ''];

/* ---------- kayıt ---------- */
const donKur = () => ({laz: [], jen: [], mod: [], dro: []}), ILKD = () => ({laz: ['l1', 'l1'], jen: ['k1'], mod: [], dro: []});
const ILK = () => ({v: 2, kredi: 5000, kehribar: 50, muhur: 0, san: 0, xp: 0, gemi: 0, gemiler: [0], boya: {}, boyalar: [0], inv: {l1: 2, k1: 1}, don: {0: [ILKD(), ILKD()]}, cf: 0, dron: 0, cep: {x2: 150, x3: 0, x4: 0, em: 0, r1: 10, r2: 0, r3: 0}, sec: 'x1', rok: 'r1', harita: 0, gor: 0, gi: 0, kargo: {demir: 0, kobalt: 0, safir: 0}, cila: 0, ist: {yok: 0, olum: 0, etk: 0, kutu: 0, sure: 0, lord: 0, hasar: 0, tur: {}}, filo: 1, ipucu: 0, pad: '', ekip: '', yt: {h: 0, c: 0, k: 0, g: 0, x: 0}, gun: {g: 0, i: [0, 0, 0]}, haf: {h: 0, i: [0, 0, 0]}, ayar: {ses: .7, muzik: .5, kalite: -1, sayi: 1, ag: 1}});
let S = ILK(); const anahtar = () => 'fenerFilosu.save.' + HESAP.ukey(HESAP.current());
let sonKayit = '';
function yukle(){ try{ sonKayit = localStorage.getItem(anahtar()) || ''; const d = JSON.parse(sonKayit || 'null'), i = ILK(); if(d && d.v === 2) S = {...i, ...d, cep: {...i.cep, ...d.cep}, kargo: {...i.kargo, ...d.kargo}, ist: {...i.ist, ...d.ist}, yt: {...i.yt, ...d.yt}, ayar: {...i.ayar, ...d.ayar}}; else if(d && d.v === 1){ S.kredi += Math.max(0, Math.round(+d.isik || 0)) * 3 + Math.max(0, +d.kredi || 0); S.kehribar += Math.max(0, +d.kehribar || 0); }   // eski kayda eklenmiş ödül de taşınır
  }catch(e){} if(!S.pad) S.pad = 'Pilot' + (1000 + Math.random() * 9000 | 0); }
// Oyun açıkken kayda dışarıdan para eklenebilir (kredi, kehribar ya da mühür ödülü, ödül kodu, başka sekme). Üstüne yazmadan önce aradaki fark alınır.
function kaydet(){ try{
  const y = localStorage.getItem(anahtar()); if(sonKayit && y && y !== sonKayit){ const a = JSON.parse(sonKayit), b = JSON.parse(y); for(const k of ['kredi', 'kehribar', 'muhur']){ const f = (+b[k] || 0) - (+a[k] || 0); if(f) S[k] = Math.max(0, S[k] + f); } }
  sonKayit = JSON.stringify(S); localStorage.setItem(anahtar(), sonKayit); }catch(e){} }

/* ---------- yetenek ve rütbe ---------- */
const YTN = {h: ['Nişancı', 'Lazer hasarı', 2], c: ['Zırhçı', 'Gövde', 2], k: ['Kalkancı', 'Kalkan', 2], g: ['Tüccar', 'Avdan gelen kredi', 2], x: ['Gözlemci', 'Kazanılan tecrübe', 3]};
const ytBos = () => SV() - 1 - Object.values(S.yt).reduce((a, b) => a + b, 0);
const RUTBE = [[0, 'Çaylak'], [100, 'Pilot'], [500, 'Kıdemli pilot'], [2000, 'Kaptan'], [6000, 'Filo kaptanı'], [15000, 'Komodor'], [40000, 'Amiral']], rutbe = () => RUTBE.filter(r => S.san >= r[0]).pop(), rutbeS = () => RUTBE.find(r => S.san < r[0]);

/* ---------- donanım hesabı ---------- */
const donan = (g = S.gemi, c = S.cf) => (S.don[g] || (S.don[g] = [donKur(), donKur()]))[c];
function istat(g = S.gemi, c = S.cf){ const b = GEMILER[g], d = donan(g, c), o = {laz: 0, hasar: 0, kalkan: 0, hiz: b.hiz, can: b.can, menzil: 36, kazanc: 1, kargo: b.kargo}, y = S.yt, k = {hasar: 1 + .02 * y.h, can: 1 + .02 * y.c, kalkan: 1 + .02 * y.k, menzil: 1, kazanc: 1 + .02 * y.g};
  for(const id of d.mod) if(id) k[ESYA[id].o] += ESYA[id].y;
  for(const id of [...d.laz, ...d.jen, ...d.dro]) if(id){ const e = ESYA[id]; if(e.g){ o.laz++; o.hasar += e.g; } o.kalkan += e.kal || 0; o.hiz += e.hiz || 0; }
  o.hasar *= k.hasar * (S.cila > 0 && g === S.gemi ? 1.15 : 1); o.can *= k.can; o.kalkan *= k.kalkan; o.menzil *= k.menzil; o.kazanc = k.kazanc; return o; }
