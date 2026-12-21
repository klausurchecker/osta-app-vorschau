/* Klausur-Checker Web-App · Konto (Stufe 2, Bauschritt 1 + 3) · 18.12.2026
   Nur im Test- und Live-Bau enthalten (bauen.py --ziel test|live). Keine Oberfläche hier: app.js zeigt die Blätter.
   Gleiches Konto-System wie die sechs Live-Apps [Dokument: ~/Repos/kc-quellen/osta/index.html Z. 5040–5400]:
   Supabase-Projekt, Anmeldung E-Mail + Passwort, Erstanmeldung mit Start-Passwort, Magic Link, Passwort vergessen.
   Freischaltung kommt ausschließlich aus der Tabelle entitlements (Kaufstand nie vom Gerät).
   Lernstand-Spiegel: dieselbe Ablage wie die Live-Apps (profiles.fortschritt[<fach>], Live Z. 5091–5145). Abweichungen
   bewusst: andere Felder des Fachs (Kaufstand-Spiegel, ob, qa, vm) und die anderen Fächer werden nie verändert, und ein
   neueres Testergebnis (Feld zeit) gewinnt. Lesen und Schreiben sind wie live zwei Schritte, nicht atomar (Codex-
   Blocker 1); eine Datenbankfunktion dafür ist eine spätere Verbesserung mit Simons Ja. */
