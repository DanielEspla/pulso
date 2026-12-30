/* ===== La casa: comer lo mismo, cada uno su ración =====
   Se comparte: platos de comida y cena, recetas con la ración de cada uno, lista de la compra (y lo tachado),
   tickets, precios y alimentos que no gustan. No se comparte: peso, cintura, objetivo, calorías, entreno.
   Varios perfiles en el mismo móvil se enlazan al momento; en móviles distintos, con el código de la casa,
   cifrado igual que la copia (AES-GCM con una clave que sale del código). Los menores no tienen dieta:
   comen los platos de la casa con una ración normal para su edad. */
const CASA_SHARED=["Comida","Cena"];
const CASA_MAX=6;
S.casas=S.casas||{};
function casaOf(p){return p&&p.casa&&p.casa.code&&S.casas[p.casa.code]?S.casas[p.casa.code]:null;}
function casaBlob(c){c.blob=c.blob||{app:"afina-casa",v:1,t:0,name:"Casa",members:{},comensales:[],comT:0,tpl:{},menus:{},shop:{},tickets:[],tkdel:{},precios:{},bans:{}};return c.blob;}
function casaLocal(code){return Object.values(S.profiles).filter(x=>x.casa&&x.casa.code===code);}
function casaPname(x){return ((x.nombre||"").trim().split(" ")[0])||"Sin nombre";}
function casaClone(o){return JSON.parse(JSON.stringify(o));}
/* ---- Firma de los platos comunes de un menú ---- */
function casaSig(menu){if(!menu||!menu.days)return "";return menu.days.map(d=>d.meals.filter(m=>CASA_SHARED.includes(m.name)).map(m=>m.name+":"+(m.fuera?"F":m.items.map(i=>i.id).join(","))).join("|")).join("/");}
function casaTplFrom(menu){return {days:menu.days.map(d=>{const o={};d.meals.forEach(m=>{if(CASA_SHARED.includes(m.name)&&!m.fuera)o[m.name]=m.items.map(i=>({id:i.id,q:i.q}));});return o;})};}
function withW(w,fn){const o=PORTION_W;PORTION_W=w;try{return fn();}finally{PORTION_W=o;}}
function casaApply(p,ws,tpl){
  if(!p.menus[ws]){p.menus[ws]=buildWeek(p,ws);}
  const menu=p.menus[ws];const w=currentWeight(p)||p.peso0;
  menu.days.forEach((d,di)=>{const td=tpl.days[di];if(!td)return;
    d.meals.forEach(m=>{if(!CASA_SHARED.includes(m.name)||m.fuera||!td[m.name])return;
      const items=td[m.name].filter(i=>FOOD[i.id]).map(i=>({id:i.id,q:i.q}));if(!items.length)return;
      withW(w,()=>solveMeal(items,m.t||m.base));m.items=items;});});
}
/* Raciones de un comensal sin app (menor o adulto): mantenimiento, sin déficit */
const CASA_KID={4:[1300,1220],7:[1650,1550],10:[2000,1850],13:[2450,2150],16:[2750,2250]};
function comKcal(c){const e=+c.edad||30;const F=c.sexo==="M";
  if(e<18){const k=[16,13,10,7,4].find(a=>e>=a)||4;return CASA_KID[k][F?1:0];}
  const w=+c.peso||(F?62:78),h=+c.altura||(F?163:176);return Math.round((10*w+6.25*h-5*e+(F?-161:5))*1.5/50)*50;}
