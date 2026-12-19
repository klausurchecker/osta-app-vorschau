/* Klausur-Checker Web-App · Stufe 1 17.12.2026 · Stufe 2 (Konto, Kauf) ab 18.12.2026
   Optik: 10_PROJEKTE/Klausurchecker/DESIGN.md (canonical). Didaktik und Inhalte: 1:1 aus den sechs Live-Apps
   (Fachpakete inhalt/<fach>.json, erzeugt von werkzeug/importieren.py). Lektions-, Selbsttest- und Wiederholen-
   Logik sind aus dem OSTA-Hauptskript übernommen; geändert ist nur die Darstellung.
   Stufe 2 (Konto, Kauf, Sync) schließt an die Speicher-Schnittstelle unten an. */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var root = document.documentElement;
var FAECHER = ["osta","ofin","omik","bmak","bmgt","bfin"];
var KATALOG = window.KC_KATALOG || {};   /* Name, Zeichen, Kapitelzahl je Fach (von bauen.py) */
var QP = {}; try { QP = Object.fromEntries(new URLSearchParams(location.search)); } catch(e){}
/* Umstieg nach dem Firestarter-Muster (BAUPLAN_STUFE2.md, Firestarter-Vergleich): Die neue App läuft auf denselben
   sechs Adressen wie die alten Apps. Anmeldung und Lernstand liegen im Browser je Adresse, deshalb gehört jede
   Adresse fest zu einem Fach; ein anderes Fach öffnet seine eigene Adresse. */
var ORT_FACH = (function(){ var m = location.hostname.match(/^([a-z]{4})\.klausurchecker\.de$/); return m && FAECHER.indexOf(m[1])>=0 ? m[1] : null; })();

var STILL = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ================= Symbole (Linien, stroke = currentColor; aus runde1/screens.py) ================= */
var I = {
  start:'<path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z"/>',
  pfad:'<circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="6" r="2.4"/><path d="M8.4 18 H14 A4 4 0 0 0 14 10 H10 A4 4 0 0 1 10 2"/>',
  klausur:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 9 L11 11 L15 7 M9 15 H15"/>',
  wdh:'<path d="M4 12 A8 8 0 0 1 18 6.5 M20 12 A8 8 0 0 1 6 17.5"/><path d="M18 2.5 V6.5 H14 M6 21.5 V17.5 H10"/>',
  ich:'<circle cx="12" cy="8.5" r="4"/><path d="M4 20.5 Q12 12.5 20 20.5"/>',
  pfeil:'<path d="M5 12 H19 M13 6 L19 12 L13 18"/>', zurueck:'<path d="M15 5 L8 12 L15 19"/>', weiter:'<path d="M9 5 L16 12 L9 19"/>',
  runter:'<path d="M6 9 L12 15 L18 9"/>', x:'<path d="M6 6 L18 18 M18 6 L6 18"/>', haken:'<path d="M5 12.5 L10 17 L19 7"/>',
  schloss:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5 V7.5 A4 4 0 0 1 16 7.5 V10.5"/>',
  plus:'<path d="M12 5 V19 M5 12 H19"/>', mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5 L12 13 L20.5 6.5"/>',
  blase:'<path d="M4 18.5 L5.4 14.6 A8 8 0 1 1 9 18 Z"/>', beleg:'<path d="M6 3 H18 V21 L15 19 L12 21 L9 19 L6 21 Z M9 8 H15 M9 12 H15"/>',
  senden:'<path d="M5 12 H19 M13 6 L19 12 L13 18"/>', buch:'<path d="M5 4 H17 A2 2 0 0 1 19 6 V20 H7 A2 2 0 0 1 5 18 Z M5 18 A2 2 0 0 1 7 16 H19"/>',
  uhr:'<circle cx="12" cy="12" r="9"/><path d="M12 7 V12 L15.5 14"/>', recht:'<path d="M12 3 L20 7 V12 C20 16.5 16.5 20 12 21 C7.5 20 4 16.5 4 12 V7 Z"/>',
  druck:'<path d="M7 9 V3 H17 V9 M7 17 H5 A2 2 0 0 1 3 15 V11 A2 2 0 0 1 5 9 H19 A2 2 0 0 1 21 11 V15 A2 2 0 0 1 19 17 H17 M7 14 H17 V21 H7 Z"/>'
};
function ic(n, gr, sw){ gr=gr||22; return '<svg class="ic" viewBox="0 0 24 24" width="'+gr+'" height="'+gr+'" fill="none" stroke="currentColor" stroke-width="'+(sw||1.9)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+I[n]+'</svg>'; }
function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
function txt(html){ var d=document.createElement("div"); d.innerHTML=html; return d.textContent; }

