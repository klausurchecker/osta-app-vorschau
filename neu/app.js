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
/* Eine Quelle für Preise (Bewertung D9, 19.12.2026): Kaufblatt, Hilfe und Simulator lesen nur hier. Stand Preismodell V3. */
var PREIS = window.KC_PREIS = { paket:"49,90 €", bundle:"8,90 €", qa:"10,00 €" };
var KONTAKT = { mail:"info@klausurchecker.de", wa:"4915204709375" };   /* eine Quelle für Mail und WhatsApp (D9) */
/* Eine Quelle für Werkzeuge und Simulator-Modi (Bewertung D9 R4): Klausur-Liste, Werkzeugkopf, Hilfe und der Simulator
   (werkzeuge.js liest KC_SIM_MODI, eingesetzt über werkzeug_huelle.py) nehmen Namen und Zahlen nur von hier. */
var WERKZEUG = window.KC_WERKZEUG = { simulator:["Klausursimulator","Probeklausur unter echten Bedingungen","klausur"],
                 spick:["Formelsammlung","Alle Formeln auf einen Blick, auch zum Ausdrucken","buch"],
                 plan:["Lernplan bis zur Klausur","Rechnet rückwärts aus, wie viel du jeden Tag schaffen musst, damit alle Kapitel bis zur Klausur sitzen","uhr"] };
var SIM_MODI = window.KC_SIM_MODI = {
  kurz:     {key:"kurz",     label:"Kurz",     n:10, min:15},
  klausur:  {key:"klausur",  label:"Klausur",  n:20, min:40, def:true},
  marathon: {key:"marathon", label:"Marathon", n:30, min:60},
  demo:     {key:"demo",     label:"Demo",     n:3,  min:0}
};

/* Eigener Klausurtermin (Bewertung A7/C9, 19.12.2026). termine.js bleibt eine unveränderte Kopie der Landingpage;
   diese Hülle ergänzt nur: (1) abgelaufene Nachschreibe-Fenster zählen nicht mehr, (2) liegt die letzte Klausur über
   30 Tage zurück, heißt es „Termin folgt“ statt „Klausur geschrieben“, (3) ohne offiziellen Termin gilt der Termin,
   den man selbst einträgt (nur auf diesem Gerät). Ein offizieller künftiger Termin hat immer Vorrang. */
