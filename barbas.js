/* ===== Sistema Barbas (basado en «El sistema del Barbas», de Miquel Silvestre) =====
   Modo opcional de dieta: ayuno por la mañana, 3 comidas, proteína alta en todas, hidratos según el % de grasa
   y el día (pesas o descanso), listas de la compra cortas y baratas, «romper el sistema» y objetivos de proceso.
   Textos propios; la guía es del autor. */

const BB_PLANS={
  perder:{t:"Perder grasa (más del 20 % de grasa)",c:"Ayuno por la mañana, tres comidas y los hidratos al mínimo: unos 70-100 g al día. La base es proteína en cada comida, mucha verdura y aceite de oliva medido con cuchara."},
  definir:{t:"Definir (menos del 20 % de grasa)",c:"Ayuno por la mañana y ciclado: el día de pesas, hidratos en la comida y la merienda (arroz, patata, avena o fruta) y cena de proteína con verdura. El día de descanso, casi sin hidratos y algo más de grasa buena."},
  ganar:{t:"Ganar peso (delgado)",c:"Sin ayuno. Cuatro tomas con hidrato en las comidas principales y un batido de proteína con avena y plátano. Un pequeño superávit para que el músculo tenga con qué crecer."}
};
const BB_VENT={"14/10":["11:30",10],"16/8":["13:30",8],"18/6":["15:00",6]};
/* Listas de la compra de cada plan: 25 alimentos, los más baratos que cumplen el sistema */
const BB_LIST={
  perder:["pollo_pechuga","patata","cerdo_lomo","merluza","atun_lata","sardinas","huevo","claras","queso_batido","yogur_natural","whey",
    "lechuga","espinacas_cong","brocoli","coliflor","calabacin","pepino","judias_verdes","lentejas","champinones","tomate",
    "aove","aguacate","frutos_rojos_cong","nueces"],
  definir:["pollo_pechuga","cerdo_lomo","merluza","atun_lata","sardinas","huevo","claras","queso_batido","yogur_griego","whey",
    "arroz_blanco","patata","avena","frutos_rojos_cong","manzana","cebolla",
    "brocoli","calabacin","espinacas_cong","tomate","pepino","judias_verdes","aove","aguacate","nueces"],
  ganar:["arroz_blanco","avena","patata","pasta","lentejas","garbanzos","pollo_pechuga","cerdo_lomo","ternera_picada15","merluza","sardinas","huevo",
    "yogur_griego","leche_semi","whey","aove","crema_cacahuete","almendras","platano","manzana","naranja","brocoli","calabacin","tomate","espinacas_cong"]
};
const BB_LOWF=["fresas","frambuesas","arandanos","frutos_rojos_cong","kiwi","manzana","pera","sandia","melon"];
function bbOn(p){return !!(p&&p.barbas&&p.barbas.on);}
function bbAutoPlan(p){
  if(p.objetivo==="ganar")return "ganar";
  let bf=null;try{bf=computeTargets(p).bf;}catch(e){}
  const thr=p.sexo==="M"?28:20;
  return bf!=null&&bf>thr?"perder":"definir";
}
function bbPlan(p){return (p.barbas&&p.barbas.plan)||bbAutoPlan(p);}
function bbTrainDay(p,di){
  if((p.plan||[])[di])return true;
  const g=p.gym;const d=g&&g.setup&&g.setup.dias;return !!(d&&d.includes(di));
}
let BB_WS=null;

