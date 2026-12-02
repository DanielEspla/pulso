/* ===== Running por distancia: 5K, 10K, media y maratón, con niveles, semanas, ritmos y reparto con el gimnasio ===== */
PE("carrera_calent","Calentamiento trotando","carrera","cardio","m",0,"r1","Muy suave, más lento que tu ritmo de charla|Al final, 3 o 4 aceleraciones cortas de 15 segundos|Sirve para llegar a las series con el cuerpo listo","Saltarse el calentamiento y empezar las series en frío");
PE("carrera_vuelta","Vuelta a la calma","carrera","cardio","m",0,"r1","Trote muy suave o caminar rápido|Deja que el pulso baje poco a poco|Después, estira suave si te apetece","Parar en seco tras un esfuerzo fuerte");
PE("carrera_larga","Tirada larga","carrera","cardio","m",0,"r1 k1","Ritmo de charla de principio a fin|Lleva agua si pasas de una hora|Si es tu tirada más larga, mejor terreno llano","Hacerla rápida: la tirada larga es para aguantar, no para correr");
PE("carrera_prog","Progresivos (aceleraciones)","carrera","cardio","m",0,"r1","Aceleras poco a poco hasta un ritmo rápido pero suelto|Zancada amplia y relajada|Caminas o trotas para recuperar del todo","Ir al máximo: son para soltar las piernas, no para cansarte");
PE("carrera_prueba","Prueba: tu carrera objetivo","carrera","cardio","m",0,"r1 k1","Los primeros kilómetros, algo más lento de lo que te pide el cuerpo|Bebe en cada avituallamiento si pasa de una hora|Disfrútala: el trabajo ya está hecho","Salir demasiado rápido por la emoción de la salida");
PE("carrera_test","Test de ritmo (contrarreloj)","carrera","cardio","m",0,"r1 k1","Calienta 10 minutos antes|Ritmo lo más rápido que puedas mantener toda la distancia|Anota el tiempo: con él la app calcula tus ritmos","Empezar a tope y tener que parar");
repUnit=function(ex){return ex.rep==="m"?["Metros","metros",60000,"los metros"]:ex.rep==="s"?["Segundos","segundos",7200,"los segundos"]:["Repeticiones","repeticiones",300,"las repeticiones"];};

const RUN_D={
  "5k":{n:"5 km",km:5,weeks:8,lr:[[3,6],[5,9],[7,12]],iv:[[200,400],[400,800],[400,1000]],ivN:[[5,8],[6,8],[6,10]],tp:[[0,0],[2,4],[3,6]],taper:1},
  "10k":{n:"10 km",km:10,weeks:10,lr:[[5,11],[7,14],[9,17]],iv:[[400,800],[800,1000],[1000,1600]],ivN:[[4,6],[5,7],[5,8]],tp:[[0,0],[3,6],[4,8]],taper:2},
  "21k":{n:"Media maratón",km:21.1,weeks:12,lr:[[8,18],[10,20],[12,22]],iv:[[800,1000],[1000,1600],[1000,2000]],ivN:[[4,6],[4,7],[5,8]],tp:[[0,0],[4,8],[5,10]],taper:2},
  "42k":{n:"Maratón",km:42.2,weeks:16,lr:[[12,30],[14,32],[16,34]],iv:[[1000,1600],[1600,2000],[1600,3000]],ivN:[[3,5],[4,6],[4,7]],tp:[[0,0],[6,12],[8,16]],taper:2}
};
const RUN_LV=[
  {n:"Empezar",d:"Para acabar la distancia con buenas sensaciones. 3 carreras por semana."},
  {n:"Mejorar",d:"Ya la has corrido y quieres bajar tu marca. 4 carreras por semana."},
  {n:"Competir",d:"Llevas tiempo corriendo y vas a por tu mejor tiempo. 5 carreras por semana."}
];
const RUN_REF_D=[[1,"1 km"],[3,"3 km"],[5,"5 km"],[10,"10 km"],[21.1,"Media maratón"],[42.2,"Maratón"]];

