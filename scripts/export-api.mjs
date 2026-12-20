// Saves every answer the site's pages ask /api for as a file, so the site can be hosted from files with no database
// (the "saved answers" way of hosting; nothing here changes how the site runs today).
//   npm start                                   (in another window, so the local server is up)
//   npm run api:export                          writes .local/api-saved/ and prints the sizes
//   npm run api:export -- --out public/api-saved --base http://127.0.0.1:8787
// Files: cards.json, superpacs.json, ticker.json, finance-overview.json, bills.json, profile/<id>.json, consistency/<id>.json
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const WHOLE=['status','cards','superpacs','ticker','finance-overview','bills'],PER_PERSON=['profile','consistency'];
export async function peopleIds(read){
  const ids=new Set();
  const r=await read('public/research.json');for(const p of [...(r.members||[]),...(r.cands||[])])if(p.id)ids.add(p.id);
  for(const [f,k] of [['public/senate.json','senators'],['public/house.json','members'],['public/members-elect.json','members']]){try{const j=await read(f);for(const p of j[k]||[])if(p.id)ids.add(p.id);}catch{}}
  return [...ids].sort();
}
// get(url) -> {ok,status,text}. Returns a report; a missing answer is listed, never written as an empty file.
export async function exportApi({base,ids,out,get,concurrency=4}){
  const files=[],missing=[];
  const jobs=[...WHOLE.map(n=>({n,url:`${base}/api/${n}`,file:`${n}.json`})),...ids.flatMap(id=>PER_PERSON.map(n=>({n,url:`${base}/api/${n}?id=${encodeURIComponent(id)}`,file:`${n}/${id}.json`})))];
  let i=0;
  const run=async()=>{while(i<jobs.length){const j=jobs[i++];let r;try{r=await get(j.url);}catch(e){r={ok:false,status:String(e.message||e)};}
    if(!r.ok){missing.push({...j,status:r.status});continue;}
    try{JSON.parse(r.text);}catch{missing.push({...j,status:'not JSON'});continue;}
    const f=path.join(out,j.file);await fs.mkdir(path.dirname(f),{recursive:true});await fs.writeFile(f,r.text);
    files.push({kind:j.n,file:j.file,bytes:Buffer.byteLength(r.text),gz:zlib.gzipSync(r.text).length});}};
  await Promise.all(Array.from({length:concurrency},run));
  return {files,missing};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>=0?process.argv[i+1]:d;};
  const base=arg('--base','http://127.0.0.1:8787'),out=path.resolve(root,arg('--out','.local/api-saved'));
  const ids=await peopleIds(async f=>JSON.parse(await fs.readFile(path.join(root,f),'utf8')));
  const get=async u=>{const r=await fetch(u,{headers:{Accept:'application/json'}});return {ok:r.ok,status:r.status,text:await r.text()};};
  try{await get(`${base}/api/ticker`);}catch{console.error(`Nothing answers at ${base}. Start the site with npm start in another window first.`);process.exit(1);}
  const {files,missing}=await exportApi({base,ids,out,get});
  const mb=n=>(n/1e6).toFixed(1)+' MB',sum=k=>files.filter(f=>!k||f.kind===k).reduce((t,f)=>t+f.bytes,0),gz=files.reduce((t,f)=>t+f.gz,0);
  console.log(`${ids.length} people. Saved ${files.length} files (${mb(sum())}, ${mb(gz)} compressed) to ${path.relative(root,out)||out}`);
  for(const k of [...WHOLE,...PER_PERSON]){const f=files.filter(x=>x.kind===k);if(f.length)console.log(`  ${k.padEnd(17)} ${String(f.length).padStart(4)} files  ${mb(sum(k)).padStart(8)}  largest ${Math.max(...f.map(x=>x.bytes)).toLocaleString()} bytes`);}
  console.log('Largest files:',files.sort((a,b)=>b.bytes-a.bytes).slice(0,5).map(f=>`${f.file} ${mb(f.bytes)}`).join(', '));
  if(missing.length){console.log(`${missing.length} answers were not saved (listed in ${path.relative(root,out)}/missing.json):`,missing.slice(0,5).map(m=>`${m.file} (${m.status})`).join(', '),missing.length>5?'…':'');await fs.writeFile(path.join(out,'missing.json'),JSON.stringify(missing,null,1));}
}
