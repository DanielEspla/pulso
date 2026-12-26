/* Afina · Productos y tickets
   1) Escanear un producto: veredicto con reglas fijas (sí / con matices / no), foto, decisión y alimento al que sustituye.
   2) Mis productos: lo aceptado aparece en la lista de la compra con su marca; lo rechazado avisa al volver a escanearlo.
   3) Ticket: la IA de Cloudflare lee la foto (o el texto del ticket digital); la app cruza cada línea con tus alimentos,
      recuerda tus correcciones y guarda precios reales por supermercado y el gasto. */

I.scan='<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8"/>';
I.receipt='<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>';

const PR_STOP=new Set("de del la el los las con sin y en al para por a un una bolsa pack paquete bandeja envase hacendado lidl carrefour consum alcampo eroski dia auchan bio eco natural nat extra clasico clasica tipo formato familiar".split(" "));
const prN=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9ñ]+/g," ").trim();
const prTok=s=>prN(s).split(" ").filter(t=>t.length>=3&&!PR_STOP.has(t)&&!/^\d/.test(t));
/* Parecido entre un texto (aunque esté abreviado, tipo «SALTEAD.VERD.CONG») y el nombre de un alimento */
function prScore(q,name){
  const a=prTok(q),b=prTok(name);if(!a.length||!b.length)return 0;
  let m=0;a.forEach(t=>{if(b.some(u=>u.startsWith(t)||t.startsWith(u)&&u.length>=4))m++;});
  let mb=0;b.forEach(u=>{if(a.some(t=>u.startsWith(t)||t.startsWith(u)&&u.length>=4))mb++;});
  return (m/a.length)*0.6+(mb/b.length)*0.4;
}
function prSuggest(texts,n=5){
  const t=texts.filter(Boolean);if(!t.length)return [];
  return FOODS.map(f=>({f,s:Math.max(...t.map(x=>prScore(x,f.name)))})).filter(x=>x.s>=0.45).sort((a,b)=>b.s-a.s).slice(0,n);
}
function prGrams(q){const s=String(q||"").toLowerCase().replace(",",".");
  let m=s.match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|l|ml|cl)\b/);if(!m)return null;let v=+m[1];
  const u=m[2];if(u==="kg"||u==="l")v*=1000;else if(u==="cl")v*=10;
  const x=s.match(/(\d+)\s*[x×]\s*\d/);if(x)v*=+x[1];
  return v>0&&v<20000?Math.round(v):null;}