/* ---- Objetivos del día según el plan ---- */
const _dayTargetsBB=dayTargets;
dayTargets=function(p,T,di){
  const out=_dayTargetsBB(p,T,di);
  if(!bbOn(p))return out;
  const plan=bbPlan(p);const tr=bbTrainDay(p,di);const peso=(typeof currentWeight==="function"&&currentWeight(p))||p.peso0||75;
  const fMin=Math.round(peso*0.5);
  let c=out.c,f=out.f;
  if(plan==="perder"){c=Math.max(70,Math.min(out.c,tr?100:80));}
  else if(plan==="definir"){
    const nT=[0,1,2,3,4,5,6].filter(d=>bbTrainDay(p,d)).length||3,nR=7-nT;
    const a=Math.min(0.6,nR*0.45/nT);c=r5(tr?T.c*(1+a):T.c*0.55);
  }
  if(plan!=="ganar"){f=Math.max(fMin,Math.round(out.f+(out.c-c)*4/9));}
  const bb={...out,c,f,kcal:Math.round(4*out.p+9*f+4*c),train:tr,bbTipo:plan==="ganar"?"ganar":tr?"fuerza":"descanso"};
  /* «Romper el sistema»: ese día más hidratos (hasta ~150 g o más si ya los había), grasa igual */
  const r=p.barbas.rompe;const ws=BB_WS||weekStart(today());
  if(r&&r.ws===ws&&r.di===di&&plan!=="ganar"){const c2=Math.max(150,bb.c+60);bb.c=c2;bb.kcal=Math.round(4*bb.p+9*bb.f+4*c2);bb.refeed=true;bb.bbTipo="rompe";}
  return bb;
};
/* ---- Reparto entre comidas: hidratos en la comida (post-entreno) y la merienda; cena de proteína, verdura y grasa ---- */
const _mealSplitBB=mealSplit;
mealSplit=function(p,T,set){
  const ts=_mealSplitBB(p,T,set);
  if(!bbOn(p)||!set||set.length!==3||bbPlan(p)==="ganar")return ts;
  const hc=T.bbTipo==="fuerza"||T.bbTipo==="rompe";const per=bbPlan(p)==="perder";
  const P=[0.42,0.2,0.38],C=per?[0.65,0.15,0.2]:hc?[0.55,0.35,0.1]:[0.5,0.3,0.2],F=per?[0.3,0.2,0.5]:hc?[0.25,0.2,0.55]:[0.4,0.2,0.4];
  return ts.map((t,i)=>{const p_=Math.round(T.p*P[i]),c_=Math.round(T.c*C[i]),f_=Math.round(T.f*F[i]);return {...t,p:p_,c:c_,f:f_,kcal:4*p_+4*c_+9*f_,bbTipo:T.bbTipo,bbIdx:i};});
};
/* ---- Qué entra en cada comida ---- */
let BB_MEAL=null;
const _templateMealBB=templateMeal;
templateMeal=function(p,type,ctx,avoid,T){
  if(!bbOn(p))return _templateMealBB(p,type,ctx,avoid,T);
  const t=T||{kcal:500,c:40};const plan=bbPlan(p);
  /* Hidrato de verdad (arroz, patata, legumbre, pan, avena) solo cuando toca: día de pesas en «definir», recarga, o plan para ganar */
  const hcDay=plan==="ganar"||t.bbTipo==="rompe"||(plan==="definir"&&t.bbTipo==="fuerza");
  /* En «perder», los 70-100 g de hidratos van casi todos en la comida, como hidrato complejo (patata o legumbre) */
  const lunch=type==="p"&&t.bbIdx===0;
  BB_MEAL=type==="s"?(hcDay&&t.c>=20?"s_hc":"s_lc"):((hcDay||(plan==="perder"&&lunch))&&t.c>=18?"hc":"lc");
  try{
    const it=_templateMealBB(p,type,ctx,avoid,T);
    /* Sin hidratos, la energía viene de la grasa buena: en comidas grandes, una segunda fuente (aguacate, frutos secos, huevo, queso) */
    if((BB_MEAL==="lc"||BB_MEAL==="s_lc")&&(t.kcal>450||type==="s")){
      const have=new Set(it.map(x=>x.id));
      const G=cands(p,"G",type==="s"?"s":"p").filter(f=>f.id!=="aove"&&!have.has(f.id));
      const N=type==="s"?[]:cands(p,"N","p").filter(f=>!have.has(f.id));
      const pool=[...G,...N];
      if(pool.length&&type!=="s"){const f=pick(p,pool,ctx,[]);if(f)it.push({id:f.id,q:0});}
      /* Merienda: si falta proteína, un cacito de proteína o un par de huevos cocidos, como en la guía */
      if(type==="s"&&t.p>25&&!it.some(x=>FOOD[x.id]&&FOOD[x.id].r==="P")){
        const lk=id=>FOOD[id]&&allowed(p,FOOD[id])&&(p.prefs||{})[id]===1&&!have.has(id);
        const add=lk("whey")?"whey":lk("huevo")?"huevo":null;if(add)it.push({id:add,q:0});}
    }
    return it;
  }finally{BB_MEAL=null;}
};
const _candsBB=cands;
cands=function(p,role,slot,extra){
  const L=_candsBB(p,role,slot,extra);
  if(!BB_MEAL||!bbOn(p))return L;
  const keep=(arr,fn)=>{const r=arr.filter(fn);if(arr._fb&&r.length)markFb(r,arr._fb.role,arr._fb.slot);return r;};
  if(BB_MEAL==="lc"||BB_MEAL==="s_lc"){
    if(role==="C"||role==="B")return [];
    if(role==="F")return keep(L,f=>BB_LOWF.includes(f.id));
  }
  if(BB_MEAL==="hc"&&role==="G")return keep(L,f=>f.id==="aove");
  if(BB_MEAL==="hc"&&role==="P"){const lean=keep(L,f=>f.f<10);if(lean.length)return lean;}
  if((BB_MEAL==="s_lc"||BB_MEAL==="s_hc")&&role==="D"){
    const w=L.filter(f=>f.id==="whey"&&(p.prefs||{}).whey===1);if(w.length&&Math.random()<0.6)return w;
    const pr=keep(L,f=>f.p>=8||f.id==="whey");if(pr.length)return pr;}
  return L;
};
const _buildWeekBB=buildWeek;
buildWeek=function(p,ws){BB_WS=ws;BB_ON_NOW=bbOn(p);try{const m=_buildWeekBB(p,ws);if(m&&bbOn(p)){m.barbas={plan:bbPlan(p),vent:p.barbas.vent};}return m;}finally{BB_WS=null;BB_ON_NOW=false;}};
const _retargetBB=retargetMenu;
retargetMenu=function(p,menu){BB_WS=menu&&menu.ws||null;try{return _retargetBB(p,menu);}finally{BB_WS=null;}};

