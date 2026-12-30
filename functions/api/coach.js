import {limit} from "../../lib/limit.js";
// Asistente de Afina: Cloudflare Pages Function que llama a Workers AI.
// Necesita una vinculación Workers AI llamada "AI" en el proyecto de Pages.
const MODELS=["@cf/google/gemma-4-26b-a4b-it","@cf/mistralai/mistral-small-3.1-24b-instruct","@cf/zai-org/glm-4.7-flash","@cf/meta/llama-3.3-70b-instruct-fp8-fast","@cf/meta/llama-3.1-8b-instruct-fp8"];
const SYSTEM=`Eres el asistente de entrenamiento de Afina, una app de gimnasio, running y hábitos. Respondes siempre en español de España, con frases claras, directas y cercanas, sin jerga innecesaria. Máximo unas 180 palabras salvo que te pidan más. Usa listas cortas solo si ayudan.
Reglas:
- Basa tus respuestas en el contexto del usuario que te paso (su plan, su nivel, sus molestias, sus últimas sesiones). Si falta un dato, dilo y da una pauta general.
- Cuando propongas cambiar un ejercicio, elige solo entre los ejercicios de la lista que te paso y di el nombre exacto.
- No inventes cifras de récords ni datos que no estén en el contexto.
- No eres médico ni fisioterapeuta. Ante dolor agudo, dolor que no cede, mareo, dolor en el pecho, hormigueo o cualquier síntoma preocupante, di que pare y consulte con un profesional sanitario. No diagnostiques.
- No des dietas extremas ni consejos de pérdida de peso agresiva. Nada de fármacos ni suplementos más allá de proteína, creatina o cafeína, y siempre con prudencia.
- Si la pregunta no tiene que ver con entrenamiento, salud general, descanso o alimentación, di amablemente que solo ayudas con eso.`;
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const cut=(s,n)=>String(s==null?"":s).slice(0,n);
function textOf(r){if(!r)return "";if(typeof r==="string")return r;if(typeof r.response==="string")return r.response;
  const c=r.choices&&r.choices[0];if(c){if(c.message&&typeof c.message.content==="string")return c.message.content;if(typeof c.text==="string")return c.text;}
  if(r.result)return textOf(r.result);return "";}
export async function onRequestPost({request,env}){
  {const lim=await limit(request,[["coach_m",12,60,1],["coach_d",150,86400,1],["ia_d",3000,86400,0]]);if(lim)return lim;}
  if(!env||!env.AI)return J({error:"no_ai",msg:"El asistente aún no está activado en el servidor."},503);
  const host=new URL(request.url).host;const origin=request.headers.get("Origin");
  if(origin){try{if(new URL(origin).host!==host)return J({error:"origin"},403);}catch(e){return J({error:"origin"},403);}}
  let b;try{b=await request.json();}catch(e){return J({error:"bad"},400);}
  const q=cut(b&&b.q,800).trim();if(!q)return J({error:"empty"},400);
  const ctx=cut(b.ctx,4500);const hist=Array.isArray(b.h)?b.h.slice(-6):[];
  const messages=[{role:"system",content:SYSTEM+"\n\nContexto del usuario:\n"+ctx}];
  hist.forEach(m=>{if(m&&(m.r==="u"||m.r==="a"))messages.push({role:m.r==="u"?"user":"assistant",content:cut(m.t,900)});});
  messages.push({role:"user",content:q});
  let last="";
  for(const m of MODELS){
    try{const r=await env.AI.run(m,{messages,max_tokens:600,temperature:0.4});const t=textOf(r).trim();if(t)return J({a:t,m});last="vacía";}
    catch(e){last=String(e&&e.message||e).slice(0,200);}
  }
  return J({error:"ai",msg:"El asistente no ha podido responder ahora. Prueba en un rato.",d:last},502);
}
export async function onRequest({request}){if(request.method==="POST")return J({error:"method"},405);return J({ok:true,info:"Afina coach"});}