const PR_LEV={si:0,meh:1,no:2};
/* Veredicto con reglas fijas: instantáneo, gratis y siempre igual */
function prVerdict(p,pr,food){
  if(!pr||pr.kcal==null)return {v:null,why:["No hay datos de la etiqueta. Decides tú."]};
  const why=[];let lev="si";const up=(l,t)=>{why.push({l,t});if(PR_LEV[l]>PR_LEV[lev])lev=l;};
  const s=pr.sug,sal=pr.sal,ing=prN(pr.ingr||"");
  const natural=food&&["frutas","lacteos","secos"].includes(food.cat)||/fruta|yogur|leche|kefir|zumo/.test(prN(pr.name));
  const curado=food&&["fiambres","quesos"].includes(food.cat);
  if(/palma|palmiste/.test(ing))up("no","Lleva aceite de palma.");
  if(s!=null&&!natural){if(s>=15)up("no",`Tiene ${nf(s,1)} g de azúcar por 100 g.`);else if(s>=5)up("meh",`Tiene ${nf(s,1)} g de azúcar por 100 g.`);}
  if(s!=null&&natural&&s>=15&&food&&food.cat!=="frutas"&&food.cat!=="secos")up("meh",`Tiene ${nf(s,1)} g de azúcar por 100 g: mejor la versión natural.`);
  if(sal!=null){if(curado){if(sal>=3.5)up("meh",`Mucha sal: ${nf(sal,1)} g por 100 g.`);}
    else if(sal>=2)up("no",`Mucha sal: ${nf(sal,1)} g por 100 g.`);else if(sal>=1.25)up("meh",`Bastante sal: ${nf(sal,1)} g por 100 g.`);}
  if(/jarabe|dextrosa|glucosa fructosa/.test(ing)&&!natural)up("meh","Lleva azúcares añadidos.");
  if(pr.nova===4){if(typeof bbOn==="function"&&bbOn(p))up("no","Es ultraprocesado, y con el Sistema Barbas mejor comida real.");else up("meh","Es ultraprocesado.");}
  if(food){
    const dk=pr.kcal-food.kcal;
    if(dk>Math.max(40,food.kcal*0.5))up("meh",`Tiene más calorías que ${food.name.toLowerCase()} (${Math.round(pr.kcal)} frente a ${Math.round(food.kcal)} por 100 g): pon algo menos de cantidad.`);
    if(food.r==="V"&&pr.f>3)up("meh",`Lleva aceite o salsa (${nf(pr.f,1)} g de grasa por 100 g): pon una cucharada menos de aceite en esa comida.`);
    if(food.r==="P"&&pr.p<food.p*0.7)up("meh",`Tiene menos proteína que ${food.name.toLowerCase()} (${nf(pr.p,1)} g frente a ${nf(food.p,1)} g por 100 g).`);
    if((p.prefs||{})[food.id]===-1)up("meh",`Tienes ${food.name.toLowerCase()} marcado como «no me gusta».`);
  }
  if(lev==="si"){
    why.push({l:"si",t:food?`${Math.round(pr.kcal)} kcal por 100 g, en la línea de ${food.name.toLowerCase()} (${Math.round(food.kcal)}).`:`${Math.round(pr.kcal)} kcal y ${nf(pr.p,1)} g de proteína por 100 g, sin azúcar ni sal de más.`});
    if(food&&food.r==="P"&&pr.p>=food.p)why.push({l:"si",t:`Buena proteína: ${nf(pr.p,1)} g por 100 g.`});
  }
  return {v:lev,why};
}
const PR_VT={si:["Te vale","ok"],meh:["Te vale con matices","warn"],no:["No te lo recomiendo","bad"]};
function prVerdictHTML(vd){
  if(!vd.v)return `<div class="alert"><span class="dot"></span><div>${esc(vd.why[0])}</div></div>`;
  const [t,c]=PR_VT[vd.v];
  return `<div class="alert ${c}"><span class="dot"></span><div><b>${t}</b><ul style="margin:6px 0 0 18px;padding:0">${vd.why.map(w=>`<li class="small">${esc(w.t)}</li>`).join("")}</ul></div></div>`;
}
function prFoodSelect(sel,sugg,attrs){
  const ids=new Set(sugg.map(x=>x.f.id));
  return `<select class="inp" ${attrs}><option value="">${sugg.length?"Elige a qué alimento sustituye":"No sé / ninguno"}</option>
    ${sugg.length?`<optgroup label="Parecidos">${sugg.map(x=>`<option value="${x.f.id}" ${sel===x.f.id?"selected":""}>${esc(x.f.name)}</option>`).join("")}</optgroup>`:""}
    ${CATS.map(([c,t])=>`<optgroup label="${esc(t)}">${FOODS.filter(f=>f.cat===c&&!ids.has(f.id)).map(f=>`<option value="${f.id}" ${sel===f.id?"selected":""}>${esc(f.name)}</option>`).join("")}</optgroup>`).join("")}</select>`;
}
function prImg(pr,h=120){const src=pr.foto||pr.img;return src?`<img src="${esc(src)}" alt="" style="width:${h}px;height:${h}px;object-fit:contain;border-radius:12px;background:#fff;flex:none">`:"";}
function prThumb(file,cb){const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const m=320;const s=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",0.6));};im.onerror=()=>toast("No he podido leer esa imagen");im.src=rd.result;};rd.readAsDataURL(file);}
function prFdate(t){return new Date(t).toLocaleDateString("es-ES",{day:"numeric",month:"short"});}

/* ---- Escáner: búsqueda ampliada ---- */
scanLookup=async function(code){
  const c=String(code).replace(/\D/g,"");if(c.length<6){UI.scan={...UI.scan,err:"Ese código es demasiado corto."};render();return;}
  scanStop();
  const p=P();const known=(p.productos||{})[c];
  if(known){UI.scan={...UI.scan,busy:false,err:null,prod:{...known},g:known.serv||100,food:known.food||null,known:true};render();return;}
  UI.scan={...UI.scan,busy:true,err:null};render();
  try{
    const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+c+".json?fields=product_name,product_name_es,brands,nutriments,serving_quantity,image_front_small_url,quantity,product_quantity,nova_group,categories_tags,ingredients_text_es,ingredients_text");
    const j=await r.json();
    if(!j||j.status!==1||!j.product){UI.scan={...UI.scan,busy:false,manual:{code:c}};render();return;}
    const P0=j.product,n=P0.nutriments||{};
    let kcal=n["energy-kcal_100g"];if(kcal==null&&n["energy_100g"]!=null)kcal=n["energy_100g"]/4.184;
    const num=x=>x==null||x===""||isNaN(+x)?null:+x;
    const pr={code:c,name:P0.product_name_es||P0.product_name||"Producto "+c,brand:(P0.brands||"").split(",")[0].trim(),
      kcal:kcal==null?null:+kcal,p:+(n.proteins_100g||0),f:+(n.fat_100g||0),c:+(n.carbohydrates_100g||0),
      sug:num(n.sugars_100g),sal:num(n.salt_100g),nova:num(P0.nova_group),ingr:String(P0.ingredients_text_es||P0.ingredients_text||"").slice(0,400),
      img:/^https:\/\//.test(P0.image_front_small_url||"")?P0.image_front_small_url:null,
      qty:String(P0.quantity||"").slice(0,30),gEnv:Math.round(+P0.product_quantity||0)||prGrams(P0.quantity),
      cats:(P0.categories_tags||[]).slice(-3).map(x=>String(x).replace(/^\w\w:/,"").replace(/-/g," ")),
      serv:Math.round(+P0.serving_quantity||0)||null,src:"off"};
    const sg=prSuggest([pr.name,...pr.cats]);
    UI.scan={...UI.scan,busy:false,prod:pr,g:pr.serv||100,food:sg[0]&&sg[0].s>=0.6?sg[0].f.id:null};
  }catch(e){UI.scan={...UI.scan,busy:false,err:"Sin conexión o sin respuesta de la base de datos. Prueba otra vez o escribe los datos a mano."};}
  render();
};
const _sheetScanP=sheetScan;
sheetScan=function(){
  const st=UI.scan||{};const p=P();
  const head=`<div class="sheet-h"><div><span class="lbl">${st.mi!=null?"Apuntar comida":"Comprobar producto"}</span><h2>Código de barras</h2></div><button class="btn ghost sm" data-a="scanClose">${ic("x",'width="18"')}</button></div>`;
  if(st.manual){const M=st.manual;
    return `${head}<div class="stack"><div class="alert warn"><span class="dot"></span><div>Este producto no está en la base de datos abierta. Ponle nombre, hazle una foto y, si quieres veredicto, copia los datos de la etiqueta (por 100 g).</div></div>
    <form class="stack" data-s="prManual">
      <label class="field"><span>Nombre</span><input class="inp" name="name" maxlength="60" required value="${esc(M.name||"")}" placeholder="Ej.: Salteado de verduras Hacendado"></label>
      ${M.foto?`<img src="${M.foto}" alt="" style="width:120px;border-radius:12px">`:""}
      <label class="btn" for="pr_foto">${M.foto?"Cambiar foto":"Hacer foto del producto"}</label><input type="file" id="pr_foto" accept="image/*" capture="environment" data-c="prFoto" style="display:none">
      <div class="grid3">${[["kcal","kcal"],["p","Proteína g"],["f","Grasa g"],["c","Hidratos g"],["sug","Azúcares g"],["sal","Sal g"]].map(([k,t])=>`<label class="field"><span>${t}</span><input class="inp num" name="${k}" inputmode="decimal" value="${M[k]??""}"></label>`).join("")}</div>
      <label class="field"><span>Gramos del envase</span><input class="inp num" name="gEnv" inputmode="numeric" value="${M.gEnv??""}"></label>
      <button class="btn pri wide">Continuar</button></form>
    <button class="btn ghost wide" data-a="scanAgain">Escanear otro</button></div>`;}
  const pr=st.prod;
  if(!pr)return _sheetScanP();
  const food=st.food?FOOD[st.food]:null;
  const vd=prVerdict(p,pr,food);
  const sg=prSuggest([pr.name,...(pr.cats||[])]);
  const sv=(p.productos||{})[pr.code];
  const g=st.g??100;const k=x=>Math.round((x||0)*g/100);
  return `${head}<div class="stack">
    <div class="row" style="gap:12px;align-items:flex-start">${prImg(pr,88)}<div style="flex:1;min-width:0"><b>${esc(pr.name)}</b>${pr.brand?`<div class="small muted">${esc(pr.brand)}${pr.qty?" · "+esc(pr.qty):""}</div>`:""}
      ${pr.kcal!=null?`<p class="small muted" style="margin-top:4px">Por 100 g: ${Math.round(pr.kcal)} kcal · ${nf(pr.p,1)} g proteína · ${nf(pr.f,1)} g grasa · ${nf(pr.c,1)} g hidratos${pr.sug!=null?` · ${nf(pr.sug,1)} g azúcar`:""}${pr.sal!=null?` · ${nf(pr.sal,1)} g sal`:""}</p>`:""}</div></div>
    ${sv&&sv.dec?`<div class="alert ${sv.dec==="si"?"ok":"bad"}"><span class="dot"></span><div>${sv.dec==="si"?`Ya lo aceptaste el ${prFdate(sv.t)}${sv.food&&FOOD[sv.food]?` para ${esc(FOOD[sv.food].name.toLowerCase())}`:""}.`:`Este ya lo rechazaste el ${prFdate(sv.t)}.`}</div></div>`:""}
    ${prVerdictHTML(vd)}
    <label class="field"><span>¿A qué alimento de tu dieta sustituye?</span>${prFoodSelect(st.food||"",sg,'id="scan_food" data-c="scanFood"')}</label>
    ${pr.foto||pr.img?"":`<label class="btn sm" for="pr_foto2" style="align-self:flex-start">Hacer foto del producto</label><input type="file" id="pr_foto2" accept="image/*" capture="environment" data-c="prFoto2" style="display:none">`}
    <div class="row" style="gap:8px"><button class="btn ${sv&&sv.dec==="si"?"":"pri"}" style="flex:1" data-a="prDec" data-v="si">Lo acepto</button><button class="btn ${sv&&sv.dec==="no"?"":"ghost"}" style="flex:1" data-a="prDec" data-v="no">No lo quiero</button></div>
    ${st.mi!=null&&pr.kcal!=null?`<hr style="border:0;border-top:1px solid var(--line,#333);width:100%">
      <label class="field"><span>¿Cuántos gramos te has comido?</span><input class="inp num big-inp" type="text" inputmode="decimal" id="scan_g" value="${g}" data-c="scanG"></label>
      ${pr.serv?`<button class="btn sm" data-a="scanServ" style="align-self:flex-start">Una ración del paquete: ${pr.serv} g</button>`:""}
      <div class="grid3"><div><span class="lbl">kcal</span><div class="v2" id="scan_k">${k(pr.kcal)}</div></div><div><span class="lbl">Proteína</span><div class="v2" id="scan_p">${k(pr.p)} g</div></div><div><span class="lbl">Hidratos</span><div class="v2" id="scan_c">${k(pr.c)} g</div></div></div>
      <button class="btn pri wide" data-a="scanUse">Apuntarlo en esta comida</button>`:""}
    <button class="btn ghost wide" data-a="scanAgain">Escanear otro</button>
    <p class="small muted">${pr.src==="off"?"Datos de Open Food Facts, una base de datos abierta. Revisa que el producto coincide.":"Datos que has puesto tú."} El veredicto lo calcula la app con reglas fijas: azúcar, sal, aceite de palma, ultraprocesado y comparación con el alimento que sustituye.</p></div>`;
};
const _scanAgainP=A.scanAgain;
Object.assign(A,{
  scanAgain:()=>{if(UI.scan){delete UI.scan.manual;delete UI.scan.food;delete UI.scan.known;}_scanAgainP();},
  scanCheck:()=>{UI.scan={mi:null};UI.sheet=sheetScan;render();setTimeout(scanStart,60);},
  prDec:el=>{const st=UI.scan;if(!st||!st.prod)return;const p=P();p.productos=p.productos||{};
    const v=el.dataset.v;const old=p.productos[st.prod.code]||{};
    p.productos[st.prod.code]={...old,...st.prod,food:st.food||null,dec:v,t:Date.now()};
    delete p.productos[st.prod.code].known;
    commit();toast(v==="si"?(st.food?"Aceptado: saldrá en tu lista de la compra":"Aceptado y guardado"):"Rechazado: te avisaré si lo vuelves a escanear");},
  prOpen:el=>{const p=P();const pr=(p.productos||{})[el.dataset.code];if(!pr)return;scanStop();UI.scan={mi:null,prod:{...pr},food:pr.food||null,known:true,g:pr.serv||100};UI.sheet=sheetScan;render();},
  prDel:el=>{const p=P();const pr=(p.productos||{})[el.dataset.code];if(!pr)return;if(!confirm(`¿Borrar «${pr.name}» de tus productos?`))return;delete p.productos[el.dataset.code];commit();},
  prList:()=>{UI.sheet=sheetProductos;render();}
});
Object.assign(CHG,{
  scanFood:el=>{if(UI.scan){UI.scan.food=el.value||null;render();}},
  prFoto:el=>{const f=el.files&&el.files[0];if(!f||!UI.scan||!UI.scan.manual)return;const fm=el.closest("form");if(fm)prManualKeep(fm);prThumb(f,d=>{UI.scan.manual.foto=d;render();});},
  prFoto2:el=>{const f=el.files&&el.files[0];if(!f||!UI.scan||!UI.scan.prod)return;prThumb(f,d=>{UI.scan.prod.foto=d;const p=P();const sv=(p.productos||{})[UI.scan.prod.code];if(sv){sv.foto=d;commit();}else render();});}
});
function prManualKeep(fm){const M=UI.scan.manual;["name","kcal","p","f","c","sug","sal","gEnv"].forEach(k=>{const i=fm.querySelector(`[name=${k}]`);if(i)M[k]=i.value;});}
SUB.prManual=fm=>{prManualKeep(fm);const M=UI.scan.manual;const n=x=>{const v=parseFloat(String(x??"").replace(",","."));return isFinite(v)&&v>=0?v:null;};
  const name=String(M.name||"").trim();if(!name){toast("Ponle nombre");return;}
  const kcal=n(M.kcal);
  const pr={code:M.code,name,brand:"",kcal,p:n(M.p)||0,f:n(M.f)||0,c:n(M.c)||0,sug:n(M.sug),sal:n(M.sal),nova:null,ingr:"",foto:M.foto||null,img:null,qty:"",gEnv:n(M.gEnv)?Math.round(n(M.gEnv)):null,cats:[],serv:null,src:"manual"};
  const sg=prSuggest([name]);
  UI.scan={mi:UI.scan.mi,prod:pr,g:100,food:sg[0]&&sg[0].s>=0.6?sg[0].f.id:null};render();};