/* ================= Wortmarke (Logo B, marke_B.json) — IDs je Einsatz eindeutig ================= */
var markeNr = 0;
function eindeutig(svg){ markeNr++; return svg.replace(/id="(k\d+h?)"/g, 'id="$1_'+markeNr+'"').replace(/url\(#(k\d+h?)\)/g, 'url(#$1_'+markeNr+')'); }
function dunkel(){ return root.getAttribute("data-theme")==="dark"; }
function marke(h){
  var s = KC_MARKE[dunkel() ? "dunkel" : "hell"];
  var vb = s.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  return eindeutig(s.replace(/width="[^"]+" height="[^"]+"/, 'width="'+(h*vb[2]/vb[3]).toFixed(1)+'" height="'+h+'" role="img" aria-label="Klausur-Checker"'));
}
function marke2(h){  /* E3 A: zweizeilig ohne Bindestrich (runde8/wechsel8.py marke2) */
  var s = KC_MARKE[dunkel() ? "dunkel" : "hell"];
  function zeile(x0, w){ return eindeutig(s.replace(/viewBox="[^"]+"/, 'viewBox="'+x0+' -0.80 '+w+' 0.86"').replace(/width="[^"]+" height="[^"]+"/, 'width="'+(h*w/0.86).toFixed(1)+'" height="'+h+'" style="display:block" aria-hidden="true"')); }
  return '<div style="display:inline-flex;flex-direction:column;gap:'+(h*.1).toFixed(1)+'px" role="img" aria-label="Klausur-Checker">'+zeile(0.0098,3.67)+zeile(4.035,4.10)+'</div>';
}

/* ================= Speicher-Schnittstelle (Stufe 1: nur dieses Gerät; Stufe 2: Konto) ================= */
var Speicher = {
  lesen: function(k, vorgabe){ try { var v=localStorage.getItem("kc-"+k); return v ? JSON.parse(v) : vorgabe; } catch(e){ return vorgabe; } },
  schreiben: function(k, v){ try { localStorage.setItem("kc-"+k, JSON.stringify(v)); } catch(e){} },
  allesLoeschen: function(){ try { Object.keys(localStorage).forEach(function(k){
    if(k.indexOf("kc-")===0 || k.indexOf("bk-plan-")===0) localStorage.removeItem(k);
    /* Lernstand der alten Apps: nur die Lernfelder leeren, Kaufstand und Einstellungen der alten App bleiben */
    else if(/^bwlk-[a-z]+-v1$/.test(k)){ var st=JSON.parse(localStorage.getItem(k)||"{}")||{}; LERNFELDER.forEach(function(x){ delete st[x]; }); localStorage.setItem(k, JSON.stringify(st)); }
  }); } catch(e){} }
};
var APP = Speicher.lesen("app-v1", null) || {faecher:[], aktuell:null, darstellung:"geraet", eingerichtet:false, tage:{}};
APP.tage = APP.tage || {};
function appSichern(){ Speicher.schreiben("app-v1", APP); }
/* Lernstand: derselbe Schlüssel und dasselbe Format wie die alten Apps (bwlk-<fach>-v1: done/weak/quiz je Kapitelnummer,
   geprüft für alle sechs Fächer am 18.12.2026). Die neue App ergänzt nur schritt und verlauf; alle übrigen Felder der
   alten App (Kaufstand-Spiegel, Einstellungen) bleiben unangetastet. So braucht weder der Umstieg noch der Rückweg
   eine Datenübernahme. */
var LERNFELDER = ["done","weak","quiz","schritt","verlauf"];
function lernSchluessel(f){ return "bwlk-"+f+"-v1"; }
function lernLesen(f){
  var st = null;
  try { st = JSON.parse(localStorage.getItem(lernSchluessel(f))); } catch(e){}
  if(!st || typeof st!=="object"){ st = Speicher.lesen("fach-"+f+"-v1", null) || {}; }   /* Vorschau-Stand vom 17./18.12. */
  return st;
}
function lernSchreiben(){ try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch(e){} }
function zuFachAdresse(f){
  if(APP.faecher.indexOf(f)<0) APP.faecher.push(f);
  appSichern();
  var ziel = "?faecher="+encodeURIComponent(APP.faecher.join(","));
  
  location.href = "https://"+f+".klausurchecker.de"+location.pathname+ziel;
}

/* ================= Konto-Schnittstelle =================
   Test- und Live-Bau: window.KC_KONTO aus konto.js (echtes Konto, Freischaltung aus entitlements).
   Vorschau-Bau: Probe-Konto (jede E-Mail, alles frei). bauen.py entfernt den markierten Block in Test und Live
   und bricht ab, wenn danach noch eine Spur davon im Ergebnis steht (BAUPLAN_STUFE2.md D6). */
var KONTO = window.KC_KONTO || null;

var KONTO_AUSFALL = {   /* Konto nicht ladbar: alles wie ohne Konto, nur die Gratis-Kapitel */
  echt:false, magic:{ok:false, fehler:""}, ausfall:true,
  angemeldet:function(){ return false; }, email:function(){ return ""; }, hat:function(){ return false; }, beiAenderung:function(){},
  rechteLaden:function(){ return Promise.resolve(); }, start:function(){ return Promise.resolve({mussPw:false}); },
  kaufLink:function(){ return null; }
};
if(!KONTO) KONTO = KONTO_AUSFALL;

/* ================= Darstellung: Hell · Dunkel · Wie am Gerät (PD) ================= */
var mq = matchMedia("(prefers-color-scheme: dark)");
function themaSetzen(){
  var t = APP.darstellung==="dunkel" ? "dark" : APP.darstellung==="hell" ? "light" : (mq.matches ? "dark" : "light");
  if(QP.theme==="dark"||QP.theme==="light") t=QP.theme;
  root.setAttribute("data-theme", t);
  var mc=document.querySelector("meta[name=theme-color]"); if(mc) mc.setAttribute("content", t==="dark" ? "#0B100D" : "#F4F6F3");
}
themaSetzen();
mq.addEventListener && mq.addEventListener("change", function(){ if(APP.darstellung==="geraet"){ themaSetzen(); neuZeichnen(); } });

/* ================= Fach-Kugel (runde6/start6.py kugel) ================= */
function kugel(f, d, fort, blass){
  var z = (KATALOG[f]||{}).zeichen || "?";
  var ring = "";
  if(fort!==null && fort!==undefined){
    var r=d/2+6, u=2*Math.PI*r, g=d+16;
    ring = '<svg class="ring" width="'+g+'" height="'+g+'" aria-hidden="true"><circle cx="'+g/2+'" cy="'+g/2+'" r="'+r.toFixed(1)+'" fill="none" stroke="var(--spur)" stroke-width="3"/>'+
           '<circle cx="'+g/2+'" cy="'+g/2+'" r="'+r.toFixed(1)+'" fill="none" stroke="var(--akz)" stroke-width="3" stroke-linecap="round" stroke-dasharray="'+(u*fort).toFixed(1)+' '+u.toFixed(1)+'"/></svg>';
  }
  return '<span class="kugel'+(blass?" blass":"")+'" style="width:'+d+'px;height:'+d+'px;margin:'+(fort!=null?8:0)+'px">'+ring+'<span class="k" style="font-size:'+Math.round(d*.44)+'px">'+(blass?ic("plus",Math.round(d*.36),2):esc(z))+'</span></span>';
}

/* ================= Fachpaket laden ================= */
var P = null, F = null, ST = null, KEY = null;
var CACHE = {};
function fachLaden(f){
  if(CACHE[f]) return Promise.resolve(CACHE[f]);
  return fetch("inhalt/"+f+".json", {cache:"no-cache"}).then(function(r){ if(!r.ok) throw new Error("Fachpaket "+f+" fehlt ("+r.status+")"); return r.json(); })
    .then(function(p){ if(p.schema!==1) throw new Error("Fachpaket "+f+": unbekanntes Schema"); CACHE[f]=p; return p; });
}
function fachAktivieren(f){
  if(ORT_FACH && f!==ORT_FACH){ sperren(true); zuFachAdresse(f); return new Promise(function(){}); }   /* Seite wechselt */
  sperren(true);   /* während des Ladens keine Klicks: kein Bildschirm mit halbem Fachwechsel */
  return fachLaden(f).finally(function(){ sperren(false); }).then(function(p){
    P=p; F=f; KEY=lernSchluessel(f);
    ST = lernLesen(f);
    ST.done=ST.done||{}; ST.weak=ST.weak||{}; ST.quiz=ST.quiz||{}; ST.schritt=ST.schritt||{}; ST.verlauf=ST.verlauf||[];
    APP.aktuell=f; appSichern();
    $("fachcss").textContent = p.css;
    var v=$("vorlagen"); v.innerHTML="";
    Object.keys(p.lektionen).forEach(function(n){ var t=document.createElement("template"); t.id="lesson-"+n; t.innerHTML=p.lektionen[n]; v.appendChild(t); });
    /* Fragenbanken als script#qbank-N wie in der Live-App (der Klausursimulator liest sie dort) */
    document.querySelectorAll('script[id^="qbank-"],script#planData').forEach(function(x){ x.remove(); });
    Object.keys(p.quiz).forEach(function(n){ var s=document.createElement("script"); s.type="application/json"; s.id="qbank-"+n; s.textContent=JSON.stringify(p.quiz[n]); v.appendChild(s); });
    $("wzInhalt").innerHTML = "";
    werkzeugeGeladen = {};
    ZT = (window.BWLK_TERMINE && window.BWLK_TERMINE.appTexte) ? window.BWLK_TERMINE.appTexte(f) : null;
    BAUSTEINE = window.KC_BAUSTEINE && KC_BAUSTEINE[f] ? KC_BAUSTEINE[f]($, fmtPct) : {};
    ahaDone = {};
    lernAbgleich();
    return p;
  });
}
/* Konto-Spiegel wie in den alten Apps: profiles.fortschritt[<fach>] (konto.js fortschrittAbgleich). Lokal wird sofort
   gespeichert, das Konto 1,5 s später; ohne Konto oder ohne Verbindung bleibt alles auf dem Gerät. */
var ABGLEICH_T = null;
function save(){ lernSchreiben(); clearTimeout(ABGLEICH_T); ABGLEICH_T = setTimeout(lernAbgleich, 1500); }
function lernAbgleich(){
  if(!F || !KONTO.fortschrittAbgleich || !KONTO.angemeldet()) return;
  var f = F;
  KONTO.fortschrittAbgleich(f, ST).then(function(neu){
    if(!neu || F!==f) return;
    var vorher = JSON.stringify([ST.done, ST.weak, ST.quiz]);
    /* Nicht ersetzen, sondern erneut mischen: Was während der Anfrage auf dem Gerät dazukam (z. B. ein eben beendeter
       Selbsttest), bleibt erhalten und geht mit dem nächsten Abgleich ins Konto (Fehlertest P4, 18.12.2026). */
    var m = KONTO.lernMischen(neu, ST);
    ["done","weak","quiz"].forEach(function(k){ ST[k] = m[k] || {}; });
    if(m.zurueckgesetzt) ST.zurueckgesetzt = m.zurueckgesetzt;   /* Gerät kennt jetzt die letzte Löschung im Konto */
    lernSchreiben();
    if(JSON.stringify([ST.done, ST.weak, ST.quiz])!==vorher && AKTIV && AKTIV!=="lektion") neuZeichnen();
  }).catch(function(e){ console.warn("KC: Lernstand nicht abgeglichen", e); });
}
function heute(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function gelernt(){ APP.tage[heute()]=1; appSichern(); }

/* ================= Zustand je Kapitel (Logik wie Live-App) ================= */
var ZT = null;
function lesson(n){ for(var i=0;i<P.kapitel.length;i++) if(P.kapitel[i].n===n) return P.kapitel[i]; return null; }
function plainT(n){ return txt(lesson(n).t); }
/* Regeln wie in den Live-Apps [Dokument: kc-quellen/<fach>/index.html unlocked()]: Komplettpaket, Gratis-Kapitel,
   einzeln gekauftes Kapitel; OMIK ist mit Konto komplett frei (bkSitzungAktiv). Kein URL-Schalter, kein lokaler Besitz. */
function hasKomplett(f){ return KONTO.hat((f||F)+"-komplett"); }
function unlocked(n){ return hasKomplett() || P.gratis.indexOf(n)>=0 || KONTO.hat(F+"-kap-"+n) || (P.konto_schaltet_alles_frei && KONTO.angemeldet()); }
function activeN(){ for(var i=0;i<P.kapitel.length;i++){ var n=P.kapitel[i].n; if(unlocked(n) && !ST.done[n]) return n; } return null; }
function doneCount(){ var c=0; P.kapitel.forEach(function(k){ if(ST.done[k.n]) c++; }); return c; }
function stepsOf(n){ return (P.schritte[n]||[]).length || 1; }
function fortschritt(){ var tot=0, ist=0; P.kapitel.forEach(function(k){ var s=stepsOf(k.n); tot+=s; ist+= ST.done[k.n] ? s : Math.max(0,(ST.schritt[k.n]||1)-1); }); return tot ? ist/tot : 0; }
function zugangText(f, p){
  p=p||P; f=f||F;
  if(p.konto_schaltet_alles_frei) return "Kostenlos mit Konto";
  return "Kapitel "+p.gratis.join(" und ")+" frei";
}

/* ================= Router ================= */
var LEISTE = [["start","Start","start"],["pfad","Lernpfad","pfad"],["klausur","Klausur","klausur"],["wdh","Wiederholen","wdh"],["profil","Profil","ich"]];
var AKTIV = null;
/* Verlauf wie Firestarter (history.pushState, Simon 19.12.2026): Zurückwischen zeigt den vorigen Bildschirm.
   Einstieg und erste Fächerwahl zählen nicht, damit man nach der Anmeldung nicht dorthin zurückwischt. */
var VERLAUF=[];
function verlaufMerken(name, opt){
  if(name==="einstieg" || (name==="faecher" && !APP.eingerichtet)){ VERLAUF=[]; return; }
  var o = opt ? {teil:opt.teil, art:opt.art, w:opt.w} : null, oben=VERLAUF[VERLAUF.length-1];
  if(oben && oben.n===name) { oben.o=o; return; }
  VERLAUF.push({n:name, o:o});
  try { if(VERLAUF.length===1) history.replaceState({kc:name}, ""); else history.pushState({kc:name}, ""); } catch(e){}
}
function zurueck(ersatz){ if(VERLAUF.length>1){ try { history.back(); return; } catch(e){} } zeige(ersatz); }
window.addEventListener("popstate", function(){
  if(LAEDT || VERLAUF.length<2) return;
  VERLAUF.pop(); var z=VERLAUF[VERLAUF.length-1]; blattZu && blattZu();
  zeige(z.n, Object.assign({ausVerlauf:true}, z.o||{}));
});
/* Vom Homescreen geöffnet (eigenständig) gibt iOS keine Zurückwisch-Geste: dann übernimmt diese hier, vom linken Rand aus */
(function(){
  var eigen = (navigator.standalone===true) || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  if(!eigen) return;
  var sx=0, sy=0, zug=false, el=null;
  document.addEventListener("touchstart", function(e){ if(VERLAUF.length<2 || LAEDT) return; var t=e.touches[0]; if(t.clientX>24) return;
    sx=t.clientX; sy=t.clientY; zug=true; el=document.querySelector(".screen.an"); }, {passive:true});
  document.addEventListener("touchmove", function(e){ if(!zug || !el) return; var t=e.touches[0], dx=t.clientX-sx, dy=t.clientY-sy;
    if(dx<12 && Math.abs(dy)>Math.abs(dx)){ zug=false; el.style.transform=""; return; }
    if(dx>0){ el.style.transition="none"; el.style.transform="translateX("+dx+"px)"; } }, {passive:true});
  function ende(e){ if(!zug || !el) return; zug=false; var t=(e.changedTouches||[])[0], dx=t ? t.clientX-sx : 0, x=el;
    if(dx>80){ x.style.transition="transform .2s ease-out"; x.style.transform="translateX(100%)"; setTimeout(function(){ x.style.transition="none"; x.style.transform=""; zurueck("start"); }, 190); }
    else { x.style.transition="transform .2s ease-out"; x.style.transform=""; } }
  document.addEventListener("touchend", ende, {passive:true}); document.addEventListener("touchcancel", ende, {passive:true});
})();
function zeige(name, opt){
  if(LAEDT) return;   /* kein Bildschirmwechsel mitten im Fachwechsel (auch nicht per Tastatur) */
  if(!(opt && opt.ausVerlauf)){ if(name==="faecher" && AKTIV!=="faecher") EB_HER=AKTIV; verlaufMerken(name, opt); }
  document.querySelectorAll(".screen").forEach(function(s){ s.classList.toggle("an", s.id==="s-"+name); });
  document.body.setAttribute("data-screen", name);
  if(name==="einstieg") welteSkalieren();   /* erst jetzt ist die Höhe der unteren Gruppe messbar */
  var mitLeiste = ["start","pfad","klausur","wdh","profil"].indexOf(name)>=0;
  if(mitLeiste) document.body.removeAttribute("data-ohne-leiste"); else document.body.setAttribute("data-ohne-leiste","");
  var tab = {werkzeug:"klausur", recht:"profil", hilfe:"profil"}[name] || name;
  document.querySelectorAll(".tab").forEach(function(t){ var an=t.dataset.tab===tab; t.classList.toggle("an", an); if(an) t.setAttribute("aria-current","page"); else t.removeAttribute("aria-current"); });
  $("lfuss").classList.toggle("versteckt", name!=="lektion");
  $("hcEingabe").classList.toggle("versteckt", name!=="hilfe");
  $("ebFuss").classList.toggle("versteckt", name!=="faecher");
  AKTIV = name;
  var r = RENDER[name]; if(r) r(opt||{});
  if(!(opt && opt.keinScroll)) window.scrollTo(0,0);
  var h = document.querySelector("#s-"+name+" h1, #s-"+name+" h2"); if(h && name!=="lektion"){ h.setAttribute("tabindex","-1"); }
}
function neuZeichnen(){ if(AKTIV && RENDER[AKTIV] && AKTIV!=="lektion") RENDER[AKTIV]({keinScroll:true}); else einstiegMarke(); }
function leisteBauen(){
  $("leiste").innerHTML = '<span class="seiten-marke">'+marke(22)+'</span>' + LEISTE.map(function(t){ return '<button class="tab" data-tab="'+t[0]+'">'+ic(t[2],22)+'<span>'+t[1]+'</span></button>'; }).join("");
  $("leiste").querySelectorAll(".tab").forEach(function(b){ b.addEventListener("click", function(){ zeige(b.dataset.tab); }); });
}

/* ================= Einstieg (E3 A) mit Einflug C, danach Ruhe ================= */
/* 19.12.: alle Kugeln 24 px höher (Simon am iPhone: K-Kugel zu nah am Schriftzug); Abstand zueinander unverändert */
var BLASEN = [[118,126,104,"σ²",""],[276,94,70,"x̄","d"],[300,238,88,"Σ",""],[96,288,56,"P","d"],[196,368,96,"K","marke"]];
function einstiegMarke(){ var m=$("e3marke"); if(m) m.innerHTML = marke2(34); }
function einstiegBauen(){
  var w=$("welt"), h="";
  BLASEN.forEach(function(b){
    var inhalt = b[4]==="marke" ? KC_KGLYPH(dunkel() ? "#F1F3F2" : "#121413", "var(--akz)", Math.round(b[2]*.62)) : '<span style="font-size:'+Math.round(b[2]*.42)+'px">'+b[3]+'</span>';
    h += '<div class="ek '+(b[4]==="d"?"d":"")+'" data-x="'+b[0]+'" data-y="'+b[1]+'" data-r="'+b[2]/2+'" style="width:'+b[2]+'px;height:'+b[2]+'px;left:0;top:0;font-size:'+b[2]+'px">'+inhalt+'</div>';
  });
  w.innerHTML = h; einstiegMarke(); welteSkalieren();
  var K=[].slice.call(w.querySelectorAll(".ek")).map(function(el,i){
    var r=+el.dataset.r, hx=+el.dataset.x, hy=+el.dataset.y, dx=hx-195, dy=hy-256, l=Math.hypot(dx,dy)||1, marke=i===4;
    return {el:el,r:r,hx:hx,hy:hy,x:marke?hx:hx+dx/l*420,y:marke?hy+60:hy+dy/l*420,vx:0,vy:0,start:i*.13,marke:marke};
  });
  function setze(k){ k.el.style.transform="translate("+(k.x-k.r).toFixed(2)+"px,"+(k.y-k.r).toFixed(2)+"px)"; }
  if(STILL){ K.forEach(function(k){ k.x=k.hx; k.y=k.hy; setze(k); }); return; }
  K.forEach(function(k){ if(k.marke) k.el.style.opacity="0"; setze(k); });
  var t0=null, tv=null;
  function schritt(ts){
    if(t0===null){ t0=tv=ts; }
    var t=(ts-t0)/1000, dt=Math.min(.05,(ts-tv)/1000), ruhe=true; tv=ts;
    K.forEach(function(k){ if(t<k.start){ ruhe=false; return; }
      var st=k.marke?30:38, da=k.marke?7:8.5;
      k.vx+=(st*(k.hx-k.x)-da*k.vx)*dt; k.vy+=(st*(k.hy-k.y)-da*k.vy)*dt; k.x+=k.vx*dt; k.y+=k.vy*dt;
      if(k.marke) k.el.style.opacity=Math.min(1,Math.max(0,(t-k.start)*2.2)).toFixed(2);
      if(Math.abs(k.hx-k.x)>.3||Math.abs(k.hy-k.y)>.3||Math.abs(k.vx)>.3) ruhe=false; setze(k); });
    if(!ruhe && t<4) requestAnimationFrame(schritt); else K.forEach(function(k){ k.x=k.hx; k.y=k.hy; k.el.style.opacity=""; setze(k); });
  }
  requestAnimationFrame(schritt);
  w.addEventListener("pointerdown", function(){ t0=-1e9; }, {once:true}); /* Tippen springt ans Ende */
}
/* 19.12.: Die Kugeln schrumpfen, wenn die Höhe knapp ist, damit die K-Kugel immer mindestens 32 px über dem Schriftzug endet
   (vorher nur nach Breite skaliert: bei 760 px Höhe lag die K-Kugel 41 px im Schriftzug). 416 = Unterkante der K-Kugel in Welt-Koordinaten. */
var WELT_K_UNTEN = 416, WELT_ABSTAND = 32;
function welteSkalieren(){ var w=$("welt"); if(!w) return;
  var s=Math.min(1.25, window.innerWidth/390), u=document.querySelector("#s-einstieg .einstieg-unten");
  if(u && u.offsetHeight){ var frei=u.getBoundingClientRect().top - w.parentNode.getBoundingClientRect().top - w.offsetTop - WELT_ABSTAND; if(frei>0) s=Math.min(s, frei/WELT_K_UNTEN); }
  w.style.transform="scale("+s+")"; w.style.marginBottom=(520*(s-1))+"px"; }
window.addEventListener("resize", welteSkalieren);

/* ================= Blätter ================= */
function blatt(titel, html, rechts){
  $("blattInhalt").innerHTML = '<div class="griff"></div><div class="bk"><h2>'+titel+'</h2><button type="button" id="blattZu">'+(rechts||"Schließen")+'</button></div>'+html;
  $("blattHg").classList.add("an"); $("blatt").classList.add("an");
  $("blattZu").onclick = blattZu; $("blattZu").focus();
}
function blattZu(){ $("blattHg").classList.remove("an"); $("blatt").classList.remove("an"); }
document.addEventListener("keydown", function(e){ if(e.key==="Escape") blattZu(); });

function stufe2(was){   /* Apple, Google, Rechnungen: kommen in einer späteren Ausbaustufe (D2) */
  var mail = /Apple|Google/.test(was) && !KONTO.ausfall;
  blatt(was, '<p class="leise" style="font-size:15px;line-height:1.5;margin-bottom:18px">Das kommt in einer späteren Ausbaustufe.'+(mail?' Melde dich bis dahin mit deiner E-Mail an.':'')+'</p>'+
    (mail ? '<button class="pill haupt" id="b2mail">Mit E-Mail anmelden</button>' : APP.eingerichtet ? "" : '<button class="pill haupt" id="b2gast">Ohne Konto weiter</button>'));
  var g=$("b2gast"); if(g) g.onclick=function(){ blattZu(); zeige("faecher"); };
  var m=$("b2mail"); if(m) m.onclick=function(){ anmeldenBlatt(); };
}
var MAILMUSTER = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function nachAnmeldung(){
  blattZu();
  if(!APP.eingerichtet) zeige("faecher"); else zeige(AKTIV==="profil"?"profil":AKTIV||"start", {keinScroll:true});
}
function knopfLaeuft(b, an, text){ b.disabled=an; if(text) b.textContent=text; }
function anmeldenBlatt(vorbelegt, hinweis){
  var hin = hinweis ? '<p class="feld-f" role="alert" style="margin:0 0 14px">'+esc(hinweis)+'</p>'
          : KONTO.texte ? '<p class="leise" style="font-size:14px;line-height:1.5;margin-bottom:16px">'+KONTO.texte.anmelden+'</p>'
          : '<p class="leise" style="font-size:14px;line-height:1.5;margin-bottom:16px">Mit deinem Klausur-Checker-Konto. Nach dem Kauf steht dein Start-Passwort in der Bestätigungsmail.</p>';
  blatt("Mit E-Mail anmelden", hin+
    '<form id="anmForm" novalidate><label class="feld-l" for="anmE">E-Mail</label><input class="feld" id="anmE" type="email" autocomplete="username" inputmode="email" placeholder="du@beispiel.de">'+
    '<div id="anmPwBox" hidden><label class="feld-l" for="anmP">Passwort</label><input class="feld" id="anmP" type="password" autocomplete="current-password"></div>'+
    '<p id="anmFehler" class="feld-f" role="alert"></p><button class="pill haupt" id="anmWeiter" type="submit">Weiter</button></form>'+
    '<div class="blatt-links"><button type="button" id="anmVergessen">Passwort vergessen?</button>'+(KONTO.kontoAnlegen?'<button type="button" id="anmNeu">Kostenloses Konto anlegen</button>':'')+'</div>');
  var E=$("anmE"), Pw=$("anmP"), box=$("anmPwBox"), f=$("anmFehler"), b=$("anmWeiter");
  if(typeof vorbelegt==="string" && vorbelegt) E.value=vorbelegt;
  setTimeout(function(){ E.focus(); }, 50);
  $("anmVergessen").onclick=function(){ vergessenBlatt((E.value||"").trim()); };
  var nb=$("anmNeu"); if(nb) nb.onclick=function(){ kontoAnlegenBlatt((E.value||"").trim()); };
  $("anmForm").onsubmit=function(ev){
    ev.preventDefault();
    var e=(E.value||"").trim().toLowerCase();
    if(!MAILMUSTER.test(e)){ f.textContent="Bitte gib eine gültige E-Mail-Adresse ein."; E.focus(); return; }
    if(box.hidden){ f.textContent=""; box.hidden=false; b.textContent="Anmelden"; Pw.focus(); return; }
    if(!Pw.value){ f.textContent="Bitte gib dein Passwort ein."; Pw.focus(); return; }
    knopfLaeuft(b, true, "Einen Moment …");
    KONTO.anmelden(e, Pw.value).then(function(r){
      knopfLaeuft(b, false, "Anmelden");
      if(!r.ok){ f.textContent=r.fehler; Pw.focus(); Pw.select(); return; }
      if(r.mussPw) passwortSetzenBlatt(false); else nachAnmeldung();
    });
  };
}
/* Erstanmeldung (Start-Passwort aus der Kauf-Mail) oder Mail-Link: einmalig eigenes Passwort festlegen (wie Live). */
function passwortSetzenBlatt(perLink){
  blatt("Eigenes Passwort festlegen",
    '<p class="leise" style="font-size:14px;line-height:1.5;margin-bottom:16px">'+(perLink?"Du bist über den Link aus deiner E-Mail angemeldet.":"Du hast dich mit deinem Start-Passwort angemeldet.")+' Leg jetzt einmalig dein eigenes Passwort fest, damit kommst du auch ohne Mail wieder hinein.</p>'+
    '<form id="pwForm" novalidate><input type="email" autocomplete="username" value="'+esc(KONTO.email())+'" hidden>'+
    '<label class="feld-l" for="pwN">Neues Passwort</label><input class="feld" id="pwN" type="password" autocomplete="new-password" minlength="6">'+
    '<label class="feld-l" for="pwW">Passwort wiederholen</label><input class="feld" id="pwW" type="password" autocomplete="new-password">'+
    '<p id="pwFehler" class="feld-f" role="alert"></p><button class="pill haupt" id="pwOk" type="submit">Passwort speichern</button></form>'+
    '<div class="blatt-links"><button type="button" id="pwSpaeter">Später festlegen, jetzt loslegen</button></div>', "Später");
  var N=$("pwN"), W=$("pwW"), f=$("pwFehler"), b=$("pwOk");
  setTimeout(function(){ N.focus(); }, 50);
  function spaeter(){ KONTO.passwortSpaeter(); nachAnmeldung(); }
  $("pwSpaeter").onclick=spaeter; $("blattZu").onclick=spaeter;
  $("pwForm").onsubmit=function(ev){
    ev.preventDefault();
    if((N.value||"").length<6){ f.textContent="Bitte mindestens 6 Zeichen."; N.focus(); return; }
    if(N.value!==W.value){ f.textContent="Die beiden Passwörter stimmen nicht überein."; W.focus(); return; }
    knopfLaeuft(b, true, "Einen Moment …");
    KONTO.passwortSetzen(N.value).then(function(r){
      knopfLaeuft(b, false, "Passwort speichern");
      if(!r.ok){ f.textContent=r.fehler; return; }
      nachAnmeldung();
    });
  };
}
function vergessenBlatt(mail){
  blatt("Passwort vergessen",
    '<p class="leise" style="font-size:14px;line-height:1.5;margin-bottom:16px">Gib deine E-Mail-Adresse ein. Wenn es dazu ein Konto gibt, schicken wir dir ein neues Einmalpasswort.</p>'+
    '<form id="vgForm" novalidate><label class="feld-l" for="vgE">E-Mail</label><input class="feld" id="vgE" type="email" autocomplete="username" inputmode="email" placeholder="du@beispiel.de">'+
    '<p id="vgFehler" class="feld-f" role="alert"></p><button class="pill haupt" id="vgOk" type="submit">Einmalpasswort schicken</button></form>');
  var E=$("vgE"), f=$("vgFehler"), b=$("vgOk"); E.value=mail||""; setTimeout(function(){ E.focus(); }, 50);
  $("vgForm").onsubmit=function(ev){
    ev.preventDefault(); var e=(E.value||"").trim().toLowerCase();
    if(!MAILMUSTER.test(e)){ f.textContent="Bitte gib eine gültige E-Mail-Adresse ein."; E.focus(); return; }
    knopfLaeuft(b, true, "Einen Moment …");
    KONTO.passwortVergessen(e).then(function(r){
      knopfLaeuft(b, false, "Einmalpasswort schicken");
      if(!r.ok){ f.textContent="Das hat nicht geklappt. Bitte versuch es später noch einmal."; return; }
      blatt("E-Mail ist unterwegs", '<p style="font-size:15px;line-height:1.5;margin-bottom:18px">Wenn es ein Konto mit <b>'+esc(e)+'</b> gibt, kommt gleich ein neues Einmalpasswort. Schau auch im Spam-Ordner nach.</p><button class="pill haupt" id="vgZurueck">Zur Anmeldung</button>');
      $("vgZurueck").onclick=function(){ anmeldenBlatt(e); };
    });
  };
}
/* Kostenloses Konto (Funktion free-signup, nur OSTA, OMIK und OFIN). Noch nicht angeschlossen: Die Landingpages legen
   Konten heute über functions/v1/anmeldung mit Bestätigungsmail an; welcher Weg in der App gilt, entscheidet Simon (D11).
   Der Knopf erscheint erst, wenn KONTO.kontoAnlegen existiert. */
function kontoAnlegenBlatt(mail){
  var fach = ["osta","omik","ofin"].indexOf(F||APP.aktuell)>=0 ? (F||APP.aktuell) : "osta";
  blatt("Kostenloses Konto",
    '<p class="leise" style="font-size:14px;line-height:1.5;margin-bottom:16px">Wir schicken dir eine E-Mail. Darin steht dein Einmalpasswort, mit dem du dich hier anmeldest.</p>'+
    '<form id="kaForm" novalidate><label class="feld-l" for="kaV">Vorname <span class="leise" style="font-weight:500">(freiwillig)</span></label><input class="feld" id="kaV" autocomplete="given-name">'+
    '<label class="feld-l" for="kaE">E-Mail</label><input class="feld" id="kaE" type="email" autocomplete="email" inputmode="email" placeholder="du@beispiel.de">'+
    '<p id="kaFehler" class="feld-f" role="alert"></p><button class="pill haupt" id="kaOk" type="submit">Konto anlegen</button></form>');
  var E=$("kaE"), V=$("kaV"), f=$("kaFehler"), b=$("kaOk"); E.value=mail||""; setTimeout(function(){ V.focus(); }, 50);
  $("kaForm").onsubmit=function(ev){
    ev.preventDefault(); var e=(E.value||"").trim().toLowerCase();
    if(!MAILMUSTER.test(e)){ f.textContent="Bitte gib eine gültige E-Mail-Adresse ein."; E.focus(); return; }
    knopfLaeuft(b, true, "Einen Moment …");
    KONTO.kontoAnlegen(e, fach, (V.value||"").trim()).then(function(r){
      knopfLaeuft(b, false, "Konto anlegen");
      if(!r.ok){ f.textContent=r.fehler||"Das hat nicht geklappt. Bitte versuch es später noch einmal."; return; }
      if(r.status==="exists"){ anmeldenBlatt(e, "Zu dieser E-Mail gibt es schon ein Konto. Melde dich an oder nutze „Passwort vergessen?“."); return; }
      blatt("Schau in dein Postfach", '<p style="font-size:15px;line-height:1.5;margin-bottom:18px">Wir haben dir an <b>'+esc(e)+'</b> eine E-Mail geschickt. Mit dem Einmalpasswort darin meldest du dich hier an und legst danach dein eigenes Passwort fest.</p><button class="pill haupt" id="kaZurueck">Zur Anmeldung</button>');
      $("kaZurueck").onclick=function(){ anmeldenBlatt(e); };
    });
  };
}
function fachWechselnBlatt(){
  var h = APP.faecher.map(function(f){
    var p=CACHE[f], fort = p && f===F ? Math.round(fortschritt()*100)+" % geschafft" : "";
    return '<button class="fz" data-f="'+f+'">'+kugel(f,40)+'<span class="t"><b>'+esc(KATALOG[f].name)+'</b><small>'+esc(KATALOG[f].kuerzel)+(fort?" · "+fort:"")+'</small></span>'+(f===F?'<span class="akt">aktuell</span>':'<span class="leise">'+ic("weiter",18)+'</span>')+'</button>';
  }).join("");
  var rest = FAECHER.filter(function(f){ return APP.faecher.indexOf(f)<0; });
  if(rest.length) h += '<button class="fz" id="fzNeu"><span style="width:40px;display:flex;justify-content:center;color:var(--akz)">'+ic("plus",22,2.2)+'</span><span class="t"><b>Fach hinzufügen</b><small>'+rest.map(function(f){ return KATALOG[f].name; }).slice(0,2).join(", ")+(rest.length>2?" und "+(rest.length-2)+" weitere":"")+'</small></span><span class="leise">'+ic("weiter",18)+'</span></button>';
  blatt("Fach wechseln", h);
  $("blattInhalt").querySelectorAll("[data-f]").forEach(function(b){ b.onclick=function(){ blattZu(); if(b.dataset.f!==F) fachAktivieren(b.dataset.f).then(function(){ zeige(AKTIV==="pfad"?"pfad":"start"); }).catch(fehler); }; });
  var n=$("fzNeu"); if(n) n.onclick=function(){ fachHinzufuegenBlatt(); };
}
function fachHinzufuegenBlatt(danach){
  var rest = FAECHER.filter(function(f){ return APP.faecher.indexOf(f)<0; });
  var h = rest.map(function(f){ return '<button class="fz" data-f="'+f+'">'+kugel(f,40)+'<span class="t"><b>'+esc(KATALOG[f].name)+'</b><small>'+esc(KATALOG[f].kuerzel)+' · '+KATALOG[f].kapitel+' Kapitel · '+esc(KATALOG[f].zugang)+'</small></span><span style="color:var(--akz)">'+ic("plus",20,2.2)+'</span></button>'; }).join("") ||
          '<p class="leise">Du hast alle Fächer aktiviert.</p>';
  blatt("Fach hinzufügen", h);
  $("blattInhalt").querySelectorAll("[data-f]").forEach(function(b){ b.onclick=function(){ APP.faecher.push(b.dataset.f); appSichern(); blattZu(); if(danach) danach(b.dataset.f); else if(AKTIV==="faecher") RENDER.faecher({}); else fachAktivieren(b.dataset.f).then(function(){ zeige("start"); }).catch(fehler); }; });
}
/* Kauf-Blatt: Preise und Inhalte wie in der Live-App (renderStore, osta Z. 4780 ff.); Kauf über Renés Payment Links
   in neuem Tab, beim Zurückkehren liest konto.js die Freischaltung neu. */
function kaufZeile(titel, preis, text, link, knopf){
  return '<div class="k3" style="padding:16px 18px;margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:12px"><b>'+titel+'</b><b class="h">'+preis+'</b></div><p class="leise" style="font-size:13.5px;margin-top:6px;line-height:1.45">'+text+'</p>'+
    (link?'<a class="pill haupt kauf-knopf" href="'+esc(link)+'" target="_blank" rel="noopener" style="margin-top:12px;height:50px;font-size:15.5px;text-decoration:none">'+knopf+'</a>':'')+'</div>';
}
function kaufBlatt(kontext){
  var p=P, h='', kauf=function(t){ return KONTO.kaufLink(F, t); };
  if(kontext) h+='<p style="font-size:15px;line-height:1.5;margin-bottom:14px"><b>'+esc(kontext)+'</b> ist noch gesperrt.</p>';
  if(p.konto_schaltet_alles_frei){
    h+='<p class="leise" style="font-size:15px;line-height:1.5;margin-bottom:16px">'+esc(p.name)+' ist mit einem kostenlosen Konto komplett frei.</p>';
    if(!KONTO.angemeldet() && !KONTO.ausfall) h+='<button class="pill haupt" id="kaufAnm">Anmelden</button>'+
      '<p class="leise" style="font-size:13px;line-height:1.5;margin-top:12px">Noch kein Konto? Das kostenlose Konto bekommst du auf <a href="https://www.klausurchecker.de/'+esc(F)+'.html" target="_blank" rel="noopener">klausurchecker.de</a>.</p>';
  } else if(hasKomplett()){
    h+='<p style="font-size:15px;line-height:1.5">Du hast das Komplettpaket. Alle Kapitel sind frei.</p>';
  } else {
    var link=kauf("paket"), eigene=P.kapitel.filter(function(k){ return KONTO.hat(F+"-kap-"+k.n); }).length;
    h+=kaufZeile(esc(p.kuerzel)+' Komplettpaket', '49,90 €', 'Alle '+p.kapitel.length+' Kapitel in der App · WORKBOOK mit allen Handouts per E-Mail · Live Q&amp;A gratis dazu', link, 'Komplettpaket freischalten')+
       kaufZeile('Kapitel-Bundle', '8,90 €', 'Lektion + Handout-PDF für ein Kapitel. Dein Kapitel wählst du beim Bezahlen.', kauf("bundle"), 'Kapitel wählen und freischalten');
    if(KONTO.hat(F+"-qa")) h+='<p class="leise" style="font-size:13.5px;line-height:1.5;margin:4px 0 10px"><b style="color:var(--ink)">Live Q&amp;A freigeschaltet.</b> Den Termin stimmen wir in der WhatsApp-Gruppe ab, den Link bekommst du per E-Mail.</p>';
    else if(eigene>0) h+=kaufZeile('Live Q&amp;A (online)', '10,00 €', '120 Minuten vor der Klausur. Du schickst deine schwierigsten Aufgaben vorab ein.', kauf("qa"), 'Live Q&amp;A freischalten');
    if(!link) h+='<p class="leise" style="font-size:13px;line-height:1.5">'+(KONTO.texte?KONTO.texte.kauf:'Kaufen ist hier gerade nicht möglich. Schreib uns über Hilfe und Kontakt.')+'</p>';
    else if(!KONTO.angemeldet()) h+='<p class="leise" style="font-size:13px;line-height:1.5"><button type="button" class="textknopf" id="kaufAnm">Melde dich vorher an</button>, dann landet der Kauf direkt in deinem Konto. Ohne Anmeldung kommen deine Zugangsdaten per E-Mail.</p>';
  }
  blatt("Freischalten", h);
  var ka=$("kaufAnm"); if(ka) ka.onclick=function(){ anmeldenBlatt(); };
}

/* ================= Fächerwahl (EB) + H2 B ================= */
var EB_BEARBEITEN = false, LAEDT = false, EB_HER = "";
function sperren(an){ LAEDT = an; document.body.toggleAttribute("aria-busy", an); document.body.style.pointerEvents = an ? "none" : ""; }
var RENDER = {};
RENDER.faecher = function(){
  var erst = !APP.eingerichtet;
  var liste = erst ? FAECHER : APP.faecher;
  var gewaehlt = erst ? (APP._wahl = APP._wahl || []) : APP.faecher;
  var h = '<div class="eb"><div class="eb-kopf">'+marke(18)+(erst?'':'<button id="ebBearb">'+(EB_BEARBEITEN?"Fertig":"Bearbeiten")+'</button>')+'</div>'+
    '<h1>Was lernst du gerade?</h1><p class="unter">'+(erst?'Tippe deine Fächer an. Du kannst später jederzeit eins dazunehmen.':'Tippe ein Fach an, um es zu öffnen. Mit + kommt eins dazu, mit „Bearbeiten“ nimmst du eins wieder heraus.')+'</p><div class="eb-raster">';
  liste.forEach(function(f){
    var k=KATALOG[f], an=gewaehlt.indexOf(f)>=0;
    h += '<button class="eb-karte" data-f="'+f+'" aria-pressed="'+an+'">'+(EB_BEARBEITEN?'<span class="minus" data-weg="'+f+'" aria-label="'+esc(k.name)+' entfernen"><span>–</span></span>':'')+
      kugel(f,62)+'<b>'+esc(k.name)+'</b><small>'+esc(k.zugang)+'</small>'+(an?'<span class="akt">Aktiviert</span>':'<span class="leise" style="margin-top:auto;font:600 12px/1 var(--text)">Antippen</span>')+'</button>';
  });
  if(!erst && FAECHER.length>APP.faecher.length) h += '<button class="eb-karte neu" id="ebNeu"><span class="plus">'+ic("plus",22,2.2)+'</span><b>Fach hinzufügen</b><small>'+(FAECHER.length-APP.faecher.length)+' weitere</small></button>';
  h += '</div></div>';
  $("s-faecher").innerHTML = h;
  $("s-faecher").querySelectorAll(".eb-karte[data-f]").forEach(function(b){ b.onclick=function(e){
    var f=b.dataset.f;
    if(e.target.closest("[data-weg]")){
      if(APP.faecher.length<2 || LAEDT) return;
      var rest = APP.faecher.filter(function(x){ return x!==f; });
      function weg(){ APP.faecher = rest; appSichern(); RENDER.faecher(); }
      if(F===f && ORT_FACH){ APP.faecher = rest; sperren(true); zuFachAdresse(rest[0]); return; }
      if(F===f){ sperren(true); fachAktivieren(rest[0]).then(function(){ sperren(false); weg(); }, function(err){ sperren(false); fehler(err); }); }
      else weg();
      return; }
    if(EB_BEARBEITEN) return;   /* Bearbeiten-Modus öffnet kein Fach (DESIGN.md Anhang C2) */
    if(erst){ var i=gewaehlt.indexOf(f); if(i>=0) gewaehlt.splice(i,1); else gewaehlt.push(f); RENDER.faecher(); }
    else fachAktivieren(f).then(function(){ zeige("start"); }).catch(fehler);
  }; });
  var bb=$("ebBearb"); if(bb) bb.onclick=function(){ EB_BEARBEITEN=!EB_BEARBEITEN; RENDER.faecher(); };
  var nn=$("ebNeu"); if(nn) nn.onclick=function(){ fachHinzufuegenBlatt(); };
  var n = gewaehlt.length;
  $("ebFuss").innerHTML = erst ? '<button class="pill haupt" id="ebWeiter"'+(n?"":" disabled")+'>'+(n?"Weiter mit "+n+(n===1?" Fach":" Fächern"):"Wähle mindestens ein Fach")+'</button>'
                               : '<button class="pill neben" id="ebWeiter">'+(EB_HER==="profil"?"Zurück zum Profil":"Zur Startseite")+'</button>';
  $("ebWeiter").onclick = function(){
    if(erst){ if(!n) return; if(ORT_FACH && gewaehlt.indexOf(ORT_FACH)>0){ gewaehlt.splice(gewaehlt.indexOf(ORT_FACH),1); gewaehlt.unshift(ORT_FACH); } APP.faecher=gewaehlt.slice(); APP.eingerichtet=true; delete APP._wahl; appSichern(); h2b(gewaehlt, function(){ fachAktivieren(gewaehlt[0]).then(function(){ zeige("start"); }).catch(fehler); }); }
    else if(EB_HER==="profil") zurueck("profil");
    else zeige("start");
  };
};
/* H2 B: „Weiter mit N Fächern“ macht die Fach-Kugeln zum Haken (0,8 s), dann Startseite */
function h2b(faecher, fertig){
  if(STILL){ fertig(); return; }
  var karten=[].slice.call(document.querySelectorAll(".eb-karte[aria-pressed=true] .kugel"));
  var ov=document.createElement("div"); ov.style.cssText="position:fixed;inset:0;z-index:90;pointer-events:none"; document.body.appendChild(ov);
  var cx=innerWidth/2, cy=innerHeight/2;
  karten.forEach(function(k,i){ var r=k.getBoundingClientRect(), c=k.cloneNode(true); c.style.cssText+="position:fixed;left:"+r.left+"px;top:"+r.top+"px;margin:0;transition:transform .45s cubic-bezier(.5,0,.2,1) "+(i*.05)+"s,opacity .2s ease .4s";
    ov.appendChild(c); requestAnimationFrame(function(){ requestAnimationFrame(function(){ c.style.transform="translate("+(cx-r.left-r.width/2)+"px,"+(cy-r.top-r.height/2)+"px) scale(.4)"; c.style.opacity="0"; }); }); });
  var hk=document.createElement("div"); hk.innerHTML='<svg viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="var(--akz)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 L10 17 L19 7" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .3s ease .45s"/></svg>';
  hk.style.cssText="position:fixed;left:50%;top:50%;translate:-50% -50%"; ov.appendChild(hk);
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ hk.querySelector("path").style.strokeDashoffset="0"; }); });
  setTimeout(function(){ ov.remove(); fertig(); }, 800);
  ov.addEventListener("click", function(){}, {once:true});
}

/* ================= Startseite (FB) ================= */
function daysTo(iso){ var t=new Date(iso.slice(0,10)+"T12:00:00"), n=new Date(); return Math.max(0, Math.round((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))/86400000)); }
function serie(){ var n=0, d=new Date(); if(!APP.tage[heute()]) d.setDate(d.getDate()-1);
  for(;;){ var k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); if(APP.tage[k]){ n++; d.setDate(d.getDate()-1); } else break; } return n; }
