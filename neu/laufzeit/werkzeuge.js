/* Erzeugt von werkzeug/importieren.py aus OSTA (in OFIN/BMAK/BMGT/BFIN gleich). Klausursimulator, Formelsammlung-Druck und Notfallplan, Logik 1:1. */
window.KC_WERKZEUG_simCore=function(){

(function(){
  "use strict";

  var simWrap = document.getElementById("simWrap");
  if(!simWrap){
    /* Ohne Markup kein Betrieb möglich, aber die API muss trotzdem existieren. */
    window.BK_SIM_OPEN = function(){};
    return;
  }

  /* ================= Helfer ================= */
  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function fmtDe(n){ return String(n).replace(".", ","); }
  function parseNum(raw){
    var s = String(raw == null ? "" : raw).replace(",", ".").trim();
    if(s === "") return NaN;
    return parseFloat(s);
  }
  function fmtTime(ms){
    if(ms < 0) ms = 0;
    var s = Math.ceil(ms / 1000);
    var mm = Math.floor(s / 60), ss = s % 60;
    return (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
  }
  function shuffle(arr){
    var i, j, tmp;
    for(i = arr.length - 1; i > 0; i--){
      j = Math.floor(Math.random() * (i + 1));
      tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }
  function rangeArray(n){ var a = [], i; for(i = 0; i < n; i++) a.push(i); return a; }
  function computeFull(){
    return (typeof window.BK_SIM_ACCESS === "function") ? !!window.BK_SIM_ACCESS() : false;
  }

  /* ================= Modi ================= */
  var MODES = window.KC_SIM_MODI;   /* eine Quelle: app.js SIM_MODI (Bewertung D9 R4) */

  /* ================= Fragenbanken einlesen ================= */
  function getBanks(){
    var out = [];
    var els = document.querySelectorAll('script[id^="qbank-"]');
    Array.prototype.forEach.call(els, function(el){
      var m = /qbank-(\d+)/.exec(el.id);
      if(!m) return;
      var data;
      try { data = JSON.parse(el.textContent || ""); } catch(e){ return; }
      if(!data || !data.questions || !data.questions.length) return;
      out.push({n: parseInt(m[1], 10), topic: data.topic || ("Kapitel " + m[1]), questions: data.questions});
    });
    out.sort(function(a, b){ return a.n - b.n; });
    return out;
  }

  /* Innerhalb eines Kapitels: Runden über die Schwierigkeiten, damit eine echte
     Mischung entsteht, statt reinem Zufall auf eine Bank voller "mittel"-Fragen. */
  function pickFromChapter(shuffledList, want){
    var byDiff = {leicht: [], mittel: [], schwer: []};
    var i;
    for(i = 0; i < shuffledList.length; i++){
      var d = shuffledList[i].difficulty;
      if(!byDiff[d]) byDiff[d] = [];
      byDiff[d].push(shuffledList[i]);
    }
    var order = ["mittel", "schwer", "leicht"];
    var idxs = {leicht:0, mittel:0, schwer:0};
    var out = [], remaining = want, progress = true;
    while(remaining > 0 && progress){
      progress = false;
      for(i = 0; i < order.length && remaining > 0; i++){
        var d = order[i];
        if(idxs[d] < byDiff[d].length){
          out.push(byDiff[d][idxs[d]]);
          idxs[d]++; remaining--; progress = true;
        }
      }
    }
    return out;
  }

  function wrapQ(q, bank){
    var item = {q: q, chapter: bank.n, topic: bank.topic, given: null, correct: null};
    if(q.type === "single" && q.options){ item.options = shuffle(q.options.slice()); }
    return item;
  }

  /* Gleich viele Fragen je Kapitel, Rest zufällig auf Kapitel verteilt,
     fehlender Bestand wird aus dem Rest-Pool aller Kapitel aufgefüllt. */
  function pickQuestions(banks, total){
    var C = banks.length;
    if(C === 0) return [];
    var pools = [], i, k;
    for(i = 0; i < C; i++){ pools.push({bank: banks[i], list: shuffle(banks[i].questions.slice())}); }

    var base = Math.floor(total / C);
    var rem = total - base * C;
    var order = shuffle(rangeArray(C));
    var extra = {};
    for(i = 0; i < rem; i++){ extra[order[i]] = true; }

    var picked = [], leftover = [];
    for(i = 0; i < C; i++){
      var want = base + (extra[i] ? 1 : 0);
      var list = pools[i].list;
      var chosen = pickFromChapter(list, Math.min(want, list.length));
      var chosenIds = {};
      for(k = 0; k < chosen.length; k++){ chosenIds[chosen[k].id] = true; picked.push(wrapQ(chosen[k], pools[i].bank)); }
      for(k = 0; k < list.length; k++){ if(!chosenIds[list[k].id]) leftover.push(wrapQ(list[k], pools[i].bank)); }
    }
    leftover = shuffle(leftover);
    var need = total - picked.length, li = 0;
    while(need > 0 && li < leftover.length){ picked.push(leftover[li]); li++; need--; }

    return shuffle(picked);
  }

  /* ================= Zustand ================= */
  var RUN = null;
  var LAST_MODE = "klausur";

  /* ================= Intro / Modus-Auswahl ================= */
  function modeCardHtml(mode){
    var recBadge = mode.def ? "<span class='sim-pill-rec'>Standard</span>" : "";
    return "<button type='button' class='sim-mode" + (mode.def ? " rec" : "") + "' data-mode='" + mode.key + "'>" +
      "<span class='sim-mode-t'><b>" + esc(mode.label) + recBadge + "</b><small>" + mode.n + " Fragen &middot; " + mode.min + " Min</small></span>" +
      "<svg class='i'><use href='#i-arrow'/></svg>" +
    "</button>";
  }

  function renderIntro(){ /* HUELLE Runde 3 */
    stopTimer();
    RUN = null;
    document.body.removeAttribute("data-sim-lauf");
    var full = computeFull(), kap = getBanks().length, ic = window.KC_IC;
    var html = "<div class='mitte'><div class='grosssymb'>" + ic("klausur", 40, 1.9) + "</div>" +
      "<h2 class='kopf2'>Bereit f&uuml;r die echte Klausur?</h2><p class='unter'>Gemischte Fragen aus allen Kapiteln.</p>";
    if(full){
      html += "<div class='sim-modi'>" + [MODES.kurz, MODES.klausur, MODES.marathon].map(function(m){
        return "<button type='button' class='glas zeile' data-mode='" + m.key + "'><span style='flex:1'><b>" + esc(m.label) +
          (m.def ? "<span class='std'>Standard</span>" : "") + "</b><small>" + m.n + " Fragen &middot; " + m.min + " Min.</small></span>" +
          "<span style='color:var(--akz)'>" + ic("pfeil", 20) + "</span></button>";
      }).join("") + "</div>";
    } else {
      html += "<div class='drei'><div class='glas'><b>" + MODES.demo.n + "</b><small>Fragen</small></div><div class='glas'><b>" + kap + "</b><small>Kapitel</small></div>" +
        "<div class='glas'><b>ohne</b><small>Zeitdruck</small></div></div>" +
        "<button type='button' class='pill haupt' id='simDemoStart'>Demo starten " + ic("pfeil", 20, 2.2) + "</button>" +
        "<p class='leise' style='font-size:13.5px;margin-top:14px'>" + [MODES.kurz, MODES.klausur].map(function(m){ return m.label + "-"; }).join(", ") + " und " + MODES.marathon.label + "-Modus gibt es im Komplettpaket.</p>";
    }
    simWrap.innerHTML = html + "</div>";
  }

  function renderNoQuestions(){
    simWrap.innerHTML = "<div class='sim-card' style='text-align:center'><h3>Keine Fragen gefunden</h3>" +
      "<p>Es konnten gerade keine Fragen aus den Kapiteln geladen werden. Bitte versuch es sp&auml;ter erneut.</p></div>";
  }

  /* ================= Lauf starten ================= */
  function startRun(modeKey){
    stopTimer();
    var full = computeFull();
    var modeCfg = MODES[modeKey];
    if(!modeCfg || (modeKey !== "demo" && !full)){ modeCfg = MODES.demo; modeKey = "demo"; }
    LAST_MODE = modeKey;

    var banks = getBanks();
    var items = pickQuestions(banks, modeCfg.n);
    if(!items.length){ renderNoQuestions(); return; }

    RUN = {
      modeKey: modeKey,
      label: modeCfg.label,
      items: items,
      idx: 0,
      totalMs: modeCfg.min > 0 ? modeCfg.min * 60000 : 0,
      deadline: modeCfg.min > 0 ? (Date.now() + modeCfg.min * 60000) : 0,
      timerId: null,
      timedOut: false,
      correctCount: 0, total: 0, pct: 0, subMap: {}, wrongList: []
    };
    renderRun();
    if(RUN.totalMs > 0) startTimer();
  }

  /* ================= Timer ================= */
  function stopTimer(){ if(RUN && RUN.timerId){ clearInterval(RUN.timerId); RUN.timerId = null; } }
  function startTimer(){
    if(!RUN) return;
    RUN.timerId = setInterval(function(){
      if(!RUN) return;
      var remaining = RUN.deadline - Date.now();
      if(remaining <= 0){
        clearInterval(RUN.timerId); RUN.timerId = null;
        finishRun(true);
        return;
      }
      updateTimerDisplay(remaining);
    }, 500);
    updateTimerDisplay(RUN.deadline - Date.now());
  }
  function updateTimerDisplay(remainingArg){
    if(!RUN) return;
    var remaining = (typeof remainingArg === "number") ? remainingArg : (RUN.deadline - Date.now());
    var val = $("simTimerVal"), box = $("simTimer");
    if(!val || !box) return;
    val.textContent = fmtTime(remaining);
    var frac = RUN.totalMs > 0 ? (remaining / RUN.totalMs) : 1;
    box.classList.toggle("sim-warn", frac < 0.20);
  }

  /* ================= Lauf rendern (eine Frage pro Screen) ================= */
  function renderRun(){ /* HUELLE Runde 3 */
    if(!RUN) return;
    var item = RUN.items[RUN.idx], n = RUN.items.length, ic = window.KC_IC, segs = "", oi;
    for(oi = 0; oi < n; oi++) segs += "<i class='" + (oi <= RUN.idx ? "an" : "") + "'></i>";
    document.body.setAttribute("data-sim-lauf", "");
    var html = "<div class='sim-frage'><div class='simkopf'><button type='button' class='rund' id='simQuit' aria-label='Simulator verlassen'>" + ic("x", 20, 2.2) + "</button>" +
      "<div class='seg s6'>" + segs + "</div><span class='zahl'>" + (RUN.idx + 1) + " / " + n + "</span></div>";
    if(RUN.totalMs > 0) html += "<div class='simuhr' id='simTimer' style='justify-content:center;margin-top:10px'>" + ic("uhr", 16) + "<span id='simTimerVal'>--:--</span></div>";
    html += "<div class='mitte' style='margin:18px 0 6px'><span class='cap' style='color:var(--akz)'>Kapitel " + item.chapter +
      (item.q && item.q.subtopic ? " &middot; " + esc(item.q.subtopic) : "") + "</span></div>";
    html += "<p class='stamm mitte' style='font-size:21px;margin:8px 4px 22px'>" + item.q.stem + "</p>";
    if(item.q.type === "single"){
      for(oi = 0; oi < item.options.length; oi++){
        html += "<button type='button' class='sa-opt" + (item.given === oi ? " sel" : "") + "' data-oi='" + oi + "'><span class='bu'>" + String.fromCharCode(65 + oi) +
          "</span><span class='tx2'>" + item.options[oi] + "</span></button>";
      }
    } else {
      var val = (item.given != null) ? esc(item.given) : "";
      html += "<input type='text' inputmode='decimal' class='sim-num' id='simNumInput' placeholder='Zahl eingeben, z. B. 0,29' value='" + val + "'>";
    }
    html += "</div><div class='simbar'><button type='button' class='rund' id='simPrev' aria-label='Zur&uuml;ck'" + (RUN.idx === 0 ? " disabled" : "") + ">" + ic("zurueck", 22, 2.2) + "</button>" +
      "<button type='button' class='pill haupt' id='simNext'>" + (RUN.idx === n - 1 ? "Abgeben" : "Weiter " + ic("pfeil", 20, 2.2)) + "</button></div>";
    simWrap.innerHTML = html;
    if(RUN.totalMs > 0) updateTimerDisplay();
  }

  /* ================= Auswertung ================= */
  function weakestTopics(subMap, limit){
    var keys = Object.keys(subMap);
    keys.sort(function(a, b){
      var ra = subMap[a].correct / subMap[a].total, rb = subMap[b].correct / subMap[b].total;
      if(ra !== rb) return ra - rb;
      return subMap[b].total - subMap[a].total;
    });
    return keys.slice(0, limit);
  }

  function scoreRun(run){
    var items = run.items, i, correctCount = 0;
    var subMap = {}, wrongList = [], wrongSeen = {};
    for(i = 0; i < items.length; i++){
      var it = items[i], q = it.q, ok = false;
      if(q.type === "single"){
        ok = (it.given != null) && (it.options[it.given] === q.answer);
      } else {
        var raw = it.given;
        if(raw != null && String(raw).trim() !== ""){
          var v = parseNum(raw);
          var tol = (typeof q.tolerance === "number") ? q.tolerance : 0.01;
          ok = !isNaN(v) && Math.abs(v - q.answer) <= tol;
        }
      }
      it.correct = ok;
      if(ok) correctCount++;
      else if(!wrongSeen[q.subtopic]){ wrongSeen[q.subtopic] = true; wrongList.push(q.subtopic); }

      var key = q.subtopic || "Allgemein";
      if(!subMap[key]) subMap[key] = {correct: 0, total: 0, chapter: it.chapter};
      subMap[key].total++;
      if(ok) subMap[key].correct++;
    }
    run.correctCount = correctCount;
    run.total = items.length;
    run.pct = items.length ? Math.round(100 * correctCount / items.length) : 0;
    run.subMap = subMap;
    run.wrongList = wrongList;
  }

  function answerLine(it){
    var q = it.q;
    if(q.type === "single"){
      var given = (it.given != null) ? it.options[it.given] : null;
      if(it.correct) return "Deine Antwort: <b>" + given + "</b>";
      return "Deine Antwort: <b>" + (given != null ? given : "keine Antwort") + "</b> &middot; Richtig w&auml;re: <b>" + q.answer + "</b>";
    }
    var rawShown = (it.given != null && String(it.given).trim() !== "") ? esc(String(it.given)) : "keine Antwort";
    if(it.correct) return "Deine Antwort: <b>" + rawShown + "</b>";
    return "Deine Antwort: <b>" + rawShown + "</b> &middot; Richtig w&auml;re: <b>" + fmtDe(q.answer) + "</b>";
  }

  function finishRun(timedOut){
    if(!RUN) return;
    stopTimer();
    RUN.timedOut = !!timedOut;
    scoreRun(RUN);
    document.body.removeAttribute("data-sim-lauf");
    renderResult();
    if(typeof window.BK_SIM_WEAK === "function"){
      try { window.BK_SIM_WEAK(RUN.wrongList); } catch(e){}
    }
  }

  function renderResult(){
    if(!RUN) return;
    var cls = RUN.pct >= 80 ? "good" : (RUN.pct >= 50 ? "mid" : "bad");
    var label = RUN.pct >= 80 ? "Sitzt." : (RUN.pct >= 50 ? "Auf einem guten Weg." : "Da ist noch Luft nach oben.");
    var html = "";

    html += "<div class='scr-h'><span class='eyebrow'>Auswertung &middot; " + esc(RUN.label) + "</span><h1>Dein Ergebnis</h1></div>";
    if(RUN.timedOut){
      html += "<p style='color:var(--wrong);font-size:13.5px;margin:-8px 0 14px'>Die Zeit ist abgelaufen &ndash; hier ist deine Auswertung mit allen bisher gegebenen Antworten.</p>";
    }

    html += "<div class='sim-card sim-score-card'><div class='sim-score " + cls + "'>" +
      "<span class='sim-score-num'>" + RUN.pct + "&nbsp;%</span>" +
      "<span class='sim-score-lbl'>" + RUN.correctCount + " von " + RUN.total + " richtig</span></div>" +
      "<span class='sim-ampel " + cls + "'>" + label + "</span></div>";

    var weakest = weakestTopics(RUN.subMap, 3);
    if(weakest.length){
      html += "<div class='sim-card'><div class='sec-lbl' style='margin:0 0 4px'>Deine schw&auml;chsten Themen</div>";
      for(var w = 0; w < weakest.length; w++){
        var key = weakest[w], s = RUN.subMap[key];
        html += "<div class='sim-weak-row'><span>" + esc(key) + "</span><span class='sim-weak-frac'>" + s.correct + "/" + s.total + " &rarr; Kapitel " + s.chapter + "</span></div>";
      }
      html += "</div>";
    }

    html += "<div class='sim-list'>";
    for(var i = 0; i < RUN.items.length; i++){
      var it = RUN.items[i], q = it.q;
      html += "<details class='sim-item " + (it.correct ? "ok" : "bad") + "'>" +
        "<summary><span class='sim-ic'><svg class='i' style='width:12px'><use href='#i-" + (it.correct ? "check" : "x") + "'/></svg></span>" +
        "<span class='sim-item-stem'>Frage " + (i + 1) + " &middot; " + esc(q.subtopic || "") + "</span>" +
        "<svg class='i sim-chev' style='width:15px'><use href='#i-chev'/></svg></summary>" +
        "<div class='sim-item-body'><div class='sim-stem' style='font-size:15px;margin-bottom:10px'>" + q.stem + "</div>" +
        "<div class='sim-item-ans'>" + answerLine(it) + "</div>" +
        "<div>" + q.feedback + "</div></div></details>";
    }
    html += "</div>";

    html += "<div class='sim-actions'>" +
      "<button type='button' class='btn btn-silver btn-block' id='simShare'>" + window.KC_IC("teilen", 18, 2) + " Ergebnis teilen</button>" + /* HUELLE Runde 4 */
      "<button type='button' class='btn btn-primary btn-block' id='simRepeat'>Nochmal &uuml;ben</button>" +
      "<button type='button' class='btn btn-ghost btn-sm btn-block' id='simChangeMode' style='flex-direction:column;gap:3px'><span>Anderen Modus w&auml;hlen</span><small style='font-weight:500;opacity:.75'>" + (computeFull() ? [MODES.kurz, MODES.klausur, MODES.marathon].map(function(m){ return m.label; }).join(" &middot; ") : MODES.demo.label + " &middot; weitere Modi im Komplettpaket") + "</small></button></div>";

    if(!computeFull()){
      html += "<div class='sim-card sim-buy-card' style='margin-top:14px'><h3>Die echte Probeklausur gibt es im Komplettpaket</h3>" +
        "<p>Die Demo zeigt dir " + MODES.demo.n + " Fragen. Im Komplettpaket &uuml;bst du wie am Pr&uuml;fungstag:</p><ul class='sim-vorteile'>" +
        [MODES.klausur, MODES.kurz, MODES.marathon].map(function(m){ return "<li>" + window.KC_IC("haken", 16, 2.6) + "<span><b>" + m.label + "-Modus:</b> " + m.n + " Fragen aus allen Kapiteln in " + m.min + " Minuten</span></li>"; }).join("") +
        "<li>" + window.KC_IC("haken", 16, 2.6) + "<span>Dazu alle Kapitel in der App, das Workbook mit allen Handouts und die Live-Q&amp;A</span></li></ul>";
      if(typeof window.BK_SIM_BUY === "function"){
        html += "<button type='button' class='btn btn-primary btn-block' id='simBuy' style='margin-top:10px'>Komplettpaket ansehen" + (window.KC_PREIS && window.KC_PREIS.paket ? " &middot; " + window.KC_PREIS.paket.replace(" ", "&nbsp;") : "") + "</button>";
      }
      html += "</div>";
    }

    simWrap.innerHTML = html;
  }

  /* ================= Ergebnis teilen ================= */
  function doShare(){
    if(!RUN) return;
    var url = (typeof window.BK_SIM_SHARE_URL === "string" && window.BK_SIM_SHARE_URL) ? window.BK_SIM_SHARE_URL : (location.origin + "/");
    var text = "Ich hab gerade " + RUN.correctCount + "/" + RUN.total + " im Klausur-Checker-Simulator geschafft 💪";
    /* Runde 4: iPhone-Teilen-Menü (WhatsApp, Nachrichten, Instagram, Mail …), sonst WhatsApp wie bisher */
    if(navigator.share){ navigator.share({ text: text, url: url }).catch(function(){}); return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url));
  }

  /* ================= Events (einmalig, delegiert) ================= */
  simWrap.addEventListener("click", function(e){
    var el;
    el = e.target.closest("[data-mode]"); if(el){ startRun(el.getAttribute("data-mode")); return; }
    el = e.target.closest("#simDemoStart"); if(el){ startRun("demo"); return; }
    el = e.target.closest("[data-oi]");
    if(el && RUN){ RUN.items[RUN.idx].given = parseInt(el.getAttribute("data-oi"), 10); renderRun(); return; }
    el = e.target.closest("#simNext");
    if(el && RUN){ if(RUN.idx < RUN.items.length - 1){ RUN.idx++; renderRun(); } else { finishRun(false); } return; }
    el = e.target.closest("#simPrev");
    if(el && RUN){ if(RUN.idx > 0){ RUN.idx--; renderRun(); } return; }
    el = e.target.closest("#simQuit");
    if(el){
      if(window.confirm("Simulator wirklich verlassen? Dein Fortschritt in diesem Lauf geht verloren.")){ stopTimer(); RUN = null; renderIntro(); }
      return;
    }
    el = e.target.closest("#simRepeat"); if(el){ startRun(LAST_MODE); return; }
    el = e.target.closest("#simChangeMode"); if(el){ stopTimer(); RUN = null; renderIntro(); return; }
    el = e.target.closest("#simShare"); if(el){ doShare(); return; }
    el = e.target.closest("#simBuy"); if(el){ if(typeof window.BK_SIM_BUY === "function") window.BK_SIM_BUY(); return; }
  });
  simWrap.addEventListener("input", function(e){
    if(e.target && e.target.id === "simNumInput" && RUN){ RUN.items[RUN.idx].given = e.target.value; }
  });
  simWrap.addEventListener("keydown", function(e){
    if(e.target && e.target.id === "simNumInput" && e.key === "Enter"){
      e.preventDefault();
      var nb = $("simNext"); if(nb) nb.click();
    }
  });

  /* ================= Öffentliche Schnittstelle ================= */
  window.BK_SIM_OPEN = function(){
    stopTimer();
    RUN = null;
    renderIntro();
  };
})();

};
window.KC_WERKZEUG_spickCore=function(){

(function(){
  var btn = document.getElementById('spickPrintBtn');
  if(btn){
    btn.addEventListener('click', function(){
      window.print();
    });
  }
})();

};
window.KC_WERKZEUG_planCore=function(){

(function(){
  'use strict';

  var WD = ['So','Mo','Di','Mi','Do','Fr','Sa'];
  var WIN_START = 8, WIN_END = 22;      // Lernfenster
  var WACH_START = 7, WACH_END = 23;    // Annahme (Doku Punkt 3): weiter als das Lernfenster
  var MAX_BLOCK = 90, BREAK_MIN = 15, MIN_SLIVER = 10;
  var RESERVED_MS = 2 * 60 * 60 * 1000;
  var SIM_MIN = 45;

  function pad2(n){
    n = Math.floor(n);
    return (n < 10 ? '0' : '') + n;
  }

  function sameDay(a, b){
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function parseLocalDateTime(str){
    if(!str || typeof str !== 'string'){ return null; }
    var m = str.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if(!m){ return null; }
    var d = new Date(
      parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10),
      parseInt(m[4], 10), parseInt(m[5], 10), 0, 0
    );
    if(isNaN(d.getTime())){ return null; }
    return d;
  }

  function roundUpMinutes(d, step){
    var ms = d.getTime();
    var stepMs = step * 60000;
    var rem = ms % stepMs;
    if(rem === 0){ return new Date(ms); }
    return new Date(ms + (stepMs - rem));
  }

  function clampWindow(d, startH, endH){
    var t = new Date(d.getTime());
    if(t.getHours() < startH){
      t.setHours(startH, 0, 0, 0);
      return t;
    }
    if(t.getHours() >= endH){
      t.setDate(t.getDate() + 1);
      t.setHours(startH, 0, 0, 0);
      return t;
    }
    return t;
  }

  function fmtSlot(start, end){
    return WD[start.getDay()] + ' ' + pad2(start.getDate()) + '.' + pad2(start.getMonth() + 1) + '. · ' + pad2(start.getHours()) + ':' + pad2(start.getMinutes()) +
      '–' + pad2(end.getHours()) + ':' + pad2(end.getMinutes());
  }

  function wakingMinutesBetween(a, b, startH, endH){
    var total = 0;
    var day = new Date(a.getTime());
    day.setHours(0, 0, 0, 0);
    var guard = 0;
    while(day.getTime() <= b.getTime() && guard < 60){
      var winStart = new Date(day.getTime()); winStart.setHours(startH, 0, 0, 0);
      var winEnd = new Date(day.getTime()); winEnd.setHours(endH, 0, 0, 0);
      var lo = Math.max(winStart.getTime(), a.getTime());
      var hi = Math.min(winEnd.getTime(), b.getTime());
      if(hi > lo){ total += (hi - lo) / 60000; }
      day = new Date(day.getTime() + 24 * 3600000);
      guard++;
    }
    return total;
  }

  /* Bewertung A7 R4 (20.12.2026): Im Langmodus den Tagesdeckel in 5-Minuten-Schritten erhoehen, bis jedes Kapitel vollstaendig
     vor der 48-Stunden-Grenze liegt. Reicht die Zeit gar nicht, steht der Rest sichtbar unter "optional". */
  function buildPlan(kapitelRaw, now, klausurDate){
    var kcPlan = buildPlanEinmal(kapitelRaw, now, klausurDate, 0);
    while(kcPlan.kcDeckel && kcPlan.optional.length > 0 && kcPlan.kcDeckel < 840){
      kcPlan = buildPlanEinmal(kapitelRaw, now, klausurDate, kcPlan.kcDeckel + 5);
    }
    return kcPlan;
  }
  

  function buildPlanEinmal(kapitelRaw, now, klausurDate, kcDeckelVorgabe){
    var deadline = new Date(klausurDate.getTime() - RESERVED_MS);
    var kapitel = (kapitelRaw || []).slice();
    kapitel.sort(function(a, b){ return (a.n || 0) - (b.n || 0); });

    /* Bewertung A7 (19./20.12.2026): Bei mehr als 4 Tagen Vorlauf verteilt der Plan die Kapitel gleichmaessig (Tagesdeckel, mind. 40 Min),
       endet spaetestens 48 Stunden vor der Klausur und legt keinen Kapitelteil unter 20 Minuten an. Kuerzerer Vorlauf: Notfallplan wie bisher. */
    var kcTage = Math.floor((klausurDate.getTime() - now.getTime()) / 864e5), kcSumme = 0, kcTag = {};
    for(var kcI = 0; kcI < kapitel.length; kcI++){ kcSumme += Math.max(0, kapitel[kcI].min || 0); }
    var kcDeckel = kcDeckelVorgabe || (kcTage > 4 ? Math.max(40, Math.ceil(kcSumme / (kcTage - 2) / 5) * 5) : 0);
    var kcFrist = kcDeckel ? new Date(klausurDate.getTime() - 48 * 3600000) : deadline;
    var cursor = clampWindow(roundUpMinutes(now, 5), WIN_START, WIN_END);
    var entries = [];
    var stopped = false;
    var lastScheduledIndex = -1;
    var i, kap, remaining, part, placed, dayEnd, limit, availMin, blockLen, start, end;

    for(i = 0; i < kapitel.length; i++){
      if(stopped){ break; }
      kap = kapitel[i];
      remaining = Math.max(0, kap.min || 0);
      part = 0;
      placed = false;

      while(remaining > 0){
        cursor = clampWindow(cursor, WIN_START, WIN_END);
        if(cursor.getTime() >= kcFrist.getTime()){ stopped = true; break; }

        dayEnd = new Date(cursor.getTime());
        dayEnd.setHours(WIN_END, 0, 0, 0);
        limit = Math.min(dayEnd.getTime(), kcFrist.getTime());
        availMin = Math.floor((limit - cursor.getTime()) / 60000);

        if(availMin < MIN_SLIVER){
          cursor = new Date(dayEnd.getTime());
          continue;
        }

        if(kcDeckel){
          var kcSchl = cursor.toDateString(), kcMax = Math.min(MAX_BLOCK, availMin, kcDeckel - (kcTag[kcSchl] || 0));
          if(remaining <= kcMax){ blockLen = remaining; }
          else if(kcMax < 20 || remaining - 20 < 20){ cursor = new Date(dayEnd.getTime()); continue; }
          else { blockLen = remaining - kcMax < 20 ? remaining - 20 : kcMax; }
          kcTag[kcSchl] = (kcTag[kcSchl] || 0) + blockLen;
        } else {
          blockLen = Math.min(MAX_BLOCK, remaining, availMin);
        }
        start = new Date(cursor.getTime());
        end = new Date(start.getTime() + blockLen * 60000);
        part++;
        entries.push({
          type: 'kapitel', id: 'k' + kap.n + '-' + part, n: kap.n, titel: kap.titel,
          start: start, end: end, min: blockLen, mehrteilig: (blockLen < kap.min) || part > 1
        });
        placed = true;
        remaining -= blockLen;
        cursor = new Date(end.getTime() + BREAK_MIN * 60000);
      }

      if(placed){ lastScheduledIndex = i; }
      if(stopped || !placed){ stopped = true; break; }
    }

    var optional = kapitel.slice(lastScheduledIndex + 1);
    if(stopped && placed && remaining > 0){ optional.unshift({ n: kap.n, titel: kap.titel + ' (Rest ' + remaining + ' Min)', min: remaining }); }

    if(optional.length > 0){
      var vorabend = new Date(klausurDate.getTime());
      vorabend.setDate(vorabend.getDate() - 1);
      vorabend.setHours(19, 0, 0, 0);
      var simStart = vorabend;
      var j, e;
      for(j = 0; j < entries.length; j++){
        e = entries[j];
        if(sameDay(e.start, vorabend) && e.end.getTime() > simStart.getTime()){
          simStart = new Date(e.end.getTime() + BREAK_MIN * 60000);
        }
      }
      simStart = clampWindow(simStart, WIN_START, WIN_END);
      var simEnd = new Date(simStart.getTime() + SIM_MIN * 60000);
      entries.push({
        type: 'sim', id: 'sim', titel: window.KC_WERKZEUG.simulator[0], start: simStart, end: simEnd, min: SIM_MIN
      });
    }

    entries.push({
      type: 'reserved', id: 'reserved', titel: 'Formelsammlung durchgehen + ankommen',
      start: deadline, end: klausurDate, min: Math.round(RESERVED_MS / 60000)
    });

    entries.sort(function(a, b){ return a.start.getTime() - b.start.getTime(); });

    return { entries: entries, optional: optional, kcDeckel: kcDeckel };
  }

  function loadState(key){
    try{
      var raw = window.localStorage.getItem(key);
      if(!raw){ return {}; }
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    }catch(e){
      return {};
    }
  }

  function saveState(key, state){
    try{
      window.localStorage.setItem(key, JSON.stringify(state));
    }catch(e){ /* ignore (privater Modus / voller Speicher) */ }
  }

  function renderEntry(entry, state, storageKey){
    var item = document.createElement('div');
    item.className = 'plan-item';
    if(entry.type === 'reserved'){ item.className += ' is-reserved'; }
    if(entry.type === 'sim'){ item.className += ' is-sim'; }
    if(state[entry.id]){ item.className += ' is-done'; }

    var time = document.createElement('div');
    time.className = 'plan-time';
    time.textContent = fmtSlot(entry.start, entry.end);
    item.appendChild(time);

    var main = document.createElement('div');
    main.className = 'plan-main';
    var title = document.createElement('span');
    title.className = 'plan-title';
    var titleText = entry.titel;
    if(entry.type === 'kapitel' && entry.mehrteilig){ titleText += ' – Teil ' + (entry.id.split('-')[1] || '') + (entry.teile ? ' von ' + entry.teile : ''); }
    title.textContent = titleText;
    main.appendChild(title);
    var sub = document.createElement('span');
    sub.className = 'plan-sub';
    sub.textContent = entry.min + ' Min';
    main.appendChild(sub);
    item.appendChild(main);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plan-check';
    if(state[entry.id]){ btn.className += ' is-checked'; }
    btn.innerHTML = window.KC_IC ? window.KC_IC("haken", 15, 3) : '✓';
    btn.setAttribute('aria-label', 'Erledigt: ' + entry.titel);
    btn.addEventListener('click', function(){
      var nowChecked = !state[entry.id];
      if(nowChecked){ state[entry.id] = true; } else { delete state[entry.id]; }
      saveState(storageKey, state);
      if(nowChecked){
        item.className += ' is-done';
        btn.className += ' is-checked';
      }else{
        item.className = item.className.replace(' is-done', '');
        btn.className = btn.className.replace(' is-checked', '');
      }
    });
    item.appendChild(btn);

    return item;
  }

  function renderPlan(plan, klausurDate, now, storageKey){
    var state = loadState(storageKey);
    var timeline = document.getElementById('planTimeline');
    var i;
    if(timeline){
      for(i = 0; i < plan.entries.length; i++){
        if(plan.entries[i].type === 'kapitel'){ var kcN = plan.entries[i].n, kcZ = 0; for(var kcJ = 0; kcJ < plan.entries.length; kcJ++){ if(plan.entries[kcJ].type === 'kapitel' && plan.entries[kcJ].n === kcN){ kcZ++; } } plan.entries[i].teile = kcZ; }
        timeline.appendChild(renderEntry(plan.entries[i], state, storageKey));
      }
    }

    var optionalWrap = document.getElementById('planOptional');
    var optionalList = document.getElementById('planOptList');
    if(plan.optional.length > 0 && optionalWrap && optionalList){
      optionalWrap.hidden = false;
      for(i = 0; i < plan.optional.length; i++){
        var li = document.createElement('li');
        var span = document.createElement('span');
        span.textContent = 'Kapitel ' + plan.optional[i].n + ' – ' + plan.optional[i].titel;
        li.appendChild(span);
        var pill = document.createElement('span');
        pill.className = 'pill';
        pill.textContent = 'optional, falls Zeit bleibt';
        li.appendChild(pill);
        optionalList.appendChild(li);
      }
    }

    var honest = document.getElementById('planHonest');
    if(honest){
      var wachMin = wakingMinutesBetween(now, klausurDate, WACH_START, WACH_END);
      var lernMin = 0;
      for(i = 0; i < plan.entries.length; i++){
        if(plan.entries[i].type === 'kapitel' || plan.entries[i].type === 'sim'){
          lernMin += plan.entries[i].min;
        }
      }
      honest.textContent = 'Ehrlich gerechnet: bis ' + WD[klausurDate.getDay()] + ' ' + pad2(klausurDate.getDate()) + '.' + pad2(klausurDate.getMonth() + 1) + '. ' +
        pad2(klausurDate.getHours()) + ':' + pad2(klausurDate.getMinutes()) + ' bleiben ' +
        Math.round(wachMin / 60) + ' h Wachzeit, davon sind ' + Math.round(lernMin / 60) + ' h Lernzeit eingeplant.';
    }
  }

  function startCountdown(klausurDate){
    var valueEl = document.getElementById('planCountdownValue');
    if(!valueEl){ return; }

    function tick(){
      var now = new Date();
      var diff = klausurDate.getTime() - now.getTime();
      if(diff <= 0){
        showDone();
        return;
      }
      var hours = Math.floor(diff / 3600000);
      var minutes = Math.floor((diff % 3600000) / 60000);
      valueEl.textContent = hours >= 48 ? 'noch ' + Math.floor(hours / 24) + ' Tage ' + (hours % 24) + ' h' : 'noch ' + hours + ' h ' + minutes + ' min';
      if(diff < 12 * 3600000){
        valueEl.className = 'plan-cd-value is-urgent';
      }else{
        valueEl.className = 'plan-cd-value';
      }
    }

    tick();
    setInterval(tick, 60000);
  }

  function showDone(zusatz){
    var live = document.getElementById('planLive');
    var done = document.getElementById('planDone');
    if(live){ live.hidden = true; }
    if(done){
      /* Der Done-Screen sagte bisher nur "Die Klausur ist geschrieben".
         Fuer jemanden, der gerade fuers Nachschreiben gekauft hat, war
         das eine Sackgasse - deshalb der Hinweis auf den naechsten
         Anlauf, den termine.js liefert. */
      if(zusatz && !done.querySelector('.plan-weiter')){
        var karte = done.querySelector('.plan-donecard') || done;
        var p = document.createElement('p');
        p.className = 'plan-weiter';
        p.textContent = zusatz;
        karte.appendChild(p);
      }
      done.hidden = false;
    }
  }

  function init(){
    var dataEl = document.getElementById('planData');
    if(!dataEl){ return; }
    var planData;
    try{
      planData = JSON.parse(dataEl.textContent || dataEl.innerHTML || '{}');
    }catch(e){
      return;
    }

    var fach = planData.fach || '';
    /* Termin kommt aus termine.js (Landingpage). planData.klausur bleibt
       als Notnagel, falls die Datei mal nicht laedt. */
    var zentral = (window.BWLK_TERMINE && window.BWLK_TERMINE.appTexte)
                    ? window.BWLK_TERMINE.appTexte(fach.toLowerCase()) : null;
    var klausurDate = parseLocalDateTime((zentral && zentral.klausurIso) || planData.klausur);
    var kapitel = planData.kapitel || [];
    var fallback = document.getElementById('planFallback');

    var now = new Date();
    if(!klausurDate || now.getTime() >= klausurDate.getTime()){
      /* Kein kuenftiger Termin. Faecher, die nie einen hatten (OMIK),
         duerfen hier nicht "Die Klausur ist geschrieben" zeigen. */
      if(zentral && zentral.hatteTermin === false){
        if(fallback){ fallback.textContent = zentral.planZusatz; fallback.hidden = false; }
      } else {
        showDone(zentral ? zentral.planZusatz : '');
      }
      return;
    }

    var storageKey = 'bk-plan-' + fach.toLowerCase();
    var plan = buildPlan(kapitel, now, klausurDate);
    renderPlan(plan, klausurDate, now, storageKey);
    startCountdown(klausurDate);
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  }else{
    init();
  }
})();

};