(function(){
"use strict";
var CFG = window.KC_BACKEND;
if(!CFG || !CFG.url || !CFG.anon) return;   /* ohne Einstellungen kein Konto: app.js fällt auf „ohne Konto“ zurück */

/* Magic Link: supabase-js räumt den Hash beim Erzeugen des Clients ab, deshalb vorher sichern (wie Live Z. 5062). */
var BOOT_HASH = (location.hash || "").replace(/^#/, "");
var MAGIC = { ok: /(^|&)access_token=/.test(BOOT_HASH), fehler: "" };
try {
  if(MAGIC.ok) sessionStorage.setItem("kc-magic", "1");
  else if(sessionStorage.getItem("kc-magic") === "1") MAGIC.ok = true;
} catch(e){}
if(/(^|&)error/.test(BOOT_HASH)){
  MAGIC.fehler = /expired/.test(BOOT_HASH)
    ? "Dein Anmelde-Link ist abgelaufen. Melde dich mit deinem Passwort an oder fordere über „Passwort vergessen?“ ein neues Einmalpasswort an."
    : "Die Anmeldung über den Link hat nicht geklappt. Melde dich mit deiner E-Mail und deinem Passwort an.";
  try { history.replaceState(null, "", location.pathname + location.search); } catch(e){}
}
function magicFertig(){ MAGIC.ok = false; try { sessionStorage.removeItem("kc-magic"); } catch(e){} }

var sb = null, SITZUNG = null, CODES = {}, HOERER = [];
function melden(){ HOERER.forEach(function(f){ try { f(); } catch(e){ console.error(e); } }); }
function uid(){ return SITZUNG && SITZUNG.user ? SITZUNG.user.id : null; }

/* Freischaltung neu lesen. Bei Fehler bleibt der alte Stand nicht stehen: lieber gesperrt als falsch frei. */
function rechteLaden(){
  if(!uid()){ CODES = {}; melden(); return Promise.resolve(); }
  return sb.from("entitlements").select("code").eq("user_id", uid()).then(function(r){
    if(r.error) throw r.error;
    var c = {}; (r.data || []).forEach(function(z){ c[z.code] = true; });
    CODES = c; melden();
  }).catch(function(e){ console.warn("KC: Freischaltung nicht lesbar", e); CODES = {}; melden(); });
}
function mussPwWechseln(){
  return sb.from("profiles").select("muss_pw_wechseln").eq("user_id", uid()).single()
    .then(function(r){ return !!(r.data && r.data.muss_pw_wechseln); }, function(){ return false; });
}
/* Wie mergeSt live: Vereinigung je Kapitel, bei gleichem Kapitel gewinnt das Konto. Ausnahme: ein Testergebnis mit
   neuerem Zeitstempel (zeit, nur die neue App setzt ihn) gewinnt samt seinen Wiederholungsthemen. */
function lernMischen(server, lokal){
  server = server || {}; lokal = lokal || {};
  /* Löschmarke (Codex R2, Blocker 2): Wurde im Konto gelöscht, nachdem dieses Gerät zuletzt abgeglichen hat, zählt der
     alte Gerätestand nicht mehr. Verglichen werden nur Werte aus dem Konto, keine Geräteuhren. */
  if((server.zurueckgesetzt || 0) > (lokal.zurueckgesetzt || 0)) lokal = {};
  var out = {}, p;
  for(p in server) out[p] = server[p];
  ["done","weak","quiz"].forEach(function(k){
    var a = server[k] || {}, b = lokal[k] || {}, z = {}, q;
    for(q in a) z[q] = a[q];
    for(q in b) if(!(q in z)) z[q] = b[q];
    out[k] = z;
  });
  var qs = server.quiz || {}, ql = lokal.quiz || {};
  Object.keys(ql).forEach(function(n){
    if(qs[n] && ql[n] && (ql[n].zeit || 0) > (qs[n].zeit || 0)){ out.quiz[n] = ql[n]; if(lokal.weak && n in lokal.weak) out.weak[n] = lokal.weak[n]; }
  });
  /* Wiederholen (Bewertung 19.12.2026): Ein Thema, das auf dem Gerät nach dem letzten Konto-Stand geheilt wurde, darf beim
     Abgleich nicht zurückkommen. Je Kapitel zählt der jüngere Stand der schwachen Themen (weakZeit). */
  var ws = server.weakZeit || {}, wl = lokal.weakZeit || {};
  out.weakZeit = {}; for(p in ws) out.weakZeit[p] = ws[p];
  Object.keys(wl).forEach(function(n){
    if((wl[n] || 0) > (ws[n] || 0) && lokal.weak && n in lokal.weak){ out.weak[n] = lokal.weak[n]; out.weakZeit[n] = wl[n]; }
  });
  /* Weitere Lernfelder (Bewertung D2, 19.12.2026), damit ein zweites Gerät an derselben Stelle weitermacht:
     schritt = Lesestelle je Kapitel (die weitere gewinnt), stufe = Wiederholen-Stufe je Thema (die jüngere gewinnt, Feld t),
     verlauf = letzte Testergebnisse (die längere Liste gewinnt). Alles im selben fortschritt-Objekt, keine neue Spalte. */
  var ss = server.schritt || {}, sl = lokal.schritt || {};
  out.schritt = {}; for(p in ss) out.schritt[p] = ss[p];
  for(p in sl) if(!(p in out.schritt) || (+sl[p] || 0) > (+out.schritt[p] || 0)) out.schritt[p] = sl[p];
  var ts = server.stufe || {}, tl = lokal.stufe || {};
  out.stufe = {}; for(p in ts) out.stufe[p] = ts[p];
  for(p in tl) if(!(p in out.stufe) || ((tl[p] && tl[p].t) || 0) > ((out.stufe[p] && out.stufe[p].t) || 0)) out.stufe[p] = tl[p];
  /* Bewertung D2 R4 (20.12.2026): Neue Verlaufseinträge tragen ihre Zeit ({p, t}) und werden als Menge zusammengeführt,
     damit bei gleich langen, verschiedenen Verläufen nichts verloren geht. Alte Einträge (reine Zahlen, ohne Herkunft)
     lassen sich nicht verlustfrei mischen: Dort gilt weiter die längere Liste. Sie stehen vor den neuen. */
  var vs = server.verlauf || [], vl = lokal.verlauf || [];
  var zahl = function(x){ return typeof x === "number"; }, mitZeit = {}, vk;
  vs.concat(vl).forEach(function(x){ if(x && typeof x === "object" && x.t) mitZeit[x.t + "|" + (x.i || x.p)] = x;   /* i = Eintrags-Kennung (Codex R5) */ });
  var alteS = vs.filter(zahl), alteL = vl.filter(zahl);
  var neue = []; for(vk in mitZeit) neue.push(mitZeit[vk]);
  neue.sort(function(a, b){ return a.t - b.t; });
  out.verlauf = (alteL.length >= alteS.length ? alteL : alteS).concat(neue).slice(-30);
  if(out.schemaVersion == null) out.schemaVersion = 1;
  if(lokal.zurueckgesetzt && !out.zurueckgesetzt) out.zurueckgesetzt = lokal.zurueckgesetzt;
  return out;
}
/* Lesen, ändern, nur schreiben, wenn sich der Konto-Stand seitdem nicht geändert hat (updated_at unverändert).
   Sonst einmal neu lesen und neu rechnen (Codex R2, Blocker 1: ein später Abgleich darf eine Löschung nicht überschreiben). */
var KONFLIKT = "Konto-Stand inzwischen geändert";
function lesenAendernSchreiben(aendern, versuch){
  var id = uid();
  if(!id) return Promise.resolve(null);
  return sb.from("profiles").select("fortschritt,updated_at").eq("user_id", id).single().then(function(r){
    if(r.error) throw r.error;                       /* ohne Profil kein Schreiben: Lernstand bleibt auf dem Gerät */
    var f = (r.data && r.data.fortschritt) || {};
    var erg = aendern(f);                            /* {schreiben:bool, wert:…} */
    if(!erg.schreiben) return erg.wert;
    return fortschrittSchreiben(id, f, r.data ? r.data.updated_at : null).then(function(){ return erg.wert; }, function(e){
      if(e && e.message === KONFLIKT && !versuch) return lesenAendernSchreiben(aendern, 1);
      throw e;
    });
  });
}
function fortschrittAbgleich(fach, lokal){
  return lesenAendernSchreiben(function(f){
    var neu = lernMischen(f[fach], lokal);
    var gleich = JSON.stringify(neu) === JSON.stringify(f[fach] || null);
    f[fach] = neu;
    return { schreiben:!gleich, wert:neu };
  });
}
/* Schreiben gilt nur als erfolgreich, wenn genau die eigene Profilzeile zurückkommt (fail-closed, Codex-Blocker 2:
   ein Update, das null Zeilen trifft, meldet sonst keinen Fehler). */
function fortschrittSchreiben(id, f, stempel){
  var q = sb.from("profiles").update({ fortschritt:f, updated_at:new Date().toISOString() }).eq("user_id", id);
  q = (stempel == null) ? q.is("updated_at", null) : q.eq("updated_at", stempel);
  return q.select("user_id").then(function(u){
    if(u.error) throw u.error;
    if(!u.data || u.data.length !== 1) throw new Error(KONFLIKT);   /* Zeile fehlt oder wurde inzwischen geändert */
  });
}
/* „Fortschritt löschen“ angemeldet: Lernfelder der genannten Fächer auch im Konto leeren, sonst holt der nächste
   Abgleich sie zurück (Codex-Blocker 1). Kaufstand-Spiegel und andere Felder bleiben. */
function lernLeeren(faecher){
  var marke = Date.now();
  return lesenAendernSchreiben(function(f){
    var geaendert = false;
    (faecher || []).forEach(function(x){ if(!f[x]) f[x] = { schemaVersion:1 }; /* Bewertung D2 R2: Löschmarke auch ohne bisherigen Konto-Eintrag, sonst holt ein altes Gerät den Stand zurück */ if(f[x]){ f[x].done = {}; f[x].weak = {}; f[x].quiz = {}; f[x].weakZeit = {}; f[x].schritt = {}; f[x].stufe = {}; f[x].verlauf = []; f[x].zurueckgesetzt = Math.max(marke, (f[x].zurueckgesetzt || 0) + 1); geaendert = true; } });
    return { schreiben:geaendert, wert:null };
  });
}
function pwFertig(){ return sb.from("profiles").update({ muss_pw_wechseln:false }).eq("user_id", uid()).then(function(){}, function(){}); }

var KONTO = {
  echt: true,
  magic: MAGIC,
  angemeldet: function(){ return !!uid(); },
  email: function(){ return SITZUNG && SITZUNG.user ? SITZUNG.user.email || "" : ""; },
  name: function(){ var m = SITZUNG && SITZUNG.user && SITZUNG.user.user_metadata || {}; return String(m.full_name || m.name || ((m.vorname||"")+" "+(m.nachname||"")).trim() || ""); },
  hat: function(code){ return !!CODES[code]; },
  beiAenderung: function(f){ HOERER.push(f); },
  rechteLaden: rechteLaden,
  fortschrittAbgleich: fortschrittAbgleich,
  lernMischen: lernMischen,
  lernLeeren: lernLeeren,

  /* Start: Ergebnis sagt app.js, ob nach einem Mail-Link noch das eigene Passwort fehlt. */
  start: function(){
    if(!window.supabase || !window.supabase.createClient) throw new Error("supabase-js nicht geladen");
    sb = window.supabase.createClient(CFG.url, CFG.anon);
    sb.auth.onAuthStateChange(function(_e, s){ SITZUNG = s || null; });
    return sb.auth.getSession().then(function(r){
      SITZUNG = (r.data && r.data.session) || null;
      if(!SITZUNG){ magicFertig(); return { mussPw:false }; }
      return rechteLaden().then(function(){
        if(!MAGIC.ok) return { mussPw:false };
        return mussPwWechseln().then(function(m){ if(!m) magicFertig(); return { mussPw:m }; });
      });
    });
  },

  anmelden: function(email, pw){
    return sb.auth.signInWithPassword({ email:email, password:pw }).then(function(r){
      if(r.error) return { ok:false, fehler:"E-Mail oder Passwort ist falsch. Bitte prüfe deine Eingabe." };
      SITZUNG = r.data.session;
      return mussPwWechseln().then(function(m){
        return rechteLaden().then(function(){ return { ok:true, mussPw:m }; });
      });
    }, function(){ return { ok:false, fehler:"Keine Verbindung. Bitte versuch es gleich noch einmal." }; });
  },

  /* Erstanmeldung: Start-Passwort aus der Kauf-Mail prüfen, dann eigenes Passwort setzen (wie Live Z. 5340 ff.). */
  erstanmelden: function(email, startPw, neuPw){
    return sb.auth.signInWithPassword({ email:email, password:startPw }).then(function(r){
      if(r.error) return { ok:false, feld:"start", fehler:"Start-Passwort stimmt nicht (steht in deiner Kauf-Mail)." };
      SITZUNG = r.data.session;
      return KONTO.passwortSetzen(neuPw);
    }, function(){ return { ok:false, fehler:"Keine Verbindung. Bitte versuch es gleich noch einmal." }; });
  },

  /* Eigenes Passwort setzen (nach Erstanmeldung oder Mail-Link). */
  passwortSetzen: function(neuPw){
    return sb.auth.updateUser({ password:neuPw }).then(function(u){
      if(u.error) return { ok:false, feld:"neu", fehler:"Passwort konnte nicht gesetzt werden. Bitte versuch es erneut." };
      magicFertig();
      return pwFertig().then(rechteLaden).then(function(){ return { ok:true }; });
    }, function(){ return { ok:false, fehler:"Keine Verbindung. Bitte versuch es gleich noch einmal." }; });
  },
  passwortSpaeter: function(){ magicFertig(); },

  /* Antwort verrät nie, ob es das Konto gibt (wie Live). */
  passwortVergessen: function(email){
    return fetch(CFG.url + "/functions/v1/passwort-reset", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ email:email }) })
      .then(function(){ return { ok:true }; }, function(){ return { ok:false }; });
  },

  /* Abmelden muss auf diesem Gerät immer gelingen (Codex 20.12.2026): Scheitert die Abmeldung am Server (offline, Sitzung abgelaufen),
     wird wenigstens die hier gespeicherte Sitzung entfernt. Sonst wäre man nach dem Neuladen wieder angemeldet. */
  abmelden: function(){
    return sb.auth.signOut().then(function(r){ if(r && r.error) throw r.error; })
      .catch(function(){ return sb.auth.signOut({ scope:"local" }).catch(function(){}); })
      .then(function(){
        try { Object.keys(localStorage).forEach(function(k){ if(/^sb-.+-auth-token/.test(k)) localStorage.removeItem(k); }); } catch(e){}
        SITZUNG = null; CODES = {}; magicFertig(); melden();
      });
  },

  /* Kauf über Renés Payment Links; angemeldet hängt die Konto-ID dran, damit der Webhook den Kauf richtig zuordnet. */
  kaufLink: function(fach, typ){
    var l = (window.KC_KAUFLINKS || {})[fach]; if(!l || !l[typ]) return null;
    var q = [];
    if(uid()) q.push("client_reference_id=" + encodeURIComponent(uid()));
    if(KONTO.email()) q.push("prefilled_email=" + encodeURIComponent(KONTO.email()));
    return l[typ] + (q.length ? "?" + q.join("&") : "");
  }
};

/* Erstattung oder Kauf in einem anderen Tab: beim Zurückkehren die Freischaltung neu lesen (D3). */
var zuletzt = 0;
function auffrischen(){ if(!uid()) return; var t = Date.now(); if(t - zuletzt < 5000) return; zuletzt = t; rechteLaden(); }
document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible") auffrischen(); });
window.addEventListener("pageshow", function(e){ if(e.persisted) auffrischen(); });

/* Jede Konto-Funktion liefert ein Promise und wirft nie sofort: ein sofortiger Fehler (z. B. Bibliothek nicht geladen)
   würde sonst den Auffangweg in app.js umgehen und die App gesperrt lassen (Fehlertest 18.12.2026). */
["start","anmelden","erstanmelden","passwortSetzen","passwortVergessen","abmelden","rechteLaden","fortschrittAbgleich","lernLeeren"].forEach(function(n){
  var f = KONTO[n];
  KONTO[n] = function(){ var a = arguments; return new Promise(function(ok){ ok(f.apply(KONTO, a)); }); };
});
window.KC_KONTO = KONTO;
})();