function punkte(){ var h="", d=new Date(); d.setDate(d.getDate()-27);
  for(var i=0;i<28;i++){ var k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    h += i===27 && !APP.tage[k] ? '<i class="heute"></i>' : '<i class="'+(APP.tage[k]?"an":"")+'"></i>'; d.setDate(d.getDate()+1); }
  return '<div class="punkte" aria-hidden="true">'+h+'</div>'; }
function fachKopf(rechts){
  return '<div class="fkopf">'+kugel(F,52,fortschritt())+'<div class="nm"><b>'+esc(P.name)+'</b><small>'+esc(zugangText())+' · '+Math.round(fortschritt()*100)+' % geschafft</small></div>'+rechts+'</div>';
}
RENDER.start = function(){
  var dc=doneCount(), an=activeN(), tot=P.kapitel.length, rest=tot-dc;
  var satz, nach="";
  if(ZT && ZT.klausurTag){
    var d=daysTo(ZT.klausurTag);
    /* „Im Plan“ [Annahme]: höchstens ein Kapitel pro verbleibendem Tag */
    satz = 'Noch <em>'+d+(d===1?" Tag.":" Tage.")+'</em><br><span>'+(rest===0?"Alles durch. Jetzt wiederholen.":rest<=d?"Du liegst im Plan.":"Heute ein Kapitel mehr.")+'</span>';
  } else {
    /* Kein Datum in termine.js: kein Countdown, nur der Satz aus termine.js (hubSub, erster Satz) */
    var unter = ZT && ZT.hubSub ? ZT.hubSub.split(/(?<=\.)\s/)[0] : "Termin folgt.";
    satz = (rest===0 ? 'Alle <em>'+tot+' Kapitel</em><br><span>geschafft.</span>' : dc===0 ? (an!==null && ST.schritt[an] ? 'Mitten in<br><em>Kapitel '+an+'.</em>' : '<em>'+tot+' Kapitel.</em><br><span>'+(an!==null?'Fang mit Kapitel '+an+' an.':'Leg los.')+'</span>') : 'Noch <em>'+rest+' Kapitel.</em><br><span>'+dc+' hast du schon.</span>')+
           '';
    nach = '<p class="leise" style="font-size:14.5px;line-height:1.45;margin:-8px 0 20px">'+esc(unter)+'</p>';
  }
  var h = fachKopf('<button class="fachtaste" id="fachTaste" aria-haspopup="dialog">Fach '+ic("runter",15,2.6)+'</button>')+'<h1 class="satz">'+satz+'</h1>'+nach+'<div class="start-raster">';
  if(an!==null){
    var S=stepsOf(an), cur=Math.min(S, ST.schritt[an]||1), segs="";
    for(var i=1;i<=S;i++) segs+='<i class="'+(i<=cur?"an":"")+'"></i>';
    h += '<button class="weiter" id="weiterKarte"><div class="oben"><span class="cap">Weiter · Kapitel '+an+'</span><span class="zahl"><b>'+cur+'</b><small> / '+S+'</small></span></div>'+
         '<p class="ti">'+lesson(an).t+'</p><div class="seg">'+segs+'</div><span class="pill">'+(ST.schritt[an]?"Weiter lernen":"Kapitel starten")+' '+ic("pfeil",20,2.2)+'</span></button>';
  } else if(dc<tot){
    var zu=P.kapitel.filter(function(k){ return !unlocked(k.n); })[0];
    h += '<button class="weiter" id="weiterKarte"><div class="oben"><span class="cap">Gratis-Kapitel geschafft</span></div><p class="ti">Weiter mit Kapitel '+zu.n+'</p><span class="pill">Freischalten '+ic("pfeil",20,2.2)+'</span></button>';
  } else {
    h += '<button class="weiter" id="weiterKarte"><div class="oben"><span class="cap">Alle Kapitel geschafft</span></div><p class="ti">Jetzt gezielt wiederholen</p><span class="pill">Zum Wiederholen '+ic("pfeil",20,2.2)+'</span></button>';
  }
  var q=ST.verlauf.slice(-7), sc=0, sn=0; Object.keys(ST.quiz).forEach(function(n){ sc+=ST.quiz[n].c; sn+=ST.quiz[n].n; });
  var pct = sn ? Math.round(100*sc/sn) : null, mx=100;
  var balken = q.length ? '<div class="balken" aria-hidden="true">'+q.map(function(v,i){ return '<i class="'+(i===q.length-1?"an":"")+'" style="height:'+Math.max(8,v/mx*100)+'%"></i>'; }).join("")+'</div>' : '<p class="leise" style="font-size:12.5px;margin-top:auto;line-height:1.35">nach deinem ersten Selbsttest</p>';
  var s=serie();
  h += '<div class="zwei"><div class="k3"><span class="cap leise">Serie</span><p class="gross"><b>'+s+'</b> <span>'+(s===1?"Tag":"Tage")+'</span></p>'+punkte()+'</div>'+
       '<div class="k3"><span class="cap leise">Richtig</span><p class="gross" style="margin-bottom:2px"><b>'+(pct===null?"–":pct)+'</b><span style="font-size:20px;color:var(--ink)">'+(pct===null?"":" %")+'</span></p>'+(sn?'<span style="font-size:12.5px;font-weight:600;color:var(--richtig)">'+sc+' von '+sn+' Fragen</span>':'')+balken+'</div></div>';
  var weak=0, wk=0; Object.keys(ST.weak).forEach(function(n){ if(ST.weak[n] && ST.weak[n].length){ weak+=ST.weak[n].length; wk++; } });
  /* Runde 3 A1 (Simon 19.12.2026): Symbol ohne Fläche, zwei Zeilen, Pfeil wie die Simulator-Karte */
  if(weak) h += '<button class="k3 karte-zeile breit" id="heuteDran" style="padding:16px 18px"><span class="hd-symb">'+ic("wdh",22)+'</span><span class="t"><b style="font-size:15.5px">Heute dran</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">'+weak+(weak===1?" Thema wartet":" Themen warten")+'</span></span><span class="leise">'+ic("pfeil",20)+'</span></button>';
  if(P.werkzeuge.simulator) h += '<button class="k3 karte-zeile" id="probeKarte" style="padding:16px 18px">'+ic("klausur",22)+'<span class="t"><b style="font-size:15.5px">Klausursimulator</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">Probeklausur · alle Kapitel</span></span><span class="leise">'+ic("pfeil",20)+'</span></button>';
  h += waZeile(true)+'</div>';
  $("s-start").innerHTML = '<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>'+h;
  $("fachTaste").onclick = fachWechselnBlatt;
  $("weiterKarte").onclick = function(){ if(an!==null) openLesson(an, {schritt:ST.schritt[an]||1}); else if(dc<tot) kaufBlatt(null); else zeige("wdh"); };
  var hd=$("heuteDran"); if(hd) hd.onclick=function(){ zeige("wdh"); };
  var pk=$("probeKarte"); if(pk) pk.onclick=function(){ werkzeugOeffnen("simulator"); };
  waBinden();
};
/* Unsere weiteren Apps (WA): nur Firestarter */
function waZeile(breit){
  return '<a class="k3 karte-zeile wa-zeile'+(breit?" breit":"")+'" href="'+KC_FIRESTARTER.url+'" target="_blank" rel="noopener" style="padding:16px 18px;text-decoration:none"><img src="bilder/firestarter_icon.png" alt="" width="40" height="40" style="width:40px;height:40px;border-radius:9px;flex:none;box-shadow:0 0 0 .5px rgba(0,0,0,.12)"><span class="t"><span class="cap leise" style="font-size:10px">Unsere weiteren Apps</span><b style="display:block;font-size:15px;margin-top:4px">Firestarter</b><span class="leise" style="display:block;font-size:12.5px;margin-top:2px">Finanzbildung für Einsteiger</span></span><span class="leise">'+ic("pfeil",20)+'</span></a>';
}
function waBinden(){}

