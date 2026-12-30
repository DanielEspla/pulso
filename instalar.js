/* Compartir Afina con la guía de instalación (iPhone y Android) y aviso para instalarla */
const INST_URL=()=>location.origin+"/instalar.html";
const isStandalone=()=>{try{return window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;}catch(e){return false;}};
let _instPrompt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();_instPrompt=e;try{render();}catch(_){}});
async function shareText(text,url){
  const full=url?text+"\n"+url:text;
  try{if(navigator.share){await navigator.share({title:"Afina",text,url});return;}}catch(e){if(e&&e.name==="AbortError")return;}
  try{await navigator.clipboard.writeText(full);toast("Copiado: pégalo en WhatsApp");}catch(e){prompt("Copia este mensaje:",full);}
}
Object.assign(A,{
  appShare:()=>shareText("Te paso Afina, la app de entreno y dieta que uso. Es gratis y sin cuentas. Aquí tienes cómo instalarla en el móvil en un minuto (iPhone y Android):",INST_URL()),
  casaInvite:()=>{const p=P();const code=p.casa&&p.casa.code;if(!code)return;
    shareText(`Vamos a comer lo mismo con Afina: mismos platos, cada uno su ración y una sola lista de la compra.\n1) Instala Afina con esta guía.\n2) Dentro: Dieta → Comer en casa → «Unirme a la casa».\n3) Código de la casa: ${code}`,INST_URL());},
  instNow:()=>{if(_instPrompt){_instPrompt.prompt();_instPrompt.userChoice.finally(()=>{_instPrompt=null;render();});}else location.href=INST_URL();},
  instHide:()=>{S.ui=S.ui||{};S.ui.instHide=today();save();render();}
});
function instCard(){
  if(isStandalone())return "";const h=(S.ui||{}).instHide;if(h&&daysBetween(h,today())<14)return "";
  return `<div class="card stack"><span class="lbl">Instala Afina</span><p class="small">Ponla en tu pantalla de inicio: se abre a pantalla completa, como una app, y no la pierdes entre pestañas.</p>
  <div class="row" style="gap:8px"><button class="btn sm pri" data-a="instNow">${_instPrompt?"Instalar ahora":"Ver cómo se hace"}</button><button class="btn sm ghost" data-a="instHide">Ahora no</button></div></div>`;
}
const _viewInicioIN=viewInicio;
viewInicio=function(p){const h=_viewInicioIN(p);const c=instCard();if(!c)return h;const i=h.indexOf('<div class="stack">');return i>=0?h.slice(0,i+19)+c+h.slice(i+19):c+h;};
const _viewMasIN=viewMas;
viewMas=function(){const h=_viewMasIN();
  const box=`<div class="row" style="gap:8px;margin-top:14px"><button class="btn" style="flex:1" data-a="appShare">Compartir Afina</button>${isStandalone()?"":`<button class="btn" style="flex:1" data-a="instNow">Instalar en el móvil</button>`}</div><p class="small muted" style="margin-top:6px">Al compartir se envía el enlace a la guía de instalación para iPhone y Android.</p>`;
  return h.replace(/(<div class="mas")/,box+"$1");};
if(typeof sheetCasa==="function"){const _sheetCasaIN=sheetCasa;sheetCasa=function(){const h=_sheetCasaIN();const p=P();if(!p.casa)return h;
  return h.replace('<button class="btn sm" style="align-self:flex-start" data-a="casaCopy">Copiar código</button>','<div class="row" style="gap:8px"><button class="btn sm pri" data-a="casaInvite">Invitar por WhatsApp</button><button class="btn sm" data-a="casaCopy">Copiar código</button></div>');};}

/* ===== Invitación a la casa con enlace directo =====
   El enlace lleva el código: instalar.html?casa=CODIGO&n=Nombre. Al abrir Afina desde ese enlace (o desde la app instalada
   en Android, que comparte datos con Chrome) la app pide unirse con un toque. En iPhone la app instalada no ve lo que pasó
   en Safari: por eso la guía enseña el código para copiarlo y la app lo pega con un botón. */
