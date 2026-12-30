import {limit} from "../../lib/limit.js";
// Afina: sincronización cifrada entre móviles. El móvil cifra los datos con el código del usuario
// antes de enviarlos (AES-GCM); aquí solo se guarda un bloque ilegible bajo un identificador derivado del código.
// Necesita una vinculación KV llamada "SYNC" en Cloudflare Pages.
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const okId=id=>/^[0-9a-f]{64}$/.test(String(id||""));
function originOK(request){const o=request.headers.get("Origin");if(!o)return true;try{return new URL(o).host===new URL(request.url).host;}catch(e){return false;}}
export async function onRequestGet({request,env}){
  {const lim=await limit(request,[["sget_m",60,60,1],["sget_d",3000,86400,1]]);if(lim)return lim;}
  if(!env||!env.SYNC)return J({error:"no_kv",msg:"La sincronización aún no está activada en el servidor."},503);
  const id=new URL(request.url).searchParams.get("id");if(!okId(id))return J({error:"id"},400);
  const v=await env.SYNC.get("s:"+id);if(!v)return J({error:"not_found"},404);
  return new Response(v,{headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
}
export async function onRequestPut({request,env}){
  /* KV gratis: 1.000 escrituras al día en total. Se deja margen. */
  {const lim=await limit(request,[["sput_m",12,60,1],["sput_d",200,86400,1],["sput_all",900,86400,0]]);if(lim)return lim;}
  if(!env||!env.SYNC)return J({error:"no_kv",msg:"La sincronización aún no está activada en el servidor."},503);
  if(!originOK(request))return J({error:"origin"},403);
  const len=+(request.headers.get("content-length")||0);if(len>3000000)return J({error:"big",msg:"Demasiados datos."},413);
  let b;try{b=await request.json();}catch(e){return J({error:"bad"},400);}
  if(!okId(b.id)||typeof b.data!=="string"||typeof b.iv!=="string"||b.data.length>3000000||b.iv.length>40)return J({error:"bad"},400);
  const t=Math.min(Number(b.t)||Date.now(),Date.now()+60000);
  await env.SYNC.put("s:"+b.id,JSON.stringify({t,iv:b.iv,z:b.z?1:0,data:b.data}));
  return J({ok:true,t});
}
export async function onRequest(){return J({error:"method"},405);}
