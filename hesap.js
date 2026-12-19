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
  const AD = 'Misafir', K = 'misafir';
  const OYUN = {zombiCati: 'zombiCati.save.', kuleSavunma: 'kuleSavunma.save.', sonHat: 'sonHat.save.', kordugum: 'kordugum.save.',
    colunDibi: 'colunDibi.save.', fenerFilosu: 'fenerFilosu.save.', ayTozu: 'ayTozu.save.'};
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
  const GORUNEN = {zombiCati:'Çatıda Son Direniş', kuleSavunma:'Kule Savunma', sonHat:'Son Hat', kordugum:'Kördüğüm', kusat:'Kuşat', takimSavasi:'Takım Savaşı ayarları', colunDibi:'Çölün Dibi', fenerFilosu:'Fener Filosu', ayTozu:'Ay Tozu'};
  // yönetici ödülü verilebilen para birimleri: oyun -> [kayıttaki alan, görünen ad]
  const PARA = {zombiCati:['money','para'], kuleSavunma:['meta.stars','yıldız'], sonHat:['stars','yıldız'], kordugum:['sinyal','sinyal'], colunDibi:['para','altın'], fenerFilosu:['kredi','kredi'], ayTozu:['para','dolar']};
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
  async function esitle(sor){
    if(!bulut.uid) return;
    bulut.durum = 'esitleniyor'; bildir();
    try{
      damgala();
      const snap = await belge().get(), d = snap.exists ? snap.data() : {}, b = nesne(d.kayit) ? d.kayit : {};
      const z = zaman(), yedek = {}, cakisan = [];
      for(const o of ADLAR){
        const c = b[o], yer = ham(o);
        if(!nesne(c) || typeof c.v !== 'string' || c.v === yer) continue;
        if(yer != null && !z[o + ':bulut'] && c.t && z[o]) cakisan.push(o);   // bu cihaz ilk kez bağlanıyor, iki tarafta da kayıt var
      }
      let bulutSec = true;
      if(cakisan.length && sor) bulutSec = confirm('Bu cihazda da, hesabında da kayıt var: ' + cakisan.map(o => GORUNEN[o] || o).join(', ') +
        '.\n\nTamam: hesabındaki kayıtla devam et.\nİptal: bu cihazdakiyle devam et.\n\nSeçilmeyen kayıt silinmez, bu tarayıcıda yedek olarak saklanır.');
      for(const o of ADLAR){
        const c = b[o], yer = ham(o);
        if(o === 'kusat'){ const n = Math.max(+yer || 0, nesne(c) ? +c.v || 0 : 0); if(n > (+yer || 0)) yaz_(KUSAT, n); continue; }   // rekor: büyük olan
        if(!nesne(c) || typeof c.v !== 'string' || c.v === yer) continue;
        const ilk = cakisan.includes(o), al = ilk ? bulutSec : !yer || (+c.t || 0) > (+z[o] || 0);
        if(al && nesne(parse(c.v))){ if(yer) yedek[o] = yer; yaz_(anahtar(o), c.v); z[o] = +c.t || Date.now(); }
        else if(ilk && yer) yedek[o + ':bulut'] = c.v;
      }
      for(const o of ADLAR) z[o + ':bulut'] = 1;
      if(Object.keys(yedek).length) yaz_(YEDEK, JSON.stringify({tarih: new Date().toISOString(), ...(parse(oku_(YEDEK)) || {}), ...yedek}));
      yaz_(ZAMAN, JSON.stringify(z)); son = {}; for(const o of ADLAR) son[o] = ham(o);
      bulutVeri = b; await odulAl(d); await gonder(true);
    }catch(e){ bulut.durum = 'hata'; bulut.hata = e && e.code === 'permission-denied' ? 'Bulut erişimi reddedildi.' : 'Bulutla bağlantı kurulamadı.'; bildir(); }
  }
  // yöneticinin verdiği ödülleri bir kez uygular. Önce buluta "alındı" yazılır, sonra kayda eklenir:
  // böylece aynı ödül iki kez eklenmez. Oyunun kaydı bu cihazda yoksa ödül bekler.
  async function odulAl(d){
    const alinan = new Set(Array.isArray(d.alinan) ? d.alinan : []), yeni = [];
    for(const r of Array.isArray(d.oduller) ? d.oduller : []){
      if(!nesne(r) || !r.id || alinan.has(r.id) || !PARA[r.oyun] || !Number.isFinite(+r.miktar)) continue;
      if(nesne(parse(ham(r.oyun)))) yeni.push(r);
    }
    const veri = {ad: bulut.ad, eposta: bulut.eposta};
    if(yeni.length) veri.alinan = firebase.firestore.FieldValue.arrayUnion(...yeni.map(r => r.id));
    await belge().set(veri, {merge: true});
    for(const r of yeni){
      const k = parse(ham(r.oyun)), y = PARA[r.oyun][0];
      alanYaz(k, y, Math.max(0, (+alanAl(k, y) || 0) + +r.miktar)); yaz_(anahtar(r.oyun), JSON.stringify(k));
    }
    if(yeni.length){ damgala(); bulut.odul = yeni.map(r => ({...r, oyunAd: GORUNEN[r.oyun] || r.oyun, birim: PARA[r.oyun][1]})); bildir(); }
  }
  // yereldeki, buluttakinden yeni kayıtları gönderir
  async function gonder(hemen){
    if(!bulut.uid || !db) return;
    if(!hemen){ clearTimeout(gonderT); gonderT = setTimeout(() => gonder(true), 2500); return; }
    const z = zaman(), b = bulutVeri || {}, yeni = {};
    for(const o of ADLAR){ const v = ham(o); if(v != null && (!b[o] || b[o].v !== v) && (+z[o] || 0) >= (+(b[o] && b[o].t) || 0)) yeni[o] = {v, t: +z[o] || Date.now()}; }
    if(!Object.keys(yeni).length){ bulut.durum = 'esit'; bildir(); return; }
    bulut.durum = 'esitleniyor'; bildir();
    try{ await belge().set({kayit: yeni, guncel: firebase.firestore.FieldValue.serverTimestamp()}, {merge: true}); bulutVeri = {...b, ...yeni}; bulut.durum = 'esit'; }
    catch(e){ bulut.durum = 'hata'; bulut.hata = 'Kayıt buluta yazılamadı; sonra yeniden denenecek.'; }
    bildir();
  }

  let hazirla;
  const ready = new Promise(r => { hazirla = r; });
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
    disaAktar, oku, geriYukle,
    bulut: {durum: () => bulut, dinle: f => { dinleyen.add(f); f(bulut); }, girisGoogle, cikis,
      baglanti: async () => { await baslat(); return {db, auth}; }, PARA, GORUNEN,
      // yönetici kim olduğu sitede yazmaz: yalnızca Firestore kuralları bilir; listeyi okuyabilen yöneticidir
      yoneticiMi: () => yon || (yon = !bulut.uid ? Promise.resolve(false) : db.collection('oyuncular').limit(1).get().then(() => true, () => false))}};
})();
