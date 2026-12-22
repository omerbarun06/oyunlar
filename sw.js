// İnternetsiz oynamak için: sayfalar ağdan gelir ve önbelleğe yazılır; ağ yoksa önbellekteki açılır.
const SURUM = 'oyunlar-v14';
const SAYFALAR = ['./', 'index.html', 'hesap.js', 'manifest.webmanifest', 'simge-192.png', 'simge-512.png',
  'zombi-cati/', 'kule-savunma/', 'son-hat/', 'kusat/', 'takim-savasi/', 'kordugum/', 'kordugum/oyun.js?v=6', 'kordugum/sehir.js?v=4', 'kordugum/oda.js?v=6', 'colun-dibi/', 'fener-filosu/', 'fener-filosu/motor.js?v=2', 'fener-filosu/veri.js?v=6', 'fener-filosu/ses.js?v=2', 'fener-filosu/dunya.js?v=4', 'fener-filosu/menu.js?v=5', 'fener-filosu/ag.js?v=2', 'fener-filosu/oyun.js?v=3', 'ay-tozu/', 'ay-tozu/veri.js?v=1', 'ay-tozu/dunya.js?v=1', 'ay-tozu/tesis.js?v=1', 'ay-tozu/grafik.js?v=1', 'ay-tozu/model.js?v=1', 'ay-tozu/model2.js?v=1', 'ay-tozu/ses.js?v=1', 'ay-tozu/oyun.js?v=1', 'ay-tozu/arayuz.js?v=2', 'cukur-agzi/', 'cukur-agzi/kural.js?v=3', 'cukur-agzi/grafik.js?v=2', 'kara-koy/', 'kara-koy/motor.js?v=1', 'kara-koy/grafik.js?v=1', 'yonetim/',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
const DIS = /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;   // değişmeyen kitaplık ve yazı tipleri

self.addEventListener('install', e => { e.waitUntil(caches.open(SURUM).then(c => Promise.all(SAYFALAR.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if(r.method !== 'GET') return;
  const u = new URL(r.url);
  if(u.origin === location.origin){
    e.respondWith(fetch(r).then(y => { if(y.ok){ const k = y.clone(); caches.open(SURUM).then(c => c.put(r, k)); } return y; })
      .catch(() => caches.match(r, {ignoreSearch: true}).then(y => y || caches.match(new URL('./', location).href))));
  } else if(DIS.test(r.url)){
    e.respondWith(caches.match(r).then(y => y || fetch(r).then(z => { if(z.ok || z.type === 'opaque'){ const k = z.clone(); caches.open(SURUM).then(c => c.put(r, k)); } return z; })));
  }   // Firebase ve giriş istekleri önbelleğe karışmaz
});
