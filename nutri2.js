/* ===== Dieta 2: solo lo que marcas, cantidades de casa, números explicados, precios por súper y táper ===== */

/* ---- 1. Cantidades razonables por comida ---- */
const QCAP={huevo:[1,2,1],cerdo_bacon:[20,50,10],jamon_serrano:[20,60,10],lomo_embuchado:[20,60,10],cecina:[20,60,10],
  yogur_proteico:[1,2,1],skyr:[1,2,1],yogur_proteico_sl:[1,2,1],yogur_natural:[1,2,1],yogur_desnatado:[1,2,1],yogur_soja:[1,2,1],
  galletas_maria:[2,6,1],aguacate:[25,100,25],queso_curado:[10,40,5],queso_tierno:[15,50,5],crema_cacahuete:[10,20,5],crema_almendra:[10,20,5],
  claras:[100,250,50],whey:[1,1,1],biscotes:[2,6,1],tortitas_arroz:[2,6,1],tortitas_maiz:[2,6,1],pan_molde:[1,4,1]};
FOODS.forEach(f=>{
  if(QCAP[f.id]){f.q=QCAP[f.id];return;}
  if(f.cat==="fiambres"&&f.q&&f.q[1]>100)f.q=[f.q[0],100,f.q[2]];
  else if(f.cat==="legumbres"&&f.r==="C")f.q=[100,300,25];
  else if(f.r==="N"&&f.q&&f.q[1]>30)f.q=[f.q[0],30,f.q[2]];
  else if(f.id==="aove")f.q=[0,20,5];
  else if(f.cat==="tuberculos"&&f.q)f.q=[100,400,25];
  else if(f.cat==="pan"&&!f.u&&f.q&&f.q[1]>120)f.q=[f.q[0],120,f.q[2]];
  else if(f.cat==="cereales"&&!f.u&&f.q&&f.q[1]>130&&f.id!=="noquis"&&f.id!=="maiz_dulce")f.q=[f.q[0],130,f.q[2]];
});
ROLE_Q.P=[60,250,10];
/* Topes por día (suma de todas las comidas) */
const DAYCAP={huevo:3,_fiambres:120,_quesoG:60};
function capKey(f){return DAYCAP[f.id]!=null?f.id:f.cat==="fiambres"?"_fiambres":(f.cat==="quesos"&&f.r==="G")?"_quesoG":null;}
function enforceDayCaps(day){
  const meals=day.meals.filter(m=>!m.fuera);
  const tot={};meals.forEach(m=>m.items.forEach(it=>{const k=capKey(FOOD[it.id]);if(k)tot[k]=(tot[k]||0)+it.q;}));
  Object.entries(tot).forEach(([k,v])=>{
    let over=v-DAYCAP[k];if(over<=0)return;
    for(let i=meals.length-1;i>=0&&over>0;i--){
      const m=meals[i];
      for(let j=m.items.length-1;j>=0&&over>0;j--){
        const it=m.items[j];const f=FOOD[it.id];if(capKey(f)!==k)continue;
        const [a,,st]=qRange(f);const cut=Math.min(over,it.q);let nq=it.q-cut;
        if(nq<a){over-=it.q;m.items.splice(j,1);continue;}
        nq=Math.round(nq/st)*st;over-=it.q-nq;it.q=nq;
      }
    }
  });
}
const _dayCorrect0=dayCorrect;
dayCorrect=function(day){enforceDayCaps(day);_dayCorrect0(day);enforceDayCaps(day);};

/* ---- 2. Solo lo que marcas ----
   Si has marcado algo, el menú usa solo eso. Donde no marcaste nada, pone lo más básico y barato
   y te lo dice, para que lo marques o lo descartes. */