const INV_KEY="afina_casa_inv";
(function(){try{const u=new URL(location.href);const c=u.searchParams.get("casa");if(c){localStorage.setItem(INV_KEY,JSON.stringify({code:c,n:u.searchParams.get("n")||"",t:Date.now()}));u.searchParams.delete("casa");u.searchParams.delete("n");history.replaceState(null,"",u.pathname+(u.search||"")+u.hash);}}catch(e){}})();
function invPending(){try{const v=JSON.parse(localStorage.getItem(INV_KEY)||"null");if(v&&Date.now()-v.t<14*864e5)return v;}catch(e){}return null;}
function invClear(){try{localStorage.removeItem(INV_KEY);}catch(e){}}
function invCard(p){const v=invPending();if(!v||!p||(p.casa&&p.casa.code))return "";
  return `<div class="card stack" style="border:1px solid var(--accent)"><span class="lbl acc">Te han invitado</span><p><b>${v.n?esc(v.n)+" te invita a su casa":"Te han invitado a una casa"}</b></p><p class="small">Mismos platos que los demás, tu propia ración y una sola lista de la compra. Tu peso y tu entreno siguen siendo solo tuyos.</p>
  <div class="row" style="gap:8px"><button class="btn sm pri" data-a="invJoin">Unirme</button><button class="btn sm ghost" data-a="invNo">Ahora no</button></div></div>`;}
async function casaJoinCode(code){const f=document.createElement("form");f.innerHTML=`<input name="code" value="${esc(code)}">`;await SUB.casaJoin(f);}
Object.assign(A,{
  invJoin:async()=>{const v=invPending();if(!v)return;await casaJoinCode(v.code);if(P().casa)invClear();render();},
  invNo:()=>{invClear();render();},
  casaPaste:async()=>{try{const t=await navigator.clipboard.readText();const m=String(t||"").toUpperCase().match(/[A-Z0-9]{4}-?[A-Z0-9]{4}-?[A-Z0-9]{4}/);
    if(!m){toast("No encuentro un código en lo que has copiado");return;}const i=document.querySelector("form[data-s=casaJoin] [name=code]");if(i)i.value=m[0];toast("Código pegado. Pulsa «Unirme a la casa».");}
    catch(e){toast("No puedo leer el portapapeles: mantén pulsado el recuadro y elige Pegar");}}
});
/* La invitación lleva el enlace con el código */
A.casaInvite=()=>{const p=P();const code=p.casa&&p.casa.code;if(!code)return;
  const url=`${location.origin}/instalar.html?casa=${encodeURIComponent(code)}&n=${encodeURIComponent(casaPname(p))}`;
  shareText(`${casaPname(p)} te invita a comer lo mismo con Afina: mismos platos, cada uno su ración y una sola lista de la compra. Abre el enlace, instala la app y únete a la casa. Si te pide el código: ${code}`,url);};
const _viewInicioINV=viewInicio;
viewInicio=function(p){const h=_viewInicioINV(p);const c=invCard(p);if(!c)return h;const i=h.indexOf('<div class="stack">');return i>=0?h.slice(0,i+19)+c+h.slice(i+19):c+h;};
const _viewDietaINV=viewDieta;
viewDieta=function(p){const h=_viewDietaINV(p);const c=invCard(p);if(!c)return h;const i=h.indexOf('<div class="stack">');return i>=0?h.slice(0,i+19)+c+h.slice(i+19):c+h;};
const _sheetCasaINV=sheetCasa;
sheetCasa=function(){const h=_sheetCasaINV();
  return h.replace('<button class="btn wide">Unirme a la casa</button>','<div class="row" style="gap:8px"><button type="button" class="btn" style="flex:1" data-a="casaPaste">Pegar código</button><button class="btn pri" style="flex:1">Unirme a la casa</button></div>');};