function eigenZeit(f){ try { var z=localStorage.getItem("kc-termin-zeit-"+f); return /^\d{2}:\d{2}$/.test(z||"") ? z : "09:00"; } catch(e){ return "09:00"; } }
function eigenTermin(f){ try { var v=localStorage.getItem("kc-termin-"+f); return /^\d{4}-\d{2}-\d{2}$/.test(v||"") && new Date(v+"T23:59")>new Date() ? v : null; } catch(e){ return null; } }
(function(){
  var T=window.BWLK_TERMINE; if(!T || !T.appTexte || T.appTexte.kcHuelle) return;
  var orig=T.appTexte;
  T.appTexte=function(f){
    var erg=orig(f), tab=T.tabelle && T.tabelle[f]; if(!erg) return erg;
    if(erg.klausurIso) return erg;
    var eig=eigenTermin(f), jetzt=new Date();
    var fensterVorbei = erg.phase==="zwischen" && tab && tab.fenster && tab.fenster.bis && new Date(tab.fenster.bis+"T23:59")<jetzt;
    var letzter = tab && tab.termine && tab.termine.length ? new Date(tab.termine[tab.termine.length-1].iso) : null;
    var langeHer = erg.phase==="ohne-termin" && letzter && (jetzt-letzter) > 30*864e5;
    if(eig){
      var t=eig.split("-");
      var uhr=eigenZeit(f);
      erg.phase="eigen"; erg.eigen=true; erg.klausurTag=eig; erg.klausurIso=eig+"T"+uhr;
      erg.zaehlerLabel="bis zu deiner Klausur";
      erg.hubSub="Deine Klausur am "+t[2]+"."+t[1]+"."+t[0]+" um "+uhr+" Uhr (selbst eingetragen).";
      erg.planZusatz=""; erg.hatteTermin=true;
    } else if(fensterVorbei || langeHer){
      erg.phase="offen"; erg.offen=true; erg.zaehlerLabel="Termin folgt";
      erg.hubSub="Der offizielle Klausurtermin steht noch nicht fest. Der komplette Kurs steht dir offen.";   /* Simon 20.12.: „steht nicht fest“ + „eintragen“ widersprach sich */
      erg.planZusatz="Trag deinen Klausurtermin ein, dann rechnet der Lernplan rückwärts."; erg.hatteTermin=true;
    }
    return erg;
  };
  T.appTexte.kcHuelle=true;
})();
function terminNeu(){ ZT = (window.BWLK_TERMINE && window.BWLK_TERMINE.appTexte) ? window.BWLK_TERMINE.appTexte(F) : null; }
function terminBlatt(){
  var heute=new Date(), min=heute.getFullYear()+"-"+String(heute.getMonth()+1).padStart(2,"0")+"-"+String(heute.getDate()).padStart(2,"0"), eig=eigenTermin(F);
  blatt("Dein Klausurtermin", '<p style="line-height:1.55;margin-bottom:14px">Wann schreibst du '+esc(P.kuerzel)+'? Der Lernplan rechnet dann rückwärts bis zu diesem Tag. Der Termin bleibt auf diesem Gerät.</p>'+
    '<label class="cap leise" for="terminEin" style="display:block;margin-bottom:6px">Datum der Klausur</label>'+
    '<input class="sa-zahl" type="date" id="terminEin" min="'+min+'" value="'+(eig||"")+'" style="margin-bottom:12px">'+
    '<label class="cap leise" for="terminZeit" style="display:block;margin-bottom:6px">Beginn der Klausur</label>'+
    '<input class="sa-zahl" type="time" id="terminZeit" value="'+eigenZeit(F)+'" style="margin-bottom:12px">'+
    '<p class="leise" id="terminFehler" role="alert" style="font-size:13.5px;min-height:18px;margin-bottom:8px"></p>'+
    '<button class="pill haupt" id="terminOk">Termin speichern</button>'+
    (eig?'<button class="pill neben" id="terminWeg" style="margin-top:10px">Termin entfernen</button>':''));
  $("terminOk").onclick=function(){ var v=$("terminEin").value;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v)){ $("terminFehler").textContent="Bitte wähl ein Datum aus."; return; }
    var uz=$("terminZeit").value; if(!/^\d{2}:\d{2}$/.test(uz)) uz="09:00";
    if(new Date(v+"T"+uz)<new Date()){ $("terminFehler").textContent="Der Termin liegt in der Vergangenheit. Bitte wähl einen künftigen Zeitpunkt."; return; }
    try { localStorage.setItem("kc-termin-"+F, v); localStorage.setItem("kc-termin-zeit-"+F, uz); } catch(e){}
    terminGesetzt(); };
  var w=$("terminWeg"); if(w) w.onclick=function(){ try { localStorage.removeItem("kc-termin-"+F); localStorage.removeItem("kc-termin-zeit-"+F); } catch(e){} terminGesetzt(); };
}
function terminGesetzt(){
  blattZu(); terminNeu();
  if(werkzeugeGeladen.plan){ var alt=$("screen-plan"); if(alt) alt.remove(); werkzeugeGeladen.plan=false; }
  if(AKTIV==="werkzeug") werkzeugOeffnen("plan"); else neuZeichnen();
}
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
  play:'<path d="M8 5.5 V18.5 L19 12 Z" fill="currentColor"/>', pause:'<path d="M7.5 5 V19 M16.5 5 V19" stroke-width="3.4"/>',
  teilen:'<path d="M12 3 V15 M8 7 L12 3 L16 7"/><path d="M5 12 V20 H19 V12"/>', laut:'<path d="M4 9 V15 H8 L13 19 V5 L8 9 Z"/><path d="M16.5 8.5 A5 5 0 0 1 16.5 15.5"/>',
  zur15:'<path d="M4 12 A8 8 0 1 0 6.4 6.3"/><path d="M4 3.5 V8 H8.5"/>', vor15:'<path d="M20 12 A8 8 0 1 1 17.6 6.3"/><path d="M20 3.5 V8 H15.5"/>',
  kalender:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10 H20.5 M8 3 V7 M16 3 V7"/>',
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
var LERNFELDER = ["done","weak","quiz","schritt","verlauf","stufe","weakZeit"];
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
  /* replace statt href (Simon 20.12.2026: 3 s schwarz beim Zurückwischen): Der Fachwechsel ist kein Schritt im Verlauf.
     Mit href lag die Seite des alten Fachs dahinter, ein Zurückwischen lud sie komplett neu. */
  var url = "https://"+f+".klausurchecker.de"+location.pathname+ziel;
  
  /* Erst zum ersten eigenen Verlaufseintrag zurück, dann ersetzen: so bleibt von der alten Fach-Seite nichts im Verlauf,
     auch kein früherer Bildschirm, in den man später zurückwischen könnte (Test 20.12.: zweimal zurück landete im alten Fach) */
  var weg = false; function geh(){ if(weg) return; weg = true; location.replace(url); }
  if(POS > 0){
    window.addEventListener("popstate", function einmal(){ window.removeEventListener("popstate", einmal); geh(); });
    setTimeout(geh, 1500);   /* nur Rückfall, falls popstate ausbleibt (Codex 20.12.: 700 ms zu knapp für ein langsames iPhone) */
    try { history.go(-POS); } catch(e){ geh(); }
  } else geh();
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
  var vorab = window.KC_VORAB && window.KC_VORAB.f===f ? window.KC_VORAB.p : null; window.KC_VORAB = null;   /* nur einmal benutzen */
  var laden = function(){ return fetch("inhalt/"+f+".json", {cache:"no-cache"}).then(function(r){ if(!r.ok) throw new Error("Fachpaket "+f+" fehlt ("+r.status+")"); return r.json(); }); };
  return (vorab ? vorab.then(function(p){ return p || laden(); }) : laden())
    .then(function(p){ if(p.schema!==1) throw new Error("Fachpaket "+f+": unbekanntes Schema"); CACHE[f]=p; return p; });
}
function fachAktivieren(f){
  if(ORT_FACH && f!==ORT_FACH){ sperren(true); zuFachAdresse(f); return new Promise(function(){}); }   /* Seite wechselt */
  sperren(true);   /* während des Ladens keine Klicks: kein Bildschirm mit halbem Fachwechsel */
  return fachLaden(f).finally(function(){ sperren(false); }).then(function(p){
    P=p; F=f; KEY=lernSchluessel(f);
    ST = lernLesen(f);
    ST.done=ST.done||{}; ST.weak=ST.weak||{}; ST.quiz=ST.quiz||{}; ST.schritt=ST.schritt||{}; ST.verlauf=ST.verlauf||[]; ST.stufe=ST.stufe||{}; ST.weakZeit=ST.weakZeit||{};
    APP.aktuell=f; appSichern();
    $("fachcss").textContent = p.css;
    var v=$("vorlagen"); v.innerHTML="";
    Object.keys(p.lektionen).forEach(function(n){ var t=document.createElement("template"); t.id="lesson-"+n; t.innerHTML=p.lektionen[n]; v.appendChild(t); });
    /* Fragenbanken als script#qbank-N wie in der Live-App (der Klausursimulator liest sie dort) */
    document.querySelectorAll('script[id^="qbank-"],script#planData').forEach(function(x){ x.remove(); });
    Object.keys(p.quiz).forEach(function(n){ var s=document.createElement("script"); s.type="application/json"; s.id="qbank-"+n; s.textContent=JSON.stringify(p.quiz[n]); v.appendChild(s); });
    $("wzInhalt").innerHTML = "";
    werkzeugeGeladen = {};
    terminNeu();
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
    var vorher = JSON.stringify([ST.done, ST.weak, ST.quiz, ST.schritt, ST.stufe]);
    /* Nicht ersetzen, sondern erneut mischen: Was während der Anfrage auf dem Gerät dazukam (z. B. ein eben beendeter
       Selbsttest), bleibt erhalten und geht mit dem nächsten Abgleich ins Konto (Fehlertest P4, 18.12.2026). */
    var m = KONTO.lernMischen(neu, ST);
    ["done","weak","quiz","weakZeit","schritt","stufe"].forEach(function(k){ ST[k] = m[k] || {}; }); ST.verlauf = m.verlauf || [];
    if(m.zurueckgesetzt) ST.zurueckgesetzt = m.zurueckgesetzt;   /* Gerät kennt jetzt die letzte Löschung im Konto */
    lernSchreiben();
    if(JSON.stringify([ST.done, ST.weak, ST.quiz, ST.schritt, ST.stufe])!==vorher && AKTIV && AKTIV!=="lektion") neuZeichnen();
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
/* Runde 4 P1 C (Simon 19.12.2026): Klausurbereitschaft = 60 % Lernstand (Schritte) + 40 % Trefferquote im Selbsttest.
   Ohne Selbsttest-Antworten zählt nur der Lernstand. Erklärung im Blatt „So rechnen wir“. */
function bereitschaft(){ var sc=0, sn=0; Object.keys(ST.quiz).forEach(function(n){ sc+=ST.quiz[n].c; sn+=ST.quiz[n].n; });
  var f=fortschritt(); return Math.round(100*(sn ? .6*f+.4*(sc/sn) : f)); }
function restMin(n){ var k=P.plan && P.plan.kapitel ? P.plan.kapitel.filter(function(x){ return x.n===n; })[0] : null; if(!k) return null;
  var S=stepsOf(n), cur=Math.max(0,(ST.schritt[n]||1)-1); return Math.max(5, Math.round(k.min*(1-cur/S)/5)*5); }
/* ================= Hörbuch (Runde 4 P2 A + B als Schalter, Simon 19.12.2026) =================
   Je Kapitel ein eigenes Hörskript (keine vorgelesene Lektion). Daten: window.KC_HOER[fach][kapitel] = {src, min, saetze:[[sekunde,"Satz"],…]}.
   Gibt es für ein Kapitel keinen Ton, erscheint kein Anhören-Knopf. ?hoerprobe=1 zeigt die Oberfläche ohne Ton (nur Testbühne). */
var HOER_PROBE = QP.hoerprobe==="1";
function hoerDa(n){ var d=(window.KC_HOER||{})[F]; d=d&&d[n]; if(d) return d; return HOER_PROBE ? {min:12, src:null, saetze:[]} : null; }
var HP = {n:null, d:null, tempo:1, schlaf:0, schlafT:null, weiter:true, mitlesen:false, offen:false};
function hoerZeit(t){ t=Math.max(0,Math.round(t||0)); return Math.floor(t/60)+":"+String(t%60).padStart(2,"0"); }
function hoerAudio(){ var a=$("hoerAudio"); if(!a){ a=document.createElement("audio"); a.id="hoerAudio"; a.preload="metadata"; document.body.appendChild(a);
  a.addEventListener("timeupdate", hoerFortschritt); a.addEventListener("play", hoerKnopf); a.addEventListener("pause", hoerKnopf);
  a.addEventListener("ended", function(){ if(HP.weiter){ var nx=P.kapitel.filter(function(k){ return k.n>HP.n && unlocked(k.n) && hoerDa(k.n) && hoerDa(k.n).src; })[0]; if(nx){ hoerStart(nx.n); return; } } hoerKnopf(); }); }
  return a; }
function hoerStart(n){
  var d=hoerDa(n); if(!d) return; HP.n=n; HP.d=d; var a=hoerAudio();
  if(d.src){ if(a.getAttribute("src")!==d.src) a.src=d.src; a.playbackRate=HP.tempo; a.play().catch(function(){}); }
  hoerVoll(true);
}
function hoerVoll(an){
  HP.offen=an; var v=$("hoerVoll");
  if(!v){ v=document.createElement("div"); v.id="hoerVoll"; v.setAttribute("role","dialog"); v.setAttribute("aria-label","Kapitel anhören"); document.body.appendChild(v); }
  if(!an){ v.classList.remove("an"); hoerMini(); return; }
  var k=lesson(HP.n), d=HP.d, a=hoerAudio(), dauer=d.src&&a.duration ? a.duration : d.min*60;
  v.innerHTML='<div class="hv-kopf"><button class="rund" id="hvZu" aria-label="Spieler verkleinern">'+ic("runter",22,2.2)+'</button><span class="cap leise">Kapitel zum Hören</span><span style="width:44px"></span></div>'+
    '<div class="hv-cover">'+kugel(F,150)+'</div><p class="cap" style="color:var(--akz);text-align:center">'+esc(P.name)+' · Kapitel '+HP.n+'</p><h2 class="hv-titel">'+k.t+'</h2>'+
    (HP.mitlesen ? '<div class="hv-text" id="hvText">'+((d.saetze||[]).length ? d.saetze.map(function(x,i){ return '<span data-s="'+i+'">'+esc(x[1])+'</span> '; }).join("") : '<span class="leise">Mitlesen erscheint, sobald der Hörtext da ist.</span>')+'</div>' : '')+
    '<div class="hv-zeit"><input type="range" id="hvPos" min="0" max="'+Math.round(dauer)+'" value="'+Math.round(a.currentTime||0)+'" aria-label="Position"'+(d.src?"":" disabled")+'><span id="hvIst">'+hoerZeit(a.currentTime)+'</span><span id="hvRest">-'+hoerZeit(dauer-(a.currentTime||0))+'</span></div>'+
    '<div class="hv-knoepfe"><button class="rund" id="hvZur" aria-label="15 Sekunden zurück"'+(d.src?"":" disabled")+'>'+ic("zur15",26,1.9)+'</button><button class="hv-play" id="hvPlay" aria-label="Abspielen"'+(d.src?"":" disabled")+'>'+ic(a.paused?"play":"pause",30,2)+'</button><button class="rund" id="hvVor" aria-label="15 Sekunden vor"'+(d.src?"":" disabled")+'>'+ic("vor15",26,1.9)+'</button></div>'+
    (d.src?'':'<p class="leise" style="text-align:center;font-size:13px;margin:-4px 0 14px">Probe der Oberfläche: Der Ton kommt nach der Freigabe der Stimme.</p>')+
    '<div class="hv-chips"><button id="hvTempo">'+String(HP.tempo).replace(".",",")+(String(HP.tempo).indexOf(".")<0?",0":"")+'×</button><button id="hvSchlaf" class="'+(HP.schlaf?"an":"")+'">'+(HP.schlaf?"Schlaf-Timer "+HP.schlaf+" Min":"Schlaf-Timer")+'</button><button id="hvWeiter" class="'+(HP.weiter?"an":"")+'">Automatisch weiter</button></div>'+
    '<div class="hv-modus" role="group" aria-label="Darstellung"><button id="hvNur" class="'+(HP.mitlesen?"":"an")+'" aria-pressed="'+!HP.mitlesen+'">Nur hören</button><button id="hvMit" class="'+(HP.mitlesen?"an":"")+'" aria-pressed="'+HP.mitlesen+'">Mitlesen</button></div>';
  v.classList.add("an"); var mi=$("hoerMini"); if(mi) mi.classList.remove("an");
  $("hvZu").onclick=function(){ hoerVoll(false); };
  $("hvPlay").onclick=function(){ if(a.paused) a.play().catch(function(){}); else a.pause(); };
  $("hvZur").onclick=function(){ a.currentTime=Math.max(0,a.currentTime-15); };
  $("hvVor").onclick=function(){ a.currentTime=Math.min(a.duration||0,a.currentTime+15); };
  $("hvPos").oninput=function(){ a.currentTime=+this.value; };
  $("hvTempo").onclick=function(){ var t=[1,1.25,1.5,0.75]; HP.tempo=t[(t.indexOf(HP.tempo)+1)%t.length]; a.playbackRate=HP.tempo; hoerVoll(true); };
  $("hvSchlaf").onclick=function(){ var t=[0,15,30,45]; HP.schlaf=t[(t.indexOf(HP.schlaf)+1)%t.length]; clearTimeout(HP.schlafT); if(HP.schlaf) HP.schlafT=setTimeout(function(){ a.pause(); HP.schlaf=0; if(HP.offen) hoerVoll(true); }, HP.schlaf*60000); hoerVoll(true); };
  $("hvWeiter").onclick=function(){ HP.weiter=!HP.weiter; hoerVoll(true); };
  $("hvNur").onclick=function(){ HP.mitlesen=false; hoerVoll(true); };
  $("hvMit").onclick=function(){ HP.mitlesen=true; hoerVoll(true); };
}
function hoerMini(){
  if(HP.n===null) return; var m=$("hoerMini"), a=hoerAudio();
  if(!m){ m=document.createElement("div"); m.id="hoerMini"; document.body.appendChild(m); }
  m.innerHTML='<button class="hm-auf" id="hmAuf"><span class="hm-cv">'+kugel(F,32)+'</span><span class="hm-tx"><b>Kapitel '+HP.n+' zum Hören</b><span>'+esc(txt(lesson(HP.n).t))+' · '+hoerZeit(a.currentTime)+' von '+hoerZeit(HP.d.src&&a.duration?a.duration:HP.d.min*60)+'</span></span></button>'+
    '<button class="hm-pp" id="hmPP" aria-label="'+(a.paused?"Abspielen":"Anhalten")+'"'+(HP.d.src?"":" disabled")+'>'+ic(a.paused?"play":"pause",20,2)+'</button><span class="hm-bar"><i style="width:'+(a.duration?100*a.currentTime/a.duration:0)+'%"></i></span>';
  m.classList.add("an"); document.body.setAttribute("data-hoer","");
  $("hmAuf").onclick=function(){ hoerVoll(true); };
  $("hmPP").onclick=function(){ if(a.paused) a.play().catch(function(){}); else a.pause(); };
}
function hoerKnopf(){ if(HP.offen) hoerVoll(true); else hoerMini(); }
function hoerFortschritt(){ var a=hoerAudio();
  if(HP.offen){ var p=$("hvPos"); if(p){ p.value=Math.round(a.currentTime); $("hvIst").textContent=hoerZeit(a.currentTime); $("hvRest").textContent="-"+hoerZeit((a.duration||0)-a.currentTime); }
    if(HP.mitlesen && HP.d.saetze){ var i=-1; HP.d.saetze.forEach(function(x,j){ if(x[0]<=a.currentTime) i=j; });
      document.querySelectorAll("#hvText [data-s]").forEach(function(sp){ var j=+sp.dataset.s; sp.className = j===i ? "jetzt" : j<i ? "war" : ""; }); } }
  else { var b=document.querySelector("#hoerMini .hm-bar i"); if(b && a.duration) b.style.width=(100*a.currentTime/a.duration)+"%";
    var z=document.querySelector("#hoerMini .hm-tx span"); if(z && HP.n!==null) z.textContent=txt(lesson(HP.n).t)+" · "+hoerZeit(a.currentTime)+" von "+hoerZeit(a.duration||HP.d.min*60); }
}
function fortschritt(){ var tot=0, ist=0; P.kapitel.forEach(function(k){ var s=stepsOf(k.n); tot+=s; ist+= ST.done[k.n] ? s : Math.max(0,(ST.schritt[k.n]||1)-1); }); return tot ? ist/tot : 0; }
function zugangText(f, p){
  p=p||P; f=f||F;
  if(p.konto_schaltet_alles_frei) return "Kostenlos mit Konto";
  return "Kapitel "+p.gratis.join(" und ")+" frei";
}

/* ================= Router ================= */
/* Gescrollt wird im body, nicht im Fenster (Simon 20.12.2026 am iPhone: Zurückwischen zu einem heruntergescrollten Bildschirm zeigte
   schwarz). iOS zeigt beim Zurückwischen ein Standbild des vorigen Bildschirms; war das Fenster gescrollt, fehlte dieses Standbild.
   Im Simulator nachgestellt: mit Scrollen im body erscheint das Standbild auch nach dem Scrollen. */
function seiteY(){ return document.body.scrollTop || 0; }
function seiteZu(y){ document.body.scrollTop = y; }
var LEISTE = [["start","Start","start"],["pfad","Lernpfad","pfad"],["klausur","Klausur","klausur"],["wdh","Wiederholen","wdh"],["profil","Profil","ich"]];
var AKTIV = null;
/* Verlauf wie Firestarter (history.pushState, Simon 19.12.2026): Zurückwischen zeigt den vorigen Bildschirm.
   Einstieg und erste Fächerwahl zählen nicht, damit man nach der Anmeldung nicht dorthin zurückwischt. */
var VERLAUF=[], POS=-1;   /* POS = Stelle im Verlauf; Einträge hinter POS bleiben für „Vorwärts“ erhalten (Codex R5) */
function verlaufMerken(name, opt){
  if(name==="einstieg" || (name==="faecher" && !APP.eingerichtet)){ VERLAUF=[]; POS=-1; return; }
  var o = opt ? {teil:opt.teil, art:opt.art, w:opt.w} : null, oben=VERLAUF[POS];
  if(oben && oben.n===name) { oben.o=o; return; }
  if(oben) oben.y = seiteY();   /* Bewertung C7 R4: Scrollstelle des verlassenen Bildschirms merken */
  VERLAUF = VERLAUF.slice(0, POS+1); VERLAUF.push({n:name, o:o}); POS = VERLAUF.length-1;
  try { if(POS===0) history.replaceState({kc:name, i:0}, ""); else history.pushState({kc:name, i:POS}, ""); } catch(e){}
}
/* Abmelden (Simon 20.12.2026 am iPhone: nach dem Abmelden stand er als „Ohne Konto“ im Profil): ganz zurück zum Willkommensbildschirm,
   wie beim ersten Öffnen. Vorher zum ersten eigenen Verlaufseintrag zurück, damit man nicht in Bildschirme des Kontos zurückwischen kann. */
function abmeldenKomplett(){
  APP.eingerichtet = false; APP.abgemeldet = true; appSichern(); blattZu();
  var fertig = false;
  function weiter(){ if(fertig) return; fertig = true; sperren(false); VERLAUF=[]; POS=-1; einstiegBauen(); zeige("einstieg"); seiteZu(0); }
  if(POS > 0){
    sperren(true);   /* der Router-popstate tut während der Sperre nichts */
    window.addEventListener("popstate", function einmal(){ window.removeEventListener("popstate", einmal); setTimeout(weiter, 0); });
    setTimeout(weiter, 1500);
    try { history.go(-POS); } catch(e){ weiter(); }
  } else weiter();
}
var EIGEN_ZURUECK_ZEIT = 0;   /* Zeitpunkt des letzten Zurück über den Knopf oben links */
function zurueck(ersatz){ if(POS>0){ try { EIGEN_ZURUECK_ZEIT = Date.now(); history.back(); return; } catch(e){} } zeige(ersatz); }
try { history.scrollRestoration = "manual"; } catch(e){}
window.addEventListener("popstate", function(e){
  /* Ziel aus dem Eintrag selbst (i), damit Zurück und Vorwärts beide stimmen (Codex R5: Vorwärts verkürzte den Verlauf) */
  var i = e.state && typeof e.state.i==="number" ? e.state.i : -1;
  if(LAEDT || !VERLAUF[i] || i===POS) return;
  if(VERLAUF[POS]) VERLAUF[POS].y = seiteY();
  POS = i; var z=VERLAUF[POS]; blattZu && blattZu();
  /* Simon 20.12.2026 am iPhone („es gurkelt kurz“): Nach dem Zurückwischen hat iOS den Wechsel schon gezeigt. Ein zweites Einblenden
     ließ den Bildschirm kurz verschwinden. Ohne eigene Bewegung, außer beim Knopf oben links. */
  var still = Date.now() - EIGEN_ZURUECK_ZEIT > 1000;
  zeige(z.n, Object.assign({ausVerlauf:true, keinScroll:true, still:still}, z.o||{}));
  var y=z.y||0; seiteZu(y); requestAnimationFrame(function(){ seiteZu(y); });   /* Bewertung C7 R4: dort weiter, wo man war */
});
/* Gemeinsamer Unterseitenrahmen (Bewertung C10 R4): Kopf mit Rückweg und Titel überall gleich gebaut.
   Der Rückweg führt immer über den Verlauf und heißt so wie der Bildschirm, zu dem er tatsächlich zurückführt. */
var BILDSCHIRM_NAME = {start:"Start", pfad:"Lernpfad", klausur:"Klausur", wdh:"Wiederholen", profil:"Profil", hilfe:"Hilfe", konto:"Konto", recht:"Rechtliches"};
function rueckZiel(ersatz){ var v=VERLAUF[POS-1]; return v && BILDSCHIRM_NAME[v.n] ? v.n : ersatz; }
function unterKopf(id, ersatz, titel, rechts){
  return '<div class="uk"><button class="zurueck" id="'+id+'">'+ic("zurueck",18,2.2)+' '+BILDSCHIRM_NAME[rueckZiel(ersatz)]+'</button>'+(titel?'<h1>'+titel+'</h1>':'')+(rechts||'')+'</div>';
}
function unterBinden(id, ersatz){ var b=$(id); if(b) b.onclick=function(){ zurueck(ersatz); }; }
/* Frühere eigene Zurückwisch-Geste für die Home-Bildschirm-App. Seit 20.12.2026 aus, weil iOS dort inzwischen selbst zurückwischt (Begründung unten) */
(function(){
  var eigen = (navigator.standalone===true) || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  if(!eigen) return;
  /* Ausgeschaltet (20.12.2026): Die Home-Bildschirm-App bringt inzwischen ihr eigenes Zurückwischen mit (auf Simons iPhone mit iOS 27 beobachtet).
     Beide zusammen gingen zwei Schritte zurück, bis in die Seite des vorigen Fachs: 3 s schwarz. Der Merker "kc-zurueck-system" galt nur je
     Fach-Adresse und half nach einem Fachwechsel nicht. Die iOS-Version lässt sich nicht verlässlich lesen (Safari meldet ab iOS 26 eine
     eingefrorene Version), deshalb ganz aus. Auf älteren Geräten bleibt der Zurück-Knopf oben links. */
  return;
  /* Simon 20.12. am iPhone: Zurückwischen aus Hilfe/Impressum/AGB landete zwei Schritte zurück (Wiederholen statt Profil).
     Ursache: iOS bietet in der Home-Bildschirm-App inzwischen selbst ein Zurückwischen, diese Geste kam obendrauf.
     Jetzt: Löst das System während einer Wischbewegung selbst ein Zurück aus, macht diese Geste nichts und bleibt
     auf diesem Gerät dauerhaft aus (Merker "kc-zurueck-system"). */
  /* Erkennung nur nach echter Wischbewegung (über 12 px nach rechts), nie nach einem Tipp auf den Zurück-Knopf am linken Rand */
  var sx=0, sy=0, zug=false, el=null, t0=0, wischZeit=0, popZeit=0, aus=false, EIGEN_ZURUECK=false;
  try { aus = localStorage.getItem("kc-zurueck-system")==="1"; } catch(e){}
  window.addEventListener("popstate", function(){ popZeit=Date.now();
    if(wischZeit && Date.now()-wischZeit<1500 && !EIGEN_ZURUECK){ aus=true; zug=false; wischZeit=0; if(el){ el.style.transition="none"; el.style.transform=""; }
      try { localStorage.setItem("kc-zurueck-system","1"); } catch(e){} } });
  document.addEventListener("touchstart", function(e){ if(aus || POS<1 || LAEDT) return; var t=e.touches[0]; if(t.clientX>24) return;
    sx=t.clientX; sy=t.clientY; zug=true; t0=Date.now(); el=document.querySelector(".screen.an"); }, {passive:true});
  document.addEventListener("touchmove", function(e){ if(!zug || !el) return; var t=e.touches[0], dx=t.clientX-sx, dy=t.clientY-sy;
    if(dx<12 && Math.abs(dy)>Math.abs(dx)){ zug=false; el.style.transform=""; return; }
    if(dx>12) wischZeit=Date.now();
    if(dx>0){ el.style.transition="none"; el.style.transform="translateX("+dx+"px)"; } }, {passive:true});
  function ende(e){ if(!zug || !el) return; zug=false; var t=(e.changedTouches||[])[0], dx=t ? t.clientX-sx : 0, x=el;
    if(dx>80){ var start=t0; x.style.transition="transform .2s ease-out"; x.style.transform="translateX(100%)";
      setTimeout(function(){ x.style.transition="none"; x.style.transform="";
        if(aus || popZeit>=start) return;   /* das System hat schon zurückgeblättert */
        EIGEN_ZURUECK=true; wischZeit=0; zurueck("start"); setTimeout(function(){ EIGEN_ZURUECK=false; }, 400); }, 320); }
    else { wischZeit=0; x.style.transition="transform .2s ease-out"; x.style.transform=""; } }
  document.addEventListener("touchend", ende, {passive:true});
  /* touchcancel = das System hat die Bewegung übernommen (z. B. sein eigenes Zurückwischen): dann selbst nichts tun */
  document.addEventListener("touchcancel", function(){ if(!zug) return; zug=false; if(el){ el.style.transition="transform .2s ease-out"; el.style.transform=""; } }, {passive:true});
})();
/* Richtung des Wechsels (Bewertung B6): tiefer hinein = von rechts, zurück = von links, zwischen Tabs nur Einblenden */
var TIEFE = {lektion:1, werkzeug:1, konto:1, hilfe:1, recht:1, faecher:1};
function zeige(name, opt){
  if(LAEDT) return;   /* kein Bildschirmwechsel mitten im Fachwechsel (auch nicht per Tastatur) */
  var ziel=$("s-"+name), dt=(TIEFE[name]||0)-(TIEFE[AKTIV]||0);
  if(ziel){ if(AKTIV && AKTIV!==name && dt) ziel.setAttribute("data-richtung", dt>0?"vor":"zurueck"); else ziel.removeAttribute("data-richtung");
    ziel.toggleAttribute("data-still", !!(opt && opt.still)); }
  if(!(opt && opt.ausVerlauf)){ if(name==="faecher" && AKTIV!=="faecher") EB_HER=AKTIV; verlaufMerken(name, opt); }
  document.querySelectorAll(".screen").forEach(function(s){ s.classList.toggle("an", s.id==="s-"+name); });
  document.body.setAttribute("data-screen", name);
  if(name==="einstieg") welteSkalieren();   /* erst jetzt ist die Höhe der unteren Gruppe messbar */
  var mitLeiste = ["start","pfad","klausur","wdh","profil"].indexOf(name)>=0;
  if(mitLeiste) document.body.removeAttribute("data-ohne-leiste"); else document.body.setAttribute("data-ohne-leiste","");
  var tab = {werkzeug:"klausur", recht:"profil", hilfe:"profil", konto:"profil"}[name] || name;
  document.querySelectorAll(".tab").forEach(function(t){ var an=t.dataset.tab===tab; t.classList.toggle("an", an); if(an) t.setAttribute("aria-current","page"); else t.removeAttribute("aria-current"); });
  $("lfuss").classList.toggle("versteckt", name!=="lektion");
  $("hcEingabe").classList.toggle("versteckt", name!=="hilfe");
  $("ebFuss").classList.toggle("versteckt", name!=="faecher");
  AKTIV = name;
  var r = RENDER[name]; if(r) r(opt||{});
  if(!(opt && opt.keinScroll)) seiteZu(0);
  var h = document.querySelector("#s-"+name+" h1, #s-"+name+" h2"); if(h && name!=="lektion"){ h.setAttribute("tabindex","-1"); }
  /* Bewertung D8 R4 (Fokus): War der Fokus auf dem Knopf, der den Wechsel ausgelöst hat, springt er auf die neue Überschrift statt ins Leere */
  /* Ein Tab der Leiste bleibt sichtbar und behält den Fokus; ein Knopf, der mit dem alten Bildschirm verschwindet, gibt ihn an die
     Überschrift weiter oder, wo es keine gibt (Start, Profil), an den Bildschirm selbst. */
  var fa=document.activeElement;
  if(fa && fa!==document.body && !(ziel && ziel.contains(fa)) && !$("blatt").contains(fa) && fa.offsetParent===null){
    var fz = (h && name!=="lektion") ? h : ziel; if(fz){ if(!fz.hasAttribute("tabindex")) fz.setAttribute("tabindex","-1"); fz.focus({preventScroll:true}); } }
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
var BLATT_VON = null;
function blatt(titel, html, rechts){
  if(!$("blatt").classList.contains("an")) BLATT_VON = document.activeElement;
  $("blattInhalt").innerHTML = '<div class="griff"></div><div class="bk"><h2>'+titel+'</h2><button type="button" id="blattZu">'+(rechts||"Schließen")+'</button></div>'+html;
  $("blattHg").classList.add("an"); $("blatt").classList.add("an");
  $("blattZu").onclick = blattZu; $("blattZu").focus();
}
function blattZu(){ var war=$("blatt").classList.contains("an"); $("blattHg").classList.remove("an"); $("blatt").classList.remove("an");
  if(war && BLATT_VON && document.contains(BLATT_VON) && BLATT_VON.focus) BLATT_VON.focus({preventScroll:true}); BLATT_VON=null; }
/* Fokus bleibt im offenen Blatt (Bewertung C7): Tab am Ende springt an den Anfang und umgekehrt */
document.addEventListener("keydown", function(e){
  if(e.key==="Escape") return blattZu();
  if(e.key!=="Tab" || !$("blatt").classList.contains("an")) return;
  var f=Array.prototype.filter.call($("blatt").querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'), function(x){ return !x.disabled && x.offsetParent!==null; });
  if(!f.length) return; var a=f[0], z=f[f.length-1];
  if(e.shiftKey && document.activeElement===a){ e.preventDefault(); z.focus(); }
  else if(!e.shiftKey && document.activeElement===z){ e.preventDefault(); a.focus(); }
  else if(!$("blatt").contains(document.activeElement)){ e.preventDefault(); a.focus(); }
});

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
    h+=kaufZeile(esc(p.kuerzel)+' Komplettpaket', PREIS.paket, 'Alle '+p.kapitel.length+' Kapitel in der App · WORKBOOK mit allen Handouts per E-Mail · Live Q&amp;A gratis dazu', link, 'Komplettpaket freischalten')+
       kaufZeile('Kapitel-Bundle', PREIS.bundle, 'Lektion + Handout-PDF für ein Kapitel. Dein Kapitel wählst du beim Bezahlen.', kauf("bundle"), 'Kapitel wählen und freischalten');
    if(KONTO.hat(F+"-qa")) h+='<p class="leise" style="font-size:13.5px;line-height:1.5;margin:4px 0 10px"><b style="color:var(--ink)">Live Q&amp;A freigeschaltet.</b> Den Termin stimmen wir in der WhatsApp-Gruppe ab, den Link bekommst du per E-Mail.</p>';
    else if(eigene>0) h+=kaufZeile('Live Q&amp;A (online)', PREIS.qa, '120 Minuten vor der Klausur. Du schickst deine schwierigsten Aufgaben vorab ein.', kauf("qa"), 'Live Q&amp;A freischalten');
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
    if(erst){ var i=gewaehlt.indexOf(f); if(i>=0) gewaehlt.splice(i,1); else gewaehlt.push(f); ebKarteSetzen(b, i<0); ebWeiterSetzen(); return; }   /* nur diese Karte ändern statt alles neu zu zeichnen: das Neuzeichnen ruckelte am iPhone (Simon 20.12.2026) */
    else fachAktivieren(f).then(function(){ zeige("start"); }).catch(fehler);
  }; });
  var bb=$("ebBearb"); if(bb) bb.onclick=function(){ EB_BEARBEITEN=!EB_BEARBEITEN; RENDER.faecher(); };
  var nn=$("ebNeu"); if(nn) nn.onclick=function(){ fachHinzufuegenBlatt(); };
  function ebKarteSetzen(k, an){
    k.setAttribute("aria-pressed", an);
    var alt = k.querySelector(".akt, .leise"), neu = document.createElement("span");
    if(an){ neu.className="akt"; neu.textContent="Aktiviert"; } else { neu.className="leise"; neu.style.cssText="margin-top:auto;font:600 12px/1 var(--text)"; neu.textContent="Antippen"; }
    if(alt) alt.replaceWith(neu);
  }
  function ebWeiterSetzen(){
    var n = gewaehlt.length, w = $("ebWeiter");
    w.disabled = !n; w.textContent = n ? "Weiter mit "+n+(n===1?" Fach":" Fächern") : "Wähle mindestens ein Fach";
  }
  $("ebFuss").innerHTML = erst ? '<button class="pill haupt" id="ebWeiter"></button>'
                               : '<button class="pill neben" id="ebWeiter">'+(EB_HER==="profil"?"Zurück zum Profil":"Zur Startseite")+'</button>';
  if(erst) ebWeiterSetzen();
  $("ebWeiter").onclick = function(){
    if(erst){ var n = gewaehlt.length; if(!n) return; if(ORT_FACH && gewaehlt.indexOf(ORT_FACH)>0){ gewaehlt.splice(gewaehlt.indexOf(ORT_FACH),1); gewaehlt.unshift(ORT_FACH); } APP.faecher=gewaehlt.slice(); APP.eingerichtet=true; delete APP._wahl; delete APP.abgemeldet; appSichern(); h2b(gewaehlt, function(){ fachAktivieren(gewaehlt[0]).then(function(){ zeige("start"); }).catch(fehler); }); }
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
    nach = '<p class="leise" style="font-size:14.5px;line-height:1.45;margin:-8px 0 20px">'+esc(unter)+(P.plan?' <button class="textknopf" id="terminStart">Eigenen Termin eintragen</button>':'')+'</p>';
  }
  var h = fachKopf('<button class="fachtaste" id="fachTaste" aria-haspopup="dialog">Fach '+ic("runter",15,2.6)+'</button>')+'<h1 class="satz">'+satz+'</h1>'+nach+'<div class="start-raster">';
  var bp=bereitschaft(), ru=2*Math.PI*24;
  h += '<button class="k3 bereit" id="bereitZeile"><span class="ring-k"><svg width="58" height="58" aria-hidden="true"><circle cx="29" cy="29" r="24" fill="none" stroke="var(--linie)" stroke-width="6"/><circle cx="29" cy="29" r="24" fill="none" stroke="var(--akz)" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+(ru*bp/100).toFixed(1)+' '+ru.toFixed(1)+'"/></svg><b>'+bp+'&#8239;%</b></span>'+
       '<span class="t"><b>'+bp+' % klausurbereit</b><span class="leise">'+(ZT && ZT.klausurTag ? "Klausur in "+daysTo(ZT.klausurTag)+" Tagen" : "Klausurtermin offen")+'</span></span><span class="leise">'+ic("weiter",18,2)+'</span></button>';
  if(an!==null){
    var S=stepsOf(an), cur=Math.min(S, ST.schritt[an]||1), segs="";
    for(var i=1;i<=S;i++) segs+='<i class="'+(i<=cur?"an":"")+'"></i>';
    /* Runde 4 P1 C: Fach-Kugel als Titelbild, Restzeit, „Lesen“ plus runder Anhören-Knopf (nur wenn es das Kapitel zum Hören gibt) */
    var rm=restMin(an), hr=hoerDa(an);
    h += '<div class="weiter mit-bild" id="weiterKarte" role="button" tabindex="0"><span class="w-bild" aria-hidden="true">'+kugel(F,74)+'</span><div class="oben"><span class="cap">Weiter · Kapitel '+an+'</span></div>'+
         '<p class="ti">'+lesson(an).t+'</p><p class="w-rest">Kapitel '+an+' von '+tot+(rm?' · noch ca. '+rm+' Min':'')+'</p><div class="seg">'+segs+'</div>'+
         '<div class="w-knoepfe"><span class="pill">'+(ST.schritt[an]?"Weiter lesen":"Lesen")+' '+ic("pfeil",20,2.2)+'</span>'+(hr?'<button class="w-hoer" id="weiterHoeren" aria-label="Kapitel anhören, '+hr.min+' Minuten">'+ic("play",22,2)+'<small>'+hr.min+' Min</small></button>':'')+'</div></div>';
  } else if(dc<tot){
    var zu=P.kapitel.filter(function(k){ return !unlocked(k.n); })[0];
    h += '<button class="weiter" id="weiterKarte"><div class="oben"><span class="cap">Gratis-Kapitel geschafft</span></div><p class="ti">Weiter mit Kapitel '+zu.n+'</p><span class="pill">Freischalten '+ic("pfeil",20,2.2)+'</span></button>';
  } else {
    h += '<button class="weiter" id="weiterKarte"><div class="oben"><span class="cap">Alle Kapitel geschafft</span></div><p class="ti">Jetzt gezielt wiederholen</p><span class="pill">Zum Wiederholen '+ic("pfeil",20,2.2)+'</span></button>';
  }
  var q=ST.verlauf.slice(-7).map(function(v){ return typeof v==="number" ? v : (v && +v.p) || 0; }), sc=0, sn=0; Object.keys(ST.quiz).forEach(function(n){ sc+=ST.quiz[n].c; sn+=ST.quiz[n].n; });
  var pct = sn ? Math.round(100*sc/sn) : null, mx=100;
  var balken = q.length ? '<div class="balken" aria-hidden="true">'+q.map(function(v,i){ return '<i class="'+(i===q.length-1?"an":"")+'" style="height:'+Math.max(8,v/mx*100)+'%"></i>'; }).join("")+'</div>' : '<p class="leise" style="font-size:12.5px;margin-top:auto;line-height:1.35">nach deinem ersten Selbsttest</p>';
  var s=serie();
  h += '<div class="zwei"><div class="k3"><span class="cap leise">Serie</span><p class="gross"><b>'+s+'</b> <span>'+(s===1?"Tag":"Tage")+'</span></p>'+punkte()+'</div>'+
       '<div class="k3"><span class="cap leise">Richtig</span><p class="gross" style="margin-bottom:2px"><b>'+(pct===null?"–":pct)+'</b><span style="font-size:20px;color:var(--ink)">'+(pct===null?"":" %")+'</span></p>'+(sn?'<span style="font-size:12.5px;font-weight:600;color:var(--richtig)">'+sc+' von '+sn+' Fragen</span>':'')+balken+'</div></div>';
  var weak=wdhKarten().length;   /* nur, was heute fällig ist */
  /* Runde 3 A1 (Simon 19.12.2026): Symbol ohne Fläche, zwei Zeilen, Pfeil wie die Simulator-Karte */
  if(weak) h += '<button class="k3 karte-zeile breit" id="heuteDran" style="padding:16px 18px"><span class="hd-symb">'+ic("wdh",22)+'</span><span class="t"><b style="font-size:15.5px">Heute dran</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">'+weak+(weak===1?" Thema wartet":" Themen warten")+'</span></span><span class="leise">'+ic("pfeil",20)+'</span></button>';
  if(P.werkzeuge.simulator) h += '<button class="k3 karte-zeile" id="probeKarte" style="padding:16px 18px">'+ic("klausur",22)+'<span class="t"><b style="font-size:15.5px">'+WERKZEUG.simulator[0]+'</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">Probeklausur · alle Kapitel</span></span><span class="leise">'+ic("pfeil",20)+'</span></button>';
  h += waZeile(true)+'</div>';
  $("s-start").innerHTML = '<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>'+h;
  $("fachTaste").onclick = fachWechselnBlatt;
  $("bereitZeile").onclick = function(){ blatt("So rechnen wir", '<p style="line-height:1.55">Deine Klausurbereitschaft setzt sich aus zwei Teilen zusammen:</p><ul style="line-height:1.55;padding-left:20px;margin:10px 0"><li><b>60 %</b> zählt, wie viel vom Kurs du schon durchgearbeitet hast.</li><li><b>40 %</b> zählt, wie viele Selbsttest-Fragen du richtig beantwortet hast.</li></ul><p class="leise" style="line-height:1.55">Solange du noch keinen Selbsttest gemacht hast, zählt nur der Lernstand. Die Zahl ist eine Orientierung, keine Notenprognose.</p>'); };
  var wh=$("weiterHoeren"); if(wh) wh.onclick=function(e){ e.stopPropagation(); hoerStart(an); };
  $("weiterKarte").onclick = function(){ if(an!==null) openLesson(an, {schritt:ST.schritt[an]||1}); else if(dc<tot) kaufBlatt(null); else zeige("wdh"); };
  var ts=$("terminStart"); if(ts) ts.onclick=terminBlatt;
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
  var hd=hoerDa(n); if(hd){ lb.insertAdjacentHTML("afterbegin", '<button class="chip2 hoer-chip" id="lHoeren">'+ic("play",14,2)+' Kapitel anhören · '+hd.min+' Min</button>'); $("lHoeren").onclick=function(){ hoerStart(n); }; }
  var steps=lb.querySelectorAll(".lstep"); TOTAL=steps.length;
  steps.forEach(function(s,i){ s.dataset.step=i+1; });
  abrufKarten(n, steps);
  STEP = (opts && opts.gotoQuiz) ? TOTAL : Math.min(TOTAL, (opts && opts.schritt) || 1);
  MAXSTEP = Math.max(STEP, ST.done[n] ? TOTAL : (ST.schritt[n]||1));
  $("lkTitel").innerHTML = "<small>Kapitel "+n+"</small><b>"+lesson(n).t+"</b>";
  zeige("lektion"); renderStep(); gelernt();
}
/* Kurz geprüft (Bewertung A2, 19.12.2026): Am Ende eines Inhaltsabschnitts eine Frage zum gerade Gelesenen, mit sofortiger
   Erklärung. Kein neuer Inhalt: Die Frage stammt aus der Fragenbank des Kapitels und passt über ihr Thema (subtopic) zum
   Abschnittstext. Freiwillig, sperrt „Weiter“ nicht, zählt nicht in den Selbsttest. Falsch beantwortet → Thema landet in Wiederholen. */
function abrufWoerter(t){ var d=document.createElement("div"); d.innerHTML=t; return d.textContent.toLowerCase().replace(/[^a-zäöüß0-9 ]+/g," ").split(/\s+/).filter(function(w){ return w.length>=5; }); }
function abrufKarten(n, steps){
  var bank=P.quiz[n]; if(!bank || !bank.questions) return;
  var frei=bank.questions.filter(function(q){ return q.type==="single" && q.options && q.subtopic; }), benutzt={};
  steps.forEach(function(s,i){
    if(i<2 || i>=steps.length-1) return;
    var h=s.querySelector("h2"); if(!h || /So gehen wir vor|Kern-Erkenntnis|Live Q|Fragerunde|Einstieg/i.test(h.textContent)) return;
    if(s.querySelector("[data-aha]") || s.dataset.aha || s.querySelector(".aha")) return;
    /* Überschrift zählt doppelt: Ein Poisson-Abschnitt, der die Binomialverteilung nur erwähnt, bekommt eine Poisson-Frage */
    var text=s.textContent.toLowerCase(), kopf=h.textContent.toLowerCase(), best=null, bs=0;
    frei.forEach(function(q){ if(benutzt[q.stem]) return; var w=abrufWoerter(q.subtopic); if(!w.length) return;
      var st=function(x){ return x.slice(0, Math.max(5, x.length-2)); };
      var ik=w.filter(function(x){ return kopf.indexOf(st(x))>=0; }).length/w.length, it=w.filter(function(x){ return text.indexOf(st(x))>=0; }).length/w.length;
      var sc = ik>0 ? 2*ik+it : (it===1 ? 1 : 0); if(sc>bs){ bs=sc; best=q; } });
    if(!best || bs<1) return;
    benutzt[best.stem]=1;
    var oi=-1, hh='<div class="glas abruf" data-abruf><span class="cap">Kurz geprüft · '+best.subtopic+'</span><p class="stamm">'+best.stem+'</p>';
    best.options.forEach(function(o,k){ hh+='<button type="button" class="sa-opt" data-ab="'+k+'"><span class="bu">'+String.fromCharCode(65+k)+'</span><span class="tx2">'+o+'</span><span class="lb"></span></button>'; });
    hh+='<div class="abruf-fb" aria-live="polite"></div></div>';
    s.insertAdjacentHTML("beforeend", hh);
    var box=s.querySelector("[data-abruf]:last-of-type");
    box.querySelectorAll("[data-ab]").forEach(function(b){ b.onclick=function(){
      if(box.classList.contains("locked")) return; box.classList.add("locked");
      var k=+b.dataset.ab, ok=best.options[k]===best.answer;
      box.querySelectorAll("[data-ab]").forEach(function(op,j){ op.disabled=true;
        if(best.options[j]===best.answer){ op.classList.add("richtig"); op.querySelector(".bu").innerHTML=ic("haken",15,3); op.querySelector(".lb").textContent="Richtig"; }
        else if(j===k){ op.classList.add("falsch"); op.querySelector(".bu").innerHTML=ic("x",13,3); op.querySelector(".lb").textContent="Deine Antwort"; } });
      box.querySelector(".abruf-fb").innerHTML='<div class="erkl '+(ok?"richtig":"falsch")+'"><div class="ko">'+(ok?ic("haken",16,2.6)+" Sitzt":ic("x",16,2.6)+" Noch nicht – kommt in Wiederholen")+'</div>'+(best.feedback||"")+'</div>';
      if(!ok){ ST.weak[n]=ST.weak[n]||[]; if(ST.weak[n].indexOf(best.subtopic)<0){ ST.weak[n].push(best.subtopic); ST.weakZeit[n]=Date.now(); save(); } }
    }; });
  });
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
  seiteZu(0);
  if(cur && cur.querySelector("[data-aha]")) initAha(cur.querySelector("[data-aha]").dataset.aha);
  else if(cur && cur.dataset.aha) initAha(cur.dataset.aha);
  var h=cur && cur.querySelector("h2"); if(h){ h.setAttribute("tabindex","-1"); }
}
function fussLektion(){ $("lNext").innerHTML="Weiter "+ic("pfeil",20,2.2); $("lNext").disabled=false; $("lNext").onclick=function(){ if(STEP<TOTAL){ STEP++; renderStep(); } }; }
function fussQuiz(){ if(quizBar) quizBar(); }
$("lPrev").addEventListener("click", function(){ if(STEP>1){ STEP--; renderStep(); } });
$("lSegs").addEventListener("click", function(e){ var b=e.target.closest("button[data-go]"); if(!b||b.disabled) return; STEP=+b.dataset.go; renderStep(); });
$("lZu").addEventListener("click", function(){ zurueck("pfad"); });   /* Bewertung C7 R4: zurück dorthin, wo die Lektion geöffnet wurde */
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
    if(roundTitle) roundTitle.textContent=roundTitleTxt; seiteZu(0);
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
    ST.quiz[n]={c:totalCorrect, n:totalAnswered, zeit:Date.now()}; ST.weak[n]=Object.keys(wrongSubs); ST.weakZeit[n]=Date.now(); Object.keys(ST.stufe).forEach(function(k){ if(k.indexOf(n+"|")===0) delete ST.stufe[k]; }); ST.verlauf.push({p:pct, t:Date.now(), i:Math.random().toString(36).slice(2,10)});   /* Bewertung D2 R4: mit Zeit, damit zwei Geräte ohne Verlust zusammengeführt werden */ ST.verlauf=ST.verlauf.slice(-30); save();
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
  var liste=["simulator","spick","plan"].filter(function(x){ return w[x]; }).map(function(x){ return [x].concat(WERKZEUG[x]); });
  if(!liste.length) h += '<div class="k3" style="padding:18px"><b>Für '+esc(P.name)+' gibt es noch keine Probeklausur.</b><p class="leise" style="margin-top:6px;font-size:14px;line-height:1.5">Lerne die Kapitel im Lernpfad. Der Selbsttest am Ende jedes Kapitels zeigt dir, was sitzt.</p></div>';
  else h += '<div class="k3" style="overflow:hidden">'+liste.map(function(x){ return '<button class="zeile" data-w="'+x[0]+'"><span style="color:var(--akz)">'+ic(x[3],22)+'</span><span><b>'+x[1]+'</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">'+x[2]+'</span></span><span class="rechts">'+ic("weiter",18)+'</span></button>'; }).join("")+'</div>';
  $("s-klausur").innerHTML='<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>'+h;
  $("s-klausur").querySelectorAll("[data-w]").forEach(function(b){ b.onclick=function(){ werkzeugOeffnen(b.dataset.w); }; });
};
/* Ladezeit (Bewertung D3 R4): werkzeuge.js (Simulator, Lernplan) gehört nicht zum Start. Es wird beim ersten Öffnen geholt,
   sonst nach dem Start in einer ruhigen Sekunde vorgeladen. Der Service Worker legt es beim Einrichten ab, damit es auch offline da ist. */
