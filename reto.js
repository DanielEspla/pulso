/* ===== Reto Spiderman: 90 días de 5 dominadas, 10 flexiones y 15 sentadillas ===== */
const RETO_DAYS=90,RETO_MIN=75,RETO_REPS=30;
const RETO_T=[5,10,15,20];const RETO_C={5:"var(--warn)",10:"#B58CE0",15:"#5DA9E9",20:"var(--accent)"};
function retoBtns(cls){return `<div class="rtbtns">${RETO_T.map(m=>`<button class="btn ${m===20?"pri":""} ${cls||""}" data-a="retoGo" data-m="${m}"><b>${m}</b><span>min</span></button>`).join("")}</div>`;}
const RETO_MOV="5 dominadas\n10 flexiones\n15 sentadillas";
const RETO_MOV_AD="5 dominadas adaptadas (con goma, remo invertido o negativas)\n10 flexiones\n15 sentadillas";
function retoGet(p){const r=G(p).reto;return r&&r.start?r:null;}
function retoDay(r){return Math.max(1,daysBetween(r.start,today())+1);}
function retoEnd(r){return addDays(r.start,RETO_DAYS-1);}
function retoRuns(r,min){return (r.runs||[]).filter(x=>min==null||x.min===min);}
function retoScore(x){return x.rounds+(x.reps||0)/RETO_REPS;}
function retoTxt(x){return x.rounds+(x.reps?" + "+x.reps:"")+" rondas";}
function retoDaysDone(r){const e=retoEnd(r);return new Set((r.runs||[]).filter(x=>x.date>=r.start&&x.date<=e).map(x=>x.date)).size;}
function retoFinal(r){return (r.runs||[]).find(x=>x.final);}
function retoStats(r,min){const l=retoRuns(r,min);if(!l.length)return null;const first=l[0],last=l[l.length-1];const best=l.reduce((a,x)=>retoScore(x)>retoScore(a)?x:a,l[0]);
  const ch=retoScore(last)-retoScore(first);return {n:l.length,first,last,best,ch,pct:retoScore(first)>0?ch/retoScore(first)*100:null};}