function sheetProductos(){
  const p=P();const all=Object.values(p.productos||{}).sort((a,b)=>(b.t||0)-(a.t||0));
  const S=superOf(p);
  const row=pr=>{const f=pr.food&&FOOD[pr.food];const own=f&&((p.precios||{})[S.id]||{})[f.id];
    return `<div class="row" style="gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line,#2a2a2a)">${prImg(pr,52)||`<div style="width:52px;height:52px;border-radius:10px;background:var(--card2,#222)"></div>`}
      <button class="linklike" style="flex:1;min-width:0;text-align:left" data-a="prOpen" data-code="${esc(pr.code)}"><b>${esc(pr.name)}</b><div class="small muted">${pr.brand?esc(pr.brand)+" · ":""}${f?"Sustituye a "+esc(f.name.toLowerCase()):"Sin alimento"}${own!=null?` · ${eur(own)} ${f.u?"/"+esc(f.un):"/kg"} en ${esc(S.t)}`:""}</div></button>
      <button class="btn sm ghost" data-a="prDel" data-code="${esc(pr.code)}" aria-label="Borrar">${ic("x",'width="14"')}</button></div>`;};
  const si=all.filter(x=>x.dec==="si"),no=all.filter(x=>x.dec==="no");
  return `<div class="sheet-h"><div><span class="lbl">Compra</span><h2>Mis productos</h2></div><button class="btn ghost sm" data-a="closeSheet">${ic("x",'width="18"')}</button></div>
  <div class="stack"><button class="btn pri wide" data-a="scanCheck">${ic("scan",'width="18"')} Escanear un producto</button>
  ${all.length?"":`<p class="muted">Aún no tienes productos. Escanea el código de barras de lo que compras: te digo si te vale y, si lo aceptas, sale con su marca en la lista de la compra.</p>`}
  ${si.length?`<span class="lbl">Aceptados (${si.length})</span><div>${si.map(row).join("")}</div>`:""}
  ${no.length?`<span class="lbl">Rechazados (${no.length})</span><div>${no.map(row).join("")}</div>`:""}</div>`;
}
/* producto aceptado más reciente para un alimento */
function prFor(p,fid){let best=null;Object.values(p.productos||{}).forEach(x=>{if(x.dec==="si"&&x.food===fid&&(!best||x.t>best.t))best=x;});return best;}