function soloOn(p){return p.soloGusta===true||(p.soloGusta!==false&&Object.values(p.prefs||{}).some(v=>v===1));}
const STAPLE={
  P:["pollo_pechuga","huevo","atun_lata","merluza","pavo_pechuga","lentejas","pavo_loncheado","jamon_cocido"],
  C:["arroz_blanco","pasta","patata","lentejas","garbanzos"],
  B:["pan_barra","pan_integral","pan_molde","avena","copos_maiz"],
  D:["yogur_natural","leche_semi","queso_fresco0","yogur_proteico","leche_sl","bebida_soja"],
  V:["tomate","lechuga","calabacin","judias_verdes","brocoli","zanahoria","pimiento_rojo","cebolla","menestra"],
  F:["platano","manzana","naranja","mandarina","pera"],
  G:["aove"],N:[]
};
let MENU_MISS=null;
function markFb(arr,role,slot){if(!arr._fb)Object.defineProperty(arr,"_fb",{value:{role,slot},enumerable:false,configurable:true});return arr;}
cands=function(p,role,slot,extra){
  const L=FOODS.filter(f=>f.r===role&&f.s.includes(slot)&&allowed(p,f)&&(!extra||extra(f)));
  if(!soloOn(p))return L;
  const lk=L.filter(f=>(p.prefs||{})[f.id]===1);
  if(lk.length)return lk;
  if(role==="N")return [];
  if(role==="G")return L.filter(f=>f.id==="aove");
  const st=L.filter(f=>STAPLE[role].includes(f.id));
  return markFb(st.length?st:L,role,slot);
};
function noteMiss(list,f){
  if(!MENU_MISS||!f||!list||!list._fb)return;
  const k=list._fb.role+"|"+list._fb.slot;(MENU_MISS[k]=MENU_MISS[k]||new Set()).add(f.id);
}
/* Elige el patrón de desayuno o merienda que más usa lo que has marcado */
function bestPat(opts){
  if(!opts.length)return null;
  const sc=opts.map(o=>o.lists.filter(l=>l&&l.length&&!l._fb).length*10+o.w*Math.random());
  let bi=0;sc.forEach((s,i)=>{if(s>sc[bi])bi=i;});return opts[bi].k;
}
templateMeal=function(p,type,ctx,avoid=[],T={kcal:600}){
  const K=T.kcal;if(ctx)ctx.slot=type;
  const it=[];
  const add=(list,av)=>{if(!list||!list.length)return null;const f=pick(p,list,ctx,av||[]);if(f){it.push({id:f.id,q:0});noteMiss(list,f);}return f;};
  if(type==="p"){
    if(p.favs&&p.favs.length&&Math.random()<0.2){
      const fv=p.favs.filter(x=>x.type==="p"&&x.items.every(id=>FOOD[id]&&allowed(p,FOOD[id])));
      if(fv.length){const x=fv[Math.floor(Math.random()*fv.length)];return x.items.map(id=>({id,q:0}));}
    }
    const P=add(cands(p,"P","p"),[...avoid,...(ctx?ctx.avoidP:[])]);
    /* Si la proteína ya es legumbre, no se añade otro hidrato de legumbre */
    const Cl=cands(p,"C","p");const Cn=P&&P.r==="C"?Cl.filter(f=>f.cat!=="legumbres"):Cl;
    add(Cn.length?(Cl._fb?markFb(Cn,"C","p"):Cn):Cl,avoid);
    const Vl=cands(p,"V","p");const v1=add(Vl,avoid);
    if(K>450&&Math.random()<0.45&&v1){const V2=Vl.filter(f=>f.id!==v1.id);if(V2.length)add(Vl._fb?markFb(V2,"V","p"):V2,avoid);}
    if(!P||P.f<15)add(cands(p,"G","p"));
    return it;
  }
  if(type==="d"){
    const bowlB=cands(p,"B","d",f=>f.bowl),toastB=cands(p,"B","d",f=>!f.bowl);
    const D=cands(p,"D","d"),PD=cands(p,"P","d"),Fd=cands(p,"F","d");
    const opts=[];
    if(bowlB.length&&D.length)opts.push({k:"bowl",lists:[D,bowlB],w:1});
    if(toastB.length&&(PD.length||D.length))opts.push({k:"tostada",lists:[PD.length?PD:D,toastB],w:1});
    const pat=bestPat(opts);
    if(pat==="bowl"){add(D,avoid);add(bowlB,avoid);add(Fd,avoid);if(K>380&&Math.random()<0.6)add(cands(p,"N","d"));}
    else if(pat==="tostada"){add(PD.length&&!(PD._fb&&D.length&&!D._fb)?PD:D,avoid);add(toastB,avoid);add(cands(p,"G","d"));if(K>380&&Math.random()<0.5)add(Fd,avoid);}
    else {add(Fd);add(cands(p,"N","d"));}
    return it;
  }
  const D=cands(p,"D","s"),Ps=cands(p,"P","s"),B=cands(p,"B","s",f=>!f.bowl),F=cands(p,"F","s"),N=cands(p,"N","s");
  const opts=[];if(D.length)opts.push({k:"yogur",lists:[D,F],w:2});if(Ps.length&&B.length)opts.push({k:"bocadillo",lists:[Ps,B],w:1});if(F.length)opts.push({k:"fruta",lists:[F,N],w:1});
  const pat=bestPat(opts);
  if(pat==="yogur"){add(D,avoid);add(F,avoid);if(K>220&&Math.random()<0.5)add(N);}
  else if(pat==="bocadillo"){add(Ps,avoid);add(B,avoid);if(K>260&&Math.random()<0.3)add(F,avoid);}
  else {add(F,avoid);add(N);}
  return it;
};
/* Modo económico (por defecto): entre lo permitido, lo barato sale más */
function econOn(p){return p.economico!==false;}
const _medPrice={};
function rolePriceMed(p,role){
  const k=role+"|"+(p.super||"");if(_medPrice[k])return _medPrice[k];
  const L=FOODS.filter(f=>f.r===role).map(f=>unitCost(p,f)).filter(x=>x>0).sort((a,b)=>a-b);
  return _medPrice[k]=L.length?L[Math.floor(L.length/2)]:1;
}
/* Coste comparable: en proteínas y lácteos, € por gramo de proteína; en el resto, € por kilo */
function unitCost(p,f){const kg=priceKg(p,f.id);if(!kg)return 0;return (f.r==="P"||f.r==="D")&&f.p>0?kg/f.p:kg;}
pick=function(p,list,ctx,avoid=[]){
  let pool=list.filter(f=>!avoid.includes(f.id));if(!pool.length)pool=list;
  if(!pool.length)return null;
  const role=pool[0].r;
  if(ctx&&ctx.use){
    const usedRole=Object.keys(ctx.use).filter(id=>FOOD[id]&&FOOD[id].r===role);
    if(usedRole.length>=(ROLE_CAP[role]||9)){const r2=pool.filter(f=>usedRole.includes(f.id));if(r2.length)pool=r2;}
  }
  const L=pool;const econ=econOn(p);const med=econ?rolePriceMed(p,role):1;
  const ws=L.map(f=>{
    const use=(ctx&&ctx.use[f.id])||0;
    const rep=ROLE_REUSE[f.r]?(1+use*1.5):1/(1+use*1.2);
    const mw=typeof medWeight==="function"?medWeight(p,f,ctx,ctx&&ctx.slot):1;
    const pr=econ?unitCost(p,f):0;const ec=econ&&pr>0?clamp(Math.pow(med/pr,0.8),0.15,2.5):1;
    return ((p.prefs||{})[f.id]===1?4:1)*rep*(f.id==="aove"?3:1)*(f.r==="P"&&f.f>12?0.35:1)*(f.r==="D"?(f.p>=8?2.5:0.6):1)*mw*ec*(f.id==="huevo"&&ctx&&ctx.slot==="p"?0.4:1);
  });
  let r=Math.random()*ws.reduce((a,b)=>a+b,0);
  for(let i=0;i<L.length;i++){r-=ws[i];if(r<=0)return L[i];}
  return L[L.length-1];
};
/* Fruta y frutos secos que añade la base mediterránea: también solo de lo marcado */
medDaily=function(p,day,ctx){
  const meals=day.meals.filter(m=>!m.fuera);if(!meals.length)return;
  const count=r=>meals.reduce((a,m)=>a+m.items.filter(it=>FOOD[it.id].r===r).length,0);
  const addI=(m,f,q,list)=>{if(!f)return;m.items.push({id:f.id,q});ctx.use[f.id]=(ctx.use[f.id]||0)+1;noteMiss(list,f);};
  const solo=soloOn(p);const liked=f=>(p.prefs||{})[f.id]===1;
  if(!meals.some(m=>m.items.some(it=>FOOD[it.id].cat==="secos"))){
    let N=FOODS.filter(f=>f.cat==="secos"&&allowed(p,f));if(solo)N=N.filter(liked);
    if(N.length){const tgt=meals.find(m=>m.type==="s")||meals.find(m=>m.type==="d")||meals[meals.length-1];addI(tgt,pick(p,N,ctx),20);}
  }
  let need=medFruitMin(p)-count("F");
  if(need>0){
    let F=FOODS.filter(f=>f.r==="F"&&allowed(p,f));
    if(solo){const lk=F.filter(liked);F=lk.length?lk:markFb(F.filter(f=>STAPLE.F.includes(f.id)),"F","x");}
    if(F.length){
      const order=[...meals.filter(m=>m.type!=="p"),...meals.filter(m=>m.type==="p")];
      for(const m of order){if(need<=0)break;if(m.items.some(it=>FOOD[it.id].r==="F"))continue;
        const f=pick(p,F,ctx,m.items.map(i=>i.id));addI(m,f,fixedQ(f),F);need--;}
    }
  }
};
const _buildWeek0=buildWeek;
buildWeek=function(p,ws){
  MENU_MISS={};
  let menu;
  try{menu=_buildWeek0(p,ws);}finally{
    const miss=MENU_MISS;MENU_MISS=null;
    if(menu){menu.miss=Object.entries(miss).map(([k,s])=>{const [role,slot]=k.split("|");return {role,slot,ids:[...s]};});
      menu.solo=soloOn(p);}
  }
  if(p.taper&&p.taper.on)taperize(p,menu);
  return menu;
};
const _regenMeal0=regenMeal;
regenMeal=function(p,menu,di,mi){MENU_MISS={};try{_regenMeal0(p,menu,di,mi);}finally{MENU_MISS=null;}enforceDayCaps(menu.days[di]);};