/* Fruta al día: perder 1, definir 2, ganar 3 (las de bajo impacto cuando se define) */
const _medFruitMinBB=medFruitMin;
medFruitMin=function(p){if(!bbOn(p))return _medFruitMinBB(p);return {perder:1,definir:2,ganar:3}[bbPlan(p)];};
/* Raciones de lácteo batido razonables */
if(FOOD.queso_batido)FOOD.queso_batido.q=[100,250,25];
if(FOOD.whey)FOOD.whey.q=[1,2,1];
/* En el sistema, el aceite va medido: hasta 2 cucharadas por comida (25 g) */
const _qRangeBB=qRange;
qRange=function(f){const r=_qRangeBB(f);if(f&&f.id==="aove"&&BB_ON_NOW)return [r[0],25,r[2]];return r;};
let BB_ON_NOW=false;
/* ---- Recetas: trucos del sistema ---- */
const _recipeBB=recipe;
recipe=function(meal){
  const s=_recipeBB(meal);const p=P();
  if(!bbOn(p)||meal.type!=="p")return s;
  const hasC=meal.items.some(i=>FOOD[i.id]&&FOOD[i.id].r==="C");
  s.push("Come primero la verdura, luego la proteína"+(hasC?" y deja el arroz, la patata o la legumbre para el final: el azúcar en sangre sube menos.":"."));
  if(hasC){s.push("Si quieres, una cucharada de vinagre de manzana en un vaso de agua antes de comer.");
    if(meal.items.some(i=>["arroz_blanco","arroz_integral","patata","pasta","boniato"].includes(i.id)))s.push("El arroz, la patata o la pasta cocidos el día antes, enfriados en la nevera y recalentados, suben menos el azúcar. Perfecto para táper.");}
  return s;
};

