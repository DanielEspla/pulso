/* ===== Sistema Barbas · entrenamiento (basado en «El sistema del Barbas», de Miquel Silvestre) =====
   Reglas de la guía, con palabras propias:
   - 15-20 series efectivas por músculo y semana. RIR 1-2: cerca del fallo, sin llegar.
   - 6-10 repeticiones en multiarticulares, 12-20 en aislamiento. Descanso 1,5-3 min en pesados y 1-2 min en aislados.
   - Técnicas de alta intensidad solo para avanzados. Bilaterales para el grueso del trabajo.
   - De cada cuatro sesiones, tres convencionales y una en circuito.
   - Cada 10-15 días se cambian ejercicios y ángulos (rompe el sistema). Descarga cuando hay fatiga acumulada.
   - Planes por perfil: ganar (3-4 días cuerpo completo + cardio suave), definir (4 días torso/pierna alternando
     pesado y ligero + 4-5 días de cardio con intervalos en días alternos), perder (4-5 días torso/pierna, quinto día
     suave, + 5-6 días de cardio alternando intenso y suave). */

/* [ejercicio, series, principal, ligero, alternativa para rotar cada 2 semanas] */
const BBE_PLANS={
  barbas_ganar:{name:"Sistema Barbas · ganar · cuerpo completo",mesoLen:7,dias:[3,4],plan:"ganar",
    sessions:[
      ["Cuerpo completo A",[["sentadilla",4,1],["press_banca",4],["remo_barra",4],["peso_muerto_rumano",3],["press_militar",3,0,0,"press_hombro_mancuernas"],["curl_barra",2,0,0,"curl_barra_z"],["press_frances",2,0,0,"ext_triceps_polea_cabeza"]]],
      ["Cuerpo completo B",[["prensa_inclinada",4,1],["press_mancuernas",4,0,0,"press_mancuernas_inclinado"],["remo_polea_baja",4,0,0,"remo_maquina"],["curl_femoral_tumbado",3,0,0,"curl_femoral_sentado"],["elev_lat_mancuernas",3,0,0,"elev_lat_polea"],["curl_mancuernas",2,0,0,"curl_martillo"],["jalon_triceps_cuerda",2,0,0,"jalon_triceps_barra"]]],
      ["Cuerpo completo C",[["hack",4,1],["press_banca_inclinado",4],["jalon",4,0,0,"jalon_neutro"],["peso_muerto_rumano_mancuernas",3],["elev_lat_polea",3,0,0,"elev_lat_maquina"],["curl_polea",2,0,0,"curl_bayesian"],["ext_triceps_polea_cabeza",2,0,0,"press_frances_mancuernas"]]],
      ["Cuerpo completo D",[["sentadilla",3,1],["press_mancuernas_inclinado",4],["remo_apoyado",4,0,0,"remo_t"],["curl_femoral_sentado",3],["press_hombro_mancuernas",3],["curl_martillo",2],["jalon_triceps_barra",2]]]
    ]},
  barbas_definir:{name:"Sistema Barbas · definir · torso y pierna",mesoLen:7,dias:[4],plan:"definir",
    sessions:[
      ["Torso A · pecho pesado, espalda ligera",[["press_banca",4,1],["press_mancuernas_inclinado",4,0,0,"press_banca_inclinado"],["cruce_poleas",3,0,0,"aperturas_mancuernas"],["jalon",3,0,1,"jalon_neutro"],["remo_maquina",3,0,1,"remo_polea_baja"],["elev_lat_polea",3,0,0,"elev_lat_mancuernas"],["curl_mancuernas",3,0,0,"curl_polea"],["jalon_triceps_cuerda",3,0,0,"jalon_triceps_barra"]]],
      ["Pierna A · cuádriceps pesado, femoral ligero",[["sentadilla",4,1],["prensa_inclinada",4,0,0,"hack"],["ext_cuadriceps",3],["curl_femoral_sentado",3,0,1,"curl_femoral_tumbado"],["peso_muerto_rumano_mancuernas",3,0,1],["gemelo_pie",4,0,0,"gemelo_prensa"],["crunch_polea",3,0,0,"elev_piernas_colgado"]]],
      ["Torso B · espalda pesada, pecho ligero",[["remo_barra",4,1],["jalon_neutro",4,0,0,"dominadas"],["remo_polea_baja",3,0,0,"remo_t"],["press_mancuernas",3,0,1,"press_pecho_maquina"],["contractora",3,0,1,"cruce_poleas_bajo"],["face_pull",3,0,0,"pajaros"],["curl_barra_z",3,0,0,"curl_inclinado"],["ext_triceps_polea_cabeza",3,0,0,"press_frances"]]],
      ["Pierna B · femoral pesado, cuádriceps ligero",[["peso_muerto_rumano",4,1],["curl_femoral_tumbado",4,0,0,"curl_femoral_sentado"],["hip_thrust",3,0,0,"hip_thrust_maquina"],["prensa_horizontal",3,0,1,"prensa_inclinada"],["ext_cuadriceps",3,0,1],["gemelo_sentado",4,0,0,"gemelo_pie"],["plancha",3,0,0,"rueda_abdominal"]]]
    ]},
  barbas_perder:{name:"Sistema Barbas · perder · torso y pierna",mesoLen:7,dias:[4,5],plan:"perder",
    sessions:null,extra:["Día suave · bombeo y punto débil",[["elev_lat_polea",3,0,1],["face_pull",3,0,1],["curl_polea",3,0,1],["jalon_triceps_cuerda",3,0,1],["ext_cuadriceps",2,0,1],["curl_femoral_sentado",2,0,1],["gemelo_pie",3,0,1],["crunch_polea",3,0,1]]]}
};
BBE_PLANS.barbas_perder.sessions=[...BBE_PLANS.barbas_definir.sessions,BBE_PLANS.barbas_perder.extra];
/* Registrado también como plan fijo para que el resto de la app lo trate igual */
Object.entries(BBE_PLANS).forEach(([k,F])=>{FIXED_PLANS[k]={name:F.name,mesoLen:F.mesoLen,sessions:F.sessions.map(([n,rows])=>[n,rows.map(r=>[r[0],r[1],r[2]])])};});
const BBE_CARDIO={ganar:{n:3,int:false},definir:{n:5,int:true},perder:{n:6,int:true}};
const BBE_WHY=[
  ["Por qué","El músculo es tu seguro de vida: a partir de los 40 se pierde si no le das una razón para quedarse. Fuerza siempre, cardio también. El ejercicio es la parte fácil; la dieta, la difícil."],
  ["Volumen","Entre 15 y 20 series efectivas por músculo a la semana. Por encima de 20 suelen sumar más cansancio que músculo."],
  ["Intensidad","RIR 1-2: dejas una o dos repeticiones en la recámara. Crece casi igual que yendo al fallo y vuelves al día siguiente con ganas. La constancia gana a la paliza de un día."],
  ["Repeticiones","6-10 en los básicos pesados, donde la técnica es más fácil de mantener. 12-20 en aislamiento y músculos pequeños, acercándote al fallo."],
  ["Descansos","1,5-3 minutos en los pesados para mantener las repeticiones; 1-2 minutos en los aislados."],
  ["Pesado y ligero","En los planes de torso y pierna, cada día un grupo va pesado y el otro ligero, y en la siguiente sesión al revés. Así cada músculo recibe dos estímulos distintos a la semana y se recupera."],
  ["Circuito","De cada cuatro sesiones, una en circuito: los mismos ejercicios encadenados con descansos cortos. Menos hipertrofia pura, más acondicionamiento y gasto."],
  ["Rompe el sistema","Cada dos semanas cambian algunos ejercicios y ángulos para que el cuerpo no se acomode. Los principales se mantienen para poder medir el progreso."],
  ["Técnicas","Series descendentes, superseries y similares, solo para avanzados. Si eres principiante o intermedio, subir carga poco a poco ya te hace progresar."],
  ["Descarga","Si los pesos bajan semana tras semana, duermes mal y vas sin ganas, no es pereza: toca descargar una semana."],
  ["Cardio y pasos","El cardio no es para quemar calorías: cuida el corazón y el metabolismo. Zona 2 (puedes hablar) y, según el plan, algún intervalo. Y 8.000-10.000 pasos al día valen más que una hora de cinta y el resto sentado."]
];
function bbeKey(p){const g=G(p);return g.plan&&/^barbas_/.test(g.plan.custom||"")?g.plan.custom:null;}
function bbePlanFor(p){return (typeof bbPlan==="function")?bbPlan(p):"definir";}
function bbeMake(p,key,nDays){
  const F=BBE_PLANS[key];let rows=F.sessions;if(nDays&&nDays<rows.length)rows=rows.slice(0,nDays);
  const sessions=rows.map(([name,list],i)=>{const slots=list.map(([ex,sets,main,light,alt])=>{const id=fixedAvail(p,ex);
    const s={p:EXM[id].pat,sets,ex:id};if(main)s.main=1;if(light)s.light=1;if(alt){const a=fixedAvail(p,alt);if(a!==id)s.alt=a;}return s;});
    return {key:key+"_"+i,name,slots};});
  return {created:today(),n:sessions.length,sessions,custom:key,mesoLen:F.mesoLen,title:F.name,v:1,barbas:1,t37x:1};
}
const DAYSETS={3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4]};
function bbeApply(p,key,nDays){
  const g=G(p);
  if(g.plan&&g.plan.sessions){g.planHist=g.planHist||[];g.planHist.unshift({date:today(),plan:JSON.parse(JSON.stringify(g.plan)),nivel:(g.setup||{}).nivel,dias:((g.setup||{}).dias||[]).length,meta:p.meta,label:g.plan.title||"Plan anterior"});g.planHist=g.planHist.slice(0,6);}
  g.plan=bbeMake(p,key,nDays);g.next=0;g.meso={start:weekStart(today())};
  if(g.setup&&(g.setup.dias||[]).length!==g.plan.n)g.setup.dias=DAYSETS[g.plan.n]||g.setup.dias;
  g.bbe={start:today(),cardio:(g.bbe&&g.bbe.cardio)||{}};
}
/* Sesiones de su sistema contadas desde que empezaste */
function bbeCount(p){const g=G(p);const st=g.bbe&&g.bbe.start;return (g.log||[]).filter(l=>!l.mine&&st&&l.date>=st&&!l.circSkip).length;}
function bbeCircuitDue(p){const g=G(p);if(!bbeKey(p))return false;if(g.bbe&&g.bbe.noCirc===today())return false;return bbeCount(p)%4===3;}

