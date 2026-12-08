/* ===== Red de seguridad: si algo falla, la app se recupera sola y guarda un informe ===== */
const ERR_KEY="afina_err";
function errList(){try{return JSON.parse(localStorage.getItem(ERR_KEY)||"[]");}catch(e){return [];}}
function errLog(e,where){
  try{const l=errList();const msg=String(e&&(e.message||e.reason&&e.reason.message||e.reason)||e).slice(0,200);
    const st=String(e&&(e.stack||e.error&&e.error.stack||e.reason&&e.reason.stack)||"").split("\n").slice(0,3).join(" | ").slice(0,300);
    l.push({t:new Date().toISOString().slice(0,19),w:where||"",m:msg,s:st,v:UI.view||"",pg:UI.pg&&UI.pg.screen||"",dr:!!(P()&&G(P()).draft),ver:window.AFINA_V||""});
    localStorage.setItem(ERR_KEY,JSON.stringify(l.slice(-25)));}catch(x){}
}
let _recovering=false;
function recoverUI(e,where){
  errLog(e,where);if(_recovering)return;_recovering=true;
  try{UI.sheet=null;UI.confirm=null;UI.tg=null;UI.lgNew=null;UI.lgShow=null;if(UI.wod&&UI.wod.step==="setup")UI.wod=null;}catch(x){}
  try{_renderSafe();toast("Algo ha fallado, pero lo he recuperado. Tus datos están bien.");}catch(x){}
  setTimeout(()=>{_recovering=false;},500);
}
const _renderOrig=render;
function _renderSafe(){try{_renderOrig();}catch(e){errLog(e,"render");try{UI.sheet=null;UI.confirm=null;UI.tg=null;UI.pg=null;UI.gsum=null;_renderOrig();}catch(e2){errLog(e2,"render2");
  const root=document.getElementById("app");if(root)root.innerHTML=`<main class="main"><div class="card stack" style="margin-top:40px"><h2>Algo ha fallado</h2><p>Tus datos están guardados. Pulsa para volver a cargar la app.</p><button class="btn pri wide" onclick="location.reload()">Volver a cargar</button></div></main>`;}}}
render=function(){_renderSafe();try{document.documentElement.classList.toggle("sheet-open",!!UI.sheet);}catch(e){}};
window.addEventListener("error",e=>{if(!e||!e.message||/Script error/i.test(e.message))return;recoverUI(e.error||e,"error");});
window.addEventListener("unhandledrejection",e=>{recoverUI(e,"promise");});
/* informe para enviar si algo vuelve a pasar */
const _displayCardErr=displayCard;
displayCard=function(){const l=errList();return _displayCardErr()+(l.length?`<div class="card stack" style="margin-top:12px"><span class="lbl">Informe de fallos</span><p class="small muted">La app ha registrado ${l.length} ${l.length===1?"fallo":"fallos"}. Si notaste algo raro, envíalo para poder corregirlo. No incluye tus datos de entreno.</p><div class="row" style="gap:8px"><button class="btn sm pri" data-a="errSend">Enviar informe</button><button class="btn sm ghost" data-a="errClear">Borrar</button></div></div>`:"");};
A.errSend=()=>{const txt="Informe de fallos de Afina\n"+errList().map(x=>`${x.t} [${x.ver}] ${x.w} vista=${x.v}/${x.pg} entrenando=${x.dr}\n  ${x.m}\n  ${x.s}`).join("\n");
  if(navigator.share)navigator.share({title:"Informe de fallos de Afina",text:txt}).catch(()=>{});else{try{navigator.clipboard.writeText(txt);toast("Informe copiado");}catch(e){}}};
A.errClear=()=>{localStorage.removeItem(ERR_KEY);render();};
/* iPhone: con el teclado abierto se oculta la barra de abajo (si no, se queda flotando sobre las casillas);
   al cerrarlo, un pequeño desplazamiento obliga al iPhone a recolocar la pantalla */
(function(){
  const isField=t=>t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!/^(checkbox|radio|file|button|submit)$/i.test(t.type||"");
  const root=document.documentElement;let closeT=null;
  const nudge=()=>{try{const y=window.scrollY;window.scrollTo(window.scrollX,y+1);window.scrollTo(window.scrollX,y);}catch(x){}};
  const setKb=on=>{if(on){clearTimeout(closeT);root.classList.add("kb");}else{clearTimeout(closeT);closeT=setTimeout(()=>{if(isField(document.activeElement))return;root.classList.remove("kb");nudge();setTimeout(nudge,250);},120);}};
  document.addEventListener("focusin",e=>{if(isField(e.target))setKb(true);});
  document.addEventListener("focusout",e=>{if(isField(e.target))setKb(false);});
  const vv=window.visualViewport;if(vv){let last=vv.height;vv.addEventListener("resize",()=>{const h=vv.height;if(h>last+120&&!isField(document.activeElement)){root.classList.remove("kb");nudge();}last=h;});}
  window.addEventListener("pageshow",()=>{root.classList.remove("kb");document.body.style.transform="";nudge();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){root.classList.remove("kb");document.body.style.transform="";nudge();}});
})();

