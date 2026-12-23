// GitHub sürümü: sunucu yok. İlerleme bu tarayıcıda (localStorage) saklanır.
// Oyun listesinden Google ile giriş yapılırsa kayıtlar Firebase'e de yazılır; başka cihazda aynı hesapla
// girince kaldığın yerden devam edersin. Giriş yapmayan oyuncu için hiçbir şey değişmez.
// Oyunlar, sunuculu sürümdeki HESAP ile aynı işlevleri bekler; bu dosya onun yerine geçer.

// Firebase web uygulamasının herkese açık ayarları (gizli değildir; erişimi Firestore kuralları korur)
const FIREBASE = {
  apiKey: 'AIzaSyCCkWdykkELnWchV-aRzUo39-XaqI32qdI', authDomain: 'oyunlar-2f48e.firebaseapp.com', projectId: 'oyunlar-2f48e',
  storageBucket: 'oyunlar-2f48e.firebasestorage.app', messagingSenderId: '393239396324', appId: '1:393239396324:web:1bd41c02ad79ceae2811f1'};

// internetsiz oynamak için önbellek (sw.js) bu dosyayla aynı klasörden kurulur
try{ if('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))){ const u = new URL('sw.js', document.currentScript.src); navigator.serviceWorker.register(u, {scope: new URL('./', u).pathname}).catch(() => {}); } }catch(e){}
const HESAP = (() => {
  const KOK = new URL('./', document.currentScript.src).pathname;
  const AD = 'Misafir', K = 'misafir';
  const OYUN = {zombiCati: 'zombiCati.save.', kuleSavunma: 'kuleSavunma.save.', sonHat: 'sonHat.save.', kordugum: 'kordugum.save.',
    colunDibi: 'colunDibi.save.', fenerFilosu: 'fenerFilosu.save.', ayTozu: 'ayTozu.save.', cukurAgzi: 'cukurAgzi.save.', karaKoy: 'karaKoy.save.'};
  const KUSAT = 'kusat-best', TUR = 'oyunlar-kayit';
  const ZAMAN = 'oyunlar-zaman', YEDEK = 'oyunlar-yedek', BAGLI = 'oyunlar-bulut';
  const ukey = n => String(n || '').trim().toLocaleLowerCase('tr');
  const parse = s => { try{ return JSON.parse(s); }catch(e){ return null; } };
  const nesne = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const oku_ = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
  const yaz_ = (k, v) => { try{ localStorage.setItem(k, v); return true; }catch(e){ return false; } };

  // çıkış düğmesi oyunların içinde anlamsız: giriş ve çıkış yalnızca oyun listesinde
  const st = document.createElement('style');
  st.textContent = '#bLogout,#oMenu .row.sp>span:has(#bLogout){display:none!important}';
  document.head.appendChild(st);

  // tarayıcıdan, yer açmak için bu siteyi kendiliğinden temizlememesini ister
  try{ navigator.storage.persist().catch(() => {}); }catch(e){}

  function disaAktar(){
    const saves = {};
    for(const o in OYUN){ const v = parse(oku_(OYUN[o] + K)); if(nesne(v)) saves[o] = v; }
    return {tur: TUR, surum: 1, tarih: new Date().toISOString(), saves, kusat: +oku_(KUSAT) || 0};
  }
  // metni okur; geçerliyse veriyi, değilse null döndürür
  function oku(metin){
    const d = parse(metin);
    if(!nesne(d) || d.tur !== TUR || d.surum !== 1 || !nesne(d.saves)) return null;
    const saves = {};
    for(const o in OYUN) if(nesne(d.saves[o])) saves[o] = d.saves[o];
    const kusat = Math.max(0, Math.floor(+d.kusat || 0));
    return Object.keys(saves).length || kusat ? {saves, kusat} : null;
  }
  // yalnızca dosyada bulunan oyunları değiştirir; Kuşat'ta büyük olan rekor kalır
  function geriYukle(d){
    for(const o in d.saves) localStorage.setItem(OYUN[o] + K, JSON.stringify(d.saves[o]));
    if(d.kusat > (+oku_(KUSAT) || 0)) localStorage.setItem(KUSAT, d.kusat);
    damgala();
    if(bulut.uid) gonder();
  }

  /* ---------- bulut ---------- */
  // Her oyunun yerel kaydının en son ne zaman değiştiği tutulur. Bulutla karşılaştırırken yeni olan kazanır;
  // eskisi silinmez, bu tarayıcıda YEDEK anahtarına konur.
  const bulut = {uid: null, ad: '', durum: FIREBASE ? 'kapali' : 'yok', hata: ''};
  const dinleyen = new Set(), bildir = () => dinleyen.forEach(f => { try{ f(bulut); }catch(e){} });
  const zaman = () => parse(oku_(ZAMAN)) || {};
  // OYUN listesindeki her oyun kendiliğinden kapsanır; bunlar o listeye uymayan ek anahtarlar
  const EK = {kusat: KUSAT, takimSavasi: 'takimSavasi.ayar'};
  const anahtar = o => EK[o] || OYUN[o] + K;
  const ham = o => o === 'kusat' ? (+oku_(KUSAT) ? String(+oku_(KUSAT)) : null) : oku_(anahtar(o));
  const ADLAR = [...Object.keys(OYUN), ...Object.keys(EK)];
  const GORUNEN = {zombiCati:'Çatıda Son Direniş', kuleSavunma:'Kule Savunma', sonHat:'Son Hat', kordugum:'Kördüğüm', kusat:'Kuşat', takimSavasi:'Takım Savaşı ayarları', colunDibi:'Çölün Dibi', fenerFilosu:'Fener Filosu', ayTozu:'Ay Tozu', cukurAgzi:'Çukur Ağzı', karaKoy:'Kara Köy'};
  // yönetici ödülü verilebilen para birimleri: oyun -> [kayıttaki alan, görünen ad]
  const PARA = {zombiCati:['money','para'], kuleSavunma:['meta.stars','yıldız'], sonHat:['stars','yıldız'], kordugum:['sinyal','sinyal'], colunDibi:['para','altın'], fenerFilosu:['kredi','kredi'], ayTozu:['para','dolar'], cukurAgzi:['muhur','mühür']};
  // aynı oyunun ikinci para birimi. Ödülde oyun değeri olarak yazılır; eski hesap.js bu değeri tanımaz, ödül kredi sanılmadan bekler
  const EKPARA = {'fenerFilosu.kehribar': ['fenerFilosu', 'kehribar', 'kehribar'], 'fenerFilosu.muhur': ['fenerFilosu', 'muhur', 'mühür']};
  const para = id => EKPARA[id] || (PARA[id] && [id, ...PARA[id]]);   // ödüldeki oyun değeri -> [oyun, kayıttaki alan, görünen ad]
  // kalıcı parası olmayan oyunlar: ödül burada birikir, oyun yeni başlarken HESAP.hakAl(oyun) ile bir kez kullanır
  const HAK = {kusat:'ek can', takimSavasi:'başlangıç parası'}, HAKLAR = 'oyunlar-hak';
  const haklar = () => { const h = parse(oku_(HAKLAR)); return nesne(h) ? h : {}; };
  const hak = o => Math.max(0, Math.floor(+haklar()[o] || 0));
  function hakAl(o){ const n = hak(o); if(n){ const h = haklar(); delete h[o]; yaz_(HAKLAR, JSON.stringify(h)); } return n; }
  const BIRIM = o => HAK[o] || (PARA[o] && PARA[o][1]);
  // hangi oyunun sayfasındayız (zombi-cati/ -> zombiCati); liste ve yönetim sayfasında null
  const SAYFA = (() => { const k = location.pathname.startsWith(KOK) ? location.pathname.slice(KOK.length).split('/')[0].replace(/-(.)/g, (_, c) => c.toUpperCase()) : ''; return PARA[k] || HAK[k] ? k : null; })();
  // ödülü olmayanlar da dahil, açık olan oyun
  const ACIK = (() => { const k = location.pathname.startsWith(KOK) ? location.pathname.slice(KOK.length).split('/')[0].replace(/-(.)/g, (_, c) => c.toUpperCase()) : ''; return ADLAR.includes(k) ? k : null; })();
  const KILIT = 'oyunlar-acik:';
  const cihaz = () => { let c = oku_('oyunlar-cihaz'); if(!c){ c = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); yaz_('oyunlar-cihaz', c); } return c; };
  // açık bir oyun, bellekteki eski kaydı sonradan yazıp ödülü ezer: açık oyunların ödülü bir sonraki açılışa kalır
  async function acikOyunlar(){ const a = new Set(); if(hazirOldu && ACIK) a.add(ACIK);
    try{ const adlar = new Set((await navigator.locks.query()).held.map(l => l.name).filter(n => n.startsWith(KILIT)));
      await Promise.all([...adlar].map(async n => { if(!await bosta(n)) a.add(n.slice(KILIT.length)); })); }catch(e){} return a; }
  // Kapanmış oyunun sayfasını tarayıcı geri tuşu için bellekte, kilidiyle birlikte tutabilir. Kilit istenince o sayfa bırakılır
  // ve kilit hemen gelir; gerçekten açık oyunun kilidi ise gelmez.
  const bosta = ad => navigator.locks.request(ad, {signal: AbortSignal.timeout(500)}, () => true).catch(() => false);
  // bu cihazdaki kaydın içinde olan ödüllerin kimlikleri (oyun -> liste)
  const DAHIL = 'oyunlar-odul-dahil', dahiller = () => { const d = parse(oku_(DAHIL)); return nesne(d) ? d : {}; };
  const dahil = o => { const l = dahiller()[o]; return Array.isArray(l) ? l : []; };
  const dahilYaz = (o, l) => yaz_(DAHIL, JSON.stringify({...dahiller(), [o]: [...new Set(l)]}));
  const alanAl = (o, y) => y.split('.').reduce((a, k) => a && a[k], o);
  const alanYaz = (o, y, v) => { const k = y.split('.'), s = k.pop(); let a = o; for(const x of k){ if(!nesne(a[x])) a[x] = {}; a = a[x]; } a[s] = v; };
  let son = {};                                   // en son görülen yerel metinler
  function damgala(){                             // değişen kayıtların zamanını günceller; değişen var mı döndürür
    const z = zaman(); let d = false;
    for(const o of ADLAR){ const v = ham(o); if(v !== son[o]){ if(son[o] !== undefined || !z[o]) { if(v != null){ z[o] = Date.now(); d = true; } } son[o] = v; } }
    if(d) yaz_(ZAMAN, JSON.stringify(z)); return d;
  }

  let yon = null, fb = null, db = null, auth = null, bulutVeri = null, gonderT = null;
  const yukle = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function baslat(){
    if(fb) return fb;
    const v = 'https://www.gstatic.com/firebasejs/10.14.1/';
    fb = (async () => {
      await yukle(v + 'firebase-app-compat.js'); await Promise.all([yukle(v + 'firebase-auth-compat.js'), yukle(v + 'firebase-firestore-compat.js')]);
      firebase.initializeApp(FIREBASE); auth = firebase.auth(); db = firebase.firestore();
      return firebase;
    })();
    return fb;
  }
  const belge = () => db.collection('oyuncular').doc(bulut.uid);

  // buluttakini yerele alır, yereldeki yenileri buluta yazar
  let esitleme = null;
  const esitle = sor => esitleme = esitle_(sor).finally(() => { esitleme = null; });
  async function esitle_(sor){
    if(!bulut.uid) return;
    bulut.durum = 'esitleniyor'; bildir();
    try{
      damgala();
      const snap = await belge().get(), d = snap.exists ? snap.data() : {}, b = nesne(d.kayit) ? d.kayit : {};
      const z = zaman(), yedek = {}, cakisan = [];
      for(const o of ADLAR){
        const c = b[o], yer = ham(o);
        if(!nesne(c) || typeof c.v !== 'string' || c.v === yer) continue;
        if(yer != null && c.v && !z[o + ':bulut'] && c.t && z[o]) cakisan.push(o);   // bu cihaz ilk kez bağlanıyor, iki tarafta da kayıt var
      }
      let bulutSec = true;
      if(cakisan.length && sor) bulutSec = confirm('Bu cihazda da, hesabında da kayıt var: ' + cakisan.map(o => GORUNEN[o] || o).join(', ') +
        '.\n\nTamam: hesabındaki kayıtla devam et.\nİptal: bu cihazdakiyle devam et.\n\nSeçilmeyen kayıt silinmez, bu tarayıcıda yedek olarak saklanır.');
      const acik = await acikOyunlar();
      for(const o of ADLAR){
        const c = b[o], yer = ham(o);
        if(nesne(c) && c.v === yer && Array.isArray(c.od)) dahilYaz(o, [...dahil(o), ...c.od]);
        if(nesne(c) && c.v === ''){   // başka cihazda sıfırlanmış: buradaki daha eski kayıt da yedeğe alınıp silinir
          if(yer == null || (+c.t || 0) <= (+z[o] || 0) || acik.has(o) || (hazirOldu && o === ACIK)) continue;
          if(!z[o + ':bulut']){ z[o] = Date.now(); continue; }   // bu cihaz hesaba ilk kez bağlanıyor: kendi kaydı kalır
          if(sifirYedek(o, yer)){ localStorage.removeItem(anahtar(o)); dahilYaz(o, [...dahil(o), ...(Array.isArray(c.od) ? c.od : [])]); z[o] = z[o + ':sifir'] = +c.t; }
          continue; }
        if(nesne(c) && (+c.t || 0) <= (+z[o + ':sifir'] || 0)) continue;   // sıfırlamadan önceki bulut kaydı geri gelmesin
        if(o === 'kusat'){ const n = Math.max(+yer || 0, nesne(c) ? +c.v || 0 : 0); if(n > (+yer || 0)){ yaz_(KUSAT, n); z[o] = Math.max(+z[o] || 0, +c.t || 0) || Date.now(); } continue; }   // rekor: büyük olan
        if(!nesne(c) || typeof c.v !== 'string' || c.v === yer) continue;
        const ilk = cakisan.includes(o), al = ilk ? bulutSec : !yer || (+c.t || 0) > (+z[o] || 0);
        // oyun açıksa bellekteki kaydı nasılsa üstüne yazar: buluttaki yedeğe konur
        if(al && yer && (acik.has(o) || (hazirOldu && o === ACIK))) yedek[o + ':bulut'] = c.v;
        else if(al && nesne(parse(c.v))){ if(yer) yedek[o] = yer; yaz_(anahtar(o), c.v); dahilYaz(o, Array.isArray(c.od) ? c.od : []); z[o] = +c.t || Date.now(); }
        else if(ilk && yer) yedek[o + ':bulut'] = c.v;
      }
      for(const o of ADLAR) z[o + ':bulut'] = 1;
      if(Object.keys(yedek).length) yaz_(YEDEK, JSON.stringify({tarih: new Date().toISOString(), ...(parse(oku_(YEDEK)) || {}), ...yedek}));
      yaz_(ZAMAN, JSON.stringify(z)); son = {}; for(const o of ADLAR) son[o] = ham(o);
      bulutVeri = b; await odulAl(d); await gonder(true);
    }catch(e){ bulut.durum = 'hata'; bulut.hata = e && e.code === 'permission-denied' ? 'Bulut erişimi reddedildi.' : 'Bulutla bağlantı kurulamadı.'; bildir(); }
  }
  // Yöneticinin verdiği ödülleri (oduller) ve kullanılan ödül kodlarını (kodlar alt koleksiyonu) uygular.
  // Parası olan oyunlarda ödül yalnızca o oyunun kendi sayfasında, oyun kaydı okumadan önce eklenir: açık oyun eski kaydı
  // üstüne yazamaz. Her kaydın içindeki ödüller DAHIL listesinde, buluta da kayıtla birlikte (od) gider. Buluttaki kayıt başka
  // bir cihazın ödülsüz eski kaydıyla değişirse eksik ödül sonraki açılışta yeniden eklenir; listede olan ikinci kez eklenmez.
  // alinan: kimlik = alındı; '+kimlik' = bu düzende alındı. '+' olmadan alınmış eski ödüller bitmiş sayılır.
  async function odulAl(d){
    const al = new Set(Array.isArray(d.alinan) ? d.alinan : []), oduller = (Array.isArray(d.oduller) ? d.oduller : []).filter(r => nesne(r) && r.id && Number.isFinite(+r.miktar));
    let kodlar = []; try{ kodlar = (await belge().collection('kodlar').get()).docs.filter(k => Number.isFinite(+k.data().miktar)); }catch(e){}
    await hakOdul(oduller.filter(r => HAK[r.oyun] && !al.has(r.id)), kodlar.filter(k => { const v = k.data();
      // hak bu cihazda birikir: kodun girildiği cihaz alır; orası bir gün içinde almazsa başka cihaz alabilir
      return HAK[v.oyun] && v.alindi === false && (v.cihaz === cihaz() || !v.tarih || Date.now() - v.tarih.toMillis() > 864e5); }));
    const tum = [...oduller.map(r => ({r, im: r.id, alindi: al.has(r.id)})), ...kodlar.map(k => ({r: k.data(), im: 'kod:' + k.id, ref: k.ref, alindi: k.data().alindi === true}))]
      .filter(x => para(x.r.oyun) && (!x.alindi || al.has('+' + x.im)));
    const oy = x => para(x.r.oyun)[0], eksik = tum.filter(x => !dahil(oy(x)).includes(x.im) && nesne(parse(ham(oy(x)))));
    const acik = await acikOyunlar(), bu = eksik.filter(x => oy(x) === SAYFA);   // buradan kayda yazılana kadar bekleme (await) yok
    if(bu.length && !hazirOldu && !acik.has(SAYFA)){
      const k = parse(ham(SAYFA));
      for(const x of bu){ const y = para(x.r.oyun)[1]; alanYaz(k, y, Math.max(0, (+alanAl(k, y) || 0) + +x.r.miktar)); }
      if(yaz_(anahtar(SAYFA), JSON.stringify(k))){ dahilYaz(SAYFA, [...dahil(SAYFA), ...bu.map(x => x.im)]); geldi(bu.map(x => x.r));
        duyur(bu.map(({r}) => `🎁 ${+r.miktar > 0 ? '+' : ''}${sayi(r.miktar)} ${para(r.oyun)[2]} eklendi` + (r.not ? ' · ' + r.not : '')).join('\n')); }
    } else if(bu.length) duyur('🎁 Ödülün geldi. Oyunu yenileyince eklenecek.');
    else if(!SAYFA && eksik.length){ bulut.bekleyen = [...new Set(eksik.map(x => AD_(oy(x))))]; bildir(); }
    // kayda eklendikten sonra "alındı" yazılır; burada kesilirse sonraki açılışta yalnızca bu adım tamamlanır
    const biten = tum.filter(x => dahil(oy(x)).includes(x.im) && (!x.alindi || !al.has('+' + x.im))), veri = {ad: bulut.ad, eposta: bulut.eposta};
    if(biten.length) veri.alinan = firebase.firestore.FieldValue.arrayUnion(...biten.flatMap(x => x.ref ? ['+' + x.im] : [x.im, '+' + x.im]));
    await belge().set(veri, {merge: true});
    for(const x of biten) if(x.ref && !x.alindi) await x.ref.update({alindi: true});
  }
  // Kuşat ve Takım Savaşı: ödül bu cihazda birikir. "Alındı" tek işlemde yazılır: iki cihaz aynı anda açılsa da yalnızca biri alır.
  async function hakOdul(oduller, kodlar){
    if(!oduller.length && !kodlar.length) return;
    let yeni = [];
    await db.runTransaction(async tx => {
      const p = await tx.get(belge()), al = new Set((p.exists && p.data().alinan) || []), ks = [];
      for(const k of kodlar){ const x = await tx.get(k.ref); if(x.exists && x.data().alindi === false) ks.push(x); }
      const os = oduller.filter(r => !al.has(r.id));
      yeni = [...os, ...ks.map(x => x.data())];
      if(os.length) tx.set(belge(), {alinan: firebase.firestore.FieldValue.arrayUnion(...os.map(r => r.id))}, {merge: true});
      for(const x of ks) tx.update(x.ref, {alindi: true});
    });
    for(const r of yeni){ const h = haklar(); h[r.oyun] = Math.max(0, hak(r.oyun) + +r.miktar); yaz_(HAKLAR, JSON.stringify(h)); }
    if(yeni.length) geldi(yeni);
  }
  function geldi(l){ damgala(); bulut.odul = [...(bulut.odul || []), ...l.map(r => { const p = para(r.oyun); return {...r, oyunAd: AD_(p ? p[0] : r.oyun), birim: p ? p[2] : HAK[r.oyun]}; })]; bildir(); }
  const sayi = v => Math.floor(+v || 0).toLocaleString('tr');
  const AD_ = o => o === 'takimSavasi' ? 'Takım Savaşı' : GORUNEN[o] || o;
  function duyur(t){ const k = () => { const e = document.createElement('div'); e.setAttribute('role', 'status'); e.textContent = t;
    e.style.cssText = 'white-space:pre-line;position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483647;background:#1d3a1f;color:#e6edf3;border:1px solid #2f6b34;border-radius:10px;padding:11px 18px;font:600 15px system-ui,sans-serif;pointer-events:none;max-width:90vw';
    document.body.appendChild(e); setTimeout(() => e.remove(), 6000); }; document.body ? k() : addEventListener('DOMContentLoaded', k); }

  /* ---------- ödül kodu ---------- */
  // büyük/küçük harf, boşluk, tire ve Türkçe harf farkı önemsiz: "bayram-ödülü" = "BAYRAMODULU"
  const kodSade = t => String(t || '').toLocaleUpperCase('tr').normalize('NFD').replace(/[^A-Z0-9]/g, '').slice(0, 32);
  const kodId = (oyun, kod) => oyun + '__' + kodSade(kod);
  async function kodKullan(oyun, metin){
    const hata = mesaj => ({tamam: false, mesaj}), id = kodId(oyun, metin);
    if(!BIRIM(oyun)) return hata('Bu oyunda ödül kodu kullanılamıyor.');
    if(kodSade(metin).length < 4) return hata('Kodu eksiksiz yaz.');
    if(!bulut.uid) return hata('Kod kullanmak için önce oyun listesinden Google ile giriş yap.');
    if(PARA[oyun] && !nesne(parse(ham(oyun)))) return hata('Önce oyunu biraz oyna, sonra kodu gir. Kodun harcanmadı.');   // kayıt yokken ödül eklenecek yer yok
    if(navigator.onLine === false) return hata('İnternet bağlantısı yok. Bağlanınca yeniden dene.');
    try{
      await baslat();
      const kr = db.collection('kodlar').doc(id), br = belge().collection('kodlar').doc(id);
      const k = await db.runTransaction(async tx => {
        const a = await tx.get(kr), b = await tx.get(br);
        if(b.exists) throw {soyle: 'Bu kodu daha önce kullandın.'};
        if(!a.exists) throw {soyle: 'Kod geçersiz ya da bu oyuna ait değil.'};
        const v = a.data();
        if(!v.aktif) throw {soyle: 'Bu kod artık kullanılmıyor.'};
        if(v.son && v.son.toMillis() <= Date.now()) throw {soyle: 'Bu kodun süresi dolmuş.'};
        if(v.sinir && v.kullanim >= v.sinir) throw {soyle: 'Bu kodun kullanım hakkı bitmiş.'};
        tx.set(br, {oyun, miktar: v.miktar, not: v.not, alindi: false, cihaz: cihaz(), tarih: firebase.firestore.FieldValue.serverTimestamp()});
        tx.update(kr, {kullanim: v.kullanim + 1});
        return v;
      });
      if(HAK[oyun]) await odulAl({}).catch(() => {});
      return {tamam: true, miktar: k.miktar, birim: BIRIM(oyun), hak: !!HAK[oyun], mesaj: `${sayi(k.miktar)} ${BIRIM(oyun)} kazandın!`};
    }catch(e){
      if(e && e.soyle) return hata(e.soyle);
      return hata(e && e.code === 'permission-denied' ? 'Kod şu an kullanılamıyor.' : 'Bağlantı kurulamadı. Kodu yeniden dene.');
    }
  }
  // oyunların "Ödül kodu" düğmesi bunu çağırır. Pencere kapanınca biter.
  function kodGir(oyun = SAYFA){
    if(document.getElementById('hesapKod')) return Promise.resolve();
    if(document.pointerLockElement) document.exitPointerLock();
    const p = document.createElement('dialog'); p.id = 'hesapKod'; p.setAttribute('aria-labelledby', 'hkB');
    p.innerHTML = `<style>#hesapKod{box-sizing:border-box;width:min(400px,94vw);max-height:94vh;overflow:auto;margin:auto;padding:18px;background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:14px;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;user-select:text;touch-action:auto}#hesapKod::backdrop{background:rgba(0,0,0,.65)}
#hesapKod h2{margin:0 0 4px;font-size:19px;color:inherit}#hesapKod p{margin:0 0 12px;color:#8b949e}#hesapKod input{box-sizing:border-box;width:100%;font:600 18px system-ui,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#e6edf3;background:#0d1117;border:1px solid #30363d;border-radius:9px;padding:11px;margin:0}
#hesapKod #hkM{min-height:22px;margin:10px 0;font-weight:600;color:#f0605a}#hesapKod #hkM.ok{color:#7bd651}#hesapKod .s{display:flex;gap:10px}#hesapKod button{flex:1;min-height:46px;margin:0;font:600 15px system-ui,sans-serif;color:#e6edf3;background:#1f262e;border:1px solid #30363d;border-radius:9px;cursor:pointer}#hesapKod button.a{background:#1d3a1f;border-color:#2f6b34}#hesapKod button:disabled{opacity:.5}#hesapKod [hidden]{display:none!important}</style>
<form><h2 id="hkB">Ödül kodu</h2><p>${AD_(oyun)} · her kod bir kez kullanılır</p><input id="hkK" aria-label="Ödül kodu" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="KODU YAZ"><div id="hkM" role="status"></div><div class="s"><button type="button" id="hkX">Kapat</button><button class="a" id="hkT">Kullan</button></div></form>`;
    document.body.appendChild(p);
    const $ = i => p.querySelector('#' + i); let yenile = false;
    const yaz = (t, ok) => { $('hkM').textContent = t; $('hkM').className = ok ? 'ok' : ''; };
    for(const t of ['keydown', 'keyup', 'keypress', 'mousedown', 'mouseup', 'click', 'wheel', 'pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend']) p.addEventListener(t, e => e.stopPropagation());   // oyun tuşları ve dokunuşları duymasın
    if(!bulut.uid){ $('hkK').hidden = true; yaz('Kod kullanmak için oyun listesinden Google ile giriş yap.'); $('hkT').textContent = 'Oyun listesi'; }
    p.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      if(yenile) return location.reload();
      if($('hkK').hidden) return void(location.href = KOK);
      $('hkT').disabled = true; yaz('Kontrol ediliyor…', true);
      const s = await kodKullan(oyun, $('hkK').value); $('hkT').disabled = false;
      if(!s.tamam){ yaz(s.mesaj); $('hkK').select(); return; }
      $('hkK').value = '';
      if(s.hak) return yaz(s.mesaj + ' Sonraki oyununda kullanılacak.', true);
      yenile = true; $('hkK').hidden = true; $('hkT').textContent = 'Yenile ve al'; $('hkX').textContent = 'Sonra';
      yaz(s.mesaj + ' Oyun yenilenince eklenir. “Sonra” dersen oyunu bir sonraki açışında eklenir. Oyun başka sekmede de açıksa onu kapat.', true);
    };
    return new Promise(bit => { $('hkX').onclick = () => p.close(); p.addEventListener('close', () => { p.remove(); bit(); }); p.showModal(); ($('hkK').hidden ? $('hkT') : $('hkK')).focus(); });
  }
  // yereldeki, buluttakinden yeni kayıtları gönderir
  async function gonder(hemen){
    if(!bulut.uid || !db) return;
    if(!hemen){ clearTimeout(gonderT); gonderT = setTimeout(() => gonder(true), 2500); return; }
    const z = zaman(), b = bulutVeri || {}, yeni = {};
    for(const o of ADLAR){ const v = ham(o) ?? (z[o + ':sifir'] && b[o] ? '' : null); if(v != null && (!b[o] || b[o].v !== v) && (+z[o] || 0) >= (+(b[o] && b[o].t) || 0)) yeni[o] = {v, t: +z[o] || Date.now(), od: dahil(o)}; }
    if(!Object.keys(yeni).length){ bulut.durum = 'esit'; bildir(); return; }
    bulut.durum = 'esitleniyor'; bildir();
    try{ await belge().set({kayit: yeni, guncel: firebase.firestore.FieldValue.serverTimestamp()}, {merge: true}); bulutVeri = {...b, ...yeni}; bulut.durum = 'esit'; }
    catch(e){ bulut.durum = 'hata'; bulut.hata = 'Kayıt buluta yazılamadı; sonra yeniden denenecek.'; }
    bildir();
  }

  /* ---------- sıfırlama ---------- */
  // Kayıt silinmeden önce YEDEK'e konur (geri alınabilir). Buluta boş kayıt yazılır: öbür cihazlar da sıfırlandığını böyle anlar.
  // DAHIL listesi durur: daha önce alınmış ödüller sıfırlanan oyuna yeniden eklenmez.
  const sifirYedek = (o, v) => yaz_(YEDEK, JSON.stringify({...(parse(oku_(YEDEK)) || {}), [o + ':sifir']: v}));
  const sifirYedegi = o => { const y = parse(oku_(YEDEK)); return nesne(y) && typeof y[o + ':sifir'] === 'string' ? y[o + ':sifir'] : null; };
  const bekle_ = (p, ms) => Promise.race([Promise.resolve(p).then(() => true, () => true), new Promise(r => setTimeout(r, ms, false))]);
  async function kayitDegistir(o, yap){   // hata metni ya da '' döndürür
    if(!ADLAR.includes(o)) return 'Bu oyun sıfırlanamıyor.';
    if(esitleme && !await bekle_(esitleme, 10000)) return 'Kayıtlar hâlâ eşitleniyor. Biraz sonra yeniden dene.';
    if((await acikOyunlar()).has(o)) return GORUNEN[o] + ' başka bir sekmede açık. Önce o sekmeyi kapat.';
    damgala();
    const z = zaman(), h = yap(z); if(h) return h;
    yaz_(ZAMAN, JSON.stringify(z)); son[o] = ham(o);
    if(bulut.uid) await bekle_(gonder(true), 5000);
    return '';
  }
  const sifirla = o => kayitDegistir(o, z => {
    const v = ham(o); if(v == null) return 'Bu oyunda kayıt yok.';
    if(!sifirYedek(o, v)) return 'Kaydın yedeği alınamadı, sıfırlanmadı.';
    localStorage.removeItem(anahtar(o)); z[o] = z[o + ':sifir'] = Math.max(Date.now(), (+z[o] || 0) + 1);
  });
  const sifirGeri = o => kayitDegistir(o, z => {
    const v = sifirYedegi(o); if(v == null) return 'Geri alınacak kayıt yok.';
    if(ham(o) != null) return 'Oyunda yeni bir kayıt var; eski kayıt geri getirilmedi.';
    if(!yaz_(anahtar(o), v)) return 'Kayıt yazılamadı.';
    z[o] = Math.max(Date.now(), (+z[o] || 0) + 1); delete z[o + ':sifir'];
    const y = parse(oku_(YEDEK)); delete y[o + ':sifir']; yaz_(YEDEK, JSON.stringify(y));
  });
  // Oyun menülerindeki "Oyun listesi" bağlantısının yanına "Sıfırla" koyar. Sıfırlama listede yapılır: oyun o sırada
  // kapanmış olur, bellekteki eski kaydı geri yazamaz.
  if(ACIK){
    const hizala = (a, s) => { const p = a.getBoundingClientRect(), r = s.getBoundingClientRect(); if(r.width) s.style.marginLeft = r.top >= p.bottom - 2 ? '0' : ''; };   // alt satıra düştüyse girinti olmaz
    const izlenen = new WeakSet(), koy = () => document.querySelectorAll('a[href="../"]').forEach(a => {
      if(a.classList.contains('dg') || !/Oyun/.test(a.textContent)) return;
      const ust = a.parentElement;
      if(!izlenen.has(ust)){ izlenen.add(ust); new MutationObserver(koy).observe(ust, {childList: true}); }
      const var_ = ust.querySelector('a.hsSifir'); if(var_) return hizala(a, var_);
      const s = a.cloneNode(false); s.removeAttribute('id'); s.classList.add('hsSifir'); s.href = '../?sifirla=' + ACIK; s.textContent = 'Sıfırla';
      a.after(s); hizala(a, s); });
    addEventListener('DOMContentLoaded', koy); setInterval(koy, 1500);
    st.textContent += 'a.hsSifir{margin-left:14px}';
  }

  let hazirla, hazirOldu = false;
  const ready = new Promise(r => { hazirla = () => { if(hazirOldu) return; hazirOldu = true;
    if(ACIK) try{ navigator.locks.request(KILIT + ACIK, {mode: 'shared'}, () => new Promise(() => {})).catch(() => {}); }catch(e){}
    r(); }; });
  async function ac(){
    damgala();
    if(!FIREBASE || oku_(BAGLI) !== '1') return hazirla();       // giriş yapılmamış: bulutu hiç yükleme
    const bekle = setTimeout(hazirla, 6000);                      // bağlantı yoksa oyunları bekletme
    try{
      await baslat();
      const u = await new Promise(r => { const k = auth.onAuthStateChanged(x => { k(); r(x); }); });
      if(u){ bulut.uid = u.uid; bulut.ad = u.displayName || u.email || 'Hesap'; bulut.eposta = u.email || ''; await esitle(false); } else { yaz_(BAGLI, '0'); bulut.durum = 'kapali'; bildir(); }
    }catch(e){ bulut.durum = 'hata'; bulut.hata = 'Bulut yüklenemedi; oyunlar bu cihazdaki kayıtla açılıyor.'; bildir(); }
    clearTimeout(bekle); hazirla(); izle();
  }
  // oynarken değişenleri düzenli aralıklarla ve sekme gizlenince gönder
  let izleniyor = false;
  function izle(){
    if(izleniyor) return; izleniyor = true;
    setInterval(() => { if(bulut.uid && damgala()) gonder(); }, 4000);
    document.addEventListener('visibilitychange', () => { if(document.hidden && bulut.uid){ damgala(); gonder(true); } });
    addEventListener('storage', e => { if(bulut.uid && e.key && e.key !== ZAMAN && damgala()) gonder(); });
  }
  ac();

  async function girisGoogle(){
    if(!FIREBASE) return 'Bulut kaydı henüz kurulmadı.';
    try{
      await baslat(); const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'});
      const r = await auth.signInWithPopup(p); yaz_(BAGLI, '1'); bulut.uid = r.user.uid; bulut.ad = r.user.displayName || r.user.email || 'Hesap'; bulut.eposta = r.user.email || '';
      izle();
      await esitle(true); return '';
    }catch(e){
      if(e && /popup-closed|cancelled-popup/.test(e.code)) return 'Giriş penceresi kapatıldı.';
      if(e && e.code === 'auth/popup-blocked') return 'Tarayıcı giriş penceresini engelledi; bu site için açılır pencerelere izin ver.';
      if(e && e.code === 'auth/unauthorized-domain') return 'Bu adres Firebase\'de izinli değil.';
      return 'Giriş yapılamadı' + (e && e.code ? ' (' + e.code + ')' : '') + '.';
    }
  }
  async function cikis(){ if(!auth) return; await gonder(true); await auth.signOut(); yaz_(BAGLI, '0'); bulut.uid = null; bulut.ad = ''; yon = null; bulut.durum = 'kapali'; bildir(); }

  const yok = async () => 'Bu sürümde üyelik yok.';
  return {ukey, register: yok, login: yok, current: () => AD, logout(){}, ready, esitle: () => gonder(true),
    disaAktar, oku, geriYukle, kodGir, hak, hakAl, sifirla, sifirGeri, kayitVar: o => ham(o) != null, geriAlinir: o => ham(o) == null && sifirYedegi(o) != null,
    bulut: {durum: () => bulut, dinle: f => { dinleyen.add(f); f(bulut); }, girisGoogle, cikis,
      baglanti: async () => { await baslat(); return {db, auth}; }, PARA, EKPARA, HAK, GORUNEN, kodSade, kodId,
      // yönetici kim olduğu sitede yazmaz: yalnızca Firestore kuralları bilir; listeyi okuyabilen yöneticidir
      yoneticiMi: () => yon || (yon = !bulut.uid ? Promise.resolve(false) : db.collection('oyuncular').limit(1).get().then(() => true, () => false))}};
})();