var WZ_LADEN = null;
function werkzeugeLaden(){
  if(window.KC_WERKZEUG_simCore) return Promise.resolve();
  if(!WZ_LADEN) WZ_LADEN = new Promise(function(ok, nein){
    var hw=$("kcWerkzeuge"), sc=document.createElement("script"); sc.src=hw ? hw.getAttribute("href") : "laufzeit/werkzeuge.js"; sc.async=true;   /* mit Versionszeichen, nie eine alte Fassung aus dem Zwischenspeicher */
    sc.onload=function(){ window.KC_WERKZEUG_simCore ? ok() : nein(new Error("werkzeuge.js unvollständig")); };
    sc.onerror=function(){ WZ_LADEN=null; sc.remove(); nein(new Error("werkzeuge.js nicht ladbar")); };
    document.head.appendChild(sc);
  });
  return WZ_LADEN;
}
function werkzeugOeffnen(w){
  var titel=WERKZEUG[w][0];
  zeige("werkzeug");
  if(w!=="spick" && !window.KC_WERKZEUG_simCore){
    $("wzKopf").innerHTML=unterKopf("wzZurueck", "klausur", titel); unterBinden("wzZurueck", "klausur");
    document.querySelectorAll("#wzInhalt > [data-wz]").forEach(function(d){ d.style.display="none"; });
    var lade=$("wzLaden"); if(!lade){ lade=document.createElement("div"); lade.id="wzLaden"; $("wzInhalt").appendChild(lade); }
    lade.style.display=""; lade.innerHTML='<p class="leise" style="font-size:15px;padding:20px 4px">Einen Moment …</p>';
    werkzeugeLaden().then(function(){ lade.style.display="none"; if(AKTIV==="werkzeug") werkzeugOeffnen(w); }).catch(function(){
      lade.innerHTML='<div class="k3" style="padding:18px"><b>Das hat nicht geladen.</b><p class="leise" style="margin:6px 0 14px;font-size:14px;line-height:1.5">Prüfe deine Internetverbindung und versuch es noch einmal.</p><button class="pill neben" id="wzNochmal">Noch einmal versuchen</button></div>';
      $("wzNochmal").onclick=function(){ werkzeugOeffnen(w); };
    });
    return;
  }
  var wl=$("wzLaden"); if(wl) wl.style.display="none";
  var sw=$("s-werkzeug"); if(!sw.querySelector(".p-bg")) sw.insertAdjacentHTML("afterbegin", '<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>');
  if(w==="spick"){ formelnOeffnen(); return; }
  $("wzKopf").innerHTML=unterKopf("wzZurueck", "klausur", titel); unterBinden("wzZurueck", "klausur");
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
    if(w==="plan"){ var pdn=document.getElementById("planDone");
      if(pdn && !pdn.hidden) d.innerHTML = (ZT && ZT.offen) ? terminKarte() : notfallGeschafft();
      else if(ZT && ZT.eigen) d.insertAdjacentHTML("afterbegin", '<p class="leise" style="font-size:14px;margin:0 0 12px">'+esc(ZT.hubSub)+' <button class="textknopf" data-termin>Ändern</button></p>');
      notfallBinden(d); }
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
  fsPdfAblegen(F);
}
/* Bewertung D1 R4: Wer die Formelsammlung einmal geöffnet hat, hat ihre PDFs auch offline (der Service Worker legt jede Antwort ab).
   Codex R6: erst als erledigt merken, wenn ALLE PDFs angekommen sind; scheitert eine, gilt das Fach als offen und wird beim
   nächsten Öffnen oder sobald das Netz zurück ist erneut versucht. */
