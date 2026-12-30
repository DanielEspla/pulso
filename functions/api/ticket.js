import {limit} from "../../lib/limit.js";
// Afina: lee un ticket de supermercado (foto o texto del ticket digital) con Workers AI.
// Usa la misma vinculación Workers AI "AI" que el asistente y la foto del plato.
const VISION=["@cf/google/gemma-4-26b-a4b-it","@cf/meta/llama-4-scout-17b-16e-instruct","@cf/meta/llama-3.2-11b-vision-instruct"];
const TEXT=["@cf/meta/llama-3.3-70b-instruct-fp8-fast","@cf/google/gemma-4-26b-a4b-it","@cf/meta/llama-4-scout-17b-16e-instruct"];
const PROMPT=`Eres un lector de tickets de supermercado españoles. Transcribe el ticket.
Responde SOLO con un objeto JSON, sin texto alrededor, con este formato:
{"tienda":"nombre del supermercado","fecha":"AAAA-MM-DD","total":importe_total,"lineas":[{"t":"texto de la línea tal cual aparece","n":unidades,"kg":peso_en_kg_o_null,"eur":importe_de_la_linea,"g":gramos_del_envase_si_aparecen_o_null,"ud":unidades_del_envase_si_aparecen_o_null,"que":"qué producto es, dicho claro en español"}]}
Reglas:
- Una entrada por producto. Si una línea dice "2 x 1,25" o tiene cantidad 2, pon n=2 y eur el importe total de esa línea.
- Productos a peso ("0,532 kg x 7,50 €/kg"): pon kg=0.532 y eur el importe.
- "g": gramos o mililitros del envase si el texto los dice (p. ej. "450G" -> 450, "1L" -> 1000). "ud": unidades si lo dice (p. ej. "12 HUEVOS" -> 12, "PACK 6" -> 6).
- "que": interpreta las abreviaturas (p. ej. "SALTEAD.VERD.CONG" -> "salteado de verduras congelado").
- No incluyas líneas de total, IVA, tarjeta, cambio, bolsas de plástico ni descuentos sueltos. Si hay un descuento de un producto, réstalo de su importe.
- Números con punto decimal. Si no es un ticket, devuelve {"error":"no_ticket"}.`;
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
function textOf(r){if(!r)return "";if(typeof r==="string")return r;if(typeof r.response==="string")return r.response;if(r.response&&typeof r.response==="object")return JSON.stringify(r.response);
  const c=r.choices&&r.choices[0];if(c){if(c.message&&typeof c.message.content==="string")return c.message.content;if(typeof c.text==="string")return c.text;}
  if(r.result)return textOf(r.result);return "";}
function parse(t){const s=String(t||"");const a=s.indexOf("{"),b=s.lastIndexOf("}");if(a<0||b<=a)return null;try{return JSON.parse(s.slice(a,b+1));}catch(e){return null;}}
const num=(x,max)=>{const n=Number(String(x??"").replace(",","."));return isFinite(n)&&n>0&&n<=max?Math.round(n*1000)/1000:null;};
function clean(o){
  if(!o||typeof o!=="object")return null;
  if(o.error)return {error:String(o.error).slice(0,40)};
  const lineas=(Array.isArray(o.lineas)?o.lineas:[]).slice(0,120).map(l=>({t:String(l&&l.t||"").slice(0,60),n:num(l&&l.n,99)||1,kg:num(l&&l.kg,50),eur:num(l&&l.eur,999),g:num(l&&l.g,20000),ud:num(l&&l.ud,60),que:String(l&&l.que||"").slice(0,60)})).filter(l=>l.t&&l.eur);
  if(!lineas.length)return null;
  const f=String(o.fecha||"");
  return {tienda:String(o.tienda||"").slice(0,40),fecha:/^\d{4}-\d\d-\d\d$/.test(f)?f:null,total:num(o.total,5000),lineas};
}
export async function onRequestPost({request,env}){
  {const lim=await limit(request,[["ticket_m",4,60,1],["ticket_d",25,86400,1],["ia_d",3000,86400,0]]);if(lim)return lim;}
  if(!env||!env.AI)return J({error:"no_ai",msg:"La IA aún no está activada en el servidor."},503);
  const host=new URL(request.url).host;const origin=request.headers.get("Origin");
  if(origin){try{if(new URL(origin).host!==host)return J({error:"origin"},403);}catch(e){return J({error:"origin"},403);}}
  let b;try{b=await request.json();}catch(e){return J({error:"bad"},400);}
  const img=String(b&&b.img||""),txt=String(b&&b.txt||"").slice(0,12000).trim();
  if(!img&&!txt)return J({error:"bad"},400);
  if(img&&!/^data:image\/(jpeg|png|webp);base64,/.test(img))return J({error:"img"},400);
  if(img.length>1400000)return J({error:"big",msg:"La foto es demasiado grande."},413);
  let last="";
  for(const m of (img?VISION:TEXT)){
    try{
      let r;
      if(!img){
        r=await env.AI.run(m,{messages:[{role:"system",content:PROMPT},{role:"user",content:"Ticket:\n"+txt}],max_tokens:3000,temperature:0.1});
      }else if(m.includes("llama-3.2-11b-vision")){
        const bytes=[...Uint8Array.from(atob(img.split(",")[1]),c=>c.charCodeAt(0))];
        try{r=await env.AI.run(m,{prompt:PROMPT,image:bytes,max_tokens:2500});}
        catch(e){if(/agree/i.test(String(e&&e.message||e))){await env.AI.run(m,{prompt:"agree"});r=await env.AI.run(m,{prompt:PROMPT,image:bytes,max_tokens:2500});}else throw e;}
      }else{
        r=await env.AI.run(m,{messages:[{role:"user",content:[{type:"text",text:PROMPT},{type:"image_url",image_url:{url:img}}]}],max_tokens:3000,temperature:0.1});
      }
      const o=clean(parse(textOf(r)));
      if(o&&o.error)return J({error:"no_ticket",msg:"Eso no parece un ticket. Prueba con otra foto."},422);
      if(o)return J({...o,m});
      last="sin json";
    }catch(e){last=String(e&&e.message||e).slice(0,200);}
  }
  return J({error:"ai",msg:"No he podido leer el ticket ahora. Prueba con otra foto, más cerca y con luz, o en un rato.",d:last},502);
}
export async function onRequest({request}){if(request.method==="POST")return J({error:"method"},405);return J({ok:true,info:"Afina ticket"});}