/* ================= Lernpfad (LA) ================= */
RENDER.pfad = function(){
  var dc=doneCount(), an=activeN(), tot=P.kapitel.length, segs="";
  P.kapitel.forEach(function(k){ segs+='<i class="'+(ST.done[k.n]?"an":"")+'"></i>'; });
  var klausur = ZT && ZT.klausurTag ? "Klausur in "+daysTo(ZT.klausurTag)+" Tagen" : "";
  var h = '<div class="pkopf">'+kugel(F,52,fortschritt())+'<div class="nm"><b>'+esc(P.name)+'</b><small>'+esc(zugangText())+' · '+dc+' von '+tot+' Kapiteln fertig</small></div><button class="fachtaste" id="fachTaste2">Fach '+ic("runter",15,2.6)+'</button></div>'+
          '<div class="seg s6" style="margin-top:16px">'+segs+'</div><div class="pzeile"><span>'+(an!==null?"Kapitel "+an+" läuft":dc===tot?"Alle Kapitel fertig":"Gratis-Kapitel fertig")+'</span><span>'+esc(klausur)+'</span></div><div id="kapListe">';
  /* 19.12.2026 Simon: grüne Karte fehlt, wenn kein Kapitel läuft -> erstes gesperrtes Kapitel wird zur Karte (wie Startseite „Gratis-Kapitel geschafft“) */
  var zuKarte = an===null ? (P.kapitel.filter(function(k){ return !ST.done[k.n] && !unlocked(k.n); })[0]||{}).n : null;
  P.kapitel.forEach(function(k){
    var n=k.n, done=!!ST.done[n], frei=unlocked(n);
    if(n===zuKarte){
      h += '<div class="kap aktiv" data-n="'+n+'"><small>'+(dc>0?"Gratis-Kapitel geschafft · ":"")+'Kapitel '+n+'</small><p class="ti">'+k.t+'</p>'+
           '<p style="font-size:13.5px;line-height:1.4;margin:-6px 0 16px;opacity:.86">'+esc(k.s||"")+'</p>'+
           '<button class="pill" data-open="'+n+'">Freischalten '+ic("pfeil",20,2.2)+'</button></div>';
    } else if(n===an){
      var namen=P.schritte[n]||[], S=namen.length, cur=Math.min(S, ST.schritt[n]||1), sg="";
      for(var i=1;i<=S;i++) sg+='<i class="'+(i<=cur?"an":"")+'"></i>';
      var test = namen[S-1]||"Test", qz=ST.quiz[n];
      h += '<div class="kap aktiv" data-n="'+n+'"><small>Weiter · Kapitel '+n+'</small><p class="ti">'+k.t+'</p><div class="seg s6">'+sg+'</div>'+
           '<div class="stufen"><span>'+esc(namen[0]||"Einstieg")+'</span><span>'+cur+' / '+S+'</span><span>'+esc(test)+'</span></div>'+
           '<button class="pill" data-open="'+n+'">'+(cur>=S?"Selbsttest fortsetzen":ST.schritt[n]?"Weiter lernen":"Kapitel starten")+' '+ic("pfeil",20,2.2)+'</button></div>';
    } else {
      var q=ST.quiz[n];
      h += '<button class="kap '+(done?"fertig":frei?"frei":"zu")+'" data-n="'+n+'"><span class="kr">'+(done?ic("haken",16,3):frei?n:ic("schloss",14,2))+'</span><span class="t"><small>Kapitel '+n+' · '+(done?"fertig":frei?"verfügbar":"freischalten")+'</small><b>'+k.t+'</b>'+
           (done && q ? '<p>Selbsttest: '+q.c+' von '+q.n+' richtig</p>' : '<p>'+k.s+'</p>')+'</span></button>';
    }
  });
  h += '</div>';
  if(!hasKomplett() && !P.konto_schaltet_alles_frei) h += '<button class="pill neben" id="pfadKauf" style="margin-top:22px">Alle Kapitel freischalten</button>';
  $("s-pfad").innerHTML = h;
  $("fachTaste2").onclick = fachWechselnBlatt;
  $("kapListe").onclick = function(e){
    var b=e.target.closest("[data-n]"); if(!b) return; var n=+b.dataset.n;
    if(!lesson(n)) return;                                                /* unbekannte Nummer: nichts tun */
  if(!unlocked(n)){ kaufBlatt("Kapitel "+n+" · "+plainT(n)); return; }
    openLesson(n, {schritt: ST.done[n] ? 1 : (ST.schritt[n]||1)});
  };
  var pk=$("pfadKauf"); if(pk) pk.onclick=function(){ kaufBlatt(null); };
};

