/* ===== Tiempo por sesión fácil de cambiar, más tiempo = más trabajo útil, y descarga por semanas entrenadas ===== */
DURACIONES.splice(0,DURACIONES.length,45,60,75,90,105,120);

/* ---- 1. Más tiempo: primero más ejercicios, luego más series, con un tope sensato ----
   Hasta 60 min: volumen base. Con más tiempo sube el objetivo de series semanales por músculo (máx. +45 %),
   que sigue dentro de lo que la evidencia considera útil (10-20+ series por músculo y semana). */
function durBoost(min){return min>=120?1.45:min>=105?1.35:min>=90?1.25:min>=75?1.12:1;}
let _durBoostOn=0;
const _volTarget2=volTarget;
volTarget=function(p){const v=_volTarget2(p);return _durBoostOn?v*durBoost((G(p).setup||{}).duracion||60):v;};
const EXTRA_MAX=9;
function addExtras(p){
  const g=G(p);if(!g.plan||g.plan.custom)return;
  const s=g.setup;const budget=(s.duracion||60)*0.88;if(budget<60)return;
  const tgt=volTarget(p);const used={};
  g.plan.sessions.forEach(ses=>ses.slots.forEach(sl=>{used[sl.ex]=(used[sl.ex]||0)+1;}));
  const small=m=>["gemelo","abdomen","trapecio","aductores"].includes(m)?0.6:1;
  for(let pass=0;pass<20;pass++){
    let added=false;
    g.plan.sessions.forEach(ses=>{
      if(ses.slots.length>=EXTRA_MAX||listMinutes(p,ses.slots)>budget-8)return;
      const vol=plannedVolume(p);
      /* músculos de la sesión más lejos de su objetivo; se añade otra variante del mismo patrón */
      const pats=[...new Set(ses.slots.filter(sl=>EXM[sl.ex]&&EXM[sl.ex].pat!=="core").map(sl=>EXM[sl.ex].pat))]
        .map(pat=>{const ex=EX.find(e=>e.pat===pat);const m=ex?ex.prim:"";return {pat,r:(vol[m]||0)/(tgt*small(m))};})
        .filter(x=>x.r<1).sort((a,b)=>a.r-b.r);
      for(const {pat} of pats){
        const inSes=new Set(ses.slots.map(sl=>sl.ex));
        const c=EX.filter(e=>!e.imported&&e.pat===pat&&!exBlocked(p,e)&&!inSes.has(e.id));
        if(!c.length)continue;
        const slot={p:pat,sets:3};
        const best=c.map(e=>({e,sc:scoreEx(p,e,slot,used)})).sort((a,b)=>b.sc-a.sc)[0].e;
        const sl={...slot,ex:best.id,extra:1};sl.sets=Math.max(minSets(s.nivel,sl),best.C?3:2);
        ses.slots.push(sl);
        if(listMinutes(p,ses.slots)<=budget){used[best.id]=(used[best.id]||0)+1;added=true;break;}
        ses.slots.pop();
      }
    });
    if(!added)break;
  }
  /* y si aún sobra tiempo, series a lo que va más corto */
  const maxSets=s.nivel==="principiante"?3:4;
  for(let pass=0;pass<40;pass++){
    const vol=plannedVolume(p);let added=false;
    g.plan.sessions.forEach(ses=>{
      const cand=ses.slots.filter(sl=>sl.sets<maxSets&&EXM[sl.ex].pat!=="core"&&!sl.t37x)
        .map(sl=>{const m=EXM[sl.ex].prim;return {sl,r:(vol[m]||0)/(tgt*small(m))};}).filter(x=>x.r<1.05).sort((a,b)=>a.r-b.r);
      for(const c of cand){c.sl.sets++;if(listMinutes(p,ses.slots)<=budget){added=true;break;}c.sl.sets--;}
    });
    if(!added)break;
  }
}
const _buildGymPlan2=buildGymPlan;
buildGymPlan=function(p){
  _durBoostOn=1;
  try{const r=_buildGymPlan2(p);if(G(p).plan&&!G(p).plan.custom)addExtras(p);return r;}
  finally{_durBoostOn=0;}
};

/* ---- 2. Descarga por semanas ENTRENADAS, no por calendario ----
   Una semana cuenta si hiciste al menos la mitad de tus sesiones. Si paras una semana, el bloque espera.
   La semana de descarga se puede adelantar o aplazar una semana. */