function comW(c){const e=+c.edad||30;if(+c.peso)return +c.peso;if(e<18)return Math.max(16,Math.min(65,e*3.2+5));return c.sexo==="M"?62:78;}
function comMenu(c,tpl){
  /* El mismo plato, a escala: se respetan las proporciones del plato de la casa */
  const K=comKcal(c);const sh={Comida:0.32,Cena:0.26};
  return {days:tpl.days.map(td=>({meals:Object.entries(td).map(([name,its])=>{const items=its.filter(i=>FOOD[i.id]).map(i=>({id:i.id,q:i.q}));
    const kc=items.reduce((a,i)=>a+FOOD[i.id].kcal*i.q/100,0)||1;const fct=Math.max(0.35,Math.min(1.6,K*(sh[name]||0.3)/kc));
    items.forEach(i=>{const f=FOOD[i.id];if(f.u)i.q=Math.max(1,Math.round(i.q*fct));else i.q=Math.max(5,Math.round(i.q*fct/5)*5);if(f.id==="aove")i.q=Math.min(i.q,15);if(f.r==="P"&&f.p>=8){const cap=Math.round(comW(c)*0.5/(f.p/100)/10)*10;if(i.q>cap)i.q=cap;}});return {name,items};})}))};
}
function casaMenuSum(menu){return {t:Date.now(),days:menu.days.map(d=>({meals:d.meals.map(m=>({name:m.name,fuera:!!m.fuera,items:m.fuera?[]:m.items.map(i=>({id:i.id,q:Math.round(i.q)}))}))}))};}
/* ---- Unir dos copias de la casa (la de este móvil y la del servidor) ---- */
function casaMerge(a,b){
  if(!b)return a;if(!a)return b;const o=casaClone(a);
  Object.entries(b.members||{}).forEach(([k,v])=>{if(!o.members[k]||(v.t||0)>(o.members[k].t||0))o.members[k]=v;});
  if((b.comT||0)>(o.comT||0)){o.comensales=b.comensales||[];o.comT=b.comT;}
  if((b.nameT||0)>(o.nameT||0)){o.name=b.name;o.nameT=b.nameT;}
  Object.entries(b.tpl||{}).forEach(([w,v])=>{if(!o.tpl[w]||(v.v||0)>(o.tpl[w].v||0))o.tpl[w]=v;});
  Object.entries(b.menus||{}).forEach(([pid,ws])=>{o.menus[pid]=o.menus[pid]||{};Object.entries(ws).forEach(([w,v])=>{if(!o.menus[pid][w]||(v.t||0)>(o.menus[pid][w].t||0))o.menus[pid][w]=v;});});
  Object.entries(b.shop||{}).forEach(([w,v])=>{if(!o.shop[w]||(v.t||0)>(o.shop[w].t||0))o.shop[w]=v;});
  o.tkdel={...(b.tkdel||{}),...(o.tkdel||{})};
  const ids=new Set((o.tickets||[]).map(t=>t.id));(b.tickets||[]).forEach(t=>{if(!ids.has(t.id))o.tickets.push(t);});
  o.tickets=o.tickets.filter(t=>!o.tkdel[t.id]).sort((x,y)=>x.d<y.d?1:-1).slice(0,300);
  Object.entries(b.precios||{}).forEach(([s,m])=>{o.precios[s]=o.precios[s]||{};Object.entries(m).forEach(([f,v])=>{if(!o.precios[s][f]||(v.t||0)>(o.precios[s][f].t||0))o.precios[s][f]=v;});});
  Object.entries(b.bans||{}).forEach(([f,t])=>{if(!o.bans[f]||t>o.bans[f])o.bans[f]=t;});
  o.t=Math.max(a.t||0,b.t||0);return o;
}
/* ---- Pasar cambios entre los perfiles de la casa y la copia común ---- */
function casaProcess(code){
  const c=S.casas[code];if(!c)return false;const B=casaBlob(c);let changed=false;const now=Date.now();
  const ws0=weekStart(today());const act=P();
  const locals=casaLocal(code).sort((x,y)=>(x===act?-1:y===act?1:0));
  locals.forEach(p=>{
    const cs=p.casa;cs.app=cs.app||{};cs.shopT=cs.shopT||{};cs.shopSig=cs.shopSig||{};cs.prec=cs.prec||{};
    if(!B.members[p.id]||B.members[p.id].name!==casaPname(p)){B.members[p.id]={name:casaPname(p),t:now};changed=true;}
    /* bans: alimentos que no gustan, para todos */
    Object.entries(p.prefs||{}).forEach(([f,v])=>{if(v===-1&&!B.bans[f]){B.bans[f]=now;changed=true;}});
    Object.keys(B.bans).forEach(f=>{p.prefs=p.prefs||{};if(p.prefs[f]!==-1){p.prefs[f]=-1;changed=true;}});
    /* menú */
    const weeks=new Set([...Object.keys(p.menus||{}),...Object.keys(B.tpl)].filter(w=>w>=ws0));
    weeks.forEach(w=>{const menu=p.menus[w];const tpl=B.tpl[w];const ap=cs.app[w];const sig=casaSig(menu);
      if(menu&&(!tpl||(ap&&ap.sig!==sig))){B.tpl[w]={v:now,by:p.id,...casaTplFrom(menu)};cs.app[w]={v:now,sig};changed=true;}
      else if(tpl&&(!ap||tpl.v>ap.v)){casaApply(p,w,tpl);cs.app[w]={v:tpl.v,sig:casaSig(p.menus[w])};changed=true;}
      if(p.menus[w]){const m=B.menus[p.id]=B.menus[p.id]||{};const sum=casaMenuSum(p.menus[w]);const old=m[w];
        if(!old||JSON.stringify(old.days)!==JSON.stringify(sum.days)){m[w]=sum;changed=true;}}
    });
    /* lo tachado en la lista */
    Object.keys(p.shop||{}).concat(Object.keys(B.shop)).forEach(k=>{if(k.slice(0,10)<ws0)return;
      const sg=JSON.stringify(p.shop[k]||{});const bs=B.shop[k];
      if(sg!==(cs.shopSig[k]||"{}")&&(!bs||JSON.stringify(bs.ticks)!==sg)){B.shop[k]={t:now,ticks:casaClone(p.shop[k]||{})};cs.shopT[k]=now;cs.shopSig[k]=sg;changed=true;}
      else if(bs&&bs.t>(cs.shopT[k]||0)){p.shop[k]=casaClone(bs.ticks);cs.shopT[k]=bs.t;cs.shopSig[k]=JSON.stringify(bs.ticks);changed=true;}});
    /* tickets y precios */
    (p.tickets||[]).forEach(t=>{if(!B.tkdel[t.id]&&!B.tickets.some(x=>x.id===t.id)){B.tickets.push(t);changed=true;}});
    const tk=B.tickets.filter(t=>!B.tkdel[t.id]);if(JSON.stringify(tk)!==JSON.stringify(p.tickets||[])){p.tickets=casaClone(tk).sort((x,y)=>x.d<y.d?1:-1);changed=true;}
    Object.entries(p.precios||{}).forEach(([s,m])=>Object.entries(m).forEach(([f,v])=>{const snap=(cs.prec[s]||{})[f];if(snap!==v){B.precios[s]=B.precios[s]||{};B.precios[s][f]={v,t:now};changed=true;}}));
    Object.entries(B.precios).forEach(([s,m])=>Object.entries(m).forEach(([f,o])=>{p.precios=p.precios||{};p.precios[s]=p.precios[s]||{};if(p.precios[s][f]!==o.v){p.precios[s][f]=o.v;changed=true;}cs.prec[s]=cs.prec[s]||{};cs.prec[s][f]=o.v;}));
  });
  if(changed)B.t=now;return changed;
}
/* ---- Con el servidor (si hay código y la sincronización está activada) ---- */
let _casaBusy=false,_casaT=null;
async function casaRemote(code){
  const c=S.casas[code];if(!c||c.local||!navigator.onLine||_casaBusy)return;_casaBusy=true;
  try{
    const {id,key}=await syncKeys("CASA"+code);
    const r=await fetch("api/sync?id="+id,{cache:"no-store"});
    if(r.status===503){c.remote=false;c.err="La sincronización entre móviles aún no está activada en el servidor.";_casaBusy=false;return;}
    let remoteStr=null;if(r.ok){const j=await r.json();remoteStr=j.data;try{const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(j.iv)},key,unb64(j.data));const R=JSON.parse(await ungz(new Uint8Array(pt),j.z));if(R&&R.app==="afina-casa")c.blob=casaMerge(casaBlob(c),R);}catch(e){c.err="El código de la casa no es correcto.";_casaBusy=false;return;}}
    const before=c.sentSig||"";const ch=casaProcess(code);
    /* Solo se escribe en el servidor si algo ha cambiado: KV gratis admite 1.000 escrituras al día */
    const sig=JSON.stringify(c.blob).length+":"+(c.blob.t||0);if(remoteStr&&!ch&&sig===before){c.remote=true;c.err=null;c.last=Date.now();localStorage.setItem(KEY,JSON.stringify(S));_casaBusy=false;return;}
    const iv=crypto.getRandomValues(new Uint8Array(12));const {d,z}=await gz(JSON.stringify(c.blob));
    const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,d);
    const w=await fetch("api/sync",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({id,t:Date.now(),iv:b64(iv),z,data:b64(ct)})});
    if(w.ok){c.remote=true;c.err=null;c.last=Date.now();c.sentSig=sig;}else{c.err=w.status===429?null:"No se ha podido sincronizar la casa.";clearTimeout(_casaT);_casaT=setTimeout(()=>casaRun(true),w.status===429?65000:30000);}
    localStorage.setItem(KEY,JSON.stringify(S));if(ch&&!UI.sheet)render();
  }catch(e){c.err="Sin conexión con la casa. Lo intento luego.";}
  _casaBusy=false;
}
function casaRun(remote){
  let any=false;Object.keys(S.casas).forEach(code=>{if(!casaLocal(code).length){delete S.casas[code];return;}if(casaProcess(code)){any=true;casaProcess(code);}});
  if(any)_saveCS();
  if(remote)Object.keys(S.casas).forEach(code=>casaRemote(code));
  return any;
}
const _saveCS=save;
save=function(){_saveCS.apply(this,arguments);try{if(Object.keys(S.casas).length){clearTimeout(_casaT);_casaT=setTimeout(()=>{casaRun(true);if(!UI.sheet)render();},UI.view==="compra"?1500:3000);}}catch(e){}};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Object.keys(S.casas).length){casaRun(true);render();}});
setTimeout(()=>{if(Object.keys(S.casas).length){casaRun(true);}},1500);