var FS_PDF = {};   /* Fach -> "laeuft" | "ok" */
function fsPdfAblegen(f){
  if(!navigator.serviceWorker || !navigator.serviceWorker.controller || FS_PDF[f]) return;
  var kap = (f===F && FS.kap) ? FS.kap : [];
  FS_PDF[f] = "laeuft";
  fsSeitenbilder(f).then(function(bilder){
    return Promise.all(["formelsammlung.pdf"].concat(kap.map(function(k){ return "kapitel_"+String(k.nr).replace(/[^A-Za-z0-9]/g,"")+".pdf"; })).concat(bilder)
      .map(function(datei){ return fetch("pdf/"+f+"/"+datei).then(function(r){ if(r.status!==200) throw new Error(datei); return r.arrayBuffer(); }); }));
  }).then(function(){ FS_PDF[f] = "ok"; FS_PDF_N[f] = 0; },
          function(){ delete FS_PDF[f]; var n = FS_PDF_N[f] = (FS_PDF_N[f]||0) + 1; if(n < 3) setTimeout(function(){ fsPdfAblegen(f); }, 4000*n); });   /* zwei Wiederholungen nach 4 und 8 s */
}
var FS_PDF_N = {};
/* Seitenbilder der PDF-Ansicht (20.12.): Seitenplan zuerst (wird dabei selbst abgelegt), dann alle Seitenbilder */
function fsSeitenbilder(f){ return fetch("pdf/"+f+"/seiten.json").then(function(r){ if(r.status!==200) throw new Error("seiten.json"); return r.json(); })
  .then(function(p){ PDFA.plan[f]=p; var l=[]; for(var i=1;i<=p.seiten;i++) l.push("seite_"+String(i).padStart(2,"0")+".webp"); return l; }); }