const MISS_ROLE={P:"proteína (carne, pescado, huevo, fiambre)",C:"arroz, pasta, patata o legumbre",B:"pan o cereal",D:"lácteos",V:"verdura",F:"fruta"};
const MISS_SLOT={d:"el desayuno",p:"comidas y cenas",s:"media mañana y merienda",x:"la fruta del día"};
const PROT_SUG=["queso_batido","yogur_proteico","claras","atun_lata","queso_fresco0","pavo_loncheado","huevo","lentejas","garbanzos"];
function protHint(p,menu){
  const ds=menu.days.filter(d=>!d.meals.some(m=>m.fuera));if(!ds.length)return "";
  const gap=ds.reduce((a,d)=>{const T=d.T||menu.targets;return a+(dayTotals(d).p-T.p)/T.p;},0)/ds.length;
  if(gap>-0.07)return "";
  const sug=PROT_SUG.filter(id=>FOOD[id]&&allowed(p,FOOD[id])&&(p.prefs||{})[id]!==1).slice(0,4);
  return `<div class="alert warn"><span class="dot"></span><div><b>Te queda corta la proteína (un ${Math.round(-gap*100)} % menos)</b>Con lo que has marcado no llego sin poner raciones exageradas. ${sug.length?`Lo más barato para subirla: ${sug.map(id=>esc(FOOD[id].name.toLowerCase())).join(", ")}. Marca alguno y rehaz el menú.`:"Marca algún lácteo alto en proteína o más proteína para el desayuno."}<div style="margin-top:8px"><button class="btn sm" data-a="go" data-v="alimentos">Mis alimentos</button></div></div></div>`;
}
function missCard(p,menu){
  if(!menu)return "";
  return missCard0(p,menu)+protHint(p,menu);
}
function missCard0(p,menu){
  if(!menu||!menu.miss||!soloOn(p))return "";
  const L=(menu.miss||[]).filter(x=>x.ids&&x.ids.length&&MISS_ROLE[x.role]);
  if(!L.length)return `<div class="alert ok"><span class="dot"></span><div><b>Menú hecho solo con lo que has marcado</b>No sale nada que no hayas elegido. Si quieres más variedad, marca más alimentos en Mis alimentos.</div></div>`;
  return `<div class="alert warn"><span class="dot"></span><div><b>Te faltan alimentos por marcar</b>El menú usa solo lo que marcaste. Donde no había nada he puesto lo más básico y barato:<ul style="margin:6px 0 0;padding-left:18px">${L.map(x=>`<li>${x.role==="F"&&x.slot==="x"?"Fruta":"En "+MISS_SLOT[x.slot]+", "+MISS_ROLE[x.role]}: ${x.ids.map(id=>esc(FOOD[id].name.toLowerCase())).join(", ")}</li>`).join("")}</ul><div style="margin-top:8px"><button class="btn sm pri" data-a="go" data-v="alimentos">Marcar o descartar en Mis alimentos</button></div></div></div>`;
}

/* ---- 3. Un solo objetivo y los números explicados ---- */
function goalLine(p){
  const gc=typeof goalCfg==="function"?goalCfg(p):null;if(!gc)return "";
  const verbo=p.embarazo?"comer en mantenimiento":p.objetivo==="perder"?"perder grasa":p.objetivo==="ganar"?"ganar músculo":"mantener tu peso";
  return `${gc.t}: ${verbo}`;
}
function sheetNumeros(){
  const p=P();const c=computeTargets(p);const t=p.targets||c;const gc=goalCfg(p);
  const af=actFactor(p);const peso=c.peso;const adj=Math.min(peso,c.lbm/0.75);
  const band=banda(p);const diff=t.kcal-c.tdee;const ed=edadDe(p);
  const pct=c.tdee?Math.round(Math.abs(diff)/c.tdee*100):0;
  const kgSem=p.objetivo==="mantener"?null:[band[0]*peso/100,band[1]*peso/100];
  const why={perder:`Comes unas ${Math.abs(diff)} kcal menos de lo que gastas (un ${pct} %). Es un déficit ${pct<=15?"suave":"moderado"}: suficiente para quitar grasa sin que el cuerpo tire del músculo, siempre que entrenes y llegues a la proteína.`,
    ganar:`Comes unas ${Math.abs(diff)} kcal más de lo que gastas (un ${pct} %). Un superávit pequeño: da material para construir músculo sin acumular grasa de más.`,
    mantener:`Comes más o menos lo que gastas. El peso se queda estable y el entreno hace el resto.`}[p.embarazo?"mantener":p.objetivo];
  const recompTxt=p.meta==="recomp"?`<p class="small"><b>Recomposición no es «bajar peso».</b> Se busca bajar grasa y conservar o ganar músculo a la vez. Por eso el déficit no se aprieta más y la proteína va alta. La báscula baja despacio; la cintura y el espejo cambian antes. El entreno y la dieta van con el mismo objetivo: los dos salen de aquí.</p>`:"";
  const row=(l,v,e)=>`<tr><td>${l}${e?`<br><span class="small muted">${e}</span>`:""}</td><td class="num"><b>${v}</b></td></tr>`;
  const protKg=nf(t.p/peso,1);
  return `<div class="sheet-h"><div><span class="lbl">Tu dieta</span><h2>Cómo calculo tus números</h2></div><button class="btn ghost sm" data-a="closeSheet">${ic("x",'width="18"')}</button></div>
  <div class="stack">
  <div class="card flat"><span class="lbl">Qué buscamos</span><p style="margin-top:4px"><b>${esc(goalLine(p))}</b></p><p class="small">${esc(why)}</p>${kgSem?`<p class="small">Ritmo esperado: ${p.objetivo==="ganar"?"subir":"bajar"} entre ${nf(kgSem[0],2)} y ${nf(kgSem[1],2)} kg por semana. Más rápido no es mejor: se pierde músculo y cuesta mantenerlo.</p>`:""}</div>
  ${recompTxt}
  <div class="scroll"><table class="t"><tbody>
  ${row("1. Lo que gastas en reposo",`${c.bmr} kcal`,`Fórmula de Mifflin-St Jeor con tu peso (${nf(peso)} kg), altura (${p.altura} cm), edad (${ed}) y sexo. Es lo que quema tu cuerpo sin moverte.`)}
  ${row("2. Tu actividad",`× ${nf(af,2)}`,`Trabajo ${({sentado:"sentado",mixto:"mixto",fisico:"físico"})[p.trabajo]||"sentado"}, unos ${p.pasos||0} pasos y ${planDays(p).length} entrenos a la semana.`)}
  ${row("3. Lo que gastas al día",`${c.tdee} kcal`,"Reposo por actividad. Es una estimación: con 3 semanas de pesadas la app lo corrige con tu gasto real.")}
  ${row("4. Lo que comes",`${t.kcal} kcal`,diff<0?`${Math.abs(diff)} kcal por debajo del gasto. Nunca bajo de ${c.floor} kcal.`:diff>0?`${diff} kcal por encima del gasto.`:"Igual que el gasto.")}
  ${row("Proteína",`${t.p} g`,`${protKg} g por kilo. Se calcula con tu masa magra (${nf(c.lbm)} kg, con un ${nf(c.bf)} % de grasa estimada). Es lo que protege el músculo.`)}
  ${row("Grasa",`${t.f} g`,"Lo justo para hormonas y saciedad, sobre todo de aceite de oliva.")}
  ${row("Hidratos",`${t.c} g`,"El resto de las calorías. Son la gasolina del entreno: arroz, pasta, patata, legumbre, pan y fruta.")}
  </tbody></table></div>
  ${(["kcal","p","f","c"].some(k=>t[k]!==c[k]))?`<p class="small muted">Tus objetivos actuales no coinciden exactamente con la fórmula porque la app ya los ha ajustado con tus semanas reales (o por un cambio tuyo). La fórmula daría ${c.kcal} kcal.</p>`:""}
  <p class="small muted">Las calorías y los macros son de lo que comes tú. Si cocinas para la familia, la lista de la compra suma sus raciones aparte.</p>
  </div>`;
}

/* ---- 4. Precios por supermercado ----
   Precios orientativos de marca blanca (diciembre de 2026). Cada tienda cambia por zona y ofertas:
   toca un precio para poner el de tu súper y se queda guardado. */