/* ---- Ticket ---- */
function tkImg(file,cb){const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{
  let m=1600,q=0.72,out="";for(let i=0;i<5;i++){const s=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
    const x=c.getContext("2d");x.filter="grayscale(1) contrast(1.15)";x.drawImage(im,0,0,c.width,c.height);out=c.toDataURL("image/jpeg",q);if(out.length<1300000)break;m*=0.85;q-=0.06;}
  cb(out);};im.onerror=()=>toast("No he podido leer esa imagen");im.src=rd.result;};rd.readAsDataURL(file);}
function tkSuper(s){const n=prN(s);const hit=SUPERS.find(([id,t])=>n.includes(prN(t))||n.includes(id)||(id==="eci"&&/corte ingles/.test(n)));return hit?hit[0]:null;}
function tkMatch(p,L){
  const key=prN(L.t);const al=(p.tkAlias||{})[key];
  if(al)return {food:al.f==="_"?"":al.f,code:al.code||null,size:al.g||null,ign:al.f==="_",sure:true};
  /* producto propio con nombre parecido */
  let bp=null,bs=0;Object.values(p.productos||{}).forEach(x=>{if(x.dec!=="si"||!x.food)return;const s=Math.max(prScore(L.t,x.name),L.que?prScore(L.que,x.name):0);if(s>bs){bs=s;bp=x;}});
  if(bp&&bs>=0.6)return {food:bp.food,code:bp.code,size:bp.gEnv||null,sure:false};
  const sg=prSuggest([L.t,L.que]);
  return {food:sg[0]&&sg[0].s>=0.55?sg[0].f.id:"",code:null,size:null,sure:false,sugg:sg};
}
function tkSize(L,f){/* gramos o unidades por envase, de la línea del ticket */
  if(!f)return null;if(f.u)return L.ud||(L.size&&L.size<=60?L.size:null);
  return L.g||L.size||prGrams(L.t);}