window.addEventListener("online", function(){ if(FS.kap && F && FS_PDF[F]!=="ok") fsPdfAblegen(F); });
function formelnZeichnen(){
  var an=FS.an, d=FS.box, pdf='<button class="zurueck" id="fsPdf" style="margin-left:auto;padding:0 14px">'+ic("druck",17)+' PDF</button>';
  $("wzKopf").innerHTML=unterKopf("wzZurueck", "klausur", WERKZEUG.spick[0], pdf);
  if(an!==null) $("wzZurueck").lastChild.textContent=" Inhalt";
  $("wzZurueck").onclick=function(){ if(FS.an===null) zurueck("klausur"); else { FS.an=null; formelnZeichnen(); seiteZu(FS.y||0); } };
  /* PDF (Simon 19.12.): fertige Datei statt Druckdialog, der in der Home-Bildschirm-App nichts tut.
     Übersicht = ganze Sammlung, Kapitelseite = nur dieses Kapitel. */
  $("fsPdf").onclick=function(){ pdfAnsicht(an===null ? null : FS.kap[an].nr); };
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
  d.querySelectorAll("[data-i]").forEach(function(b){ b.onclick=function(){ FS.y=seiteY(); FS.an=+b.dataset.i; formelnZeichnen(); seiteZu(0); }; });
  var ch=$("fsChips"), akt=ch && ch.querySelector(".an"); if(akt) ch.scrollLeft = Math.max(0, ch.scrollLeft + akt.getBoundingClientRect().left - ch.getBoundingClientRect().left - 22);
}
/* PDF-Ansicht (Simon 20.12.2026): Die PDF ging bisher bildschirmfüllend auf, zurück kam man nur per Wischen.
   Jetzt eigenes Fenster in der App: oben Schließen (X), Titel und „Sichern oder drucken“ (Teilen-Menü des Geräts mit der echten PDF);
   darunter die Seiten als Bilder (pdf/<fach>/seite_NN.webp, Seitenplan seiten.json). Tippen auf eine Seite vergrößert sie.
   Zurückwischen schließt das Fenster (eigener Verlaufseintrag). Kapitelseite: nur die Seiten dieses Kapitels und dessen PDF. */
var PDFA = {offen:false, plan:{}, lauf:0, schliesst:false};
function pdfName(nr){ return "Klausur-Checker_"+P.name.replace(/\s+/g,"-")+"_Formelsammlung"+(nr===null?"":"_Kapitel-"+nr)+".pdf"; }
function pdfAnsicht(nr){
  if(PDFA.offen) return;   /* Doppelklick: kein zweites Fenster, kein zweiter Verlaufseintrag (Codex-Befund 20.12.) */
  var f=F, datei = nr===null ? "formelsammlung.pdf" : "kapitel_"+nr+".pdf";
  var v=$("pdfAnsicht"); if(!v){ v=document.createElement("div"); v.id="pdfAnsicht"; v.setAttribute("role","dialog"); v.setAttribute("aria-modal","true"); document.body.appendChild(v); }
  v.setAttribute("aria-label", nr===null ? "Formelsammlung als PDF" : "Kapitel "+nr+" als PDF");
  v.innerHTML='<div class="pa-kopf"><button class="pa-zu" id="paZu" aria-label="Schließen">'+ic("x",22,2.4)+'</button><div class="pa-titel"><b>'+(nr===null?"Formelsammlung":"Kapitel "+nr)+'</b><small>'+esc(P.name)+' · PDF</small></div>'+
    '<button class="pa-teilen" id="paTeilen" aria-label="PDF sichern oder drucken">'+ic("druck",17)+' PDF sichern</button></div><div class="pa-seiten" id="paSeiten"><p class="leise" style="text-align:center;margin-top:40px">Seiten werden geladen …</p></div>';
  var lauf=++PDFA.lauf;   /* je Öffnung eine Nummer: späte Antworten einer früheren Öffnung ändern nichts (Codex-Befund R2) */
  v.classList.add("an"); document.body.classList.add("pa-offen"); PDFA.offen=true; PDFA.schliesst=false; PDFA.oeffner=document.activeElement; PDFA.seit=Date.now();
  /* Hintergrund sperren: Tab und Klicks erreichen nur noch das PDF-Fenster (Codex-Befund 20.12.). */
  PDFA.gesperrt=[].filter.call(document.body.children, function(el){ return el!==v && !el.inert && el.tagName!=="SCRIPT"; });
  PDFA.gesperrt.forEach(function(el){ el.inert=true; });
  try { history.pushState({kcPdf:1}, ""); } catch(e){}
  $("paZu").onclick=pdfZu; $("paZu").focus({preventScroll:true});
  $("paTeilen").onclick=function(){ if(Date.now()-PDFA.seit<500) return; pdfTeilen("pdf/"+f+"/"+datei, pdfName(nr)); };   /* zweiter Klick eines Doppelklicks startet keinen Download */
  var zeigen=function(plan){
    if(!PDFA.offen || PDFA.lauf!==lauf) return;
    var von=1, bis=plan.seiten; if(nr!==null && plan.kapitel[nr]){ von=plan.kapitel[nr][0]; bis=plan.kapitel[nr][1]; }
    var h=""; for(var i=von;i<=bis;i++) h+='<button class="pa-seite" aria-label="Seite '+(i-von+1)+' vergrößern"><img src="pdf/'+f+'/seite_'+String(i).padStart(2,"0")+'.webp" alt="Seite '+(i-von+1)+' von '+(bis-von+1)+'" loading="'+(i-von<2?"eager":"lazy")+'" width="1240" height="1754"></button>';
    var sp=$("paSeiten"); if(!sp) return; sp.innerHTML=h+'<p class="leise pa-hinweis">Tipp auf eine Seite, um sie zu vergrößern.</p>';
    sp.querySelectorAll(".pa-seite").forEach(function(b){ b.onclick=function(){ b.classList.toggle("gross"); }; });
  };
  /* Ohne Seitenplan (offline beim ersten Mal, Netz hängt): nach 8 s Hinweis statt endlosem „wird geladen“; kommt der Plan später, ersetzt er den Hinweis. */
  var hinweis=function(){ if(!PDFA.offen || PDFA.lauf!==lauf) return; var sp=$("paSeiten"); if(sp && !sp.querySelector(".pa-seite")) sp.innerHTML='<p class="leise" style="text-align:center;margin-top:40px">Die Vorschau lädt gerade nicht. Mit „PDF sichern“ bekommst du die PDF trotzdem.</p>'; };
  if(PDFA.plan[f]) zeigen(PDFA.plan[f]);
  else { var uhr=setTimeout(hinweis, 8000);
    fetch("pdf/"+f+"/seiten.json").then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(p){ clearTimeout(uhr); PDFA.plan[f]=p; zeigen(p); })
      .catch(function(){ clearTimeout(uhr); hinweis(); }); }
}
function pdfZu(){ if(!PDFA.offen || PDFA.schliesst) return;   /* zweites X/Esc vor dem popstate: kein zweiter Schritt zurück (Codex-Befund R2) */
  try { if(history.state && history.state.kcPdf){ PDFA.schliesst=true; history.back(); return; } } catch(e){} pdfSchliessen(); }
function pdfSchliessen(){ PDFA.offen=false; PDFA.schliesst=false; PDFA.lauf++; (PDFA.gesperrt||[]).forEach(function(el){ el.inert=false; }); PDFA.gesperrt=[];
  var v=$("pdfAnsicht"); if(v){ v.classList.remove("an"); v.innerHTML=""; } document.body.classList.remove("pa-offen");
  var b=(PDFA.oeffner && document.contains(PDFA.oeffner)) ? PDFA.oeffner : $("fsPdf"); if(b && b.focus) b.focus({preventScroll:true}); }
window.addEventListener("popstate", function(){ if(PDFA.offen) pdfSchliessen(); });
document.addEventListener("keydown", function(e){ if(e.key==="Escape" && PDFA.offen) pdfZu(); });
function pdfTeilen(url, name){
  /* iPhone/Android: Teilen-Menü mit der Datei (In Dateien sichern, Drucken, Mail …). Sonst: Herunterladen. */
  var laden=function(){ var a=document.createElement("a"); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); };
  if(!navigator.canShare || !window.File){ laden(); return; }
  fetch(url).then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(b){
    var fi=new File([b], name, {type:"application/pdf"});
    if(navigator.canShare({files:[fi]})) return navigator.share({files:[fi], title:name.replace(/_/g," ").replace(/\.pdf$/,"")}).catch(function(e){ if(!e || e.name!=="AbortError") laden(); });
    laden();
  }).catch(laden);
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
  if(hasKomplett()) h+='<a class="k3 karte-zeile" id="nfFeedback" href="https://wa.me/'+KONTAKT.wa+'?text='+encodeURIComponent("Feedback zur Vorbereitung ("+P.kuerzel+")")+'" target="_blank" rel="noopener" style="padding:16px 18px;margin-top:18px;text-decoration:none;color:inherit">'+
        '<span class="hd-symb" style="width:40px;height:40px;border-radius:12px;background:var(--richtigBg)">'+ic("blase",21)+'</span><span class="t"><b style="font-size:15px">10 € für dein Feedback</b><span class="leise" style="display:block;font-size:13px;margin-top:2px">Für Komplettpaket-Kunden</span></span><span class="leise">'+ic("pfeil",20)+'</span></a>';
  return h;
}
/* Ohne Termin (Bewertung A7, 19.12.2026): statt „Klausur geschafft“ die Frage nach dem eigenen Termin */
function terminKarte(){
  return '<div class="glas" style="padding:20px 18px"><span class="nf-symb">'+ic("kalender",24,2.2)+'</span><h2 class="kopf2">Wann schreibst du die Klausur?</h2>'+
    '<p class="unter" style="margin:0 0 16px">Der offizielle Termin steht noch nicht fest. Trag deinen Termin ein, dann verteilt der Plan die '+P.kapitel.length+' Kapitel rückwärts bis dahin.</p>'+
    '<button class="pill haupt" data-termin>Klausurtermin eintragen '+ic("pfeil",20,2.2)+'</button></div>';
}
function notfallBinden(d){
  d.querySelectorAll("[data-termin]").forEach(function(b){ b.onclick=terminBlatt; });
  d.querySelectorAll("[data-fach]").forEach(function(b){ b.onclick=function(){ var f=b.dataset.fach;
    if(APP.faecher.indexOf(f)<0){ APP.faecher.push(f); appSichern(); }
    fachAktivieren(f).then(function(){ openLesson(P.gratis.length ? P.gratis[0] : P.kapitel[0].n); }).catch(fehler); }; });
}