/* ---- Menú de toda la casa (para la compra y el táper) ---- */
function casaPeople(p,ws){
  const c=casaOf(p);if(!c)return [];const B=casaBlob(c);const out=[];
  Object.entries(B.members).forEach(([pid,m])=>{const mine=pid===p.id;const menu=mine?p.menus[ws]:(S.profiles[pid]&&S.profiles[pid].casa&&S.profiles[pid].casa.code===p.casa.code?S.profiles[pid].menus[ws]:(B.menus[pid]||{})[ws]);
    if(menu)out.push({id:pid,name:m.name,menu,me:mine});});
  const tpl=B.tpl[ws];if(tpl)(B.comensales||[]).forEach(cm=>out.push({id:cm.id,name:cm.name,menu:comMenu(cm,tpl),com:1}));
  return out;
}
function casaMergedMenu(p,ws){
  const own=p.menus[ws];if(!own)return null;const ppl=casaPeople(p,ws).filter(x=>!x.me);if(!ppl.length)return null;
  const m=casaClone(own);
  m.days.forEach((d,di)=>{ppl.forEach(x=>{const od=x.menu.days&&x.menu.days[di];if(!od)return;od.meals.forEach(om=>{if(om.fuera||!om.items||!om.items.length)return;d.meals.push({name:om.name+" · "+x.name,type:"p",items:casaClone(om.items),t:{kcal:0,p:0,f:0,c:0},casa:1});});});});
  return m;
}
function withCasaMenu(p,fn){
  const ws=UI.menuWeek;const mm=casaOf(p)&&casaMergedMenu(p,ws);if(!mm)return fn();
  const own=p.menus[ws];p.menus[ws]=mm;try{return fn();}finally{p.menus[ws]=own;}
}
const _viewCompraCS=viewCompra;
viewCompra=function(p){
  const c=casaOf(p);if(!c)return _viewCompraCS(p);
  const n=casaPeople(p,UI.menuWeek).length;
  const h=withCasaMenu(p,()=>_viewCompraCS(p));
  return n>1?h.replace('<div class="stack">',`<div class="stack"><div class="alert ok"><span class="dot"></span><div><b>Lista de la casa: ${n} personas</b>Suma las raciones de todos. Lo que tachéis aquí se tacha en los móviles de los demás.</div></div>`):h;
};
/* Las recetas y el táper ya cuentan con todos */
function casaItemLine(p,mealName,di,fid){
  const ppl=casaPeople(p,UI.menuWeek);if(ppl.length<2)return "";
  const parts=ppl.map(x=>{const d=x.menu.days&&x.menu.days[di];const m=d&&d.meals.find(mm=>mm.name===mealName);const it=m&&!m.fuera&&m.items.find(i=>i.id===fid);return it?[x.name,Math.round(it.q)]:null;}).filter(Boolean);
  if(parts.length<2)return "";const f=FOOD[fid];const u=f&&f.u?" "+(f.un||"ud"):" g";
  const tot=parts.reduce((a,x)=>a+x[1],0);
  return `<li><b>${esc(f?f.name:fid)}</b>: cocina ${tot}${u} en total · ${parts.map(([n,q])=>`${esc(n)} ${q}${u}`).join(" · ")}</li>`;
}
const _sheetRecipeCS=sheetRecipe;
sheetRecipe=function(mi){
  const p=P();const h=_sheetRecipeCS(mi);if(!casaOf(p))return h;
  const m=p.menus[UI.menuWeek].days[UI.diaIdx].meals[mi];if(!CASA_SHARED.includes(m.name))return h;
  const lines=m.items.map(i=>casaItemLine(p,m.name,UI.diaIdx,i.id)).filter(Boolean);if(!lines.length)return h;
  return h.replace(/(<\/div>\s*)(<ol)/,`$1<div class="card flat" style="margin-bottom:12px"><span class="lbl">Para toda la casa</span><ul class="tight" style="margin-top:6px">${lines.join("")}</ul><p class="small muted">Cocinad el total y servid a cada uno su ración.</p></div>$2`);
};
if(typeof viewCocina==="function"){const _viewCocinaCS=viewCocina;viewCocina=function(p){if(!casaOf(p))return _viewCocinaCS(p);const h=withCasaMenu(p,()=>_viewCocinaCS(p));const n=casaPeople(p,UI.menuWeek).length;return n>1?h.replace('<div class="stack">',`<div class="stack"><div class="alert ok"><span class="dot"></span><div><b>Cantidades para toda la casa (${n} personas)</b>Cada uno ve su ración en la receta de cada comida.</div></div>`):h;};}
/* tickets borrados: que no vuelvan desde la casa */
if(A.tkDel){const _tkDelCS=A.tkDel;A.tkDel=el=>{const p=P();const c=casaOf(p);if(c)casaBlob(c).tkdel[el.dataset.id]=Date.now();_tkDelCS(el);};}

