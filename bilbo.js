/* ===== Método Bilbo (Jesús Varela) en ejercicios de pecho y hombro ===== */
TECHS.bilbo=["Método Bilbo","Primera serie al 50 % de tu máximo: todas las repeticiones que puedas, rápidas. Cada sesión, 2,5 kg más."];
TECH_INFO.bilbo={c:"Bilbo",why:"Una serie ligera, rápida y muy larga entrena la velocidad y el aguante del músculo. Subiendo 2,5 kg cada sesión acabas moviendo con soltura pesos que antes te costaban, y al cerrar el ciclo tu máximo suele haber subido.",
  how:"Es la primera serie del ejercicio, antes de las normales. Calienta bien antes. Todas las repeticiones que puedas, bajando controlado y subiendo rápido. Para cuando la técnica falle, no cuando ya no puedas mover la barra. Después descansa 3 minutos y sigue con tus series de siempre."};
const BILBO_MIN=15,BILBO_INC=2.5;
function bilboOK(ex){return !!(ex&&!ex.imported&&ex.C&&incFor(ex)&&(ex.pat==="empuje_h"||ex.pat==="empuje_v")&&!/^(flexiones|fondos)/.test(ex.id));}
function bilboLevel(p){const s=G(p).setup;return !!(s&&s.nivel&&s.nivel!=="principiante");}
function bilboGet(p,id){const b=(G(p).bilbo||{})[id];return b&&b.on?b:null;}
function bilboRM(p,id){const h=exHistory(p,id).slice(-6);if(!h.length)return null;return Math.max(...h.map(x=>bestE1(x.sets)));}
function bilboStart(p,id){const ex=EXM[id];const rm=bilboRM(p,id);if(!rm)return null;return roundTo(rm*0.5,incFor(ex)||BILBO_INC);}
function bilboPending(p,it){const b=bilboGet(p,it.ex);if(!b)return false;return !it.sets_.some(s=>s.bilbo)&&!it.sets_.some(s=>!s.warm);}
/* que no se mezcle con otras técnicas en ese ejercicio */
const _techForBilbo=techFor;
techFor=function(p,ex,sl,wk){if(ex&&bilboGet(p,ex.id))return null;return _techForBilbo(p,ex,sl,wk);};
/* runner */
const _viewRunnerBilbo=viewRunner;
viewRunner=function(p){
  const d=G(p).draft;if(!d)return _viewRunnerBilbo(p);const it=d.exs[d.cur];const ex=it&&EXM[it.ex];
  if(!ex)return _viewRunnerBilbo(p);
  const b=bilboGet(p,it.ex);const pend=b&&bilboPending(p,it);const key=d.cur+":"+it.ex;
  if(pend&&UI.rnFor!==key){UI.rnFor=key;UI.rnW=b.w;UI.rnR="";UI.rnRir=it.rir;UI.rnWarm=false;}
  let h=_viewRunnerBilbo(p);
  if(b){const last=(b.hist||[]).slice(-1)[0];
    const box=pend?`<div class="tnow"><div class="row" style="gap:8px;align-items:center"><span class="ttag">Bilbo</span><b>Primera serie: ${nf(b.w,1)} kg</b></div>
      <span>${!(G(p).techSeen||{}).bilbo?esc(TECH_INFO.bilbo.how):`Todas las repeticiones que puedas, rápidas. Para cuando falle la técnica. Objetivo: ${BILBO_MIN} o más${last&&last.r?`; la última vez hiciste ${last.r} con ${nf(last.w,1)} kg`:""}.`}</span>
      <span class="small muted">Ciclo ${b.cyc} · sesión ${(b.hist||[]).filter(x=>x.cyc===b.cyc).length+1}. Guárdala abajo como una serie normal.</span>
      <button class="btn sm ghost" data-a="bilboSheet" data-id="${it.ex}">Ver mi ciclo</button></div>`
      :`<div class="tband"><span class="ttag">Bilbo</span><span class="small">Serie Bilbo hecha. Sigue con tus series normales.</span><button class="btn sm ghost" data-a="bilboSheet" data-id="${it.ex}">Ver ciclo</button></div>`;
    h=h.replace(/(<div class="entry">|<label class="field"><span>Peso \(kg\)<\/span>)/,box+"$1");
    if(pend){(G(p).techSeen=G(p).techSeen||{}).bilbo=1;h=h.replace(/(<label class="chk sm-chk"><input type="checkbox" data-c="rnWarm")/,'<label class="chk sm-chk" style="display:none"><input type="checkbox" data-c="rnWarm"').replace(/<div class="field"><span>¿Cuántas repeticiones más/,'<div class="field" style="display:none"><span>¿Cuántas repeticiones más').replace(/placeholder="[^"]*"( [^>]*id="rn_r")|(id="rn_r"[^>]*?)placeholder="[^"]*"/,(m,a,c)=>a!=null?`placeholder="máximas"${a}`:`${c}placeholder="máximas"`);}
  }else if(bilboOK(ex)&&bilboLevel(p)&&!it.sets_.length&&!(G(p).bilboOff||{})[it.ex]){
    h=h.replace(/(<div class="entry">)/,`<div class="row between small" style="margin:4px 0 8px"><span class="muted">¿Quieres probar el método Bilbo aquí?</span><button class="btn sm ghost" data-a="bilboOn" data-id="${it.ex}">Activar</button></div>$1`);
  }
  return h;
};
const _addSetBilbo=A.addSet;
A.addSet=()=>{const p=P();const d=G(p).draft;const it=d&&d.exs[d.cur];
  if(!(it&&bilboPending(p,it)))return _addSetBilbo();
  const n0=it.sets_.length;const wasWarm=UI.rnWarm;UI.rnWarm=true;_addSetBilbo();UI.rnWarm=wasWarm;
  if(it.sets_.length===n0)return;
  const s=it.sets_[it.sets_.length-1];s.bilbo=true;s.warm=true;s.rir=0;
  const g=G(p);const b=bilboGet(p,it.ex);const ex=EXM[it.ex];(b.hist=b.hist||[]).push({date:today(),w:s.w,r:s.r,cyc:b.cyc});
  let msg;
  if(s.r>=BILBO_MIN){b.w=roundTo(s.w+BILBO_INC,incFor(ex)||BILBO_INC);msg=`${s.r} repeticiones. Próxima sesión: ${nf(b.w,1)} kg.`;}
  else{const rm=Math.max(bilboRM(p,it.ex)||0,s.w*(1+s.r/30));const old=b.rm0||0;(b.cycles=b.cycles||[]).push({cyc:b.cyc,from:b.start,to:s.w,rm0:old,rm1:rm,n:b.hist.filter(x=>x.cyc===b.cyc).length});
    b.cyc++;b.rm0=rm;b.w=roundTo(rm*0.5,incFor(ex)||BILBO_INC);b.start=b.w;msg=`Ciclo terminado: ${s.r} repeticiones con ${nf(s.w,1)} kg. Máximo estimado: ${nf(rm,1)} kg${old?` (antes ${nf(old,1)})`:""}. Nuevo ciclo desde ${nf(b.w,1)} kg.`;}
  const sg=suggest(p,ex,[it.lo,it.hi],it.rir);UI.rnW=sg&&sg.w!=null?sg.w:"";UI.rnR="";
  UI.rest={until:Date.now()+180000,total:180,label:"Descanso tras la serie Bilbo"};commit();toast(msg);
};
/* opción también cuando hay estancamiento */
const _plateauBoxBilbo=plateauBox;
plateauBox=function(p,it){let h=_plateauBoxBilbo(p,it);if(!h)return h;const ex=EXM[it.ex];
  if(bilboOK(ex)&&bilboLevel(p)&&!bilboGet(p,it.ex))h=h.replace(/(<button class="btn sm" data-a="plRange")/,`<button class="btn sm pri" data-a="bilboOn" data-id="${it.ex}">Probar un ciclo de método Bilbo</button>$1`);
  return h;};