const SUPERS=[["mercadona","Mercadona",1],["lidl","Lidl",0.97],["alcampo","Alcampo",0.96],["consum","Consum",0.99],["carrefour","Carrefour",1.01],["eci","El Corte Inglés",1.22]];
const SUPER=Object.fromEntries(SUPERS.map(s=>[s[0],{id:s[0],t:s[1],k:s[2]}]));
const PRECIO_FECHA="diciembre de 2026";
/* € por kilo, o € por unidad si el alimento se cuenta por unidades (huevo, yogur, fruta por pieza...) */
const PRECIO_BASE={
  pollo_pechuga:7.5,pollo_solomillo:8.5,pollo_contramuslo:6.5,pollo_muslo:3.9,pollo_picada:6.5,pavo_pechuga:9.5,pavo_solomillo:10,burger_pollo:7,
  ternera_filete:15,ternera_picada5:11,ternera_picada15:9,picada_mixta:7,burger_vacuno:9,ternera_guisar:12,ternera_solomillo:35,vacuno_lomo_bajo:22,vacuno_entrecot:22,ternera_redondo:15,
  cerdo_lomo:7,cerdo_solomillo:9,cerdo_lomo_adobado:7.5,cerdo_secreto:13,cerdo_presa:14,cerdo_costillas:6,cerdo_chuleta:6,cerdo_panceta:7,cerdo_bacon:10,cerdo_salchichas:6,conejo:8,cordero_pierna:14,higado_ternera:7,
  pavo_loncheado:11,pollo_loncheado:11,jamon_cocido:11,jamon_serrano:18,lomo_embuchado:22,cecina:28,
  merluza:9,bacalao:12,salmon:15,atun_fresco:18,dorada:9,lubina:9,sardinas:6,caballa:6,rape:18,emperador:15,lenguado:14,salmon_ahumado:28,atun_lata:14,atun_aceite:14,surimi:6,
  gambas:12,langostinos:11,mejillones:4,calamar:10,sepia:10,pulpo:20,almejas:15,
  huevo:0.27,claras:4,
  yogur_proteico:0.45,skyr:0.7,queso_batido:3,yogur_natural:0.2,yogur_desnatado:0.2,yogur_griego:0.33,kefir:3.5,requeson:6,leche_desnatada:0.95,leche_semi:0.95,leche_entera:1,leche_sl:1.15,
  yogur_proteico_sl:0.5,whey:0.75,bebida_soja:1.3,bebida_avena:1.3,yogur_soja:0.35,queso_fresco0:5,
  queso_burgos:7,mozzarella:8,queso_tierno:9,queso_curado:13,queso_cabra:12,queso_feta:11,queso_light:0.15,hummus:6,
  tofu:6,tempeh:12,seitan:10,vegprot_heura:15,soja_texturizada:7,edamame:5,
  garbanzos:3.3,lentejas:3.3,alubias_blancas:3.3,alubias_rojas:3.3,
  arroz_blanco:1.3,arroz_integral:1.8,arroz_basmati:2.5,arroz_vasito:0.65,pasta:1.4,pasta_integral:1.8,pasta_legumbre:6,quinoa:6,cuscus:2.5,noquis:3.5,tortilla_trigo:0.2,maiz_dulce:4,
  patata:1.3,boniato:2,patata_horno_cong:2.5,
  pan_barra:2.4,pan_integral:3.5,pan_centeno:4,pan_molde:0.1,pan_pita:0.25,biscotes:0.06,pan_sin_gluten:9,tortitas_arroz:0.08,tortitas_maiz:0.09,avena:2,muesli:4,copos_maiz:3,granola:6,galletas_maria:0.03,
  brocoli:2.5,calabacin:1.8,berenjena:2,pimiento_rojo:3,pimiento_verde:2.5,tomate:2.5,lechuga:2.5,espinacas:6,judias_verdes:4,esparragos:6,champinones:4,setas:7,cebolla:1.4,zanahoria:1.2,
  coliflor:2.2,repollo:1.2,coles_bruselas:4,alcachofa:4,pepino:1.8,calabaza:1.8,puerro:3,acelgas:3,rucula:10,canonigos:10,ensalada_mezcla:6,guisantes:3,salteado_cong:3,menestra:2.5,espinacas_cong:2,gazpacho:2.8,
  platano:0.28,manzana:0.35,pera:0.35,naranja:0.3,mandarina:0.15,kiwi:0.3,melocoton:0.35,nectarina:0.35,ciruela:0.15,higos:0.25,caqui:0.45,
  fresas:4,arandanos:14,frambuesas:16,uva:3.5,sandia:1.2,melon:1.6,pina:1.8,mango:4,cerezas:7,granada:3,papaya:4,frutos_rojos_cong:7,datiles:0.06,pasas:6,
  almendras:14,nueces:12,anacardos:16,avellanas:14,pistachos:22,cacahuetes:6,crema_cacahuete:9,crema_almendra:16,chia:8,lino:5,pipas_calabaza:14,pipas_girasol:7,choco85:11,choco70:9,
  aove:9.5,aguacate:4.5,aceitunas:6,mantequilla:9
};
function superOf(p){return SUPER[p.super]||SUPER.mercadona;}
/* Precio en € por kilo (interno) */
function priceKg(p,id,sid){
  const f=FOOD[id];if(!f)return 0;const s=SUPER[sid]||superOf(p);
  const own=((p.precios||{})[s.id]||{})[id];
  if(own!=null)return f.u?own/f.u*1000:own;
  const b=PRECIO_BASE[id];if(b==null)return 0;
  return (f.u?b/f.u*1000:b)*s.k;
}
/* Precio para mostrar: por unidad si se cuenta por unidades */
function priceShow(p,id,sid){const f=FOOD[id];const kg=priceKg(p,id,sid);return f.u?kg*f.u/1000:kg;}
const eur=n=>n==null||isNaN(n)?"—":Number(n).toLocaleString("es-ES",{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2});
/* Coste de una fila de la compra: lo que pagas en caja (envases completos) y lo que te comes */
function rowCost(p,f,v,sid){
  const kg=priceKg(p,f.id,sid);if(!kg||!v)return {pay:0,eat:0};
  const pk=packOf(f);const merma=MERMA[f.id]||0;
  const gEat=f.u?v.need*f.u:v.need;
  let gPay;
  if(pk){const n=Math.max(1,Math.ceil(v.buy/pk[0]));gPay=pk[3]?n*pk[0]*(f.u||0):n*pk[0];if(pk[3]&&!f.u)gPay=gEat;}
  else gPay=f.u?v.need*f.u:v.buy;
  return {pay:gPay/1000*kg,eat:(gEat/(1-(f.u?0:merma)))/1000*kg};
}

/* Compra por días: deja en el menú solo el día elegido */
function menuOnlyDay(menu,di){const m=JSON.parse(JSON.stringify(menu));m.days.forEach((d,i)=>{if(i!==di)d.meals=[];});return m;}

