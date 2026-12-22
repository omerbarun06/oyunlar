// Kara Köy: oyunun kuralları. Çizim yok; tarayıcıda oyun, Node'da deneme botu aynı kodu çalıştırır.
// Zaman gün birimiyle tutulur: gun = 0.30 birinci günün sabahı, 60 = altmışıncı günün sonu.
const MOTOR = (() => {
  'use strict';
  const W = 52, H = 40, N = W * H, YIL = 20, SON = 60, SURUM = 1;
  const MEVSIM = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'];
  const IS_BAS = .3, IS_SON = .76, GECE = .8, SAFAK = .25;           // günün içindeki saatler (0 = gece yarısı)
  const CALISMA = IS_SON - IS_BAS;
  // zemin: 0 çimen, 1 su, 2 kaya, 3 çalı. Ağaç: 0 yok, 1 kütük, 2 fidan, 3 genç, 4 olgun
  const YAPI = {
    ev:        {ad: 'Ev', w: 2, h: 2, odun: 20, tas: 0, can: 40, isci: 0, bilgi: '4 kişi barınır. Sonbahar ve kış gecelerinde odun yakar; taşla güçlendirilince yarısı kadar yakar.'},
    oduncu:    {ad: 'Oduncu', w: 2, h: 2, odun: 15, tas: 0, can: 30, isci: 2, menzil: 6.5, bilgi: 'Çevresindeki olgun ağaçları keser, kestiği yere fidan diker.'},
    toplayici: {ad: 'Toplayıcı', w: 2, h: 2, odun: 12, tas: 0, can: 30, isci: 2, menzil: 6.5, bilgi: 'Yakındaki çalılardan yemiş toplar. Çalılar kışın yemiş vermez.'},
    tarla:     {ad: 'Tarla', w: 3, h: 3, odun: 20, tas: 0, can: 25, isci: 3, bilgi: 'İlkbahar, yaz ve sonbaharda ekin verir; en bol hasat sonbaharda. Kışın boş kalır.'},
    avci:      {ad: 'Avcı', w: 2, h: 2, odun: 15, tas: 0, can: 30, isci: 2, bilgi: 'Ormandaki geyiği avlar. Geyik azalınca av da azalır.'},
    tasci:     {ad: 'Taşçı', w: 2, h: 2, odun: 20, tas: 0, can: 35, isci: 2, menzil: 6.5, bilgi: 'Yakındaki kayalardan taş çıkarır.'},
    kule:      {ad: 'Gözcü kulesi', w: 1, h: 1, odun: 15, tas: 10, can: 50, isci: 1, menzil: 5.5, bilgi: 'İçindeki gözcü gece yaklaşan yaratıklara ok atar.'},
    cit:       {ad: 'Çit', w: 1, h: 1, odun: 2, tas: 0, can: 25, isci: 0, bilgi: 'Yaratıkları durdurur; kırana kadar geçemezler. Çevresinden dolaşabilirlerse dolaşırlar.'},
    kuyu:      {ad: 'Kuyu', w: 1, h: 1, odun: 0, tas: 12, can: 40, isci: 0, menzil: 7, bilgi: 'Çevresindeki evlerde salgın riskini düşürür.'},
    sifahane:  {ad: 'Şifahane', w: 2, h: 2, odun: 25, tas: 15, can: 35, isci: 1, bilgi: 'Bir şifacı altı hastaya bakar; hastalar çabuk iyileşir, pek ölmez.'},
    ocak:      {ad: 'Köy ocağı', w: 1, h: 1, odun: 0, tas: 0, can: 120, isci: 0, yapilamaz: true, bilgi: 'Köyün ortasındaki ateş. Geceleri etrafı aydınlatır.'},
  };
  const KURULAN = ['ev', 'oduncu', 'toplayici', 'tarla', 'avci', 'tasci', 'kule', 'cit', 'kuyu', 'sifahane'];
  const ONCELIK = ['kule', 'sifahane', 'tarla', 'toplayici', 'avci', 'oduncu', 'tasci'];   // işçi dağıtım sırası
  const TAS_EV = 20, ISIRIK = 50;          // köylü değeri: 0 sağlam, 0-50 hasta (kalan gün), 50 üstü ısırılmış

  /* ---------- rastgelelik: durum kayıtta saklanır, kaldığı yerden aynı sürer ---------- */
  function sayac(t){ return () => { t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- yeni köy ---------- */
  function yeni(tohum){
    tohum = tohum >>> 0 || (Math.random() * 4294967296) >>> 0;
    const r = sayac(tohum);
    const gurultu = olcek => {
      const gw = Math.ceil(W / olcek) + 2, gh = Math.ceil(H / olcek) + 2, g = Array.from({length: gw * gh}, r);
      const yum = t => t * t * (3 - 2 * t);
      return (x, y) => { const fx = x / olcek, fy = y / olcek, ix = fx | 0, iy = fy | 0, tx = yum(fx - ix), ty = yum(fy - iy);
        const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
        return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty; };
    };
    const orman = gurultu(7), orman2 = gurultu(3), kaya = gurultu(4.5), su = gurultu(8), cali = gurultu(3.5);
    const zemin = new Array(N).fill(0), agac = new Array(N).fill(0), tas = new Array(N).fill(0), yemis = new Array(N).fill(0);
    const uzak = (x, y) => Math.hypot((x - W / 2 + .5) / (W / 2), (y - H / 2 + .5) / (H / 2));
    for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
      const i = y * W + x, m = uzak(x, y);
      if(m < .26) continue;
      if(su(x, y) > .74 && m > .36) zemin[i] = 1;
      else if(kaya(x, y) > .75 && m > .34){ zemin[i] = 2; tas[i] = 18 + (r() * 14 | 0); }
      else if(orman(x, y) * .75 + orman2(x, y) * .25 + m * .22 > .66) agac[i] = r() < .82 ? 4 : 3;
      else if(cali(x, y) > .7 && r() < .7){ zemin[i] = 3; yemis[i] = 6; }
      else if(r() < .02 && m > .3) agac[i] = 4;
    }
    // her köyün yakınında yeterince orman, kaya ve çalı olsun
    const say = (f, rr) => { let n = 0; for(let y = 0; y < H; y++) for(let x = 0; x < W; x++) if(Math.hypot(x - W / 2, y - H / 2) < rr && f(y * W + x)) n++; return n; };
    const kume = (fn, adet, rr) => { const a = r() * Math.PI * 2, cx = W / 2 + Math.cos(a) * rr, cy = H / 2 + Math.sin(a) * rr * .8;
      for(let k = 0; k < adet; k++){ const x = Math.round(cx + (r() - .5) * 5), y = Math.round(cy + (r() - .5) * 4); if(x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue; fn(y * W + x); } };
    while(say(i => zemin[i] === 2, 15) < 8) kume(i => { zemin[i] = 2; agac[i] = 0; yemis[i] = 0; tas[i] = 22 + (r() * 10 | 0); }, 9, 10 + r() * 4);
    while(say(i => zemin[i] === 3, 13) < 10) kume(i => { if(zemin[i] === 0 && !agac[i]){ zemin[i] = 3; yemis[i] = 6; } }, 14, 8 + r() * 4);
    while(say(i => agac[i] === 4, 14) < 60) kume(i => { if(zemin[i] === 0) agac[i] = 4; }, 22, 9 + r() * 4);
    for(let i = 0; i < N; i++) if(zemin[i] !== 0 && zemin[i] !== 3) agac[i] = 0;
    const S = {v: SURUM, tohum, rs: tohum ^ 0x5bd1e995, gun: IS_BAS, hiz: 1, odun: 70, tas: 20, yemek: 70, geyik: 80,
      zemin, agac, tasm: tas, yemis, yapi: [], sonId: 0, koy: new Array(8).fill(0), yaratik: [], gunluk: [],
      aclik: 0, soguk: 0, bitti: 0, ist: {dogum: 0, goc: 0, olum: 0, yaratik: 0, aclik: 0, hastalik: 0, saldiri: 0}, gocGun: 4};
    const cx = W / 2 | 0, cy = H / 2 | 0, O = ac(S);
    O.kur('ocak', cx, cy, true); O.kur('ev', cx - 3, cy - 1, true); O.kur('ev', cx + 2, cy - 1, true);
    O.yaz('Sekiz kişi bu açıklığa yerleşti. Altmış gün dayanmak gerek.');
    return S;
  }

  /* ---------- kayıt ---------- */
  const kod = a => String.fromCharCode(...a.map(v => 48 + Math.max(0, Math.min(70, v | 0))));
  const coz = s => Array.from(s, c => c.charCodeAt(0) - 48);
  function disa(S){ const d = Object.assign({}, S); for(const k of ['zemin', 'agac', 'tasm', 'yemis']) d[k] = kod(S[k]); return d; }
  function ic(d){
    if(!d || typeof d !== 'object' || d.v !== SURUM) return null;
    for(const k of ['zemin', 'agac', 'tasm', 'yemis']) if(typeof d[k] !== 'string' || d[k].length !== N) return null;
    if(!Array.isArray(d.yapi) || !Array.isArray(d.koy) || !Array.isArray(d.yaratik) || !(d.gun >= 0)) return null;
    const S = Object.assign({}, d); for(const k of ['zemin', 'agac', 'tasm', 'yemis']) S[k] = coz(d[k]);
    if(!S.ist) S.ist = {}; if(!Array.isArray(S.gunluk)) S.gunluk = [];
    return S;
  }

  /* ---------- oyun ---------- */
  function ac(S){
    const rnd = () => { let t = S.rs = S.rs + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const doluluk = new Int32Array(N).fill(-1);                    // her karede duran yapının kimliği
    const alan = new Float64Array(N);                               // yaratıkların yapılara uzaklığı
    let alanKirli = true;
    const O = {S, efekt: [], degisen: [], olay: [], W, H, N, YAPI, KURULAN, MEVSIM, SON, YIL, TAS_EV};
    const byId = new Map();
    function yerlestir(){ doluluk.fill(-1); byId.clear(); for(const b of S.yapi){ byId.set(b.id, b); const t = YAPI[b.t]; for(let y = 0; y < t.h; y++) for(let x = 0; x < t.w; x++) doluluk[(b.y + y) * W + b.x + x] = b.id; } alanKirli = true; }
    yerlestir();
    O.yapiAt = i => { const id = doluluk[i]; return id < 0 ? null : byId.get(id); };
    O.yapiId = id => byId.get(id);

    const gunNo = () => Math.min(SON, Math.floor(S.gun) + 1);
    const mevsim = (g = S.gun) => Math.floor((Math.min(g, SON - 1e-6) % YIL) / (YIL / 4));   // oyun bitince son kışta kalır
    const saat = () => S.gun - Math.floor(S.gun);
    const gece = (f = saat()) => f >= GECE || f < SAFAK;
    Object.assign(O, {gunNo, mevsim, saat, gece});
    O.yaz = m => { S.gunluk.push({g: gunNo(), m}); if(S.gunluk.length > 40) S.gunluk.splice(0, S.gunluk.length - 40); O.olay.push(m); };

    /* nüfus */
    const saglam = () => S.koy.filter(k => k <= 0).length;
    const evler = () => S.yapi.filter(b => b.t === 'ev');
    const yatak = () => evler().length * 4;
    O.saglam = saglam; O.yatak = yatak;
    function ol(neden){
      if(!S.koy.length) return;
      let i = S.koy.findIndex(k => k > 0); if(neden === 'yaratik' || i < 0) i = S.koy.length - 1;   // açlıkta önce hasta olan ölür
      S.koy.splice(i, 1); S.ist.olum = (S.ist.olum || 0) + 1; S.ist[neden] = (S.ist[neden] || 0) + 1;
    }
    function hastalan(n){ let k = 0; for(let i = 0; i < S.koy.length && k < n; i++) if(S.koy[i] <= 0){ S.koy[i] = 2 + rnd(); k++; } return k; }

    /* yerleştirme */
    O.kurulabilir = (t, x, y) => {
      const d = YAPI[t]; if(!d) return 'yok';
      if(x < 0 || y < 0 || x + d.w > W || y + d.h > H) return 'Harita dışında';
      for(let j = 0; j < d.h; j++) for(let i = 0; i < d.w; i++){ const k = (y + j) * W + x + i;
        if(doluluk[k] >= 0) return 'Yer dolu'; if(S.zemin[k] === 1) return 'Suya kurulmaz'; if(S.zemin[k] === 2) return 'Kayaya kurulmaz';
        if(S.agac[k] >= 4) return 'Olgun ağaçların üstüne kurulmaz';
        if(S.yaratik.some(c => (c.x | 0) === x + i && (c.y | 0) === y + j)) return 'Yaratık var'; }
      if(S.odun < d.odun) return 'Odun yetmiyor'; if(S.tas < d.tas) return 'Taş yetmiyor';
      return '';
    };
    O.kur = (t, x, y, bedava) => {
      const d = YAPI[t];
      if(!bedava){ if(d.yapilamaz || O.kurulabilir(t, x, y)) return null; S.odun -= d.odun; S.tas -= d.tas; }
      for(let j = 0; j < d.h; j++) for(let i = 0; i < d.w; i++){ const k = (y + j) * W + x + i; S.agac[k] = 0; if(S.zemin[k] === 3){ S.zemin[k] = 0; S.yemis[k] = 0; } O.degisen.push(k); }
      const b = {id: ++S.sonId, t, x, y, can: d.can, ist: d.isci, cal: 0, p: 0, cd: 0, tas: 0};
      S.yapi.push(b); yerlestir(); isciDagit(); return b;
    };
    O.yik = id => { const b = byId.get(id); if(!b || YAPI[b.t].yapilamaz) return false; const d = YAPI[b.t];
      S.odun += Math.floor(d.odun / 2); S.tas += Math.floor(d.tas / 2) + (b.tas ? TAS_EV / 2 : 0); kaldir(b); return true; };
    function kaldir(b){ S.yapi.splice(S.yapi.indexOf(b), 1); yerlestir(); isciDagit();
      const d = YAPI[b.t]; for(let j = 0; j < d.h; j++) for(let i = 0; i < d.w; i++) O.degisen.push((b.y + j) * W + b.x + i); }
    O.guclendir = id => { const b = byId.get(id); if(!b || b.t !== 'ev' || b.tas || S.tas < TAS_EV) return false; S.tas -= TAS_EV; b.tas = 1; b.can += 30; return true; };
    O.canMax = b => YAPI[b.t].can + (b.tas ? 30 : 0);
    O.isciAyarla = (id, n) => { const b = byId.get(id); if(!b) return; b.ist = Math.max(0, Math.min(YAPI[b.t].isci, n)); isciDagit(); };

    function isciDagit(){
      let bos = saglam();
      for(const b of S.yapi) b.cal = 0;
      // önce her yapıya birer kişi (sıraya göre), sonra kalan yerler: tek bir türe yığılmasın
      for(const tur of [1, 99]) for(const t of ONCELIK) for(const b of S.yapi) if(b.t === t){ const k = Math.min(b.ist, tur) - b.cal; if(k > 0 && bos > 0){ const v = Math.min(k, bos); b.cal += v; bos -= v; } }
      O.bosta = bos;
    }
    O.isciDagit = isciDagit;

    /* menzil: en yakından uzağa sıralı kareler */
    const menzilKare = new Map();
    function cevre(b){
      const key = b.id; if(menzilKare.has(key)) return menzilKare.get(key);
      const d = YAPI[b.t], cx = b.x + d.w / 2, cy = b.y + d.h / 2, r = d.menzil, l = [];
      for(let y = Math.max(0, cy - r | 0); y <= Math.min(H - 1, cy + r); y++) for(let x = Math.max(0, cx - r | 0); x <= Math.min(W - 1, cx + r); x++){
        const u = Math.hypot(x + .5 - cx, y + .5 - cy); if(u <= r) l.push([y * W + x, u]); }
      l.sort((a, b) => a[1] - b[1]); const s = l.map(a => a[0]); menzilKare.set(key, s); return s;
    }
    O.menzilSay = (t, x, y) => {
      const d = YAPI[t]; if(!d.menzil) return null; const cx = x + d.w / 2, cy = y + d.h / 2; let n = 0;
      for(let j = Math.max(0, cy - d.menzil | 0); j <= Math.min(H - 1, cy + d.menzil); j++) for(let i = Math.max(0, cx - d.menzil | 0); i <= Math.min(W - 1, cx + d.menzil); i++){
        if(Math.hypot(i + .5 - cx, j + .5 - cy) > d.menzil) continue; const k = j * W + i;
        if(t === 'oduncu' && S.agac[k] >= 3) n++; else if(t === 'toplayici' && S.zemin[k] === 3) n++; else if(t === 'tasci' && S.zemin[k] === 2) n++;
        else if(t === 'kuyu'){ const b = O.yapiAt(k); if(b && b.t === 'ev' && b.x === i && b.y === j) n++; } }
      return n;
    };
    // kuyunun koruduğu evler
    function kuyulu(){ const k = S.yapi.filter(b => b.t === 'kuyu'), e = evler(); if(!e.length) return 0;
      return e.filter(v => k.some(q => Math.hypot(v.x + 1 - q.x - .5, v.y + 1 - q.y - .5) <= YAPI.kuyu.menzil)).length / e.length; }
    O.kuyulu = kuyulu;
    O.ihtiyac = () => {   // ısınma için günde yanan odun
      const m = mevsim(); if(m < 2) return 0;
      let kisi = S.koy.length, n = 0;
      for(const b of evler()){ if(kisi <= 0) break; kisi -= 4; n += b.tas ? .5 : 1; }
      return n * (m === 3 ? 2.6 : .8);
    };

    /* yaratıkların yolu: insanlara (evlere ve ocağa) uzaklık. Öbür yapılar ve çitler geçilmez değil, kırılması uzun sürer */
    function alanKur(){
      alan.fill(Infinity); const kuyruk = [];
      const it = (i, d) => { kuyruk.push([d, i]); let k = kuyruk.length - 1; while(k > 0){ const p = k - 1 >> 1; if(kuyruk[p][0] <= kuyruk[k][0]) break; [kuyruk[p], kuyruk[k]] = [kuyruk[k], kuyruk[p]]; k = p; } };
      const al = () => { const top = kuyruk[0], son = kuyruk.pop(); if(kuyruk.length){ kuyruk[0] = son; let k = 0; for(;;){ const a = 2 * k + 1, b = a + 1; let m = k;
        if(a < kuyruk.length && kuyruk[a][0] < kuyruk[m][0]) m = a; if(b < kuyruk.length && kuyruk[b][0] < kuyruk[m][0]) m = b; if(m === k) break; [kuyruk[m], kuyruk[k]] = [kuyruk[k], kuyruk[m]]; k = m; } } return top; };
      for(const b of S.yapi) if(b.t === 'ev' || b.t === 'ocak'){ const d = YAPI[b.t]; for(let j = 0; j < d.h; j++) for(let i = 0; i < d.w; i++){ const k = (b.y + j) * W + b.x + i; alan[k] = 0; it(k, 0); } }
      while(kuyruk.length){ const [d, i] = al(); if(d > alan[i]) continue; const x = i % W, y = i / W | 0;
        for(const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]){ if(nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx;
          if(S.zemin[n] === 1 || S.zemin[n] === 2) continue; const b = O.yapiAt(n);
          const c = d + (b ? 3 + b.can / 3 : S.agac[n] >= 3 ? 1.6 : 1);
          if(c < alan[n]){ alan[n] = c; it(n, c); } } }
      alanKirli = false;
    }

    /* yaratıklar */
    function dogur(){
      const g = gunNo(), kis = mevsim() === 3;
      const akin = g % 10 === 0, sayi = Math.floor((1 + g * .5 + (kis ? 3 : 0) + rnd() * 1.5) * (akin ? 2 : 1)), can = 3 + g * .15;
      if(alanKirli) alanKur();
      for(let k = 0; k < sayi; k++){
        for(let dene = 0; dene < 40; dene++){
          const kenar = rnd() * 4 | 0, u = rnd(); let x, y;
          if(kenar === 0){ x = u * W; y = .5; } else if(kenar === 1){ x = u * W; y = H - .5; } else if(kenar === 2){ x = .5; y = u * H; } else { x = W - .5; y = u * H; }
          const i = (y | 0) * W + (x | 0); if(!isFinite(alan[i]) || O.yapiAt(i)) continue;
          S.yaratik.push({x: (x | 0) + .5, y: (y | 0) + .5, can, cmax: can, b: rnd() * .12, n: -1, v: 55 + rnd() * 15}); break;
        }
      }
      // ısırılıp iyileşemeyenler köyün içinden çıkar
      const oc = S.yapi.find(b => b.t === 'ocak') || S.yapi[0], don = S.donusen || 0; S.donusen = 0;
      if(oc) for(let k = 0; k < don; k++){ const x = Math.max(0, Math.min(W - 1, oc.x + (rnd() * 7 | 0) - 3)), y = Math.max(0, Math.min(H - 1, oc.y + 2 + (rnd() * 3 | 0)));
        if(!O.yapiAt(y * W + x) && S.zemin[y * W + x] !== 1 && S.zemin[y * W + x] !== 2) S.yaratik.push({x: x + .5, y: y + .5, can, cmax: can, b: .02 + rnd() * .05, n: -1, v: 55, ic: 1}); }
      O.yaz((akin ? `Büyük akın! ${sayi} yaratık birden geliyor.` : sayi > 1 ? `Karanlık çöktü. Kenarlardan ${sayi} yaratık geliyor.` : 'Karanlık çöktü. Ormanda bir şey kıpırdıyor.') + (don ? ` ${don} tanesi köyün içinden çıktı.` : ''));
    }
    function yaratikAdim(dt){
      if(alanKirli) alanKur();
      for(let n = S.yaratik.length - 1; n >= 0; n--){
        const c = S.yaratik[n];
        if(c.b > 0){ c.b -= dt; continue; }
        const t = (c.y | 0) * W + (c.x | 0);
        if(c.n < 0 || Math.hypot(c.x - (c.n % W + .5), c.y - ((c.n / W | 0) + .5)) < .05){
          if(c.n >= 0){ c.x = c.n % W + .5; c.y = (c.n / W | 0) + .5; }
          const cur = c.n >= 0 ? c.n : t, x = cur % W, y = cur / W | 0; let en = -1, ed = alan[cur];
          for(const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]){ if(nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = ny * W + nx; if(alan[k] < ed){ ed = alan[k]; en = k; } }
          if(en < 0){ c.n = -1; continue; }          // gidecek yer yok: bekler
          const b = O.yapiAt(en);
          if(b){ c.n = -1; c.hedef = b.id; }
          else { c.n = en; c.hedef = 0; }
        }
        if(c.hedef){
          const b = byId.get(c.hedef);
          if(!b){ c.hedef = 0; c.n = -1; continue; }
          b.can -= 60 * dt; c.vur = (c.vur || 0) + dt;
          if(b.t === 'ev' && c.vur > .06){ c.vur = 0; const sakin = Math.min(4, Math.max(0, S.koy.length - evler().indexOf(b) * 4));
            if(sakin > 0 && rnd() < .7){ O.efekt.push({tur: 'kan', x: b.x + 1, y: b.y + 1, t: 0});
              const i = S.koy.findIndex(k => k <= 0);
              if(i >= 0 && rnd() < .3){ S.koy[i] = ISIRIK + 2.2; isciDagit(); O.yaz('Bir köylü ısırıldı; ateşi yükseliyor. Şifahane bakmazsa kurtulamaz.'); }
              else { ol('saldiri'); O.yaz('Bir yaratık eve girdi; bir köylü öldü.'); } } }
          if(b.can <= 0){ O.yaz(`${YAPI[b.t].ad} yıkıldı.`); O.efekt.push({tur: 'yik', x: b.x + YAPI[b.t].w / 2, y: b.y + YAPI[b.t].h / 2, t: 0}); S.ist.yikilan = (S.ist.yikilan || 0) + 1; kaldir(b); }
          continue;
        }
        const hx = c.n % W + .5, hy = (c.n / W | 0) + .5, dx = hx - c.x, dy = hy - c.y, u = Math.hypot(dx, dy), s = c.v * dt * (S.agac[c.n] >= 3 ? .7 : 1);
        if(u <= s){ c.x = hx; c.y = hy; } else { c.x += dx / u * s; c.y += dy / u * s; }
      }
    }
    function kuleler(dt){
      for(const b of S.yapi){ if(b.t !== 'kule' || !b.cal) continue;
        b.cd -= dt; if(b.cd > 0) continue;
        const x = b.x + .5, y = b.y + .5; let en = null, eu = YAPI.kule.menzil;
        for(const c of S.yaratik){ if(c.b > 0) continue; const u = Math.hypot(c.x - x, c.y - y); if(u < eu){ eu = u; en = c; } }
        if(!en){ b.cd = 0; continue; }
        b.cd = .011; en.can -= 1; O.efekt.push({tur: 'ok', x, y, x2: en.x, y2: en.y, t: 0});
        if(en.can <= 0){ S.yaratik.splice(S.yaratik.indexOf(en), 1); S.ist.yaratik = (S.ist.yaratik || 0) + 1; O.efekt.push({tur: 'duman', x: en.x, y: en.y, t: 0}); }
      }
    }

    /* üretim */
    function uret(dt){
      const m = mevsim(), f = saat(), calis = f >= IS_BAS && f < IS_SON;
      if(!calis) return;
      const k = dt / CALISMA;
      S.odun += (O.bosta || 0) * 1.2 * k;   // boştaki köylüler çalı çırpı toplar: odunsuz kalan köy kilitlenmez
      for(const b of S.yapi){ if(!b.cal) continue;
        if(b.t === 'tarla') S.yemek += [1.7, 2.8, 4.2, 0][m] * b.cal * k;
        else if(b.t === 'avci'){ const g = 3 * b.cal * k * Math.min(1, S.geyik / 60); S.yemek += g; S.geyik = Math.max(0, S.geyik - g * .3); }
        else if(b.t === 'oduncu'){ b.p += 1.25 * b.cal * k; while(b.p >= 1){ const l = cevre(b), i = l.find(i => S.agac[i] === 4); if(i === undefined){ b.p = Math.min(b.p, 1); break; }
          b.p--; S.odun += 5; S.agac[i] = rnd() < .85 ? 2 : 1; O.degisen.push(i);
          if(m < 3){ const z = l.find(i => (S.agac[i] === 1 || (S.agac[i] === 0 && S.zemin[i] === 0 && !O.yapiAt(i))) && rnd() < .5); if(z !== undefined){ S.agac[z] = 2; O.degisen.push(z); } } } }
        else if(b.t === 'toplayici'){ b.p += 3 * b.cal * k; while(b.p >= 1){ const i = cevre(b).find(i => S.zemin[i] === 3 && S.yemis[i] >= 1); if(i === undefined){ b.p = Math.min(b.p, 1); break; }
          b.p--; S.yemis[i]--; S.yemek += 1; O.degisen.push(i); } }
        else if(b.t === 'tasci'){ b.p += 3.5 * b.cal * k; while(b.p >= 1){ const i = cevre(b).find(i => S.zemin[i] === 2 && S.tasm[i] >= 1); if(i === undefined){ b.p = Math.min(b.p, 1); break; }
          b.p--; S.tasm[i]--; S.tas += 1; if(!S.tasm[i]){ S.zemin[i] = 0; alanKirli = true; menzilKare.clear(); } O.degisen.push(i); } }
      }
    }

    /* gün başı: büyüme, doğum, göç, salgın */
    function gunluk(){
      const g = gunNo(), m = mevsim();
      if(g === 1) return;
      if(g % 10 === 0) O.yaz('Gözcüler uyarıyor: bu gece büyük bir akın geliyor.');
      if(m === 0 && mevsim(S.gun - 1) === 3) O.yaz('İlkbahar geldi. Kütüklerden filiz sürüyor.');
      if(m === 1 && mevsim(S.gun - 1) === 0) O.yaz('Yaz geldi.');
      if(m === 2 && mevsim(S.gun - 1) === 1) O.yaz('Sonbahar geldi. Geceleri evler odun yakmaya başladı.');
      if(m === 3 && mevsim(S.gun - 1) === 2) O.yaz('Kış geldi. Ekin çıkmaz, evler çok odun yakar, yaratıklar artar.');
      // orman: kışın durur, ilkbaharda kütükler filizlenir ve orman yayılır
      if(m < 3) for(let i = 0; i < N; i++){ const a = S.agac[i]; if(!a){
          if(m === 0 && S.zemin[i] === 0 && !O.yapiAt(i)){ const x = i % W, y = i / W | 0; let v = 0;
            for(const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if(nx >= 0 && ny >= 0 && nx < W && ny < H && S.agac[ny * W + nx] === 4) v++;
            if(v && rnd() < .012 * v){ S.agac[i] = 2; O.degisen.push(i); } }
          continue; }
        const p = a === 1 ? (m === 0 ? .35 : .05) : a === 2 ? .24 : a === 3 ? .2 : 0;
        if(p && rnd() < p){ S.agac[i] = a + 1; O.degisen.push(i); } }
      // çalılar ve geyik
      const yr = [1.6, 1.3, .6, 0][m];
      for(let i = 0; i < N; i++) if(S.zemin[i] === 3 && S.yemis[i] < 6){ const v = Math.min(6, S.yemis[i] + Math.floor(yr + rnd())); if(v !== S.yemis[i]){ S.yemis[i] = v; O.degisen.push(i); } }
      if(m < 3) S.geyik = Math.min(90, S.geyik + 2 + S.geyik * .1 * (1 - S.geyik / 90));
      // doğum ve göç
      const n = S.koy.length, bos = yatak() - n;
      if(bos > 0 && S.yemek > n * 4 && m < 3 && rnd() < .22){ S.koy.push(0); S.ist.dogum = (S.ist.dogum || 0) + 1; O.yaz('Köyde bir bebek doğdu.'); }
      if(g >= S.gocGun){ S.gocGun = g + 5 + (rnd() * 4 | 0);
        if(m === 3) S.gocGun = g + 2;
        else if(bos >= 2 && S.yemek > n * 2){ const k = Math.min(bos, 1 + (rnd() * 3 | 0)); for(let i = 0; i < k; i++) S.koy.push(0); S.ist.goc = (S.ist.goc || 0) + k; O.yaz(`${k} göçmen köye sığındı.`); }
        else O.yaz(bos < 2 ? 'Göçmenler geldi ama boş ev yoktu; yollarına devam ettiler.' : 'Göçmenler geldi ama ambar boştu; yollarına devam ettiler.'); }
      // salgın: kalabalık artırır, kuyu azaltır
      const kq = kuyulu(), risk = Math.max(.01, .025 + n * .0022 - kq * .05);
      if(n >= 6 && rnd() < risk){ const k = hastalan(1 + (rnd() * Math.min(4, n / 6) | 0)); if(k) O.yaz(`Salgın baş gösterdi: ${k} kişi hastalandı.`); }
      let yay = 0; for(const h of S.koy) if(h > 0 && h <= ISIRIK && rnd() < .3 * (1 - kq * .8)) yay++; if(yay) hastalan(yay);
      // soğuk ve evsizlik
      const evsiz = Math.max(0, n - yatak());
      if(m === 3){ let k = 0; if(S.soguk > .3) k += hastalan(Math.ceil(S.koy.filter(h => h <= 0).length * .22)); if(evsiz) k += hastalan(Math.ceil(evsiz * .4));
        if(k) O.yaz(S.soguk > .3 ? `Odun bitti, evler buz gibi: ${k} kişi hastalandı.` : `${k} evsiz köylü soğuktan hastalandı.`); }
      S.soguk = 0;
    }

    function adim(dt){
      if(S.bitti) return;
      const once = S.gun; S.gun += dt;
      const f0 = once - Math.floor(once), f = saat();
      if(f0 < IS_BAS && f >= IS_BAS && Math.floor(once) === Math.floor(S.gun)) gunluk();   // yeni günün işleri sabah yapılır
      if(f0 < GECE && f >= GECE && S.gun < SON) dogur();
      if(f0 < SAFAK && f >= SAFAK || (S.yaratik.length && !gece())){ if(S.yaratik.length){ for(const c of S.yaratik) O.efekt.push({tur: 'duman', x: c.x, y: c.y, t: 0}); O.yaz(`Şafak söktü; ${S.yaratik.length} yaratık gün ışığında dağıldı.`); S.yaratik = []; } }
      // tüketim
      const n = S.koy.length;
      S.yemek -= n * dt;
      if(S.yemek < 0){ S.yemek = 0; S.aclik += dt; while(S.aclik >= .4 && S.koy.length){ S.aclik -= .4; ol('aclik'); O.yaz('Ambar boş: bir köylü açlıktan öldü.'); } } else S.aclik = 0;
      const isinma = gece() ? O.ihtiyac() * dt / .45 : 0;
      if(isinma){ if(S.odun >= isinma) S.odun -= isinma; else { S.odun = 0; S.soguk += dt; } }
      // hastalık
      let bakim = S.yapi.filter(b => b.t === 'sifahane' && b.cal).length * 6, deg = false;
      for(let i = 0; i < S.koy.length; i++) if(S.koy[i] > ISIRIK){ const bak = bakim > 0; if(bak) bakim--;      // ısırılanlara önce bakılır
        S.koy[i] -= dt;
        if(S.koy[i] <= ISIRIK){ if(bak && rnd() < .8){ S.koy[i] = 0; deg = true; O.yaz('Isırılan köylünün ateşi düştü; şifahane onu kurtardı.'); }
          else { S.koy.splice(i--, 1); S.donusen = (S.donusen || 0) + 1; S.ist.olum = (S.ist.olum || 0) + 1; S.ist.donusen = (S.ist.donusen || 0) + 1; deg = true;
            O.yaz('Isırılan köylü ateşler içinde ormana kaçtı. Bu gece geri dönecek.'); } } }
      for(let i = S.koy.length - 1; i >= 0; i--){ if(S.koy[i] <= 0 || S.koy[i] > ISIRIK) continue;
        const bak = bakim > 0; if(bak) bakim--;
        S.koy[i] -= dt * (bak ? 2 : 1);
        if(S.koy[i] <= 0){ deg = true; if(rnd() < (bak ? .04 : .3)){ S.koy.splice(i, 1); S.ist.olum = (S.ist.olum || 0) + 1; S.ist.hastalik = (S.ist.hastalik || 0) + 1; O.yaz('Bir köylü hastalıktan öldü.'); } else S.koy[i] = 0; } }
      const sag = saglam(); if(deg || sag !== O._sag){ O._sag = sag; isciDagit(); }
      uret(dt);
      if(gece()){ yaratikAdim(dt); kuleler(dt); }
      else for(const b of S.yapi){ const mx = O.canMax(b); if(b.can < mx) b.can = Math.min(mx, b.can + 18 * dt); }
      if(n !== S.koy.length) isciDagit();
      if(!S.koy.length){ S.bitti = 1; O.yaz(`Kara Köy ${gunNo()}. günde düştü.`); }
      else if(S.gun >= SON){ S.bitti = 2; S.yaratik = []; O.yaz(`Altmış gün geçti. Kara Köy ayakta, ${S.koy.length} kişi yaşıyor.`); }
    }
    O.adim = toplam => { while(toplam > 1e-9 && !S.bitti){ const d = Math.min(toplam, .002); adim(d); toplam -= d; } };
    isciDagit(); O._sag = saglam();
    return O;
  }

  return {W, H, N, YIL, SON, MEVSIM, YAPI, KURULAN, GECE, SAFAK, IS_BAS, IS_SON, TAS_EV, ISIRIK, yeni, ac, disa, ic};
})();
if(typeof module !== 'undefined') module.exports = MOTOR;
