// The "saved answers" way of hosting (Dec. 2026): answers every GET /api/... from a file that npm run api:export saved,
// with no database. The files sit beside the site's pages under /_api/ (see scripts/deploy-saved.mjs).
// Anything the saved set does not hold answers 404, the same as the live site does for a person with no profile.
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Cache-Control':'no-store'}});
const WHOLE=new Set(['cards','superpacs','ticker','finance-overview','bills','status']),PER_PERSON=new Set(['profile','consistency']);
const SAFE=/^[A-Za-z0-9_-]{1,80}$/;
// The saved file's path for a request, or null when there is none to serve.
export function savedPath(pathname,id){
  const name=pathname.replace(/^\/api\//,'');
  if(WHOLE.has(name))return `/_api/${name}.json`;
  if(PER_PERSON.has(name)&&id&&SAFE.test(id))return `/_api/${name}/${id}.json`;
  return null;
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
    if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'Read-only'},405);
    const file=savedPath(url.pathname,url.searchParams.get('id'));
    if(!file)return json({error:'Not found'},404);
    const r=await env.ASSETS.fetch(new Request(new URL(file,url),{method:'GET',headers:{'Accept-Encoding':request.headers.get('Accept-Encoding')||''}}));
    if(!r.ok)return json({error:url.pathname==='/api/profile'?'Profile not found':'Not found'},404);
    const out=new Headers(headers);const enc=r.headers.get('Content-Encoding');if(enc)out.set('Content-Encoding',enc);
    return new Response(request.method==='HEAD'?null:r.body,{status:200,headers:out});
  }
};
