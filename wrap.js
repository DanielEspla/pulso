/* «Tu año en Afina»: resumen del año a pantalla completa, por pantallas que se pasan tocando.
   Todo sale de los datos que ya guarda la app. Solo se enseña lo que hay: si no usas la dieta, no sale la dieta. */
const WR_MES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const WR_BG=["#0f3d2e,#1f7a55","#3b1d5c,#8e3b8f","#5c1d1d,#c2492f","#12355b,#2f7fc2","#4a3b0f,#c29a2f","#1d4a4a,#2fb0a3","#2b2b2b,#5a5a5a"];
function wrYear(){const t=today();const y=+t.slice(0,4);return t.slice(5,7)==="12"?y:y-1;}
function wrShow(){const t=today().slice(5);return t>="12-01"||t<="01-02";}
function wrData(p,y){
  const ys=String(y);const inY=d=>d&&d.slice(0,4)===ys;
  const ses=lgSessions(p).filter(s=>inY(s.date));
  const vol=s=>s.exs.filter(x=>!isDist(x.ex)).reduce((b,x)=>b+x.sets.filter(t=>!t.warm).reduce((c,t)=>c+(t.w||0)*(t.r||0),0),0);
  const nset=s=>s.exs.reduce((b,x)=>b+x.sets.filter(t=>!t.warm).length,0);
  const recAll=lgRecords(p).list.filter(r=>inY(r.date));
  /* músculos y ejercicios */
  const mus={},exc={};ses.forEach(s=>s.exs.forEach(x=>{const e=EXM[x.ex];if(!e)return;const n=x.sets.filter(t=>!t.warm).length;if(MUSCLES[e.prim])mus[e.prim]=(mus[e.prim]||0)+n;exc[x.ex]=(exc[x.ex]||0)+1;}));
  const topMus=Object.entries(mus).sort((a,b)=>b[1]-a[1]);const topEx=Object.entries(exc).sort((a,b)=>b[1]-a[1])[0];
  /* mejoras: primera fuerza estimada del año frente a la mejor */
  const first={},best={};ses.forEach(s=>s.exs.forEach(x=>{if(isDist(x.ex)||!EXM[x.ex])return;const ws=x.sets.filter(t=>!t.warm&&!t.t37&&t.r>0&&t.w>0);if(!ws.length)return;const b=bestE1(ws);if(first[x.ex]==null)first[x.ex]=b;best[x.ex]=Math.max(best[x.ex]||0,b);}));
  const gains=Object.keys(best).filter(k=>first[k]>0&&(exc[k]||0)>=3).map(k=>({ex:k,a:first[k],b:best[k],pct:(best[k]/first[k]-1)*100})).filter(g=>g.pct>=3).sort((a,b)=>b.pct-a.pct).slice(0,3);
  /* peso y cintura */
  const wd=Object.keys(p.weights||{}).filter(d=>inY(d)&&p.weights[d]).sort();
  const avg=ds=>ds.length?ds.reduce((a,d)=>a+p.weights[d],0)/ds.length:null;
  const w0=wd.length?avg(wd.slice(0,3)):null,w1=wd.length?avg(wd.slice(-3)):null;
  const ci=Object.entries(p.checkins||{}).filter(([w,c])=>inY(w)&&c&&c.cintura).sort((a,b)=>a[0]<b[0]?-1:1);
  const c0=ci.length?ci[0][1].cintura:null,c1=ci.length?ci[ci.length-1][1].cintura:null;
  /* dieta y compra */
  const done=Object.entries(p.done||{}).filter(([k,v])=>v&&inY(k.split(":")[0])).length;
  const tk=(p.tickets||[]).filter(t=>inY(t.d));
  /* meses */
  const months=WR_MES.map((name,m)=>{const mm=ys+"-"+String(m+1).padStart(2,"0");const sm=ses.filter(s=>s.date.slice(0,7)===mm);
    const wm=wd.filter(d=>d.slice(0,7)===mm);const rm=recAll.filter(r=>r.date.slice(0,7)===mm);
    const topR=rm.slice().sort((a,b)=>(b.b/b.pb)-(a.b/a.pb))[0];
    return {m,name,n:sm.length,min:sm.reduce((a,s)=>a+(s.min||0),0),kg:sm.reduce((a,s)=>a+vol(s),0),sets:sm.reduce((a,s)=>a+nset(s),0),rec:rm.length,topR,
      w:wm.length?avg(wm):null,done:Object.entries(p.done||{}).filter(([k,v])=>v&&k.slice(0,7)===mm).length,gasto:tk.filter(t=>t.d.slice(0,7)===mm).reduce((a,t)=>a+t.total,0)};});
  const act=months.filter(m=>m.n||m.done||m.w!=null);
  const bestM=months.slice().sort((a,b)=>b.n-a.n||b.kg-a.kg)[0];
  /* racha de semanas con entreno */
  const wks=[...new Set(ses.map(s=>weekStart(s.date)))].sort();let rs=0,rb=0,prev=null;wks.forEach(w=>{rs=prev&&daysBetween(prev,w)===7?rs+1:1;rb=Math.max(rb,rs);prev=w;});
  return {y,ses,n:ses.length,min:ses.reduce((a,s)=>a+(s.min||0),0),kg:ses.reduce((a,s)=>a+vol(s),0),sets:ses.reduce((a,s)=>a+nset(s),0),
    rec:recAll.length,gains,topMus,topEx,w0,w1,wn:wd.length,c0,c1,done,tk:tk.reduce((a,t)=>a+t.total,0),ntk:tk.length,months,act,bestM,rb,days:new Set(ses.map(s=>s.date)).size};
}
function wrTons(kg){const t=kg/1000;let eq=null;TONS_EQ.forEach(([v,s])=>{if(t>=v)eq=[v,s];});return eq?`${nf(t/eq[0],t/eq[0]<10?1:0)} veces ${eq[1]}`:null;}
function wrMonthLine(M,D,i){
  if(!M.n&&M.w==null&&!M.done)return "";
  const first=D.act[0]&&D.act[0].m===M.m;
  if(first)return M.n?"Aquí empezó todo. El primer paso es el que más cuesta, y lo diste.":"Empezaste a apuntar. Sin datos no hay plan; tú ya los tenías.";
  if(D.bestM&&D.bestM.m===M.m&&M.n)return "Tu mejor mes del año. Aquí entrenaste como nunca.";
  if(M.rec>=3)return "Mes de récords. La fuerza sube cuando la constancia se queda.";
  if(M.m===7&&M.n)return "Agosto y entrenando. Eso lo hace muy poca gente.";
  if(M.m===11)return "Cerraste el año en marcha. Diciembre no te pudo.";
  const prevM=D.months[M.m-1];
  if(prevM&&M.n>prevM.n+1)return "Subiste el ritmo respecto al mes anterior.";
  if(prevM&&M.n&&M.n<prevM.n-2)return "Mes más flojo, pero seguiste. Lo que cuenta es no soltar.";
  if(M.w!=null&&prevM&&prevM.w!=null&&M.w<prevM.w-0.4)return `Bajaste ${nf(prevM.w-M.w,1)} kg de media. Se nota.`;
  return ["Constancia pura: semana tras semana.","Sin ruido, haciendo el trabajo.","Otro mes sumando. Así se construye.","Paso a paso, sin saltarte nada."][M.m%4];
}
function wrSlides(p){
  const D=wrData(p,wrYear());const nm=esc((p.nombre||"").trim().split(" ")[0]||"");const S=[];
  const big=(v,u)=>`<div class="wr-big">${v}${u?`<small>${u}</small>`:""}</div>`;
  S.push({bg:0,h:`<div class="wr-k">Tu ${D.y} en Afina</div><h1 class="wr-h">Felicidades${nm?", "+nm:""}.</h1><p class="wr-p">Este año has hecho algo que la mayoría solo se propone en enero. Vamos a verlo.</p><p class="wr-tip">Toca para seguir</p>`});
  if(D.n){
    S.push({bg:1,h:`<div class="wr-k">El año en el gimnasio</div>${big(D.n,D.n===1?" sesión":" sesiones")}<p class="wr-p">${D.days} días distintos con las pesas. ${D.min?`Unas <b>${Math.round(D.min/60)} horas</b> entrenando, `:""}${nf(D.sets,0)} series bien hechas.</p>`});
    if(D.kg>0){const eq=wrTons(D.kg);S.push({bg:2,h:`<div class="wr-k">Peso movido</div>${big(nf(D.kg/1000,1)," toneladas")}<p class="wr-p">${eq?`Como levantar ${esc(eq)}.`:"Kilo a kilo, serie a serie."}</p>`});}
  }
  D.act.forEach((M,i)=>{
    const parts=[];if(M.n)parts.push(`<li><b>${M.n}</b> ${M.n===1?"sesión":"sesiones"}${M.kg?` · ${nf(M.kg/1000,1)} t`:""}</li>`);
    if(M.rec)parts.push(`<li><b>${M.rec}</b> ${M.rec===1?"récord":"récords"}${M.topR&&EXM[M.topR.ex]?`, el mejor en ${esc(EXM[M.topR.ex].name.toLowerCase())}`:""}</li>`);
    if(M.w!=null)parts.push(`<li>Peso medio <b>${nf(M.w,1)} kg</b></li>`);
    if(M.done)parts.push(`<li><b>${M.done}</b> comidas del plan hechas</li>`);
    if(M.gasto)parts.push(`<li><b>${eur(M.gasto)}</b> en el súper</li>`);
    S.push({bg:3+(M.m%4),h:`<div class="wr-k">Mes a mes · ${i+1} de ${D.act.length}</div><h1 class="wr-h cap">${M.name}</h1><ul class="wr-ul">${parts.join("")}</ul><p class="wr-p">${esc(wrMonthLine(M,D,i))}</p>`});
  });
  if(D.bestM&&D.bestM.n>1)S.push({bg:2,h:`<div class="wr-k">Tu mejor mes</div><h1 class="wr-h cap">${D.bestM.name}</h1><p class="wr-p"><b>${D.bestM.n} sesiones</b>${D.bestM.kg?` y ${nf(D.bestM.kg/1000,1)} toneladas`:""}. El listón para ${D.y+1} lo pusiste tú.</p>`});
  if(D.rec||D.gains.length)S.push({bg:4,h:`<div class="wr-k">Más fuerte</div>${big(D.rec,D.rec===1?" récord":" récords")}${D.gains.length?`<p class="wr-p">Lo que más ha subido tu fuerza estimada:</p><ul class="wr-ul">${D.gains.map(g=>`<li>${esc(EXM[g.ex].name)} <b>+${Math.round(g.pct)} %</b><br><span class="wr-s">de ${nf(g.a,0)} a ${nf(g.b,0)} kg de 1RM estimado</span></li>`).join("")}</ul>`:""}`});
  if(D.topMus.length){const [m,n]=D.topMus[0];const fake={prim:m,sec:D.topMus.slice(1,3).map(x=>x[0])};
    S.push({bg:5,h:`<div class="wr-k">Tu músculo del año</div><h1 class="wr-h">${esc(MUSCLES[m])}</h1><div class="wr-body"><svg viewBox="0 0 210 200" height="200"><g>${mmView(m,fake.sec,false)}</g><g transform="translate(110 0)">${mmView(m,fake.sec,true)}</g></svg></div><p class="wr-p"><b>${n} series</b>. Detrás: ${fake.sec.map(x=>esc(MUSCLES[x].toLowerCase())).join(" y ")||"el resto del cuerpo"}.</p>`});}
  if(D.topEx&&EXM[D.topEx[0]])S.push({bg:6,h:`<div class="wr-k">Tu ejercicio fetiche</div><div class="wr-ico">${exFig(D.topEx[0],120)}</div><h1 class="wr-h sm">${esc(EXM[D.topEx[0]].name)}</h1><p class="wr-p">Lo hiciste en <b>${D.topEx[1]} sesiones</b>. Una relación seria.</p>`});
  if(D.wn>=2&&D.w0&&D.w1){const dw=D.w1-D.w0;const dc=D.c0&&D.c1?D.c1-D.c0:null;
    S.push({bg:0,h:`<div class="wr-k">Tu cuerpo</div>${big((dw>0?"+":"")+nf(dw,1)," kg")}<p class="wr-p">De ${nf(D.w0,1)} a ${nf(D.w1,1)} kg${dc!=null&&Math.abs(dc)>=0.5?`, y la cintura ${dc<0?"ha bajado":"ha subido"} <b>${nf(Math.abs(dc),1)} cm</b>`:""}. ${D.wn} pesajes apuntados.</p><p class="wr-p">${dc!=null&&dc<=-2?"La cintura no miente: has perdido grasa de verdad.":dw<-1?"Menos peso y la fuerza aguantando. Bien hecho.":dw>1&&D.rec?"Más peso y más fuerza: eso es construir.":"El número es lo de menos; la tendencia es lo que manda."}</p>`});}
  if(NUTRI&&(D.done||D.ntk))S.push({bg:3,h:`<div class="wr-k">En la cocina</div>${D.done?big(D.done," comidas del plan"):""}${D.ntk?`<p class="wr-p"><b>${eur(D.tk)}</b> en ${D.ntk} ${D.ntk===1?"ticket":"tickets"} del súper.</p>`:""}<p class="wr-p">El entreno se gana en el gimnasio; el cuerpo, en el plato.</p>`});
  if(D.rb>=3)S.push({bg:1,h:`<div class="wr-k">Constancia</div>${big(D.rb," semanas")}<p class="wr-p">Tu racha más larga entrenando sin saltarte una semana. Eso no es motivación: es disciplina.</p>`});
  if(!D.n&&!D.wn&&!D.done)S.push({bg:6,h:`<div class="wr-k">${D.y}</div><h1 class="wr-h sm">Este año apenas has apuntado nada.</h1><p class="wr-p">No pasa nada: el resumen de ${D.y+1} lo escribes desde el lunes.</p>`});
  S.push({bg:2,h:`<div class="wr-k">${D.y} cerrado</div><h1 class="wr-h">Gracias por no rendirte${nm?", "+nm:""}.</h1><p class="wr-p">${D.n?`${D.n} sesiones, ${D.rec} récords y un año entero de hábitos.`:"Un año más de cuidarte."} El ${D.y+1} empieza el lunes. Nos vemos en el gimnasio.</p>
    <div class="wr-act"><button class="wr-btn" data-wr="share">Compartir mi año</button><button class="wr-btn ghost" data-wr="again">Verlo otra vez</button><button class="wr-btn ghost" data-wr="close">Cerrar</button></div>`,end:1,D});
  return S;
}
function wrShareText(D){return `Mi ${D.y} en Afina 💪\n${D.n} sesiones · ${nf(D.kg/1000,1)} toneladas · ${D.rec} récords${D.topMus[0]?`\nMúsculo del año: ${MUSCLES[D.topMus[0][0]]}`:""}${D.bestM&&D.bestM.n?`\nMejor mes: ${D.bestM.name}`:""}${D.w0&&D.w1?`\nPeso: ${nf(D.w1-D.w0,1)} kg`:""}\nA por ${D.y+1}.\nInstala Afina: ${location.origin}/instalar.html`;}
function wrOpen(){
  const p=P();if(!p)return;const S=wrSlides(p);let i=0,timer=null;
  document.getElementById("wrap")?.remove();
  const el=document.createElement("div");el.id="wrap";el.setAttribute("role","dialog");el.setAttribute("aria-label","Tu año en Afina");document.body.appendChild(el);
  const draw=()=>{const s=S[i];const [a,b]=WR_BG[s.bg].split(",");
    el.style.background=`linear-gradient(160deg,${a},${b})`;
    el.innerHTML=`<div class="wr-bars">${S.map((_,k)=>`<i class="${k<i?"done":k===i?"cur":""}"></i>`).join("")}</div><button class="wr-x" data-wr="close" aria-label="Cerrar">✕</button><div class="wr-in" key="${i}">${s.h}</div>`;
    clearTimeout(timer);if(!s.end)timer=setTimeout(()=>{if(i<S.length-1){i++;draw();}},7000);};
  el.addEventListener("click",e=>{const b=e.target.closest("[data-wr]");
    if(b){e.stopPropagation();const k=b.dataset.wr;if(k==="close"){clearTimeout(timer);el.remove();try{const q=P();q.wrapSeen=q.wrapSeen||{};q.wrapSeen[S[S.length-1].D.y]=1;save();}catch(_){}render();}
      else if(k==="again"){i=0;draw();}
      else if(k==="share"){const t=wrShareText(S[S.length-1].D);if(navigator.share)navigator.share({text:t}).catch(()=>{});else if(navigator.clipboard){navigator.clipboard.writeText(t);toast("Copiado: pégalo donde quieras");}}
      return;}
    const x=e.clientX/window.innerWidth;if(x<0.3){if(i>0){i--;draw();}}else if(i<S.length-1){i++;draw();}});
  draw();
}
A.wrapOpen=()=>wrOpen();
function wrCard(p){if(!wrShow())return "";const y=wrYear();const seen=(p.wrapSeen||{})[y];
  return `<button class="wr-card" data-a="wrapOpen"><span class="wr-ck">${seen?"Vuelve a verlo":"Nuevo"}</span><b>Tu ${y} en Afina</b><span>Tu año mes a mes: sesiones, récords, tu músculo del año y más. Disponible aquí hasta el 2 de enero.</span></button>`;}
