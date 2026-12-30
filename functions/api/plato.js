import {limit} from "../../lib/limit.js";
// Afina: estima las calorías de un plato a partir de una foto con Workers AI (modelos con visión).
// Usa la misma vinculación Workers AI "AI" que el asistente.
const MODELS=["@cf/google/gemma-4-26b-a4b-it","@cf/meta/llama-4-scout-17b-16e-instruct","@cf/meta/llama-3.2-11b-vision-instruct"];
const PROMPT=`Eres nutricionista. Mira la foto de este plato de comida y estima qué hay y cuánto.
Responde SOLO con un objeto JSON, sin texto alrededor, con este formato:
{"plato":"nombre corto en español","items":[{"n":"alimento en español","g":gramos_estimados,"kcal":kcal,"p":proteina_g,"f":grasa_g,"c":hidratos_g}],"kcal":kcal_totales,"confianza":"baja|media|alta","nota":"una frase con lo más dudoso (aceite, salsas, tamaño)"}
Reglas: gramos de alimento ya cocinado tal como se ve en el plato. Cuenta el aceite y las salsas que se intuyan. Si no es comida, devuelve {"error":"no_comida"}. Números enteros.`;
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
function textOf(r){if(!r)return "";if(typeof r==="string")return r;if(typeof r.response==="string")return r.response;if(r.response&&typeof r.response==="object")return JSON.stringify(r.response);
  const c=r.choices&&r.choices[0];if(c){if(c.message&&typeof c.message.content==="string")return c.message.content;if(typeof c.text==="string")return c.text;}
  if(r.result)return textOf(r.result);return "";}
function parse(t){
  const s=String(t||"");const a=s.indexOf("{"),b=s.lastIndexOf("}");if(a<0||b<=a)return null;
  try{return JSON.parse(s.slice(a,b+1));}catch(e){return null;}
}
const num=(x,max)=>{const n=Math.round(Number(x));return isFinite(n)&&n>=0&&n<=max?n:0;};
function clean(o){
  if(!o||typeof o!=="object")return null;
  if(o.error)return {error:String(o.error).slice(0,40)};
  const items=(Array.isArray(o.items)?o.items:[]).slice(0,12).map(i=>({n:String(i&&i.n||"").slice(0,60),g:num(i&&i.g,3000),kcal:num(i&&i.kcal,5000),p:num(i&&i.p,400),f:num(i&&i.f,400),c:num(i&&i.c,800)})).filter(i=>i.n);
  let kcal=num(o.kcal,8000);const sum=items.reduce((a,i)=>a+i.kcal,0);if(!kcal||Math.abs(kcal-sum)>sum*0.25&&sum)kcal=sum;
  if(!kcal&&!items.length)return null;
  return {plato:String(o.plato||"Plato").slice(0,80),items,kcal,confianza:["baja","media","alta"].includes(o.confianza)?o.confianza:"media",nota:String(o.nota||"").slice(0,200)};
}
export async function onRequestPost({request,env}){
  {const lim=await limit(request,[["plato_m",6,60,1],["plato_d",40,86400,1],["ia_d",3000,86400,0]]);if(lim)return lim;}
  if(!env||!env.AI)return J({error:"no_ai",msg:"La IA aún no está activada en el servidor."},503);
  const host=new URL(request.url).host;const origin=request.headers.get("Origin");
  if(origin){try{if(new URL(origin).host!==host)return J({error:"origin"},403);}catch(e){return J({error:"origin"},403);}}
  let b;try{b=await request.json();}catch(e){return J({error:"bad"},400);}
  const img=String(b&&b.img||"");
  if(!/^data:image\/(jpeg|png|webp);base64,/.test(img))return J({error:"img"},400);
  if(img.length>1400000)return J({error:"big",msg:"La foto es demasiado grande."},413);
  const extra=String(b.nota||"").slice(0,200).trim();
  const text=PROMPT+(extra?`\nEl usuario añade: ${extra}`:"");
  let last="";
  for(const m of MODELS){
    try{
      let r;
      if(m.includes("llama-3.2-11b-vision")){
        const bytes=[...Uint8Array.from(atob(img.split(",")[1]),c=>c.charCodeAt(0))];
        try{r=await env.AI.run(m,{prompt:text,image:bytes,max_tokens:700});}
        catch(e){if(/agree/i.test(String(e&&e.message||e))){await env.AI.run(m,{prompt:"agree"});r=await env.AI.run(m,{prompt:text,image:bytes,max_tokens:700});}else throw e;}
      }else{
        r=await env.AI.run(m,{messages:[{role:"user",content:[{type:"text",text},{type:"image_url",image_url:{url:img}}]}],max_tokens:700,temperature:0.2});
      }
      const o=clean(parse(textOf(r)));
      if(o)return J({...o,m});
      last="sin json";
    }catch(e){last=String(e&&e.message||e).slice(0,200);}
  }
  return J({error:"ai",msg:"No he podido analizar la foto ahora. Prueba en un rato o apunta las calorías a mano.",d:last},502);
}
export async function onRequest({request}){if(request.method==="POST")return J({error:"method"},405);return J({ok:true,info:"Afina plato"});}