/* ---- Activar, cambiar plan y ventana ---- */
function bbActivate(p,plan){
  const prev={comidas:p.comidas,ayuno:p.ayuno?{...p.ayuno}:null,reparto:p.reparto,ciclado:p.ciclado,recarga:p.recarga};
  p.barbas={...(p.barbas||{}),on:true,plan:plan||null,vent:(p.barbas&&p.barbas.vent)||"16/8",prev:(p.barbas&&p.barbas.on)?p.barbas.prev:prev,desde:(p.barbas&&p.barbas.desde)||today(),ventDesde:(p.barbas&&p.barbas.ventDesde)||today()};
  bbApplyCfg(p);
}
function bbApplyCfg(p){
  const plan=bbPlan(p);
  p.reparto="igual";p.ciclado=false;p.recarga=0;
  if(plan==="ganar"){p.comidas="4";p.ayuno={...(p.ayuno||{}),on:false};}
  else{const v=BB_VENT[p.barbas.vent]||BB_VENT["16/8"];p.comidas="3a";p.ayuno={on:true,ini:v[0],h:v[1]};}
}
function bbRebuild(p){
  const ws=weekStart(today());const nm=buildWeek(p,ws);const old=p.menus[ws];const ti=(new Date().getDay()+6)%7;
  if(old&&old.days){for(let i=0;i<ti;i++)if(old.days[i])nm.days[i]=old.days[i];}
  p.menus[ws]=nm;delete p.shop[ws];
}
function bbMarkList(p,plan,mode){
  const L=BB_LIST[plan].filter(id=>FOOD[id]&&allowed(p,FOOD[id]));
  p.prefs=p.prefs||{};
  if(mode==="solo")Object.keys(p.prefs).forEach(k=>{if(p.prefs[k]===1)delete p.prefs[k];});
  L.forEach(id=>{if(p.prefs[id]!==-1)p.prefs[id]=1;});
  p.soloGusta=true;return L.length;
}

/* ---- Romper el sistema cada 10-15 días ---- */
function bbRompeDue(p){
  if(!bbOn(p)||bbPlan(p)==="ganar")return false;
  const last=(p.barbas.rompeHist||[]).slice(-1)[0]||p.barbas.desde;
  return daysBetween(last,today())>=12;
}
/* ---- Objetivos de proceso ---- */
const BB_HAB=[["v","Ventana de ayuno"],["s","Sin alcohol"],["m","Pasos o cardio"]];
function bbHabCard(p){
  if(!bbOn(p))return "";
  const H=p.barbas.hab||{};const t=today();const ws=weekStart(t);
  const days=Array.from({length:7},(_,i)=>addDays(ws,i)).filter(d=>d<=t);
  const hab=BB_HAB.filter(h=>h[0]!=="v"||bbPlan(p)!=="ganar");
  const score=d=>{const x=H[d]||{};return hab.filter(h=>x[h[0]]).length;};
  const y=addDays(t,-1);const failY=(H[y]&&score(y)<hab.length)||(!H[y]&&daysBetween(p.barbas.desde,y)>=0&&weekStart(y)===ws);
  const ses=(p.gym&&p.gym.log||[]).filter(l=>!l.mine&&weekStart(l.date)===ws).length;const plan=(p.gym&&p.gym.setup&&(p.gym.setup.dias||[]).length)||0;
  const pct=days.length?Math.round(days.reduce((a,d)=>a+score(d),0)/(days.length*hab.length)*100):0;
  const x=H[t]||{};
  return `<div class="card stack"><div class="row between"><span class="lbl">Objetivos de proceso · hoy</span><span class="small muted">Semana: ${pct} %${plan?` · ${ses}/${plan} sesiones`:""}</span></div>
    <div class="chips wrap">${hab.map(([k,tx])=>`<button class="${x[k]?"on":""}" data-a="bbHab" data-k="${k}">${x[k]?"✓ ":""}${tx}</button>`).join("")}</div>
    ${failY?`<p class="small">Ayer no salió del todo. No pasa nada: si fallas un día, que no sean dos. Hoy toca cumplir.</p>`:`<p class="small muted">Lo que depende de ti cada día. Si lo cumples el 80-85 % de las veces, el peso y la grasa acaban llegando.</p>`}</div>`;
}

