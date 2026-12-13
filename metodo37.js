/* ===== Método 3/7 (Stragier y col., 2019) =====
   Mismo peso (~70 % del máximo), mini-series de 3, 4, 5, 6 y 7 repeticiones con 15 s de descanso = 1 bloque de 25.
   Dos bloques con 2:30 de descanso. Se mete solo en las rutinas: un ejercicio de aislamiento o de máquina por sesión,
   nivel intermedio o avanzado, semanas de carga (no en la de descarga) y con las técnicas de intensidad activadas. */
TECHS.t37=["Método 3/7","Mismo peso; 3, 4, 5, 6 y 7 repeticiones con 15 s entre ellas. Dos bloques con 2:30 de descanso."];
TECH_INFO.t37={c:"3/7",why:"Con descansos de 15 segundos el músculo acumula mucha fatiga con un peso moderado, y al ir subiendo de 3 a 7 repeticiones cada mini-serie se hace con buena técnica. En los estudios ha dado más fuerza y más músculo que las series clásicas con el mismo peso, y en menos tiempo.",
  how:"El mismo peso todo el ejercicio, uno que podrías mover unas 12 veces. Haz 3 repeticiones, descansa 15 s, haz 4, 15 s, 5, 15 s, 6, 15 s y 7. Eso es un bloque: guárdalo como una serie de 25. Descansa 2:30 y repite el bloque. La app te guía con el cronómetro."};
