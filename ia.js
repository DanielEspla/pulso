/* ===== Asistente con IA (Cloudflare Workers AI), opcional y apagado de serie ===== */
const IA_MAX=40;
function iaOn(){return !!(S.ui&&S.ui.ia);}
function iaCount(){const d=(S.ui&&S.ui.iaN)||{};return d.date===today()?d.n:0;}
function iaCtx(p){
  const g=G(p);const s=g.setup||{};const L=[];
  try{L.push(`Persona: ${p.sexo==="H"?"hombre":"mujer"}, ${edadDe(p)} años, ${p.altura} cm, ${nf(currentWeight(p),1)} kg.`);}catch(e){}
  if(s.nivel)L.push(`Nivel: ${s.nivel}. Enfoque: ${s.enfoque||"-"}. Días de gimnasio por semana: ${(s.dias||[]).length}. Duración: ${s.duracion||60} min.`);
  const dol=Object.entries(s.dolor||{}).filter(([k,v])=>v).map(([k])=>JOINTS[k]).filter(Boolean);if(dol.length)L.push(`Molestias declaradas: ${dol.join(", ")}.`);
  const items=Object.entries(s.items||{}).filter(([k,v])=>v).map(([k])=>{const it=GYM_ITEMS.find(x=>x[0]===k);return it?it[1]:k;});if(items.length)L.push(`Material disponible: ${items.slice(0,30).join(", ")}.`);
  if(g.plan){try{const i=(g.next||0)%g.plan.sessions.length;const pv=sessionPreview(p,i);L.push(`Próxima sesión: ${g.plan.sessions[i].name}: `+pv.map(x=>`${EXM[x.ex].name} ${x.sets}x${x.lo}-${x.hi}${x.tech?" ("+x.tech+")":""}`).join("; ")+".");}catch(e){}}
  const d=g.draft;if(d){const it=d.exs[d.cur];L.push(`Ahora mismo está entrenando "${d.name||"sesión"}". Ejercicio actual: ${it&&EXM[it.ex]?EXM[it.ex].name:"-"}. Ejercicios de hoy: ${d.exs.map(x=>EXM[x.ex]&&EXM[x.ex].name).filter(Boolean).join(", ")}.`);}
  const log=(g.log||[]).slice(-8);if(log.length)L.push("Últimas sesiones: "+log.map(l=>`${l.date} ${l.name||""} (${l.exs.length} ejercicios, ${l.min||"?"} min${l.fb?", sensación "+l.fb:""})`).join("; ")+".");
  try{const top=["sentadilla","press_banca","peso_muerto","dominadas","press_militar","hip_thrust"].filter(id=>EXM[id]).map(id=>{const h=exHistory(p,id);if(!h.length)return null;const a=bestE1(h[0].sets),b=bestE1(h[h.length-1].sets);return `${EXM[id].name}: ${nf(a,1)} → ${nf(b,1)} kg estimados`;}).filter(Boolean);if(top.length)L.push("Fuerza: "+top.join("; ")+".");}catch(e){}
  try{const r=g.run&&g.run.dist?g.run:null;if(r)L.push(`Running: plan ${RUN_D[r.dist].n}, nivel ${RUN_LV[r.lvl].n}, semana ${runWeekNow(r)} de ${RUN_D[r.dist].weeks}.`);}catch(e){}
  try{const r=retoGet(p);if(r){const s20=retoStats(r,20);L.push(`Reto Spiderman: día ${retoDay(r)} de 90, ${retoDaysDone(r)} días hechos${s20?`, 20 min: de ${retoTxt(s20.first)} a ${retoTxt(s20.last)}`:""}.`);}}catch(e){}
  const pool=EX.filter(e=>!e.imported&&e.req.every(r=>r===""||(s.items||{})[r])).map(e=>e.name);if(pool.length)L.push("Ejercicios disponibles para cambios: "+pool.slice(0,120).join(", ")+".");
  return L.join("\n");
}
const IA_PRE=[["Ajusta mi sesión de hoy","Hoy tengo poco tiempo, unos 30 minutos. ¿Cómo adapto mi próxima sesión sin perder lo importante?"],["Me molesta algo","Hoy noto molestias. ¿Qué ejercicios de mi sesión cambio y por cuáles, para entrenar sin forzar esa zona?"],["¿Cómo voy?","Hazme un resumen de cómo voy con mis últimas sesiones: qué va bien, dónde me estanco y qué cambiarías."],["¿Por qué hago esto?","Explícame por qué mi plan tiene los ejercicios que tiene y qué trabaja cada uno."]];
function viewIA(p){
  const st=UI.pg;const h=UI.iaH||(UI.iaH=[]);const n=iaCount();
  const back=`<div class="row between"><h1>Asistente</h1><button class="btn ghost sm" data-a="pgList">Volver</button></div>`;
  return `<div class="stack">${back}
  <p class="small muted">Pregunta lo que quieras sobre tu entreno. Conoce tu plan, tu nivel y tus molestias. Es una ayuda, no un médico: ante dolor de verdad, consulta a un profesional.</p>
  ${h.length?"":`<div class="stack" style="gap:8px">${IA_PRE.map(([t,q],i)=>`<button class="btn wide" style="justify-content:flex-start" data-a="iaPre" data-i="${i}">${esc(t)}</button>`).join("")}</div>`}
  <div class="iachat">${h.map(m=>`<div class="iam ${m.r}">${m.r==="a"?iaFmt(m.t):esc(m.t)}</div>`).join("")}${UI.iaBusy?`<div class="iam a muted">Pensando…</div>`:""}</div>
  <label class="field"><span>Tu pregunta</span><textarea class="inp" rows="3" id="ia_q" placeholder="Ej.: ¿puedo hacer la tirada larga el día después de pierna?">${esc(UI.iaQ||"")}</textarea></label>
  <div class="row between"><span class="hint">${n}/${IA_MAX} preguntas hoy</span><div class="row" style="gap:8px">${h.length?`<button class="btn ghost sm" data-a="iaClear">Nueva conversación</button>`:""}<button class="btn pri" data-a="iaSend" ${UI.iaBusy?"disabled":""}>Preguntar</button></div></div></div>`;
}
function iaFmt(t){return esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/^\s*[-*•]\s+/gm,"• ").replace(/\n/g,"<br>");}
async function iaAsk(q){
  const p=P();if(!q||UI.iaBusy)return;if(iaCount()>=IA_MAX){toast("Has llegado al límite de preguntas de hoy");return;}
  const h=UI.iaH||(UI.iaH=[]);h.push({r:"u",t:q});UI.iaQ="";UI.iaBusy=true;render();
  S.ui.iaN={date:today(),n:iaCount()+1};save();
  try{const res=await fetch("api/coach",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({q,ctx:iaCtx(p),h:h.slice(0,-1).slice(-6)})});
    let j={};try{j=await res.json();}catch(e){}
    if(res.ok&&j.a)h.push({r:"a",t:j.a});else h.push({r:"a",t:j.msg||(res.status===404?"El asistente aún no está disponible en esta versión.":"No he podido responder ahora. Prueba en un rato.")});}
  catch(e){h.push({r:"a",t:"Sin conexión. El asistente necesita internet; el resto de la app sigue funcionando."});}
  UI.iaBusy=false;render();setTimeout(()=>{const c=document.querySelector(".iachat");if(c&&c.lastElementChild)c.lastElementChild.scrollIntoView({block:"nearest"});},50);
}
document.addEventListener("input",e=>{if(e.target.id==="ia_q")UI.iaQ=e.target.value;});
Object.assign(A,{
  iaOpen:()=>{if(!iaOn()){toast("Actívalo primero en Más");return;}UI.gsum=null;UI.pg={screen:"ia"};render();window.scrollTo(0,0);},
  iaPre:el=>iaAsk(IA_PRE[+el.dataset.i][1]),
  iaSend:()=>{const el=document.getElementById("ia_q");iaAsk((el?el.value:UI.iaQ||"").trim());},
  iaClear:()=>{UI.iaH=[];render();},
  iaToggle:()=>{S.ui=S.ui||{};if(!S.ui.ia&&!confirm("El asistente envía tu pregunta y un resumen de tu entreno (sin nombre ni fotos) a Cloudflare Workers AI para responder. No lo guardamos. ¿Activarlo?"))return;S.ui.ia=!S.ui.ia;commit();toast(S.ui.ia?"Asistente activado. Lo tienes en Entreno.":"Asistente desactivado");}
});
const _viewProgIA=viewProg;
viewProg=function(p){const st=UI.pg;if(st&&st.screen==="ia")return viewIA(p);return _viewProgIA(p);};
const _pgStripIA=pgStrip;
pgStrip=function(p){return (iaOn()?`<div class="card row between"><div><span class="lbl acc">Asistente</span><p class="small">Pregunta sobre tu plan, ajusta la sesión o mira cómo vas.</p></div><button class="btn" data-a="iaOpen">Preguntar</button></div>`:"")+_pgStripIA(p);};
const _displayCardIA=displayCard;
displayCard=function(){return _displayCardIA()+`<div class="card stack" style="margin-top:12px"><div class="row between"><div><span class="lbl">Asistente con IA</span><p class="small muted">${iaOn()?"Activado. Lo tienes en Entreno.":"Apagado. Si lo activas, tus preguntas y un resumen de tu entreno se envían a Cloudflare para responder. Sin nombre ni fotos."}</p></div><button class="btn ${iaOn()?"":"pri"}" data-a="iaToggle">${iaOn()?"Desactivar":"Activar"}</button></div></div>`;};