/* ================= Lektion (KB) — Logik aus der Live-App ================= */
var STEP=1, TOTAL=1, CURN=0, MAXSTEP=1, quizStarted=false, quizBar=null;
function openLesson(n, opts){
  if(!unlocked(n)){ kaufBlatt("Kapitel "+n+" · "+plainT(n)); return; }   /* zentraler Wächter, auch für Links */
  lektionZeigen(n, opts);
}
function lektionZeigen(n, opts){
  var tpl=$("lesson-"+n); if(!tpl){ kaufBlatt("Kapitel "+n); return; }
  CURN=n; quizStarted=false; quizBar=null; ahaDone={};   /* neues Lektions-DOM -> Regler neu verbinden */
  var lb=$("lbody"); lb.innerHTML=""; lb.appendChild(tpl.content.cloneNode(true));
  var steps=lb.querySelectorAll(".lstep"); TOTAL=steps.length;
  steps.forEach(function(s,i){ s.dataset.step=i+1; });
  STEP = (opts && opts.gotoQuiz) ? TOTAL : Math.min(TOTAL, (opts && opts.schritt) || 1);
  MAXSTEP = Math.max(STEP, ST.done[n] ? TOTAL : (ST.schritt[n]||1));
  $("lkTitel").innerHTML = "<small>Kapitel "+n+"</small><b>"+lesson(n).t+"</b>";
  zeige("lektion"); renderStep(); gelernt();
}
function renderSegs(){
  var h=""; for(var k=1;k<=TOTAL;k++) h+='<button type="button" class="'+(k===STEP?"cur":k<STEP?"an":"")+'"'+(k>MAXSTEP?" disabled":"")+' data-go="'+k+'" aria-label="Schritt '+k+' von '+TOTAL+'"></button>';
  $("lSegs").innerHTML=h; $("lCount").textContent=STEP+" / "+TOTAL;
}
function renderStep(){
  var steps=$("lbody").querySelectorAll(".lstep"), cur=null;
  steps.forEach(function(s){ var on=(+s.dataset.step===STEP); s.classList.toggle("on",on); if(on) cur=s; });
  if(STEP>MAXSTEP) MAXSTEP=STEP;
  if(!ST.done[CURN]){ ST.schritt[CURN]=Math.max(ST.schritt[CURN]||1, STEP); save(); }
  renderSegs();
  $("lPrev").disabled = STEP<=1;
  if(STEP===TOTAL){ startQuizOnce(); fussQuiz(); } else { fussLektion(); }
  window.scrollTo(0,0);
  if(cur && cur.querySelector("[data-aha]")) initAha(cur.querySelector("[data-aha]").dataset.aha);
  else if(cur && cur.dataset.aha) initAha(cur.dataset.aha);
  var h=cur && cur.querySelector("h2"); if(h){ h.setAttribute("tabindex","-1"); }
}
function fussLektion(){ $("lNext").innerHTML="Weiter "+ic("pfeil",20,2.2); $("lNext").disabled=false; $("lNext").onclick=function(){ if(STEP<TOTAL){ STEP++; renderStep(); } }; }
function fussQuiz(){ if(quizBar) quizBar(); }
$("lPrev").addEventListener("click", function(){ if(STEP>1){ STEP--; renderStep(); } });
$("lSegs").addEventListener("click", function(e){ var b=e.target.closest("button[data-go]"); if(!b||b.disabled) return; STEP=+b.dataset.go; renderStep(); });
$("lZu").addEventListener("click", function(){ zeige("pfad"); });
(function(){ /* Wisch-Geste: links = weiter, rechts = zurück */
  var x0=null, y0=null, area=$("lbody");
  area.addEventListener("touchstart", function(e){ if(e.touches.length===1){ x0=e.touches[0].clientX; y0=e.touches[0].clientY; } }, {passive:true});
  area.addEventListener("touchend", function(e){ if(x0===null) return; var dx=e.changedTouches[0].clientX-x0, dy=e.changedTouches[0].clientY-y0; x0=null; y0=null;
    if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)) return; var t=e.target;
    if(t.closest && (t.closest("input")||t.closest(".aha")||t.closest("#qarea"))) return;
    if(dx<0 && STEP<TOTAL){ STEP++; renderStep(); } else if(dx>0 && STEP>1 && STEP!==TOTAL){ STEP--; renderStep(); } }, {passive:true});
})();

/* AHA-Bausteine: Code je Fach aus laufzeit/bausteine.js */
var BAUSTEINE = {}, ahaDone = {};
function fmtPct(x,dec){ return x.toFixed(dec).replace(".",",")+"&nbsp;%"; }
function initAha(type){ if(!type || ahaDone[CURN+"-"+type]) return; if(BAUSTEINE[type]){ BAUSTEINE[type](); ahaDone[CURN+"-"+type]=true; } }

/* Live-Frage (lokal) */
document.addEventListener("click", function(e){
  if(e.target && e.target.id==="liveqSave"){ var v=$("liveqInput") ? $("liveqInput").value.trim() : ""; if(!v) return;
    Speicher.schreiben("liveq-"+F+"-"+CURN, v); var s=$("liveqSaved"); if(s){ s.classList.add("on"); setTimeout(function(){ s.classList.remove("on"); }, 2600); } }
});
/* Begriffe antippen */
document.addEventListener("click", function(e){
  var t=e.target.closest && e.target.closest(".mark-term");
  document.querySelectorAll(".tipbubble").forEach(function(b){ b.remove(); });
  if(!t) return;
  var b=document.createElement("div"); b.className="tipbubble"; b.setAttribute("role","tooltip"); b.textContent=t.getAttribute("data-tip");
  b.style.cssText="position:fixed;z-index:70;max-width:280px;background:var(--ink);color:var(--bg);font-size:13px;line-height:1.5;padding:11px 13px;border-radius:14px;box-shadow:0 14px 34px rgba(0,0,0,.2)";
  document.body.appendChild(b); var r=t.getBoundingClientRect();
  b.style.left=Math.max(12,Math.min(r.left,innerWidth-b.offsetWidth-12))+"px"; b.style.top=(r.bottom+8)+"px"; e.stopPropagation();
});