function rKm(x){return Math.round(x*2)/2;}
function rM(x,st){return Math.round(x/st)*st;}
function lerp(a,b,f){return a+(b-a)*f;}
function runF(D,w){const B=D.weeks-D.taper;if(w>B)return 1;const f=B>1?(w-1)/(B-1):1;
  if(w%4===0&&w<B)return Math.max(0,(w-2)/(B-1))*0.85;return f;}
/* tiempos y ritmos */
function runParseT(s){s=String(s||"").trim().replace(",",".");const m=s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);if(m)return m[3]!=null?+m[1]*3600+ +m[2]*60+ +m[3]:+m[1]*60+ +m[2];const n=parseFloat(s);return isFinite(n)&&n>0?n*60:NaN;}
function runFmt(sec){sec=Math.round(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?`${h}:${pad(m)}:${pad(s)}`:`${m}:${pad(s)}`;}
function paceTxt(sec,m){if(!(sec>0&&m>0))return "";const p=sec/(m/1000);return `${Math.floor(p/60)}:${pad(Math.round(p%60)===60?59:Math.round(p%60))}/km`;}
function riegel(t1,d1,d2){return t1*Math.pow(d2/d1,1.06);}
function runPaces(g){const r=g.run&&g.run.ref;if(!r||!(r.t>0))return null;
  const pk=d=>riegel(r.t,r.d,d)/d;const p5=pk(5),p10=pk(10),p21=pk(21.1),p42=pk(42.2);
  return {p5,p10,p21,p42,suave:[p10+60,p10+90],tempo:[p21-5,p21+5],rapido:[p5-8,p5+2],medio:[p5-3,p5+5],largo:[p10+5,p10+15],pred:{5:pk(5)*5,10:pk(10)*10,21.1:p21*21.1,42.2:p42*42.2}};}
function pTxt(s){return `${Math.floor(s/60)}:${pad(Math.round(s%60)%60)}`;}
function pRange(a){return a?`${pTxt(a[0])}-${pTxt(a[1])}/km`:"";}
function itemPace(g,ex,lo){const P=runPaces(g);if(!P)return "";
  if(["carrera_z2","carrera_calent","carrera_vuelta","carrera_larga"].includes(ex))return pRange(P.suave);
  if(ex==="carrera_tempo")return pRange(P.tempo);
  if(ex==="carrera_int")return pRange(lo<=600?P.rapido:lo<=1200?P.medio:P.largo);
  if(ex==="carrera_prueba"){const k=(g.run&&RUN_D[g.run.dist]||{}).km;return k?pTxt(P.pred[k]/k)+"/km":"";}
  return "";}

/* sesiones de una semana */
function runWeek(dist,lvl,w){
  const D=RUN_D[dist];const W=D.weeks;const f=runF(D,w);const last=w===W;const preTaper=D.taper===2&&w===W-1;
  const L=D.lr[lvl];let long=rKm(lerp(L[0],L[1],f));if(preTaper)long=rKm(L[1]*0.6);
  const easy=Math.max(3,rKm(long*(lvl===2?0.5:0.55)));const wu=lvl===0?1500:2000,cd=1000;
  const ivD=rM(lerp(D.iv[lvl][0],D.iv[lvl][1],f),100);let ivN=Math.round(lerp(D.ivN[lvl][0],D.ivN[lvl][1],f));if(last||preTaper)ivN=Math.max(3,Math.round(ivN*0.6));
  const ivR=ivD<=400?75:ivD<=800?90:ivD<=1200?120:150;
  const tpKm=rKm(lerp(D.tp[lvl][0],D.tp[lvl][1],f)*(preTaper?0.7:1));
  const S=[];
  const easyS=(k,n)=>({k:"easy",n:n||"Rodaje suave",exs:[{ex:"carrera_z2",sets:1,lo:k*1000,hi:k*1000,rest:0}],txt:`${nf(k,1)} km a ritmo de charla`});
  const series=()=>{if(lvl===0&&w<=2)return {k:"q",n:"Rodaje con progresivos",exs:[{ex:"carrera_z2",sets:1,lo:easy*1000,hi:easy*1000,rest:0},{ex:"carrera_prog",sets:6,lo:100,hi:100,rest:60}],txt:`${nf(easy,1)} km suaves y 6 aceleraciones de 100 m`};
    return {k:"q",n:"Series",exs:[{ex:"carrera_calent",sets:1,lo:wu,hi:wu,rest:60},{ex:"carrera_int",sets:ivN,lo:ivD,hi:ivD,rest:ivR},{ex:"carrera_vuelta",sets:1,lo:cd,hi:cd,rest:0}],txt:`${ivN} × ${ivD} m con ${ivR} s de descanso, con calentamiento y vuelta a la calma`};};
  const tempo=()=>({k:"q",n:"Ritmo umbral",exs:[{ex:"carrera_calent",sets:1,lo:wu,hi:wu,rest:60},{ex:"carrera_tempo",sets:1,lo:tpKm*1000,hi:tpKm*1000,rest:0},{ex:"carrera_vuelta",sets:1,lo:cd,hi:cd,rest:0}],txt:`${nf(tpKm,1)} km a ritmo umbral, con calentamiento y vuelta a la calma`});
  const longS=()=>last?{k:"race",n:"Día de la prueba",exs:[{ex:"carrera_prueba",sets:1,lo:D.km*1000,hi:D.km*1000,rest:0}],txt:`${D.n}: ¡a por ella!`}
    :{k:"long",n:"Tirada larga",exs:[{ex:"carrera_larga",sets:1,lo:long*1000,hi:long*1000,rest:0}],txt:`${nf(long,1)} km suaves`};
  if(lvl===0){S.push(easyS(easy),series(),longS());}
  else if(lvl===1){S.push(easyS(easy),series());if(!last)S.push(tempo());else S.push(easyS(Math.max(3,rKm(easy*0.7)),"Rodaje corto"));S.push(longS());}
  else{S.push(easyS(easy),series(),easyS(rKm(easy*0.8),"Rodaje de recuperación"));if(!last)S.push(tempo());else S.push(easyS(Math.max(3,rKm(easy*0.6)),"Rodaje corto"));S.push(longS());}
  if(last&&lvl===0)S[0]=easyS(Math.max(3,rKm(easy*0.7)),"Rodaje corto");
  return S;
}
/* fuerza para corredores */
function runStrength(p,lvl,w,hasGym,D){
  const taper=w>D.weeks-D.taper;if(taper&&w===D.weeks)return [];
  const s2=taper?2:3;
  if(hasGym)return [{k:"str",n:"Complemento de corredor",short:1,exs:[{ex:"rumano_unilateral",sets:2,lo:8,hi:10,rest:60},{ex:"gemelo_pie",sets:s2,lo:12,hi:15,rest:45},{ex:"dorsiflexion",sets:2,lo:15,hi:20,rest:30},...(lvl>0?[{ex:"box_jump",sets:3,lo:5,hi:5,rest:60}]:[])],txt:"20 minutos: una pierna, gemelo, tibial"+(lvl>0?" y saltos":"")+". Añádelo al final de una sesión de gimnasio."}];
  const ses={k:"str",n:"Fuerza para corredores",exs:[{ex:"bulgara",sets:s2,lo:8,hi:10,rest:75},{ex:"peso_muerto_rumano_mancuernas",sets:s2,lo:8,hi:10,rest:75},{ex:"step_up",sets:2,lo:10,hi:12,rest:60},{ex:"gemelo_pie",sets:s2,lo:12,hi:15,rest:45},{ex:"dorsiflexion",sets:2,lo:15,hi:20,rest:30},{ex:"plancha",sets:3,lo:30,hi:45,rest:45},...(lvl>0?[{ex:"box_jump",sets:3,lo:5,hi:5,rest:60}]:[])],txt:"Piernas de una en una, gemelo, tibial y core"+(lvl>0?", con saltos":"")+". 35-40 minutos."};
  return taper?[ses]:[ses,{...ses,n:"Fuerza para corredores (2)"}];
}
/* reparto en la semana */
function runSchedule(p,items){
  const g=G(p);const gym=(g.plan&&g.setup?g.setup.dias:[])||[];const day=Array.from({length:7},(_,i)=>({i,gym:gym.includes(i),it:[]}));
  const used=i=>day[i].it.length>0;const hard=i=>day[i].it.some(x=>x.k==="q"||x.k==="long"||x.k==="race");
  const pick=(score)=>{let best=-1,bs=-1e9;for(let i=0;i<7;i++){const s=score(i);if(s>bs){bs=s;best=i;}}return best;};
  const longs=items.filter(x=>x.k==="long"||x.k==="race"),qs=items.filter(x=>x.k==="q"),es=items.filter(x=>x.k==="easy"),ss=items.filter(x=>x.k==="str");
  longs.forEach(x=>{const d=pick(i=>(day[i].gym?0:20)+(i===6?6:i===5?5:i)-(used(i)?50:0));day[d].it.push(x);});
  const L=day.findIndex(d=>d.it.some(x=>x.k==="long"||x.k==="race"));
  qs.forEach(x=>{const d=pick(i=>{let s=(day[i].gym?0:20)-(used(i)?50:0);if(L>=0&&i===(L+6)%7)s-=15;if(L>=0&&i===(L+1)%7)s-=8;
      for(let k=0;k<7;k++)if(hard(k)){const dist=Math.min(Math.abs(k-i),7-Math.abs(k-i));s+=dist*3;}
      if(day[(i+6)%7].gym)s-=3;return s;});day[d].it.push(x);});
  es.forEach(x=>{const d=pick(i=>(day[i].gym?0:20)-(used(i)?30:0)-(hard((i+6)%7)?0:0)+(hard((i+6)%7)?6:0));day[d].it.push(x);});
  ss.forEach(x=>{const d=pick(i=>{if(x.short)return day[i].gym?20-(day[i].it.length*5):-50;let s=-(day[i].it.some(y=>y.k!=="easy")?40:0)-(day[i].gym?30:0);if(hard((i+1)%7))s-=12;if(day[i].it.some(y=>y.k==="easy"))s+=8;if(!used(i))s+=5;return s;});day[d].it.push(x);});
  return day;
}
function runGet(p){const g=G(p);return g.run||null;}
function runWeekNow(r){if(!r||!r.start)return 1;const D=RUN_D[r.dist];const n=Math.floor((Date.parse(today())-Date.parse(r.start))/(7*864e5))+1;return Math.max(1,Math.min(D.weeks,n));}
function runKey(r,w,i){return `run:${r.dist}:${r.lvl}:${w}:${i}`;}
function runDone(p,key){return (G(p).log||[]).some(l=>l.mine===key);}
function runItems(p,r,w){const D=RUN_D[r.dist];const hasGym=!!(G(p).plan&&G(p).setup);return [...runWeek(r.dist,r.lvl,w),...runStrength(p,r.lvl,w,hasGym,D)].map((x,i)=>({...x,i}));}
function runLog(p){return (G(p).log||[]).filter(l=>typeof l.mine==="string"&&l.mine.indexOf("run:")===0);}

function viewRun(p){
  const g=G(p);const st=UI.pg;const r=g.run&&g.run.dist?g.run:null;
  const dist=st.dist||(r&&r.dist)||"10k";const lvl=st.lvl!=null?st.lvl:(r?r.lvl:0);const D=RUN_D[dist];
  const active=r&&r.dist===dist&&r.lvl===lvl;
  const back=`<div class="row between"><h1>Running</h1><button class="btn ghost sm" data-a="pgList">Volver</button></div>`;
  const seg=`<div class="field"><span>Distancia objetivo</span><div class="seg">${Object.entries(RUN_D).map(([k,v])=>`<button class="${k===dist?"on":""}" data-a="runDist" data-v="${k}">${k==="21k"?"Media":k==="42k"?"Maratón":v.n.replace(" km","K")}</button>`).join("")}</div></div>
    <div class="field"><span>Nivel</span><div class="seg">${RUN_LV.map((v,i)=>`<button class="${i===lvl?"on":""}" data-a="runLvl" data-v="${i}">${v.n}</button>`).join("")}</div><span class="hint">${RUN_LV[lvl].d} Plan de ${D.weeks} semanas.</span></div>`;
  const P=runPaces(g);
  const paces=`<div class="card stack"><span class="lbl">Tus ritmos</span>
    ${P?`<div class="grid3"><div class="stat"><span class="lbl">Suave</span><div class="v" style="font-size:1.05rem">${pRange(P.suave)}</div></div><div class="stat"><span class="lbl">Umbral</span><div class="v" style="font-size:1.05rem">${pRange(P.tempo)}</div></div><div class="stat"><span class="lbl">Series cortas</span><div class="v" style="font-size:1.05rem">${pRange(P.rapido)}</div></div></div>
      <div class="small muted">Tiempos que podrías hacer hoy: 5 km ${runFmt(P.pred[5])} · 10 km ${runFmt(P.pred[10])} · media ${runFmt(P.pred[21.1])} · maratón ${runFmt(P.pred[42.2])}. Es una estimación con la fórmula de Riegel: en maratón suele ser optimista si no has hecho tiradas largas.</div>`
    :`<p class="small muted">Dime una carrera o un test reciente y te calculo a qué ritmo hacer cada entreno. Sin esto, guíate por sensaciones: suave es poder hablar, umbral es frases cortas, series es rápido pero controlado.</p>`}
    <div class="row" style="gap:8px;flex-wrap:wrap"><select class="inp" data-rf="d" style="max-width:150px">${RUN_REF_D.map(([k,t])=>`<option value="${k}" ${(st.rd||(g.run&&g.run.ref&&g.run.ref.d)||5)==k?"selected":""}>${t}</option>`).join("")}</select>
    <input class="inp num" data-rf="t" placeholder="mm:ss o h:mm:ss" value="${esc(st.rt||"")}" style="max-width:150px"><button class="btn sm" data-a="runRef">Calcular</button></div></div>`;
  if(!active)return `<div class="stack">${back}<p class="muted">Planes por distancia que suben poco a poco el volumen, con una semana más suave cada cuatro y una bajada de carga antes de la prueba. Se encajan con tus días de gimnasio.</p>${seg}
    <div class="card stack"><span class="lbl">Cómo es una semana</span>${runWeek(dist,lvl,Math.ceil(D.weeks/2)).map(s=>`<div class="row between small"><b>${esc(s.n)}</b><span class="muted" style="text-align:right">${esc(s.txt)}</span></div>`).join("")}
    <p class="hint">Ejemplo de la semana ${Math.ceil(D.weeks/2)}. Más fuerza para corredores${g.plan?" (un complemento corto, porque ya vas al gimnasio)":" dos veces por semana"}.</p>
    <button class="btn pri wide" data-a="runStart">${r?"Cambiar a este plan":"Empezar este plan"}</button>${r?`<span class="hint">Ahora sigues ${RUN_D[r.dist].n}, nivel ${RUN_LV[r.lvl].n}. Tus carreras guardadas no se pierden.</span>`:""}</div>
    ${lvl===0?`<div class="alert"><span class="dot"></span><div><b>Si aún no corres 20 minutos seguidos</b>Las primeras semanas alterna 2 minutos corriendo y 1 andando hasta completar la distancia. Cuenta igual.</div></div>`:""}
    ${dist==="42k"&&lvl===0?`<div class="alert warn"><span class="dot"></span><div><b>Antes de un maratón</b>Lo prudente es haber terminado antes una media maratón. Si no, empieza por 10 km o media.</div></div>`:""}
    ${paces}${runEvidence()}</div>`;
  const wNow=runWeekNow(r);const w=Math.max(1,Math.min(D.weeks,st.w||wNow));const items=runItems(p,r,w);const sch=runSchedule(p,items);
  const kind=x=>x.k==="q"?"Calidad":x.k==="long"?"Larga":x.k==="race"?"Prueba":x.k==="str"?"Fuerza":"Suave";
  const weekLbl=w===D.weeks?"Semana de la prueba":w>D.weeks-D.taper?"Bajada de carga antes de la prueba":w%4===0?"Semana de descarga: algo más suave para asimilar":"";
  const done=items.filter(x=>runDone(p,runKey(r,w,x.i))).length;
  const rest=sch.filter(d=>!d.gym&&!d.it.length).length;
  const lg=runLog(p);const recent=lg.slice(-6).reverse();
  return `<div class="stack">${back}${seg}
  <div class="card stack"><div class="row between"><button class="btn sm" data-a="runW" data-v="${w-1}" ${w<=1?"disabled":""}>←</button><div style="text-align:center"><span class="lbl">Semana ${w} de ${D.weeks}</span><div class="small muted">${w===wNow?"Esta semana":w<wNow?"Semana pasada":"Próximamente"} · ${done}/${items.length} hechas</div></div><button class="btn sm" data-a="runW" data-v="${w+1}" ${w>=D.weeks?"disabled":""}>→</button></div>
    ${weekLbl?`<div class="tnote"><span class="ttag">Ojo</span><span>${weekLbl}</span></div>`:""}
    ${sch.map(d=>`<div class="rday"><div class="rdn">${DIAS3[d.i]}</div><div class="stack" style="gap:6px;flex:1">
      ${d.gym?`<div class="small"><b>Gimnasio</b> <span class="muted">· tu plan de fuerza</span></div>`:""}
      ${d.it.map(x=>{const key=runKey(r,w,x.i);const ok=runDone(p,key);return `<div class="rit ${x.k}"><div class="row between"><span><span class="rk">${kind(x)}</span> <b>${esc(x.n)}</b></span>${ok?`<span class="pill SUBIR">Hecha</span>`:""}</div>
        <div class="small muted">${esc(x.txt)}${P&&x.k!=="str"?" · "+esc(itemPace(g,x.exs[x.exs.length>1?1:0].ex,x.exs[x.exs.length>1?1:0].lo)):""}</div>
        ${d.gym&&x.k!=="str"?`<div class="small warnc">Mismo día que el gimnasio: mejor en otro momento del día o justo después de las pesas.</div>`:""}
        <button class="btn sm ${ok?"":"pri"}" data-a="runGo" data-w="${w}" data-i="${x.i}">${ok?"Repetir":"Empezar"}</button></div>`;}).join("")}
      ${!d.gym&&!d.it.length?`<div class="small muted">Descanso</div>`:""}</div></div>`).join("")}
    ${rest<1?`<div class="alert warn"><span class="dot"></span><div><b>Sin día libre</b>Con tu gimnasio y las carreras no te queda ningún día de descanso. Quita un día de gimnasio en su configuración o elige un nivel con menos carreras.</div></div>`:""}
    <p class="hint">Puedes mover las sesiones de día. Reglas: no hagas series o umbral el día antes de la tirada larga, y deja al menos un día entre dos sesiones duras.</p></div>
  ${recent.length?`<div class="card stack"><span class="lbl">Tus últimas carreras</span>${recent.map(l=>{const ms=l.exs.filter(e=>EXM[e.ex]&&EXM[e.ex].pat==="carrera").flatMap(e=>e.sets.map(s=>({...s,ex:e.ex})));const m=ms.reduce((a,s)=>a+s.r,0);const t=ms.reduce((a,s)=>a+(s.t||0),0);const tm=ms.filter(s=>s.t).reduce((a,s)=>a+s.r,0);
      return `<div class="row between small"><span>${fdate(l.date)} · ${esc((l.name||"").replace(/^Running · /,""))}</span><b>${nf(m/1000,1)} km${t&&tm?" · "+paceTxt(t,tm):""}</b></div>`;}).join("")}</div>`:""}
  ${paces}
  <div class="row"><button class="btn ghost sm" data-a="runStop">Dejar este plan</button></div>
  ${runEvidence()}</div>`;
}
function runEvidence(){return `<div class="card stack"><span class="lbl">Qué respalda este plan</span><p class="muted small">La mayor parte del volumen es suave y una parte pequeña es intensa, el reparto que siguen los corredores de resistencia de nivel. El volumen sube poco a poco, con una semana de descarga cada cuatro. Las dos últimas semanas (la última en 5 km) se recorta el volumen casi a la mitad sin quitar las series, que es la forma de bajar carga que más mejora el resultado. La fuerza de piernas, con cargas pesadas y saltos, mejora la economía de carrera: gastas menos energía al mismo ritmo. Los ritmos salen de la fórmula de Riegel y son orientativos: manda cómo te encuentras.</p></div>`;}

const _viewProgRun=viewProg;
viewProg=function(p){
  const st=UI.pg;if(st&&st.screen==="run")return viewRun(p);
  let h=_viewProgRun(p);
  if(st&&st.screen==="list"){const g=G(p);const r=g.run&&g.run.dist?g.run:null;
    const card=`<div class="card stack"><div class="row between"><div><b>Running</b><div class="small muted">${r?`${RUN_D[r.dist].n} · ${RUN_LV[r.lvl].n} · semana ${runWeekNow(r)} de ${RUN_D[r.dist].weeks}`:"5K, 10K, media y maratón, encajado con tu gimnasio"}</div></div><button class="btn ${r?"pri":""}" data-a="runOpen">Abrir</button></div></div>`;
    const i=h.indexOf('<div class="card stack"><div class="row between"><div><b>WOD');h=i>=0?h.slice(0,i)+card+h.slice(i):h;}
  return h;
};
/* runner: tiempo en carreras y ritmo objetivo */
const _viewRunnerRun=viewRunner;
viewRunner=function(p){
  let h=_viewRunnerRun(p);const d=G(p).draft;if(!d)return h;const it=d.exs[d.cur];const ex=it&&EXM[it.ex];
  if(ex&&ex.pat==="carrera"){
    const pc=itemPace(G(p),it.ex,it.lo);
    if(pc)h=h.replace(/(<p class="small good">Series del objetivo|<div class="entry">)/,`<div class="tnote"><span class="ttag">Ritmo</span><span>Objetivo: ${pc}${it.lo>=1000?" · "+nf(it.lo/1000,1)+" km":""}</span></div>$1`);
    h=h.replace(/(<label class="field"><span>Metros<\/span>[\s\S]*?<\/label>)/,`$1<label class="field"><span>Tiempo (opcional)</span><input class="inp num big-inp" id="rn_t" data-i="rnT" value="${esc(UI.rnT||"")}" placeholder="mm:ss"></label>`);
  }
  return h;
};
const _addSetRun=A.addSet;
A.addSet=()=>{const p=P();const d=G(p).draft;const it=d&&d.exs[d.cur];const el=document.getElementById("rn_t");const tv=el?el.value:"";const n0=it?it.sets_.length:0;
  _addSetRun();if(it&&it.sets_.length>n0&&tv){const t=runParseT(tv);if(t>0)it.sets_[it.sets_.length-1].t=t;UI.rnT="";commit();}};
document.addEventListener("input",e=>{const el=e.target;if(el.id==="rn_t")UI.rnT=el.value;const rf=el.closest&&el.closest("[data-rf]");if(rf&&UI.pg){UI.pg[rf.dataset.rf==="d"?"rd":"rt"]=el.value;}});
document.addEventListener("change",e=>{const el=e.target;if(el.dataset&&el.dataset.rf==="d"&&UI.pg)UI.pg.rd=el.value;});
Object.assign(A,{
  runOpen:()=>{const r0=G(P()).run;const r=r0&&r0.dist?r0:null;UI.pg={screen:"run",dist:r?r.dist:"10k",lvl:r?r.lvl:0};render();window.scrollTo(0,0);},
  runDist:el=>{UI.pg.dist=el.dataset.v;UI.pg.w=null;render();},
  runLvl:el=>{UI.pg.lvl=+el.dataset.v;UI.pg.w=null;render();},
  runW:el=>{UI.pg.w=+el.dataset.v;render();},
  runStart:()=>{const g=G(P());const st=UI.pg;g.run={...(g.run||{}),dist:st.dist||"10k",lvl:st.lvl||0,start:weekStart(today())};st.dist=g.run.dist;st.lvl=g.run.lvl;st.w=null;commit();toast("Plan de running en marcha");window.scrollTo(0,0);},
  runStop:()=>{if(!confirm("¿Dejar el plan de running? Tus carreras registradas se conservan."))return;const g=G(P());const ref=g.run&&g.run.ref;g.run=ref?{ref}:null;commit();},
  runRef:()=>{const g=G(P());const st=UI.pg;const d=+(st.rd||(g.run&&g.run.ref&&g.run.ref.d)||5);const t=runParseT(st.rt);
    if(!(t>0)){toast("Pon el tiempo, por ejemplo 25:30 o 1:52:00");return;}
    const pk=t/d;if(pk<150||pk>600){toast("Ese tiempo no cuadra con la distancia. Revísalo.");return;}
    g.run={...(g.run||{}),ref:{d,t,date:today()}};st.rt="";commit();toast("Ritmos calculados");},
  runGo:el=>{const p=P();const g=G(p);const r=g.run;const w=+el.dataset.w,i=+el.dataset.i;const x=runItems(p,r,w)[i];if(!x)return;
    mineEnsureSetup(p);mineStartDraft(p,"Running · "+x.n,runKey(r,w,i),x.exs);UI.pg=null;commit();window.scrollTo(0,0);}
});
const _suggestRun=suggest;
suggest=function(p,ex,range,rir){const r=_suggestRun(p,ex,range,rir);
  if(ex.pat==="carrera"&&!incFor(ex))return {...r,w:0,act:"same",txt:runPaces(G(p))?"Corre al ritmo objetivo y anota metros y tiempo: la app te calcula el ritmo real.":"Corre por sensaciones y anota metros y tiempo. Si me das una marca reciente en Running, te digo el ritmo exacto."};
  return r;};
/* Carrera de hoy en Entreno y aviso de programas */
function runTodayCard(p){
  const g=G(p);const r=g.run&&g.run.dist?g.run:null;if(!r)return "";const D=RUN_D[r.dist];const w=runWeekNow(r);
  const start=Date.parse(r.start),now=Date.parse(today());if(now>=start+D.weeks*7*864e5)return `<div class="card row between"><div><span class="lbl acc">Running</span><p>Has terminado el plan de ${D.n}. ¿Empiezas otro?</p></div><button class="btn" data-a="runOpen">Ver</button></div>`;
  const wd=(new Date().getDay()+6)%7;const items=runItems(p,r,w);const sch=runSchedule(p,items);
  const td=sch[wd].it;const pend=items.filter(x=>!runDone(p,runKey(r,w,x.i)));
  if(!td.length)return `<div class="card row between"><div><span class="lbl">Running · semana ${w} de ${D.weeks}</span><p class="small muted">Hoy no toca correr. ${pend.length?`Te quedan ${pend.length} sesiones esta semana.`:"Semana completada."}</p></div><button class="btn" data-a="runOpen">Ver</button></div>`;
  return `<div class="card stack"><span class="lbl acc">Hoy toca correr · semana ${w} de ${D.weeks}</span>${td.map(x=>{const ok=runDone(p,runKey(r,w,x.i));return `<div class="row between"><div><b>${esc(x.n)}</b><div class="small muted">${esc(x.txt)}</div></div>${ok?`<span class="pill SUBIR">Hecha</span>`:`<button class="btn pri" data-a="runGo" data-w="${w}" data-i="${x.i}">Empezar</button>`}</div>`;}).join("")}
    <button class="btn ghost sm" data-a="runOpen">Ver la semana de running</button></div>`;
}
pgStrip=function(p){return runTodayCard(p)+`<div class="card row between"><div><span class="lbl">Programas</span><p>Reto Spiderman de 90 días, running, Hyrox, CrossFit, calistenia, paddle surf y fascias, con niveles.</p></div><button class="btn" data-a="pgOpen0">Ver</button></div>`;};
/* que el navegador no borre los datos por falta de espacio o de uso */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(x=>{if(!x)navigator.storage.persist();}).catch(()=>{});}catch(e){}
