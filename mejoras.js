/* ===== Mejoras de uso diario: modo rápido, valoración por músculo, copia y sincronización, escáner ===== */

/* ---- 1. Modo rápido al apuntar ----
   A la vista: objetivo, recomendación, aproximaciones, series hechas, peso, repeticiones, RIR y Guardar.
   Lo demás (comparaciones, avisos, Bilbo, explicaciones) queda plegado en «Más info». */
function rapidoOn(){return !(S.ui&&S.ui.rapido===false);}
const _viewRunnerR=viewRunner;
viewRunner=function(p){
  const h=_viewRunnerR(p);
  try{
    const t=document.createElement("template");t.innerHTML=h;
    const card=t.content.querySelector(".runner > .card.stack");if(!card)return h;
    if(!rapidoOn()){card.insertAdjacentHTML("beforeend",`<button class="linklike small muted" data-a="rapidoSet" data-v="1" style="align-self:flex-start">Volver al modo rápido</button>`);return t.innerHTML;}
    const fold=[...card.children].filter(el=>
      el.matches("p.small.muted,p.prevset,.alert,.wnote")||(el.matches("div.row")&&el.querySelector('[data-a="bilboOn"]')));
    if(!fold.length)return h;
    const det=document.createElement("details");det.className="rmore";if(UI.rmore)det.open=true;
    det.innerHTML=`<summary class="small"><span>Más info</span><span class="muted"> · ${fold.length} ${fold.length===1?"nota":"notas"}${fold.some(e=>e.matches(".alert"))?" · hay un aviso":""}</span></summary>`;
    const body=document.createElement("div");body.className="stack";body.style.marginTop="8px";
    const anchor=card.querySelector(".entry")||card.lastElementChild;
    card.insertBefore(det,card.querySelector(".sets")||anchor);
    fold.forEach(el=>body.appendChild(el));
    body.insertAdjacentHTML("beforeend",`<button class="linklike small muted" data-a="rapidoSet" data-v="0" style="align-self:flex-start">Ver siempre todo desplegado</button>`);
    det.appendChild(body);
    return t.innerHTML;
  }catch(e){return h;}
};
document.addEventListener("toggle",e=>{if(e.target&&e.target.classList&&e.target.classList.contains("rmore"))UI.rmore=e.target.open;},true);
A.rapidoSet=el=>{S.ui=S.ui||{};S.ui.rapido=el.dataset.v==="1";save();render();};

/* ---- 2. Valoración por músculo al acabar ----
   Dos preguntas por músculo: cómo de duro fue hoy y si llegaste con agujetas de la vez anterior.
   Ajusta las series de ese músculo en su próxima sesión (entre −2 y +2), como hacen las apps de hipertrofia de pago. */