/* ================= Selbsttest (SA) — adaptive Logik 1:1 ================= */
function startQuizOnce(){ if(quizStarted) return; quizStarted=true; buildQuiz(CURN); }
function buildQuiz(n){
  var bank=P.quiz[n]; if(!bank || !$("qarea")) return;
  var cfg=bank.engine, pools={mittel:[],schwer:[],leicht:[]};
  bank.questions.forEach(function(q){ if(pools[q.difficulty]) pools[q.difficulty].push(q); });
  var used={}, totalCorrect=0, totalAnswered=0, roundIndex=0, lastBatch={correct:0,n:1}, wrongSubs={}, runden=[];
  var qarea=$("qarea"), bar=$("qbar"), roundTitle=$("roundTitle"), scoreTag=$("scoreTag");
  var qa=$("qactions"); if(qa) qa.style.display="none";
  var kopf=document.querySelector(".lstep.on .quizhead"); if(kopf) kopf.style.display="none";
  var qb=document.querySelector(".lstep.on .qbar"); if(qb) qb.style.display="none";
  function remaining(){ return bank.questions.length-Object.keys(used).length; }
  function take(diff,cnt){ var out=[], order=[diff].concat(["mittel","schwer","leicht"].filter(function(d){ return d!==diff; }));
    order.forEach(function(d){ (pools[d]||[]).forEach(function(q){ if(out.length<cnt && !used[q.id]){ used[q.id]=true; out.push(q); } }); }); return out; }
  function parseNum(x){ x=(x||"").replace(",",".").trim(); if(x.indexOf("/")>0){ var p=x.split("/"); return p.length===2 ? parseFloat(p[0])/parseFloat(p[1]) : NaN; } return parseFloat(x); }
  var curSet=[], curIdx=0, roundCorrect=0, roundTitleTxt="";
  function fuss(html, an){ $("lNext").innerHTML=html; $("lNext").disabled=!an; quizBar=function(){ fuss(html, an); $("lNext").onclick=fussAktion; }; $("lNext").onclick=fussAktion; }
  var fussAktion=function(){};
  function renderSet(set,title,intro){ curSet=set; curIdx=0; roundCorrect=0; roundTitleTxt=title; qarea.innerHTML = intro ? "<div class='rintro' style='margin-bottom:12px'>"+intro+"</div>" : ""; renderOneQ(); }
  function renderOneQ(){
    var q=curSet[curIdx];
    var alt=qarea.querySelector(".q"); if(alt) alt.remove();
    var box=document.createElement("div"); box.className="q"; box.id="box_"+q.id;
    var h="<div class='sa-kopf'><span>"+esc(roundTitleTxt)+"</span><span>Frage "+(curIdx+1)+" / "+curSet.length+"</span></div><div class='sa-thema'>"+q.subtopic+"</div><div class='sa-stamm'>"+q.stem+"</div>";
    if(q.type==="single"){ q.options.forEach(function(o,oi){ h+="<button type='button' class='sa-opt' data-oi='"+oi+"'><span class='bu'>"+String.fromCharCode(65+oi)+"</span><span>"+o+"</span><span class='lb'></span></button>"; }); }
    else h+="<input class='sa-zahl' id='num_"+q.id+"' inputmode='decimal' placeholder='Zahl eingeben, z. B. 0,29' aria-label='Deine Zahl'>";
    h+="<div id='fb_"+q.id+"' aria-live='polite'></div>"; box.innerHTML=h; qarea.appendChild(box);
    if(q.type==="single"){ box.querySelectorAll(".sa-opt").forEach(function(o){ o.addEventListener("click", function(){ answerOne(q,box,parseInt(o.dataset.oi,10)); }); }); fussAktion=function(){}; fuss("Antwort antippen", false); }
    else { fussAktion=function(){ answerOne(q,box,null); }; fuss("Prüfen", true);
      $("num_"+q.id).addEventListener("keydown", function(e){ if(e.key==="Enter"){ e.preventDefault(); answerOne(q,box,null); } }); }
    if(roundTitle) roundTitle.textContent=roundTitleTxt; window.scrollTo(0,0);
  }
  function answerOne(q,box,oi){
    if(box.classList.contains("locked")) return;
    var ok=false;
    if(q.type==="single") ok=(q.options[oi]===q.answer);
    else { var el=$("num_"+q.id), raw=(el.value||"").trim(); if(raw===""){ el.focus(); return; } var v=parseNum(raw); ok=!isNaN(v) && Math.abs(v-q.answer)<=(q.tolerance||0.001); el.disabled=true; el.classList.add(ok?"richtig":"falsch"); }
    box.classList.add("locked");
    if(q.type==="single"){
      box.querySelectorAll(".sa-opt").forEach(function(op,k){ op.disabled=true; op.classList.add("gesperrt");
        if(q.options[k]===q.answer){ op.classList.add("richtig"); op.querySelector(".bu").innerHTML=ic("haken",15,3); op.querySelector(".lb").textContent="Richtig"; } });
      if(!ok){ var w=box.querySelectorAll(".sa-opt")[oi]; w.classList.add("falsch"); w.querySelector(".bu").innerHTML=ic("x",13,3); w.querySelector(".lb").textContent="Deine Antwort"; }
    }
    $("fb_"+q.id).innerHTML="<div class='erkl "+(ok?"richtig":"falsch")+"'><div class='ko'>"+(ok?ic("haken",18,2.6)+" Richtig":ic("x",16,2.6)+" Noch nicht")+"</div>"+q.feedback+(ok?"":"<small>„"+q.subtopic+"“ landet in <b>Wiederholen</b>.</small>")+"</div>";
    if(ok){ roundCorrect++; totalCorrect++; } else wrongSubs[q.subtopic]=true;
    totalAnswered++; if(scoreTag) scoreTag.textContent="Gesamt: "+totalCorrect+" / "+totalAnswered;
    var last=(curIdx===curSet.length-1);
    fussAktion=function(){ var ri=qarea.querySelector(".rintro"); if(ri) ri.remove(); if(!last){ curIdx++; renderOneQ(); } else endRound(); };
    fuss((last?"Runde abschließen":"Nächste Frage")+" "+ic("pfeil",20,2.2), true);
    if(!STILL && ok){ var b=box.querySelector(".sa-opt.richtig .bu")||box.querySelector(".erkl .ko"); if(b && b.animate) b.animate([{transform:"scale(.6)"},{transform:"scale(1.15)"},{transform:"scale(1)"}],{duration:420,easing:"ease-out"}); }
    var fb=$("fb_"+q.id); if(fb.scrollIntoView) fb.scrollIntoView({block:"nearest", behavior: STILL?"auto":"smooth"});
  }
  function endRound(){
    lastBatch={correct:roundCorrect, n:curSet.length}; runden.push(roundTitleTxt.replace(/ ·.*/,"")+": "+roundCorrect+" von "+curSet.length);
    if(roundIndex===1){ var pass=roundCorrect>=cfg.passThreshold, nd=pass?cfg.onPass:cfg.onFail, nextSet=take(nd,cfg.followupCount);
      var intro=pass?"<b>Stark, "+roundCorrect+" von "+curSet.length+".</b> Zwei schwerere Aufgaben.":"<b>"+roundCorrect+" von "+curSet.length+".</b> Hier zwei Aufgaben zum Festigen.";
      roundIndex=2; renderSet(nextSet, pass?"Runde 2 · Vertiefung":"Runde 2 · Festigung", intro);
    } else moreOrFinish();
  }
  function moreOrFinish(){
    if(remaining()<=0){ finish(); return; }
    var alt=qarea.querySelector(".q"); if(alt) alt.remove();
    qarea.innerHTML="<div class='erkl richtig' style='border-left-color:var(--akz)'><div class='ko'>Runde geschafft</div>Gesamt bisher: "+totalCorrect+" von "+totalAnswered+" richtig. Willst du noch "+Math.min(cfg.moreCount,remaining())+" Fragen?</div>"+
      "<button class='pill neben' id='moreBtn' style='margin-top:14px'>Mehr Fragen ("+Math.min(cfg.moreCount,remaining())+")</button>";
    $("moreBtn").onclick=function(){ var harder=(lastBatch.correct/lastBatch.n)>=0.5, nd=harder?"schwer":"leicht", nextSet=take(nd,cfg.moreCount);
      roundIndex++; renderSet(nextSet, "Runde "+roundIndex+(harder?" · schwerer":" · leichter"), harder?"Du bist gut drauf, wir legen nach.":"Wir festigen weiter."); };
    fussAktion=finish; fuss("Abschließen "+ic("pfeil",20,2.2), true);
  }
  function finish(){
    var pct=totalAnswered ? Math.round(100*totalCorrect/totalAnswered) : 0;
    ST.quiz[n]={c:totalCorrect, n:totalAnswered, zeit:Date.now()}; ST.weak[n]=Object.keys(wrongSubs); ST.verlauf.push(pct); ST.verlauf=ST.verlauf.slice(-30); save();
    var w=Object.keys(wrongSubs);
    qarea.innerHTML="<div class='ergebnis'><div id='ergKugel'>"+ergebnisKugel(pct)+"</div><h2>"+totalCorrect+" von "+totalAnswered+" richtig</h2><p>"+esc(runden.join(" · "))+"</p>"+
      (w.length?"<div class='k3 wdh-liste'><div class='cap leise' style='padding:16px 18px 4px'>Landet in Wiederholen</div>"+w.map(function(s){ return "<div class='zeile'><i></i><span>"+s+"</span></div>"; }).join("")+"</div>":"<div class='k3' style='padding:16px 18px;margin-top:18px;text-align:left'>Alles saß. Nichts landet in Wiederholen.</div>")+
      "<p style='margin-top:16px'>Den Feinschliff und deine persönlichen Fragen machen wir in der Live-Q&amp;A-Session.</p></div>";
    fussAktion=function(){ ST.done[n]=1; save(); h3(n); }; fuss("Kapitel abschließen "+ic("pfeil",20,2.2), true);
  }
  roundIndex=1; renderSet(take("mittel", cfg.startCount), "Runde 1", null);
}
function ergebnisKugel(pct){ return '<span class="kugel" style="width:150px;height:150px;margin:6px auto 18px;display:flex"><span class="k" style="font:600 40px/1 var(--kopf);font-style:normal;letter-spacing:-.03em">'+pct+'&#8239;%</span></span>'; }
/* H3: Ergebnis-Kugel fliegt in den Kapitelkreis im Lernpfad (0,75 s), nächstes Kapitel als Weiter-Karte */
function h3(n){
  var k=document.querySelector("#ergKugel .kugel"), r=k ? k.getBoundingClientRect() : null;
  zeige("pfad");
  if(STILL || !r) return;
  var ziel=document.querySelector('#kapListe [data-n="'+n+'"] .kr'); if(!ziel) return;
  var z=ziel.getBoundingClientRect(), c=k.cloneNode(true);
  c.style.cssText+="position:fixed;left:"+r.left+"px;top:"+r.top+"px;margin:0;z-index:90;pointer-events:none;transition:transform .75s cubic-bezier(.5,0,.2,1),opacity .15s ease .65s";
  document.body.appendChild(c); ziel.style.opacity="0";
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ c.style.transform="translate("+(z.left+z.width/2-r.left-75)+"px,"+(z.top+z.height/2-r.top-75)+"px) scale(.2)"; c.style.opacity="0"; }); });
  setTimeout(function(){ c.remove(); ziel.style.opacity=""; if(ziel.animate) ziel.animate([{transform:"scale(.6)"},{transform:"scale(1.15)"},{transform:"scale(1)"}],{duration:260}); }, 760);
}

/* ================= Klausur: Simulator · Formelsammlung · Notfallplan (Werkzeuge der Live-App) ================= */
var werkzeugeGeladen = {};
RENDER.klausur = function(){
  var w=P.werkzeuge, h='<h1 class="satz" style="font-size:30px">Klausur</h1>';
  var liste=[["simulator","Klausursimulator","Probeklausur unter echten Bedingungen","klausur"],["spick","Formelsammlung","Alle Formeln auf einen Blick, auch zum Ausdrucken","buch"],["plan","Notfallplan","Dein Lernplan bis zur Klausur","uhr"]].filter(function(x){ return w[x[0]]; });
  if(!liste.length) h += '<div class="k3" style="padding:18px"><b>Für '+esc(P.name)+' gibt es noch keine Probeklausur.</b><p class="leise" style="margin-top:6px;font-size:14px;line-height:1.5">Lerne die Kapitel im Lernpfad. Der Selbsttest am Ende jedes Kapitels zeigt dir, was sitzt.</p></div>';
  else h += '<div class="k3" style="overflow:hidden">'+liste.map(function(x){ return '<button class="zeile" data-w="'+x[0]+'"><span style="color:var(--akz)">'+ic(x[3],22)+'</span><span><b>'+x[1]+'</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">'+x[2]+'</span></span><span class="rechts">'+ic("weiter",18)+'</span></button>'; }).join("")+'</div>';
  $("s-klausur").innerHTML='<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>'+h;
  $("s-klausur").querySelectorAll("[data-w]").forEach(function(b){ b.onclick=function(){ werkzeugOeffnen(b.dataset.w); }; });
};
function werkzeugOeffnen(w){
  var titel={simulator:"Klausursimulator",spick:"Formelsammlung",plan:"Notfallplan"}[w];
  zeige("werkzeug");
  var sw=$("s-werkzeug"); if(!sw.querySelector(".p-bg")) sw.insertAdjacentHTML("afterbegin", '<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>');
  if(w==="spick"){ formelnOeffnen(); return; }
  $("wzKopf").innerHTML='<button class="zurueck" id="wzZurueck">'+ic("zurueck",18,2.2)+' Klausur</button><h1>'+titel+'</h1>';
  $("wzZurueck").onclick=function(){ zeige("klausur"); };
  document.querySelectorAll("#wzInhalt > [data-wz]").forEach(function(d){ d.style.display = d.dataset.wz===w ? "" : "none"; });
  if(!werkzeugeGeladen[w]){
    var d=document.createElement("div"); d.dataset.wz=w; d.id="screen-"+w;   /* die Werkzeug-CSS der Live-App hängt an #screen-simulator / #screen-plan */
    d.innerHTML=P.werkzeuge[w];
    d.querySelectorAll(".scr-h, [data-tab]").forEach(function(x){ if(x.classList.contains("scr-h")) x.remove(); });
    $("wzInhalt").appendChild(d); werkzeugeGeladen[w]=true;
    if(w==="plan"){ var pd=document.getElementById("planData"); if(pd) pd.remove(); pd=document.createElement("script"); pd.type="application/json"; pd.id="planData"; pd.textContent=JSON.stringify(P.plan); document.body.appendChild(pd); }
    window.KC_IC = ic;   /* Symbole für die neue Simulator-Oberfläche (werkzeug_huelle.py) */
    window.BK_HAS_KOMPLETT = hasKomplett; window.BK_SIM_SHARE_URL = location.href.split("?")[0];
    window.BK_SIM_ACCESS = function(){ try { return !!hasKomplett(); } catch(e){ return false; } };   /* wie Live-App */
    window.BK_SIM_BUY = function(){ kaufBlatt(null); };
    var core = {simulator:"KC_WERKZEUG_simCore", spick:"KC_WERKZEUG_spickCore", plan:"KC_WERKZEUG_planCore"}[w];
    try { if(window[core]) window[core](); if(w==="simulator" && window.BK_SIM_OPEN) window.BK_SIM_OPEN(); } catch(e){ console.error("Werkzeug "+w, e); }
    if(w==="plan"){ var pdn=document.getElementById("planDone"); if(pdn && !pdn.hidden) d.innerHTML = notfallGeschafft(); notfallBinden(d); }
  } else if(w==="simulator" && window.BK_SIM_OPEN) window.BK_SIM_OPEN();
}