viewCompra=function(p){
  const ws=UI.menuWeek;const menu=p.menus[ws];
  if(!menu)return `<div class="head"><div><h1>Compra</h1></div>${weekNav(ws,"menuW")}</div><div class="card empty"><h2>Primero genera el menú</h2><p class="muted">La lista sale de lo que vas a comer esa semana.</p><button class="btn pri" data-a="go" data-v="dieta">Ir a la dieta</button></div>`;
  const isCur=ws===weekStart(today());const todayIdx=(new Date().getDay()+6)%7;
  const mode=UI.shopMode||"una";const from=mode!=="dia"&&isCur&&UI.shopFrom?todayIdx:0;
  const dDay=UI.shopDay??(isCur?todayIdx:0);
  const src=mode==="dia"?menuOnlyDay(menu,dDay):menu;
  const rows=shopBuild(p,src,{split:mode==="dos",from});
  const pantry=p.pantry||{};
  const gotKey=mode==="dia"?ws+"#d"+dDay:ws;
  const got=p.shop[gotKey]||{};
  const live=rows.filter(r=>!pantry[r.id]),inPantry=rows.filter(r=>pantry[r.id]);
  const S=superOf(p);
  const parts=mode==="dos"?[["p1","Compra 1 · fin de semana o lunes","Todo lo que no caduca y los frescos de lunes a miércoles."],["p2","Compra 2 · miércoles o jueves","Frescos de jueves a domingo: carne, pescado, pan, fruta y verdura."]]
    :mode==="dia"?[["all",`Compra para el ${DIAS[dDay].toLowerCase()}`,"Solo lo que comes ese día. Lo de despensa (aceite, arroz, pasta) sale entero la primera vez: márcalo como «Lo tengo en casa»."]]
    :[["all",from?"Desde hoy hasta el domingo":"Toda la semana",""]];
  let pay=0,eat=0;const sums={};SUPERS.forEach(s=>sums[s[0]]=0);
  live.forEach(r=>{const keys=mode==="dos"?["p1","p2"]:["all"];keys.forEach(k=>{const v=r[k];if(!v)return;const c=rowCost(p,r.f,v,S.id);pay+=c.pay;eat+=c.eat;SUPERS.forEach(s=>{sums[s[0]]+=rowCost(p,r.f,v,s[0]).pay;});});});
  window.__shopPay=pay;window.__shopEat=eat;
  const cheapest=SUPERS.filter(s=>s[0]!=="eci").sort((a,b)=>sums[a[0]]-sums[b[0]])[0];
  const total=live.length;const n=live.filter(r=>got[r.id]).length;
  const fam=famFactor(p);
  const li=(r,k)=>{const gk=k==="p2"?r.id+"#2":r.id;const v=r.v;const c=rowCost(p,r.f,v,S.id);const ps=priceShow(p,r.f.id,S.id);
    const own=((p.precios||{})[S.id]||{})[r.f.id]!=null;
    return `<li class="${got[gk]?"got":""}"><input type="checkbox" id="sh_${gk.replace("#","_")}" data-c="shop2" data-id="${gk}" ${got[gk]?"checked":""} aria-label="${esc(r.f.name)}">
    <details><summary><span class="sn">${esc(r.f.name)}</span><b class="num">${esc(v.main)}</b>${c.pay?`<span class="num small muted" style="margin-left:8px">${eur(c.pay)}</span>`:""}</summary>
    <div class="sdet">${v.sub.length?`<p>${esc(v.sub.join(" · "))}</p>`:""}<p class="muted">Para: ${esc(r.uses.join(", "))}</p>
    <p class="small">${ps?`${own?"Tu precio":"Precio orientativo"} en ${esc(S.t)}: <b>${eur(ps)}</b> ${r.f.u?"por "+esc(r.f.un):"el kilo"}`:"Sin precio"} <button class="linklike" data-a="precioSet" data-id="${r.f.id}">${own?"Cambiar":"Poner el de mi tienda"}</button></p>
    <div class="row" style="gap:6px;flex-wrap:wrap">${r.pantry?`<button class="btn sm" data-a="pantry" data-id="${r.id}">Lo tengo en casa</button>`:""}<button class="btn sm ghost" data-a="shopBan" data-id="${r.f.id}">No me gusta: quitarlo del menú</button></div></div></details></li>`;};
  return `<div class="head"><div><h1>Compra</h1><p class="sub">${n} de ${total} productos${inPantry.length?` · ${inPantry.length} en tu despensa`:""}</p></div>${weekNav(ws,"menuW")}</div>
  <div class="stack">
  <div class="card stack"><span class="lbl">¿Dónde compras?</span>
    <div class="chips wrap">${SUPERS.map(([id,t])=>`<button class="${S.id===id?"on":""}" data-a="superSet" data-k="${id}">${t}</button>`).join("")}</div>
    <div class="row between" style="align-items:flex-end"><div><span class="lbl">Pagas en caja</span><div class="big">${eur(pay)}</div></div><div style="text-align:right"><span class="lbl">Lo que te comes</span><div class="num" style="font-size:1.2rem;font-weight:700">${eur(eat)}</div></div></div>
    <p class="small muted">«Pagas» suma envases enteros; «te comes» es lo que usa el menú (lo que sobra queda para otra semana).${fam?` Incluye las raciones de la familia (${esc(famPeople(p))}).`:""}${cheapest&&cheapest[0]!==S.id&&sums[S.id]-sums[cheapest[0]]>1?` En ${cheapest[1]} saldría por unos ${eur(sums[cheapest[0]])}.`:""}</p>
    <p class="small muted">Precios orientativos de marca blanca (${PRECIO_FECHA}). Cambian por zona y ofertas: toca un producto y pon el de tu tienda; se queda guardado.</p></div>
  ${familiaCard(p)}
  <div class="seg">${[["una","Semana"],["dos","Dos compras"],["dia","Por días"]].map(([k,t])=>`<button class="${mode===k?"on":""}" data-a="shopMode" data-k="${k}">${t}</button>`).join("")}</div>
  ${mode==="dia"?`<div class="tabs">${menu.days.map((_,i)=>`<button class="${i===dDay?"on":""}" data-a="shopDay" data-i="${i}"><b>${DIAS[i][0]==="M"&&i===2?"X":DIAS[i][0]}</b><span>${parseD(addDays(ws,i)).getDate()}</span></button>`).join("")}</div>`:""}
  ${isCur&&mode!=="dia"?`<label class="chk sm-chk"><input type="checkbox" data-c="shopFrom" id="shop_from" ${UI.shopFrom?"checked":""}> Solo desde hoy</label>`:""}
  ${mode==="dos"?`<p class="small muted">Útil si no cocinas todo de una vez: la carne, el pescado y la verdura llegan frescos al final de la semana. Si cocinas en táper el domingo, con una compra basta.</p>`:""}
  ${parts.map(([k,t,d])=>{const groups=shopGroups(live,k);return `<div class="stack"><div><h2>${t}</h2>${d?`<p class="small muted">${d}</p>`:""}</div>
    ${groups.length?groups.map(s=>`<div class="card shop"><span class="lbl">${s.sec}</span><ul style="margin-top:6px">${s.items.map(r=>li(r,k)).join("")}</ul></div>`).join(""):`<p class="muted small">Nada que comprar aquí.</p>`}</div>`;}).join("")}
  ${inPantry.length?`<details class="card"><summary><b>En tu despensa</b><span class="small muted"> · no se añade a la compra</span></summary><ul class="shop" style="margin-top:8px;padding:0">${inPantry.map(r=>`<li><span style="flex:1">${esc(r.f.name)} <span class="small muted">· usas ${gtxt(r.all.need*(r.f.u||1))}</span></span><button class="btn sm" data-a="pantry" data-id="${r.id}">Ya no me queda</button></li>`).join("")}</ul></details>`:""}
  <div class="row"><button class="btn pri" data-a="copyShop">Copiar lista</button>${n?`<button class="btn ghost" data-a="clearShop2">Desmarcar todo</button>`:""}</div>
  <details class="card"><summary><b>Cómo leer las cantidades</b></summary><div class="stack small" style="margin-top:10px">
    <p>Lo que pone en grande es lo que compras: el formato habitual del súper o el peso que pides en el mostrador. Debajo, lo que vas a comer y para qué día. Toca un producto para verlo.</p>
    <p>Arroz, pasta, legumbre seca, avena y carne van en crudo. Cocinados cambian de peso: 100 g de arroz crudo son unos 280 g cocido, 100 g de pasta unos 220 g, y la carne pierde un 25 %. Pesa siempre en crudo.</p>
    <p>En fruta, verdura, marisco y carne con hueso ya se suma lo que se tira (piel, hueso, cáscara). Por eso compras más de lo que comes.</p>
    <p>No incluye las comidas que marcaste como «Como fuera», ni sal, especias o vinagre.</p></div></details>
  </div>`;
};
const _shopText0=shopText;
shopText=function(menu){
  const p=P();const mode=UI.shopMode||"una";
  if(mode!=="dia")return _shopText0(menu)+"\n\n"+superOf(p).t;
  const isCur=UI.menuWeek===weekStart(today());const di=UI.shopDay??(isCur?(new Date().getDay()+6)%7:0);
  const rows=shopBuild(p,menuOnlyDay(menu,di),{}).filter(r=>!(p.pantry||{})[r.id]);
  return DIAS[di].toUpperCase()+"\n\n"+shopGroups(rows,"all").map(s=>s.sec.toUpperCase()+"\n"+s.items.map(r=>"- "+r.f.name+": "+r.v.main).join("\n")).join("\n\n");
};