const MFB_E=[["f","Fácil"],["j","Justo"],["d","Muy duro"]],MFB_A=[["n","Ninguna"],["a","Algunas"],["d","Aún me dolía"]];
function mfbDelta(x){
  if(!x||!x.e||!x.a)return 0;
  if(x.a==="d")return -1;
  if(x.a==="a")return x.e==="d"?-1:0;
  return x.e==="f"?1:0;
}
function sesMuscles(e){
  return [...new Set((e.exs||[]).filter(x=>x.sets.some(s=>!s.warm&&s.r>0)).map(x=>EXM[x.ex]&&EXM[x.ex].prim).filter(m=>m&&MUSCLES[m]&&m!=="abdomen"&&m!=="lumbar"))];
}
function mfbBlock(e){
  const mus=sesMuscles(e);if(!mus.length)return "";
  const fb=e.mfb||{};
  const chip=(m,k,v,t)=>`<button class="${(fb[m]||{})[k]===v?"on":""}" data-a="mfbSet" data-m="${m}" data-k="${k}" data-v="${v}">${t}</button>`;
  const res=m=>{const x=fb[m];if(!x||!x.e||!x.a)return "";const d=mfbDelta(x);
    return `<span class="small ${d>0?"good":d<0?"warn-t":"muted"}">${d>0?"Una serie más la próxima vez":d<0?"Una serie menos la próxima vez":"Igual la próxima vez"}</span>`;};
  return `<div class="card flat stack"><div><span class="lbl">¿Cómo lo has notado?</span><p class="small muted" style="margin-top:2px">Dos toques por músculo. Con esto la app sube o baja las series de cada músculo, no solo el peso.</p></div>
  ${mus.map(m=>`<div class="stack" style="gap:6px"><b>${esc(MUSCLES[m])}</b>
    <div class="row" style="gap:6px;flex-wrap:wrap"><span class="small muted" style="min-width:64px">Hoy</span><div class="chips">${MFB_E.map(([v,t])=>chip(m,"e",v,t)).join("")}</div></div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><span class="small muted" style="min-width:64px">Agujetas de la vez anterior</span><div class="chips">${MFB_A.map(([v,t])=>chip(m,"a",v,t)).join("")}</div></div>${res(m)}</div>`).join("")}
  </div>`;
}
const _viewGymSummaryR=viewGymSummary;
viewGymSummary=function(p){
  const h=_viewGymSummaryR(p);const e=UI.gsum;if(!e||e.mine)return h;
  try{
    const t=document.createElement("template");t.innerHTML=h;
    const fb3=t.content.querySelector(".fb3");const block=mfbBlock(e);
    if(!fb3||!block)return h;
    const field=fb3.closest(".field");const wrap=document.createElement("div");wrap.innerHTML=block;
    field.replaceWith(...wrap.childNodes);
    return t.innerHTML;
  }catch(err){return h;}
};
A.mfbSet=el=>{
  const p=P();const g=G(p);const e0=UI.gsum;if(!e0)return;
  const e=g.log.find(l=>l.id===e0.id)||e0;const m=el.dataset.m;
  e.mfb=e.mfb||{};e.mfbD=e.mfbD||{};const x=e.mfb[m]=e.mfb[m]||{};x[el.dataset.k]=el.dataset.v;
  const nd=mfbDelta(x),od=e.mfbD[m]||0;
  g.adj=g.adj||{};if(nd!==od){g.adj[m]=clamp((g.adj[m]||0)-od+nd,-2,2);e.mfbD[m]=nd;}
  /* resumen general para lo que ya usaba la valoración de sesión (sugerir subir de nivel) */
  const ds=Object.values(e.mfbD);const sum=ds.reduce((a,b)=>a+b,0);
  if(Object.values(e.mfb).some(v=>v.e&&v.a))e.fb=sum>0&&ds.filter(v=>v>0).length*2>=ds.length?"mas":sum<0?"menos":"justo";
  UI.gsum=e;commit();
};

