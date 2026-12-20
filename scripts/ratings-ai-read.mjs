// Option B for the groups whose scorecard is a real picture (or a PDF with no readable text): the OpenAI model reads the file
// saved by `npm run ratings:pictures`, twice, in separate requests. Only the rows both reads agree on are kept; every row they
// disagree on is listed and left out. Nothing here changes the site: it writes .local/ratings-pulled/<group>.json with
// source:"image" and confirmed:false, so `npm run ratings:import` refuses it until the owner has looked and set confirmed:true.
//   npm run ratings:ai -- --only defenders        (needs OPENAI_API_KEY in .dev.vars; never written to a file)
// The endpoint, model and auth come from data/consistency/openai-responses.json (the repo's reviewed OpenAI setup). Whether that
// model reads pictures is not verified; a model that refuses a file gives an error here, never made-up rows.
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {PROBED} from './collect-ratings.mjs';
import {PDF_READERS} from './ratings-pdf.mjs';

const root=new URL('../',import.meta.url);
const CHUNKS=[['Alabama','Georgia'],['Hawaii','Maryland'],['Massachusetts','New Hampshire'],['New Jersey','Pennsylvania'],['Rhode Island','Wyoming (and any territories)']];
const SCHEMA={type:'object',additionalProperties:false,required:['rows'],properties:{rows:{type:'array',items:{type:'object',additionalProperties:false,
  required:['name','state','chamber','district','party','score','grade'],
  properties:{name:{type:'string'},state:{type:'string',description:'two-letter code'},chamber:{type:'string',enum:['S','H']},
    district:{type:['integer','null']},party:{type:['string','null']},score:{type:['number','null']},grade:{type:['string','null']}}}}}};