/* ---- 5. Táper: cocinar para varios días ----
   Comida y cena se repiten en bloques (lun-mié y jue-dom) para cocinar 1 o 2 veces por semana. */
const TAPER_BLOCKS=[[0,1,2],[3,4,5,6]];
function taperize(p,menu){
  if(!menu)return;
  TAPER_BLOCKS.forEach(bl=>{
    const d0=menu.days[bl[0]];if(!d0)return;
    d0.meals.forEach((m0,mi)=>{
      if(m0.type!=="p"||m0.fuera)return;
      bl.slice(1).forEach(di=>{const m=menu.days[di]&&menu.days[di].meals[mi];if(!m||m.fuera||m.type!=="p")return;
        m.items=m0.items.map(it=>({id:it.id,q:it.q}));m.taper=true;});
      m0.taper=true;
    });
    bl.slice(1).forEach(di=>{const d=menu.days[di];if(d){enforceDayCaps(d);}});
  });
  menu.taper={on:true,tandas:(p.taper&&p.taper.tandas)||2};
}
function dishName(items){
  const it=items.map(i=>FOOD[i.id]).filter(Boolean);
  const P=it.find(f=>f.r==="P"),C=it.find(f=>f.r==="C"&&f!==P),V=it.filter(f=>f.r==="V");
  const lc=s=>s.toLowerCase();
  const parts=[P?P.name:(C?C.name:"Plato")];
  if(C&&P)parts.push("con "+lc(C.name));
  if(V.length)parts.push((C&&P?"y ":"con ")+V.map(f=>lc(f.name)).join(" y "));
  return parts.join(" ");
}
/* Sabor sin calorías: especias y aliños según la proteína */
const SAZON={aves:"pimentón dulce, ajo en polvo, orégano y un chorrito de limón",vacuno:"ajo, romero, pimienta negra y un poco de mostaza",cerdo:"pimentón de la Vera, ajo y tomillo",
  otras:"ajo, romero y laurel",pescado:"ajo, perejil, limón y una pizca de pimentón",marisco:"ajo, guindilla al gusto y perejil",huevos:"pimienta, cebollino o pimentón",
  legumbres:"comino, pimentón, laurel y un sofrito de cebolla, ajo y tomate",vegprot:"salsa de soja baja en sal, jengibre y ajo",fiambres:"orégano y tomate rallado"};
const _recipe0=recipe;
recipe=function(meal){
  const s=_recipe0(meal);
  if(meal.type==="p"){
    const P=meal.items.map(i=>FOOD[i.id]).find(f=>f&&f.r==="P")||meal.items.map(i=>FOOD[i.id]).find(f=>f&&f.cat==="legumbres");
    if(P&&SAZON[P.cat])s.push(`Para darle sabor sin sumar calorías: ${SAZON[P.cat]}. Sal con moderación.`);
    if(meal.items.some(i=>FOOD[i.id]&&FOOD[i.id].r==="V"))s.push("Si la verdura es para táper, déjala al dente: al recalentar termina de hacerse.");
  }
  return s;
};
function taperRecipes(p,menu){
  if(!menu||!menu.taper)return [];
  const out=[];const k=famFactor(p);
  TAPER_BLOCKS.forEach((bl,bi)=>{
    const d0=menu.days[bl[0]];if(!d0)return;
    d0.meals.forEach((m0,mi)=>{
      if(m0.type!=="p"||m0.fuera)return;
      const days=bl.filter(di=>{const m=menu.days[di]&&menu.days[di].meals[mi];return m&&!m.fuera&&m.taper;});
      if(!days.length)return;
      const fam=famMeal(p,m0)?k:0;
      out.push({block:bi,mi,meal:m0,name:dishName(m0.items),days,racTu:days.length,racFam:Math.round(days.length*fam*10)/10,mult:days.length*(1+fam)});
    });
  });
  return out;
}
const _viewCocina0=viewCocina;
viewCocina=function(p){
  const menu=p.menus[UI.menuWeek];
  const tp=p.taper||{};
  const cfg=`<div class="card stack"><span class="lbl">Táper: cocinar para varios días</span>
    <p class="small">Si lo activas, la comida y la cena se repiten de lunes a miércoles y de jueves a domingo. Cocinas una o dos veces y lo guardas en táper. Menos variedad, mucho menos tiempo y compra más barata.</p>
    <div class="seg"><button class="${!tp.on?"on":""}" data-a="taperSet" data-v="0">No</button><button class="${tp.on&&(tp.tandas||2)===1?"on":""}" data-a="taperSet" data-v="1">Sí, cocino 1 vez (domingo)</button><button class="${tp.on&&(tp.tandas||2)===2?"on":""}" data-a="taperSet" data-v="2">Sí, 2 veces (domingo y miércoles)</button></div>
    ${tp.on&&menu&&!menu.taper?`<div class="alert warn"><span class="dot"></span><div><b>El menú de esta semana no está en modo táper</b><div style="margin-top:8px"><button class="btn sm pri" data-a="genWeek">Rehacer el menú en táper</button></div></div></div>`:""}</div>`;
  if(!menu)return _viewCocina0(p).replace('<div class="card empty">',cfg.replace('class="card stack"','class="card stack" style="margin-bottom:14px"')+'<div class="card empty">');
  if(!menu.taper)return _viewCocina0(p).replace('<div class="stack">','<div class="stack">'+cfg);
  const R=taperRecipes(p,menu);const tandas=menu.taper.tandas||2;
  const tanda=bi=>tandas===1?"Domingo":(bi===0?"Domingo":"Miércoles por la tarde");
  const conserv=(bi,days)=>{if(tandas===2)return "Todo a la nevera: se come en 3-4 días.";
    return bi===0?"Nevera: se come de lunes a miércoles.":"Al congelador nada más enfriar. Pasa a la nevera la noche antes de comerlo.";};
  const totTap=R.reduce((a,r)=>a+r.days.length,0);
  const fmtQ=(f,q)=>f.u?`${Math.ceil(q)} ${q>1?pluralUn(f.un):f.un}`:gtxt(q);
  const fresh=f=>["F","D","B","N"].includes(f.r)||f.m==="crudo"||(f.m==="frio"&&f.id!=="aove");
  const card=r=>{const all=r.meal.items.filter(it=>it.q);const its=all.filter(it=>!fresh(FOOD[it.id]));const fr=all.filter(it=>fresh(FOOD[it.id]));
    return `<div class="card stack"><div><span class="lbl">${esc(r.meal.name)} · ${r.days.map(d=>DIAS3[d]).join(", ")}</span><h3 style="margin:2px 0 0">${esc(r.name)}</h3>
      <p class="small muted">${r.racTu} táper${r.racTu>1?"es":""} para ti${r.racFam?` · más unas ${Math.round(r.racFam)} raciones para la familia`:""}</p></div>
      <div class="scroll"><table class="t"><thead><tr><th>Ingrediente</th><th>Por ración</th><th>Total a cocinar</th></tr></thead><tbody>
      ${its.map(it=>{const f=FOOD[it.id];return `<tr><td>${esc(f.name)}</td><td class="num">${fmtQ(f,it.q)}</td><td class="num"><b>${fmtQ(f,it.q*r.mult)}</b></td></tr>`;}).join("")}</tbody></table></div>
      ${fr.length?`<p class="small"><b>Al servir, no en el táper:</b> ${fr.map(it=>{const f=FOOD[it.id];return esc(f.name.toLowerCase())+" "+fmtQ(f,it.q);}).join(", ")} por ración.</p>`:""}
      <details><summary class="small"><b>Cómo hacerlo</b></summary><ol class="small" style="margin:8px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:6px">${recipe({...r.meal,items:its.map(it=>({id:it.id,q:FOOD[it.id].u?Math.ceil(it.q*r.mult):Math.round(it.q*r.mult)}))}).map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
      <p class="small muted" style="margin-top:6px">Cocina el total y reparte en ${Math.ceil(r.mult)} raciones iguales. Pesa tu ración en el plato o en el táper.</p></details>
      <p class="small">${conserv(r.block,r.days)}</p></div>`;};
  return `<div class="head"><div><h1>Táper de la semana</h1><p class="sub">${R.length} recetas · ${totTap} táperes para ti · ${tandas===1?"cocinas el domingo":"cocinas domingo y miércoles"}</p></div>${weekNav(UI.menuWeek,"menuW")}</div>
  <div class="stack">${cfg}
  ${[0,1].map(bi=>{const L=R.filter(r=>r.block===bi);if(!L.length)return "";return `<div class="stack"><h2>${tanda(bi)} · para ${bi===0?"lunes a miércoles":"jueves a domingo"}</h2>${L.map(card).join("")}</div>`;}).join("")}
  <div class="card"><span class="lbl">Conservación</span><table class="t" style="margin-top:6px"><tbody>
    <tr><td>Comida cocinada en nevera</td><td>3-4 días como mucho</td></tr>
    <tr><td>Congelado</td><td>Hasta 2-3 meses. Descongela en la nevera, no en la encimera</td></tr>
    <tr><td>Enfriar</td><td>Menos de 2 horas fuera; reparte en táperes bajos para que enfríe antes</td></tr>
    <tr><td>Arroz y pasta</td><td>Enfríalos rápido y consúmelos en 3 días</td></tr>
    <tr><td>Ensalada, fruta y aguacate</td><td>Prepáralos el mismo día</td></tr></tbody></table></div>
  <p class="small muted">Desayunos y meriendas no van en táper: se preparan en 2 minutos y salen en la lista de la compra.</p></div>`;
};