/* ---- La sesión según sus reglas ---- */
const _sessionPreviewBBE=sessionPreview;
sessionPreview=function(p,idx,wellness){
  const L=_sessionPreviewBBE(p,idx,wellness);
  if(!bbeKey(p))return L;
  const g=G(p);const ses=g.plan.sessions[idx];const wk=mesoWeek(p);const deload=wk>=4;
  const lvl=(g.setup||{}).nivel||"intermedio";
  const fort=Math.floor(daysBetween(g.bbe&&g.bbe.start||today(),today())/14)%2;
  const circ=bbeCircuitDue(p)&&!deload;
  L.forEach(it=>{
    const sl=ses.slots[it.si]||{};
    if(fort===1&&sl.alt&&EXM[sl.alt]){it.ex=sl.alt;}
    const ex=EXM[it.ex];
    const light=!!sl.light||ses.name.startsWith("Día suave");
    if(ex.C&&!light){it.lo=6;it.hi=10;}else if(light){it.lo=12;it.hi=15;}else{it.lo=12;it.hi=20;}
    if(ex.pat==="core"){it.lo=10;it.hi=20;}
    it.rir=deload?3:light?3:(wk<2?2:1);
    it.rest=light?75:ex.C?(it.main?180:120):75;
    /* Las series que marca el plan (la app no las recorta); en descarga, la mitad */
    if(sl.sets)it.sets=deload?Math.max(1,Math.ceil(sl.sets/2)):sl.sets;
    if(lvl!=="avanzado"||light){delete it.tech;}
    if(it.tech==="t37")delete it.tech;
    if(light)it.light=1;
    if(circ){it.lo=12;it.hi=15;it.rir=2;it.rest=20;it.sets=3;delete it.tech;delete it.ss;it.circ=1;}
  });
  return L;
};
const _startSessionBBE=startSession;
startSession=function(p,idx,wellness){
  const d=_startSessionBBE(p,idx,wellness);
  if(d&&bbeKey(p)&&bbeCircuitDue(p)&&mesoWeek(p)<4){d.circuit=true;d.name=d.name+" · en circuito";}
  return d;
};
/* En circuito: después de cada serie pasas al siguiente ejercicio; al cerrar la vuelta, descanso largo */
const _addSetBBE=A.addSet;
A.addSet=()=>{
  const p=P();const d=G(p).draft;
  if(!d||!d.circuit||UI.rnWarm)return _addSetBBE();
  const cur=d.cur;const it=d.exs[cur];const n0=it.sets_.length;
  _addSetBBE();
  if(it.sets_.length===n0)return;
  const live=d.exs.map((x,i)=>({i,n:x.sets_.filter(s=>!s.warm).length,tot:x.sets})).filter(x=>!d.exs[x.i].skipped&&x.n<x.tot);
  if(!live.length){UI.rest=null;render();return;}
  const r=Math.min(...live.map(x=>x.n));
  const order=[...live.filter(x=>x.i>cur),...live.filter(x=>x.i<=cur)];
  const nx=order.find(x=>x.n===r)||order[0];
  const newRound=nx.i<=cur;
  d.cur=nx.i;UI.rnFor=null;
  const t=newRound?120:20;
  UI.rest={until:Date.now()+t*1000,total:t,label:newRound?`Fin de la vuelta ${r}. Descansa y empieza la ${r+1}`:"Cambio a "+EXM[d.exs[nx.i].ex].name};
  save();render();
};

