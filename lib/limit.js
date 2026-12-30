// Afina: límites de uso para las funciones del servidor.
// Cuenta peticiones por IP y en total con la caché de Cloudflare (no gasta escrituras de KV ni cuesta dinero).
// Es aproximado (cada centro de datos cuenta por su lado), suficiente para frenar abusos y no agotar la cuota gratis.
const mem=new Map();
async function bump(name,win,ttl){
  const key="https://limite.afina.local/"+name+"/"+win;
  let n=mem.get(key)||0;
  try{const c=caches.default;const r=await c.match(key);if(r){const v=parseInt(await r.text(),10);if(v>n)n=v;}
    n++;mem.set(key,n);if(mem.size>5000)mem.clear();
    await c.put(key,new Response(String(n),{headers:{"Cache-Control":"max-age="+ttl}}));}
  catch(e){n++;mem.set(key,n);}
  return n;
}
/* rules: [[nombre, máximo, segundos de la ventana, porIP]] */
export async function limit(request,rules){
  const ip=request.headers.get("CF-Connecting-IP")||request.headers.get("x-forwarded-for")||"0";
  const now=Math.floor(Date.now()/1000);
  for(const [name,max,secs,perIp] of rules){
    const win=Math.floor(now/secs);const n=await bump(name+(perIp?":"+ip:""),win,secs+60);
    if(n>max){
      const wait=secs-(now%secs);
      return new Response(JSON.stringify({error:"limit",msg:perIp?(secs>=3600?"Has llegado al máximo de hoy. Vuelve a probar mañana.":"Demasiadas peticiones seguidas. Espera un minuto y vuelve a probar."):"El servicio está muy solicitado hoy. Vuelve a probar más tarde."}),
        {status:429,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","Retry-After":String(Math.min(wait,3600))}});
    }
  }
  return null;
}
