/* Mapa muscular propio: silueta de frente y de espalda con el músculo principal marcado
   y los secundarios más suaves. Se usa en las listas de ejercicios, en la sesión y en la ficha. */
const MM_LIMBS=[[27,42,20,80,11],[20,80,16,112,9],[73,42,80,80,11],[80,80,84,112,9],[43,106,41,150,17],[41,150,40,190,11],[57,106,59,150,17],[59,150,60,190,11]];
const MM_FRONT={
  hombro_ant:'<circle cx="28" cy="42" r="7"/><circle cx="72" cy="42" r="7"/>',
  hombro_lat:'<circle cx="26" cy="43" r="6.5"/><circle cx="74" cy="43" r="6.5"/>',
  pecho:'<path d="M35 45Q47 41 49 46V60Q41 65 33 58Z"/><path d="M65 45Q53 41 51 46V60Q59 65 67 58Z"/>',
  biceps:'<line x1="25.5" y1="51" x2="21.5" y2="74" stroke-width="8"/><line x1="74.5" y1="51" x2="78.5" y2="74" stroke-width="8"/>',
  abdomen:'<rect x="43" y="64" width="14" height="38" rx="5"/>',
  cuadriceps:'<line x1="42.5" y1="114" x2="41.5" y2="144" stroke-width="12"/><line x1="57.5" y1="114" x2="58.5" y2="144" stroke-width="12"/>',
  aductores:'<line x1="47.5" y1="112" x2="46.5" y2="130" stroke-width="4"/><line x1="52.5" y1="112" x2="53.5" y2="130" stroke-width="4"/>',
  trapecio:'<path d="M39 35L45 30V36Z"/><path d="M61 35L55 30V36Z"/>'
};
const MM_BACK={
  trapecio:'<path d="M39 35L50 30L61 35L54 57H46Z"/>',
  espalda_media:'<path d="M44 42H56L57 62H43Z"/>',
  hombro_post:'<circle cx="28" cy="42" r="7"/><circle cx="72" cy="42" r="7"/>',
  hombro_lat:'<circle cx="26" cy="43" r="6.5"/><circle cx="74" cy="43" r="6.5"/>',
  dorsal:'<path d="M33 50L43 60L46 86Q39 83 34 72Z"/><path d="M67 50L57 60L54 86Q61 83 66 72Z"/>',
  triceps:'<line x1="25.5" y1="51" x2="21.5" y2="75" stroke-width="8"/><line x1="74.5" y1="51" x2="78.5" y2="75" stroke-width="8"/>',
  lumbar:'<rect x="44" y="87" width="12" height="17" rx="4"/>',
  gluteo:'<ellipse cx="44" cy="115" rx="8" ry="8"/><ellipse cx="56" cy="115" rx="8" ry="8"/>',
  isquios:'<line x1="42" y1="126" x2="41" y2="147" stroke-width="12"/><line x1="58" y1="126" x2="59" y2="147" stroke-width="12"/>',
  gemelo:'<line x1="40.5" y1="158" x2="40.2" y2="178" stroke-width="9"/><line x1="59.5" y1="158" x2="59.8" y2="178" stroke-width="9"/>'
};
const MM_BACKSET=new Set(["trapecio","espalda_media","hombro_post","dorsal","triceps","lumbar","gluteo","isquios","gemelo"]);
const MM_LEGS=new Set(["cuadriceps","isquios","gluteo","aductores","gemelo"]);
function mmBody(){
  return `<g class="mm-base"><ellipse cx="50" cy="16" rx="9" ry="11"/><rect x="45" y="24" width="10" height="9" rx="3"/>
    <path d="M30 36Q50 30 70 36L74 60Q72 88 66 100V108Q50 114 34 108V100Q28 88 26 60Z"/>
    ${MM_LIMBS.map(([a,b,c,d,w])=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke-width="${w}"/>`).join("")}
    <circle cx="15.5" cy="117" r="4.5"/><circle cx="84.5" cy="117" r="4.5"/></g>`;
}
function mmLayer(map,ms,cls){return ms.map(m=>map[m]||"").filter(Boolean).map(s=>`<g class="${cls}">${s}</g>`).join("");}
function mmView(prim,sec,back){const map=back?MM_BACK:MM_FRONT;return mmBody()+mmLayer(map,sec,"mm-sec")+mmLayer(map,[prim],"mm-pri");}
function mmSec(ex){return (ex.sec||[]).filter(m=>m!==ex.prim&&MUSCLES[m]);}
/* Miniatura redonda: la vista y la zona donde está el músculo principal */
function mmBadge(ex,size){
  const back=MM_BACKSET.has(ex.prim);const legs=MM_LEGS.has(ex.prim);
  const vb=legs?"5 96 90 98":"5 22 90 98";
  return `<svg class="mmb" viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true">${mmView(ex.prim,mmSec(ex),back)}</svg>`;
}
/* Mapa completo: frente y espalda */
function mmFull(ex,h){
  const s=mmSec(ex);
  return `<div class="mmfull"><svg viewBox="0 0 210 200" height="${h}" aria-label="Músculos que trabaja">
    <g>${mmView(ex.prim,s,false)}</g><g transform="translate(110 0)">${mmView(ex.prim,s,true)}</g>
    <text x="50" y="199" text-anchor="middle">Frente</text><text x="160" y="199" text-anchor="middle">Espalda</text></svg>
    <div class="small"><span class="mmdot pri"></span>${esc(MUSCLES[ex.prim]||"")}${s.length?`<br><span class="mmdot sec"></span>${esc(s.map(m=>MUSCLES[m]).join(", "))}`:""}</div></div>`;
}
const _exFigMM=exFig;
exFig=function(id,size){
  const ex=EXM[id];if(!ex||!MUSCLES[ex.prim])return _exFigMM(id,size);
  const s=size||44;
  if(s<=48)return `<span class="mmwrap" style="width:${s}px;height:${s}px">${mmBadge(ex,s)}</span>`;
  return `<span class="mmpair">${_exFigMM(id,Math.round(s*0.8))}<span class="mmwrap" style="width:${s}px;height:${s}px">${mmBadge(ex,s)}</span></span>`;
};
const _sheetFichaMM=sheetFicha;
sheetFicha=function(p,id,slot){
  const h=_sheetFichaMM(p,id,slot);const ex=EXM[id];if(!ex||!MUSCLES[ex.prim])return h;
  return h.replace('<div class="stack">',`<div class="stack">${mmFull(ex,170)}`);
};
(function(){const st=document.createElement("style");st.textContent=`
.mmwrap{flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:#f4f4f2;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
.mmb{display:block}
.mmpair{display:inline-flex;align-items:center;gap:6px;flex:none}
.mm-base{fill:#cfd2d6;stroke:#cfd2d6;stroke-linecap:round}
.mm-base path,.mm-base ellipse,.mm-base rect,.mm-base circle{stroke:none}
.mm-pri{fill:#e8553a;stroke:#e8553a;stroke-linecap:round}
.mm-sec{fill:#f2a48f;stroke:#f2a48f;stroke-linecap:round}
.mm-pri path,.mm-pri circle,.mm-pri ellipse,.mm-pri rect,.mm-sec path,.mm-sec circle,.mm-sec ellipse,.mm-sec rect{stroke:none}
.mmfull{display:flex;align-items:center;gap:14px;background:#f4f4f2;color:#222;border-radius:16px;padding:10px 14px}
.mmfull svg{flex:none}.mmfull text{font-size:10px;fill:#777;font-family:inherit}
.mmdot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px}
.mmdot.pri{background:#e8553a}.mmdot.sec{background:#f2a48f}`;document.head.appendChild(st);})();