/* ================= Wiederholen ================= */
/* Runde 3 A (Simon 19.12.2026): eine Frage je schwachem Thema als Karte im Stapel. Richtig: grün, fliegt nach links,
   das Thema verlässt Wiederholen. Falsch: wackelt, zeigt die Lösung, fliegt nach rechts, das Thema bleibt. */
var WDH = null;
/* Wiederholen im Abstand (Bewertung 19.12.2026, Kriterium A4): Ein schwaches Thema muss dreimal sitzen —
   sofort, nach 2 Tagen und nach 6 Tagen. Erst dann ist es raus. Jede Runde kommt eine andere Frage zum Thema.
   Die Stufen liegen auf dem Gerät (ST.stufe), die Themen selbst im Konto (ST.weak). */
/* Angepasst an die Leistung (Bewertung A4): Wer ein Thema in Wiederholen schon einmal falsch hatte, bekommt kürzere
   Abstände und eine Runde mehr (0/1/3/7 Tage). Ein Eintrag, der älter ist als der letzte Selbsttest des Kapitels (quiz.zeit), zählt nicht. */
var WDH_ABSTAND = [0, 2, 6], WDH_ABSTAND_SCHWER = [0, 1, 3, 7];
/* Simon 20.12.2026 (Stift f-wdh): Kein Thema wird erst nach der Klausur wieder fällig. Läge der nächste Abstand hinter dem
   Vorabend der Klausur (18 Uhr), kommt das Thema am Vorabend dran. Ist die Klausur schon morgen früh oder heute, bleibt der Abstand. */
function wdhFaellig(regulaer){
  var tag = ZT && ZT.klausurTag; if(!tag) return regulaer;
  var vorabend = new Date(tag+"T00:00").getTime() - 6*36e5, jetzt = Date.now();
  return (vorabend > jetzt + 4*36e5 && regulaer > vorabend) ? vorabend : regulaer;
}
function wdhPlan(st){ return st.x ? WDH_ABSTAND_SCHWER : WDH_ABSTAND; }
function wdhStufe(n, sub){ var st=ST.stufe[n+"|"+sub], tz=ST.quiz[n] && ST.quiz[n].zeit || 0; return st && (st.t||0) >= tz ? st : {s:0, f:0, x:0}; }
function wdhAlle(){
  var k=[];
  P.kapitel.forEach(function(kap){ var n=kap.n, bank=P.quiz[n]; (ST.weak[n]||[]).forEach(function(sub){
    if(!bank) return;
    var qs=bank.questions.filter(function(q){ return q.subtopic===sub; }); if(!qs.length) return;
    var st=wdhStufe(n, sub), q=qs[st.s % qs.length];
    k.push({n:n, sub:sub, q:q, faellig:st.f}); }); });
  return k;
}
function wdhKarten(){ var jetzt=Date.now(); return wdhAlle().filter(function(x){ return x.faellig<=jetzt; }); }
function wdhNaechste(){ var jetzt=Date.now(), z=wdhAlle().map(function(x){ return x.faellig; }).filter(function(f){ return f>jetzt; }); return z.length ? Math.min.apply(null, z) : null; }
function wdhTag(ts){ var d=new Date(ts), h=new Date(); h.setHours(0,0,0,0); var t=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-h)/864e5);
  return t<=1 ? "morgen" : t===2 ? "übermorgen" : "in "+t+" Tagen"; }