const _viewInicioWR=viewInicio;
viewInicio=function(p){const h=_viewInicioWR(p);const c=wrCard(p);if(!c)return h;const i=h.indexOf('<div class="stack">');return i>=0?h.slice(0,i+19)+c+h.slice(i+19):c+h;};
const _viewLogrosWR=viewLogros;
viewLogros=function(p){const h=_viewLogrosWR(p);const y=wrYear();return h.replace('<div class="stack">',`<div class="stack"><button class="btn wide" data-a="wrapOpen">Ver «Tu ${y} en Afina»</button>`);};
(function(){const st=document.createElement("style");st.textContent=`
#wrap{position:fixed;inset:0;z-index:9999;color:#fff;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top) + 14px) 22px calc(env(safe-area-inset-bottom) + 24px);transition:background .5s;user-select:none;-webkit-user-select:none;overflow:hidden}
.wr-bars{display:flex;gap:4px}.wr-bars i{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.3)}.wr-bars i.done{background:#fff}
.wr-bars i.cur{background:linear-gradient(90deg,#fff 50%,rgba(255,255,255,.3) 50%);background-size:200% 100%;background-position:100% 0;animation:wrbar 7s linear forwards}
@keyframes wrbar{to{background-position:0 0}}
.wr-x{position:absolute;top:calc(env(safe-area-inset-top) + 26px);right:18px;background:rgba(0,0,0,.25);color:#fff;border:0;width:38px;height:38px;border-radius:50%;font-size:16px}
.wr-in{flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;animation:wrin .5s ease both}
@keyframes wrin{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.wr-k{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;opacity:.8;font-weight:700}
.wr-h{font-family:var(--f-display);font-size:clamp(2.4rem,11vw,3.6rem);line-height:1.02;margin:0}.wr-h.sm{font-size:clamp(1.8rem,8vw,2.6rem)}.wr-h.cap{text-transform:capitalize}
.wr-big{font-family:var(--f-display);font-size:clamp(3.6rem,19vw,6rem);line-height:.95;font-weight:700;letter-spacing:-.02em}.wr-big small{font-size:.32em;font-weight:600;letter-spacing:0;margin-left:6px}
.wr-p{font-size:1.15rem;line-height:1.45;margin:0;opacity:.95}.wr-s{font-size:.85rem;opacity:.75}
.wr-ul{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px;font-size:1.15rem}.wr-ul li{background:rgba(255,255,255,.12);border-radius:14px;padding:10px 14px}
.wr-tip{opacity:.6;font-size:.9rem;margin-top:30px}
.wr-body{background:rgba(255,255,255,.92);border-radius:20px;padding:10px;align-self:flex-start}
.wr-ico{color:#fff}.wr-ico .mmwrap{background:#fff}
.wr-act{display:flex;flex-direction:column;gap:10px;margin-top:16px}
.wr-btn{border:0;border-radius:999px;padding:15px 20px;font-size:1.05rem;font-weight:700;background:#fff;color:#111}.wr-btn.ghost{background:rgba(255,255,255,.16);color:#fff}
.wr-card{display:flex;flex-direction:column;gap:4px;text-align:left;width:100%;border:0;border-radius:20px;padding:18px;color:#fff;background:linear-gradient(135deg,#3b1d5c,#c2492f);cursor:pointer}
.wr-card b{font-family:var(--f-display);font-size:1.5rem}.wr-card span{opacity:.9;font-size:.95rem}
.wr-ck{align-self:flex-start;background:rgba(255,255,255,.22);border-radius:999px;padding:2px 10px;font-size:.75rem!important;font-weight:700;text-transform:uppercase;letter-spacing:.08em}`;document.head.appendChild(st);})();
