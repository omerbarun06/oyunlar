// Çukur Ağzı: oyunun kuralları. Çizimden ve dokunuştan bağımsızdır; tarayıcıda KURAL, denge botunda Node modülü olarak çalışır.
// Her bölüm bir çukur: daire biçimli "lob"ların birleşimi. İçindeki deliklerden yaratık sürüleri çıkar, dışa doğru yürür;
// çukurun kenarını aşan her yaratık can götürür. Kuleler savaştan önce kenarın dışına ya da çukurdaki adaların üstüne kurulur.
(function(kok){
'use strict';
const TAM = Math.PI * 2;

/* ---------------- haritalar ---------------- */
// lob: [x, y, r]; ada: çukurun ortasında yükselen düzlük [x, y, r]; delik: [x, y]
const halka = (n, r, x = 0, y = 0, a0 = 0) => Array.from({length: n}, (_, i) => [x + Math.cos(a0 + i / n * TAM) * r, y + Math.sin(a0 + i / n * TAM) * r]);
const HARITA = [
  {lob: [[0, 0, 55]], ada: [], delik: [[0, 0]]},
  {lob: [[-30, 0, 46], [30, 0, 46]], ada: [], delik: [[-30, 0], [30, 0]]},
  {lob: [[0, 0, 70]], ada: [], delik: [[0, -26], [-23, 14], [23, 14]]},
  {lob: [[-54, 0, 52], [54, 0, 52]], ada: [], delik: [[-54, 0], [54, 0], [0, 0]]},
  {lob: [[0, -38, 46], [-33, 19, 46], [33, 19, 46]], ada: [], delik: [[0, -38], [-33, 19], [33, 19]]},
  {lob: [[0, 0, 82]], ada: [[0, 0, 28]], delik: halka(5, 40, 0, 0, -Math.PI / 2)},
  {lob: [[-72, 0, 44], [0, 0, 50], [72, 0, 44]], ada: [], delik: [[-72, 0], [0, -18], [0, 18], [72, 0]]},
  {lob: [[-42, -42, 44], [42, -42, 44], [-42, 42, 44], [42, 42, 44], [0, 0, 34]], ada: [], delik: [[-42, -42], [42, -42], [-42, 42], [42, 42], [0, 0]]},
  {lob: [[0, 0, 96]], ada: [[0, 0, 36]], delik: halka(7, 48, 0, 0, -Math.PI / 2)},
  {lob: [[-62, 0, 60], [62, 0, 60]], ada: [[-62, 0, 20], [62, 0, 20]], delik: [...halka(3, 29, -62, 0, Math.PI), ...halka(3, 29, 62, 0)]},
  {lob: [[0, 0, 42], ...halka(5, 66, 0, 0, -Math.PI / 2).map(([x, y]) => [x, y, 42])], ada: [], delik: [[0, 0], ...halka(5, 66, 0, 0, -Math.PI / 2)]},
  {lob: [[0, 0, 108]], ada: [[0, 0, 42]], delik: halka(8, 54, 0, 0, -Math.PI / 2), zor: .72}
];
const SON = HARITA.length;

function icerde(h, x, y){ for(const [a, b, r] of h.lob) if((x - a) ** 2 + (y - b) ** 2 < r * r) return true; return false; }
function adada(h, x, y, pay = 0){ for(const [a, b, r] of h.ada) if((x - a) ** 2 + (y - b) ** 2 < (r - pay) ** 2) return true; return false; }
// kenara uzaklık (dışarıda pozitif)
function kenarUzak(h, x, y){ let m = Infinity; for(const [a, b, r] of h.lob) m = Math.min(m, Math.hypot(x - a, y - b) - r); return m; }
function sinirlar(h){
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for(const [a, b, r] of h.lob){ x0 = Math.min(x0, a - r); y0 = Math.min(y0, b - r); x1 = Math.max(x1, a + r); y1 = Math.max(y1, b + r); }
  return {x0, y0, x1, y1};
}
const KURMA_EN = 3, KURMA_UZAK = 15, ARA = 8;   // kule kenarın 3-15 birim dışına, birbirine 8 birimden yakın olmadan
function kurulabilir(h, x, y, yer, haric){
  const adaUstu = adada(h, x, y, 3);
  if(!adaUstu){ const d = kenarUzak(h, x, y); if(d < KURMA_EN || d > KURMA_UZAK) return false; }
  for(let i = 0; i < yer.length; i++){ if(i === haric) continue; const k = yer[i]; if((k[1] - x) ** 2 + (k[2] - y) ** 2 < ARA * ARA) return false; }
  return true;
}
// kuleleri kenar boyunca eşit aralıkla dizer
function otoYerlestir(h, tipler){
  const aday = [];
  for(const [a, b, r] of h.lob){ const n = Math.ceil(TAM * r / 4); for(let i = 0; i < n; i++){ const t = i / n * TAM, x = a + Math.cos(t) * (r + 7), y = b + Math.sin(t) * (r + 7); if(kurulabilir(h, x, y, [])) aday.push([x, y]); } }
  for(const [a, b, r] of h.ada){ const n = Math.ceil(TAM * r / 4); for(let i = 0; i < n; i++){ const t = i / n * TAM; aday.push([a + Math.cos(t) * (r - 6), b + Math.sin(t) * (r - 6)]); } }
  const yer = [];
  if(!aday.length) return yer;
  const ilk = aday[0];
  for(const tip of tipler){
    // kalan boşluğun ortası: en yakın kuleye en uzak aday
    let iyi = null, id = -Infinity;
    for(const p of aday){
      let m = Infinity; for(const k of yer) m = Math.min(m, (k[1] - p[0]) ** 2 + (k[2] - p[1]) ** 2);
      if(!yer.length) m = -((p[0] - ilk[0]) ** 2 + (p[1] - ilk[1]) ** 2);
      if(m > id && kurulabilir(h, p[0], p[1], yer)){ id = m; iyi = p; }
    }
    if(!iyi) break; yer.push([tip, iyi[0], iyi[1]]);
  }
  return yer;
}

/* ---------------- yaratıklar ---------------- */
const DUSMAN = {
  curuk:     {ad: 'Çürük',      can: 4,   hiz: 6,   zirh: 0,   odul: 1,   vurus: 1,  boy: 3.2},
  segirtgen: {ad: 'Seğirtgen',  can: 2,   hiz: 11,  zirh: 0,   odul: 1,   vurus: 1,  boy: 2.8},
  kemikci:   {ad: 'Kemikçi',    can: 11,  hiz: 5,   zirh: 1.5, odul: 3,   vurus: 2,  boy: 3.8},
  hantal:    {ad: 'Hantal',     can: 34,  hiz: 3.6, zirh: 0,   odul: 7,   vurus: 4,  boy: 5.6},
  bey:       {ad: 'Çukur Beyi', can: 700, hiz: 2.6, zirh: 3,   odul: 150, vurus: 25, boy: 10}
};
const DUSMANLAR = Object.keys(DUSMAN);
const toplamSayi = L => Math.round(170 * Math.pow(1.27, L - 1));
const canCarpan = L => Math.pow(1.56, L - 1);
const odulCarpan = L => Math.pow(1.30, L - 1);
function bolumListe(L){
  const n = Math.round(toplamSayi(L) * (HARITA[L - 1].zor || 1)), l = {};
  l.segirtgen = L >= 2 ? Math.round(n * .16) : 0;
  l.hantal = L >= 3 ? Math.round(n * .035) : 0;
  l.kemikci = L >= 5 ? Math.round(n * .12) : 0;
  l.bey = L >= 4 ? Math.floor(L / 4) : 0;
  l.curuk = n - l.segirtgen - l.hantal - l.kemikci;
  return l;
}

/* ---------------- kuleler ---------------- */
const KULE = {
  tufek:   {ad: 'Tüfek',   hasar: 2,  hiz: 3,   menzil: 30,  not: 'Hızlı atar, tek hedef'},
  alev:    {ad: 'Alev',    hasar: 7,  hiz: 0,   menzil: 18,  koni: .55, not: 'Önündeki kalabalığı yakar'},
  simsek:  {ad: 'Şimşek',  hasar: 5,  hiz: 1,   menzil: 32,  zincir: 4, not: 'Yaratıktan yaratığa sıçrar'},
  havan:   {ad: 'Havan',   hasar: 12, hiz: .4,  menzil: 85,  alan: 9, not: 'Uzağa, geniş alana'},
  nisanci: {ad: 'Nişancı', hasar: 26, hiz: .5,  menzil: 150, delme: 3, not: 'Çok uzaktan, sıradakileri deler'},
  zehir:   {ad: 'Zehir',   hasar: 3,  hiz: .45, menzil: 46,  bulut: 8, sure: 5, not: 'Zehirli bulut bırakır'}
};
const KULELER = Object.keys(KULE);

/* ---------------- beceri ağacı ---------------- */
// her düğüm: ad, not, en (en üst seviye), fiyat, artış, ebeveyn, konum (x, y: ağaç ekranında)
const AGAC = {};
const dugum = (id, o) => { AGAC[id] = Object.assign({artis: 1.6, en: 1}, o, {id}); };
dugum('tokmak', {ad: 'Tokmak', not: 'Tıkladığın yere vuruş hasarı +%60', en: 30, fiyat: 4, artis: 1.45, x: 0, y: 0});
dugum('can', {ad: 'Kalın kenar', not: 'Can +10', en: 30, fiyat: 8, artis: 1.5, ebeveyn: 'tokmak', x: -1, y: 1});
dugum('kazanc', {ad: 'Mühürdar', not: 'Mühür kazancı +%12', en: 25, fiyat: 12, artis: 1.55, ebeveyn: 'tokmak', x: 1, y: 1});
dugum('tokAlan', {ad: 'Geniş tokmak', not: 'Vuruş alanı +%12', en: 8, fiyat: 20, artis: 1.7, ebeveyn: 'tokmak', x: -1, y: -1});
dugum('tokHiz', {ad: 'Çevik bilek', not: 'Vuruş sıklığı +%10', en: 8, fiyat: 25, artis: 1.7, ebeveyn: 'tokmak', x: 1, y: -1});
dugum('oto', {ad: 'Kendi vuran tokmak', not: 'Tokmak kendiliğinden en kalabalık yere vurur, her seviye %20', en: 5, fiyat: 300, artis: 2.2, ebeveyn: 'tokHiz', x: 2, y: -2});
dugum('gokdasi', {ad: 'Göktaşı', not: 'Yetenek: seçtiğin yere büyük vuruş. Seviye hasarı artırır', en: 6, fiyat: 120, artis: 2, ebeveyn: 'tokAlan', x: -2, y: -2});
dugum('kiragi', {ad: 'Kırağı', not: 'Yetenek: bütün yaratıklar yavaşlar. Seviye süreyi uzatır', en: 5, fiyat: 600, artis: 2, ebeveyn: 'can', x: -2, y: 2});
dugum('onarim', {ad: 'Taşçılar', not: 'Yetenek: canın %25\'ini geri getirir. Seviye bekleme süresini kısaltır', en: 4, fiyat: 2000, artis: 2.2, ebeveyn: 'kazanc', x: 2, y: 2});
// kule dalları: altı yöne açılır
const DAL = {tufek: [0, -1, 3], alev: [-1, -.5, 40], simsek: [1, -.5, 160], havan: [-1, .5, 600], nisanci: [1, .5, 2000], zehir: [0, 1, 6000]};
const OZEL = {tufek: 'Her atış +1 hedef', alev: 'Alev daha uzağa ve geniş', simsek: 'Zincir +1', havan: 'Patlama alanı +%15', nisanci: 'Delme +1', zehir: 'Bulut +1 sn, +%10 büyük'};
for(const t of KULELER){
  const [dx, dy, f] = DAL[t], ad = KULE[t].ad, X = s => Math.round(dx * s * 1.4), Y = s => Math.round(dy * s * 2);
  const kok_ = t === 'tufek' ? 'tokmak' : t === 'alev' || t === 'havan' ? 'tokAlan' : t === 'simsek' || t === 'nisanci' ? 'tokHiz' : 'can';
  dugum(t + 'Sayi', {ad: ad, not: `+1 ${ad.toLocaleLowerCase('tr')} kulesi`, en: 4, fiyat: f, artis: 2.6, ebeveyn: kok_, x: X(3), y: Y(1.5)});
  dugum(t + 'Hasar', {ad: ad + ' hasarı', not: 'Hasar +%35', en: 40, fiyat: f * .5, artis: 1.42, ebeveyn: t + 'Sayi', x: X(4) - dy, y: Y(2) + dx});
  dugum(t + 'Hiz', {ad: ad + ' hızı', not: t === 'alev' ? 'Yakma +%12' : 'Atış sıklığı +%12', en: 8, fiyat: f * .8, artis: 1.7, ebeveyn: t + 'Sayi', x: X(4) + dy, y: Y(2) - dx});
  dugum(t + 'Menzil', {ad: ad + ' menzili', not: 'Menzil +%10', en: 4, fiyat: f * 1.5, artis: 2, ebeveyn: t + 'Hasar', x: X(5) - dy, y: Y(2.5) + dx});
  dugum(t + 'Ozel', {ad: ad + ': ustalık', not: OZEL[t], en: 3, fiyat: f * 4, artis: 3, ebeveyn: t + 'Hiz', x: X(5) + dy, y: Y(2.5) - dx});
}
AGAC.tufekSayi.bedava = 2;   // tüfek ağaçtan önce iki tane gelir
const dugumFiyat = (id, sv) => Math.round(AGAC[id].fiyat * Math.pow(AGAC[id].artis, sv));
const sv = (agac, id) => Math.max(0, Math.min(AGAC[id].en, (agac && agac[id]) | 0));
function acilabilir(agac, id){ const e = AGAC[id].ebeveyn; return !e || sv(agac, e) > 0; }
function kuleSayi(agac, t){ return sv(agac, t + 'Sayi') + (AGAC[t + 'Sayi'].bedava || 0); }
function canEn(agac){ return 30 + 10 * sv(agac, 'can'); }

function kuleDeger(agac, t){
  const d = KULE[t];
  return {hasar: d.hasar * (1 + .35 * sv(agac, t + 'Hasar')), hiz: d.hiz * (1 + .12 * sv(agac, t + 'Hiz')),
    yakma: t === 'alev' ? 1 + .12 * sv(agac, t + 'Hiz') : 1,
    menzil: d.menzil * (1 + .1 * sv(agac, t + 'Menzil')) * (t === 'alev' ? 1 + .12 * sv(agac, 'alevOzel') : 1),
    koni: (d.koni || 0) * (1 + .15 * sv(agac, 'alevOzel')), zincir: (d.zincir || 0) + sv(agac, 'simsekOzel'),
    alan: (d.alan || 0) * (1 + .15 * sv(agac, 'havanOzel')), delme: (d.delme || 0) + sv(agac, 'nisanciOzel'),
    bulut: (d.bulut || 0) * (1 + .1 * sv(agac, 'zehirOzel')), sure: (d.sure || 0) + sv(agac, 'zehirOzel'),
    hedef: 1 + (t === 'tufek' ? sv(agac, 'tufekOzel') : 0)};
}
function tokmak(agac){ return {hasar: 2 * (1 + .6 * sv(agac, 'tokmak')), alan: 7 * (1 + .12 * sv(agac, 'tokAlan')), aralik: .4 / (1 + .1 * sv(agac, 'tokHiz')), oto: .2 * sv(agac, 'oto')}; }
const YETENEK = {
  gokdasi: {ad: 'Göktaşı', bekle: 22, hedefli: true},
  kiragi:  {ad: 'Kırağı', bekle: 35},
  onarim:  {ad: 'Taşçılar', bekle: 0}
};
const yetenekBekle = (agac, y) => y === 'onarim' ? 90 - 12 * (sv(agac, 'onarim') - 1) : YETENEK[y].bekle;
const gokdasiHasar = agac => 40 * Math.pow(2, sv(agac, 'gokdasi') - 1) * (1 + .6 * sv(agac, 'tokmak'));

/* ---------------- savaş ---------------- */
function tohum(n){ let s = n >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

function yeniSavas(L, agac, yer, sayac){
  const h = HARITA[L - 1], liste = bolumListe(L), kuyruk = [], rnd = tohum(L * 7919 + (sayac || 0) * 104729);
  for(const t in liste) if(t !== 'bey') for(let i = 0; i < liste[t]; i++) kuyruk.push(t);
  for(let i = kuyruk.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [kuyruk[i], kuyruk[j]] = [kuyruk[j], kuyruk[i]]; }
  for(let i = 0; i < liste.bey; i++) kuyruk.splice(Math.floor(kuyruk.length * (.5 + .5 * (i + 1) / liste.bey)) - 1, 0, 'bey');
  const sure = 45 + 6 * L;
  const kuleler = yer.map(([tip, x, y]) => ({tip, x, y, d: kuleDeger(agac, tip), bekle: 0, aci: Math.atan2(-y, -x), atis: 0, hasar: 0}));
  return {L, h, agac, rnd, kuyruk, toplam: kuyruk.length, dogumT: 0, dogumHiz: kuyruk.length / sure, t: 0, sure: 0,
    can: canEn(agac), canEn: canEn(agac), yaratik: [], kuleler, mermi: [], bulut: [], olay: [], kazanc: 0, olu: 0, kacan: 0,
    tok: tokmak(agac), tokT: 0, otoT: 0, yavas: 0, bekle: {gokdasi: 0, kiragi: 0, onarim: 0}, bitti: false, kazandi: false, bonus: 0,
    tokHasar: 0, yetHasar: 0};
}
function kacisBoyu(h, x, y, ca, sa){ let d = 0; while(d < 400){ d += 1.5; if(!icerde(h, x + ca * d, y + sa * d)) break; } return d; }
function dogur(s, tip){
  const h = s.h, [px, py] = h.delik[Math.floor(s.rnd() * h.delik.length)], D = DUSMAN[tip];
  // deliğin bulunduğu lobun merkezinden dışa doğru; delik lob merkezindeyse her yöne
  let a;
  const lob = h.lob.find(([a_, b, r]) => (px - a_) ** 2 + (py - b) ** 2 < r * r) || h.lob[0];
  const dx = px - lob[0], dy = py - lob[1];
  if(dx * dx + dy * dy < 4) a = s.rnd() * TAM; else a = Math.atan2(dy, dx) + (s.rnd() - .5) * 1.3;
  const x = px + (s.rnd() - .5) * 3, y = py + (s.rnd() - .5) * 3, ca = Math.cos(a), sa = Math.sin(a);
  const can = D.can * canCarpan(s.L);
  s.yaratik.push({tip, x0: x, y0: y, x, y, ca, sa, a, yol: 0, boy_: kacisBoyu(h, x, y, ca, sa), can, canEn: can, hiz: D.hiz * (.85 + s.rnd() * .3),
    zirh: D.zirh * (1 + s.L * .08), odul: D.odul * odulCarpan(s.L), vurus: D.vurus, boy: D.boy, sal: s.rnd() * TAM, adim: s.rnd(), cikis: .5, isik: 0, zehir: 0});
}
function vur(s, e, h, kaynak){
  const v = Math.max(h * .2, h - e.zirh); e.can -= v; e.isik = .1;
  if(kaynak) kaynak.hasar += v; return v;
}
function topla(s){
  const b = 1 + .12 * sv(s.agac, 'kazanc'), kalan = [];
  for(const e of s.yaratik){
    if(e.can > 0){ kalan.push(e); continue; }
    const o = e.odul * b; s.kazanc += o; s.olu++;
    s.olay.push({t: 'ol', x: e.x, y: e.y, tip: e.tip, boy: e.boy, o});
  }
  s.yaratik = kalan;
}
// verilen noktaya tokmak vuruşu
function tokVur(s, x, y, carpan = 1){
  const t = s.tok; let n = 0;
  for(const e of s.yaratik){ if(e.cikis > .3) continue; const dx = e.x - x, dy = e.y - y; if(dx * dx + dy * dy <= (t.alan + e.boy * .4) ** 2){ s.tokHasar += vur(s, e, t.hasar * carpan); n++; } }
  s.olay.push({t: 'tok', x, y, r: t.alan});
  return n;
}
// en kalabalık yer (birkaç örnek yaratığın çevresini sayar)
function kalabalik(s, r, ornek = 24){
  const y = s.yaratik; if(!y.length) return null;
  let iyi = null, en = -1;
  for(let i = 0; i < ornek; i++){ const e = y[Math.floor(s.rnd() * y.length)]; let n = 0; for(const o of y){ const dx = o.x - e.x, dy = o.y - e.y; if(dx * dx + dy * dy < r * r) n += o.can > 0 ? 1 : 0; } if(n > en){ en = n; iyi = e; } }
  return iyi && {x: iyi.x, y: iyi.y, n: en};
}
// basılı tutulan tokmak: her vuruştan sonra aralık kadar bekler
function tokmakBas(s, x, y){ if(s.tokT > 0 || s.bitti) return false; s.tokT = s.tok.aralik; tokVur(s, x, y); return true; }
function yetenek(s, y, x, yy){
  if(s.bitti || s.bekle[y] > 0 || !sv(s.agac, y)) return false;
  if(y === 'gokdasi'){ s.mermi.push({t: 'gokdasi', x, y: yy, kalan: .7, sure: .7, hasar: gokdasiHasar(s.agac), alan: 18}); }
  else if(y === 'kiragi'){ s.yavas = 4 + 1.5 * sv(s.agac, 'kiragi'); s.olay.push({t: 'kiragi'}); }
  else if(y === 'onarim'){ if(s.can >= s.canEn) return false; s.can = Math.min(s.canEn, s.can + s.canEn * .25); s.olay.push({t: 'onarim'}); }
  s.bekle[y] = yetenekBekle(s.agac, y); return true;
}

function hedefBul(s, k, m){
  let iyi = null, ik = Infinity; const m2 = m * m;
  for(const e of s.yaratik){ if(e.cikis > .25 || e.can <= 0) continue; const dx = e.x - k.x, dy = e.y - k.y; if(dx * dx + dy * dy > m2) continue; const kalan = e.boy_ - e.yol; if(kalan < ik){ ik = kalan; iyi = e; } }
  return iyi;
}

function adim(s, dt){
  if(s.bitti) return;
  s.t += dt; s.sure += dt;
  for(const y in s.bekle) if(s.bekle[y] > 0) s.bekle[y] = Math.max(0, s.bekle[y] - dt);
  if(s.tokT > 0) s.tokT -= dt;
  if(s.yavas > 0) s.yavas = Math.max(0, s.yavas - dt);
  // doğum: dalga dalga, kabarıp inen bir akış
  if(s.kuyruk.length){ s.dogumT += dt * s.dogumHiz * (1 + .7 * Math.sin(s.t * .9)); while(s.dogumT >= 1 && s.kuyruk.length){ s.dogumT--; dogur(s, s.kuyruk.shift()); } }
  // yürüyüş
  const yv = s.yavas > 0 ? .45 : 1, kalan = [];
  for(const e of s.yaratik){
    if(e.isik > 0) e.isik -= dt;
    if(e.zehir > 0){ e.zehir -= dt; }
    if(e.cikis > 0) e.cikis -= dt;
    const v = e.hiz * yv * (e.cikis > 0 ? .3 : 1);
    e.yol += v * dt; e.adim += v * dt * .22; e.sal += dt * 2;
    const yan = Math.sin(e.sal) * 1.2;
    e.x = e.x0 + e.ca * e.yol - e.sa * yan; e.y = e.y0 + e.sa * e.yol + e.ca * yan;
    if(e.yol >= e.boy_ && e.can > 0){ s.can -= e.vurus; s.kacan++; s.olay.push({t: 'kacti', x: e.x, y: e.y, v: e.vurus}); continue; }
    kalan.push(e);
  }
  s.yaratik = kalan;
  // kendi vuran tokmak
  if(s.tok.oto > 0 && s.yaratik.length){ s.otoT -= dt; if(s.otoT <= 0){ s.otoT = s.tok.aralik / s.tok.oto; const k = kalabalik(s, s.tok.alan, 10); if(k) tokVur(s, k.x, k.y); } }
  // kuleler
  for(const k of s.kuleler){
    const d = k.d;
    if(k.atis > 0) k.atis -= dt;
    if(k.tip === 'alev'){
      const e = hedefBul(s, k, d.menzil); k.yakiyor = !!e; if(!e) continue;
      k.aci = Math.atan2(e.y - k.y, e.x - k.x);
      const ca = Math.cos(k.aci), sa = Math.sin(k.aci), m2 = d.menzil * d.menzil, kc = Math.cos(d.koni);
      for(const o of s.yaratik){ const dx = o.x - k.x, dy = o.y - k.y, d2 = dx * dx + dy * dy; if(d2 > m2 || o.cikis > .25) continue; const l = Math.sqrt(d2) || 1; if((dx * ca + dy * sa) / l < kc) continue; vur(s, o, d.hasar * d.yakma * dt, k); }
      continue;
    }
    k.bekle -= dt; if(k.bekle > 0) continue;
    const e = hedefBul(s, k, d.menzil);
    if(!e){ k.bekle = 0; continue; }
    k.bekle += 1 / d.hiz; if(k.bekle < 0) k.bekle = 0;
    k.aci = Math.atan2(e.y - k.y, e.x - k.x); k.atis = .1;
    if(k.tip === 'tufek'){
      vur(s, e, d.hasar, k); s.olay.push({t: 'iz', x1: k.x, y1: k.y, x2: e.x, y2: e.y});
      for(let i = 1; i < d.hedef; i++){ let o = null, od = d.menzil * d.menzil; for(const q of s.yaratik){ if(q === e || q.can <= 0) continue; const dx = q.x - k.x, dy = q.y - k.y, d2 = dx * dx + dy * dy; if(d2 < od){ od = d2; o = q; } } if(o){ vur(s, o, d.hasar, k); s.olay.push({t: 'iz', x1: k.x, y1: k.y, x2: o.x, y2: o.y}); } }
    } else if(k.tip === 'simsek'){
      const vurulan = new Set([e]); let son = e, h = d.hasar; const yol = [{x: k.x, y: k.y}, {x: e.x, y: e.y}]; vur(s, e, h, k);
      for(let i = 0; i < d.zincir; i++){ let ii = null, iy = 16 * 16; for(const o of s.yaratik){ if(vurulan.has(o) || o.can <= 0) continue; const dx = o.x - son.x, dy = o.y - son.y, d2 = dx * dx + dy * dy; if(d2 < iy){ iy = d2; ii = o; } } if(!ii) break; h *= .85; vur(s, ii, h, k); vurulan.add(ii); son = ii; yol.push({x: ii.x, y: ii.y}); }
      s.olay.push({t: 'simsek', yol});
    } else if(k.tip === 'havan'){
      const uc = 1.1, r2 = Math.min(e.boy_, e.yol + e.hiz * yv * uc);
      s.mermi.push({t: 'havan', kule: k, x0: k.x, y0: k.y, x: e.x0 + e.ca * r2, y: e.y0 + e.sa * r2, kalan: uc, sure: uc, hasar: d.hasar, alan: d.alan});
    } else if(k.tip === 'nisanci'){
      // hedefe doğru çizgi: üstündeki ilk 'delme' kadar yaratığı deler
      const ca = Math.cos(k.aci), sa = Math.sin(k.aci), ust = [];
      for(const o of s.yaratik){ if(o.can <= 0) continue; const dx = o.x - k.x, dy = o.y - k.y, p = dx * ca + dy * sa; if(p < 0 || p > d.menzil) continue; const yan = Math.abs(-dx * sa + dy * ca); if(yan < o.boy * .6) ust.push([p, o]); }
      ust.sort((a, b) => a[0] - b[0]); const n = Math.min(d.delme, ust.length);
      for(let i = 0; i < n; i++) vur(s, ust[i][1], d.hasar, k);
      const son = n ? ust[n - 1][0] : Math.hypot(e.x - k.x, e.y - k.y);
      s.olay.push({t: 'isin', x1: k.x, y1: k.y, x2: k.x + ca * (son + 4), y2: k.y + sa * (son + 4)});
    } else if(k.tip === 'zehir'){
      s.mermi.push({t: 'zehir', kule: k, x0: k.x, y0: k.y, x: e.x + e.ca * e.hiz * .6, y: e.y + e.sa * e.hiz * .6, kalan: .6, sure: .6});
    }
  }
  // mermiler
  const km = [];
  for(const m of s.mermi){
    m.kalan -= dt; if(m.kalan > 0){ km.push(m); continue; }
    if(m.t === 'zehir'){ const d = m.kule.d; s.bulut.push({x: m.x, y: m.y, r: d.bulut, kalan: d.sure, sure: d.sure, hasar: d.hasar, kule: m.kule}); continue; }
    let toplam = 0;
    for(const e of s.yaratik){ const dx = e.x - m.x, dy = e.y - m.y; if(dx * dx + dy * dy <= (m.alan + e.boy * .5) ** 2) toplam += vur(s, e, m.hasar, m.kule); }
    if(m.t === 'gokdasi') s.yetHasar += toplam;
    s.olay.push({t: 'patla', x: m.x, y: m.y, r: m.alan, buyuk: m.t === 'gokdasi'});
  }
  s.mermi = km;
  // zehir bulutları
  const kb = [];
  for(const b of s.bulut){
    b.kalan -= dt; if(b.kalan <= 0) continue; kb.push(b);
    for(const e of s.yaratik){ const dx = e.x - b.x, dy = e.y - b.y; if(dx * dx + dy * dy <= b.r * b.r){ vur(s, e, b.hasar * dt, b.kule); e.zehir = .3; e.isik = 0; } }
  }
  s.bulut = kb;
  topla(s);
  if(s.can <= 0){ s.can = 0; s.bitti = true; s.olay.push({t: 'bitti'}); }
  else if(!s.kuyruk.length && !s.yaratik.length){ s.bitti = true; s.kazandi = true; s.bonus = s.kazanc * .25; s.kazanc += s.bonus; s.olay.push({t: 'bitti'}); }
}

// İlk sürümden (v1) geçiş: atölyeye harcanan mühür ve yarım kalan turun mührü iade edilir.
// Fiyatlar ve mühür hesabı v1'deki gibidir; değiştirilmemeli.
const V1_ATOLYE = {sur: [8, 25], onarim: [12, 10], hasar: [10, 30], hiz: [12, 15], ganimet: [10, 25], hazine: [6, 25], muhur: [15, 20]};
function v1Iade(d){
  const at = (d && d.atolye) || {}; let atolye = 0; const sv = {};
  for(const k in V1_ATOLYE){ const [f, en] = V1_ATOLYE[k]; sv[k] = Math.max(0, Math.min(en, at[k] | 0));
    for(let i = 0; i < sv[k]; i++) atolye += Math.round(f * Math.pow(1.6, i)); }
  let tur = 0; const g = d && d.ara && d.ara.gecilen | 0;
  if(g > 0){ let t = 0; for(let i = 1; i <= g; i++) t += 1 + i * .15; tur = Math.floor(t * (1 + .1 * sv.muhur)); }
  return {atolye, tur, toplam: atolye + tur};
}

const API = {HARITA, SON, DUSMAN, DUSMANLAR, KULE, KULELER, AGAC, YETENEK, KURMA_EN, KURMA_UZAK, ARA,
  icerde, adada, kenarUzak, sinirlar, kurulabilir, otoYerlestir, bolumListe, toplamSayi, dugumFiyat, sv, acilabilir, kuleSayi, canEn,
  kuleDeger, tokmak, yetenekBekle, gokdasiHasar, yeniSavas, adim, tokmakBas, tokVur, kalabalik, yetenek, v1Iade};
if(typeof module !== 'undefined' && module.exports) module.exports = API; else kok.KURAL = API;
})(this);
