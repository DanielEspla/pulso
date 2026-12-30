/* Raciones a medida
   1) La comida del mediodía, la más fuerte por defecto. Opción de cena ligera / igual / fuerte.
   2) Topes de la ración de proteína según el peso de cada persona (0,5 g de proteína por kilo y comida),
      para que a una persona de 60 kg no le salgan 250 g de pechuga. */
const CENA_OPTS=[["ligera","Cena ligera","Comida fuerte al mediodía y cena más suave."],["igual","Igual que la comida","Comida y cena con el mismo peso."],["fuerte","Cena fuerte","Lo más fuerte por la noche."]];
const CENA_R={ligera:0.4,igual:0.5,fuerte:0.58};
const _mealSplitRC=mealSplit;
mealSplit=function(p,T,set){
  const ts=_mealSplitRC(p,T,set);
  const iL=set.findIndex(x=>x[0]==="Comida"),iD=set.findIndex(x=>x[0]==="Cena");
  if(iL<0||iD<0||!ts[iL]||!ts[iD])return ts;
  const r=CENA_R[p.cena||"ligera"]||0.4;const L=ts[iL],D=ts[iD];const K=L.kcal+D.kcal;if(!(K>0))return ts;
  /* En días de entreno la cena se queda con algo más de hidratos si va después, pero sin pasarse */
  const peri=p.reparto==="peri"&&T.train&&D.c>L.c*1.15;
  const rr=Math.min(0.62,peri&&r<0.5?r+0.05:r);
  const fL=K*(1-rr)/L.kcal,fD=K*rr/D.kcal;
  ["kcal","p","c","f"].forEach(k=>{L[k]*=fL;D[k]*=fD;});
  /* Ninguna comida con más del 45 % del día, salvo cena fuerte elegida */
  const day=ts.reduce((a,x)=>a+x.kcal,0);
  ts.forEach((x,i)=>{const lim=(i===iD&&p.cena==="fuerte")?0.5:0.45;if(x.kcal>day*lim){const f=day*lim/x.kcal;const ex=x.kcal-day*lim;["kcal","p","c","f"].forEach(k=>x[k]*=f);
    const o=ts.filter((_,j)=>j!==i);const ok=o.reduce((a,y)=>a+y.kcal,0)||1;o.forEach(y=>{const g=1+ex/ok;["kcal","p","c","f"].forEach(k=>y[k]*=g);});}});
  return ts;
};
/* Peso de referencia para las raciones: el de la persona para la que se calcula */
let PORTION_W=null;
function portionW(){if(PORTION_W)return PORTION_W;try{const p=P();return (typeof currentWeight==="function"&&currentWeight(p))||p.peso0||75;}catch(e){return 75;}}
const _qRangeRC=qRange;
qRange=function(f){
  const r=_qRangeRC(f);if(!f||f.r!=="P"||!(f.p>=8))return r;
  const w=portionW();const mx=Math.round(w*0.5/(f.p/100)/10)*10;
  const hi=Math.max(r[0]+r[2]*2,Math.min(r[1],mx));const lo=Math.min(r[0],hi);
  return [lo,hi,r[2]];
};
/* Medida casera para ver de un vistazo si una ración es normal */
function racionCasera(f,q){
  if(!f||!q||f.u)return "";
  if(f.r==="P"&&f.p>=15){const pal=q/110;return pal<0.8?"menos de una palma":pal<1.25?"una palma":pal<1.75?"palma y media":`${nf(Math.round(pal*2)/2,1)} palmas`;}
  if(f.r==="C"&&/arroz|pasta|cusc|quinoa|avena/.test(f.id)){const pu=q/60;return pu<0.8?"medio puño en crudo":pu<1.3?"un puño en crudo":`${nf(Math.round(pu*2)/2,1)} puños en crudo`;}
  if(f.id==="aove"){const c=q/10;return c<=1.2?"una cucharada":`${nf(Math.round(c*2)/2,1)} cucharadas`;}
  return "";
}
/* Ajuste en Ajustes de la dieta */
const _sheetDietaRC=sheetDieta;
sheetDieta=function(){
  const p=P();const cur=p.cena||"ligera";
  const field=`<div class="field"><span>Reparto entre comida y cena</span><div class="seg">${CENA_OPTS.map(([k,t])=>`<button class="${cur===k?"on":""}" data-a="cenaSet" data-k="${k}">${t}</button>`).join("")}</div><span class="hint">${esc(CENA_OPTS.find(x=>x[0]===cur)[2])}</span></div>`;
  return _sheetDietaRC().replace('<div class="stack">','<div class="stack">'+field);
};
function rebuildFuture(p){
  const ws=weekStart(today());const keep=daysBetween(ws,today());
  Object.keys(p.menus||{}).filter(w=>w>=ws).forEach(w=>{const old=p.menus[w];const nw=buildWeek(p,w);
    if(w===ws&&old&&old.days)for(let d=0;d<keep;d++)if(old.days[d])nw.days[d]=old.days[d];
    if(old&&old.taper)nw.taper=old.taper;p.menus[w]=nw;});
}
/* Cambiar el reparto no cambia los platos: recalcula las cantidades desde mañana */
function resplitFuture(p){const t=today();const ws=weekStart(t);
  Object.keys(p.menus||{}).filter(w=>w>=ws).forEach(w=>{const menu=p.menus[w];const set=MEAL_SETS[menu.comidas]||MEAL_SETS["4"];
    menu.days.forEach((d,di)=>{if(addDays(w,di)<=t||!d.T||d.meals.length!==set.length)return;const ts=mealSplit(p,d.T,set);
      d.meals.forEach((m,i)=>{if(m.fuera||m.name!==set[i][0])return;solveMeal(m.items,ts[i]);m.t=ts[i];});});});}