/* ---- Pantalla de la casa ---- */
function casaCard(p){
  const c=casaOf(p);
  if(!c)return `<div class="card row between" style="gap:10px"><div style="flex:1;min-width:0"><span class="lbl">Comer en casa</span><p class="small" style="margin-top:4px">¿Coméis varios lo mismo? Mismos platos, una sola compra y cada uno su ración.</p></div><button class="btn sm" data-a="casaOpen">Configurar</button></div>`;
  const B=casaBlob(c);const n=Object.keys(B.members).length+(B.comensales||[]).length;
  return `<button class="card row between" style="gap:10px;width:100%;text-align:left" data-a="casaOpen"><div><span class="lbl">${esc(B.name||"Casa")} · ${n} ${n===1?"persona":"personas"}</span><p class="small" style="margin-top:4px">Comida y cena comunes, cada uno su ración.${c.err?` <span style="color:var(--warn,#fbbf24)">${esc(c.err)}</span>`:""}</p></div><span class="small acc-t">Ver</span></button>`;
}
function sheetCasa(){
  const p=P();const c=casaOf(p);const head=`<div class="sheet-h"><div><span class="lbl">Dieta</span><h2>Comer en casa</h2></div><button class="btn ghost sm" data-a="closeSheet">${ic("x",'width="18"')}</button></div>`;
  const others=Object.values(S.profiles).filter(x=>x.id!==p.id&&!(x.casa&&x.casa.code));
  if(!c)return `${head}<div class="stack">
    <p class="small">Todos coméis los mismos platos a mediodía y por la noche. La app calcula la ración de cada uno según su peso y su objetivo, suma una sola lista de la compra y os dice cuánto cocinar en total.</p>
    <div class="card flat stack"><span class="lbl">Lo que se comparte</span><p class="small">Platos de comida y cena, recetas con la ración de cada uno, lista de la compra y lo tachado, tickets y gasto, y lo que no le gusta a alguien (sale para todos).</p>
    <span class="lbl">Lo que no</span><p class="small">Peso, cintura, objetivo, calorías, entreno y el desayuno o la merienda de cada uno.</p></div>
    <button class="btn pri wide" data-a="casaNew">Crear una casa</button>
    <form class="card flat stack" data-s="casaJoin"><span class="lbl">¿Ya hay una casa creada en otro móvil?</span><input class="inp" name="code" placeholder="Código de la casa: XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters"><button class="btn wide">Unirme a la casa</button></form></div>`;
  const B=casaBlob(c);const code=p.casa.code;
  const mem=Object.entries(B.members).map(([pid,m])=>`<div class="row between small" style="padding:6px 0"><span>${esc(m.name)}${pid===p.id?" (tú)":S.profiles[pid]?" · en este móvil":" · en su móvil"}</span></div>`).join("");
  const com=(B.comensales||[]).map(x=>`<div class="row between small" style="padding:6px 0"><span>${esc(x.name)} · ${+x.edad<18?"menor, ración para su edad":"sin app, ración de mantenimiento"}</span><button class="btn sm ghost" data-a="casaComDel" data-id="${x.id}">Quitar</button></div>`).join("");
  const tot=Object.keys(B.members).length+(B.comensales||[]).length;
  return `${head}<div class="stack">
    <div class="card flat"><span class="lbl">${esc(B.name||"Casa")}</span>${mem}${com}</div>
    <div class="card flat stack"><span class="lbl">Código de la casa</span><div class="big num" style="font-size:1.35rem;letter-spacing:.06em">${esc(code)}</div>
      <p class="small muted">Desde otro móvil: Dieta, Comer en casa, «Unirme a la casa», y este código. Quien lo tenga ve los platos y la compra de la casa, nada más: no lo compartas fuera.</p>
      <button class="btn sm" style="align-self:flex-start" data-a="casaCopy">Copiar código</button>
      ${c.remote===false||c.err?`<p class="small" style="color:var(--warn,#fbbf24)">${esc(c.err||"Entre móviles distintos todavía no sincroniza: falta activar la sincronización en el servidor. En este móvil funciona ya.")}</p>`:c.last?`<p class="small muted">Sincronizado ${new Date(c.last).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"})}</p>`:""}</div>
    ${tot<CASA_MAX&&others.length?`<div class="card flat stack"><span class="lbl">Añadir un perfil de este móvil</span>${others.map(o=>`<button class="btn sm" style="align-self:flex-start" data-a="casaAddLocal" data-id="${o.id}">Añadir a ${esc(casaPname(o))}</button>`).join("")}</div>`:""}
    ${tot<CASA_MAX?`<form class="card flat stack" data-s="casaCom"><span class="lbl">Añadir a alguien sin la app</span>
      <p class="small muted">Por ejemplo, un hijo. A un menor de 18 años no se le pone dieta, ni calorías, ni se le pesa: come los platos de la casa con una ración normal para su edad.</p>
      <label class="field"><span>Nombre</span><input class="inp" name="name" maxlength="20" required></label>
      <div class="grid2"><label class="field"><span>Edad</span><input class="inp num" name="edad" inputmode="numeric" required></label>
      <label class="field"><span>Sexo</span><select class="inp" name="sexo"><option value="H">Hombre</option><option value="M">Mujer</option></select></label></div>
      <p class="small muted">Si es adulto, con peso y altura la ración sale más ajustada (opcional):</p>
      <div class="grid2"><label class="field"><span>Peso (kg)</span><input class="inp num" name="peso" inputmode="decimal"></label><label class="field"><span>Altura (cm)</span><input class="inp num" name="altura" inputmode="numeric"></label></div>
      <button class="btn wide">Añadir</button></form>`:`<p class="small muted">La casa está completa (${CASA_MAX} personas).</p>`}
    <p class="small muted">Cualquiera puede cambiar un plato de la comida o la cena: se cambia para todos y a cada uno se le recalcula su ración. Generar el menú de una semana también vale para todos.</p>
    <button class="btn ghost wide" data-a="casaLeave">Salir de la casa</button></div>`;
}
function casaInit(p,code,name){S.casas[code]=S.casas[code]||{code};const B=casaBlob(S.casas[code]);if(name){B.name=name;B.nameT=Date.now();}p.casa={code,app:{},shopT:{},shopSig:{},prec:{}};}
Object.assign(A,{
  casaOpen:()=>{UI.sheet=sheetCasa;render();},
  casaNew:()=>{const p=P();const code=syncNewCode();casaInit(p,code,"Casa de "+casaPname(p));casaRun(true);commit();toast("Casa creada");},
  casaAddLocal:el=>{const p=P();const o=S.profiles[el.dataset.id];if(!o||!p.casa)return;casaInit(o,p.casa.code);casaRun(true);commit();toast(`${casaPname(o)} ya come en casa`);},
  casaCopy:()=>{const p=P();const t=p.casa&&p.casa.code;if(!t)return;if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>toast("Código copiado"));},
  casaComDel:el=>{const p=P();const c=casaOf(p);if(!c)return;const B=casaBlob(c);B.comensales=(B.comensales||[]).filter(x=>x.id!==el.dataset.id);B.comT=Date.now();commit();},
  casaLeave:()=>{const p=P();if(!p.casa)return;if(!confirm("¿Salir de la casa? Tu menú se queda como está, pero dejará de cambiar con el de los demás."))return;const code=p.casa.code;const c=S.casas[code];if(c){delete casaBlob(c).members[p.id];casaBlob(c).t=Date.now();}delete p.casa;casaRun(true);commit();}
});
SUB.casaJoin=async fm=>{const p=P();const code=syncNorm(fm.querySelector("[name=code]").value).replace(/(.{4})(?=.)/g,"$1-");
  if(code.replace(/-/g,"").length!==12){toast("El código tiene 12 letras y números");return;}
  S.casas[code]=S.casas[code]||{code};casaBlob(S.casas[code]);
  /* Primero se trae la casa; si el código no existe, no se crea nada */
  try{const {id,key}=await syncKeys("CASA"+code);const r=await fetch("api/sync?id="+id,{cache:"no-store"});
    if(r.status===404){delete S.casas[code];toast("No hay ninguna casa con ese código");return;}
    if(r.status===503){delete S.casas[code];toast("La sincronización entre móviles aún no está activada en el servidor");return;}
    const j=await r.json();const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(j.iv)},key,unb64(j.data));const R=JSON.parse(await ungz(new Uint8Array(pt),j.z));
    if(Object.keys(R.members||{}).length+(R.comensales||[]).length>=CASA_MAX){delete S.casas[code];toast("Esa casa ya está completa");return;}
    S.casas[code].blob=R;}catch(e){delete S.casas[code];toast(e instanceof TypeError?"Sin conexión. Prueba otra vez.":"El código no es correcto");return;}
  /* Al unirse, manda el menú de la casa: el suyo se rehace con los platos comunes */
  p.casa={code,app:{},shopT:{},shopSig:{},prec:{}};
  Object.keys(S.casas[code].blob.tpl||{}).forEach(w=>{if(p.menus[w])p.casa.app[w]={v:0,sig:casaSig(p.menus[w])};});
  casaRun(true);commit();toast("Ya estás en la casa");};
SUB.casaCom=fm=>{const p=P();const c=casaOf(p);if(!c)return;const B=casaBlob(c);const g=n=>fm.querySelector(`[name=${n}]`).value.trim();
  const edad=parseInt(g("edad"),10);if(!(edad>=2&&edad<=100)){toast("Revisa la edad");return;}
  const num=x=>{const v=parseFloat(String(x).replace(",","."));return isFinite(v)&&v>0?v:null;};
  B.comensales=B.comensales||[];B.comensales.push({id:"c"+Date.now().toString(36),name:g("name").slice(0,20)||"Comensal",edad,sexo:g("sexo"),peso:edad>=18?num(g("peso")):null,altura:edad>=18?num(g("altura")):null});
  B.comT=Date.now();casaRun(true);commit();toast("Añadido a la casa");};
/* Que al unirse con el menú propio no se pise el de la casa: un menú local con app.v=0 se toma como «sin cambios» y aplica el de la casa */
const _viewDietaCS=viewDieta;
viewDieta=function(p){const h=_viewDietaCS(p);const card=casaCard(p);
  const i=h.indexOf('<div class="stack">');return i>=0?h.slice(0,i+19)+card+h.slice(i+19):h+card;};