function sheetTicket(){
  const T=UI.tk||{};const p=P();
  const head=`<div class="sheet-h"><div><span class="lbl">Compra</span><h2>Ticket del súper</h2></div><button class="btn ghost sm" data-a="closeSheet">${ic("x",'width="18"')}</button></div>`;
  if(!T.res)return `${head}<div class="stack">
    <p class="small muted">Haz la foto con el ticket estirado, entero y con buena luz. La IA lee cada línea y yo la cruzo con tus alimentos. Lo que corrijas lo recuerdo para el siguiente ticket.</p>
    ${T.img?`<img src="${T.img}" alt="Ticket" style="width:100%;max-height:300px;object-fit:contain;border-radius:12px;background:#fff">`:""}
    <label class="btn wide" for="tk_in">${T.img?"Cambiar foto":"Hacer o elegir foto del ticket"}</label>
    <input type="file" id="tk_in" accept="image/*" capture="environment" data-c="tkFile" style="display:none">
    <details ${T.txt?"open":""}><summary class="small">¿Tienes el ticket digital? Pega aquí el texto</summary>
      <textarea class="inp" id="tk_txt" rows="6" placeholder="Abre el PDF del ticket (Mercadona lo manda por correo y está en su app), selecciona todo el texto, cópialo y pégalo aquí." data-c="tkTxt">${esc(T.txt||"")}</textarea></details>
    <button class="btn pri wide" data-a="tkGo" ${T.busy||!(T.img||T.txt)?"disabled":""}>${T.busy?"Leyendo el ticket…":"Leer ticket"}</button>
    ${T.err?`<div class="alert warn"><span class="dot"></span><div>${esc(T.err)}</div></div>`:""}
    <p class="small muted">La foto o el texto se envían a Cloudflare Workers AI solo para leerlo. No se guarda la foto: se guardan los importes y los precios.</p></div>`;
  const R=T.res;const sup=T.sup||superOf(p).id;
  const sum=R.lines.reduce((a,L)=>a+(L.ign?0:(+L.eur||0)),0),sumAll=R.lines.reduce((a,L)=>a+(+L.eur||0),0);
  const diet=R.lines.reduce((a,L)=>a+(!L.ign&&L.food?(+L.eur||0):0),0);
  const doubt=R.lines.filter(L=>!L.sure&&!L.ign).length;
  const line=(L,i)=>{const f=L.food?FOOD[L.food]:null;const sz=L.size??tkSize(L,f);
    return `<div class="card flat stack" style="gap:6px;${L.ign?"opacity:.55":""}">
      <div class="row between" style="gap:8px"><span class="num small" style="flex:1;min-width:0;word-break:break-word">${esc(L.t)}${L.n>1?` · ${L.n} uds`:""}${L.kg?` · ${nf(L.kg,3)} kg`:""}</span><b class="num">${eur(L.eur)}</b></div>
      ${L.ign?`<div class="row between"><span class="small muted">No es de la dieta (no cuenta para precios)</span><button class="btn sm ghost" data-a="tkIgn" data-i="${i}">Sí lo es</button></div>`
      :`${L.sure?`<span class="small" style="color:var(--ok,#4ade80)">✓ Reconocido</span>`:L.food?`<span class="small" style="color:var(--warn,#fbbf24)">¿Es esto? Compruébalo</span>`:`<span class="small muted">Elige qué es o márcalo como «no es de la dieta»</span>`}
      ${prFoodSelect(L.food||"",L.sugg||[],`data-c="tkFood" data-i="${i}"`)}
      ${f&&!(L.kg&&!f.u)?`<label class="field" style="margin:0"><span>${f.u?`${esc(f.un||"unidades")} por envase`:"Gramos por envase"}</span><input class="inp num" inputmode="decimal" value="${sz??""}" data-c="tkSize" data-i="${i}" placeholder="${f.u?"Ej.: 12":"Ej.: 450"}"></label>`:""}
      <button class="btn sm ghost" style="align-self:flex-start" data-a="tkIgn" data-i="${i}">No es de la dieta</button>`}</div>`;};
  return `${head}<div class="stack">
    <span class="lbl">Supermercado</span><div class="chips wrap">${SUPERS.map(([id,t])=>`<button class="${sup===id?"on":""}" data-a="tkSup" data-k="${id}">${t}</button>`).join("")}</div>
    <div class="row" style="gap:8px"><label class="field" style="flex:1"><span>Fecha</span><input class="inp" type="date" id="tk_fecha" value="${esc(T.fecha||today())}" data-c="tkFecha"></label>
    <div style="text-align:right"><span class="lbl">Total</span><div class="big num">${eur(R.total||sumAll)}</div></div></div>
    ${R.total&&Math.abs(R.total-sumAll)>0.05?`<div class="alert warn"><span class="dot"></span><div>Las líneas suman ${eur(sumAll)} y el total del ticket es ${eur(R.total)}. Puede que la foto no se lea bien en alguna línea: revísalas o haz otra foto.</div></div>`:""}
    <p class="small">${R.lines.length} líneas · ${eur(diet)} en alimentos de tu dieta${doubt?` · <b>${doubt} por confirmar</b>`:""}</p>
    ${R.lines.map(line).join("")}
    <button class="btn pri wide" data-a="tkSave">Guardar ticket y precios</button>
    <button class="btn ghost wide" data-a="tkReset">Otro ticket</button></div>`;
}
function tkClean(r){
  const n=(x,max)=>{const v=parseFloat(String(x??"").replace(",","."));return isFinite(v)&&v>0&&v<=max?v:null;};
  const lines=(Array.isArray(r.lineas)?r.lineas:[]).map(L=>({t:String(L.t||"").trim().slice(0,60),n:Math.max(1,Math.round(n(L.n,99)||1)),kg:n(L.kg,50),eur:n(L.eur,999)||0,g:n(L.g,20000),ud:n(L.ud,60),que:String(L.que||"").slice(0,60)})).filter(L=>L.t&&L.eur>0);
  return {tienda:String(r.tienda||""),fecha:/^\d{4}-\d\d-\d\d$/.test(r.fecha||"")?r.fecha:null,total:n(r.total,5000),lines};
}
Object.assign(A,{
  tkOpen:()=>{S.ui=S.ui||{};
    if(!S.ui.tkOK){if(!confirm("La foto o el texto del ticket se envía a Cloudflare Workers AI para leerlo. No se guarda la foto ni se usa para entrenar modelos. ¿Seguir?"))return;S.ui.tkOK=true;save();}
    UI.tk={};UI.sheet=sheetTicket;render();},
  tkReset:()=>{UI.tk={};render();},
  tkGo:async()=>{const T=UI.tk;if(!T||T.busy||!(T.img||T.txt))return;T.busy=true;T.err=null;render();
    try{const r=await fetch("api/ticket",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(T.img?{img:T.img}:{txt:T.txt})});
      const j=await r.json().catch(()=>({}));
      if(!r.ok||j.error)throw new Error(j.msg||(j.error==="no_ai"?"La IA aún no está activada en Cloudflare.":"No he podido leer el ticket. Prueba con otra foto."));
      const R=tkClean(j);if(!R.lines.length)throw new Error("No encuentro líneas de productos. Prueba con otra foto, más cerca y con luz.");
      const p=P();R.lines.forEach(L=>Object.assign(L,tkMatch(p,L)));
      T.res=R;T.sup=tkSuper(R.tienda)||superOf(p).id;T.fecha=R.fecha&&R.fecha<=today()?R.fecha:today();T.img=null;
    }catch(e){T.err=e instanceof TypeError?"Sin conexión. Prueba otra vez.":e.message;}
    T.busy=false;render();},
  tkSup:el=>{UI.tk.sup=el.dataset.k;render();},
  tkIgn:el=>{const L=UI.tk.res.lines[+el.dataset.i];L.ign=!L.ign;L.sure=false;L.touched=true;render();},
  tkSave:()=>{const T=UI.tk;if(!T||!T.res)return;const p=P();const sup=T.sup||superOf(p).id;const R=T.res;
    p.tkAlias=p.tkAlias||{};p.precios=p.precios||{};p.precios[sup]=p.precios[sup]||{};p.tickets=p.tickets||[];
    let np=0;
    R.lines.forEach(L=>{const key=prN(L.t);
      if(L.ign){p.tkAlias[key]={f:"_"};return;}
      if(!L.food)return;const f=FOOD[L.food];if(!f)return;
      const sz=L.size??tkSize(L,f);
      p.tkAlias[key]={f:L.food,code:L.code||undefined,g:sz||undefined};
      let unit=null;
      if(L.kg&&!f.u)unit=L.eur/L.kg;
      else if(sz>0)unit=f.u?L.eur/(L.n*sz):L.eur/(L.n*sz/1000);
      if(unit&&(f.u?unit>=0.01&&unit<=20:unit>=0.2&&unit<=150)){p.precios[sup][f.id]=Math.round(unit*100)/100;np++;}
    });
    const total=R.total||R.lines.reduce((a,L)=>a+L.eur,0);
    p.tickets.unshift({id:Date.now().toString(36),d:T.fecha||today(),sup,total:Math.round(total*100)/100,
      diet:Math.round(R.lines.reduce((a,L)=>a+(!L.ign&&L.food?L.eur:0),0)*100)/100,
      lines:R.lines.map(L=>({t:L.t,eur:L.eur,f:L.ign?"_":L.food||""}))});
    p.tickets=p.tickets.slice(0,200);
    if(!p.super)p.super=sup;
    UI.tk={};UI.sheet=sheetGastos;commit();toast(np?`Ticket guardado · ${np} precios reales al día`:"Ticket guardado");},
  gastosOpen:()=>{UI.sheet=sheetGastos;render();},
  tkDel:el=>{const p=P();const i=(p.tickets||[]).findIndex(t=>t.id===el.dataset.id);if(i<0)return;if(!confirm("¿Borrar este ticket del gasto? Los precios guardados se quedan."))return;p.tickets.splice(i,1);commit();}
});
Object.assign(CHG,{
  tkFile:el=>{const f=el.files&&el.files[0];if(!f)return;tkImg(f,d=>{UI.tk=UI.tk||{};UI.tk.img=d;UI.tk.err=null;render();});},
  tkTxt:el=>{UI.tk=UI.tk||{};UI.tk.txt=el.value.slice(0,12000);render();},
  tkFecha:el=>{UI.tk.fecha=el.value;},
  tkFood:el=>{const L=UI.tk.res.lines[+el.dataset.i];L.food=el.value||"";L.sure=false;L.touched=true;L.size=null;
    const pr=L.food&&prFor(P(),L.food);if(pr&&pr.gEnv&&!FOOD[L.food].u)L.size=pr.gEnv;render();},
  tkSize:el=>{const L=UI.tk.res.lines[+el.dataset.i];const v=parseFloat(String(el.value).replace(",","."));L.size=isFinite(v)&&v>0?v:null;}
});
document.addEventListener("input",e=>{if(e.target&&e.target.id==="tk_txt"&&UI.tk){UI.tk.txt=e.target.value.slice(0,12000);const b=document.querySelector('[data-a="tkGo"]');if(b&&!UI.tk.busy)b.disabled=!(UI.tk.img||UI.tk.txt);}});