A.cenaSet=el=>{const p=P();if(p.cena===el.dataset.k)return;p.cena=el.dataset.k;resplitFuture(p);commit();toast("Cantidades recalculadas desde mañana. Los platos son los mismos.");};

/* ===== ¿Qué tal la ración? Me sobró / Justo / Me quedé con hambre =====
   Dos respuestas iguales en las tres últimas de una comida mueven esa comida un 5 % (entre 80 % y 120 %).
   El total del día solo baja si te sobra en todas y el peso no está bajando ya rápido; solo sube si pasas hambre
   en varias y estás bajando más de un 1 % por semana. Los platos no cambian: se recalculan las cantidades desde mañana. */
function scaleT(x,fct){const nk=x.kcal*fct;const np=x.p*(1+(fct-1)*0.5);const oldR=Math.max(1,x.kcal-x.p*4);const r=Math.max(0,(nk-np*4)/oldR);x.p=np;x.c*=r;x.f*=r;x.kcal=nk;}
const _mealSplitFB=mealSplit;
mealSplit=function(p,T,set){
  const ts=_mealSplitFB(p,T,set);const adj=p.mealAdj||{};const ka=p.kcalAdj||1;
  if(!Object.keys(adj).length&&ka===1)return ts;
  const day=ts.reduce((a,x)=>a+x.kcal,0);
  ts.forEach((x,i)=>{const a=adj[set[i][0]];if(a&&a!==1)scaleT(x,a);});
  const now=ts.reduce((a,x)=>a+x.kcal,0)||1;const g=day*ka/now;if(Math.abs(g-1)>0.001)ts.forEach(x=>scaleT(x,g));
  return ts;
};
function adjustFuture(p,old){
  /* Escala las cantidades de las comidas que quedan (desde mañana), sin cambiar los platos */
  const t=today();const ws=weekStart(t);const adj=p.mealAdj||{},oa=old.adj||{};const kr=(p.kcalAdj||1)/(old.ka||1);
  Object.keys(p.menus||{}).filter(w=>w>=ws).forEach(w=>{const menu=p.menus[w];
    menu.days.forEach((d,di)=>{if(addDays(w,di)<=t)return;
      d.meals.forEach(m=>{if(m.fuera)return;const r=((adj[m.name]||1)/(oa[m.name]||1))*kr;if(Math.abs(r-1)<0.001)return;
        m.items.forEach(it=>{const f=FOOD[it.id];if(!f||fixedQ(f)!==null)return;const st=(qRange(f)[2])||5;it.q=Math.max(0,Math.round(it.q*r/st)*st);});
        if(m.t)scaleT(m.t,r);});});});
}
function wSlopePct(p){try{const a=adaptiveTDEE(p);if(!a)return null;const w=currentWeight(p)||p.peso0;return a.slope/w*100;}catch(e){return null;}}
function fbAdapt(p,name){
  const all=Object.values(p.mfb||{}).sort((a,b)=>a.t-b.t);
  const mine=all.filter(x=>x.name===name).slice(-3);
  p.mealAdj=p.mealAdj||{};const cur=p.mealAdj[name]||1;let msg="";
  const so=mine.filter(x=>x.v===-1).length,ha=mine.filter(x=>x.v===1).length;
  if(mine.length>=2&&so>=2&&mine[mine.length-1].v===-1){p.mealAdj[name]=Math.max(0.8,Math.round((cur-0.05)*100)/100);msg=`Desde mañana, ${name.toLowerCase()} un poco más pequeña.`;}
  else if(mine.length>=2&&ha>=2&&mine[mine.length-1].v===1){p.mealAdj[name]=Math.min(1.2,Math.round((cur+0.05)*100)/100);msg=`Desde mañana, ${name.toLowerCase()} un poco más grande.`;}
  /* el total del día */
  const recent=all.filter(x=>daysBetween(x.d,today())<=4);const names=[...new Set(recent.map(x=>x.name))];
  const allSo=names.length>=2&&names.every(n=>recent.filter(x=>x.name===n).slice(-1)[0].v===-1);
  const manyHa=names.filter(n=>recent.filter(x=>x.name===n).slice(-1)[0].v===1).length>=2;
  const sl=wSlopePct(p);const ka=p.kcalAdj||1;
  if(allSo){if(sl!=null&&sl<-1){msg="Te sobra en todas las comidas, pero ya estás bajando rápido: mejor no comer menos. Prueba a comer más despacio; si sigue sobrando, dímelo cambiando platos por otros con más verdura.";}
    else if(ka>0.9){p.kcalAdj=Math.round((ka-0.05)*100)/100;msg="Te sobra en todas las comidas: desde mañana el día entero un 5 % más ligero.";}}
  else if(manyHa&&sl!=null&&sl<-1&&ka<1.1){p.kcalAdj=Math.round((ka+0.05)*100)/100;msg="Pasas hambre y estás bajando rápido: desde mañana un 5 % más de comida.";}
  else if(manyHa&&!msg){msg="Si pasas hambre a menudo, mete más verdura y bebe agua antes de comer. Si sigue, te subo la cantidad.";}
  return msg;
}
A.mfb=el=>{const p=P();const k=el.dataset.k;const v=+el.dataset.v;const [d,mi]=[k.slice(0,10),+k.split(":")[1]];
  const menu=p.menus[weekStart(d)];const m=menu&&menu.days[daysBetween(weekStart(d),d)].meals[mi];if(!m)return;
  p.mfb=p.mfb||{};const ks=Object.keys(p.mfb).sort();if(ks.length>120)ks.slice(0,ks.length-120).forEach(x=>delete p.mfb[x]);
  p.mfb[k]={v,name:m.name,d,t:Date.now()};
  const old={adj:{...(p.mealAdj||{})},ka:p.kcalAdj||1};const a0=JSON.stringify([p.mealAdj,p.kcalAdj]);const msg=fbAdapt(p,m.name);
  if(JSON.stringify([p.mealAdj,p.kcalAdj])!==a0)adjustFuture(p,old);
  commit();toast(msg||(v===0?"Apuntado: ración justa":"Apuntado. Si se repite, ajusto la ración"));};
const FB_OPTS=[[-1,"Me sobró"],[0,"Justo"],[1,"Me quedé con hambre"]];
const _viewDietaFB=viewDieta;
viewDieta=function(p){
  let h=_viewDietaFB(p);
  return h.replace(/<div class="meal-a"><button class="btn sm pri" data-a="done" data-k="([^"]+)">/g,(all,k)=>{const cur=(p.mfb||{})[k];
    return `<div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0 2px"><span class="small muted" style="width:100%">¿Qué tal la cantidad?</span>${FB_OPTS.map(([v,t])=>`<button class="btn sm ${cur&&cur.v===v?"pri":"ghost"}" data-a="mfb" data-k="${k}" data-v="${v}">${t}</button>`).join("")}</div>${all}`;});
};
