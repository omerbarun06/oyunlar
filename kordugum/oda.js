'use strict';
/* Takım odası: oda kurma, katılma, lider oylaması ve yeniden bağlanma (Firebase Realtime Database).
   Tek kişilik oyunda bu dosya yalnızca oyunu yükler, Firebase'e hiç bağlanmaz. */
const ODA = (() => {
  const SUR = '?v=5', q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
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
  O.cevrimici = u => !!(O.uyeler[u] && O.uyeler[u].cev);
  O.sirali = () => Object.keys(O.uyeler).sort((a, b) => O.uyeler[a].k - O.uyeler[b].k);
  // lider: en çok oyu alan. Eşitlikte odayı kuran. Lider çevrimdışıysa sıradaki vekil olur, dönünce geri alır.
  O.oySay = u => Object.values(O.uyeler).filter(x => x.oy === u).length;
  O.lider = () => { const s = O.sirali().sort((a, b) => O.oySay(b) - O.oySay(a) || (b === O.bilgi.kurucu) - (a === O.bilgi.kurucu)); return s.find(O.cevrimici) || s[0] || null; };
  O.oyVer = u => O.ref('uyeler/' + O.uid + '/oy').set(u);
  O.baglanti = () => location.origin + location.pathname + '?oda=' + O.kod;
  O.kopyala = async d => { try{ await navigator.clipboard.writeText(O.baglanti()); d.textContent = 'Kopyalandı'; }catch(e){ prompt('Bağlantı:', O.baglanti()); } };
  O.uyeListesi = oyla => O.sirali().map(u => { const x = O.uyeler[u], l = O.lider() === u; return `<li class="${x.cev ? '' : 'yok'}"><i style="background:${O.RENK[x.k]}"></i><b>${esc(x.ad)}${u === O.uid ? ' (sen)' : ''}</b><span>${l ? 'Lider' : ''}${x.cev ? '' : ' çevrimdışı'}</span><em>${O.oySay(u)} oy</em>${oyla ? `<button data-oy="${esc(u)}" ${O.uyeler[O.uid] && O.uyeler[O.uid].oy === u ? 'disabled' : ''}>${O.uyeler[O.uid] && O.uyeler[O.uid].oy === u ? 'Oy verdin' : 'Lider olsun'}</button>` : ''}</li>`; }).join('');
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
    ciz = () => { yaz(`<p>Beş kişiye kadar aynı salonda birlikte oynarsınız. Oda kapanmaz: kopan ya da sonra gelen aynı kodla girer.</p>
      <label class="al">Görünen adın<input id="oAd" maxlength="16" value="${esc(ad())}"></label>
      <div class="row"><button class="primary" id="oKur">Yeni oda kur</button></div>
      <div class="row"><input id="oKod" maxlength="6" placeholder="Oda kodu" autocomplete="off"><button id="oGir">Odaya katıl</button></div>
      ${odalarim.length ? '<h3>Odaların</h3><ul class="uye">' + odalarim.map(o => `<li><b>${o.kod}</b><span>${{lobi:'Lobide', yer:'Oyun sürüyor', oyun:'Oyun sürüyor'}[o.b.asama] || ''}</span><em></em><button data-gir="${o.kod}">Gir</button>${o.b.kurucu === O.uid ? `<button data-sil="${o.kod}">Sil</button>` : ''}</li>`).join('') + '</ul>' : ''}<div class="row">${geri}</div>`);
      $('oAd').onchange = e => { try{ localStorage.setItem(ADK, e.target.value.trim()); }catch(x){} }; $('oKur').onclick = () => dene(kur); $('oKod').onkeydown = e => { if(e.key === 'Enter') $('oGir').click(); };
      $('oGir').onclick = () => { const k2 = $('oKod').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if(k2.length !== 6){ hata = 'Oda kodu 6 karakter olmalı.'; ciz(); } else location.search = '?oda=' + k2; }; };
    ciz(); }
  govde.addEventListener('click', e => { const b = e.target.closest('[data-gir],[data-sil]'); if(!b) return; if(b.dataset.gir) location.search = '?oda=' + b.dataset.gir;
    else if(confirm(b.dataset.sil + ' odası ve içindeki bütün ilerleme herkes için silinecek. Geri alınamaz. Silinsin mi?')) dene(async () => { await vt.ref('odalar/' + b.dataset.sil).remove(); await vt.ref('kisi/' + O.uid + '/' + b.dataset.sil).remove(); await anaEkran(); }); });
  async function kur(){ let k = ''; for(let i = 0; i < 6; i++) k += HARF[crypto.getRandomValues(new Uint32Array(1))[0]%HARF.length];
    if((await vt.ref('odalar/' + k + '/bilgi').get()).exists()) throw uyari('Oda kurulamadı, yeniden dene.');
    await vt.ref('odalar/' + k).update({bilgi:{kurucu:O.uid, asama:'lobi', t:Date.now()}, 'koltuk/0':O.uid, ['uyeler/' + O.uid]:{ad:ad(), k:0, cev:false}}); location.search = '?oda=' + k; }

  async function gir(){
    if(O.kod.length !== 6) throw uyari('Oda kodu geçersiz.');
    const b = (await O.ref('bilgi').get()).val(); if(!b) throw uyari('Bu kodla bir oda yok.');
    let k = -1; for(let d = 0; d < 4 && k < 0; d++){ const s = (await O.ref('koltuk').get()).val() || {}, at = n => s[n] || null; for(let n = 0; n < KOLTUK; n++) if(at(n) === O.uid) k = n; if(k >= 0) break;
      const bos = [...Array(KOLTUK).keys()].find(n => !at(n)); if(bos == null) throw uyari('Oda dolu: en fazla ' + KOLTUK + ' kişi oynayabilir.');
      try{ await O.ref().update({['koltuk/' + bos]:O.uid, ['uyeler/' + O.uid]:{ad:ad(), k:bos, cev:false}}); k = bos; }catch(e){ if(d === 3) throw e; } }   // aynı anda iki kişi aynı koltuğu isterse biri yeniden dener
    const ben = O.ref('uyeler/' + O.uid); if(!(await ben.get()).exists()) await ben.set({ad:ad(), k, cev:false});
    O.k = k; O.bilgi = b; vt.ref('kisi/' + O.uid + '/' + O.kod).set(Date.now()).catch(() => {}); try{ if(localStorage.getItem(ADK)) ben.child('ad').set(ad()); }catch(e){}
    vt.ref('.info/connected').on('value', s => { O.bagli = !!s.val(); if(O.bagli && !O.kapali){ ben.child('cev').onDisconnect().set(false); ben.update({cev:true, gor:!document.hidden, s:O.sekme}); } bildir(); });
    document.addEventListener('visibilitychange', () => { if(!O.kapali) ben.child('gor').set(!document.hidden); });
    let ilkB = true, ilkU = true; await new Promise(ok => { const tamam = () => { if(!ilkB && !ilkU) ok(); };
      O.ref('bilgi').on('value', s => { const v = s.val(); if(!v){ O.kapat('Bu oda silindi.'); return; } const es = O.bilgi.asama; O.bilgi = v; ilkB = false; if(v.asama !== es){ O.kapali = true; setTimeout(() => location.reload(), 250); } bildir(); tamam(); });
      O.ref('uyeler').on('value', s => { O.uyeler = s.val() || {}; ilkU = false; const x = O.uyeler[O.uid]; if(x && x.s && x.s !== O.sekme && O.girdi) O.kapat('Bu oda aynı hesapla başka bir sekmede ya da cihazda açıldı.'); if(x && x.s === O.sekme){ O.girdi = true; if(!x.cev && O.bagli && !O.kapali) ben.child('cev').set(true); } bildir(); tamam(); }); });
    if(O.bilgi.asama === 'lobi'){ ciz = lobi; O.dinle(() => { if(!O.kapali) lobi(); }); lobi(); return; }
    bekle('Salon hazırlanıyor…'); O.d = (await O.ref('d').get()).val() || {}; O.yer = (await O.ref('yer').get()).val() || {}; O.cap = O.bilgi.cap || 375*Math.max(1,O.sirali().length); O.aktif = true; await oyunuAc(true); el.classList.add('hide'); }
  O.kapat = t => { if(O.kapali) return; O.kapali = true; try{ vt.goOffline(); }catch(e){} hata = ''; if(document.pointerLockElement) document.exitPointerLock(); el.classList.remove('hide'); govde.innerHTML = `<p>${esc(t)}</p><div class="row"><button class="primary" id="oYine">Yeniden gir</button><a href="?takim">Odalarım</a></div>`; $('oYine').onclick = () => location.reload(); bildir(); };
  function lobi(){ const l = O.lider(), say = O.sirali().filter(O.cevrimici).length; yaz(`<p>Arkadaşlarına bu kodu ya da bağlantıyı gönder.</p><div class="row"><span class="kod">${O.kod}</span><button id="oKop">Bağlantıyı kopyala</button></div>
      <h3>Takım (${O.sirali().length}/${KOLTUK})</h3><ul class="uye" id="oUye">${O.uyeListesi(true)}</ul><p>En çok oyu alan lider olur. Atölyede yalnızca lider harcar.</p>
      <div class="row">${l === O.uid ? `<button class="primary" id="oBas">Oyunu başlat (${say} kişi)</button>` : `<span>${esc(O.uyeler[l] ? O.uyeler[l].ad : 'Lider')} başlatınca oyun açılacak.</span>`}<a href="?takim">Odalarım</a></div>`);
    $('oKop').onclick = e => O.kopyala(e.target); if($('oBas')) $('oBas').onclick = () => O.ref('bilgi').update({asama:'oyun', cap:375*Math.max(1,O.sirali().length)}); }
  O.oyDinle(govde);

  (async () => { bekle('Bağlanıyor…'); await HESAP.ready; const girdi = async () => { O.uid = HESAP.bulut.durum().uid; await dene(async () => { await yukle('https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js'); vt = firebase.app().database(KOK); O.vt = vt; if(O.kod) await gir(); else await anaEkran(); });
      if(hata && !O.bilgi) { const m = hata; hata = ''; govde.innerHTML = `<p class="hata">${esc(m)}</p><div class="row"><a href="?takim">Odalarım</a>${geri}</div>`; } };
    if(HESAP.bulut.durum().uid) return girdi();
    HESAP.bulut.baglanti().catch(() => {}); ciz = () => { yaz(`<p>Takım oyununda kopunca aynı yere dönebilmen için Google ile giriş gerekiyor.${O.kod ? ' Giriş yapınca <b>' + O.kod + '</b> odasına gireceksin.' : ''}</p><div class="row"><button class="primary" id="oGoogle">Google ile gir</button>${geri}</div>`); $('oGoogle').onclick = async () => { const m = await HESAP.bulut.girisGoogle(); if(m){ hata = m; ciz(); } else { hata = ''; bekle('Bağlanıyor…'); girdi(); } }; }; ciz(); })();
  return O;
})();