/* ---- Gasto ---- */
function weekEstimate(p,ws){const menu=p.menus&&p.menus[ws];if(!menu)return null;
  try{const rows=shopBuild(p,menu,{});const pantry=p.pantry||{};const sid=superOf(p).id;let s=0;rows.forEach(r=>{if(pantry[r.id])return;const v=r.all||r.v;if(v)s+=rowCost(p,r.f,v,sid).pay;});return s;}catch(e){return null;}}
function sheetGastos(){
  const p=P();const T=p.tickets||[];const ws=weekStart(today());const mes=today().slice(0,7);
  const inW=T.filter(t=>weekStart(t.d)===ws),inM=T.filter(t=>t.d.slice(0,7)===mes);
  const sum=(a,k="total")=>a.reduce((s,t)=>s+(+t[k]||0),0);
  const est=weekEstimate(p,ws);
  const weeks=[];for(let i=7;i>=0;i--){const d=parseD(ws);d.setDate(d.getDate()-7*i);const k=weekStart(iso(d));weeks.push([k,sum(T.filter(t=>weekStart(t.d)===k))]);}
  const mx=Math.max(1,...weeks.map(w=>w[1]));
  const bySup={};inM.forEach(t=>{bySup[t.sup]=(bySup[t.sup]||0)+t.total;});
  const nm=new Date().toLocaleDateString("es-ES",{month:"long"});
  return `<div class="sheet-h"><div><span class="lbl">Compra</span><h2>Gasto en comida</h2></div><button class="btn ghost sm" data-a="closeSheet">${ic("x",'width="18"')}</button></div>
  <div class="stack">
  <div class="grid2"><div class="card flat"><span class="lbl">Esta semana</span><div class="big num">${eur(sum(inW))}</div><p class="small muted">${eur(sum(inW,"diet"))} en tu dieta</p></div>
  <div class="card flat"><span class="lbl">En ${esc(nm)}</span><div class="big num">${eur(sum(inM))}</div><p class="small muted">${inM.length} ticket${inM.length===1?"":"s"}</p></div></div>
  ${est!=null?`<div class="card flat"><span class="lbl">Dieta de esta semana</span><p class="small" style="margin-top:4px">La app estima <b>${eur(est)}</b> con tus precios. Llevas gastado <b>${eur(sum(inW,"diet"))}</b> en alimentos de la dieta.${sum(inW,"diet")>est*1.1&&inW.length?" Vas por encima: mira en «Mis productos» si alguna marca te sale cara.":""}</p></div>`:""}
  <div class="card flat"><span class="lbl">Últimas 8 semanas</span><div class="row" style="gap:6px;align-items:flex-end;height:90px;margin-top:8px">${weeks.map(([k,v])=>`<div style="flex:1;text-align:center"><div style="height:${Math.round(v/mx*70)}px;min-height:2px;background:var(--acc,#4ade80);border-radius:4px 4px 0 0;opacity:${k===ws?1:.55}"></div><div class="small muted" style="font-size:.65rem">${parseD(k).getDate()}/${parseD(k).getMonth()+1}</div></div>`).join("")}</div></div>
  ${Object.keys(bySup).length>1?`<div class="card flat"><span class="lbl">Por súper en ${esc(nm)}</span>${Object.entries(bySup).sort((a,b)=>b[1]-a[1]).map(([s,v])=>`<div class="row between small"><span>${esc((SUPER[s]||{t:s}).t)}</span><b class="num">${eur(v)}</b></div>`).join("")}</div>`:""}
  <button class="btn pri wide" data-a="tkOpen">${ic("receipt",'width="18"')} Añadir ticket</button>
  ${T.length?`<span class="lbl">Tickets</span>${T.slice(0,30).map(t=>`<details class="card flat"><summary class="row between"><span>${fdate(t.d)} · ${esc((SUPER[t.sup]||{t:t.sup}).t)}</span><b class="num">${eur(t.total)}</b></summary>
    <div class="stack" style="gap:2px;margin-top:8px">${(t.lines||[]).map(L=>`<div class="row between small"><span class="${L.f==="_"?"muted":""}">${esc(L.t)}${L.f&&L.f!=="_"&&FOOD[L.f]?` <span class="muted">→ ${esc(FOOD[L.f].name.toLowerCase())}</span>`:""}</span><span class="num">${eur(L.eur)}</span></div>`).join("")}
    <button class="btn sm ghost" style="align-self:flex-start;margin-top:6px" data-a="tkDel" data-id="${t.id}">Borrar ticket</button></div></details>`).join("")}`
  :`<p class="muted small">Cuando guardes tickets verás aquí lo que gastas por semana y por mes, y la comparación con lo que estima la dieta.</p>`}
  </div>`;
}

