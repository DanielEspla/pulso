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
