'use strict';
/* Fener Filosu - çevrim içi oyuncular (Firebase Realtime Database, filo/<harita>/<uid>).
   Google ile giriş yapmış oyuncular aynı haritada birbirini görür. Yaratıklar
   ortak yerde doğar: herkes kendi verdiği hasarı yollar, can bu hasarların toplamından bulunur. Baskın kişiseldir. */
const AG = (() => {
  const KOK = 'https://oyunlar-2f48e-default-rtdb.europe-west1.firebasedatabase.app', SDK = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js';
  const ARA = 330, NABIZ = 15000, ESKI = 45000, EN_COK = 24;
  const A = {durum: 'kapali'}; let vt = null, uid = null, TS = null, har = null, ben = null, liste = null, bagli = false, fark = 0, sonY = '', sonT = 0, yanlis = 0, uyku = null, basliyor = false;
  const say_ = (v, a, b, y = a) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : y, tam = (v, a, b) => Math.round(say_(v, a, b));
  const temiz = s => String(s == null ? '' : s).replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  A.temiz = temiz;
  const simdi = () => Date.now() + fark;

  const sayilar = (a, n) => { const s = a.slice(0, n).map(Number); return s.length === n && s.every(Number.isFinite) ? s : null; };
  // gelen kayıt güvenilmezdir: her değer sınırlanır
  function coz(v){
    if(!v || typeof v !== 'object' || typeof v.p !== 'string') return null; const n = v.p.slice(0, 90).split(',').map(Number); if(n.length < 7 || n.slice(0, 7).some(x => !Number.isFinite(x))) return null;
    const k = n.length >= 9 && Number.isFinite(n[7]) && Number.isFinite(n[8]);
    return {ad: temiz(v.ad) || 'Pilot', sv: tam(v.sv, 1, 30), gemi: tam(v.g, 0, GEMILER.length - 1), boya: tam(v.b, 0, BOYALAR.length - 1), dron: tam(v.d, 0, 8), t: say_(v.t, 0, 1e15),
      x: say_(n[0], -EN / 2, EN / 2), z: say_(n[1], -BOY / 2, BOY / 2), vx: say_(n[2], -90, 90), vz: say_(n[3], -90, 90), a: say_(n[4], -10, 10), can: say_(n[5], 0, 100) / 100, kalkan: say_(n[6], 0, 100) / 100,
      h: k ? {x: say_(n[7], -EN, EN), z: say_(n[8], -BOY, BOY)} : null, c: tam(n[9] || 0, 0, 4),
      y: typeof v.y === 'string' ? sayilar(v.y.split(','), 5) : null, o: typeof v.o === 'string' ? v.o.split('|')[0].split(';').slice(0, 5).map(s => sayilar(s.split(':'), 2)).filter(Boolean) : [], bas: typeof v.o === 'string' && v.o.includes('|') ? sayilar(v.o.split('|')[1].split(','), 3) : null};
  }
  const CEPLER = ['x1', 'x2', 'x3', 'x4', 'em'];
  // bu oyuncunun ve kendi yapay pilotlarının yaratığa verdiği hasar
  const yerel = e => { let t = 0; for(const [k, v] of e.pay) if(!k.uzak) t += v; return t; };
  function paket(){
    const p = G.ben, f = (v, b = 1) => +v.toFixed(b), dur = !!menuAc || !!penAc, y = [f(p.x), f(p.z), dur ? 0 : f(p.vx), dur ? 0 : f(p.vz), f(p.a, 2), Math.round(p.can / p.enCan * 100), Math.round(p.kalkan / (p.enKalkan || 1) * 100)];
    if(!dur && !p.olu && p.icerde && p.hedef) y.push(f(p.hedef.x), f(p.hedef.z), CEPLER.indexOf(S.sec));
    const e = p.hedef, yr = !dur && !p.olu && e && e.no != null ? yerel(e) : 0, ek = {}; if(yr > 0 || (yr === 0 && p.icerde && e && e.no != null)) ek.y = [e.no, e.gen, Math.round(yr), f(e.x), f(e.z)].join(','); const E = G.etk, b = E && E.ort ? [etkAsama(), E.id, Math.round(E.gc)] : G.etkSon && !G.etkSon.ok && G.t - G.etkSon.t < 10 ? [8, G.etkSon.id, 0] : null; if(G.oldu.length || b) ek.o = G.oldu.slice(-4).map(o => o.join(':')).join(';') + (b ? '|' + b.join(',') : '');
    return {...ek, ad: temiz(S.pad) || 'Pilot', sv: SV(), g: S.gemi, b: S.boya[S.gemi] || 0, d: S.dron, p: y.join(',')};
  }

  function gelen(id, v){
    if(!G || id === uid) return; const d = coz(v); if(!d || simdi() - d.t > ESKI) return; let p = G.uzak.get(id);
    if(p && (p.gemi !== d.gemi || p.boya !== d.boya || p.dronlar.length !== d.dron)){ d.eski = p; pilotSil(p); G.uzak.delete(id); p = null; }
    if(!p){
      if(G.uzak.size >= EN_COK) return; p = pilotKur({uzak: 1, id, ad: d.ad, gemi: d.gemi, boya: d.boya, dron: d.dron, x: d.x, z: d.z, a: d.a}); p.enCan = p.enKalkan = 1; G.uzak.set(id, p);
      if(d.eski){ const b = G.etk && G.etk.has; if(b && b.has(d.eski)){ b.set(p, b.get(d.eski)); b.delete(d.eski); } for(const e of G.dusman){ if(e.pay.has(d.eski)){ e.pay.set(p, e.pay.get(d.eski)); e.pay.delete(d.eski); } if(e.kin === d.eski) e.kin = p; } } else telsiz('Telsiz', `${d.ad} bu haritada.`);
    }
    p.ad = d.ad; p.sv = d.sv; p.ag = {x: d.x, z: d.z, vx: d.vx, vz: d.vz, a: d.a, h: d.h, c: d.c, y: 0}; p.t = d.t; p.can = d.can; p.kalkan = d.kalkan;
    const olu = d.can <= 0 ? 1 : 0; if(olu !== p.olu){ p.olu = olu; if(olu) M.patla(p.x, p.z, 2.4); p.g.visible = !olu; p.dronlar.forEach(q => q.visible = !olu); p.iz.forEach(i => { i.m.visible = !olu; i.sifirla(); }); if(!olu){ p.x = d.x; p.z = d.z; } }
    if(d.bas && d.bas[0] >= 0 && d.bas[0] <= 8) etkinlikEs(p, d.bas.map(x => Math.min(1e9, Math.abs(x))));
    for(const [no, gen] of d.o){ const e = canavar(no, gen); if(e) uzakVur(e, 0, p, 1); }
    p.vurdu = null; if(d.y){ const [no, gen, has, x, z] = d.y, e = canavar(no, gen); if(e){ p.vurdu = e; const y = yerel(e), fz = has - (e.pay.get(p) || 0); if(has >= y){ e.agX = kis(x, -EN / 2, EN / 2); e.agZ = kis(z, -BOY / 2, BOY / 2); e.agT = G.t; if(!e.kin || e.kin.uzak) e.kin = p; } if(fz > 0) uzakVur(e, fz, p); } }
    if(menuAc === 'ekip' && d.ad !== p.gAd){ p.gAd = d.ad; menuCiz(); }
  }
  // numarası ve doğuş sırası verilen yaratık; karşı taraf daha ilerideyse buradaki ona yetişir
  function canavar(no, gen){
    let e = G.dusman.find(q => q.no === no && !q.olu); if(no >= 1000) return e && e.gen === gen ? e : null; if(e && e.gen >= gen) return e.gen === gen ? e : null; if(gen < 0 || gen > 1e6) return null;
    const b = G.dogan.find(q => q.no === no), k = e || b; if(!k || (b && b.gen > gen)) return null; if(e){ if(G.ben.hedef === e) kilitle(null); e.olu = 1; M.sahne.remove(e.g); } else G.dogan = G.dogan.filter(q => q !== b);
    const y = yaratikYer(no, gen); return dusmanKur(k.t, y.x, y.z, {lord: e ? e.lord : b.l, no, gen});
  }
  function giden(id){ const p = G && G.uzak.get(id); if(p){ pilotSil(p); G.uzak.delete(id); for(const e of G.dusman) if(e.kin === p) e.kin = null; if(menuAc === 'ekip') menuCiz(); } }

  // her karede: gelen iki konum arasını yumuşatır, ateşi çizer
  A.adim = dt => {
    for(const [id, p] of G.uzak){
      const u = p.ag; u.y += dt; p.acT = (p.acT || 0) + dt; if(p.acT > 2){ p.acT = 0; if(simdi() - p.t > ESKI){ giden(id); continue; } } if(p.olu) continue;
      const k = u.y < 1 ? 1 : 0; u.x += u.vx * k * dt; u.z += u.vz * k * dt; const w = Math.min(1, dt * 7); if(Math.hypot(u.x - p.x, u.z - p.z) > 45){ p.x = u.x; p.z = u.z; p.iz.forEach(i => i.sifirla()); } p.x += (u.x - p.x) * w; p.z += (u.z - p.z) * w; p.vx = u.vx * k; p.vz = u.vz * k;
      p.ates -= dt; if(u.h && u.y < 1.5 && p.ates <= 0){ p.ates = .9; volta(p, p.vurdu && !p.vurdu.olu ? p.vurdu : {x: u.h.x, z: u.h.z, r: 2, olu: 0}, 0, CEP[CEPLER[u.c]].r, p.gemi > 2 ? 4 : 2); if(uz(p, G.ben) < 45) SES.lazer(.3); }
      pilotCiz(p, dt, u.a);
    }
  };

  /* ---------- bağlantı ---------- */
  const istek = () => S.ayar.ag !== 0;
  function hata(e){ if(++yanlis < 3) return; console.warn('çevrim içi', e && (e.code || e.message)); A.kapat('hata'); }
  function yolla(zorla){
    if(!G || !ben || !bagli || document.hidden) return; if(har !== S.harita) return A.gir(); const v = paket(), s = JSON.stringify(v), n = Date.now(); if(!zorla && s === sonY && n - sonT < NABIZ) return; sonY = s; sonT = n;
    ben.set({...v, t: TS}).then(() => { yanlis = 0; if(A.durum !== 'acik' && vt){ A.durum = 'acik'; if((menuAc === 'profil' || menuAc === 'ekip')) menuCiz(); } }, hata);
  }
  function ayril(){ if(liste){ liste.off(); liste = null; } if(ben){ ben.onDisconnect().cancel().catch(() => {}); ben.remove().catch(() => {}); ben = null; } har = null; if(G) for(const id of [...G.uzak.keys()]) giden(id); }
  // bulunulan haritanın odasına geçer
  A.gir = () => {
    if(!vt || !G) return; ayril(); har = S.harita; ben = vt.ref(`filo/${har}/${uid}`); liste = vt.ref('filo/' + har); const h = har, al = s => { if(h === har) gelen(s.key, s.val()); };
    liste.on('child_added', al, hata); liste.on('child_changed', al); liste.on('child_removed', s => { if(h === har) giden(s.key); }); if(bagli){ ben.onDisconnect().remove().catch(() => {}); yolla(1); }
  };
  A.kapat = (d = 'kapali') => { EKIP.birak(); ayril(); if(vt){ vt.ref('.info/connected').off(); vt.ref('.info/serverTimeOffset').off(); try{ vt.goOffline(); }catch(e){} } vt = null; bagli = false; A.durum = d; if((menuAc === 'profil' || menuAc === 'ekip')) menuCiz(); };
  A.simdi = simdi; A.kim = () => uid;
  A.say = () => A.durum === 'acik' && G ? [...G.uzak.values()].length + 1 : 0;
  A.baslat = async deneme => {
    if(vt || basliyor || !G || !istek() || A.durum === 'hata') return; const u = deneme ? deneme.uid : HESAP.bulut.durum().uid; if(!u){ A.durum = 'giris'; return; } basliyor = true; A.durum = 'baglaniyor';
    try{
      let d = deneme && deneme.vt; if(!d){ await HESAP.bulut.baglanti(); if(!firebase.database) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = SDK; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); d = firebase.app().database(KOK); d.goOnline(); }
      TS = deneme ? deneme.TS : firebase.database.ServerValue.TIMESTAMP; vt = d; uid = u; yanlis = 0; sonY = '';
      vt.ref('.info/serverTimeOffset').on('value', s => { fark = +s.val() || 0; });
      vt.ref('.info/connected').on('value', s => { bagli = !!s.val(); if(bagli && ben){ ben.onDisconnect().remove().catch(() => {}); yolla(1); } });
      A.gir(); EKIP.baslat(vt, uid, TS);
    }catch(e){ console.warn('çevrim içi', e && e.message); vt = null; A.durum = 'hata'; }
    basliyor = false; if((menuAc === 'profil' || menuAc === 'ekip')) menuCiz();
  };
  setInterval(() => yolla(), ARA);
  // sekme arkadayken oyun durur: gemi haritadan çekilir, bir dakika sonra bağlantı da bırakılır
  document.addEventListener('visibilitychange', () => { if(!vt) return; if(document.hidden){ if(ben) ben.remove().catch(() => {}); uyku = setTimeout(() => { if(vt) vt.goOffline(); }, 60000); } else { clearTimeout(uyku); vt.goOnline(); sonY = ''; yolla(1); } });
  addEventListener('pagehide', () => { if(ben) ben.remove().catch(() => {}); });
  A.metin = () => ({kapali: 'Kapalı', giris: 'Diğer oyuncuları görmek için oyun listesinden Google ile giriş yap.', baglaniyor: 'Bağlanıyor', hata: 'Şu an bağlanılamıyor. Oyunu tek başına sürdürebilirsin.', acik: `Bağlı. Bu haritada ${A.say()} oyuncu var.`}[A.durum]);
  return A;
})();

