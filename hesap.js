// GitHub sürümü: sunucu yok, üyelik yok. İlerleme yalnızca bu tarayıcıda (localStorage) saklanır.
// Oyunlar, sunuculu sürümdeki HESAP ile aynı işlevleri bekler; bu dosya onun yerine geçer.
const HESAP = (() => {
  const AD = 'Misafir', K = 'misafir';
  const OYUN = {zombiCati: 'zombiCati.save.', kuleSavunma: 'kuleSavunma.save.', sonHat: 'sonHat.save.', kordugum: 'kordugum.save.',
    colunDibi: 'colunDibi.save.'};
  const KUSAT = 'kusat-best', TUR = 'oyunlar-kayit';
  const ukey = n => String(n || '').trim().toLocaleLowerCase('tr');
  const parse = s => { try{ return JSON.parse(s); }catch(e){ return null; } };
  const nesne = v => !!v && typeof v === 'object' && !Array.isArray(v);

  // çıkış düğmesi bu sürümde anlamsız
  const st = document.createElement('style');
  st.textContent = '#bLogout,#oMenu .row.sp>span:has(#bLogout){display:none!important}';
  document.head.appendChild(st);

  // tarayıcıdan, yer açmak için bu siteyi kendiliğinden temizlememesini ister
  try{ navigator.storage.persist().catch(() => {}); }catch(e){}

  function disaAktar(){
    const saves = {};
    for(const o in OYUN){ const v = parse(localStorage.getItem(OYUN[o] + K)); if(nesne(v)) saves[o] = v; }
    return {tur: TUR, surum: 1, tarih: new Date().toISOString(), saves, kusat: +localStorage.getItem(KUSAT) || 0};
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
    if(d.kusat > (+localStorage.getItem(KUSAT) || 0)) localStorage.setItem(KUSAT, d.kusat);
  }

  const yok = async () => 'Bu sürümde üyelik yok.';
  return {ukey, register: yok, login: yok, current: () => AD, logout(){}, ready: Promise.resolve(), esitle: async () => {},
    disaAktar, oku, geriYukle};
})();
