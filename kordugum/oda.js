'use strict';
/* Takım odası: oda kurma, katılma, lider oylaması ve yeniden bağlanma (Firebase Realtime Database).
   Tek kişilik oyunda bu dosya yalnızca oyunu yükler, Firebase'e hiç bağlanmaz. */
const ODA = (() => {
  const SUR = '?v=6', q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
  const yukle = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.appendChild(s); });
  const oyunuAc = async takim => { for(const s of takim ? ['takim.js', 'oyun.js'] : ['oyun.js']) await yukle(s + SUR); };
  const O = {aktif:false};
  if(!q.has('oda') && !q.has('takim')){ oyunuAc(false); return O; }

  const KOK = 'https://oyunlar-2f48e-default-rtdb.europe-west1.firebasedatabase.app', HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KOLTUK = 5, ADK = 'kordugum.takimAdi';
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const kod = (q.get('oda') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  let vt = null, hata = '', mesgul = false;
  Object.assign(O, {kod, esc, RENK:['#ff8f2a','#3fdc74','#2fb9ff','#c98aff','#ffdc3d'], bilgi:null, uyeler:{}, bagli:false, sekme:Math.random().toString(36).slice(2, 10)});
  const dinleyen = new Set(), bildir = () => { for(const f of dinleyen) f(); };
  O.dinle = f => dinleyen.add(f);
  O.ref = p => vt.ref('odalar/' + O.kod + (p ? '/' + p : ''));
  // rakabet: her üyenin takımı t (0 turuncu, 1 mavi). Her takımın durumu t/0 ve t/1 altında ayrı durur.
  O.TAKIM = [{ad:'Turuncu', renk:'#ff8f2a'}, {ad:'Mavi', renk:'#2fb9ff'}]; O.kap = b => b.mod === 'rakip' ? 10 : KOLTUK; O.fark = 0; O.simdi = () => Date.now()+O.fark;
  O.takimi = u => O.bilgi && O.bilgi.mod === 'rakip' ? (O.uyeler[u] && O.uyeler[u].t) || 0 : 0; O.renk = u => O.bilgi && O.bilgi.mod === 'rakip' ? O.TAKIM[O.takimi(u)].renk : O.RENK[O.uyeler[u].k%5];
  O.uyesi = t => O.sirali().filter(u => O.takimi(u) === t);
  O.cevrimici = u => !!(O.uyeler[u] && O.uyeler[u].cev);
  O.sirali = () => Object.keys(O.uyeler).sort((a, b) => O.uyeler[a].k - O.uyeler[b].k);
  // lider: en çok oyu alan. Eşitlikte odayı kuran. Lider çevrimdışıysa sıradaki vekil olur, dönünce geri alır.
  O.oySay = u => Object.keys(O.uyeler).filter(v => O.uyeler[v].oy === u && O.takimi(v) === O.takimi(u)).length;
  O.lider = (t = O.takimi(O.uid)) => { const s = O.uyesi(t).sort((a, b) => O.oySay(b) - O.oySay(a) || (b === O.bilgi.kurucu) - (a === O.bilgi.kurucu)); return s.find(O.cevrimici) || s[0] || null; };
  O.oyVer = u => O.ref('uyeler/' + O.uid + '/oy').set(u);
  O.baglanti = () => location.origin + location.pathname + '?oda=' + O.kod;
  O.kopyala = async d => { try{ await navigator.clipboard.writeText(O.baglanti()); d.textContent = 'Kopyalandı'; }catch(e){ prompt('Bağlantı:', O.baglanti()); } };
  O.uyeListesi = (oyla, t = O.takimi(O.uid)) => O.uyesi(t).map(u => { const x = O.uyeler[u], l = O.lider(t) === u; return `<li class="${x.cev ? '' : 'yok'}"><i style="background:${O.renk(u)}"></i><b>${esc(x.ad)}${u === O.uid ? ' (sen)' : ''}</b><span>${l ? 'Lider' : ''}${x.cev ? '' : ' çevrimdışı'}</span><em>${O.oySay(u)} oy</em>${oyla ? `<button data-oy="${esc(u)}" ${O.uyeler[O.uid] && O.uyeler[O.uid].oy === u ? 'disabled' : ''}>${O.uyeler[O.uid] && O.uyeler[O.uid].oy === u ? 'Oy verdin' : 'Lider olsun'}</button>` : ''}</li>`; }).join('');
  O.oyDinle = el => el.addEventListener('click', e => { const b = e.target.closest('[data-oy]'); if(b) O.oyVer(b.dataset.oy); });

  const el = $('oda'), govde = $('odaG'); $('menu').classList.add('hide'); el.classList.remove('hide');
  const yaz = h => { govde.innerHTML = h + (hata ? `<p class="hata">${esc(hata)}</p>` : ''); };
  const bekle = t => yaz(`<p>${t}</p>`), geri = '<a href="./">← Tek kişilik oyuna dön</a>';
  async function dene(f){ if(mesgul) return; mesgul = true; hata = ''; try{ await f(); }catch(e){ hata = e && e.metin || (/permission/i.test(e && (e.code || e.message)) ? 'Bu odaya erişim yok.' : 'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.'); console.warn('oda', e && e.message); } mesgul = false; ciz(); }
  const uyari = t => Object.assign(new Error(t), {metin:t});
  const ad = () => { let a = ''; try{ a = localStorage.getItem(ADK) || ''; }catch(e){} return (a || HESAP.bulut.durum().ad || 'Oyuncu').split(' ')[0].slice(0, 16); };

  let odalarim = null, ciz = () => {};
  async function anaEkran(){
    const s = await vt.ref('kisi/' + O.uid).get(), k = s.val() || {}; odalarim = [];
    await Promise.all(Object.keys(k).map(async o => { try{ const b = (await vt.ref('odalar/' + o + '/bilgi').get()).val(); if(b) odalarim.push({kod:o, t:k[o], b}); else vt.ref('kisi/' + O.uid + '/' + o).remove(); }catch(e){} })); odalarim.sort((a, b) => b.t - a.t);
    ciz = () => { yaz(`<p><b>Takım:</b> beş kişiye kadar aynı salonu birlikte kurarsınız.<br><b>Rakabet:</b> on kişiye kadar iki takım yarışır, kablolarını önce bitiren kazanır.<br>Kopan ya da sonra gelen aynı kodla girer.</p>
      <label class="al">Görünen adın<input id="oAd" maxlength="16" value="${esc(ad())}"></label>
      <div class="row"><button class="primary" id="oKur">Takım odası kur</button><button class="primary" id="oRak">Rakabet odası kur</button></div>
      <div class="row"><input id="oKod" maxlength="6" placeholder="Oda kodu" autocomplete="off"><button id="oGir">Odaya katıl</button></div>
      ${odalarim.length ? '<h3>Odaların</h3><ul class="uye">' + odalarim.map(o => `<li><b>${o.kod}</b><span>${o.b.mod === 'rakip' ? 'Rakabet · ' : ''}${{lobi:'Lobide', yer:'Oyun sürüyor', oyun:'Oyun sürüyor'}[o.b.asama] || ''}</span><em></em><button data-gir="${o.kod}">Gir</button>${o.b.kurucu === O.uid ? `<button data-sil="${o.kod}">Sil</button>` : ''}</li>`).join('') + '</ul>' : ''}<div class="row">${geri}</div>`);
      $('oAd').onchange = e => { try{ localStorage.setItem(ADK, e.target.value.trim()); }catch(x){} }; $('oKur').onclick = () => dene(() => kur()); $('oRak').onclick = () => dene(() => kur('rakip')); $('oKod').onkeydown = e => { if(e.key === 'Enter') $('oGir').click(); };
      $('oGir').onclick = () => { const k2 = $('oKod').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if(k2.length !== 6){ hata = 'Oda kodu 6 karakter olmalı.'; ciz(); } else location.search = '?oda=' + k2; }; };
    ciz(); }
  govde.addEventListener('click', e => { const b = e.target.closest('[data-gir],[data-sil]'); if(!b) return; if(b.dataset.gir) location.search = '?oda=' + b.dataset.gir;
    else if(confirm(b.dataset.sil + ' odası ve içindeki bütün ilerleme herkes için silinecek. Geri alınamaz. Silinsin mi?')) dene(async () => { await vt.ref('odalar/' + b.dataset.sil).remove(); await vt.ref('kisi/' + O.uid + '/' + b.dataset.sil).remove(); await anaEkran(); }); });
  async function kur(mod){ let k = ''; for(let i = 0; i < 6; i++) k += HARF[crypto.getRandomValues(new Uint32Array(1))[0]%HARF.length];
    if((await vt.ref('odalar/' + k + '/bilgi').get()).exists()) throw uyari('Oda kurulamadı, yeniden dene.');
    await vt.ref('odalar/' + k).update({bilgi:{kurucu:O.uid, asama:'lobi', t:Date.now(), ...(mod ? {mod, uzun:1, denge:1} : {})}, 'koltuk/0':O.uid, ['uyeler/' + O.uid]:{ad:ad(), k:0, cev:false, ...(mod ? {t:0} : {})}}); location.search = '?oda=' + k; }

  async function gir(){
    if(O.kod.length !== 6) throw uyari('Oda kodu geçersiz.');
    const b = (await O.ref('bilgi').get()).val(); if(!b) throw uyari('Bu kodla bir oda yok.');
    const KS = O.kap(b); let k = -1; for(let d = 0; d < 4 && k < 0; d++){ const s = (await O.ref('koltuk').get()).val() || {}, at = n => s[n] || null; for(let n = 0; n < KS; n++) if(at(n) === O.uid) k = n; if(k >= 0) break;
      const bos = [...Array(KS).keys()].find(n => !at(n)); if(bos == null) throw uyari('Oda dolu: en fazla ' + KS + ' kişi oynayabilir.');
      try{ await O.ref().update({['koltuk/' + bos]:O.uid, ['uyeler/' + O.uid]:{ad:ad(), k:bos, cev:false}}); k = bos; }catch(e){ if(d === 3) throw e; } }   // aynı anda iki kişi aynı koltuğu isterse biri yeniden dener
    const ben = O.ref('uyeler/' + O.uid); if(!(await ben.get()).exists()) await ben.set({ad:ad(), k, cev:false});
    if(b.mod === 'rakip' && (await ben.child('t').get()).val() == null){ const U = (await O.ref('uyeler').get()).val() || {}, say = t => Object.keys(U).filter(u => u !== O.uid && U[u].t === t).length; await ben.child('t').set(say(1) < say(0) ? 1 : 0); }   // yeni gelen, az kişili takıma
    O.k = k; O.bilgi = b; O.rakip = b.mod === 'rakip'; document.body.classList.toggle('rakip',O.rakip); vt.ref('kisi/' + O.uid + '/' + O.kod).set(Date.now()).catch(() => {}); try{ if(localStorage.getItem(ADK)) ben.child('ad').set(ad()); }catch(e){}
    vt.ref('.info/serverTimeOffset').on('value', s => { O.fark = +s.val() || 0; });
    vt.ref('.info/connected').on('value', s => { O.bagli = !!s.val(); if(O.bagli && !O.kapali){ ben.child('cev').onDisconnect().set(false); ben.update({cev:true, gor:!document.hidden, s:O.sekme}); } bildir(); });
    document.addEventListener('visibilitychange', () => { if(!O.kapali) ben.child('gor').set(!document.hidden); });
    let ilkB = true, ilkU = true; await new Promise(ok => { const tamam = () => { if(!ilkB && !ilkU) ok(); };
      O.ref('bilgi').on('value', s => { const v = s.val(); if(!v){ O.kapat('Bu oda silindi.'); return; } const es = O.bilgi.asama; O.bilgi = v; ilkB = false; if(v.asama !== es){ O.kapali = true; setTimeout(() => location.reload(), 250); } bildir(); tamam(); });
      O.ref('uyeler').on('value', s => { O.uyeler = s.val() || {}; ilkU = false; const x = O.uyeler[O.uid]; if(x && x.s && x.s !== O.sekme && O.girdi) O.kapat('Bu oda aynı hesapla başka bir sekmede ya da cihazda açıldı.'); if(x && x.s === O.sekme){ O.girdi = true; if(!x.cev && O.bagli && !O.kapali) ben.child('cev').set(true); } bildir(); tamam(); }); });
    if(O.bilgi.asama === 'lobi'){ const lobi = O.rakip ? lobiR : lobiT; ciz = lobi; O.dinle(() => { if(!O.kapali) lobi(); }); lobi(); return; }
    bekle('Salon hazırlanıyor…'); O.t = O.takimi(O.uid); O.d = (await O.ref(O.rakip ? 't/'+O.t+'/d' : 'd').get()).val() || {}; O.rp = O.rakip ? (await O.ref('t/'+(1-O.t)+'/d/p').get()).val() || {} : {}; O.yer = (await O.ref('yer').get()).val() || {}; O.cap = O.bilgi.cap || 375*Math.max(1,O.sirali().length); O.aktif = true; await oyunuAc(true); el.classList.add('hide'); }
  O.kapat = t => { if(O.kapali) return; O.kapali = true; try{ vt.goOffline(); }catch(e){} hata = ''; if(document.pointerLockElement) document.exitPointerLock(); el.classList.remove('hide'); govde.innerHTML = `<p>${esc(t)}</p><div class="row"><button class="primary" id="oYine">Yeniden gir</button><a href="?takim">Odalarım</a></div>`; $('oYine').onclick = () => location.reload(); bildir(); };
  function lobiT(){ const l = O.lider(), say = O.sirali().filter(O.cevrimici).length; yaz(`<p>Arkadaşlarına bu kodu ya da bağlantıyı gönder.</p><div class="row"><span class="kod">${O.kod}</span><button id="oKop">Bağlantıyı kopyala</button></div>
      <h3>Takım (${O.sirali().length}/${KOLTUK})</h3><ul class="uye" id="oUye">${O.uyeListesi(true)}</ul><p>En çok oyu alan lider olur. Atölyede yalnızca lider harcar.</p>
      <div class="row">${l === O.uid ? `<button class="primary" id="oBas">Oyunu başlat (${say} kişi)</button>` : `<span>${esc(O.uyeler[l] ? O.uyeler[l].ad : 'Lider')} başlatınca oyun açılacak.</span>`}<a href="?takim">Odalarım</a></div>`);
    $('oKop').onclick = e => O.kopyala(e.target); if($('oBas')) $('oBas').onclick = () => O.ref('bilgi').update({asama:'oyun', cap:375*Math.max(1,O.sirali().length)}); }
  // rakabet lobisi: herkes takımını seçer, odayı kuran başlatır (o yoksa sıradaki)
  const UZUN = [['Kısa',47],['Normal',94],['Uzun',188]];
  function lobiR(){ const b = O.bilgi, ilk = O.cevrimici(b.kurucu) ? b.kurucu : O.sirali().find(O.cevrimici), yon = ilk === O.uid, n = [0,1].map(t => O.uyesi(t).filter(O.cevrimici).length), ben = O.takimi(O.uid), tam = x => (x*960).toLocaleString('tr');
    yaz(`<p>Arkadaşlarına bu kodu ya da bağlantıyı gönder.</p><div class="row"><span class="kod">${O.kod}</span><button id="oKop">Bağlantıyı kopyala</button></div>
      <div class="iki">${[0,1].map(t => `<div><h3 style="color:${O.TAKIM[t].renk}">${O.TAKIM[t].ad} takım (${O.uyesi(t).length})</h3><ul class="uye">${O.uyeListesi(t === ben, t)}</ul>${t === ben ? '' : `<button data-tak="${t}" ${O.uyesi(t).length >= 9 ? 'disabled' : ''}>Bu takıma geç</button>`}</div>`).join('')}</div>
      <p>Her takım kendi yarısındaki dört semti bağlar; önce bitiren kazanır. Kapı iki buçuk dakikada bir açılır: rakibe geçip kablo sökebilirsin. Elinde çalıntı kabloyla yakalanan 3 dakika bağlı kalır.</p>
      ${yon ? `<div class="row"><label>Yarış <select id="oUz">${UZUN.map((u,i) => `<option value="${i}" ${(b.uzun ?? 1) === i ? 'selected' : ''}>${u[0]}: takım başına ${tam(u[1])} kablo</option>`).join('')}</select></label></div><div class="row"><label><input type="checkbox" id="oDen" ${b.denge ? 'checked' : ''}> Eksik kişi yerine örümcek ver</label></div>` : `<p>Yarış: ${UZUN[b.uzun ?? 1][0].toLowerCase()}, takım başına ${tam(UZUN[b.uzun ?? 1][1])} kablo.${b.denge ? ' Az kişili takıma eksik kişi kadar örümcek verilir.' : ''}</p>`}
      <div class="row">${yon ? `<button class="primary" id="oBas" ${n[0] && n[1] ? '' : 'disabled'}>Yarışı başlat (${n[0]} - ${n[1]})</button>${n[0] && n[1] ? '' : '<span>İki takımda da en az bir kişi olmalı.</span>'}` : `<span>${esc(O.uyeler[ilk] ? O.uyeler[ilk].ad : 'Odayı kuran')} başlatınca yarış açılacak.</span>`}<a href="?takim">Odalarım</a></div>`);
    $('oKop').onclick = e => O.kopyala(e.target); const g = govde.querySelector('[data-tak]'); if(g) g.onclick = () => O.ref('uyeler/' + O.uid).update({t:+g.dataset.tak, oy:null}); if(!yon) return; $('oUz').onchange = e => O.ref('bilgi/uzun').set(+e.target.value); $('oDen').onchange = e => O.ref('bilgi/denge').set(e.target.checked ? 1 : 0);
    $('oBas').onclick = () => O.ref('bilgi').update({asama:'oyun', cap:UZUN[b.uzun ?? 1][1], bas:O.simdi(), b0:b.denge ? Math.max(0,n[1]-n[0]) : 0, b1:b.denge ? Math.max(0,n[0]-n[1]) : 0}); }
  O.oyDinle(govde);

  (async () => { bekle('Bağlanıyor…'); await HESAP.ready; const girdi = async () => { O.uid = HESAP.bulut.durum().uid; await dene(async () => { await yukle('https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js'); vt = firebase.app().database(KOK); O.vt = vt; if(O.kod) await gir(); else await anaEkran(); });
      if(hata && !O.bilgi) { const m = hata; hata = ''; govde.innerHTML = `<p class="hata">${esc(m)}</p><div class="row"><a href="?takim">Odalarım</a>${geri}</div>`; } };
    if(HESAP.bulut.durum().uid) return girdi();
    HESAP.bulut.baglanti().catch(() => {}); ciz = () => { yaz(`<p>Takım oyununda kopunca aynı yere dönebilmen için Google ile giriş gerekiyor.${O.kod ? ' Giriş yapınca <b>' + O.kod + '</b> odasına gireceksin.' : ''}</p><div class="row"><button class="primary" id="oGoogle">Google ile gir</button>${geri}</div>`); $('oGoogle').onclick = async () => { const m = await HESAP.bulut.girisGoogle(); if(m){ hata = m; ciz(); } else { hata = ''; bekle('Bağlanıyor…'); girdi(); } }; }; ciz(); })();
  return O;
})();