/* ---------- ekip: filogrup/<lider>/<uid>, davet: filodavet/<kime>/<lider> ---------- */
const EKIP = (() => {
  const E = {uye: {}, davet: null, EN: 5}; let vt = null, uid = null, TS = null, ref = null, dav = null, girdi = false, sonY = '', sonT = 0, mSira = 0; const yok = new Set(), msj = {};
  const temiz = AG.temiz, ciz = () => { if(menuAc === 'ekip') menuCiz(); davetCiz(); };
  E.MESAJ = ['Yanıma gelin.', 'Lord burada!', 'Baskına gidelim.', 'Yardım edin!', 'Üsse dönüyorum.', 'Teşekkürler!'];
  E.id = () => vt && S.ekip || null; E.lider = () => !!uid && S.ekip === uid;
  E.ekipte = id => !!(vt && S.ekip && id !== uid && E.uye[id]);
  E.liste = () => Object.entries(E.uye).map(([id, u]) => ({id, ...u})).sort((a, b) => (b.id === S.ekip) - (a.id === S.ekip) || (a.ad < b.ad ? -1 : 1));
  E.yakin = r => { let n = 0; for(const [id, p] of G.uzak) if(E.ekipte(id) && !p.olu && uz(p, G.ben) < r) n++; return n; };
  // ekibin ortak baskını: 8 dakikada bir, ilk dakikası duyuru. Harita ekipteki en düşük seviyeye göre seçilir
  E.baskin = () => { const L = Object.values(E.uye); if(!vt || !S.ekip || L.length < 2 || L.filter(u => AG.simdi() - u.t < 60000).length < 2) return null; const n = AG.simdi() / 1000, k = Math.floor(n / 480), sv = Math.min(...L.map(u => u.sv)), a = HARITA.map((h, i) => i).filter(i => i > 0 && HARITA[i].sv <= sv); if(!a.length) return null; return {id: k % 1000, yer: a[a.length - 1 - (a.length > 2 ? k % 2 : 0)], t: 60 - (n - k * 480)}; };
  const kendim = () => ({ad: temiz(S.pad) || 'Pilot', sv: SV(), h: S.harita, c: Math.round(G.ben.can / G.ben.enCan * 100), m: E.sonM || ''});
  function yaz(zorla){ if(!ref || !G || document.hidden) return Promise.resolve(); const v = kendim(), s = JSON.stringify(v), n = Date.now(); if(!zorla && (s === sonY ? n - sonT < 20000 : n - sonT < 2500)) return Promise.resolve(); sonY = s; sonT = n; return ref.child(uid).set({...v, t: TS}); }
  function kop(){ if(ref) ref.off(); ref = null; E.uye = {}; girdi = false; sonY = ''; }
  function dinle(){
    const r = ref = vt.ref('filogrup/' + S.ekip);
    r.on('value', s => {
      if(ref !== r) return; const v = s.val() || {}, o = {}; for(const id in v){ const u = v[id]; if(!u || typeof u !== 'object' || Object.keys(o).length >= E.EN) continue; o[id] = {ad: temiz(u.ad) || 'Pilot', sv: kis(+u.sv || 1, 1, 30) | 0, h: kis(+u.h || 0, 0, HARITA.length - 1) | 0, c: kis(+u.c || 0, 0, 100), t: +u.t || 0, m: String(u.m || '').slice(0, 12)}; }
      if(o[uid]) girdi = true; else if(girdi){ kop(); S.ekip = ''; kaydet(); akis('Ekipten ayrıldın'); return ciz(); }
      for(const id in o) if(id !== uid){ const e = E.uye[id]; if(girdi && !e && Object.keys(E.uye).length) akis(o[id].ad + ' ekibe katıldı'); if(o[id].m && msj[id] !== o[id].m){ const i = +o[id].m.split(',')[0]; if(id in msj && E.MESAJ[i]){ telsiz(o[id].ad, E.MESAJ[i]); uyar(`${o[id].ad}: ${E.MESAJ[i]}`); SES.tik(); } msj[id] = o[id].m; } else if(!(id in msj)) msj[id] = o[id].m; }
      for(const id in E.uye) if(!o[id] && id !== uid) akis(E.uye[id].ad + ' ekipten ayrıldı');
      E.uye = o; ciz();
    }, () => { kop(); S.ekip = ''; ciz(); });
  }
  E.baslat = (v, u, ts) => {
    vt = v; uid = u; TS = ts; if(S.ekip){ dinle(); yaz(1).catch(() => { kop(); S.ekip = ''; kaydet(); ciz(); }); }
    dav = vt.ref('filodavet/' + uid); const gel = s => { const d = s.val(), id = s.key; if(!d || yok.has(id) || AG.simdi() - d.t > 180000 || E.liste().length > 1 || id === S.ekip) return; E.davet = {id, ad: temiz(d.ad) || 'Pilot'}; SES.uyari(); ciz(); }; dav.on('child_added', gel, () => {}); dav.on('child_changed', gel); dav.on('child_removed', s => { if(E.davet && E.davet.id === s.key){ E.davet = null; ciz(); } });
  };
  E.birak = () => { if(dav) dav.off(); dav = null; kop(); E.davet = null; vt = null; davetCiz(); };
  const olmadi = () => uyar('Ekip sunucusuna ulaşılamadı, yeniden dene.');
  E.cagir = async id => {
    if(!vt) return; const p = G.uzak.get(id); if(!p) return; if(S.ekip && !E.lider()) return uyar('Yalnızca ekip lideri çağırabilir.'); if(E.liste().length >= E.EN) return uyar('Ekip dolu, en fazla 5 kişi.');
    try{ if(!S.ekip){ S.ekip = uid; dinle(); await yaz(1); kaydet(); } await vt.ref(`filodavet/${id}/${uid}`).set({ad: temiz(S.pad) || 'Pilot', t: TS}); p.cagrildi = G.t; uyar(`${p.ad} ekibe çağrıldı.`); }catch(e){ olmadi(); } ciz();
  };
  E.katil = async () => {
    const d = E.davet; if(!d || !vt) return; E.davet = null; try{ const n = Object.keys((await vt.ref('filogrup/' + d.id).get()).val() || {}).length; if(!n) return uyar('Bu ekip dağılmış.'); if(n >= E.EN) return uyar('Ekip dolu.');
      if(S.ekip) await E.ayril(); S.ekip = d.id; dinle(); await yaz(1); kaydet(); vt.ref(`filodavet/${uid}/${d.id}`).remove().catch(() => {}); haber('Ekibe katıldın', `${d.ad} ve ekibiyle avlan, tecrübe artsın.`); }catch(e){ kop(); S.ekip = ''; olmadi(); } ciz();
  };
  E.yokSay = () => { const d = E.davet; if(!d) return; yok.add(d.id); E.davet = null; if(vt) vt.ref(`filodavet/${uid}/${d.id}`).remove().catch(() => {}); ciz(); };
  E.ayril = async () => { if(!vt || !S.ekip) return; const id = S.ekip, l = E.lider(); kop(); S.ekip = ''; kaydet(); ciz(); try{ await vt.ref('filogrup/' + id + (l ? '' : '/' + uid)).remove(); }catch(e){} };
  E.cikar = id => { if(E.lider() && id !== uid) ref.child(id).remove().catch(olmadi); };
  E.de = i => { if(!ref || (E.mT || 0) > Date.now()) return; E.mT = Date.now() + 2500; E.sonM = `${i},${++mSira + Date.now() % 1e5}`; telsiz(S.pad, E.MESAJ[i]); yaz(1).catch(olmadi); };
  setInterval(() => yaz().catch(() => {}), 1000);
  function davetCiz(){ const k = $('davetP'), d = E.davet; k.classList.toggle('gizli', !d); if(d) k.innerHTML = `<b>${kacis(d.ad)} seni ekibine çağırıyor</b><div class="sira"><button class="dg bir" data-d="katil">Katıl</button><button class="dg" data-d="yokSay">Yok say</button></div>`; }
  $('davetP').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if(b) E[b.dataset.d](); });
  return E;
})();