/* gráfica de evolución, una línea por versión */
function retoChart(r){
  const ls=RETO_T.map(m=>[m,retoRuns(r,m)]).filter(([m,l])=>l.length);const n=ls.reduce((a,[m,l])=>a+l.length,0);
  if(n<2)return `<p class="small muted">Cuando lo hayas hecho dos veces, aquí verás tu evolución.</p>`;
  const W=320,H=150,pl=26,pb=20,pt=10;const all=ls.flatMap(([m,l])=>l.map(retoScore));const mx=Math.max(...all,1)*1.1;
  const x=d=>pl+(Math.min(RETO_DAYS-1,Math.max(0,daysBetween(r.start,d)))/(RETO_DAYS-1))*(W-pl-6);const y=v=>pt+(1-v/mx)*(H-pt-pb);
  const line=(l,cl)=>`<polyline points="${l.map(z=>x(z.date).toFixed(1)+","+y(retoScore(z)).toFixed(1)).join(" ")}" fill="none" stroke="${cl}" stroke-width="2.4"/>${l.map(z=>`<circle cx="${x(z.date).toFixed(1)}" cy="${y(retoScore(z)).toFixed(1)}" r="3.2" fill="${cl}"/>`).join("")}`;
  const ticks=[0,Math.round(mx/2),Math.floor(mx)].map(v=>`<text x="${pl-5}" y="${y(v)+4}" text-anchor="end" font-size="10" fill="var(--muted)">${v}</text><line x1="${pl}" x2="${W-4}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`).join("");
  const days=[1,30,60,90].map(dd=>`<text x="${x(addDays(r.start,dd-1))}" y="${H-5}" text-anchor="middle" font-size="10" fill="var(--muted)">día ${dd}</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Evolución de rondas">${ticks}${days}${ls.map(([m,l])=>line(l,RETO_C[m])).join("")}</svg>
  <div class="row small" style="gap:12px;flex-wrap:wrap">${ls.map(([m])=>`<span><i class="lgd" style="background:${RETO_C[m]}"></i>${m} min</span>`).join("")}<span class="muted">Rondas completas</span></div>`;
}
function retoCal(r){
  const done=new Set((r.runs||[]).map(x=>x.date));const t=today();let h="";
  for(let i=0;i<RETO_DAYS;i++){const d=addDays(r.start,i);const c=done.has(d)?"ok":d===t?"hoy":d<t?"miss":"";h+=`<i class="rc ${c}" title="Día ${i+1}"></i>`;}
  return `<div class="rcal">${h}</div><div class="row small muted" style="gap:12px"><span><i class="rc ok"></i> hecho</span><span><i class="rc miss"></i> sin hacer</span><span><i class="rc hoy"></i> hoy</span></div>`;
}
function statBox(lab,s){if(!s)return "";const f=s.first,b=s.best,l=s.last;
  return `<div class="stack" style="gap:6px"><span class="lbl">${lab} · ${s.n} ${s.n===1?"vez":"veces"}</span><div class="grid3">
    <div class="stat"><span class="lbl">Primera</span><div class="v" style="font-size:1.05rem">${retoTxt(f)}</div><div class="d">${fdate(f.date)}</div></div>
    <div class="stat"><span class="lbl">Mejor</span><div class="v" style="font-size:1.05rem">${retoTxt(b)}</div><div class="d">${fdate(b.date)}</div></div>
    <div class="stat"><span class="lbl">Última</span><div class="v" style="font-size:1.05rem">${retoTxt(l)}</div><div class="d">${s.n>1?(s.ch>=0?"+":"")+nf(s.ch,1)+" rondas"+(s.pct!=null?" ("+(s.pct>=0?"+":"")+Math.round(s.pct)+" %)":""):fdate(l.date)}</div></div></div></div>`;}
function photoBox(r,k,lab){const src=r[k];
  return `<div class="rph">${src?`<img src="${src}" alt="${lab}">`:`<div class="rph0">${lab}<br><span class="small">sin foto</span></div>`}
    <label class="btn sm">${src?"Cambiar":"Añadir foto"}<input type="file" accept="image/*" data-c="retoFoto" data-k="${k}" hidden></label></div>`;}
function viewReto(p){
  const g=G(p);const r=retoGet(p);const st=UI.pg;
  const back=`<div class="row between"><h1>Reto Spiderman</h1><button class="btn ghost sm" data-a="pgList">Volver</button></div>`;
  const rules=`<div class="card stack"><span class="lbl">Cómo funciona</span>
    <p><b>5 dominadas, 10 flexiones y 15 sentadillas.</b> Repites rondas sin parar y cuentas cuántas haces.</p>
    <p class="small">Cada día una de las dos versiones:</p>
    <p class="small">Cada día eliges cuánto: <b>5, 10, 15 o 20 minutos</b>. El de 20 es la marca de verdad, para días sin gimnasio. El de 5 va bien al final de la rutina, como cardio. 10 y 15, según cómo vayas ese día.</p>
    <p class="small">Cada duración se registra por separado, para comparar 5 con 5, 10 con 10, y así.</p>
    <p class="small">Lo superas si lo haces al menos ${RETO_MIN} de los ${RETO_DAYS} días y haces el test final de 20 minutos. Si aún no haces dominadas, usa la versión adaptada: goma, remo invertido o negativas.</p></div>`;
  const hist=(g.retoHist||[]).slice().reverse();
  const histCard=hist.length?`<div class="card stack"><span class="lbl">Retos anteriores</span>${hist.map(h=>`<div class="row between small"><span>${fdate(h.start)} · ${h.days} días</span><b>${h.ok?"Superado":"No superado"} · ${h.first||"—"} → ${h.fin||"—"}</b></div>`).join("")}</div>`:"";
  if(!r){
    return `<div class="stack">${back}${rules}
    <div class="card stack"><span class="lbl">Punto de partida</span>
      <p class="small muted">La foto se queda solo en este móvil. Hazla de cuerpo entero, con la misma luz y la misma ropa que usarás el día 90.</p>
      <div class="rphs">${photoBox(st.tmp||{},"fotoIni","Foto de inicio")}</div>
      <div class="row"><label class="field"><span>Peso (kg)</span><input class="inp num" type="number" step="0.1" inputmode="decimal" data-rt="peso" value="${esc(st.peso!=null?st.peso:nf(currentWeight(p),1).replace(",","."))}"></label>
      <label class="field"><span>Cintura (cm)</span><input class="inp num" type="number" step="0.5" inputmode="decimal" data-rt="cint" value="${esc(st.cint!=null?st.cint:String(currentWaist(p)||""))}"></label></div>
      <button class="btn pri wide big-btn" data-a="retoStart">Empezar el reto hoy</button>
      <span class="hint">Después harás tu primer intento de 20 minutos: será tu marca del día 1.</span></div>${histCard}</div>`;
  }
  const day=retoDay(r);const t=today();const ended=t>retoEnd(r);const dd=retoDaysDone(r);const fin=retoFinal(r);
  const todayRuns=(r.runs||[]).filter(x=>x.date===t);const adapt=!!(st.adapt!=null?st.adapt:r.adapt);
  const s20=retoStats(r,20),s5=retoStats(r,5);const SS={};RETO_T.forEach(m=>SS[m]=retoStats(r,m));
  const canFinal=day>=RETO_DAYS-5&&!fin;
  const left=RETO_DAYS-Math.min(day,RETO_DAYS);const need=Math.max(0,RETO_MIN-dd);
  const ok=dd>=RETO_MIN&&!!fin;
  let head;
  if(fin||ended){
    const f20=retoRuns(r,20)[0];const dkg=r.pesoF&&r.peso0?r.pesoF-r.peso0:null,dcm=r.cintF&&r.cint0?r.cintF-r.cint0:null;
    head=`<div class="hero stack"><span class="lbl acc">${ok?"Reto superado":"Reto terminado"}</span><h2 class="disp">${ok?"¡Lo has conseguido!":fin?`Te faltaron ${need} días`:"Se acabó el plazo"}</h2>
      <p>${dd} de ${RETO_DAYS} días hechos${fin?` · de ${f20?retoTxt(f20):"—"} el día 1 a ${retoTxt(fin)} en el test final`:""}.</p>
      ${dkg!=null||dcm!=null?`<p class="small">${dkg!=null?`Peso: ${dkg>0?"+":""}${nf(dkg,1)} kg. `:""}${dcm!=null?`Cintura: ${dcm>0?"+":""}${nf(dcm,1)} cm.`:""}</p>`:""}
      <div class="rphs">${photoBox(r,"fotoIni","Día 1")}${photoBox(r,"fotoFin","Día "+RETO_DAYS)}</div>
      ${fin?`<div class="row"><label class="field"><span>Peso final (kg)</span><input class="inp num" type="number" step="0.1" inputmode="decimal" data-rf2="pesoF" value="${r.pesoF||""}"></label><label class="field"><span>Cintura final (cm)</span><input class="inp num" type="number" step="0.5" inputmode="decimal" data-rf2="cintF" value="${r.cintF||""}"></label></div>
      <button class="btn" data-a="retoMeas">Guardar medidas</button>`:""}
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-a="retoShare">Compartir resultado</button><button class="btn ghost" data-a="retoClose">Cerrar y empezar otro</button></div></div>`;
  }else{
    head=`<div class="hero stack"><span class="lbl acc">Día ${day} de ${RETO_DAYS}</span>
      <div class="bar"><i style="width:${Math.min(100,dd/RETO_DAYS*100)}%"></i></div>
      <p class="small">${dd} días hechos · ${need?`te faltan ${need} para superarlo`:"ya tienes los días: solo queda el test final"} · quedan ${left} días</p>
      ${todayRuns.length?`<div class="tnote"><span class="ttag">Hoy</span><span>Hecho: ${todayRuns.map(x=>x.min+" min, "+retoTxt(x)).join(" · ")}</span></div>`:""}
      ${canFinal?`<div class="tnow"><b>Test final</b><span>Tus 20 minutos definitivos. Después, la foto final.</span><button class="btn pri wide big-btn" data-a="retoGo" data-m="20" data-f="1">Hacer el test final</button></div>`:""}
      <label class="chk"><input type="checkbox" data-c="retoAdapt" ${adapt?"checked":""}><span>Versión adaptada <span class="small muted">· dominadas con goma, remo invertido o negativas</span></span></label>
      <span class="lbl">¿Cuántos minutos hoy?</span>${retoBtns("big")}<span class="hint">20 es tu marca completa. 5 es ideal justo al acabar la rutina.</span></div>`;
  }
  const list=(r.runs||[]).slice().reverse();
  return `<div class="stack">${back}${head}
  <div class="card stack"><span class="lbl">Tu evolución</span>${retoChart(r)}${RETO_T.slice().reverse().map(m=>statBox(m+" minutos",SS[m])).join("")}</div>
  <div class="card stack"><span class="lbl">Los ${RETO_DAYS} días</span>${retoCal(r)}</div>
  ${list.length?`<div class="card stack"><span class="lbl">Todas las veces</span>${list.map(x=>{const i=r.runs.indexOf(x);const isB=SS[x.min]&&SS[x.min].best===x;
    return `<div class="row between small" style="border-top:1px solid var(--line);padding-top:8px"><span>${fdate(x.date)} · día ${daysBetween(r.start,x.date)+1} · ${x.min} min${x.adapt?" · adaptado":""}${x.final?" · test final":""}</span><span class="row" style="gap:8px"><b>${retoTxt(x)}</b>${isB?`<span class="pill SUBIR">Mejor</span>`:""}<button class="btn ghost sm" data-a="retoDel" data-i="${i}" aria-label="Borrar">×</button></span></div>`;}).join("")}</div>`:""}
  ${!(fin||ended)?`<div class="card stack"><span class="lbl">Foto de inicio</span><div class="rphs">${photoBox(r,"fotoIni","Día 1")}</div><button class="btn ghost sm" data-a="retoQuit">Abandonar el reto</button></div>`:""}
  ${rules}${histCard}</div>`;
}
/* fotos: se reducen a 720 px y se guardan en el móvil */
function retoImg(file,cb){const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const m=720;const s=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",0.72));};im.onerror=()=>toast("No he podido leer esa imagen");im.src=rd.result;};rd.readAsDataURL(file);}
CHG.retoFoto=el=>{const f=el.files&&el.files[0];if(!f)return;const k=el.dataset.k;retoImg(f,src=>{const p=P();const r=retoGet(p);if(r){r[k]=src;commit();}else{UI.pg.tmp=UI.pg.tmp||{};UI.pg.tmp[k]=src;render();}toast("Foto guardada en este móvil");});};
CHG.retoAdapt=el=>{const r=retoGet(P());if(r){r.adapt=el.checked;commit();}};
document.addEventListener("input",e=>{const el=e.target;if(!UI.pg||UI.pg.screen!=="reto")return;if(el.dataset.rt)UI.pg[el.dataset.rt]=el.value;});
Object.assign(A,{
  retoOpen:()=>{UI.gsum=null;UI.pg={screen:"reto"};render();window.scrollTo(0,0);},
  retoStart:()=>{const p=P();const g=G(p);const st=UI.pg;const peso=parseFloat(st.peso!=null?st.peso:currentWeight(p));const cint=parseFloat(st.cint!=null?st.cint:currentWaist(p));
    g.reto={start:today(),runs:[],adapt:false,fotoIni:(st.tmp||{}).fotoIni||null,fotoFin:null,peso0:isFinite(peso)?peso:null,cint0:isFinite(cint)?cint:null};commit();toast("Reto en marcha: día 1");},
  retoGo:el=>{const p=P();const r=retoGet(p);if(!r)return;const min=+el.dataset.m;const fin=el.dataset.f==="1";
    UI.wod=wodNew({fmt:"amrap",min,name:"Reto Spiderman"+(fin?" · test final":" · "+min+" min"),mov:r.adapt?RETO_MOV_AD:RETO_MOV,reto:{min,adapt:!!r.adapt,final:fin}});UI.gsum=null;UI.pg={screen:"wod"};A.wodGo();},
  retoDel:el=>{const r=retoGet(P());const i=+el.dataset.i;const x=r&&r.runs[i];if(!x||!confirm(`¿Borrar el registro del ${fdate(x.date)} (${retoTxt(x)})?`))return;r.runs.splice(i,1);commit();},
  retoQuit:()=>{if(!confirm("¿Abandonar el reto? Se guarda en tu historial como no superado."))return;retoArchive(P());},
  retoClose:()=>{retoArchive(P());},
  retoMeas:()=>{const r=retoGet(P());document.querySelectorAll("[data-rf2]").forEach(i=>{const v=parseFloat(i.value);r[i.dataset.rf2]=isFinite(v)?v:null;});commit();toast("Medidas guardadas");},
  retoShare:()=>retoShareImg(P())
});
function retoArchive(p){const g=G(p);const r=retoGet(p);if(!r)return;const f=retoRuns(r,20)[0],fin=retoFinal(r);
  (g.retoHist=g.retoHist||[]).push({start:r.start,days:retoDaysDone(r),ok:retoDaysDone(r)>=RETO_MIN&&!!fin,first:f?retoTxt(f):null,fin:fin?retoTxt(fin):null});g.reto=null;commit();}
/* guardar el resultado del cronómetro en el reto */
const _wodSaveReto=A.wodSave;
A.wodSave=()=>{const w=UI.wod;const info=w&&w.reto?{min:w.reto.min,adapt:w.reto.adapt,final:w.reto.final,rounds:w.rounds,reps:parseInt(w.reps)||0}:null;
  const p=P();const r=retoGet(p);let prev=null;if(info&&r){const l=retoRuns(r,info.min);prev=l.length?Math.max(...l.map(retoScore)):null;}
  _wodSaveReto();
  if(info&&r){r.runs.push({date:today(),...info});const sc=retoScore(info);UI.pg={screen:"reto"};commit();window.scrollTo(0,0);
    if(prev!=null&&sc>prev)toast(`¡Mejor marca en ${info.min} minutos! ${retoTxt(info)}`);else toast(`Día ${retoDay(r)} hecho: ${retoTxt(info)}`);}
};
const _wodExitReto=A.wodExit;
A.wodExit=()=>{const w=UI.wod;_wodExitReto();if(w&&w.reto){UI.pg={screen:"reto"};render();}};
/* pantallas */
const _viewProgReto=viewProg;
viewProg=function(p){const st=UI.pg;if(st&&st.screen==="reto")return viewReto(p);
  let h=_viewProgReto(p);
  if(st&&st.screen==="list"){const i=h.indexOf('<div class="card stack"><div class="row between"><div><b>Running');if(i>=0)h=h.slice(0,i)+retoListCard(p)+h.slice(i);}
  return h;};
function retoListCard(p){const r=retoGet(p);
  return `<div class="card stack rcard"><div class="row between"><div><span class="lbl acc" style="display:block">Reto de 90 días</span><b>Reto Spiderman</b><div class="small muted">${r?`Día ${Math.min(retoDay(r),RETO_DAYS)} de ${RETO_DAYS} · ${retoDaysDone(r)} hechos`:"5 dominadas, 10 flexiones y 15 sentadillas. ¿Aguantas 90 días?"}</div></div><button class="btn ${r?"pri":""}" data-a="retoOpen">${r?"Abrir":"Ver"}</button></div></div>`;}
function retoTodayCard(p){const r=retoGet(p);if(!r)return "";if(today()>retoEnd(r)||retoFinal(r))return `<div class="card row between"><div><span class="lbl acc">Reto Spiderman</span><p class="small">Terminado. Mira tu antes y después.</p></div><button class="btn" data-a="retoOpen">Ver</button></div>`;
  const tr=(r.runs||[]).filter(x=>x.date===today());
  return `<div class="card stack"><div class="row between"><span class="lbl acc">Reto Spiderman · día ${retoDay(r)} de ${RETO_DAYS}</span><button class="btn ghost sm" data-a="retoOpen">Ver</button></div>
    ${tr.length?`<p class="small">Hoy hecho: ${tr.map(x=>x.min+" min, "+retoTxt(x)).join(" · ")}</p>`:retoBtns("")}</div>`;}
const _pgStripReto=pgStrip;
pgStrip=function(p){return retoTodayCard(p)+_pgStripReto(p);};
/* al acabar la sesión de gimnasio: 5 minutos de cardio */
const _sumReto=viewGymSummary;
viewGymSummary=function(p){let h=_sumReto(p);const r=retoGet(p);const g=G(p);
  if(r&&today()<=retoEnd(r)&&!retoFinal(r)&&!(r.runs||[]).some(x=>x.date===today()))
    h=h.replace('<div class="stack">',`<div class="stack"><div class="tnow"><b>Reto Spiderman · día ${retoDay(r)}</b><span>Remata con 5 minutos como cardio y el día cuenta: 5 dominadas, 10 flexiones y 15 sentadillas, todas las rondas que puedas.</span><button class="btn pri wide" data-a="retoGo" data-m="5">Hacer 5 minutos ahora</button></div>`);
  else if(!r&&!g.retoNo)
    h=h.replace('<div class="stack">',`<div class="stack"><div class="tnow"><b>¿Te apuntas al Reto Spiderman?</b><span>90 días de 5 dominadas, 10 flexiones y 15 sentadillas. Los días de gimnasio, solo 5 minutos al acabar, como ahora. Foto de inicio y de final para ver el cambio.</span><div class="row" style="gap:8px"><button class="btn pri" data-a="retoOpen">Ver el reto</button><button class="btn ghost sm" data-a="retoNo">No me interesa</button></div></div>`);
  return h;};
A.retoNo=()=>{G(P()).retoNo=true;commit();toast("Vale. Lo tienes en Programas si cambias de idea.");};
/* imagen para compartir */
function retoShareImg(p){const r=retoGet(p);if(!r)return;const cs=getComputedStyle(document.documentElement);const v=(k,d)=>(cs.getPropertyValue(k)||"").trim()||d;
  const bg=v("--bg","#0E1713"),ink=v("--ink","#F2F7F3"),mu=v("--muted","#B4C4BA"),ac=v("--accent","#3DBE82");
  const c=document.createElement("canvas");c.width=1080;c.height=1350;const x=c.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,1080,1350);
  const f20=retoRuns(r,20)[0],fin=retoFinal(r)||retoStats(r,20)&&retoStats(r,20).best;const dd=retoDaysDone(r);
  const done=()=>{x.fillStyle=ac;x.font="700 34px system-ui";x.fillText("RETO SPIDERMAN · 90 DÍAS",70,110);
    x.fillStyle=ink;x.font="700 78px Georgia,serif";x.fillText(`${dd} días hechos`,70,200);
    x.fillStyle=mu;x.font="400 40px system-ui";x.fillText(f20&&fin?`De ${retoTxt(f20)} a ${retoTxt(fin)} en 20 minutos`:"5 dominadas · 10 flexiones · 15 sentadillas",70,262);
    const dkg=r.pesoF&&r.peso0?r.pesoF-r.peso0:null,dcm=r.cintF&&r.cint0?r.cintF-r.cint0:null;if(dkg!=null||dcm!=null){x.fillStyle=ink;x.font="600 36px system-ui";x.fillText([dkg!=null?`Peso ${dkg>0?"+":""}${nf(dkg,1)} kg`:"",dcm!=null?`Cintura ${dcm>0?"+":""}${nf(dcm,1)} cm`:""].filter(Boolean).join("   ·   "),70,1265);}
    x.fillStyle=mu;x.font="500 26px system-ui";x.fillText("Hecho con Afina",70,1318);
    c.toBlob(b=>{const file=new File([b],"reto-spiderman.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file],title:"Reto Spiderman"}).catch(()=>{});
      else{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="reto-spiderman.png";a.click();}},"image/png");};
  const imgs=[r.fotoIni,r.fotoFin].map(s=>{if(!s)return null;const im=new Image();im.src=s;return im;});
  Promise.all(imgs.map(im=>im?new Promise(res=>{if(im.complete)res();else{im.onload=res;im.onerror=res;}}):Promise.resolve())).then(()=>{
    [[imgs[0],"Día 1"],[imgs[1],"Día 90"]].forEach(([im,lab],k)=>{const X=70+k*490,Y=320,W=450,H=880;x.fillStyle=v("--surface","#16231D");x.fillRect(X,Y,W,H);
      if(im&&im.naturalWidth){const s=Math.max(W/im.naturalWidth,H/im.naturalHeight);const w=im.naturalWidth*s,h=im.naturalHeight*s;x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.drawImage(im,X+(W-w)/2,Y+(H-h)/2,w,h);x.restore();}
      else{x.fillStyle=mu;x.font="400 32px system-ui";x.fillText("Sin foto",X+150,Y+H/2);}
      x.fillStyle="rgba(0,0,0,.55)";x.fillRect(X,Y+H-70,W,70);x.fillStyle="#fff";x.font="700 36px system-ui";x.fillText(lab,X+24,Y+H-22);});done();});
}
