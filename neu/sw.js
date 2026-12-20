/* Offline-Rückfall (Bewertung D1, 19.12.2026). Immer zuerst das Netz: Wer online ist, bekommt jede Änderung sofort.
   Nur wenn das Netz fehlt, kommt die zuletzt geladene Fassung aus dem Speicher. Fremde Adressen (Konto, Bezahlen)
   werden nie zwischengespeichert. Neue Fassung = KASTEN hochzählen, alte Speicher werden dann gelöscht. */
var KASTEN = "kc-app-2";
/* Bewertung D1/D3 R4 (20.12.2026): Der App-Rahmen wird beim Einrichten abgelegt, auch Teile, die erst bei Bedarf geladen werden
   (werkzeuge.js). Codex R5: fail-closed. Fehlt eine Pflichtdatei, scheitert das Einrichten; der bisherige Worker bleibt, und der
   Browser versucht es beim nächsten Laden neu. Nur konto.js ist freiwillig (gibt es nur in Test und Live). */
var RAHMEN = ["./", "index.html", "app.css", "app.js", "manifest.webmanifest", "schriften/schriften.css", "schriften/inter.woff2",
  "schriften/inter-tight.woff2", "laufzeit/daten.js", "laufzeit/termine.js", "laufzeit/bausteine.js", "laufzeit/werkzeuge.js"];
var FREIWILLIG = ["konto.js"];
self.addEventListener("install", function(e){
  /* Codex R6: erst ALLES holen und prüfen (genau Status 200), dann in einem Zug ablegen. Scheitert eine Pflichtdatei,
     wird nichts geschrieben; so mischt der alte Worker offline nie Teile zweier Fassungen. */
  var pflicht = Promise.all(RAHMEN.map(function(u){ return fetch(u, {cache:"no-cache"}).then(function(r){ if(r.status !== 200) throw new Error("Rahmen fehlt: " + u); return [u, r]; }); }));
  var frei = Promise.all(FREIWILLIG.map(function(u){ return fetch(u, {cache:"no-cache"}).then(function(r){ return r.status === 200 ? [u, r] : null; }, function(){ return null; }); }));
  e.waitUntil(Promise.all([pflicht, frei]).then(function(x){
    var alle = x[0].concat(x[1].filter(Boolean));
    return caches.open(KASTEN).then(function(c){ return Promise.all(alle.map(function(p){ return c.put(p[0], p[1]); })); })
      .catch(function(f){ return caches.delete(KASTEN).then(function(){ throw f; }); });   /* Ablegen gescheitert (z. B. Speicher voll): Teilstand weg */
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(k){ return Promise.all(k.filter(function(n){ return n !== KASTEN; }).map(function(n){ return caches.delete(n); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var r = e.request;
  if(r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  if(r.headers.has("range") || r.destination === "audio") return;   /* Hörfassung (20.12.2026): Teilabrufe (206) direkt ans Netz, Safari braucht sie; der Cache nimmt keine 206 an */
  e.respondWith(fetch(r).then(function(antwort){
    if(antwort && antwort.ok){ var kopie = antwort.clone(); e.waitUntil(caches.open(KASTEN).then(function(c){ return c.put(r, kopie); })); }  /* Bewertung D1 R2: Speichern abwarten */
    return antwort;
  }).catch(function(){ return caches.match(r, {ignoreSearch:true}).then(function(t){ return t || Response.error(); }); }));
});