/* ---- 3. Copia de seguridad en un toque + sincronización con código ---- */
function backupJSON(){return JSON.stringify({app:"afina",v:2,fecha:new Date().toISOString(),profiles:S.profiles},null,0);}
A.backupNow=()=>{
  const f=new File([backupJSON()],"afina-copia-"+today()+".json",{type:"application/json"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){
    navigator.share({files:[f],title:"Copia de Afina"}).then(()=>{S.lastBackup=new Date().toISOString();save();render();toast("Copia guardada");}).catch(()=>{});
  }else{UI.view="copias";render();}
};
/* El aviso de copia del inicio guarda directamente, sin pasar por otra pantalla */
const _renderR=render;
render=function(){
  const r=_renderR.apply(this,arguments);
  try{document.querySelectorAll('[data-a="go"][data-v="copias"]').forEach(b=>{if(b.closest(".alert")&&/Hacer copia/.test(b.textContent)){b.dataset.a="backupNow";b.textContent="Guardar copia ahora";}});}catch(e){}
  return r;
};

/* Sincronización: los datos se cifran en el móvil con tu código antes de salir. En el servidor solo hay datos ilegibles. */
const SYNC_ABC="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function syncNewCode(){const a=new Uint8Array(12);crypto.getRandomValues(a);return [...a].map(x=>SYNC_ABC[x%SYNC_ABC.length]).join("").replace(/(.{4})(?=.)/g,"$1-");}
function syncNorm(c){return String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"");}
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function syncKeys(code){
  const enc=new TextEncoder();const c=syncNorm(code);
  const idb=await crypto.subtle.digest("SHA-256",enc.encode("afina-id:"+c));
  const id=[...new Uint8Array(idb)].map(x=>x.toString(16).padStart(2,"0")).join("");
  const base=await crypto.subtle.importKey("raw",enc.encode(c),"PBKDF2",false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:enc.encode("afina-sync-v1"),iterations:150000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  return {id,key};
}
async function gz(str){if(typeof CompressionStream==="undefined")return {d:new TextEncoder().encode(str),z:0};
  const s=new Blob([str]).stream().pipeThrough(new CompressionStream("gzip"));return {d:new Uint8Array(await new Response(s).arrayBuffer()),z:1};}
async function ungz(u8,z){if(!z)return new TextDecoder().decode(u8);
  const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"));return await new Response(s).text();}
let _syncT=null,_syncBusy=false;
async function syncPush(force){
  const sc=S.sync;if(!sc||!sc.code||_syncBusy)return;if(!navigator.onLine&&!force)return;
  _syncBusy=true;
  try{
    const {id,key}=await syncKeys(sc.code);const iv=crypto.getRandomValues(new Uint8Array(12));
    const {d,z}=await gz(backupJSON());
    const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,d);
    const t=Date.now();
    const r=await fetch("api/sync",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({id,t,iv:b64(iv),z,data:b64(ct)})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.msg||"Error "+r.status);
    sc.last=t;sc.err=null;localStorage.setItem(KEY,JSON.stringify(S));
    if(force){toast("Datos subidos");render();}
  }catch(e){sc.err=String(e.message||e).slice(0,120);if(force){toast("No se ha podido subir: "+sc.err);render();}}
  _syncBusy=false;
}
async function syncPull(code){
  const {id,key}=await syncKeys(code);
  const r=await fetch("api/sync?id="+id,{cache:"no-store"});const j=await r.json().catch(()=>({}));
  if(r.status===404)throw new Error("No hay datos con ese código.");
  if(!r.ok)throw new Error(j.msg||"Error "+r.status);
  let txt;try{const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(j.iv)},key,unb64(j.data));txt=await ungz(new Uint8Array(pt),j.z);}
  catch(e){throw new Error("El código no es correcto.");}
  const d=JSON.parse(txt);if(!d||d.app!=="afina"||!d.profiles)throw new Error("Los datos no son válidos.");
  return {d,t:j.t};
}
function syncSoon(){if(!S.sync||!S.sync.code)return;clearTimeout(_syncT);_syncT=setTimeout(()=>syncPush(false),20000);}
const _saveR=save;
save=function(){_saveR.apply(this,arguments);try{syncSoon();}catch(e){}};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&S.sync&&S.sync.code&&_syncT){clearTimeout(_syncT);_syncT=null;syncPush(false);}});