/* ---- Pantallas ---- */
function bbCard(p){
  const menu=p.menus[UI.menuWeek];
  if(!bbOn(p))return `<div class="card flat row between" style="gap:10px;margin-bottom:14px"><div><span class="lbl">Sistema Barbas</span><p class="small" style="margin:2px 0 0">Ayuno, proteína en cada comida e hidratos según tu grasa y tus días de pesas. Económico.</p></div><button class="btn sm" data-a="bbOpen">Ver</button></div>`;
  const plan=bbPlan(p);const pl=BB_PLANS[plan];
  const vent=plan==="ganar"?"Sin ayuno":`Ayuno ${p.barbas.vent} · ${ayunoTxt(p)}`;
  const rebuild=menu&&!menu.barbas;
  const nextV=p.barbas.vent==="14/10"?"16/8":p.barbas.vent==="16/8"?"18/6":null;
  const ventUp=plan!=="ganar"&&nextV&&daysBetween(p.barbas.ventDesde||p.barbas.desde,today())>=14;
  return `<div class="card stack" style="margin-bottom:14px"><div class="row between"><span class="lbl">Sistema Barbas</span><button class="linklike small" data-a="bbOpen">Ajustes</button></div>
    <div><b>${esc(pl.t)}</b><p class="small muted" style="margin-top:2px">${esc(vent)}${plan==="definir"?" · más hidratos los días de pesas":""}</p></div>
    ${rebuild?`<div class="alert warn"><span class="dot"></span><div><b>El menú de esta semana es del modo normal</b><div style="margin-top:8px"><button class="btn sm pri" data-a="bbRebuild">Rehacer con el sistema desde hoy</button></div></div></div>`:""}
    ${ventUp?`<div class="alert ok"><span class="dot"></span><div><b>Llevas dos semanas con ${p.barbas.vent}</b>Si lo llevas bien, puedes pasar a ${nextV}. Sin prisa: el ayuno es una herramienta para comer menos, no un examen.<div style="margin-top:8px"><button class="btn sm" data-a="bbVent" data-v="${nextV}">Pasar a ${nextV}</button></div></div></div>`:""}
    ${bbRompeDue(p)?`<div class="alert ok"><span class="dot"></span><div><b>Toca romper el sistema</b>Cada 10-15 días, un día con más hidratos y otro horario para que el cuerpo no se acomode. Elige el día (mejor uno de pesas):
      <div class="chips wrap" style="margin-top:8px">${Array.from({length:7},(_,i)=>i).filter(i=>addDays(weekStart(today()),i)>=today()).map(i=>`<button data-a="bbRompe" data-i="${i}">${DIAS[i]}${bbTrainDay(p,i)?" · pesas":""}</button>`).join("")}</div>
      <button class="linklike small" data-a="bbRompeNo" style="margin-top:6px">Ahora no</button></div></div>`:""}
    <p class="small muted">Basado en «El sistema del Barbas», de Miquel Silvestre.</p></div>`;
}
function sheetBarbas(){
  const p=P();const on=bbOn(p);const auto=bbAutoPlan(p);const cur=on?bbPlan(p):auto;const pl=p.barbas&&p.barbas.plan;
  let bf=null;try{bf=computeTargets(p).bf;}catch(e){}
  return `<div class="sheet-h"><div><span class="lbl">Dieta</span><h2>Sistema Barbas</h2></div><button class="btn ghost sm" data-a="closeSheet">${ic("x",'width="18"')}</button></div>
  <div class="stack">
  <p class="small">Un sistema, no una dieta de seis semanas. Cuatro ideas: proteína alta en todas las comidas, mucha verdura y comida que sacia, fuerza para conservar el músculo y un déficit ligero, nunca agresivo. Sobre eso, ayuno por la mañana e hidratos donde el músculo los usa.</p>
  <div class="field"><span>Tu plan${bf!=null?` · grasa estimada ${nf(bf)} %`:""}</span>
    ${Object.entries(BB_PLANS).map(([k,v])=>`<button class="card ${cur===k?"on":""}" style="text-align:left;margin-bottom:8px;${cur===k?"outline:2px solid var(--acc)":""}" data-a="bbPlan" data-k="${k}"><b>${esc(v.t)}</b>${k===auto?` <span class="tag">recomendado</span>`:""}<p class="small muted" style="margin-top:4px">${esc(v.c)}</p></button>`).join("")}
    ${pl&&pl!==auto?`<button class="linklike small" data-a="bbPlan" data-k="">Volver al recomendado</button>`:""}</div>
  ${cur!=="ganar"?`<div class="field"><span>Ventana de ayuno</span><div class="seg">${Object.keys(BB_VENT).map(k=>`<button class="${(p.barbas&&p.barbas.vent||"16/8")===k?"on":""}" data-a="bbVent" data-v="${k}" data-q="1">${k}</button>`).join("")}</div>
    <span class="hint">Si nunca has ayunado, empieza por 14/10. En el ayuno, cero calorías: agua, café solo, té, infusiones y refrescos cero. Rómpelo con proteína y grasa, no con dulce.</span></div>`:""}
  <div class="field"><span>Lista de la compra del plan (25 alimentos, los más baratos)</span>
    <p class="small muted">${BB_LIST[cur].filter(id=>FOOD[id]).map(id=>esc(FOOD[id].name.toLowerCase())).join(", ")}.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="bbList" data-m="solo" data-k="${cur}">Usar solo esta lista</button><button class="btn sm ghost" data-a="bbList" data-m="add" data-k="${cur}">Añadirla a lo que ya tengo</button></div></div>
  ${on?`<button class="btn pri wide" data-a="bbApply">Guardar y rehacer el menú desde hoy</button><button class="btn ghost wide" data-a="bbOff">Volver a mi dieta de antes</button>`
      :`<button class="btn pri wide" data-a="bbOn">Activar y rehacer el menú desde hoy</button>`}
  <details class="card flat"><summary><b>Qué es experiencia y qué es ciencia</b></summary><div class="stack small" style="margin-top:8px">
    <p>Respaldado: déficit ligero, proteína alta (1,6-2,2 g por kilo), entrenar fuerza mientras pierdes grasa, comer la verdura y la proteína antes que el hidrato.</p>
    <p>Experiencia del autor, sin estudios que lo comparen: el ciclado de hidratos, la regla del 20 % y separar grasas de hidratos. Con las mismas calorías y proteína, el reparto cambia poco. Su valor es que ordena el día y ayuda a cumplir.</p>
    <p>El ayuno no adelgaza más que una dieta normal con las mismas calorías. Sirve a quien le cuesta menos no desayunar. Si a ti te pasa lo contrario, desactívalo.</p>
    <p>Si tienes diabetes, tomas medicación, estás embarazada o tus analíticas están alteradas, consulta antes con tu médico.</p></div></details>
  <p class="small muted">Basado en «El sistema del Barbas», de Miquel Silvestre. Textos y cantidades adaptados por Afina a tus números.</p></div>`;
}
const _viewDietaBB=viewDieta;
viewDieta=function(p){
  const h=_viewDietaBB(p);
  const add=`<div class="row" style="gap:8px;margin-bottom:14px"><button class="btn wide" style="flex:1" data-a="go" data-v="compra">${ic("cart",'width="18"')} Lista de la compra</button><button class="btn" data-a="go" data-v="cocina">${ic("pot",'width="18"')} Táper</button></div>`+bbCard(p)+bbHabCard(p);
  return h.replace(/(<button class="btn (?:pri )?wide" style="margin-bottom:14px" data-a="dietaOpen">)/,add+"$1");
};
const _sheetDietaBB=sheetDieta;
sheetDieta=function(){
  const p=P();const h=_sheetDietaBB();
  const row=`<div class="field"><span>Sistema Barbas</span><button class="btn wide" data-a="bbOpen">${bbOn(p)?"Activado · ajustes":"Ver el sistema"}</button></div>`;
  return h.replace('<div class="field"><span>1. Tipo de dieta</span>',row+'<div class="field"><span>1. Tipo de dieta</span>');
};
/* Etiqueta del día: pesas o descanso */