const T37_REPS=[3,4,5,6,7],T37_TOT=25,T37_REST=150;
function t37OK(p,ex,slot){
  if(!ex||ex.imported||!incFor(ex)||ex.rep==="s"||ex.rep==="m"||(typeof isDist==="function"&&isDist(ex.id)))return false;
  if(slot&&slot.main)return false;
  if(typeof bilboGet==="function"&&bilboGet(p,ex.id))return false;
  if(!ex.C)return true;
  /* compuestos solo en máquina o polea: con 15 s de descanso la técnica con barra libre se degrada */
  return ex.req.includes("poleas")||ex.req.some(r=>GYM_ITEM[r]&&GYM_ITEM[r].k==="maquina");
}
function t37Level(p){const s=G(p).setup;return !!(s&&s.tecnicas&&s.nivel&&s.nivel!=="principiante");}
const _sessionPreview37=sessionPreview;
sessionPreview=function(p,idx,wellness){
  const L=_sessionPreview37(p,idx,wellness);
  const wk=mesoWeek(p);
  if(!t37Level(p)||wk>=4||wellness==="muy")return L;
  const ses=G(p).plan.sessions[idx];
  /* el primer ejercicio apto que no vaya en superserie; siempre el mismo dentro del plan para poder progresar */
  const it=L.find(x=>!x.ss&&t37OK(p,EXM[x.ex],ses.slots[x.si]));
  if(it){it.tech="t37";it.sets=2;it.lo=T37_TOT;it.hi=T37_TOT;it.rest=T37_REST;it.rir=Math.max(1,Math.min(it.rir,2));}
  return L;
};
/* Historial propio: los bloques 3/7 no cuentan para el máximo estimado ni los récords (25 repeticiones lo inflarían) */
function t37Hist(p,id){
  return (G(p).log||[]).filter(s=>s.exs.some(e=>e.ex===id&&e.sets.some(x=>x.t37)))
    .map(s=>({date:s.date,sets:s.exs.find(e=>e.ex===id&&e.sets.some(x=>x.t37)).sets.filter(x=>x.t37)}));
}
function t37Sug(p,ex){
  const inc=incFor(ex)||2.5;const h=t37Hist(p,ex.id);const kgT=w=>nf(w,w%1?1:0)+" kg";
  if(h.length){
    const l=h[h.length-1].sets;const w=Math.max(...l.map(s=>s.w||0));const minR=Math.min(...l.map(s=>s.r));const rir=l[l.length-1].rir;
    const last=`Última vez (${fdate(h[h.length-1].date)}): ${l.map(s=>kgT(s.w||0)+" × "+s.r).join(", ")}`;
    if(l.length>=2&&minR>=T37_TOT&&(rir==null||rir>=1)){const nw=roundTo(w+inc,inc>=2?inc:0.5);return {w:nw,last,act:"up",txt:`Completaste los dos bloques con margen. Sube a ${kgT(nw)}.`};}
    if(minR<20){const nw=roundTo(w*0.93,inc>=2?inc:0.5);return {w:nw,last,act:"down",txt:`Te quedaste lejos de las 25 repeticiones. Baja a ${kgT(nw)} y completa los bloques limpios.`};}
    return {w,last,act:"same",txt:`Repite ${kgT(w)} hasta completar los dos bloques de 25 con al menos una repetición de margen en la de 7.`};
  }
  const hh=exHistory(p,ex.id).slice(-6);
  if(hh.length){const rm=Math.max(...hh.map(x=>bestE1(x.sets)));if(rm>0){const w=roundTo(rm*0.7,inc>=2?inc:0.5);
    return {w,act:"same",txt:`Peso al 70 % de tu máximo estimado: ${kgT(w)}. Es un peso que moverías unas 12 veces. El mismo para los dos bloques.`};}}
  return {w:null,act:"same",txt:"Primera vez: elige un peso que podrías mover unas 12 veces, ni más ni menos. El mismo para todo el ejercicio."};
}
/* Guía paso a paso con cronómetro de 15 s */
const _techSteps37=techSteps;
techSteps=function(p,it,nWork){
  if(it.tech!=="t37")return _techSteps37(p,it,nWork);
  const left=it.sets-nWork;if(left<=0)return null;
  const st=[];T37_REPS.forEach((r,k)=>{st.push({do:`Haz ${r} repeticiones`,btn:k<T37_REPS.length-1?"Hecho, descanso 15 s":"Hecho, bloque terminado"});
    if(k<T37_REPS.length-1)st.push({rest:15,lab:"Descanso de 15 segundos",next:`Prepárate: ahora ${T37_REPS[k+1]} repeticiones`});});
  return {title:`Bloque ${nWork+1} de ${it.sets}: método 3/7`,intro:"3, 4, 5, 6 y 7 repeticiones con el mismo peso y 15 segundos entre medias. No sueltes la postura en los descansos si es una máquina; si es con mancuernas, déjalas en el suelo.",
    steps:st,end:`Bloque completo: ${T37_TOT} repeticiones. Revisa el peso, marca cuántas te sobraban en la última y pulsa Guardar serie.${nWork===0?" Después descansas 2:30 y repites.":""}`,reps:T37_TOT};
};
const _viewRunner37=viewRunner;
viewRunner=function(p){
  const d=G(p).draft;const it=d&&d.exs[d.cur];
  if(!it||it.tech!=="t37")return _viewRunner37(p);
  const ex=EXM[it.ex];const sg=t37Sug(p,ex);const key=d.cur+":"+it.ex;
  if(UI.rnFor!==key){UI.rnFor=key;const ls=it.sets_[it.sets_.length-1];UI.rnW=ls?ls.w:(sg.w??"");UI.rnR="";UI.rnRir=it.rir;UI.rnWarm=false;}
  let h=_viewRunner37(p);
  h=h.replace(/<p class="sug [^"]*">[^<]*<\/p>/,`${sg.last?`<p class="small muted">${esc(sg.last)}</p>`:""}<p class="sug ${sg.act}">${esc(sg.txt)}</p>`)
     .replace(/(<span class="muted small">· descanso )[^<]*(<\/span>)/,"$1entre bloques 2:30$2")
     .replace(/Objetivo: 2 series ·/,"Objetivo: 2 bloques ·")
     .replace(/<span>¿Cuántas repeticiones más podrías haber hecho\?<\/span>/,"<span>En la serie de 7, ¿cuántas más podrías haber hecho?</span>");
  return h;
};
const _prevSetHint37=prevSetHint;
prevSetHint=function(p,it){return it&&it.tech==="t37"?"":_prevSetHint37(p,it);};
const _addSet37=A.addSet;
A.addSet=()=>{
  const p=P();const d=G(p).draft;const it=d&&d.exs[d.cur];
  if(!it||it.tech!=="t37"||UI.rnWarm)return _addSet37();
  const n0=it.sets_.length;_addSet37();
  if(it.sets_.length===n0)return;
  const s=it.sets_[it.sets_.length-1];s.t37=true;
  if(it.sets_.filter(x=>!x.warm).length<it.sets&&UI.rest){UI.rest={until:Date.now()+T37_REST*1000,total:T37_REST,label:"Descanso entre bloques 3/7"};}
  UI.rnR="";save();render();
};
