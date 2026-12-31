// VIP Asistan · çevrimdışı önbellek (sürüm 202612310329)
const CACHE = "borc-defteri-202612310329";
const FILES = ["./", "index.html", "manifest.webmanifest", "vip-192.png", "vip-512.png", "vip-maskable.png", "vip-amblem.png", "beyin/beyin.js", "beyin/yer.json", "beyin/niyet.txt", "beyin/cumleler.json", "gorsel/i-alisveris.webp", "gorsel/i-analiz.webp", "gorsel/i-arac.webp", "gorsel/i-fatura.webp", "gorsel/i-giyim.webp", "gorsel/i-guvenlik.webp", "gorsel/i-hareket.webp", "gorsel/i-kart.webp", "gorsel/i-market.webp", "gorsel/i-not.webp", "gorsel/i-otel.webp", "gorsel/i-saglik.webp", "gorsel/i-ses.webp", "gorsel/i-takip.webp", "gorsel/i-teknoloji.webp", "gorsel/i-ulasim.webp", "gorsel/i-yakit.webp", "gorsel/i-yemek.webp", "gorsel/zemin.webp"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); e.waitUntil(caches.open("vip-beyin-2").then(c => Promise.all(["beyin/kelime.bin", "beyin/sozluk.bin"].map(async f => { if (!(await c.match(f))) await c.add(f); }))).catch(() => {})); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("borc-defteri-") && k !== CACHE || k.startsWith("vip-beyin-") && k !== "vip-beyin-2").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Paylaş menüsünden gelen PDF / fotoğraf: geçici önbelleğe konur, uygulama açılınca alınıp silinir
async function handleShare(req) {
  try {
    const fd = await req.formData(), files = fd.getAll("doc").filter(f => f && f.size), cache = await caches.open("borc-share");
    for (const k of await cache.keys()) await cache.delete(k);
    let n = 0;
    for (const f of files.slice(0, 10)) await cache.put(new URL("shared/" + (n++), self.registration.scope).href, new Response(f, {headers:{"Content-Type":f.type || "application/pdf", "X-Name":encodeURIComponent(f.name || "belge"), "X-At":String(Date.now())}}));
  } catch (e) {}
  return Response.redirect(new URL("index.html?paylasim=1", self.registration.scope).href, 303);
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "POST" && u.pathname.endsWith("/share-target")) { e.respondWith(handleShare(e.request)); return; }
  if (e.request.method !== "GET" || u.hostname.endsWith("googleapis.com") && !u.hostname.startsWith("fonts")) return; // Gemini çağrıları önbelleğe girmez
  if (u.pathname.endsWith(".apk")) return; // kurulum dosyası önbelleğe alınmaz
  if (e.request.mode === "navigate") { // sayfa: önce internet (güncel sürüm), yoksa önbellek
    e.respondWith(fetch(e.request.url, {cache:"no-store"}).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put("index.html", c)); return r; }).catch(() => caches.match("index.html")));
    return;
  }
  if (u.origin === location.origin && u.pathname.includes("/ocr/")) { // okuma kitaplıkları büyük: sürüm değişince yeniden indirilmez (dosyalar değişirse adı artırın)
    e.respondWith(caches.open("vip-ocr-1").then(c => c.match(e.request.url).then(hit => hit || fetch(e.request).then(r => { if (r.status === 200) c.put(e.request.url, r.clone()); return r; }))));
    return;
  }
  if (u.origin === location.origin && u.pathname.includes("/beyin/") && u.pathname.endsWith(".bin")) { // sözlükler büyük: sürüm değişince yeniden indirilmez (dosyalar değişirse adı artırın)
    e.respondWith(caches.open("vip-beyin-2").then(c => c.match(e.request.url).then(hit => hit || fetch(e.request).then(r => { if (r.status === 200) c.put(e.request.url, r.clone()); return r; }))));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok && (u.origin === location.origin || u.hostname.startsWith("fonts"))) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })));
});
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type:"window"}).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./"))); });