Object.assign(A,{
  bbOpen:()=>{UI.sheet=sheetBarbas;render();},
  bbPlan:el=>{const p=P();p.barbas=p.barbas||{vent:"16/8"};p.barbas.plan=el.dataset.k||null;if(bbOn(p))bbApplyCfg(p);save();render();},
  bbVent:el=>{const p=P();p.barbas=p.barbas||{};p.barbas.vent=el.dataset.v;p.barbas.ventDesde=today();
    if(bbOn(p)){bbApplyCfg(p);if(!el.dataset.q){bbRebuild(p);commit();toast("Ventana "+el.dataset.v+": menú rehecho desde hoy");return;}}save();render();},
  bbList:el=>{const p=P();const mode=el.dataset.m;
    if(mode==="solo"&&!confirm("Se desmarcan tus alimentos marcados y se marcan los 25 del plan. Los descartados siguen descartados. ¿Seguir?"))return;
    const n=bbMarkList(p,el.dataset.k,mode);save();render();toast(`${n} alimentos marcados`);},
  bbOn:()=>{const p=P();const plan=p.barbas&&p.barbas.plan||null;bbActivate(p,plan);
    if(!Object.values(p.prefs||{}).some(v=>v===1))bbMarkList(p,bbPlan(p),"add");
    bbRebuild(p);UI.sheet=null;commit();toast("Sistema activado");},
  bbApply:()=>{const p=P();bbApplyCfg(p);bbRebuild(p);UI.sheet=null;commit();toast("Menú rehecho desde hoy");},
  bbOff:()=>{const p=P();const pr=p.barbas&&p.barbas.prev;if(pr){p.comidas=pr.comidas;p.ayuno=pr.ayuno;p.reparto=pr.reparto;p.ciclado=pr.ciclado;p.recarga=pr.recarga;}
    p.barbas={...p.barbas,on:false};bbRebuild(p);UI.sheet=null;commit();toast("Vuelves a tu dieta de antes");},
  bbRebuild:()=>{const p=P();bbRebuild(p);commit();},
  bbRompe:el=>{const p=P();const di=+el.dataset.i;p.barbas.rompe={ws:weekStart(today()),di};p.barbas.rompeHist=[...(p.barbas.rompeHist||[]),addDays(weekStart(today()),di)].slice(-20);
    bbRebuild(p);commit();toast(`${DIAS[di]}: día con más hidratos`);},
  bbRompeNo:()=>{const p=P();p.barbas.rompeHist=[...(p.barbas.rompeHist||[]),addDays(today(),-8)].slice(-20);commit();},
  bbHab:el=>{const p=P();const t=today();p.barbas.hab=p.barbas.hab||{};const x=p.barbas.hab[t]=p.barbas.hab[t]||{};x[el.dataset.k]=!x[el.dataset.k];
    const keys=Object.keys(p.barbas.hab).sort();if(keys.length>120)keys.slice(0,keys.length-120).forEach(k=>delete p.barbas.hab[k]);commit();}
});