/* ---- Conexión con la pantalla de dieta ---- */
const _viewDieta0=viewDieta;
viewDieta=function(p){
  let h=_viewDieta0(p);
  const menu=p.menus[UI.menuWeek];
  const top=`<div class="card flat row between" style="gap:10px;margin-bottom:14px"><div><span class="lbl">Objetivo</span><p style="margin:2px 0 0"><b>${esc(goalLine(p))}</b> · ${p.targets.kcal} kcal</p></div><button class="btn sm" data-a="numOpen">Cómo calculo tus números</button></div>`;
  h=h.replace(/(<button class="btn (?:pri )?wide" style="margin-bottom:14px" data-a="dietaOpen">)/,top+"$1");
  if(menu){
    const extra=missCard(p,menu)+(menu.taper?`<div class="alert ok"><span class="dot"></span><div><b>Semana en táper</b>Comida y cena se repiten de lunes a miércoles y de jueves a domingo. <button class="btn sm" data-a="go" data-v="cocina" style="margin-top:8px">Ver recetas y cantidades</button></div></div>`:"");
    h=h.replace('<div class="stack">','<div class="stack">'+extra);
  }
  return h;
};
const _sheetDieta0=sheetDieta;
sheetDieta=function(){
  const p=P();const tp=p.taper||{};
  const extra=`<div class="field"><span>5. Cocinar en táper</span><div class="seg"><button class="${!tp.on?"on":""}" data-a="taperSet" data-v="0" data-q="1">No</button><button class="${tp.on&&(tp.tandas||2)===1?"on":""}" data-a="taperSet" data-v="1" data-q="1">1 vez</button><button class="${tp.on&&(tp.tandas||2)===2?"on":""}" data-a="taperSet" data-v="2" data-q="1">2 veces</button></div><span class="hint">Comida y cena repetidas en bloques para cocinar una o dos veces a la semana.</span></div>`;
  return _sheetDieta0().replace('<button class="btn pri wide big-btn" data-a="dApply">',extra+'<button class="btn pri wide big-btn" data-a="dApply">');
};
/* Interruptor «Usar solo lo que marco»: ahora encendido por defecto en cuanto marcas algo */
const _viewAlimentos0=viewAlimentos;
viewAlimentos=function(p){
  const on=soloOn(p);
  const eco=`<label class="chk"><input type="checkbox" data-c="economico" id="economico" ${econOn(p)?"checked":""}><span><b>Menú económico</b><br><span class="hint">${econOn(p)?"Entre lo que puedes comer, salen más los alimentos baratos (pollo, huevo, legumbre, arroz, fruta de temporada). Así la compra de la semana no se dispara.":"El precio no cuenta al elegir alimentos."}</span></span></label>`;
  return _viewAlimentos0(p).replace('<label class="chk"><input type="checkbox" data-c="soloGusta"',eco+'<label class="chk"><input type="checkbox" data-c="soloGusta"').replace(/<input type="checkbox" data-c="soloGusta" id="solo_gusta"[^>]*>/,`<input type="checkbox" data-c="soloGusta" id="solo_gusta" ${on?"checked":""}>`)
    .replace(/<span class="hint">(El menú solo usa lo marcado[^<]*|Ahora lo marcado sale mucho más[^<]*)<\/span>/,`<span class="hint">${on?"El menú solo usa lo que marcas. Si en algún grupo no marcas nada, pone lo más básico y barato y te avisa para que lo marques o lo descartes.":"Lo marcado sale mucho más, y lo no marcado puede salir de vez en cuando para dar variedad."}</span>`);
};
const _viewObjetivos0=viewObjetivos;
viewObjetivos=function(p){
  return _viewObjetivos0(p).replace('<div class="stack">',`<div class="stack"><button class="btn wide" data-a="numOpen">Cómo calculo tus números</button>`);
};