/* ---------- Formelsammlung (Runde 3, Simon 19.12.2026): Inhaltsverzeichnis, dann Kapitel mit wischbarer Leiste ----------
   Inhalt bleibt die Formelsammlung der Live-App (P.werkzeuge.spick); Drucken nutzt deren Druckansicht 1:1. */
var FS = null;
function formelnLesen(){
  var box=document.createElement("div"); box.innerHTML=P.werkzeuge.spick;
  return Array.prototype.map.call(box.querySelectorAll(".spick-kapitel"), function(k){
    var kh=k.querySelector(".spick-kh"), titel=(kh?kh.innerHTML:"").replace(/^Kapitel\s*\d+\s*·\s*/,"");
    var kurz=txt(titel).replace(/^[^:]*:\s*/,"").replace(/\s*\(.*\)$/,""); if(kurz.length>30 && kurz.indexOf(" ")>0) kurz=kurz.slice(0,28).replace(/\s+\S*$/,"")+" …";
    var mk=k.querySelector(".spick-merke");
    return { nr:+(k.id.replace(/\D/g,"")), titel:titel, kurz:kurz,
      formeln:Array.prototype.map.call(k.querySelectorAll(".spick-formel"), function(f){ var n=f.querySelector(".spick-fname"), c=f.querySelector("code"), h=f.querySelector(".spick-hinweis");
        return {name:n?n.innerHTML:"", formel:c?c.innerHTML:"", hinweis:h?h.innerHTML:""}; }),
      merke: mk ? mk.innerHTML.replace(/^\s*<b>Merke:<\/b>\s*/,"") : "" };
  });
}
function formelnOeffnen(){
  if(!FS || FS.fach!==F) FS = {fach:F, kap:formelnLesen(), an:null};
  document.querySelectorAll("#wzInhalt > [data-wz]").forEach(function(d){ d.style.display = d.dataset.wz==="spick" ? "" : "none"; });
  var d=document.querySelector('#wzInhalt > [data-wz="spick"]');
  if(!d){ d=document.createElement("div"); d.dataset.wz="spick"; $("wzInhalt").appendChild(d); }
  FS.box=d; FS.an=null; formelnZeichnen();
}
function formelnZeichnen(){
  var an=FS.an, d=FS.box, pdf='<button class="zurueck" id="fsPdf" style="margin-left:auto;padding:0 14px">'+ic("druck",17)+' PDF</button>';
  $("wzKopf").innerHTML='<button class="zurueck" id="wzZurueck">'+ic("zurueck",18,2.2)+(an===null?" Klausur":" Inhalt")+'</button><h1>Formelsammlung</h1>'+pdf;
  $("wzZurueck").onclick=function(){ if(FS.an===null) zeige("klausur"); else { FS.an=null; formelnZeichnen(); window.scrollTo(0,0); } };
  $("fsPdf").onclick=formelnDrucken;
  var h='<div class="fs-neu">';
  if(an===null){
    h+='<p class="unter" style="margin-top:-4px">Alle Formeln aus '+esc(P.name)+', nach Kapiteln. Tipp ein Kapitel an.</p><div class="glas trenn" style="overflow:hidden">'+
       FS.kap.map(function(k,i){ return '<button class="fs-zeile" data-i="'+i+'"><span class="nr">'+k.nr+'</span><span class="tx"><b>'+k.titel+'</b><small>'+k.formeln.length+(k.formeln.length===1?" Formel":" Formeln")+'</small></span><span class="leise">'+ic("weiter",16)+'</span></button>'; }).join("")+'</div>';
  } else {
    var k=FS.kap[an];
    h+='<div class="fs-chips" id="fsChips">'+FS.kap.map(function(x,i){ return '<button class="'+(i===an?"an":"")+'" data-i="'+i+'"><i>'+x.nr+'</i> '+esc(x.kurz)+'</button>'; }).join("")+'</div>'+
       '<span class="cap" style="color:var(--akz)">Kapitel '+k.nr+' · '+k.formeln.length+(k.formeln.length===1?" Formel":" Formeln")+'</span><h2 class="kopf2" style="margin-bottom:14px">'+k.titel+'</h2>'+
       k.formeln.map(function(f){ return '<div class="glas formel"><b>'+f.name+'</b><div class="f">'+f.formel+'</div>'+(f.hinweis?'<p>'+f.hinweis+'</p>':'')+'</div>'; }).join("")+
       (k.merke?'<div class="merke"><b>Merke:</b> '+k.merke+'</div>':'');
  }
  d.innerHTML=h+'</div>';
  d.querySelectorAll("[data-i]").forEach(function(b){ b.onclick=function(){ FS.an=+b.dataset.i; formelnZeichnen(); window.scrollTo(0,0); }; });
  var ch=$("fsChips"), akt=ch && ch.querySelector(".an"); if(akt) ch.scrollLeft = Math.max(0, ch.scrollLeft + akt.getBoundingClientRect().left - ch.getBoundingClientRect().left - 22);
}
function formelnDrucken(){
  var alt=$("screen-spick"); if(alt) alt.remove();
  FS.box.insertAdjacentHTML("beforeend", '<div id="screen-spick" style="display:none">'+P.werkzeuge.spick+'</div>');
  window.print();
}

/* ---------- Notfallplan nach der Klausur (Runde 3, Variante C ohne Knopf, Simon 19.12.2026) ---------- */
function notfallGeschafft(){
  var andere=FAECHER.filter(function(f){ return f!==F && KATALOG[f]; });
  var h='<div class="glas" style="padding:20px 18px"><span class="nf-symb">'+ic("haken",26,2.6)+'</span><h2 class="kopf2">Klausur geschafft.</h2>'+
        '<p class="unter" style="margin:0">Jetzt ist erst mal Pause. Steht dein nächstes Modul schon fest? Schau dir dort die erste Lektion gratis an.</p></div>';
  if(andere.length) h+='<div class="glas trenn" style="margin-top:12px;overflow:hidden">'+andere.map(function(f){ var k=KATALOG[f];
      return '<button class="nf-fach" data-fach="'+f+'">'+kugel(f,42)+'<span class="tx"><b>'+esc(k.kuerzel)+' · '+esc(k.name)+'</b><small>'+k.kapitel+' Kapitel · Probelektion gratis</small></span><span class="leise">'+ic("weiter",16)+'</span></button>'; }).join("")+'</div>';
  /* Cashback gibt es nur zum Komplettpaket, deshalb nur dort sichtbar [Annahme, Runde 3] */
  if(hasKomplett()) h+='<a class="k3 karte-zeile" id="nfFeedback" href="https://wa.me/4915204709375?text='+encodeURIComponent("Feedback zur Vorbereitung ("+P.kuerzel+")")+'" target="_blank" rel="noopener" style="padding:16px 18px;margin-top:18px;text-decoration:none;color:inherit">'+
        '<span class="hd-symb" style="width:40px;height:40px;border-radius:12px;background:var(--richtigBg)">'+ic("blase",21)+'</span><span class="t"><b style="font-size:15px">10 € für dein Feedback</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">Für Komplettpaket-Kunden</span></span><span class="leise">'+ic("pfeil",20)+'</span></a>';
  return h;
}
function notfallBinden(d){
  d.querySelectorAll("[data-fach]").forEach(function(b){ b.onclick=function(){ var f=b.dataset.fach;
    if(APP.faecher.indexOf(f)<0){ APP.faecher.push(f); appSichern(); }
    fachAktivieren(f).then(function(){ openLesson(P.gratis.length ? P.gratis[0] : P.kapitel[0].n); }).catch(fehler); }; });
}

/* ================= Wiederholen ================= */
/* Runde 3 A (Simon 19.12.2026): eine Frage je schwachem Thema als Karte im Stapel. Richtig: grün, fliegt nach links,
   das Thema verlässt Wiederholen. Falsch: wackelt, zeigt die Lösung, fliegt nach rechts, das Thema bleibt. */
var WDH = null;
function wdhKarten(){
  var k=[];
  P.kapitel.forEach(function(kap){ var n=kap.n, bank=P.quiz[n]; (ST.weak[n]||[]).forEach(function(sub){
    if(!bank) return;
    var qs=bank.questions.filter(function(q){ return q.subtopic===sub; }), q=qs.filter(function(x){ return x.type==="single"; })[0] || qs[0];
    if(q) k.push({n:n, sub:sub, q:q}); }); });
  return k;
}
RENDER.wdh = function(){
  if(!WDH || WDH.fach!==F || WDH.fertig) WDH = {fach:F, karten:wdhKarten(), i:0, richtig:0};
  wdhZeichnen();
};
function wdhZeichnen(){
  var kug='<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>', h=kug+'<h1 class="satz" style="font-size:30px;margin-bottom:6px">Wiederholen</h1>';
  var K=WDH.karten, N=K.length;
  if(!N){
    var quiz=Object.keys(ST.quiz).length;
    h+='<div class="glas" style="padding:18px;margin-top:14px"><b>'+(quiz?"Alles sitzt.":"Noch nichts zu wiederholen.")+'</b><p class="leise" style="margin-top:6px;font-size:14px;line-height:1.5">'+
       (quiz?"Aus deinen Selbsttests wartet gerade kein Thema.":"Nach jedem Selbsttest landen die Themen hier, die noch nicht sitzen.")+'</p></div>';
    $("s-wdh").innerHTML=h; return;
  }
  if(WDH.i>=N){
    var rest=wdhKarten().length; WDH.fertig=true;
    h+='<div class="glas mitte" style="padding:24px 18px;margin-top:18px"><span class="nf-symb" style="margin:0 auto 12px">'+ic("haken",26,2.6)+'</span><h2 class="kopf2">'+WDH.richtig+' von '+N+' sitzen jetzt.</h2>'+
       '<p class="unter" style="margin:0 0 16px">'+(rest?(rest===1?"Ein Thema bleibt":rest+" Themen bleiben")+" in Wiederholen.":"Nichts mehr offen.")+'</p>'+
       (rest?'<button class="pill haupt" id="wdhNochmal">Noch einmal ('+rest+') '+ic("pfeil",20,2.2)+'</button>':'<button class="pill neben" id="wdhPfad">Zum Lernpfad</button>')+'</div>';
    $("s-wdh").innerHTML=h;
    var nm=$("wdhNochmal"); if(nm) nm.onclick=function(){ WDH=null; RENDER.wdh(); window.scrollTo(0,0); };
    var zp=$("wdhPfad"); if(zp) zp.onclick=function(){ zeige("pfad"); };
    return;
  }
  var kapitel={}; K.forEach(function(x){ kapitel[x.n]=1; }); var kn=Object.keys(kapitel);
  h+='<p class="unter">'+N+(N===1?" Thema":" Themen")+' aus '+(kn.length===1?'Kapitel '+kn[0]+' · '+lesson(+kn[0]).t:kn.length+' Kapiteln')+'</p>';
  var segs=""; for(var i=0;i<N;i++) segs+='<i class="'+(i<=WDH.i?"an":"")+'"></i>';
  h+='<div class="wkopf"><div class="seg s6">'+segs+'</div><span>'+(WDH.i+1)+' / '+N+'</span></div>';
  var x=K[WDH.i], q=x.q, hinten=Math.min(2, N-WDH.i-1);
  h+='<div class="stapel">'+(hinten>1?'<div class="hinten glas h2"></div>':'')+(hinten>0?'<div class="hinten glas h1"></div>':'')+
     '<div class="glas karte" id="wdhKarte"><span class="cap">Kapitel '+x.n+' · '+x.sub+'</span><p class="stamm">'+q.stem+'</p>';
  if(q.type==="single") q.options.forEach(function(o,oi){ h+='<button type="button" class="sa-opt" data-oi="'+oi+'"><span class="bu">'+String.fromCharCode(65+oi)+'</span><span class="tx2">'+o+'</span><span class="lb"></span></button>'; });
  else h+='<input class="sa-zahl" id="wdhZahl" inputmode="decimal" placeholder="Zahl eingeben, z. B. 0,29" aria-label="Deine Zahl"><button class="pill haupt" id="wdhPruefen" style="margin-top:10px">Prüfen</button>';
  h+='<div id="wdhFb" aria-live="polite"></div></div></div><p class="hinweis"><span>← richtig</span><span>falsch →</span></p>';
  $("s-wdh").innerHTML=h;
  var karte=$("wdhKarte");
  if(q.type==="single") karte.querySelectorAll(".sa-opt").forEach(function(o){ o.onclick=function(){ wdhAntwort(x, +o.dataset.oi); }; });
  else { $("wdhPruefen").onclick=function(){ wdhAntwort(x, null); }; $("wdhZahl").addEventListener("keydown", function(e){ if(e.key==="Enter"){ e.preventDefault(); wdhAntwort(x, null); } }); }
}
function wdhAntwort(x, oi){
  var karte=$("wdhKarte"); if(!karte || karte.classList.contains("locked")) return;
  var q=x.q, ok;
  if(q.type==="single") ok = q.options[oi]===q.answer;
  else { var el=$("wdhZahl"), raw=(el.value||"").trim(); if(raw===""){ el.focus(); return; }
    var v=parseFloat(raw.replace(",",".")); if(raw.indexOf("/")>0){ var pr=raw.replace(",",".").split("/"); v=parseFloat(pr[0])/parseFloat(pr[1]); }
    ok=!isNaN(v) && Math.abs(v-q.answer)<=(q.tolerance||0.001); el.disabled=true; el.classList.add(ok?"richtig":"falsch"); $("wdhPruefen").style.display="none"; }
  karte.classList.add("locked");
  if(q.type==="single") karte.querySelectorAll(".sa-opt").forEach(function(op,k){ op.disabled=true;
    if(q.options[k]===q.answer){ op.classList.add("richtig"); op.querySelector(".bu").innerHTML=ic("haken",15,3); op.querySelector(".lb").textContent="Richtig"; }
    else if(k===oi){ op.classList.add("falsch"); op.querySelector(".bu").innerHTML=ic("x",13,3); op.querySelector(".lb").textContent="Deine Antwort"; } });
  var weiter=function(seite){ karte.classList.add(seite); setTimeout(function(){ WDH.i++; wdhZeichnen(); }, STILL?0:450); };
  if(ok){
    WDH.richtig++;
    ST.weak[x.n]=(ST.weak[x.n]||[]).filter(function(s){ return s!==x.sub; }); save();
    karte.classList.add("ok"); karte.insertAdjacentHTML("afterbegin", '<span class="stempel">RICHTIG</span>');
    setTimeout(function(){ weiter("raus-links"); }, STILL?300:800);
  } else {
    if(!STILL) karte.classList.add("wackeln");
    $("wdhFb").innerHTML='<div class="erkl falsch"><div class="ko">'+ic("x",16,2.6)+' Noch nicht</div>'+q.feedback+'</div><button class="pill neben" id="wdhWeiter" style="margin-top:12px">Nächste Karte '+ic("pfeil",20,2.2)+'</button>';
    $("wdhWeiter").onclick=function(){ weiter("raus-rechts"); };
  }
}