/* ---- Cardio de hoy según el plan ---- */
function bbeCardioDays(p){
  const plan=BBE_PLANS[bbeKey(p)].plan;const c=BBE_CARDIO[plan];const gym=((G(p).setup||{}).dias)||[];
  const off=[0,1,2,3,4,5,6].filter(d=>!gym.includes(d));const on=gym.slice();
  const days=[...off,...on].slice(0,c.n).sort((a,b)=>a-b);
  return days.map((d,i)=>({d,int:c.int&&i%2===1}));
}
function bbeCardioCard(p){
  if(!bbeKey(p))return "";
  const plan=BBE_PLANS[bbeKey(p)].plan;const di=(new Date().getDay()+6)%7;
  const days=bbeCardioDays(p);const td=days.find(x=>x.d===di);
  const g=G(p);const done=g.bbe&&g.bbe.cardio&&g.bbe.cardio[today()];
  const ws=weekStart(today());const nDone=Object.keys((g.bbe&&g.bbe.cardio)||{}).filter(k=>weekStart(k)===ws).length;
  const wk=days.map(x=>DIAS[x.d].slice(0,2)+(x.int?"*":"")).join(" · ");
  const txt=!td?"Hoy no toca cardio. Camina: 8.000-10.000 pasos o una sesión ligera de bombeo si te apetece."
    :plan==="ganar"?"30 minutos suaves, sin intervalos: andar en cinta con inclinación, bici o elíptica a ritmo de poder hablar. Para no restar calorías al superávit."
    :td.int?"30 minutos con 2-3 intervalos: calienta 8-10 minutos, haz 2 o 3 tramos de 1-2 minutos fuertes (cuesta, bici o remo) con 2-3 minutos suaves entre ellos y termina suave."
    :"30 minutos en zona 2: ritmo moderado en el que puedes hablar sin perder el resuello. Cinta inclinada andando, bici o elíptica.";
  return `<div class="card stack"><div class="row between"><span class="lbl">Cardio · Sistema Barbas</span><span class="small muted">${nDone}/${days.length} esta semana</span></div>
    <p class="small">${esc(txt)}</p>
    ${td?`<button class="btn sm ${done?"":"pri"}" data-a="bbeCardio" style="align-self:flex-start">${done?"✓ Hecho hoy":"Marcar cardio hecho"}</button>`:""}
    <p class="small muted">Días: ${wk}${days.some(x=>x.int)?" (* con intervalos)":""}. Si haces cardio el mismo día que pesas, mejor después o separado unas horas.</p></div>`;
}
function bbeTodayAlert(p){
  if(!bbeKey(p)||G(p).draft)return "";
  if(bbeCircuitDue(p)&&mesoWeek(p)<4)return `<div class="alert ok"><span class="dot"></span><div><b>Hoy toca circuito</b>Una de cada cuatro sesiones: los mismos ejercicios encadenados, 3 vueltas de 12-15 repeticiones, 20 segundos entre ejercicios y 2 minutos entre vueltas. La app te va pasando de uno a otro.
    <div style="margin-top:8px"><button class="btn sm ghost" data-a="bbeNoCirc">Hoy prefiero series normales</button></div></div></div>`;
  return "";
}
function bbeSetupCard(p){
  const g=G(p);if(!g.setup)return "";
  const key=bbeKey(p);const plan=bbePlanFor(p);const k="barbas_"+plan;const F=BBE_PLANS[k];
  if(key){const why=`<details><summary class="small acc-t">Las reglas del sistema</summary><div class="stack learn" style="margin-top:8px">${BBE_WHY.map(([t,d])=>`<p><b>${esc(t)}.</b> ${esc(d)}</p>`).join("")}</div></details>`;
    const n=bbeCount(p);const fort=Math.floor(daysBetween(g.bbe&&g.bbe.start||today(),today())/14);
    return `<div class="card stack"><div class="row between"><span class="lbl">Sistema Barbas</span><span class="small muted">Sesión ${n%4+1} de 4${(n%4)===3?" · circuito":""}</span></div>
      <p class="small">${esc(g.plan.title)}. Ejercicios ${fort%2?"de la variante B":"de la variante A"}; cambian cada dos semanas (próximo cambio en ${14-daysBetween(g.bbe.start,today())%14} días).</p>
      ${why}<p class="small muted">Basado en «El sistema del Barbas», de Miquel Silvestre. Para volver a tu plan, usa «Planes anteriores».</p></div>`;}
  const opts=F.dias.map(n=>`<button class="btn sm ${n===F.dias[0]?"pri":""}" data-a="bbeOn" data-k="${k}" data-n="${n}">${n} días</button>`).join("");
  return `<details class="card"><summary><b>Sistema Barbas</b><span class="small muted"> · entreno de la guía de Miquel Silvestre</span></summary><div class="stack" style="margin-top:10px">
    <p class="small">Para ti, según tu objetivo y tu grasa: <b>${esc(F.name.replace("Sistema Barbas · ",""))}</b>. ${plan==="ganar"?"Cuerpo completo 3 o 4 días y cardio suave 3 días.":plan==="definir"?"Torso A, Pierna A, Torso B y Pierna B, alternando un grupo pesado y otro ligero, y 4-5 días de cardio con intervalos en días alternos.":"Torso y pierna 4 días, un quinto día suave opcional, y 5-6 días de cardio alternando intenso y suave."}</p>
    <p class="small muted">RIR 1-2, 6-10 repeticiones en básicos y 12-20 en aislamiento, una sesión de cada cuatro en circuito y cambio de ejercicios cada dos semanas. Tu plan actual queda guardado en «Planes anteriores».</p>
    <div class="row" style="gap:8px;flex-wrap:wrap">${opts}</div></div></details>`;
}
const _gymSimpleBBE=gymSimple;
gymSimple=function(p){
  const h=_gymSimpleBBE(p);
  return h.replace('<div class="hero">',bbeTodayAlert(p)+'<div class="hero">').replace(/(<button class="btn wide" data-a="gFull" data-v="1">)/,bbeCardioCard(p)+bbeSetupCard(p)+"$1");
};
const _gymHoyBBE=gymHoy;
gymHoy=function(p){return _gymHoyBBE(p).replace('<div class="hero">',bbeTodayAlert(p)+bbeCardioCard(p)+'<div class="hero">');};
Object.assign(A,{
  bbeOn:el=>{const p=P();bbeApply(p,el.dataset.k,+el.dataset.n);commit();toast("Sistema Barbas activado. Tu plan anterior queda en «Planes anteriores».");},
  bbeCardio:()=>{const p=P();const g=G(p);g.bbe=g.bbe||{};g.bbe.cardio=g.bbe.cardio||{};const t=today();if(g.bbe.cardio[t])delete g.bbe.cardio[t];else g.bbe.cardio[t]=true;
    const ks=Object.keys(g.bbe.cardio).sort();if(ks.length>90)ks.slice(0,ks.length-90).forEach(k=>delete g.bbe.cardio[k]);commit();},
  bbeNoCirc:()=>{const g=G(P());g.bbe=g.bbe||{};g.bbe.noCirc=today();commit();}
});
/* El plan del sistema no se pisa al cambiar objetivo o nivel (como los demás planes fijos) y, si cambian material o molestias, se revisan sus ejercicios */
const _applyGymSetupBBE=applyGymSetup;
applyGymSetup=function(p,d){
  const g=G(p);const key=bbeKey(p);const n=key&&g.plan.n;
  _applyGymSetupBBE(p,d);
  if(key&&G(p).plan&&G(p).plan.custom===key){const st=g.bbe;G(p).plan=bbeMake(p,key,n);g.bbe=st;}
};
/* Con el sistema activo, el cardio lo marca el sistema: se oculta la tarjeta general de cardio para no dar dos pautas */
if(typeof cardioCard==="function"){const _cardioCardBBE=cardioCard;cardioCard=function(p){return bbeKey(p)?"":_cardioCardBBE(p);};}