export const cfgFile=new URL('data/consistency/openai-responses.json',root);
// One request body: the file, a fixed instruction, and the slice of states to read.
export function buildRequest(cfg,{kind,b64,org,from,to}){
  const file=kind==='pdf'?{type:'input_file',filename:'scorecard.pdf',file_data:`data:application/pdf;base64,${b64}`}:{type:'input_image',image_url:`data:image/png;base64,${b64}`};
  const ask=`This is ${org}'s congressional scorecard. List every member of Congress it shows for the states from ${from} to ${to} (alphabetical by state name). `+
    'Copy exactly what is printed: the name, state (two letters), chamber (S or H), House district if shown, party if shown, and the score (a number) or the letter grade as printed. '+
    'Use null for anything not printed. Do not guess, do not fill in from memory, skip a row you cannot read.';
  return {model:cfg.model,store:false,max_output_tokens:16000,input:[{role:'user',content:[file,{type:'input_text',text:ask}]}],
    text:{format:{type:'json_schema',name:'scorecard_rows',strict:true,schema:SCHEMA}}};
}
export function rowsOf(resp){
  if(resp?.error)throw new Error(resp.error.message||'the model returned an error');
  const t=(resp?.output||[]).flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('');
  if(!t)throw new Error('the model returned no text'+(resp?.incomplete_details?` (${resp.incomplete_details.reason})`:''));
  const j=JSON.parse(t);if(!Array.isArray(j.rows))throw new Error('the answer had no rows list');return j.rows;
}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim();
const keyOf=r=>`${r.chamber}|${String(r.state||'').toUpperCase()}|${r.chamber==='H'?(r.district??''):''}|${norm(r.name)}`;
const valOf=r=>r.score!=null?`s${r.score}`:r.grade?`g${String(r.grade).trim().toUpperCase()}`:'';
// Rows both reads gave with the same value; everything else is a disagreement (different value, or only one read had it).
export function agree(a,b){
  const mb=new Map(b.map(r=>[keyOf(r),r])),keep=[],differ=[];
  for(const r of a){const o=mb.get(keyOf(r));
    if(o&&valOf(o)&&valOf(o)===valOf(r)){keep.push(r);mb.delete(keyOf(r));}
    else{differ.push({read1:r,read2:o||null});mb.delete(keyOf(r));}}
  for(const o of mb.values())differ.push({read1:null,read2:o});
  return {keep,differ};
}
export async function readTwice({cfg,key,kind,b64,org,fetchFn=fetch,apiKey}){
  const call=async(from,to)=>{
    const res=await fetchFn(cfg.endpoint,{method:'POST',headers:{'Content-Type':'application/json',[cfg.auth_header]:cfg.auth_prefix+apiKey},body:JSON.stringify(buildRequest(cfg,{kind,b64,org,from,to}))});
    const body=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(`OpenAI answered HTTP ${res.status}: ${body?.error?.message||'no reason given'}`);
    return rowsOf(body);};
  const r1=[],r2=[];
  for(const [from,to] of CHUNKS){r1.push(...await call(from,to));r2.push(...await call(from,to));}
  return {...agree(r1,r2),read1:r1.length,read2:r2.length};
}
async function envKey(){
  if(process.env.OPENAI_API_KEY)return process.env.OPENAI_API_KEY;
  const t=await fs.readFile(new URL('.dev.vars',root),'utf8').catch(()=>'');
  return /^OPENAI_API_KEY\s*=\s*"?([^"\n]+)"?/m.exec(t)?.[1]||'';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1]:null;
  const apiKey=await envKey();if(!apiKey){console.log('No OPENAI_API_KEY in .dev.vars, so nothing was read.');process.exit(1);}
  const cfg=JSON.parse(await fs.readFile(cfgFile,'utf8'));
  const queue=JSON.parse(await fs.readFile(new URL('.local/ratings-pictures/queue.json',root),'utf8').catch(()=>'[]'));
  // A file the owner saved by hand (a site that blocks scripts) counts too: .local/ratings-pictures/<group>/<group>.pdf (or .png).
  for(const [key,ext,kind] of Object.keys(PROBED).flatMap(k=>[[k,'pdf','pdf'],[k,'png','image']])){
    const file=`.local/ratings-pictures/${key}/${key}.${ext}`;
    if(!queue.some(q=>q.key===key&&q.file)&&await fs.stat(new URL(file,root)).then(()=>true,()=>false))queue.push({key,org:PROBED[key][0],file,kind,source:PROBED[key][4]});
  }
  for(const q of queue){
    if(!q.file||(only&&q.key!==only)||(!only&&PDF_READERS[q.key]))continue;
    const bytes=await fs.readFile(new URL(q.file,root));
    console.log(`${PROBED[q.key]?.[0]||q.key}: reading twice…`);
    try{
      const r=await readTwice({cfg,key:q.key,kind:q.kind,b64:bytes.toString('base64'),org:q.org,apiKey});
      const pct=r.read1?Math.round(100*r.keep.length/Math.max(r.read1,r.read2)):0;
      console.log(`  read 1: ${r.read1} rows, read 2: ${r.read2} rows, agreed on ${r.keep.length} (${pct}%), ${r.differ.length} left out.`);
      const rows=r.keep.map(x=>({name:x.name,state:x.state,chamber:x.chamber,...(x.district!=null?{district:x.district}:{}),...(x.party?{party:x.party}:{}),...(x.score!=null?{score:x.score}:{grade:x.grade})}));
      await fs.mkdir(new URL('.local/ratings-pulled/',root),{recursive:true});
      await fs.writeFile(new URL(`.local/ratings-pulled/${q.key}.json`,root),JSON.stringify({group:q.key,source:'image',confirmed:false,url:q.source,rows,disagreements:r.differ},null,1)+'\n');
      console.log(`  wrote .local/ratings-pulled/${q.key}.json with confirmed:false. Look at it, then set confirmed:true and run npm run ratings:import.`);
    }catch(e){console.log(`  not read: ${e.message}`);}
  }
}