Object.assign(A,{
  numOpen:()=>{UI.sheet=sheetNumeros;render();},
  superSet:el=>{const p=P();p.super=el.dataset.k;commit();},
  shopDay:el=>{UI.shopDay=+el.dataset.i;render();},
  precioSet:el=>{
    const p=P();const id=el.dataset.id;const f=FOOD[id];const S=superOf(p);
    const cur=priceShow(p,id,S.id);
    const v=prompt(`Precio de ${f.name} en ${S.t}, en euros ${f.u?"por "+f.un:"el kilo"}. Déjalo vacío para volver al orientativo.`,cur?String(Math.round(cur*100)/100).replace(".",","):"");
    if(v===null)return;
    p.precios=p.precios||{};p.precios[S.id]=p.precios[S.id]||{};
    const t=v.trim();
    if(!t){delete p.precios[S.id][id];commit();toast("Precio orientativo");return;}
    const n=parseFloat(t.replace(/\s|€/g,"").replace(",","."));
    if(!isFinite(n)||n<=0||n>500){toast("Precio no válido");return;}
    p.precios[S.id][id]=n;commit();toast("Precio guardado");
  },
  taperSet:el=>{const p=P();const v=+el.dataset.v;p.taper=v?{on:true,tandas:v}:{on:false,tandas:(p.taper||{}).tandas||2};
    if(el.dataset.q){save();render();return;}
    const menu=p.menus[UI.menuWeek];
    if(menu&&!!menu.taper!==!!p.taper.on){p.menus[UI.menuWeek]=buildWeek(p,UI.menuWeek);delete p.shop[UI.menuWeek];toast(v?"Menú rehecho en táper":"Menú rehecho sin táper");}
    else if(menu&&menu.taper&&v)menu.taper.tandas=v;
    commit();},
  clearShop2:()=>{const p=P();const mode=UI.shopMode||"una";const isCur=UI.menuWeek===weekStart(today());const di=UI.shopDay??(isCur?(new Date().getDay()+6)%7:0);delete p.shop[mode==="dia"?UI.menuWeek+"#d"+di:UI.menuWeek];commit();}
});
Object.assign(CHG,{
  economico:el=>{const p=P();p.economico=el.checked;commit();},
  shop2:el=>{const p=P();const mode=UI.shopMode||"una";const isCur=UI.menuWeek===weekStart(today());const di=UI.shopDay??(isCur?(new Date().getDay()+6)%7:0);
    const k=mode==="dia"?UI.menuWeek+"#d"+di:UI.menuWeek;p.shop[k]=p.shop[k]||{};if(el.checked)p.shop[k][el.dataset.id]=true;else delete p.shop[k][el.dataset.id];save();render();}
});

/* ---- 6. Foto del plato: estimación de calorías con IA ----
   La foto se envía a Cloudflare Workers AI solo al pulsar «Calcular», no se guarda en la app ni en el servidor. */
function sheetFoto(){
  const F=UI.foto||{};const menu=P().menus[UI.menuWeek];const m=menu&&menu.days[UI.diaIdx]&&menu.days[UI.diaIdx].meals[F.mi];
  const r=F.res;
  return `<div class="sheet-h"><div><span class="lbl">${m?esc(m.name):"Plato"}</span><h2>Calcular con una foto</h2></div><button class="btn ghost sm" data-a="closeSheet">${ic("x",'width="18"')}</button></div>
  <div class="stack">
  <p class="small muted">Haz la foto desde arriba, con el plato entero y algo de referencia (un tenedor). Es una estimación: el aceite y las salsas engañan mucho a la vista. Revisa el número antes de usarlo.</p>
  ${F.img?`<img src="${F.img}" alt="Foto del plato" style="width:100%;max-height:260px;object-fit:cover;border-radius:14px">`:""}
  <label class="btn wide" for="foto_in">${F.img?"Cambiar foto":"Hacer o elegir foto"}</label>
  <input type="file" id="foto_in" accept="image/*" capture="environment" data-c="fotoFile" style="display:none">
  <label class="field"><span>Algo que no se vea (opcional)</span><input class="inp" id="foto_nota" maxlength="150" placeholder="Ej.: frito en aceite, salsa de nata, ración doble" value="${esc(F.nota||"")}" data-c="fotoNota"></label>
  ${F.img&&!r?`<button class="btn pri wide" data-a="fotoGo" ${F.busy?"disabled":""}>${F.busy?"Analizando…":"Calcular calorías"}</button>`:""}
  ${F.err?`<div class="alert warn"><span class="dot"></span><div>${esc(F.err)}</div></div>`:""}
  ${r?`<div class="card flat stack"><div class="row between"><b>${esc(r.plato)}</b><span class="small muted">Confianza ${esc(r.confianza)}</span></div>
    <table class="t"><thead><tr><th>Alimento</th><th>g</th><th>kcal</th></tr></thead><tbody>${r.items.map(i=>`<tr><td>${esc(i.n)}</td><td class="num">${i.g||"—"}</td><td class="num">${i.kcal}</td></tr>`).join("")}</tbody></table>
    ${r.nota?`<p class="small muted">${esc(r.nota)}</p>`:""}
    <label class="field"><span>Calorías que vas a apuntar</span><input class="inp num" inputmode="numeric" id="foto_k" value="${r.kcal}"></label>
    ${m&&!m.fuera?`<button class="btn pri wide" data-a="fotoUse">Usar en ${esc(m.name.toLowerCase())}: el resto del día se ajusta</button>`:""}
    <button class="btn ghost wide" data-a="fotoReset">Otra foto</button></div>`:""}
  </div>`;
}
const _sheetFuera0=sheetFuera;
sheetFuera=function(mi){
  return _sheetFuera0(mi).replace('<div class="items">',`<button class="btn wide" style="margin-bottom:12px" data-a="fotoOpen" data-m="${mi}">📷 Calcular con una foto del plato</button><div class="items">`);
};
Object.assign(A,{
  fotoOpen:el=>{S.ui=S.ui||{};
    if(!S.ui.fotoOK){if(!confirm("La foto se envía a Cloudflare Workers AI para estimar las calorías. No se guarda ni se usa para entrenar modelos. ¿Seguir?"))return;S.ui.fotoOK=true;save();}
    UI.foto={mi:+el.dataset.m};UI.sheet=sheetFoto;render();},
  fotoReset:()=>{UI.foto={mi:(UI.foto||{}).mi};render();},
  fotoGo:async()=>{const F=UI.foto;if(!F||!F.img||F.busy)return;F.busy=true;F.err=null;render();
    try{const res=await fetch("api/plato",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({img:F.img,nota:F.nota||""})});
      const j=await res.json().catch(()=>({}));
      if(!res.ok||j.error){F.err=j.error==="no_comida"?"No veo comida en la foto. Prueba con otra.":(j.msg||"No he podido analizar la foto. Apunta las calorías a mano en «Otra cosa».");}
      else F.res=j;
    }catch(e){F.err="Sin conexión. La foto necesita internet; puedes apuntar las calorías a mano.";}
    F.busy=false;if(UI.foto===F)render();},
  fotoUse:()=>{const F=UI.foto;if(!F||!F.res)return;const k=parseInt(((document.getElementById("foto_k")||{}).value||"").replace(/\D/g,""),10);
    if(!(k>=50&&k<=4000)){toast("Pon unas calorías entre 50 y 4000");return;}
    const mi=F.mi;UI.foto=null;UI.sheet=null;setFuera(mi,"Foto: "+F.res.plato,k);}
});
Object.assign(CHG,{
  fotoFile:el=>{const f=el.files&&el.files[0];if(!f)return;retoImg(f,d=>{UI.foto=UI.foto||{};UI.foto.img=d;UI.foto.res=null;UI.foto.err=null;render();});},
  fotoNota:el=>{UI.foto=UI.foto||{};UI.foto.nota=el.value.slice(0,150);}
});