/* Sesiones guardadas sin duración (antiguas o importadas de PULSO): se estiman una vez por las series */
try{Object.values(S.profiles||{}).forEach(pr=>{const g=pr.gym;if(!g||!g.log)return;let ch=false;g.log.forEach(l=>{if(!(l.min>=1)){l.min=estMinutes(l.exs);l.est=true;ch=true;}});if(ch)save();});}catch(e){}
function minTxt(l){return (l.est?"~":"")+l.min;}
A.sesMin=el=>{const p=P();const g=G(p);const l=g.log.find(x=>x.id===el.dataset.id);if(!l)return;const v=prompt("¿Cuántos minutos duró la sesión?",String(l.min||""));if(v==null)return;const n=parseInt(String(v).replace(/[^0-9]/g,""),10);if(!(n>0&&n<600)){toast("Pon los minutos, por ejemplo 55");return;}l.min=n;delete l.est;commit();toast("Duración corregida");};

/* iPhone: al tocar peso o repeticiones, se coloca la casilla a la vista UNA vez (sin volver a forzar la posición,
   para poder desplazar la pantalla libremente) y aparece un botón Guardar serie pegado encima del teclado */
function keepInView(el){try{
  const vv=window.visualViewport;const top0=vv?vv.offsetTop:0,h=vv?vv.height:window.innerHeight;
  const rb=document.getElementById("restbar");const head=rb?rb.getBoundingClientRect().bottom+8:12;
  const fr=el.getBoundingClientRect();const visTop=Math.max(top0,head),visBot=top0+h-70;
  let dy=0;if(fr.bottom>visBot)dy=fr.bottom-visBot;else if(fr.top<visTop)dy=fr.top-visTop;
  if(Math.abs(dy)>4)window.scrollBy(0,dy);
}catch(x){}}
const RN_IDS=/^(rn_w|rn_r|rn_t)$/;
function kbSaveBar(){let b=document.getElementById("kbsave");const a=document.activeElement;const on=a&&RN_IDS.test(a.id)&&document.querySelector('[data-a="addSet"]');
  if(!on){if(b)b.style.display="none";return;}
  if(!b){b=document.createElement("div");b.id="kbsave";b.className="kbsave";b.innerHTML='<span class="kbrest" id="kb_rest"></span><button type="button" class="btn pri wide">Guardar serie</button>';document.body.appendChild(b);
    const btn=b.querySelector("button");btn.addEventListener("pointerdown",e=>e.preventDefault());btn.addEventListener("click",()=>{const t=document.querySelector('[data-a="addSet"]');if(t)t.click();});}
  const vv=window.visualViewport;const bottom=vv?window.innerHeight-(vv.offsetTop+vv.height):0;
  b.style.bottom=bottom+"px";b.style.display="block";}
document.addEventListener("focusin",e=>{const t=e.target;if(!t||!RN_IDS.test(t.id))return;setTimeout(()=>{keepInView(t);kbSaveBar();},350);kbSaveBar();});
document.addEventListener("focusout",()=>setTimeout(kbSaveBar,60));
if(window.visualViewport){window.visualViewport.addEventListener("resize",kbSaveBar);window.visualViewport.addEventListener("scroll",kbSaveBar);}

/* con el teclado abierto, el descanso se muestra dentro de la barra de Guardar (arriba se oculta) */
setInterval(()=>{const el=document.getElementById("kb_rest");if(!el)return;const b=document.getElementById("kbsave");if(!b||b.style.display==="none")return;
  const r=UI.rest;const left=r&&r.until?Math.max(0,Math.ceil((r.until-Date.now())/1000)):0;
  el.textContent=left>0?`Descanso ${Math.floor(left/60)}:${pad(left%60)}`:"";el.style.display=left>0?"block":"none";},250);

/* iPhone: si tras cerrar el teclado la pantalla queda desplazada, las barras fijas (abajo y descanso arriba)
   se colocan según lo que de verdad se ve, para que no queden flotando ni fuera de la pantalla */
(function(){const vv=window.visualViewport;if(!vv)return;const root=document.documentElement;
  const upd=()=>{const t=Math.round(vv.offsetTop),b=Math.round(window.innerHeight-(vv.offsetTop+vv.height));
    root.style.setProperty("--vvt",(Math.abs(t)<2?0:t)+"px");root.style.setProperty("--vvb",(Math.abs(b)<2?0:b)+"px");};
  vv.addEventListener("resize",upd);vv.addEventListener("scroll",upd);window.addEventListener("scroll",upd,{passive:true});
  document.addEventListener("focusout",()=>{setTimeout(upd,150);setTimeout(upd,500);});setInterval(upd,1000);upd();})();