function mesoState(p){
  const g=G(p);const L=(g.plan&&g.plan.mesoLen)||5;
  const ws=weekStart(today());
  if(!g.meso)return {idx:0,L,dl:false,trained:0};
  const dias=((g.setup||{}).dias||[]).length||3;const thr=Math.max(1,Math.round(dias*0.5));
  const cnt={};(g.log||[]).forEach(l=>{if(l.mine)return;const w=weekStart(l.date);cnt[w]=(cnt[w]||0)+1;});
  const skips=g.meso.skips||[];const force=g.meso.force;
  let idx=0,trained=0,guard=0;
  for(let w=g.meso.start;w<ws&&guard++<400;w=addDays(w,7)){
    const isDl=force===w||(idx===L-1&&!skips.includes(w));
    if(isDl){idx=0;trained=0;continue;}
    if(idx===L-1)continue;
    if((cnt[w]||0)>=thr){idx=Math.min(idx+1,L-1);trained++;}
  }
  if(force===ws)return {idx:L-1,L,dl:true,trained,forced:true};
  if(idx===L-1&&skips.includes(ws))return {idx:L-2,L,dl:false,trained,skipped:true};
  return {idx,L,dl:idx===L-1,trained};
}
mesoWeek=function(p){
  const st=mesoState(p);if(st.dl)return 4;
  if(st.L===5)return Math.min(3,st.idx);
  return Math.min(3,Math.floor(st.idx*4/(st.L-1)));
};
blockWeek=function(p){const g=G(p);if(!g.plan||!g.plan.mesoLen||!g.meso)return null;const st=mesoState(p);return {w:st.idx+1,L:st.L};};
function deloadCard(p){
  const g=G(p);if(!g.plan)return "";const st=mesoState(p);
  if(!st.dl)return "";
  const why=st.forced?"La adelantaste tú.":`Llevas ${st.L-1} semanas entrenando de verdad en este bloque, acercándote cada vez más al fallo. Las semanas en las que no entrenaste no cuentan.`;
  return `<div class="alert warn"><span class="dot"></span><div><b>Esta semana es de descarga</b>${why} Haces los mismos ejercicios con la mitad de series y lejos del fallo: la fatiga baja y la semana que viene rindes más. No es perder una semana, es lo que permite seguir subiendo.
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm" data-a="deloadSkip">No la necesito: aplazarla una semana</button></div></div></div>`;
}
Object.assign(A,{
  deloadNow:()=>{const g=G(P());g.meso=g.meso||{start:weekStart(today())};g.meso.force=weekStart(today());g.meso.skips=(g.meso.skips||[]).filter(w=>w!==weekStart(today()));commit();toast("Esta semana es de descarga");},
  deloadSkip:()=>{const g=G(P());if(!g.meso)return;const ws=weekStart(today());
    if(g.meso.force===ws){delete g.meso.force;commit();toast("Descarga quitada");return;}
    const prev=(g.meso.skips||[]).filter(w=>daysBetween(w,ws)<=28&&w!==ws).length;
    g.meso.skips=[...(g.meso.skips||[]),ws].slice(-12);commit();
    toast(prev?"Aplazada otra vez. Si notas el cansancio acumulado, no la aplaces más.":"Descarga aplazada una semana");}
});

/* ---- 3. Cambiar el tiempo en un toque ---- */
function durCard(p){
  const g=G(p);const s=g.setup;if(!s||!g.plan)return "";
  const cur=s.duracion||60;
  if(g.plan.custom)return `<div class="card flat"><span class="lbl">Tiempo por sesión</span><p class="small" style="margin-top:4px">Tu plan está escrito a mano y no cambia con el tiempo. Si quieres que se ajuste a los minutos que tengas, pulsa «Cambiar días, objetivo, nivel o material» y rehaz el plan automático.</p></div>`;
  return `<div class="card flat stack"><div class="row between"><span class="lbl">Tiempo por sesión</span><span class="small muted">${cur} min</span></div>
    <div class="chips wrap">${DURACIONES.map(m=>`<button class="${m===cur?"on":""}" data-a="durSet" data-v="${m}">${m}</button>`).join("")}</div>
    <p class="small muted">Con más tiempo, primero entran más ejercicios y luego más series, hasta un tope útil por músculo. Con menos, se quitan ejercicios del final, nunca series de los principales.</p></div>`;
}
A.durSet=el=>{
  const p=P();const g=G(p);const v=+el.dataset.v;if(!g.setup||g.setup.duracion===v)return;
  const before=g.plan?g.plan.sessions.map(s=>s.slots.length):[];
  const keepNext=g.next,keepMeso=g.meso?JSON.parse(JSON.stringify(g.meso)):null;
  g.setup.duracion=v;
  if(g.plan&&g.plan.sessions){g.planHist=g.planHist||[];g.planHist.unshift({date:today(),plan:JSON.parse(JSON.stringify(g.plan)),nivel:g.setup.nivel,dias:(g.setup.dias||[]).length,meta:p.meta,label:"Antes de cambiar a "+v+" min"});g.planHist=g.planHist.slice(0,6);}
  buildGymPlan(p);g.next=keepNext%Math.max(1,g.plan.sessions.length);if(keepMeso)g.meso=keepMeso;
  UI.gsel=null;commit();
  const after=g.plan.sessions.map(s=>Math.round(listMinutes(p,s.slots)));
  const ne=g.plan.sessions.map(s=>s.slots.length);
  toast(`Plan para ${v} min: ${Math.min(...ne)===Math.max(...ne)?ne[0]:Math.min(...ne)+"-"+Math.max(...ne)} ejercicios, unos ${Math.round(after.reduce((a,b)=>a+b,0)/after.length)} min por sesión`);
};
const _gymSimple2=gymSimple;
gymSimple=function(p){
  const h=_gymSimple2(p);
  return h.replace('<div class="hero">',deloadCard(p)+'<div class="hero">').replace(/(<button class="btn wide" data-a="gFull" data-v="1">)/,durCard(p)+"$1");
};
const _gymHoy2=gymHoy;
gymHoy=function(p){
  return _gymHoy2(p).replace('<div class="hero">',deloadCard(p)+durCard(p)+'<div class="hero">');
};