function syncCard(){
  const sc=S.sync||{};const st=UI.sync||{};
  if(sc.code)return `<div class="card stack"><h2>Sincronizar entre móviles</h2>
    <p class="small">Activada. Cada cambio se sube cifrado a los pocos segundos.${sc.last?` Última subida: ${new Date(sc.last).toLocaleString("es-ES",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}.`:""}</p>
    ${sc.err?`<div class="alert warn"><span class="dot"></span><div>${esc(sc.err)}</div></div>`:""}
    <div class="card flat"><span class="lbl">Tu código</span><div class="num" style="font-size:1.3rem;font-weight:700;letter-spacing:.06em;margin-top:4px">${esc(sc.code)}</div>
    <p class="small muted" style="margin-top:6px">Apúntalo en un sitio seguro. Con él recuperas tus datos en otro móvil. Si lo pierdes, nadie puede recuperarlos, tampoco nosotros: el servidor solo guarda datos cifrados.</p></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-a="syncCopy">Copiar código</button><button type="button" class="btn sm" data-a="syncUp">Subir ahora</button><button type="button" class="btn sm ghost" data-a="syncOff">Desactivar en este móvil</button></div>
    <p class="small muted">Usa un móvil cada vez. Si apuntas en dos a la vez, se queda lo último que se subió.</p></div>`;
  return `<div class="card stack"><h2>Sincronizar entre móviles</h2>
    <p class="small">Tus datos se guardan cifrados en el servidor de Afina con un código que solo tú tienes. Sin cuenta ni correo. Sirve para cambiar de móvil o no perder nada si se borra Safari.</p>
    ${st.err?`<div class="alert warn"><span class="dot"></span><div>${esc(st.err)}</div></div>`:""}
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn pri sm" data-a="syncNew" ${st.busy?"disabled":""}>Crear mi código</button><button type="button" class="btn sm" data-a="syncHave">Ya tengo un código</button></div>
    ${st.have?`<div class="stack"><input class="inp" id="sync_in" autocapitalize="characters" autocomplete="off" placeholder="XXXX-XXXX-XXXX" value="${esc(st.code||"")}">
      <button type="button" class="btn sm" data-a="syncGet" ${st.busy?"disabled":""}>${st.busy?"Buscando…":"Traer mis datos"}</button></div>`:""}
    ${st.pending?`<div class="alert warn"><span class="dot"></span><div><b>Datos encontrados (${new Date(st.pending.t).toLocaleString("es-ES",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})})</b>${Object.values(st.pending.d.profiles).map(x=>esc(x.nombre||"Perfil")).join(", ")}. Sustituyen a lo que hay en este móvil.
      <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn sm pri" data-a="syncApply">Usar estos datos</button><button type="button" class="btn sm ghost" data-a="syncCancel">Cancelar</button></div></div></div>`:""}
  </div>`;
}
if(typeof obNotice==="function"){const _obNoticeR=obNotice;obNotice=function(){const h=_obNoticeR.apply(this,arguments);
  if(!h||!UI.obRest)return h;if(!UI.sync)UI.sync={have:true};return h+`<div style="margin-bottom:14px">${syncCard()}</div>`;};}
const _viewCopiasR=viewCopias;
viewCopias=function(){
  const h=_viewCopiasR();
  return h.replace('<div class="stack">','<div class="stack">'+syncCard());
};
Object.assign(A,{
  syncNew:async()=>{UI.sync={busy:true};render();S.sync={code:syncNewCode(),last:0};save();await syncPush(true);UI.sync={};
    if(S.sync&&S.sync.err&&!S.sync.last){const e=S.sync.err;S.sync=null;save();UI.sync={err:/no_kv|503|activ/i.test(e)?"La sincronización aún no está activada en el servidor. Mientras tanto, usa «Guardar copia».":e};}
    render();},
  syncHave:()=>{UI.sync={have:true};render();},
  syncGet:async()=>{const v=(document.getElementById("sync_in")||{}).value||"";const c=syncNorm(v);
    if(c.length!==12){UI.sync={have:true,code:v,err:"El código tiene 12 letras y números."};render();return;}
    UI.sync={have:true,code:v,busy:true};render();
    try{const r=await syncPull(c);UI.sync={have:true,code:v,pending:{...r,code:c}};}catch(e){UI.sync={have:true,code:v,err:e.message};}
    render();},
  syncApply:()=>{const st=UI.sync||{};const r=st.pending;if(!r)return;
    S.profiles={};Object.values(r.d.profiles).forEach(x=>{migrateSport(x);syncGoal(x);if(x.gym)registerImported(x.gym.customEx);});Object.assign(S.profiles,r.d.profiles);
    if(!S.profiles[S.active])S.active=Object.keys(S.profiles)[0];
    S.sync={code:syncNorm(r.code).replace(/(.{4})(?=.)/g,"$1-"),last:r.t};UI.sync={};UI.view="inicio";commit();toast("Datos recuperados");},
  syncCancel:()=>{UI.sync={};render();},
  syncCopy:()=>{copy(S.sync.code,"Código copiado");},
  syncUp:()=>{syncPush(true);},
  syncOff:()=>{if(!confirm("Este móvil dejará de subir cambios. Los datos que ya están en el servidor se quedan ahí. ¿Desactivar?"))return;S.sync=null;save();render();}
});

/* ---- 4. Escáner de código de barras (Open Food Facts) ---- */
let _zxLoad=null,_zxReader=null,_zxVideo=null;
function zxing(){if(window.ZXing)return Promise.resolve(window.ZXing);
  if(!_zxLoad)_zxLoad=new Promise((ok,ko)=>{const s=document.createElement("script");s.src="zxing.min.js";s.onload=()=>ok(window.ZXing);s.onerror=()=>{_zxLoad=null;ko(new Error("No se ha podido cargar el escáner. Necesita internet la primera vez."));};document.head.appendChild(s);});
  return _zxLoad;}
function scanStop(){try{if(_zxReader){_zxReader.reset();}}catch(e){}_zxReader=null;_zxVideo=null;}
function sheetScan(){
  const st=UI.scan||{};const pr=st.prod;
  const head=`<div class="sheet-h"><div><span class="lbl">Apuntar comida</span><h2>Código de barras</h2></div><button class="btn ghost sm" data-a="scanClose">${ic("x",'width="18"')}</button></div>`;
  if(pr){
    const g=st.g??pr.g0;const k=x=>Math.round((x||0)*g/100);
    return `${head}<div class="stack"><div class="card flat"><b>${esc(pr.name)}</b>${pr.brand?`<span class="small muted"> · ${esc(pr.brand)}</span>`:""}
      <p class="small muted" style="margin-top:4px">Por 100 g: ${Math.round(pr.kcal)} kcal · ${nf(pr.p,1)} g proteína · ${nf(pr.f,1)} g grasa · ${nf(pr.c,1)} g hidratos</p></div>
      <label class="field"><span>¿Cuántos gramos te has comido?</span><input class="inp num big-inp" type="text" inputmode="decimal" id="scan_g" value="${g}" data-c="scanG"></label>
      ${pr.serv?`<button class="btn sm" data-a="scanServ" style="align-self:flex-start">Una ración del paquete: ${pr.serv} g</button>`:""}
      <div class="grid3"><div><span class="lbl">kcal</span><div class="v2" id="scan_k">${k(pr.kcal)}</div></div><div><span class="lbl">Proteína</span><div class="v2" id="scan_p">${k(pr.p)} g</div></div><div><span class="lbl">Hidratos</span><div class="v2" id="scan_c">${k(pr.c)} g</div></div></div>
      ${st.mi!=null?`<button class="btn pri wide" data-a="scanUse">Apuntarlo en esta comida</button>`:""}
      <button class="btn ghost wide" data-a="scanAgain">Escanear otro</button>
      <p class="small muted">Datos de Open Food Facts, una base de datos abierta. Revisa que el producto coincide.</p></div>`;
  }
  return `${head}<div class="stack">
    <p class="small muted">Apunta la cámara al código de barras del envase. Si no lo lee, escribe los números de debajo.</p>
    ${st.noCam?"":`<div style="position:relative;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:4/3"><video id="scan_v" playsinline muted style="width:100%;height:100%;object-fit:cover"></video>
      <div style="position:absolute;left:12%;right:12%;top:45%;height:2px;background:#4ade80;box-shadow:0 0 8px #4ade80"></div></div>`}
    ${st.err?`<div class="alert warn"><span class="dot"></span><div>${esc(st.err)}</div></div>`:""}
    ${st.busy?`<p class="small">Buscando el producto…</p>`:""}
    <form class="row" data-s="scanCode" style="gap:8px"><input class="inp num" style="flex:1" type="text" inputmode="numeric" name="c" id="scan_c_in" placeholder="Números del código"><button class="btn">Buscar</button></form>
  </div>`;
}
async function scanLookup(code){
  const c=String(code).replace(/\D/g,"");if(c.length<6){UI.scan={...UI.scan,err:"Ese código es demasiado corto."};render();return;}
  scanStop();UI.scan={...UI.scan,busy:true,err:null};render();
  try{
    const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+c+".json?fields=product_name,product_name_es,brands,nutriments,serving_quantity");
    const j=await r.json();
    const n=j&&j.product&&j.product.nutriments;
    if(!j||j.status!==1||!n)throw new Error("Producto no encontrado. Prueba a escribir el código o apúntalo a mano.");
    let kcal=n["energy-kcal_100g"];if(kcal==null&&n["energy_100g"]!=null)kcal=n["energy_100g"]/4.184;
    if(kcal==null)throw new Error("El producto no tiene calorías en la base de datos. Apúntalo a mano.");
    const pr={code:c,name:j.product.product_name_es||j.product.product_name||"Producto "+c,brand:(j.product.brands||"").split(",")[0].trim(),
      kcal:+kcal,p:+(n.proteins_100g||0),f:+(n.fat_100g||0),c:+(n.carbohydrates_100g||0),serv:Math.round(+j.product.serving_quantity||0)||null};
    pr.g0=pr.serv||100;
    UI.scan={...UI.scan,busy:false,prod:pr,g:pr.g0};
  }catch(e){UI.scan={...UI.scan,busy:false,err:e instanceof TypeError||!e.message?"Sin conexión o sin respuesta de la base de datos. Prueba otra vez.":e.message};}
  render();
}
async function scanStart(){
  const v=document.getElementById("scan_v");if(!v||_zxReader)return;
  try{
    const Z=await zxing();
    const hints=new Map();hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);
    _zxReader=new Z.BrowserMultiFormatReader(hints,300);_zxVideo=v;
    await _zxReader.decodeFromConstraints({video:{facingMode:"environment"}},v,(res)=>{if(res&&_zxReader){const c=res.getText();scanLookup(c);}});
  }catch(e){scanStop();const m=String(e&&(e.name+" "+e.message)||"");
    UI.scan={...UI.scan,noCam:true,err:/Permission|NotAllowed/i.test(m)?"Sin permiso para la cámara. Escribe los números del código.":/NotFound|device not found|Overconstrained/i.test(m)?"No encuentro la cámara. Escribe los números del código.":/cargar el escáner/.test(m)?e.message:"No se puede usar la cámara aquí. Escribe los números del código."};render();}
}
function scanUpd(){
  const st=UI.scan;if(!st||!st.prod)return;const g=parseFloat(String((document.getElementById("scan_g")||{}).value||"").replace(",","."))||0;st.g=g;
  const k=x=>Math.round((x||0)*g/100);
  const set=(id,t)=>{const el=document.getElementById(id);if(el)el.textContent=t;};
  set("scan_k",k(st.prod.kcal));set("scan_p",k(st.prod.p)+" g");set("scan_c",k(st.prod.c)+" g");
}
const _sheetFueraR=sheetFuera;
sheetFuera=function(mi){
  return _sheetFueraR(mi).replace('<div class="items">',`<button class="btn wide" style="margin-bottom:12px" data-a="scanOpen" data-m="${mi}">Escanear código de barras</button><div class="items">`);
};
Object.assign(A,{
  scanOpen:el=>{UI.scan={mi:el.dataset.m!=null?+el.dataset.m:null};UI.sheet=sheetScan;render();setTimeout(scanStart,60);},
  scanClose:()=>{scanStop();UI.scan=null;UI.sheet=null;render();},
  scanAgain:()=>{const nc=(UI.scan||{}).noCam;UI.scan={mi:(UI.scan||{}).mi,noCam:nc};render();if(!nc)setTimeout(scanStart,60);},
  scanServ:()=>{const st=UI.scan;if(st&&st.prod&&st.prod.serv){st.g=st.prod.serv;render();}},
  scanUse:()=>{const st=UI.scan;if(!st||!st.prod)return;scanUpd();const g=st.g;if(!(g>0&&g<=3000)){toast("Pon los gramos");return;}
    const kc=Math.round(st.prod.kcal*g/100);if(kc<1){toast("Ese producto apenas tiene calorías");return;}
    const mi=st.mi;scanStop();UI.scan=null;UI.sheet=null;setFuera(mi,`${st.prod.name} (${Math.round(g)} g)`,Math.max(kc,1));}
});
Object.assign(CHG,{scanG:()=>scanUpd()});
document.addEventListener("input",e=>{if(e.target&&e.target.id==="scan_g")scanUpd();});
SUB.scanCode=f=>{const c=(f.querySelector("[name=c]")||{}).value||"";scanLookup(c);};
/* si se cierra la hoja por otro lado, apaga la cámara */
const _renderR2=render;
render=function(){const r=_renderR2.apply(this,arguments);try{const v=document.getElementById("scan_v");if(_zxReader&&(UI.sheet!==sheetScan||v!==_zxVideo))scanStop();else if(UI.sheet===sheetScan&&!(UI.scan||{}).prod&&!(UI.scan||{}).noCam&&!(UI.scan||{}).busy&&!_zxReader&&document.getElementById("scan_v"))setTimeout(scanStart,60);}catch(e){}return r;};

/* ---- 5. Quitar un alimento desde la receta ya hecha ----
   Al tocar un alimento: quitarlo solo de esa comida, o «no me gusta» (se descarta y se sustituye en el resto de la semana). */
const _sheetSwapR=sheetSwap;
sheetSwap=function(p,mi,ii){
  const h=_sheetSwapR(p,mi,ii);
  const box=`<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">
    <button class="btn sm" data-a="itemDrop" data-m="${mi}" data-i="${ii}">Quitar de esta comida</button>
    <button class="btn sm" data-a="itemBan" data-m="${mi}" data-i="${ii}">No me gusta: quitarlo de toda la semana</button></div>
    <p class="small muted" style="margin:-4px 0 10px">O cámbialo por uno de estos:</p>`;
  return h.replace('<p class="small muted" style="margin-bottom:10px">',box+'<p class="small muted" style="margin-bottom:10px">');
};
Object.assign(A,{
  itemDrop:el=>{const p=P();const m=p.menus[UI.menuWeek].days[UI.diaIdx].meals[+el.dataset.m];const ii=+el.dataset.i;
    if(m.items.length<=1){toast("Es lo único de la comida: cámbialo o marca la comida como «Como fuera»");return;}
    const nm=FOOD[m.items[ii].id].name;m.items.splice(ii,1);solveMeal(m.items,m.t);UI.sheet=null;commit();toast(`${nm} quitado. Se ajustan las cantidades del resto.`);},
  itemBan:el=>{const p=P();const menu=p.menus[UI.menuWeek];const id=menu.days[UI.diaIdx].meals[+el.dataset.m].items[+el.dataset.i].id;
    const isCur=UI.menuWeek===weekStart(today());banFood(p,menu,id,isCur?Math.min(UI.diaIdx,(new Date().getDay()+6)%7):0);},
  shopBan:el=>{const p=P();const menu=p.menus[UI.menuWeek];if(!menu)return;const isCur=UI.menuWeek===weekStart(today());
    if(!confirm(`¿Quitar ${FOOD[el.dataset.id].name} del menú y no volver a ponerlo? Se cambia por un equivalente.`))return;
    banFood(p,menu,el.dataset.id,isCur?(new Date().getDay()+6)%7:0);}
});
function banFood(p,menu,id,from){
    const nm=FOOD[id].name;p.prefs=p.prefs||{};p.prefs[id]=-1;let n=0;
    menu.days.forEach((d,di)=>{if(di<from)return;d.meals.forEach(m=>{if(m.fuera)return;
      for(let ii=m.items.length-1;ii>=0;ii--){if(m.items[ii].id!==id)continue;
        const alt=alternatives(p,m,ii).sort((a,b)=>((p.prefs[b.id]===1)-(p.prefs[a.id]===1)))[0];
        if(alt)m.items[ii]={id:alt.id,q:0};else if(m.items.length>1)m.items.splice(ii,1);else continue;
        solveMeal(m.items,m.t);n++;}});});
    /* en la lista de la compra solo se quita su marca; lo que ya habías tachado se queda tachado */
    Object.keys(p.shop||{}).forEach(k=>{if(k.startsWith(UI.menuWeek)&&p.shop[k]){delete p.shop[k][id];delete p.shop[k][id+"#2"];}});
    UI.sheet=null;commit();
    toast(`${nm} descartado${n?`: cambiado en ${n} comida${n>1?"s":""}`:""}. La compra ya está al día.`);
}
