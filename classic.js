/* Plan fijo «Classic»: rutina clásica de culturismo de 4 días, casi todo en máquinas y poleas.
   Parte de la rutina que mandó un cliente, corregida: bisagra de cadera en pierna, espalda y pecho equilibrados,
   sin elevación frontal (el hombro delantero ya trabaja en los press) y con abdomen. */
FIXED_PLANS.classic={name:"Classic · 4 días",v:2,mesoLen:6,dias:4,
  sessions:[
    ["Espalda y bíceps",[["jalon",4,1],["remo_polea_baja",4],["remo_maquina",3],["contractora_inversa",3],["curl_inclinado",3],["curl_martillo",2],["curl_polea",2],["elev_piernas_colgado",3]]],
    ["Pecho, hombro y tríceps",[["press_pecho_maquina",4,1],["fondos",3],["cruce_poleas",3],["elev_lat_mancuernas",4],["jalon_triceps_cuerda",3],["ext_triceps_polea_cabeza",3]]],
    ["Pierna",[["hack",4,1],["prensa_inclinada",3],["sentadilla_polea",3],["peso_muerto_rumano",3],["ext_cuadriceps",3],["curl_femoral_tumbado",3],["aductora",2],["gemelo_sentado",4],["crunch_polea",3]]],
    ["Torso",[["press_smith_hombro",3,1],["press_smith_inclinado",3],["contractora",3],["remo_t",3],["elev_lat_polea",3],["jalon_triceps_barra",2],["curl_martillo",2]]]
  ]};
FIXED_WHY.classic=[
  ["Qué es","Rutina clásica de culturismo en 4 días: espalda y bíceps, empuje, pierna y torso. Casi todo en máquinas y poleas, así que es segura y fácil de aprender."],
  ["Qué se ha corregido","Se añade peso muerto rumano para el femoral y el glúteo, que en la original no tenían bisagra de cadera. Baja el remo de un solo día (8 series seguidas era mucho) y sube el pecho. Fuera la elevación frontal: el hombro delantero ya trabaja en todos los press. Se añade abdomen."],
  ["Volumen","Pecho 16 series a la semana, espalda 14 más 3 de hombro posterior, hombro lateral 7, bíceps 9 y tríceps 8 directas (más el trabajo de los press y remos); cuádriceps 13 y femoral 6, más el glúteo del rumano y el hack."],
  ["Intensidad","Deja 1-2 repeticiones en la recámara en casi todas las series; en la última de los aislamientos puedes acercarte al fallo. La app te lo marca serie a serie."],
  ["Progresión","Cada ejercicio tiene su rango. Cuando llegas al tope con buena técnica, sube el peso; si no llegas, mantén e intenta sumar una repetición. La app compara con la sesión anterior y te dice qué hacer."],
  ["Descansos","2-3 minutos en el primer ejercicio de cada día y en el hack; 1,5-2 en el resto de compuestos; 1-1,5 en aislamientos."],
  ["Bloques","6 semanas: 5 de trabajo y 1 de descarga con menos series y lejos del fallo."],
  ["Su límite","La pierna se entrena un día a la semana. Si la pierna es prioridad, mejor un plan de 5 días con dos de pierna."]
];
function classicCard(p){
  const g=G(p);if(!g.setup)return "";if(g.plan&&g.plan.custom==="classic")return "";
  return `<details class="card"><summary><b>Classic</b><span class="small muted"> · rutina clásica de 4 días en máquinas</span></summary><div class="stack" style="margin-top:10px">
    <p class="small">Espalda y bíceps, pecho-hombro-tríceps, pierna y torso. Mantiene la progresión, los descansos y la descarga de la app. Tu plan actual queda en «Planes anteriores».</p>
    <button class="btn sm pri" style="align-self:flex-start" data-a="classicOn">Usar Classic</button></div></details>`;
}
const _gymSimpleCL=gymSimple;
gymSimple=function(p){return _gymSimpleCL(p).replace(/(<button class="btn wide" data-a="gFull" data-v="1">)/,classicCard(p)+"$1");};
A.classicOn=()=>{const p=P();const g=G(p);applyFixedPlan(p,"classic");
  if(g.setup&&(g.setup.dias||[]).length!==4)g.setup.dias=[0,1,3,4];
  commit();toast("Classic activado: lunes, martes, jueves y viernes. Puedes cambiar los días en Ajustes del entreno.");};
/* Classic se respeta tal cual: sin el método 3/7 automático */
const _t37LevelCL=t37Level;
t37Level=function(p){const g=G(p);if(g.plan&&g.plan.custom==="classic")return false;return _t37LevelCL(p);};
