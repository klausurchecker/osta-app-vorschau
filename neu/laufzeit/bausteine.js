/* Erzeugt von werkzeug/importieren.py — nicht von Hand ändern. Interaktions-Bausteine (AHA-Regler) je Fach, Logik 1:1 aus den Live-Apps. */
var KC_BAUSTEINE={};
KC_BAUSTEINE["osta"]=function($,fmtPct){
  /* Quelle: klausurchecker/osta-app-vorschau @ 8e7151323a, unverändert übernommen */
  return {
    /* K3: Basisraten-Regler (aus dem Referenz-Template) */
    basisrate: function(){
      var sl = $("ahSlider"); if(!sl) return;
      var SENS=0.90, FPR=0.05;
      function update(){
        var p=(+sl.value)/1000;
        var ppv=(SENS*p)/(SENS*p+FPR*(1-p));
        var N=1000, kranke=N*p;
        var truePos=kranke*SENS, falsePos=(N-kranke)*FPR, pos=truePos+falsePos;
        $("ahBig").innerHTML=fmtPct(ppv*100,1);
        $("ahPrev").innerHTML=fmtPct(p*100,1);
        $("ahK").style.width=(ppv*100)+"%";
        $("ahG").style.width=((1-ppv)*100)+"%";
        var note;
        if(p<=0.03){ note="Bei nur "+fmtPct(p*100,1)+" Basisrate testen von 1000 Menschen rund <b>"+Math.round(pos)+"</b> positiv, aber nur <b>"+Math.round(truePos)+"</b> sind wirklich krank. Der Test allein macht dich kaum sicherer."; }
        else if(p<0.15){ note="Steigt die Krankheit auf "+fmtPct(p*100,1)+", überwiegen die echten Kranken langsam. Ein positiver Test wiegt jetzt spürbar schwerer."; }
        else { note="Ist die Krankheit mit "+fmtPct(p*100,1)+" schon häufig, wird ein positiver Test ziemlich aussagekräftig, weil kaum noch Gesunde das Bild verzerren."; }
        $("ahNote").innerHTML=note;
        $("ahCap").textContent="von den positiv Getesteten sind wirklich krank";
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K6: Flaechen-Regler unter der Glocke, P(X <= z) = Phi(z) */
    glocke: function(){
      var sl = $("azSlider"); if(!sl) return;
      function phi(z){ /* Zelen & Severo 26.2.17, Fehler < 7.5e-8 */
        var t = 1/(1+0.2316419*Math.abs(z));
        var d = 0.3989422804014327*Math.exp(-z*z/2);
        var p = d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
        return z>=0 ? 1-p : p;
      }
      var W=560, H=210, X0=40, X1=540, Y0=178, ymax=0.42;
      function xz(z){ return X0+(z+3)/6*(X1-X0); }
      function yv(v){ return Y0-(v/ymax)*(Y0-26); }
      function dens(z){ return 0.3989422804014327*Math.exp(-z*z/2); }
      function curvePath(zFrom, zTo, closed){
        var d="", steps=72;
        for(var i=0;i<=steps;i++){
          var z=zFrom+(zTo-zFrom)*i/steps;
          d += (i===0?"M":"L")+xz(z).toFixed(1)+" "+yv(dens(z)).toFixed(1);
        }
        if(closed) d += " L"+xz(zTo).toFixed(1)+" "+Y0+" L"+xz(zFrom).toFixed(1)+" "+Y0+" Z";
        return d;
      }
      var fullPath = curvePath(-3,3,false);
      $("azCurve").setAttribute("d", fullPath);
      function update(){
        var z = (+sl.value)/100;
        var p = phi(z);
        $("azFill").setAttribute("d", curvePath(-3, z, true));
        $("azLine").setAttribute("x1", xz(z)); $("azLine").setAttribute("x2", xz(z));
        $("azBig").innerHTML = fmtPct(p*100,1);
        $("azZ").innerHTML = "z = "+z.toFixed(2).replace(".",",");
        var note;
        if(z<=-1.5){ note="Links von z = "+z.toFixed(2).replace(".",",")+" liegt nur ein kleiner Rand der Fläche. Genau so liest du &bdquo;höchstens&ldquo;-Wahrscheinlichkeiten weit unter dem Mittel ab."; }
        else if(z<1.5){ note="&Phi;("+z.toFixed(2).replace(".",",")+") = "+fmtPct(p*100,1)+": die gefärbte Fläche ist die komplette Wahrscheinlichkeit P(Z &le; z). Beim Mittelwert z = 0 sind es genau 50&nbsp;%."; }
        else { note="Ab etwa z = 1,64 liegen schon 95&nbsp;% der Fläche links. Genau diese z-Werte sind die Quantile, mit denen Kapitel 8 und 9 weiterarbeiten."; }
        $("azNote").innerHTML = note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K5 (optional): n/p-Regler Binomial */
    binom: function(){
      var sn = $("abN"), sp = $("abP"); if(!sn || !sp) return;
      var W=560, H=210, X0=34, Y0=178;
      function comb(n,k){ var r=1; for(var i=1;i<=k;i++){ r=r*(n-i+1)/i; } return r; }
      function update(){
        var n = +sn.value, p = (+sp.value)/100;
        var probs=[], max=0;
        for(var k=0;k<=n;k++){ var v=comb(n,k)*Math.pow(p,k)*Math.pow(1-p,n-k); probs.push(v); if(v>max) max=v; }
        var g = $("abBars"); var bw = Math.min(26, (540-X0)/(n+1)-4);
        var html="";
        for(var k2=0;k2<=n;k2++){
          var x = X0+(540-X0)*(k2+0.5)/(n+1)-bw/2;
          var h = max>0 ? (probs[k2]/max)*(Y0-30) : 0;
          html += "<rect x='"+x.toFixed(1)+"' y='"+(Y0-h).toFixed(1)+"' width='"+bw.toFixed(1)+"' height='"+h.toFixed(1)+"' rx='3' fill='"+(k2===Math.round(n*p)?"var(--accent)":"rgba(198,201,207,.45)")+"'/>";
        }
        g.innerHTML = html;
        $("abLbl").innerHTML = "n = "+n+", p = "+p.toFixed(2).replace(".",",")+" &nbsp;·&nbsp; Erwartungswert n&middot;p = "+(n*p).toFixed(1).replace(".",",");
        $("abNote").innerHTML = "Der höchste Stab wandert mit n&middot;p. Wächst n bei kleinem p, rückt die Verteilung nach links zusammen: genau der Bereich, in dem die Poisson-Näherung greift.";
      }
      sn.addEventListener("input", update); sp.addEventListener("input", update);
      update();
    }
  };
};
KC_BAUSTEINE["ofin"]=function($,fmtPct){
  /* Quelle: klausurchecker/ofin-app-vorschau @ c7f798d739, unverändert übernommen */
  return {
    /* K2: Gordon-Growth-Hebel (Lehrbeispiel: D1 = 3, rE = 9 %) */
    gordon: function(){
      var sl = $("agG"); if(!sl) return;
      function eur(x){ return x.toFixed(2).replace(".",",").replace(/\B(?=(\d{3})+(?!\d))/g,".")+" €"; }
      function update(){
        var g=(+sl.value)/1000;
        var nen=0.09-g;
        var p0=3/nen;
        $("agBig").innerHTML=eur(p0);
        $("agLbl").innerHTML="g = "+(g*100).toFixed(1).replace(".",",")+" % &nbsp;·&nbsp; Nenner r&#8337; &minus; g = "+(nen*100).toFixed(1).replace(".",",")+" %";
        $("agBar").style.width=Math.min(100,(p0/300)*100)+"%";
        var note;
        if(g===0){ note="Ohne Wachstum ist die Aktie eine ewige Rente: P&#8320; = 3 / 0,09 = 33,33 €, die Referenz aus dem Lehrbeispiel."; }
        else if(g<0.06){ note="Das Lehrbeispiel-Terrain: Bei g = 4 % halbiert sich der Nenner auf 5 %, der Kurs verdoppelt sich fast auf 60 €. Kleine g-Änderungen, große Kurswirkung."; }
        else { note="Der Nenner wird winzig: Bei g = 8 % ist die Aktie 300 € wert, das Zehnfache der Dividende mal zehn. Ab g &ge; r&#8337; bricht das Modell zusammen, ewiges Wachstum über den Kapitalkosten kann kein Preis mehr abbilden."; }
        $("agNote").innerHTML=note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K3: Kurs-Zins-Wippe (Lehrbeispiel: 3 Jahre, Nominal 1000, Kupon 40) */
    zins: function(){
      var sl = $("azR"); if(!sl) return;
      function eur(x){ return x.toFixed(2).replace(".",",").replace(/\B(?=(\d{3})+(?!\d))/g,".")+" €"; }
      function update(){
        var r=(+sl.value)/10000;
        var q=1+r;
        var kurs=40*(1-Math.pow(q,-3))/r + 1000*Math.pow(q,-3);
        $("azBig").innerHTML=eur(kurs);
        $("azLbl").innerHTML="Marktzins r = "+(r*100).toFixed(2).replace(".",",")+" %";
        $("azBar").style.width=Math.min(100,(kurs/1200)*100)+"%";
        $("azPari").style.width=(1000/1200*100)+"%";
        var note;
        if(r<0.0399){ note="Der Kupon (4 %) schlägt den Marktzins: Anleger zahlen einen Aufschlag, die Anleihe notiert <b>über pari</b>."; $("azCap").textContent="Kurs der Anleihe, über pari"; }
        else if(r<=0.0401){ note="Kupon = Marktzins: Die Anleihe steht exakt <b>pari</b> bei 1.000 €. Merksatz für die Klausur: Kupon gleich Zins, Kurs gleich Nominal."; $("azCap").textContent="Kurs der Anleihe, exakt pari"; }
        else { note="Der Marktzins schlägt den Kupon: Die festen 40 € sind relativ zu wenig, der Kurs fällt <b>unter pari</b>, im Lehrbeispiel (r = 5 %) auf 972,77 €."; $("azCap").textContent="Kurs der Anleihe, unter pari"; }
        $("azNote").innerHTML=note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K5: Diversifikations-Regler (Lehrbeispiel: 60/40, Sigma 10/25) */
    rho: function(){
      var sl = $("apRho"); if(!sl) return;
      function update(){
        var rho=(+sl.value)/100;
        var v=0.0036+0.01+2*0.6*0.4*rho*0.10*0.25;
        var s=Math.sqrt(Math.max(0,v))*100;
        $("apBig").innerHTML=s.toFixed(2).replace(".",",")+" %";
        $("apLbl").innerHTML="&rho; = "+rho.toFixed(2).replace(".",",")+" &nbsp;·&nbsp; &mu;&#8346;&#8342; bleibt 8,4 %";
        $("apBar").style.width=Math.min(100,(s/20)*100)+"%";
        $("apMax").style.width=(16/20*100)+"%";
        var note;
        if(rho>0.95){ note="Bei &rho; = +1 laufen A und B im Gleichschritt: keinerlei Diversifikation, das Risiko ist exakt der gewichtete Durchschnitt von 16 %."; }
        else if(rho>0){ note="Das Lehrbeispiel-Terrain: Schon &rho; = 0,3 drückt das Risiko von 16 % auf 13,11 %, gleiche erwartete Rendite, weniger Schwankung, geschenkt."; }
        else if(rho>-0.95){ note="Negative Korrelation ist der Turbo: Verluste von A treffen auf Gewinne von B, das Portfoliorisiko sinkt weit unter beide Einzelrisiken."; }
        else { note="Bei &rho; = &minus;1 gleichen sich die Schwankungen maximal aus: Mit 60/40 bleiben nur 4 % Restrisiko, mit dem passenden Mischungsverhältnis wäre sogar null möglich."; }
        $("apNote").innerHTML=note;
      }
      sl.addEventListener("input", update);
      update();
    }
  };
};
KC_BAUSTEINE["omik"]=function($,fmtPct){
  /* Quelle: klausurchecker/omik-app-vorschau @ 133e44430c, unverändert übernommen */
  return {
    /* K2: Risikoprämien-Regler (E-Bike-Lehrbeispiel: 10.000 / 2.500, u = Wurzel x) */
    risiko: function(){
      var sl = $("arP"); if(!sl) return;
      function eur(x){ return Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".")+" €"; }
      function update(){
        var p=(+sl.value)/100;
        var EW=10000-7500*p;
        var EU=(1-p)*100+p*50;
        var CE=EU*EU;
        var RP=EW-CE;
        $("arBig").innerHTML=eur(RP);
        $("arLbl").innerHTML="p = "+p.toFixed(2).replace(".",",")+" &nbsp;·&nbsp; EW = "+eur(EW)+" &nbsp;·&nbsp; SÄ = "+eur(CE);
        $("arEW").style.width=(EW/100)+"%";
        $("arCE").style.width=(CE/100)+"%";
        var note;
        if(p<=0.15){ note="Der Diebstahl ist unwahrscheinlich: Erwartungswert und Sicherheitsäquivalent liegen nah beieinander, für eine Versicherung würdest du kaum etwas zahlen."; }
        else if(p<0.7){ note="Maximale Unsicherheit kostet am meisten: Bei p = 0,5 klafft die größte Lücke (625 €), genau hier ist die Zahlungsbereitschaft für die Versicherung am höchsten."; }
        else { note="Der Schaden ist fast sicher: Es gibt kaum noch Unsicherheit, die sich versichern ließe, die Risikoprämie schrumpft wieder."; }
        $("arNote").innerHTML=note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K5: Nachfrage-Shift (Limo-Lehrbeispiel: p = a - 0,1X gegen p = 2 + 0,05X) */
    markt: function(){
      var sl = $("amA"); if(!sl) return;
      var X0=40, X1=540, Y0=200, Y1=16, XMAX=460, PMAX=46;
      function px(x){ return X0+(x/XMAX)*(X1-X0); }
      function py(p){ return Y0-(p/PMAX)*(Y0-Y1); }
      function setL(id,xa,pa,xb,pb){ var e=$(id); e.setAttribute("x1",px(xa)); e.setAttribute("y1",py(pa)); e.setAttribute("x2",px(xb)); e.setAttribute("y2",py(pb)); }
      setL("amS",0,2,460,25);
      function update(){
        var a=+sl.value;
        var Xs=(a-2)/0.15, Ps=2+0.05*Xs;
        setL("amD",0,a,Math.min(460,a/0.1),Math.max(0,a-0.1*Math.min(460,a/0.1)));
        var gx=px(Xs), gy=py(Ps);
        $("amGG").setAttribute("cx",gx); $("amGG").setAttribute("cy",gy);
        var l1=$("amGx"); l1.setAttribute("x1",gx); l1.setAttribute("y1",gy); l1.setAttribute("x2",gx); l1.setAttribute("y2",Y0);
        var l2=$("amGy"); l2.setAttribute("x1",X0); l2.setAttribute("y1",gy); l2.setAttribute("x2",gx); l2.setAttribute("y2",gy);
        $("amLbl").innerHTML="a = "+a+" &nbsp;·&nbsp; X* = "+Math.round(Xs)+", p* = "+(Math.round(Ps*100)/100).toString().replace(".",",")+" €";
        var note;
        if(a<32){ note="Die Nachfrage sinkt (Linksverschiebung): Das Gleichgewicht rutscht die Angebotskurve hinunter, Preis <b>und</b> Menge fallen gemeinsam."; }
        else if(a===32){ note="Das Lehrbeispiel: Bei a = 32 schneiden sich die Kurven bei X* = 200 und p* = 12, genau der Punkt aus der Rechnung."; }
        else { note="Die Nachfrage steigt (Rechtsverschiebung): Mehr Zahlungsbereitschaft hebt Preis <b>und</b> Menge, das Gleichgewicht klettert die Angebotskurve hinauf."; }
        $("amNote").innerHTML=note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K7: Gewinnparabel des Monopolisten (Wasserstand: p = 30 - 2q, GK = 6, FC = 18) */
    monopol: function(){
      var sl = $("aqQ"); if(!sl) return;
      var X0=34, X1=540, Y0=160, Y1=24, QMAX=12, GMIN=-18, GMAX=54;
      function px(q){ return X0+(q/QMAX)*(X1-X0); }
      function py(g){ return Y0-((g-GMIN)/(GMAX-GMIN))*(Y0-Y1); }
      function G(q){ return 24*q-2*q*q-18; }
      (function(){
        var d="";
        for(var i=0;i<=72;i++){ var q=QMAX*i/72; d+=(i===0?"M":"L")+px(q).toFixed(1)+" "+py(G(q)).toFixed(1); }
        $("aqCurve").setAttribute("d",d);
        var mx=px(6); var m=$("aqMax"); m.setAttribute("x1",mx); m.setAttribute("x2",mx);
      })();
      function update(){
        var q=(+sl.value)/10;
        var g=G(q), p=30-2*q;
        $("aqDot").setAttribute("cx",px(q)); $("aqDot").setAttribute("cy",py(g));
        $("aqBig").innerHTML=(Math.round(g*100)/100).toString().replace(".",",")+" €";
        $("aqLbl").innerHTML="q = "+q.toString().replace(".",",")+" Kisten &nbsp;·&nbsp; Preis p = "+p.toString().replace(".",",")+" €";
        var note;
        if(q<5.5){ note="Grenzerlös über Grenzkosten (GE &gt; GK): Jede weitere Kiste erhöht den Gewinn, also Menge ausweiten."; }
        else if(q<=6.5){ note="Der Cournot-Punkt: Bei q = 6 gilt GE = GK, der Gewinn erreicht sein Maximum von 54 €, der Preis von 18 € wird an der PAF abgelesen."; }
        else { note="Grenzerlös unter Grenzkosten (GE &lt; GK): Die letzte Kiste vernichtet Gewinn, zurück Richtung q = 6."; }
        $("aqNote").innerHTML=note;
      }
      sl.addEventListener("input", update);
      update();
    }
  };
};
KC_BAUSTEINE["bmak"]=function($,fmtPct){
  /* Quelle: klausurchecker/bmak-app-vorschau @ 92921913e4, unverändert übernommen */
  return {
    /* K3: Basisraten-Regler (aus dem Referenz-Template) */
    basisrate: function(){
      var sl = $("ahSlider"); if(!sl) return;
      var SENS=0.90, FPR=0.05;
      function update(){
        var p=(+sl.value)/1000;
        var ppv=(SENS*p)/(SENS*p+FPR*(1-p));
        var N=1000, kranke=N*p;
        var truePos=kranke*SENS, falsePos=(N-kranke)*FPR, pos=truePos+falsePos;
        $("ahBig").innerHTML=fmtPct(ppv*100,1);
        $("ahPrev").innerHTML=fmtPct(p*100,1);
        $("ahK").style.width=(ppv*100)+"%";
        $("ahG").style.width=((1-ppv)*100)+"%";
        var note;
        if(p<=0.03){ note="Bei nur "+fmtPct(p*100,1)+" Basisrate testen von 1000 Menschen rund <b>"+Math.round(pos)+"</b> positiv, aber nur <b>"+Math.round(truePos)+"</b> sind wirklich krank. Der Test allein macht dich kaum sicherer."; }
        else if(p<0.15){ note="Steigt die Krankheit auf "+fmtPct(p*100,1)+", überwiegen die echten Kranken langsam. Ein positiver Test wiegt jetzt spürbar schwerer."; }
        else { note="Ist die Krankheit mit "+fmtPct(p*100,1)+" schon häufig, wird ein positiver Test ziemlich aussagekräftig, weil kaum noch Gesunde das Bild verzerren."; }
        $("ahNote").innerHTML=note;
        $("ahCap").textContent="von den positiv Getesteten sind wirklich krank";
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K6: Flaechen-Regler unter der Glocke, P(X <= z) = Phi(z) */
    glocke: function(){
      var sl = $("azSlider"); if(!sl) return;
      function phi(z){ /* Zelen & Severo 26.2.17, Fehler < 7.5e-8 */
        var t = 1/(1+0.2316419*Math.abs(z));
        var d = 0.3989422804014327*Math.exp(-z*z/2);
        var p = d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
        return z>=0 ? 1-p : p;
      }
      var W=560, H=210, X0=40, X1=540, Y0=178, ymax=0.42;
      function xz(z){ return X0+(z+3)/6*(X1-X0); }
      function yv(v){ return Y0-(v/ymax)*(Y0-26); }
      function dens(z){ return 0.3989422804014327*Math.exp(-z*z/2); }
      function curvePath(zFrom, zTo, closed){
        var d="", steps=72;
        for(var i=0;i<=steps;i++){
          var z=zFrom+(zTo-zFrom)*i/steps;
          d += (i===0?"M":"L")+xz(z).toFixed(1)+" "+yv(dens(z)).toFixed(1);
        }
        if(closed) d += " L"+xz(zTo).toFixed(1)+" "+Y0+" L"+xz(zFrom).toFixed(1)+" "+Y0+" Z";
        return d;
      }
      var fullPath = curvePath(-3,3,false);
      $("azCurve").setAttribute("d", fullPath);
      function update(){
        var z = (+sl.value)/100;
        var p = phi(z);
        $("azFill").setAttribute("d", curvePath(-3, z, true));
        $("azLine").setAttribute("x1", xz(z)); $("azLine").setAttribute("x2", xz(z));
        $("azBig").innerHTML = fmtPct(p*100,1);
        $("azZ").innerHTML = "z = "+z.toFixed(2).replace(".",",");
        var note;
        if(z<=-1.5){ note="Links von z = "+z.toFixed(2).replace(".",",")+" liegt nur ein kleiner Rand der Fläche. Genau so liest du &bdquo;höchstens&ldquo;-Wahrscheinlichkeiten weit unter dem Mittel ab."; }
        else if(z<1.5){ note="&Phi;("+z.toFixed(2).replace(".",",")+") = "+fmtPct(p*100,1)+": die gefärbte Fläche ist die komplette Wahrscheinlichkeit P(Z &le; z). Beim Mittelwert z = 0 sind es genau 50&nbsp;%."; }
        else { note="Ab etwa z = 1,64 liegen schon 95&nbsp;% der Fläche links. Genau diese z-Werte sind die Quantile, mit denen Kapitel 8 und 9 weiterarbeiten."; }
        $("azNote").innerHTML = note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K5 (optional): n/p-Regler Binomial */
    binom: function(){
      var sn = $("abN"), sp = $("abP"); if(!sn || !sp) return;
      var W=560, H=210, X0=34, Y0=178;
      function comb(n,k){ var r=1; for(var i=1;i<=k;i++){ r=r*(n-i+1)/i; } return r; }
      function update(){
        var n = +sn.value, p = (+sp.value)/100;
        var probs=[], max=0;
        for(var k=0;k<=n;k++){ var v=comb(n,k)*Math.pow(p,k)*Math.pow(1-p,n-k); probs.push(v); if(v>max) max=v; }
        var g = $("abBars"); var bw = Math.min(26, (540-X0)/(n+1)-4);
        var html="";
        for(var k2=0;k2<=n;k2++){
          var x = X0+(540-X0)*(k2+0.5)/(n+1)-bw/2;
          var h = max>0 ? (probs[k2]/max)*(Y0-30) : 0;
          html += "<rect x='"+x.toFixed(1)+"' y='"+(Y0-h).toFixed(1)+"' width='"+bw.toFixed(1)+"' height='"+h.toFixed(1)+"' rx='3' fill='"+(k2===Math.round(n*p)?"var(--accent)":"rgba(198,201,207,.45)")+"'/>";
        }
        g.innerHTML = html;
        $("abLbl").innerHTML = "n = "+n+", p = "+p.toFixed(2).replace(".",",")+" &nbsp;·&nbsp; Erwartungswert n&middot;p = "+(n*p).toFixed(1).replace(".",",");
        $("abNote").innerHTML = "Der höchste Stab wandert mit n&middot;p. Wächst n bei kleinem p, rückt die Verteilung nach links zusammen: genau der Bereich, in dem die Poisson-Näherung greift.";
      }
      sn.addEventListener("input", update); sp.addEventListener("input", update);
      update();
    }
  };
};
KC_BAUSTEINE["bmgt"]=function($,fmtPct){
  /* Quelle: klausurchecker/bmgt-app-vorschau @ 33a68489fb, unverändert übernommen */
  return {
    /* K3: Basisraten-Regler (aus dem Referenz-Template) */
    basisrate: function(){
      var sl = $("ahSlider"); if(!sl) return;
      var SENS=0.90, FPR=0.05;
      function update(){
        var p=(+sl.value)/1000;
        var ppv=(SENS*p)/(SENS*p+FPR*(1-p));
        var N=1000, kranke=N*p;
        var truePos=kranke*SENS, falsePos=(N-kranke)*FPR, pos=truePos+falsePos;
        $("ahBig").innerHTML=fmtPct(ppv*100,1);
        $("ahPrev").innerHTML=fmtPct(p*100,1);
        $("ahK").style.width=(ppv*100)+"%";
        $("ahG").style.width=((1-ppv)*100)+"%";
        var note;
        if(p<=0.03){ note="Bei nur "+fmtPct(p*100,1)+" Basisrate testen von 1000 Menschen rund <b>"+Math.round(pos)+"</b> positiv, aber nur <b>"+Math.round(truePos)+"</b> sind wirklich krank. Der Test allein macht dich kaum sicherer."; }
        else if(p<0.15){ note="Steigt die Krankheit auf "+fmtPct(p*100,1)+", überwiegen die echten Kranken langsam. Ein positiver Test wiegt jetzt spürbar schwerer."; }
        else { note="Ist die Krankheit mit "+fmtPct(p*100,1)+" schon häufig, wird ein positiver Test ziemlich aussagekräftig, weil kaum noch Gesunde das Bild verzerren."; }
        $("ahNote").innerHTML=note;
        $("ahCap").textContent="von den positiv Getesteten sind wirklich krank";
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K6: Flaechen-Regler unter der Glocke, P(X <= z) = Phi(z) */
    glocke: function(){
      var sl = $("azSlider"); if(!sl) return;
      function phi(z){ /* Zelen & Severo 26.2.17, Fehler < 7.5e-8 */
        var t = 1/(1+0.2316419*Math.abs(z));
        var d = 0.3989422804014327*Math.exp(-z*z/2);
        var p = d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
        return z>=0 ? 1-p : p;
      }
      var W=560, H=210, X0=40, X1=540, Y0=178, ymax=0.42;
      function xz(z){ return X0+(z+3)/6*(X1-X0); }
      function yv(v){ return Y0-(v/ymax)*(Y0-26); }
      function dens(z){ return 0.3989422804014327*Math.exp(-z*z/2); }
      function curvePath(zFrom, zTo, closed){
        var d="", steps=72;
        for(var i=0;i<=steps;i++){
          var z=zFrom+(zTo-zFrom)*i/steps;
          d += (i===0?"M":"L")+xz(z).toFixed(1)+" "+yv(dens(z)).toFixed(1);
        }
        if(closed) d += " L"+xz(zTo).toFixed(1)+" "+Y0+" L"+xz(zFrom).toFixed(1)+" "+Y0+" Z";
        return d;
      }
      var fullPath = curvePath(-3,3,false);
      $("azCurve").setAttribute("d", fullPath);
      function update(){
        var z = (+sl.value)/100;
        var p = phi(z);
        $("azFill").setAttribute("d", curvePath(-3, z, true));
        $("azLine").setAttribute("x1", xz(z)); $("azLine").setAttribute("x2", xz(z));
        $("azBig").innerHTML = fmtPct(p*100,1);
        $("azZ").innerHTML = "z = "+z.toFixed(2).replace(".",",");
        var note;
        if(z<=-1.5){ note="Links von z = "+z.toFixed(2).replace(".",",")+" liegt nur ein kleiner Rand der Fläche. Genau so liest du &bdquo;höchstens&ldquo;-Wahrscheinlichkeiten weit unter dem Mittel ab."; }
        else if(z<1.5){ note="&Phi;("+z.toFixed(2).replace(".",",")+") = "+fmtPct(p*100,1)+": die gefärbte Fläche ist die komplette Wahrscheinlichkeit P(Z &le; z). Beim Mittelwert z = 0 sind es genau 50&nbsp;%."; }
        else { note="Ab etwa z = 1,64 liegen schon 95&nbsp;% der Fläche links. Genau diese z-Werte sind die Quantile, mit denen Kapitel 8 und 9 weiterarbeiten."; }
        $("azNote").innerHTML = note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K5 (optional): n/p-Regler Binomial */
    binom: function(){
      var sn = $("abN"), sp = $("abP"); if(!sn || !sp) return;
      var W=560, H=210, X0=34, Y0=178;
      function comb(n,k){ var r=1; for(var i=1;i<=k;i++){ r=r*(n-i+1)/i; } return r; }
      function update(){
        var n = +sn.value, p = (+sp.value)/100;
        var probs=[], max=0;
        for(var k=0;k<=n;k++){ var v=comb(n,k)*Math.pow(p,k)*Math.pow(1-p,n-k); probs.push(v); if(v>max) max=v; }
        var g = $("abBars"); var bw = Math.min(26, (540-X0)/(n+1)-4);
        var html="";
        for(var k2=0;k2<=n;k2++){
          var x = X0+(540-X0)*(k2+0.5)/(n+1)-bw/2;
          var h = max>0 ? (probs[k2]/max)*(Y0-30) : 0;
          html += "<rect x='"+x.toFixed(1)+"' y='"+(Y0-h).toFixed(1)+"' width='"+bw.toFixed(1)+"' height='"+h.toFixed(1)+"' rx='3' fill='"+(k2===Math.round(n*p)?"var(--accent)":"rgba(198,201,207,.45)")+"'/>";
        }
        g.innerHTML = html;
        $("abLbl").innerHTML = "n = "+n+", p = "+p.toFixed(2).replace(".",",")+" &nbsp;·&nbsp; Erwartungswert n&middot;p = "+(n*p).toFixed(1).replace(".",",");
        $("abNote").innerHTML = "Der höchste Stab wandert mit n&middot;p. Wächst n bei kleinem p, rückt die Verteilung nach links zusammen: genau der Bereich, in dem die Poisson-Näherung greift.";
      }
      sn.addEventListener("input", update); sp.addEventListener("input", update);
      update();
    }
  };
};
KC_BAUSTEINE["bfin"]=function($,fmtPct){
  /* Quelle: klausurchecker/bfin-app-vorschau @ 5336ef124e, unverändert übernommen */
  return {
    /* K3: Basisraten-Regler (aus dem Referenz-Template) */
    basisrate: function(){
      var sl = $("ahSlider"); if(!sl) return;
      var SENS=0.90, FPR=0.05;
      function update(){
        var p=(+sl.value)/1000;
        var ppv=(SENS*p)/(SENS*p+FPR*(1-p));
        var N=1000, kranke=N*p;
        var truePos=kranke*SENS, falsePos=(N-kranke)*FPR, pos=truePos+falsePos;
        $("ahBig").innerHTML=fmtPct(ppv*100,1);
        $("ahPrev").innerHTML=fmtPct(p*100,1);
        $("ahK").style.width=(ppv*100)+"%";
        $("ahG").style.width=((1-ppv)*100)+"%";
        var note;
        if(p<=0.03){ note="Bei nur "+fmtPct(p*100,1)+" Basisrate testen von 1000 Menschen rund <b>"+Math.round(pos)+"</b> positiv, aber nur <b>"+Math.round(truePos)+"</b> sind wirklich krank. Der Test allein macht dich kaum sicherer."; }
        else if(p<0.15){ note="Steigt die Krankheit auf "+fmtPct(p*100,1)+", überwiegen die echten Kranken langsam. Ein positiver Test wiegt jetzt spürbar schwerer."; }
        else { note="Ist die Krankheit mit "+fmtPct(p*100,1)+" schon häufig, wird ein positiver Test ziemlich aussagekräftig, weil kaum noch Gesunde das Bild verzerren."; }
        $("ahNote").innerHTML=note;
        $("ahCap").textContent="von den positiv Getesteten sind wirklich krank";
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K6: Flaechen-Regler unter der Glocke, P(X <= z) = Phi(z) */
    glocke: function(){
      var sl = $("azSlider"); if(!sl) return;
      function phi(z){ /* Zelen & Severo 26.2.17, Fehler < 7.5e-8 */
        var t = 1/(1+0.2316419*Math.abs(z));
        var d = 0.3989422804014327*Math.exp(-z*z/2);
        var p = d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
        return z>=0 ? 1-p : p;
      }
      var W=560, H=210, X0=40, X1=540, Y0=178, ymax=0.42;
      function xz(z){ return X0+(z+3)/6*(X1-X0); }
      function yv(v){ return Y0-(v/ymax)*(Y0-26); }
      function dens(z){ return 0.3989422804014327*Math.exp(-z*z/2); }
      function curvePath(zFrom, zTo, closed){
        var d="", steps=72;
        for(var i=0;i<=steps;i++){
          var z=zFrom+(zTo-zFrom)*i/steps;
          d += (i===0?"M":"L")+xz(z).toFixed(1)+" "+yv(dens(z)).toFixed(1);
        }
        if(closed) d += " L"+xz(zTo).toFixed(1)+" "+Y0+" L"+xz(zFrom).toFixed(1)+" "+Y0+" Z";
        return d;
      }
      var fullPath = curvePath(-3,3,false);
      $("azCurve").setAttribute("d", fullPath);
      function update(){
        var z = (+sl.value)/100;
        var p = phi(z);
        $("azFill").setAttribute("d", curvePath(-3, z, true));
        $("azLine").setAttribute("x1", xz(z)); $("azLine").setAttribute("x2", xz(z));
        $("azBig").innerHTML = fmtPct(p*100,1);
        $("azZ").innerHTML = "z = "+z.toFixed(2).replace(".",",");
        var note;
        if(z<=-1.5){ note="Links von z = "+z.toFixed(2).replace(".",",")+" liegt nur ein kleiner Rand der Fläche. Genau so liest du &bdquo;höchstens&ldquo;-Wahrscheinlichkeiten weit unter dem Mittel ab."; }
        else if(z<1.5){ note="&Phi;("+z.toFixed(2).replace(".",",")+") = "+fmtPct(p*100,1)+": die gefärbte Fläche ist die komplette Wahrscheinlichkeit P(Z &le; z). Beim Mittelwert z = 0 sind es genau 50&nbsp;%."; }
        else { note="Ab etwa z = 1,64 liegen schon 95&nbsp;% der Fläche links. Genau diese z-Werte sind die Quantile, mit denen Kapitel 8 und 9 weiterarbeiten."; }
        $("azNote").innerHTML = note;
      }
      sl.addEventListener("input", update);
      update();
    },
    /* K5 (optional): n/p-Regler Binomial */
    binom: function(){
      var sn = $("abN"), sp = $("abP"); if(!sn || !sp) return;
      var W=560, H=210, X0=34, Y0=178;
      function comb(n,k){ var r=1; for(var i=1;i<=k;i++){ r=r*(n-i+1)/i; } return r; }
      function update(){
        var n = +sn.value, p = (+sp.value)/100;
        var probs=[], max=0;
        for(var k=0;k<=n;k++){ var v=comb(n,k)*Math.pow(p,k)*Math.pow(1-p,n-k); probs.push(v); if(v>max) max=v; }
        var g = $("abBars"); var bw = Math.min(26, (540-X0)/(n+1)-4);
        var html="";
        for(var k2=0;k2<=n;k2++){
          var x = X0+(540-X0)*(k2+0.5)/(n+1)-bw/2;
          var h = max>0 ? (probs[k2]/max)*(Y0-30) : 0;
          html += "<rect x='"+x.toFixed(1)+"' y='"+(Y0-h).toFixed(1)+"' width='"+bw.toFixed(1)+"' height='"+h.toFixed(1)+"' rx='3' fill='"+(k2===Math.round(n*p)?"var(--accent)":"rgba(198,201,207,.45)")+"'/>";
        }
        g.innerHTML = html;
        $("abLbl").innerHTML = "n = "+n+", p = "+p.toFixed(2).replace(".",",")+" &nbsp;·&nbsp; Erwartungswert n&middot;p = "+(n*p).toFixed(1).replace(".",",");
        $("abNote").innerHTML = "Der höchste Stab wandert mit n&middot;p. Wächst n bei kleinem p, rückt die Verteilung nach links zusammen: genau der Bereich, in dem die Poisson-Näherung greift.";
      }
      sn.addEventListener("input", update); sp.addEventListener("input", update);
      update();
    }
  };
};