/* ---- Tope de gasto en la compra ---- */
const _viewCompraBB=viewCompra;
viewCompra=function(p){
  let h=_viewCompraBB(p);
  if(!p.menus[UI.menuWeek])return h;
  const pay=window.__shopPay||0;const tope=+p.presupuesto||0;const fam=typeof famFactor==="function"?famFactor(p):0;const pers=1+(fam||0);
  const box=`<div class="row between" style="gap:8px;align-items:center"><span class="small">Tope semanal</span><input class="inp num" style="max-width:110px" inputmode="decimal" id="pres_in" data-c="presSet" placeholder="sin tope" value="${tope||""}"></div>
    ${tope&&pay>tope?`<div class="alert warn"><span class="dot"></span><div><b>Te pasas ${eur(pay-tope)} de tu tope</b>Lo que más baja la cuenta: marcar «Menú económico» en Mis alimentos, pollo, huevo, legumbre y congelados en vez de pescado fresco, y cocinar en táper.</div></div>`
      :tope?`<p class="small good">Dentro de tu tope: te sobran ${eur(tope-pay)}.</p>`:""}
    <p class="small muted">Unos ${eur(pay/pers/7)} por persona y día${pers>1?` (${nf(pers,1).replace(",0","")} raciones)`:""}.</p>`;
  return h.replace(/(<p class="small muted">Precios orientativos de marca blanca)/,box+"$1");
};
CHG.presSet=el=>{const p=P();const v=parseFloat(String(el.value).replace(",","."));p.presupuesto=isFinite(v)&&v>0?Math.round(v):0;commit();};