/* ---- 4. Peso de trabajo vs. aproximaciones, explicado en la sesión ---- */
function lightPrev(p,exId){
  const h=(G(p).log||[]).filter(l=>l.exs.some(e=>e.ex===exId));if(!h.length)return null;
  const l=h[h.length-1];const e=l.exs.find(x=>x.ex===exId);
  const ws=e.sets.filter(s=>!s.warm&&!s.t37&&s.w>0);if(ws.length<3)return null;
  const top=Math.max(...ws.map(s=>s.w));const light=ws.filter(s=>s.w<top*0.9);
  /* series más ligeras al principio y subiendo: casi seguro eran aproximaciones */
  const k=ws.findIndex(s=>s.w>=top*0.9);
  if(light.length<2||k<2||light.some(s=>ws.indexOf(s)>k))return null;
  return {id:l.id,date:l.date,top,light};
}
function workNote(p,it){
  if(!it||it.tech==="t37")return "";
  const ex=EXM[it.ex];if(!ex||!incFor(ex))return "";
  const sg=suggest(p,ex,[it.lo,it.hi],it.rir);
  const nWork=it.sets_.filter(s=>!s.warm).length;
  const wp=typeof warmupPlan==="function"?warmupPlan(p,it,sg):null;
  const w=sg&&sg.w?nf(sg.w,sg.w%1?1:0)+" kg":"el mismo peso";
  let ap;
  if(wp&&wp.sets&&wp.sets.length)ap=`Antes, las aproximaciones del recuadro (${esc(wp.txt)}): son aparte y se apuntan marcando «Serie de aproximación».`;
  else if(wp)ap="Antes, una o dos series ligeras para buscar el peso, marcadas como «Serie de aproximación».";
  else if(ex.C)ap="Hoy no hace falta aproximación: ya vienes caliente de un ejercicio parecido. Entras directo.";
  else ap="Es un ejercicio de aislamiento: sin aproximaciones, entras directo.";
  const lp=lightPrev(p,it.ex);
  const fix=lp?`<div class="alert warn" style="margin-top:8px"><span class="dot"></span><div><b>La última vez apuntaste series más ligeras como series de trabajo</b>${lp.light.map(s=>nf(s.w,s.w%1?1:0)+"×"+s.r).join(", ")} el ${fdate(lp.date)}. Si eran aproximaciones, corrígelo: así la app compara bien y no te dice que vas mejor o peor sin motivo.<div style="margin-top:8px"><button class="btn sm" data-a="fixWarm" data-id="${lp.id}" data-ex="${it.ex}">Eran aproximaciones: corregir</button></div></div></div>`:"";
  return `<div class="small wnote" style="margin:6px 0 10px;padding:10px 12px;border-radius:12px;background:rgba(127,127,127,.12);line-height:1.45"><b>Cómo se hace:</b> ${w} en las ${it.sets} series de trabajo${nWork?` (llevas ${nWork})`:""}, todas con el mismo peso. ${ap}</div>${fix}`;
}
const _viewRunner2=viewRunner;
viewRunner=function(p){
  let h=_viewRunner2(p);
  const d=G(p).draft;const it=d&&d.exs[d.cur];
  if(!it)return h;
  const note=workNote(p,it);if(!note)return h;
  const re=/(<p class="sug [^"]*">[^<]*<\/p>)/;
  return re.test(h)?h.replace(re,"$1"+note):h;
};
A.fixWarm=el=>{
  const p=P();const l=(G(p).log||[]).find(x=>x.id===el.dataset.id);if(!l)return;
  const lp=lightPrev(p,el.dataset.ex);if(!lp||lp.id!==l.id)return;
  const e=l.exs.find(x=>x.ex===el.dataset.ex);e.sets.forEach(s=>{if(lp.light.includes(s))s.warm=true;});
  UI.rnFor=null;commit();toast("Corregido: esas series cuentan como aproximaciones");
};