/* ================= Profil (PD) ================= */
/* Anfangsbuchstaben fürs Profil (Simon 19.12.2026): Vor- und Nachname -> zwei Buchstaben, sonst der erste Buchstabe der Mailadresse */
function initialen(name, mail){
  var t=String(name||"").trim().split(/\s+/).filter(Boolean);
  if(t.length>=2) return (t[0].charAt(0)+t[t.length-1].charAt(0)).toUpperCase();
  if(t.length===1) return t[0].charAt(0).toUpperCase();
  var m=String(mail||"").trim(); return m ? m.charAt(0).toUpperCase() : "";
}
RENDER.profil = function(){
  var an=KONTO.angemeldet(), unter = an ? (KONTO.texte ? KONTO.texte.profil : (hasKomplett()?"Komplettpaket":"Angemeldet")+" · Abmelden")
                                        : KONTO.ausfall ? "Anmeldung gerade nicht erreichbar" : "Fortschritt nur auf diesem Gerät · Anmelden";
  var ini = an ? initialen(KONTO.name ? KONTO.name() : "", KONTO.email()) : "";
  var h='<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i><button class="k3 konto" id="pKonto"><span class="ava'+(ini?" init":"")+'">'+(ini?esc(ini):ic("ich",20))+'</span><span style="flex:1"><b style="font-size:17px">'+(an?esc(KONTO.email()):"Ohne Konto")+'</b><span class="leise" style="display:block;font-size:13px;margin-top:3px">'+unter+'</span></span><span class="leise">'+ic("weiter",18)+'</span></button>';
  h+='<div class="titel-kl">Meine Fächer</div><div class="k3" style="overflow:hidden"><button class="zeile" id="pFaecher"><span style="flex:1"><b>'+APP.faecher.length+(APP.faecher.length===1?" Fach":" Fächer")+'</b><span style="display:flex;gap:4px;margin-top:8px">'+APP.faecher.map(function(f){ return kugel(f,28); }).join("")+'</span></span><span class="rechts">'+ic("weiter",18)+'</span></button>'+
     '<button class="zeile" id="pRechnung"><span style="color:var(--leise)">'+ic("beleg",20)+'</span><b>Rechnungen</b><span class="rechts">mit Konto '+ic("weiter",18)+'</span></button>'+
     '<button class="zeile" id="pNeu"><span style="color:var(--akz)">'+ic("plus",20,2.2)+'</span><b style="color:var(--akz)">Fach hinzufügen</b><span class="rechts">'+ic("weiter",18)+'</span></button></div>';
  h+='<div class="titel-kl">Darstellung</div><div class="k3 darst">'+[["hell","Hell","w"],["dunkel","Dunkel","s"],["geraet","Wie am Gerät","g"]].map(function(d){ return '<button data-d="'+d[0]+'" class="'+(APP.darstellung===d[0]?"an":"")+'" aria-pressed="'+(APP.darstellung===d[0])+'"><span class="vs '+d[2]+'"><i></i><u><em></em><em></em></u></span>'+d[1]+'<span class="rd"></span></button>'; }).join("")+'</div>';
  h+='<div class="titel-kl">Hilfe</div><div class="k3" style="overflow:hidden"><button class="zeile" id="pHilfe"><span style="flex:1"><b>Hilfe und Kontakt</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">Frage stellen · E-Mail · WhatsApp</span></span><span class="rechts">'+ic("weiter",18)+'</span></button></div>';
  h+='<div style="margin-top:14px">'+waZeile(false)+'</div>';
  h+='<div class="titel-kl">Rechtliches</div><div class="k3" style="overflow:hidden">'+[["impressum","Impressum"],["datenschutz","Datenschutz"],["agb","AGB"],["widerruf","Widerruf"]].map(function(r){ return '<button class="zeile" data-recht="'+r[0]+'"><b style="font-weight:500">'+r[1]+'</b><span class="rechts">'+ic("weiter",18)+'</span></button>'; }).join("")+'</div>';
  h+='<button class="pill neben" id="pReset" style="margin-top:22px;color:var(--falsch)">Fortschritt auf diesem Gerät löschen</button>';
  h+='<p class="leise" style="text-align:center;font-size:12px;margin-top:18px">Klausur-Checker · ein Angebot des R&amp;F Institut</p>';
  $("s-profil").innerHTML=h;
  $("pKonto").onclick=function(){
    if(KONTO.ausfall) return;
    if(!KONTO.angemeldet()){ anmeldenBlatt(); return; }
    blatt("Abmelden", '<p style="font-size:15px;line-height:1.5;margin-bottom:18px">Danach sind auf diesem Gerät wieder nur die Gratis-Kapitel frei. Dein Fortschritt bleibt auf diesem Gerät.</p><button class="pill haupt" id="abmJa">Abmelden</button>');
    $("abmJa").onclick=function(){ var b=$("abmJa"); knopfLaeuft(b, true, "Einen Moment …"); KONTO.abmelden().then(function(){ blattZu(); zeige("profil"); }); };
  };
  $("pFaecher").onclick=function(){ EB_BEARBEITEN=false; EB_HER="profil"; zeige("faecher"); };
  $("pRechnung").onclick=function(){ stufe2("Rechnungen"); };
  $("pNeu").onclick=function(){ fachHinzufuegenBlatt(function(f){ fachAktivieren(f).then(function(){ zeige("start"); }).catch(fehler); }); };
  $("pHilfe").onclick=function(){ zeige("hilfe"); };
  $("s-profil").querySelectorAll("[data-d]").forEach(function(b){ b.onclick=function(){ APP.darstellung=b.dataset.d; appSichern(); themaSetzen(); leisteBauen(); zeige("profil",{keinScroll:true}); }; });
  $("s-profil").querySelectorAll("[data-recht]").forEach(function(b){ b.onclick=function(){ zeige("recht",{teil:b.dataset.recht}); }; });
  $("pReset").onclick=function(){
    var mitKonto = !!(KONTO.lernLeeren && KONTO.angemeldet());
    blatt("Fortschritt löschen", '<p style="font-size:15px;line-height:1.5;margin-bottom:18px">Das löscht deine Fächer, Serie und alle Ergebnisse auf diesem Gerät'+(mitKonto?' und in deinem Konto':'')+'. Rückgängig machen geht nicht.</p><p id="resetFehler" role="alert" class="leise" style="margin-bottom:12px"></p><button class="pill haupt" id="resetJa" style="background:var(--falsch);color:#fff">Endgültig löschen</button>');
    $("resetJa").onclick=function(){
      var knopf=this; knopf.disabled=true;
      /* Erst das Konto, dann das Gerät: scheitert das Konto, bleibt alles wie es war (kein halb gelöschter Stand). */
      clearTimeout(ABGLEICH_T);
      (mitKonto ? KONTO.lernLeeren(APP.faecher) : Promise.resolve()).then(function(){
        Speicher.allesLoeschen(); location.href=location.pathname;
      }, function(e){ console.warn("KC: Konto-Stand nicht gelöscht", e); knopf.disabled=false; $("resetFehler").textContent="Das Löschen im Konto hat nicht geklappt. Es wurde nichts gelöscht. Bitte versuch es gleich noch einmal."; });
    };
  };
};
RENDER.recht = function(o){
  if(!o.teil) return;
  $("s-recht").innerHTML='<div class="uk"><button class="zurueck" id="rZ">'+ic("zurueck",18,2.2)+' Profil</button></div><div class="kc-inhalt" id="rInhalt">'+(KC_RECHT[o.teil]||"")+'</div>';
  $("rZ").onclick=function(){ zeige("profil"); };
  $("rInhalt").querySelectorAll(".scr-h,[data-tab]").forEach(function(x){ if(x.classList.contains("scr-h")) x.remove(); });
};

/* ================= Hilfe (HC): Übergabe an WhatsApp und E-Mail ================= */
RENDER.hilfe = function(){
  var h='<div class="uk"><button class="zurueck" id="hZ">'+ic("zurueck",18,2.2)+' Profil</button><h1>Hilfe und Kontakt</h1></div>'+
    '<div class="hc-knoepfe"><a href="mailto:info@klausurchecker.de?subject='+encodeURIComponent("Frage zum Klausur-Checker ("+(P?P.kuerzel:"")+")")+'">'+ic("mail",18)+' E-Mail</a><a href="https://wa.me/4915204709375" target="_blank" rel="noopener">'+ic("blase",18)+' WhatsApp</a></div>'+
    '<p class="leise" style="text-align:center;font-size:12.5px;line-height:1.45;margin:12px 10px 18px">Schreib uns deine Frage. Wir antworten persönlich, meist noch am selben Tag.</p><div id="hcVerlauf"></div>';
  $("s-hilfe").innerHTML=h; $("hZ").onclick=function(){ zeige("profil"); };
};
$("hcEingabe").addEventListener("submit", function(e){
  e.preventDefault(); var v=$("hcText").value.trim(); if(!v) return;
  var vl=$("hcVerlauf"); vl.insertAdjacentHTML("beforeend", '<div class="blase ich">'+esc(v)+'</div><div class="blase sie"><b>Wohin soll deine Frage?</b><div class="hc-knoepfe" style="margin-top:10px"><a href="mailto:info@klausurchecker.de?subject='+encodeURIComponent("Frage zum Klausur-Checker")+'&body='+encodeURIComponent(v)+'">'+ic("mail",16)+' E-Mail</a><a href="https://wa.me/4915204709375?text='+encodeURIComponent(v)+'" target="_blank" rel="noopener">'+ic("blase",16)+' WhatsApp</a></div></div>');
  $("hcText").value="";
});

/* ================= Start ================= */
function start(){
  leisteBauen();
  $("blattHg").addEventListener("click", blattZu);
  $("anmApple").onclick=function(){ stufe2("Mit Apple fortfahren"); };
  $("anmGoogle").onclick=function(){ stufe2("Mit Google fortfahren"); };
  $("anmMail").onclick=function(){ anmeldenBlatt(); };   /* nie das Klick-Ereignis als E-Mail durchreichen (iPhone-Befund 19.12.) */
  $("anmGast").onclick=function(){ zeige("faecher"); };
  $("e3Recht").querySelectorAll("[data-recht]").forEach(function(b){ b.onclick=function(){ blatt(b.textContent, '<div class="kc-inhalt">'+KC_RECHT[b.dataset.recht]+'</div>'); }; });
  sperren(true);
  /* Konto zuerst: Die Freischaltung muss stehen, bevor ein Kapitel-Link geprüft wird. Scheitert das Konto,
     läuft die App ohne Konto weiter (nur Gratis-Kapitel), nie mit geratenem Zugang. */
  var kontoStart = Promise.resolve().then(function(){ return KONTO.start(); }).catch(function(e){ console.error("KC: Konto nicht ladbar", e); KONTO = KONTO_AUSFALL; return {mussPw:false}; });
  kontoStart.then(function(k){
    sperren(false);
    KONTO.beiAenderung && KONTO.beiAenderung(function(){ if(P){ neuZeichnen(); lernAbgleich(); } });
    if(ORT_FACH){
      /* Fachliste reist beim Adresswechsel mit; wer die alte App schon benutzt hat (Lernstand oder Anmeldung), landet
         ohne Einstieg direkt in seinem Fach, wie bisher. */
      var mit = (QP.faecher||"").split(",").filter(function(x){ return FAECHER.indexOf(x)>=0; });
      var bekannt = false; try { bekannt = !!localStorage.getItem(lernSchluessel(ORT_FACH)); } catch(e){}
      if(mit.length){ APP.faecher = mit; APP.eingerichtet = true; }
      else if(bekannt || KONTO.angemeldet()) APP.eingerichtet = true;
      if(APP.eingerichtet && APP.faecher.indexOf(ORT_FACH)<0) APP.faecher.unshift(ORT_FACH);
      if(!APP.eingerichtet && !APP._wahl) APP._wahl = [ORT_FACH];
      APP.aktuell = ORT_FACH; appSichern();
      if(QP.faecher){ try { history.replaceState(null, "", location.pathname + location.search.replace(/[?&]faecher=[^&]*/, "").replace(/^&/, "?") + location.hash); } catch(e){} }
    }
    var danach = function(){ if(k.mussPw) passwortSetzenBlatt(true); else if(KONTO.magic && KONTO.magic.fehler) anmeldenBlatt("", KONTO.magic.fehler); };
    if(!APP.eingerichtet || !APP.faecher.length){ APP.eingerichtet=false; einstiegBauen(); zeige("einstieg"); danach(); return; }
    var f = ORT_FACH || (APP.faecher.indexOf(APP.aktuell)>=0 ? APP.aktuell : APP.faecher[0]);
    fachAktivieren(!ORT_FACH && QP.fach && APP.faecher.indexOf(QP.fach)>=0 ? QP.fach : f).then(function(){
      zeige("start");                                                       /* sicherer Basis-Bildschirm zuerst */
      var ZIELE = ["start","pfad","klausur","wdh","profil","hilfe"];
      if(QP.screen && ZIELE.indexOf(QP.screen)>=0 && QP.screen!=="start") zeige(QP.screen);
      if(/^\d{1,2}$/.test(QP.lektion||"")) openLesson(+QP.lektion, {schritt:Math.max(1, parseInt(QP.schritt,10)||1)});
      danach();
    }).catch(fehler);
  });
}
function fehler(e){ console.error(e); document.querySelector(".app").insertAdjacentHTML("afterbegin", '<div class="k3" role="alert" style="margin:20px;padding:18px"><b>Das Fach konnte nicht geladen werden.</b><p class="leise" style="margin-top:6px">'+esc(e.message)+'</p></div>'); }

start();
})();