RENDER.wdh = function(){
  if(!WDH || WDH.fach!==F || WDH.fertig) WDH = {fach:F, karten:wdhKarten(), i:0, richtig:0, erg:[]};
  wdhZeichnen();
};
function wdhZeichnen(){
  var kug='<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>', h=kug+'<h1 class="satz" style="font-size:30px;margin-bottom:6px">Wiederholen</h1>';
  var K=WDH.karten, N=K.length;
  if(!N){
    var quiz=Object.keys(ST.quiz).length, nx=wdhNaechste();
    h+='<div class="glas" style="padding:18px;margin-top:14px"><b>'+(nx?"Für heute ist alles wiederholt.":quiz?"Alles sitzt.":"Noch nichts zu wiederholen.")+'</b><p class="leise" style="margin-top:6px;font-size:14px;line-height:1.5">'+
       (nx?"Das nächste Thema kommt "+wdhTag(nx)+" zur Probe wieder. So bleibt es bis zur Klausur im Kopf.":quiz?"Aus deinen Selbsttests wartet gerade kein Thema.":"Nach jedem Selbsttest landen die Themen hier, die noch nicht sitzen.")+'</p></div>';
    $("s-wdh").innerHTML=h; return;
  }
  if(WDH.i>=N){
    var rest=wdhKarten().length; WDH.fertig=true;
    h+='<div class="glas mitte" style="padding:24px 18px;margin-top:18px"><span class="nf-symb" style="margin:0 auto 12px">'+ic("haken",26,2.6)+'</span><h2 class="kopf2">'+WDH.richtig+' von '+N+' sitzen jetzt.</h2>'+
       '<p class="unter" style="margin:0 0 16px">'+(rest?(rest===1?"Ein Thema bleibt":rest+" Themen bleiben")+" für heute in Wiederholen.":"Für heute ist nichts mehr offen.")+
       (WDH.richtig?' Was gerade saß, kommt in ein paar Tagen noch einmal zur Probe. Erst wenn es dann wieder sitzt, ist es raus.':'')+'</p>'+
       (rest?'<button class="pill haupt" id="wdhNochmal">Noch einmal ('+rest+') '+ic("pfeil",20,2.2)+'</button>':'<button class="pill neben" id="wdhPfad">Zum Lernpfad</button>')+'</div>';
    $("s-wdh").innerHTML=h;
    var nm=$("wdhNochmal"); if(nm) nm.onclick=function(){ WDH=null; RENDER.wdh(); seiteZu(0); };
    var zp=$("wdhPfad"); if(zp) zp.onclick=function(){ zeige("pfad"); };
    return;
  }
  var kapitel={}; K.forEach(function(x){ kapitel[x.n]=1; }); var kn=Object.keys(kapitel);
  h+='<p class="unter">'+N+(N===1?" Thema":" Themen")+' aus '+(kn.length===1?'Kapitel '+kn[0]+' · '+lesson(+kn[0]).t:kn.length+' Kapiteln')+'</p>';
  /* Leiste (Simon 19.12.): beantwortete Karten grün = richtig, rot = falsch; die aktuelle Karte ist markiert, bis sie beantwortet ist */
  var segs=""; for(var i=0;i<N;i++) segs+='<i class="'+(i<WDH.i?(WDH.erg[i]===false?"falsch":"an"):(i===WDH.i?"jetzt":""))+'"></i>';
  h+='<div class="wkopf"><div class="seg s6" id="wdhSeg">'+segs+'</div><span>'+(WDH.i+1)+' / '+N+'</span></div>';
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
  WDH.erg[WDH.i]=ok; var sg=$("wdhSeg"); if(sg && sg.children[WDH.i]) sg.children[WDH.i].className=ok?"an":"falsch";
  if(q.type==="single") karte.querySelectorAll(".sa-opt").forEach(function(op,k){ op.disabled=true;
    if(q.options[k]===q.answer){ op.classList.add("richtig"); op.querySelector(".bu").innerHTML=ic("haken",15,3); op.querySelector(".lb").textContent="Richtig"; }
    else if(k===oi){ op.classList.add("falsch"); op.querySelector(".bu").innerHTML=ic("x",13,3); op.querySelector(".lb").textContent="Deine Antwort"; } });
  var weiter=function(seite){ karte.classList.add(seite); setTimeout(function(){ WDH.i++; wdhZeichnen(); }, STILL?0:450); };
  if(ok){
    WDH.richtig++;
    var st=wdhStufe(x.n, x.sub), neu=st.s+1, schl=x.n+"|"+x.sub, plan=wdhPlan(st);
    if(neu>=plan.length){ delete ST.stufe[schl]; ST.weak[x.n]=(ST.weak[x.n]||[]).filter(function(s){ return s!==x.sub; }); ST.weakZeit[x.n]=Date.now(); }
    else ST.stufe[schl]={s:neu, f:wdhFaellig(Date.now()+plan[neu]*864e5), x:st.x||0, t:Date.now()};
    save();
    karte.classList.add("ok"); karte.insertAdjacentHTML("afterbegin", '<span class="stempel">RICHTIG</span>');
    setTimeout(function(){ weiter("raus-links"); }, STILL?300:800);
  } else {
    var alt=wdhStufe(x.n, x.sub); ST.stufe[x.n+"|"+x.sub]={s:0, f:0, x:(alt.x||0)+1, t:Date.now()}; save();   /* falsch: wieder von vorn, ab jetzt kürzere Abstände */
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
  var an=KONTO.angemeldet(), unter = an ? (KONTO.texte ? KONTO.texte.profil : (hasKomplett()?"Komplettpaket":"Angemeldet")+" · Konto verwalten")
                                        : KONTO.ausfall ? "Anmeldung gerade nicht erreichbar" : "Fortschritt nur auf diesem Gerät · Anmelden";
  var ini = an ? initialen(KONTO.name ? KONTO.name() : "", KONTO.email()) : "";
  var h='<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i><button class="k3 konto" id="pKonto"><span class="ava'+(ini?" init":"")+'">'+(ini?esc(ini):ic("ich",20))+'</span><span style="flex:1"><b style="font-size:17px">'+(an?esc(KONTO.email()):"Ohne Konto")+'</b><span class="leise" style="display:block;font-size:13px;margin-top:3px">'+unter+'</span></span><span class="leise">'+ic("weiter",18)+'</span></button>';
  h+='<div class="titel-kl">Meine Fächer</div><div class="k3" style="overflow:hidden"><button class="zeile" id="pFaecher"><span style="flex:1"><b>'+APP.faecher.length+(APP.faecher.length===1?" Fach":" Fächer")+'</b><span style="display:flex;gap:4px;margin-top:8px">'+APP.faecher.map(function(f){ return kugel(f,28); }).join("")+'</span></span><span class="rechts">'+ic("weiter",18)+'</span></button>'+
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
    zeige("konto"); return;   /* Runde 4 P5 A: eigene Konto-Seite, Abmelden dort unten */
    blatt("Abmelden", '<p style="font-size:15px;line-height:1.5;margin-bottom:18px">Danach sind auf diesem Gerät wieder nur die Gratis-Kapitel frei. Dein Fortschritt bleibt auf diesem Gerät.</p><button class="pill haupt" id="abmJa">Abmelden</button>');
    $("abmJa").onclick=function(){ var b=$("abmJa"); knopfLaeuft(b, true, "Einen Moment …"); KONTO.abmelden().then(function(){ blattZu(); zeige("profil"); }); };
  };
  $("pFaecher").onclick=function(){ EB_BEARBEITEN=false; EB_HER="profil"; zeige("faecher"); };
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
/* ================= Konto (Runde 4 P5 A, Simon 19.12.2026): eigene Seite, Rechnungen nur hier, Abmelden + Löschen unten ================= */
RENDER.konto = function(){
  if(!KONTO.angemeldet()){ zeige("profil"); return; }
  var mail=KONTO.email(), name=KONTO.name ? KONTO.name() : "", ini=initialen(name, mail);
  var pakete=[]; FAECHER.forEach(function(f){
    if(KONTO.hat(f+"-komplett")){ pakete.push(KATALOG[f].name); return; }
    var n=0; for(var i=1;i<=30;i++) if(KONTO.hat(f+"-kap-"+i)) n++;
    if(n) pakete.push(KATALOG[f].name+" ("+n+(n===1?" Kapitel)":" Kapitel)"));
  });
  var h=unterKopf("kZ", "profil", "Konto")+
    '<div class="konto-kopf"><span class="ava gross init">'+esc(ini)+'</span>'+(name?'<b>'+esc(name)+'</b>':'')+'<span class="leise">'+esc(mail)+'</span></div>'+
    '<div class="titel-kl">Persönliche Daten</div><div class="k3" style="overflow:hidden">'+(name?'<div class="zeile"><b style="font-weight:500">Name</b><span class="rechts">'+esc(name)+'</span></div>':'')+
      '<div class="zeile"><b style="font-weight:500">E-Mail</b><span class="rechts" style="min-width:0;overflow:hidden;text-overflow:ellipsis">'+esc(mail)+'</span></div></div>'+
    '<div class="titel-kl">Sicherheit</div><div class="k3" style="overflow:hidden"><button class="zeile" id="kPw"><b style="font-weight:500">Passwort ändern</b><span class="rechts">'+ic("weiter",18)+'</span></button></div>'+
    '<div class="titel-kl">Käufe</div><div class="k3" style="overflow:hidden"><div class="zeile"><b style="font-weight:500">Meine Pakete</b><span class="rechts">'+(pakete.length?esc(pakete.join(", ")):"noch keins")+'</span></div>'+
      '<button class="zeile" id="kRechnung"><span style="color:var(--leise)">'+ic("beleg",20)+'</span><b style="font-weight:500">Rechnungen</b><span class="rechts">'+ic("weiter",18)+'</span></button></div>'+
    '<button class="pill neben" id="kAbm" style="margin-top:26px">Abmelden</button>'+
    '<button class="k-loeschen" id="kLoeschen">Konto löschen</button>';
  $("s-konto").innerHTML='<i class="p-bg a" aria-hidden="true"></i><i class="p-bg b" aria-hidden="true"></i>'+h;
  unterBinden("kZ", "profil");
  $("kRechnung").onclick=function(){ stufe2("Rechnungen"); };
  $("kPw").onclick=function(){
    blatt("Passwort ändern", '<form id="kpwForm" novalidate><input type="email" autocomplete="username" value="'+esc(mail)+'" hidden>'+
      '<label class="feld-l" for="kpwN">Neues Passwort</label><input class="feld" id="kpwN" type="password" autocomplete="new-password" minlength="6">'+
      '<label class="feld-l" for="kpwW">Passwort wiederholen</label><input class="feld" id="kpwW" type="password" autocomplete="new-password">'+
      '<p id="kpwFehler" class="feld-f" role="alert"></p><button class="pill haupt" id="kpwOk" type="submit">Passwort speichern</button></form>');
    var N=$("kpwN"), W=$("kpwW"), f=$("kpwFehler"), b=$("kpwOk");
    setTimeout(function(){ N.focus(); }, 50);
    $("kpwForm").onsubmit=function(ev){
      ev.preventDefault();
      if((N.value||"").length<6){ f.textContent="Bitte mindestens 6 Zeichen."; N.focus(); return; }
      if(N.value!==W.value){ f.textContent="Die beiden Passwörter stimmen nicht überein."; W.focus(); return; }
      knopfLaeuft(b, true, "Einen Moment …");
      KONTO.passwortSetzen(N.value).then(function(r){
        knopfLaeuft(b, false, "Passwort speichern");
        if(!r.ok){ f.textContent=r.fehler; return; }
        blatt("Passwort geändert", '<p style="font-size:15px;line-height:1.5">Ab jetzt meldest du dich mit dem neuen Passwort an.</p>');
      });
    };
  };
  $("kAbm").onclick=function(){
    blatt("Abmelden", '<p style="font-size:15px;line-height:1.5;margin-bottom:18px">Danach bist du ganz abgemeldet und siehst wieder den Willkommensbildschirm. Dein Lernfortschritt bleibt auf diesem Gerät.</p><button class="pill haupt" id="abmJa">Abmelden</button>');
    $("abmJa").onclick=function(){ var b=$("abmJa"); knopfLaeuft(b, true, "Einen Moment …"); KONTO.abmelden().then(abmeldenKomplett); };
  };
  /* Löschen läuft bis zum Server-Baustein über eine Anfrage an das Team (Simons Ja zum Baustein steht aus) */
  $("kLoeschen").onclick=function(){
    var mailto="mailto:"+KONTAKT.mail+"?subject="+encodeURIComponent("Konto löschen")+"&body="+encodeURIComponent("Bitte löscht mein Klausur-Checker-Konto ("+mail+") mit allen gespeicherten Lernständen.");
    blatt("Konto löschen", '<p style="font-size:15px;line-height:1.5;margin-bottom:12px">Wir löschen dein Konto und alle Lernstände, die im Konto gespeichert sind. Gekaufte Pakete sind danach nicht mehr nutzbar.</p>'+
      '<p class="leise" style="font-size:14px;line-height:1.5;margin-bottom:18px">Schick uns dafür die vorbereitete E-Mail. Wir bestätigen dir die Löschung per E-Mail.</p>'+
      '<a class="pill haupt" href="'+mailto+'" style="background:var(--falsch);color:#fff;text-decoration:none;justify-content:center">Löschung anfragen</a>');
  };
};
RENDER.recht = function(o){
  if(!o.teil) return;
  var rt=(/<h1>([^<]*)<\/h1>/.exec(KC_RECHT[o.teil]||"")||[])[1]||"Rechtliches";
  $("s-recht").innerHTML=unterKopf("rZ", "profil", rt)+'<div class="kc-inhalt" id="rInhalt">'+(KC_RECHT[o.teil]||"")+'</div>';
  unterBinden("rZ", "profil");
  $("rInhalt").querySelectorAll(".scr-h,[data-tab]").forEach(function(x){ if(x.classList.contains("scr-h")) x.remove(); });
};

/* ================= Hilfe (HC): Übergabe an WhatsApp und E-Mail ================= */
/* Runde 4 P6 A (Simon 19.12.2026): Hilfe antwortet zuerst aus einem festen Katalog (nur belegte App-Fakten),
   sonst Übergabe ans Team mit der Frage. Verlauf bleibt auf diesem Gerät (Speicher "hilfe-v1"). Keine KI, keine Fachfragen. */
var HC_KATALOG = [
  {w:["passwort","kennwort","login vergessen"], a:'<b>Passwort ändern:</b> Angemeldet tippst du im Profil oben auf dein Konto, dann auf „Passwort ändern“.<br><b>Passwort vergessen:</b> Beim Anmelden auf „Passwort vergessen?“ tippen. Du bekommst eine E-Mail mit einem Link.'},
  {w:["preis","kosten","kostet","kaufen","bezahl","komplettpaket","bundle","paket","euro","€"], nurKauf:true, a:'<b>Komplettpaket: '+PREIS.paket+'</b> – alle Kapitel in der App, das Workbook mit allen Handouts per E-Mail und die Live-Q&amp;A gratis dazu.<br><b>Kapitel-Bundle: '+PREIS.bundle+'</b> – Lektion und Handout-PDF für ein Kapitel.', knopf:["Pakete ansehen","kauf"]},
  {w:["freischalt","gekauft","kauf-mail","start-passwort","startpasswort","nicht frei","gesperrt"], paar:[["schalt"," frei"],["kapitel","kaufen"]], a:'Melde dich mit der E-Mail-Adresse aus deinem Kauf an: Profil → oben antippen → Anmelden. Das Start-Passwort steht in deiner Kauf-Mail. Danach sind deine Kapitel frei.'},
  {w:["fortschritt","gerät","handy","laptop","synchron","verloren"], a:'Ohne Konto bleibt dein Fortschritt nur auf diesem Gerät. Wenn du angemeldet bist, speichert dein Konto erledigte Kapitel, Selbsttest-Ergebnisse und schwache Themen. Die findest du auf jedem Gerät wieder, auf dem du dich anmeldest, ebenso die Stelle in der Lektion und deinen Wiederholen-Stand. Nur ein selbst eingetragener Klausurtermin bleibt auf dem Gerät.'},
  {w:["fach hinzu","anderes fach","neues fach","fächer"], paar:[[" fach","entfern"],[" fach","lösch"],[" fach","weg"],[" fach","raus"],["fächer","entfern"],["fächer","lösch"]], a:'<b>Fach entfernen:</b> Profil → unter „Meine Fächer“ die Fächerzeile antippen → „Bearbeiten“, dann beim Fach auf das Minus tippen.<br><b>Fach dazunehmen:</b> Profil → „Fach hinzufügen“. Zwischen deinen Fächern wechselst du oben auf der Startseite mit „Fach“.'},
  {w:["formelsammlung","formel","pdf","drucken","ausdruck"], werkzeug:"spick", a:'Klausur → Formelsammlung. Oben rechts lädst du sie als PDF, entweder die ganze Sammlung oder nur das geöffnete Kapitel.'},
  {w:["abmeld","mich ab","ausloggen","logout","lösch:4"], a:'<b>Fortschritt löschen:</b> ganz unten im Profil, „Fortschritt auf diesem Gerät löschen“.<br><b>Abmelden oder Konto löschen:</b> Angemeldet tippst du im Profil oben auf dein Konto. Ganz unten stehen „Abmelden“ und „Konto löschen“.'},
  {w:["lernplan","plan bis","wie viel pro tag","zeitplan"], werkzeug:"plan", a:function(){ return 'Klausur → „'+WERKZEUG.plan[0]+'“. '+WERKZEUG.plan[1].replace(/^Rechnet/,"Er rechnet")+'.'; }},
  {w:["dunkel","hell","dark","nachtmodus","farbe"], a:'Profil → Darstellung: Hell, Dunkel oder wie am Gerät eingestellt.'},
  {w:["rechnung","beleg","quittung"], a:'Rechnungen kommen später in dein Konto (Profil, oben auf dein Konto tippen). Bis dahin schreib uns kurz, dann helfen wir dir weiter.', team:true},
  {w:["simulator","probeklausur","modus","marathon"], werkzeug:"simulator", a:function(){ var m=SIM_MODI, v=[m.kurz,m.klausur,m.marathon].map(function(x){ return x.label+' ('+x.n+' Fragen, '+x.min+' Min)'; });
     return 'Klausur → '+WERKZEUG.simulator[0]+'. Ohne Komplettpaket läuft eine Demo mit '+m.demo.n+' Fragen. Mit Komplettpaket gibt es '+v.slice(0,-1).join(", ")+' und '+v[v.length-1]+'.'; }}
];
function hcAntwort(f){
  var t=f.toLowerCase(), best=null, bp=0;
  HC_KATALOG.forEach(function(k, i){
    if(k.werkzeug && !(P && P.werkzeuge && P.werkzeuge[k.werkzeug])) return;          /* Fach ohne dieses Werkzeug (z. B. OMIK) */
    if(k.nurKauf && !(P && P.kauflinks && !P.konto_schaltet_alles_frei)) return;     /* Fach ohne Kauf: keine Preise nennen */
    var p=0; k.w.forEach(function(w){ var x=w.split(":"), g=+(x[1]||1); if(t.indexOf(x[0])>=0) p+=x[0].length*g; });
    (k.paar||[]).forEach(function(pr){ if(pr.every(function(w){ return t.indexOf(w)>=0; })) p+=40; });   /* Objekt + Verb schlägt Einzelwort */
    if(p>bp){ bp=p; best=i; } });
  return best;
}
/* Simon 20.12.: „Was ist der Inhalt von Kapitel 4?“ bekam keine Antwort. Ohne KI, nur aus den Daten des Fachs:
   Titel, Themen und Leitsatz des Kapitels. Die Antwort wird beim Fragen festgehalten (gilt fürs Fach von damals). */
function hcKapitel(f){
  var t=f.toLowerCase(); if(!P || !P.kapitel) return null;
  var m=t.match(/kap(?:itel|\.)?\s*(\d{1,2})\b/), n=m ? +m[1] : null;
  if(n===null){
    if(!/kapitel/.test(t) || !/(welche|alle|übersicht|liste|wie viele|was gibt|gibt es)/.test(t)) return null;
    return {a:'<b>'+esc(P.name)+'</b> hat '+P.kapitel.length+' Kapitel:<br>'+P.kapitel.map(function(k){ return k.n+' · '+k.t; }).join('<br>')};
  }
  var k=lesson(n);
  if(!k) return {a:esc(P.name)+' hat die Kapitel 1 bis '+P.kapitel.length+'. Ein Kapitel '+n+' gibt es hier nicht.'};
  var th=(P.themen||{})[n]||[], ls=(P.leitsaetze||[])[n-1];
  return {kap:n, a:'<b>Kapitel '+n+' · '+k.t+'</b>'+(k.s?'<br>'+esc(k.s):'')+
    (th.length?'<br><br><b>Themen:</b> '+th.map(esc).join(' · '):'')+(ls?'<br><br><i>'+esc(ls)+'</i>':'')};
}
/* Suche in der App (Simon 20.12.2026: „was ohne KI machbar wäre … dass man da hinlotst … Verlinkung zur richtigen Formel oder Textstelle“).
   Durchsucht nur, was in der App steht: Formelsammlung und die Schritte der Lektionen. Kurze Treffer (Formel) stehen direkt in der Antwort,
   dazu ein Knopf zur Stelle. Gewichtung: seltene Wörter zählen mehr; ein Treffer muss mindestens die Hälfte der Fragewörter enthalten, die es in der App gibt. */
var HS = {fach:null, docs:null};
var HS_STOP = " aber alle allem also auch auf aus bei bin bis bitte das dass dem den der des die dies diese diesem dieser doch dort du durch ein eine einem einen einer eines er es für gibt gib habe hat hier ich ihr im in ist ja kann kannst man mir mich mit muss musst nach nicht noch nur oder schon sich sie sind so über um und uns von vor was wann warum welche welcher welches welchen wenn wer werde wie wieso wird wo zu zum zur erklär erkläre erklären erklärt bedeutet heißt heisst meint genau mal formel formeln kapitel steht stehen finde finden zeig zeige berechne berechnen rechne rechnen bekomme brauche lautet geht funktioniert nehme nehmen benutze verwende verwenden gilt sagt wetter morgen heute ";
function hsWoerter(t){ return String(t||"").toLowerCase().replace(/[^a-zäöüß0-9²]+/g," ").split(" ").filter(Boolean); }
function hsStamm(w){ var k=w.replace(/(ungen|ung|en|er|es|e|n|s)$/,""); return k.length>=5 ? k : w; }   /* nie kürzer als 5 Zeichen: „morgen“ darf nicht „De Morgan“ treffen */
function hsTrifft(arr, t){ for(var i=0;i<arr.length;i++){ var w=arr[i]; if(t.length>=5 ? w.indexOf(t)>=0 : w.indexOf(t)===0) return true; } return false; }
function hsIndex(){
  if(HS.fach===F && HS.docs) return HS.docs;
  var docs=[];
  if(P.werkzeuge && P.werkzeuge.spick) formelnLesen().forEach(function(k, ki){ k.formeln.forEach(function(f, fi){ var n=txt(f.name);
    docs.push({art:"f", ki:ki, fi:fi, kap:k.nr, nr:k.nr+"."+(fi+1), titel:n, formel:f.formel, kopf:hsWoerter(n), text:hsWoerter(n+" "+txt(f.formel)+" "+txt(f.hinweis))}); }); });
  (P.kapitel||[]).forEach(function(k){ var tpl=$("lesson-"+k.n); if(!tpl) return;
    tpl.content.querySelectorAll(".lstep").forEach(function(st, i){ var h=st.querySelector("h2,h3"), ht=h ? h.textContent.replace(/\s+/g," ").trim() : "", roh=(st.textContent||"").replace(/\s+/g," ").trim();
      docs.push({art:"l", kap:k.n, schritt:i+1, titel:ht, kopf:hsWoerter(ht), text:hsWoerter(roh), roh:roh}); }); });
  HS.fach=F; HS.docs=docs; return docs;
}
/* Organisatorisches (Termine, Fristen, Anmeldung, Noten) gehört ans Team, nicht in die Stoffsuche: „Kann ich die Klausur verschieben?“ traf sonst den Verschiebungssatz (Gesamtprüfung 20.12.2026) */
var HS_ORGA = /(\bverschieb(en|e|t)\b|verschoben|\btermin|\bfrist|anmeld|abmeld|rücktritt|ruecktritt|krank|attest|prüfungsamt|pruefungsamt|dozent|professor|\bnoten?\b|bestanden|durchgefallen|zulassung|raum\b|uhrzeit)/i;
function hcSuche(frage){
  if(!P || HS_ORGA.test(frage)) return null;
  var q=[]; hsWoerter(frage).forEach(function(w){ if(HS_STOP.indexOf(" "+w+" ")>=0) return; w=hsStamm(w); if((w.length>=4 || (w.length>=2 && /\d/.test(w))) && q.indexOf(w)<0) q.push(w); });
  if(!q.length) return null;
  var docs=hsIndex(), N=docs.length||1, idf={};
  q.forEach(function(t){ var n=0; docs.forEach(function(d){ if(hsTrifft(d.text, t)) n++; }); idf[t]= n ? Math.log(1+N/n) : 0; });
  var da=q.filter(function(t){ return idf[t]>0; }).sort(function(a,b){ return idf[b]-idf[a]; }), mind=Math.max(1, Math.ceil(q.length/2));
  if(da.length<mind) return null;   /* die meisten Fragewörter kommen in der App nicht vor: keine Stoff-Frage */
  var tr=docs.map(function(d){ var sc=0, m=0, sp=null;
    da.forEach(function(t){ if(hsTrifft(d.text, t)){ m++; if(!sp) sp=t; sc+=idf[t]*(hsTrifft(d.kopf, t)?2:1); } });
    return m>=mind ? {d:d, s:d.art==="f" ? sc*1.3 : sc, sp:sp} : null; })
    .filter(Boolean).sort(function(a,b){ return b.s-a.s; });
  if(!tr.length) return null;
  var best=tr[0].s, fo=tr.filter(function(x){ return x.d.art==="f" && x.s>=best*0.6; })[0],
      le=tr.filter(function(x){ return x.d.art==="l" && x.s>=best*0.5; }).slice(0, fo ? 1 : 2);
  var a='<b>Das steht dazu in der App:</b>', links=[];
  if(fo){ a+='<div class="hc-formel"><span class="cap">Formel '+fo.d.nr+'</span><b>'+esc(fo.d.titel)+'</b><div class="f">'+fo.d.formel+'</div></div>'; links.push({art:"f", ki:fo.d.ki, fi:fo.d.fi, kap:fo.d.kap, nr:fo.d.nr}); }
  le.forEach(function(x){ var r=x.d.roh.replace(/^(Kapitel \d+ · Einstieg|Abschnitt \d+ von \d+)\s*/,""); if(x.d.titel && r.indexOf(x.d.titel)===0) r=r.slice(x.d.titel.length).trim(); var lo=r.toLowerCase(), i=Math.max(0, lo.indexOf(x.sp)), von=Math.max(0, i-70); if(von>0){ var lz=r.indexOf(" ", von); if(lz>0 && lz<i) von=lz+1; } var aus=r.slice(von, von+190); if(von+190<r.length) aus=aus.replace(/\s+\S*$/,"");
    a+='<div class="hc-stelle"><span class="cap">Kapitel '+x.d.kap+(x.d.titel?' · '+esc(x.d.titel):'')+'</span><p>'+(von>0?'… ':'')+esc(aus)+(von+190<r.length?' …':'')+'</p></div>';
    links.push({art:"l", kap:x.d.kap, schritt:x.d.schritt}); });
  return {a:a, links:links};
}
function hcLinkKnopf(l){
  if(l.art==="f") return 'Formel '+l.nr+' öffnen';
  return unlocked(l.kap) ? 'Stelle in Kapitel '+l.kap+' öffnen' : 'Kapitel '+l.kap+' freischalten';
}
function hcLinkOeffnen(l){
  if(l.art==="l"){ openLesson(l.kap, {schritt:l.schritt}); return; }
  werkzeugOeffnen("spick"); if(!FS || FS.fach!==F) return;
  FS.an=l.ki; formelnZeichnen(); seiteZu(0);
  var el=FS.box.querySelectorAll(".formel")[l.fi]; if(!el) return;
  el.scrollIntoView({block:"center", behavior:STILL?"auto":"smooth"}); el.classList.add("hc-ziel"); setTimeout(function(){ el.classList.remove("hc-ziel"); }, 2400);
}
function hcTeam(v){
  return '<div class="hc-knoepfe" style="margin-top:10px"><a href="mailto:'+KONTAKT.mail+'?subject='+encodeURIComponent("Frage zum Klausur-Checker"+(P?" ("+P.kuerzel+")":""))+'&body='+encodeURIComponent(v)+'">'+ic("mail",16)+' E-Mail</a><a href="https://wa.me/'+KONTAKT.wa+'?text='+encodeURIComponent(v)+'" target="_blank" rel="noopener">'+ic("blase",16)+' WhatsApp</a></div>';
}
function hcBlasen(e, i){
  var h='<div class="blase ich">'+esc(e.f)+'</div>';
  if(e.a && e.links) return h+'<div class="blase sie"><span class="hc-von">Klausur-Checker</span>'+e.a+(e.fach===F ? '<div class="hc-links">'+e.links.map(function(l, j){ return '<button class="pill neben hc-link" data-i="'+i+'" data-l="'+j+'" style="height:40px;font-size:14px">'+hcLinkKnopf(l)+'</button>'; }).join("")+'</div>' : '')+
    '<p class="hc-frage">Nicht das Richtige? <button data-hilf="nein" data-i="'+i+'">Team fragen</button></p>'+(e.hilf==="nein" ? hcTeam(e.f) : '')+'</div>';
  if(e.a) return h+'<div class="blase sie"><span class="hc-von">Klausur-Checker</span>'+e.a+(e.kap&&e.fach===F?'<div style="margin-top:10px"><button class="pill neben hc-kap" data-kap="'+e.kap+'" style="height:40px;font-size:14px">Kapitel '+e.kap+' öffnen</button></div>':'')+'</div>';
  if(e.k===null || e.k===undefined) return h+'<div class="blase sie"><span class="hc-von">Klausur-Checker</span>Dazu habe ich keine sichere Antwort. Schick deine Frage direkt an unser Team, wir antworten dir persönlich.'+hcTeam(e.f)+'</div>';
  var k=HC_KATALOG[e.k];
  h+='<div class="blase sie"><span class="hc-von">Klausur-Checker</span>'+(typeof k.a==="function"?k.a():k.a)+(k.knopf?'<div style="margin-top:10px"><button class="pill neben hc-kauf" style="height:40px;font-size:14px">'+k.knopf[0]+'</button></div>':'')+(k.team?hcTeam(e.f):'');
  if(!k.team) h+= e.hilf==="ja" ? '<p class="hc-frage">Danke für die Rückmeldung.</p>' : e.hilf==="nein" ? '<p class="hc-frage">Dann frag unser Team:</p>'+hcTeam(e.f)
     : '<p class="hc-frage">Hat dir das geholfen? <button data-hilf="ja" data-i="'+i+'">Ja</button> <button data-hilf="nein" data-i="'+i+'">Nein, Team fragen</button></p>';
  return h+'</div>';
}
function hcZeichnen(){
  var V=Speicher.lesen("hilfe-v1", []), vl=$("hcVerlauf"); if(!vl) return;
  vl.innerHTML = V.length ? '<p class="hc-trenner">Dein Verlauf · gespeichert auf diesem Gerät</p>'+V.map(hcBlasen).join("") : '';
  vl.querySelectorAll("[data-hilf]").forEach(function(b){ b.onclick=function(){ var V2=Speicher.lesen("hilfe-v1", []); V2[+b.dataset.i].hilf=b.dataset.hilf; Speicher.schreiben("hilfe-v1", V2); hcZeichnen(); }; });
  vl.querySelectorAll(".hc-kauf").forEach(function(b){ b.onclick=function(){ kaufBlatt(null); }; });
  vl.querySelectorAll(".hc-link").forEach(function(b){ b.onclick=function(){ var e=V[+b.dataset.i], l=e && e.links && e.links[+b.dataset.l]; if(l) hcLinkOeffnen(l); }; });
  vl.querySelectorAll(".hc-kap").forEach(function(b){ b.onclick=function(){ var n=+b.dataset.kap; if(unlocked(n)) openLesson(n, {schritt: ST.done[n] ? 1 : (ST.schritt[n]||1)}); else kaufBlatt("Kapitel "+n); }; });
}
RENDER.hilfe = function(){
  var h=unterKopf("hZ", "profil", "Hilfe und Kontakt")+
    '<div class="hc-knoepfe"><a href="mailto:'+KONTAKT.mail+'?subject='+encodeURIComponent("Frage zum Klausur-Checker ("+(P?P.kuerzel:"")+")")+'">'+ic("mail",18)+' E-Mail</a><a href="https://wa.me/'+KONTAKT.wa+'" target="_blank" rel="noopener">'+ic("blase",18)+' WhatsApp</a></div>'+
    '<p class="leise" style="text-align:center;font-size:12.5px;line-height:1.45;margin:12px 10px 18px">Frag hier: Zu Bedienung, Konto und Preisen antwortet die App sofort. Bei Fragen zum Stoff zeigt sie dir die passende Formel oder Stelle in den Lektionen. Alles andere geht mit einem Tipp an unser Team.</p><div id="hcVerlauf"></div>';
  $("s-hilfe").innerHTML=h; unterBinden("hZ", "profil");
  hcZeichnen();
};
/* Bewertung B5 R4: echte Höhe der Frage-Eingabe für den unteren Abstand der Hilfe */
(function(){ var e=$("hcEingabe"); if(!e || !window.ResizeObserver) return;
  new ResizeObserver(function(){ if(e.offsetHeight) root.style.setProperty("--eingabe-h", e.offsetHeight+"px"); }).observe(e); })();
$("hcEingabe").addEventListener("submit", function(e){
  e.preventDefault(); var v=$("hcText").value.trim(); if(!v) return;
  var V=Speicher.lesen("hilfe-v1", []); /* Kapitelfrage nur, wenn sie nach dem Inhalt fragt oder der Katalog nichts weiß („Wie schalte ich Kapitel 5 frei?“ bleibt eine Katalogfrage) */
  var hk=hcKapitel(v), kat=hcAntwort(v);
  /* Bedienungsfragen (Freischalten, Kaufen, Anmelden …) gehen an den Katalog, auch wenn ein Inhaltswort dabei ist (Codex-Befund 20.12.). */
  if(hk && kat!==null && (/(frei|kauf|gesperrt|öffn|oeffn|zugang|passwort|anmeld|login|preis|kosten|bezahl)/i.test(v) || !/(inhalt|worum|was ist|was kommt|thema|themen|lerne|behandelt|drin|geht es|übersicht)/i.test(v))) hk=null;
  var hs = (!hk && kat===null) ? hcSuche(v) : null;
  V.push(hk ? {f:v.slice(0,500), a:hk.a, kap:hk.kap||null, fach:F, z:Date.now()} : hs ? {f:v.slice(0,500), a:hs.a, links:hs.links, fach:F, z:Date.now()} : {f:v.slice(0,500), k:kat, z:Date.now()}); if(V.length>30) V=V.slice(-30);
  Speicher.schreiben("hilfe-v1", V); $("hcText").value=""; hcZeichnen();
  var l=$("hcVerlauf").lastElementChild; if(l) l.scrollIntoView({block:"end", behavior:STILL?"auto":"smooth"});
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
      /* Nach bewusstem Abmelden zählt vorhandener Lernstand nicht als „schon eingerichtet“ (Codex 20.12.2026: sonst stand man nach dem
         Neuladen wieder im Start statt im Willkommensbildschirm). Wer wieder angemeldet ist, kommt wie bisher direkt hinein. */
      if(mit.length){ APP.faecher = mit; APP.eingerichtet = true; }
      else if((bekannt && !APP.abgemeldet) || KONTO.angemeldet()) APP.eingerichtet = true;
      if(APP.eingerichtet) delete APP.abgemeldet;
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
  /* Bewertung D3 R4: Werkzeuge nach dem Start in einer ruhigen Sekunde vorladen (nicht auf dem Startweg) */
  setTimeout(function(){ (window.requestIdleCallback || function(f){ f(); })(function(){ werkzeugeLaden().catch(function(){}); }); }, 2500);
}
/* Fehler beim Laden (Bewertung D7, 19.12.2026): kein technischer Text, sondern was los ist und was man tun kann */
function fehler(e){ console.error(e);
  var offline = navigator.onLine===false;
  var alt=document.getElementById("ladeFehler"); if(alt) alt.remove();
  document.querySelector(".app").insertAdjacentHTML("afterbegin", '<div class="k3" id="ladeFehler" role="alert" style="margin:20px;padding:18px"><b>Das Fach konnte nicht geladen werden.</b>'+
    '<p class="leise" style="margin-top:6px;line-height:1.5">'+(offline?"Du bist gerade offline. Sobald du wieder Netz hast, tipp auf „Neu laden“.":"Meist liegt es an einer kurzen Verbindungsstörung. Lade die Seite neu. Hilft das nicht, schreib uns kurz.")+'</p>'+
    '<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"><button class="pill haupt" style="width:auto;height:46px" onclick="location.reload()">Neu laden</button>'+
    '<a class="pill neben" style="width:auto;height:46px;text-decoration:none" href="mailto:'+KONTAKT.mail+'?subject='+encodeURIComponent("Fach lädt nicht")+'">Team schreiben</a></div></div>'); }

/* Offline-Rückfall (D1): nur über https oder localhost, Fehler bleiben folgenlos */
if("serviceWorker" in navigator && (location.protocol==="https:" || location.hostname==="localhost")) window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").catch(function(e){ console.warn("KC: Offline-Rückfall nicht aktiv", e); }); });
start();
})();