/* ---- En la lista de la compra: marca del producto aceptado, accesos y gasto ---- */
const _viewCompraPR=viewCompra;
viewCompra=function(p){
  let h=_viewCompraPR(p);
  if(!(p.menus||{})[UI.menuWeek])return h;
  h=h.split('<li class="').map((chunk,i)=>{if(!i)return chunk;
    const m=chunk.match(/data-a="precioSet" data-id="([^"]+)"/);if(!m)return chunk;const pr=prFor(p,m[1]);if(!pr)return chunk;
    return chunk.replace(/(<span class="sn">)([\s\S]*?)(<\/span>)/,(a,o,n,c)=>`${o}${esc(pr.brand?pr.name+" · "+pr.brand:pr.name)}${c}`)
      .replace('<div class="sdet">',`<div class="sdet"><div class="row" style="gap:8px;align-items:center">${prImg(pr,44)}<p class="small muted" style="margin:0">Tu producto para ${esc(FOOD[m[1]].name.toLowerCase())}${pr.qty?" · "+esc(pr.qty):""}</p></div>`);
  }).join('<li class="');
  const T=p.tickets||[];const ws=weekStart(today());const g=T.filter(t=>weekStart(t.d)===ws).reduce((s,t)=>s+t.total,0);
  const card=`<div class="card stack"><span class="lbl">Productos y tickets</span>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" style="flex:1" data-a="scanCheck">${ic("scan",'width="18"')} Escanear</button><button class="btn" style="flex:1" data-a="tkOpen">${ic("receipt",'width="18"')} Ticket</button></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ghost sm" style="flex:1" data-a="prList">Mis productos (${Object.values(p.productos||{}).filter(x=>x.dec==="si").length})</button><button class="btn ghost sm" style="flex:1" data-a="gastosOpen">Gasto${T.length?`: ${eur(g)} esta semana`:""}</button></div></div>`;
  return h.replace('<div class="stack">',`<div class="stack">${card}`);
};
/* acceso al escáner desde Dieta */
const _viewDietaPR=viewDieta;
viewDieta=function(p){return _viewDietaPR(p).replace(/(<button[^>]*data-v="cocina"[^>]*>[\s\S]*?<\/button>)<\/div>/,`$1</div><button class="btn ghost wide" style="margin:-6px 0 14px" data-a="scanCheck">${ic("scan",'width="18"')} Escanear un producto en el súper</button>`);};