/* hoja del ciclo */
function bilboChart(b){const l=(b.hist||[]);if(l.length<2)return `<p class="small muted">Con dos sesiones verás aquí la evolución.</p>`;
  const W=320,H=140,pl=28,pb=18,pt=10;const mxR=Math.max(...l.map(x=>x.r),BILBO_MIN)*1.1;const n=l.length;
  const x=i=>pl+i/(n-1)*(W-pl-8),y=v=>pt+(1-v/mxR)*(H-pt-pb);
  const ln=`<polyline points="${l.map((z,i)=>x(i).toFixed(1)+","+y(z.r).toFixed(1)).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2.4"/>`+l.map((z,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(z.r).toFixed(1)}" r="3.4" fill="${z.r>=BILBO_MIN?"var(--accent)":"var(--warn)"}"/>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%"><line x1="${pl}" x2="${W-4}" y1="${y(BILBO_MIN)}" y2="${y(BILBO_MIN)}" stroke="var(--warn)" stroke-dasharray="4 4"/><text x="${pl-4}" y="${y(BILBO_MIN)+4}" text-anchor="end" font-size="10" fill="var(--muted)">15</text>${ln}</svg><div class="small muted">Repeticiones por sesión. Por debajo de la línea naranja se cierra el ciclo.</div>`;}
function sheetBilbo(){const p=P();const id=UI.bilboId;const ex=EXM[id];const b=bilboGet(p,id)||((G(p).bilbo||{})[id]);if(!b||!ex)return "";
  const cur=(b.hist||[]).filter(x=>x.cyc===b.cyc);
  return `<div class="sheet-h"><div><span class="lbl">Método Bilbo</span><h2>${esc(ex.name)}</h2></div><button class="btn ghost sm" data-a="closeSheet">Cerrar</button></div>
  <div class="stack"><div class="grid3"><div class="stat"><span class="lbl">Ciclo</span><div class="v">${b.cyc}</div></div><div class="stat"><span class="lbl">Próximo peso</span><div class="v">${nf(b.w,1)}</div><div class="d">kg</div></div><div class="stat"><span class="lbl">Máximo est.</span><div class="v">${b.rm0?nf(b.rm0,1):"—"}</div><div class="d">kg</div></div></div>
  ${bilboChart(b)}
  ${(b.cycles||[]).length?`<span class="lbl">Ciclos terminados</span>${b.cycles.map(c=>`<div class="row between small"><span>Ciclo ${c.cyc} · ${c.n} sesiones · de ${nf(c.from,1)} a ${nf(c.to,1)} kg</span><b>${c.rm0?nf(c.rm0,1)+" → ":""}${nf(c.rm1,1)} kg</b></div>`).join("")}`:""}
  ${cur.length?`<span class="lbl">Este ciclo</span>${cur.slice().reverse().map(x=>`<div class="row between small"><span>${fdate(x.date)}</span><b>${nf(x.w,1)} kg × ${x.r}</b></div>`).join("")}`:""}
  <p class="small muted">${esc(TECH_INFO.bilbo.how)}</p>
  <p class="hint">Método creado por Jesús Varela. Los estudios son pocos y pequeños: úsalo como herramienta, no como dogma. Ir al fallo cansa mucho; por eso aquí solo va en pecho y hombro.</p>
  <button class="btn ghost" data-a="bilboOff" data-id="${id}">Desactivar el método Bilbo aquí</button></div>`;}
Object.assign(A,{
  bilboOn:el=>{const p=P();const id=el.dataset.id;const ex=EXM[id];const w=bilboStart(p,id);
    if(!w){toast("Necesito al menos una sesión con peso en este ejercicio para calcular tu 50 %");return;}
    const g=G(p);g.bilbo=g.bilbo||{};const old=g.bilbo[id];g.bilbo[id]={on:true,w,start:w,cyc:old&&old.cyc?old.cyc:1,rm0:bilboRM(p,id),hist:old&&old.hist||[],cycles:old&&old.cycles||[]};
    if(g.plateauAck)g.plateauAck[id]=today();else g.plateauAck={[id]:today()};UI.rnFor=null;commit();toast(`Método Bilbo activado en ${ex.name}: empiezas con ${nf(w,1)} kg`);},
  bilboOff:el=>{const g=G(P());const id=el.dataset.id;if(g.bilbo&&g.bilbo[id])g.bilbo[id].on=false;(g.bilboOff=g.bilboOff||{})[id]=1;UI.sheet=null;UI.rnFor=null;commit();toast("Método Bilbo desactivado");},
  bilboSheet:el=>{UI.bilboId=el.dataset.id;UI.sheet=sheetBilbo;render();}
});
