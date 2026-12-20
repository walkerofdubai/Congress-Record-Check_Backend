// Option A for the groups whose scorecard is a picture (status "image" in scripts/collect-ratings.mjs PROBED): NSSF, Defenders of
// Wildlife, NETWORK and AAUW. This job only fetches each scorecard's file (a PDF or an image) and saves it for a Claude session to
// read, so nothing is typed by hand and nothing is guessed. It reads nothing itself.
//   npm run ratings:pictures
// Saves the files in .local/ratings-pictures/<group>/ and a list of what is waiting in .local/ratings-pictures/queue.json:
//   [{key, org, source, file?, kind:'pdf'|'image'|'page', sha256?, bytes?, fetched, status:'staged'|'unchanged'|'not-a-file'|'failed', why?}]
// A session then reads the file (plugins/ratings-finder, "image" groups), writes .local/ratings-pulled/<group>.json with
// source:"image", and the owner checks it before `npm run ratings:import` keeps it (confirmed:true). Option B (npm run ratings:ai)
// has the OpenAI vision model read the same files and write the same file.
// A page that answers with a web page instead of the file (a bot wall, a moved link) is recorded as "not-a-file", never read.
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {botCheck} from './page-tools.mjs';
import {PROBED} from './collect-ratings.mjs';
import {layoutText,PDF_READERS} from './ratings-pdf.mjs';

const root=new URL('../',import.meta.url);
const UA='Mozilla/5.0 (compatible; CivicTrace/1.0; interest group scorecards)';
export const DIR='.local/ratings-pictures/';
// Where each group's scorecard file is: a direct file address, or a page whose link to the file is found by `find` (an address that
// changes every release, like NSSF's, is never saved).
export const SOURCES={
  nssf:{page:'https://www.nssf.org/articles/nssf-releases-2026-congressional-report-card/',find:/href="([^"]*\/download\/[^"]*wpdmdl=\d+[^"]*)"/i},
  defenders:{url:'https://defenders.org/sites/default/files/2026-03/Conservation-Report-Card-2025.pdf'},
  ncpssm:{url:'https://www.ncpssm.org/wp-content/uploads/2024/10/scorecard-2024-full.pdf'},
  nfib:{url:'https://www.nfib.com/wp-content/uploads/2026/09/HCV-119-Pre-Election-Digital.pdf'},
  network:{url:'https://media.networklobby.org/uploads/2026/01/2025-NETWORK-Voting-Record.pdf'},
};
// What a downloaded file is, by its first bytes: 'pdf', 'image', or 'page' (HTML: a bot wall or a moved link) / 'unknown'.
export function sniff(bytes){
  const b=bytes||[],s=String.fromCharCode(...b.slice(0,8));
  if(s.startsWith('%PDF'))return 'pdf';
  if(b[0]===0x89&&s.slice(1,4)==='PNG')return 'image';
  if(b[0]===0xff&&b[1]===0xd8)return 'image';
  if(s.startsWith('RIFF')&&String.fromCharCode(...b.slice(8,12))==='WEBP')return 'image';
  if(/^\s*(<!doctype|<html|<\?xml)/i.test(String.fromCharCode(...b.slice(0,200))))return 'page';
  return 'unknown';
}
export const extOf={pdf:'pdf',image:'png'};
// The first link on a page that matches a group's `find`, made absolute, with &amp; read as &.
export function findFileLink(html,find,base){
  const m=find.exec(String(html||''));if(!m)return null;
  try{return new URL(m[1].replace(/&amp;/g,'&'),base).href;}catch{return null;}
}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function fetchBytes(url){
  const res=await fetch(url,{headers:{'User-Agent':UA},redirect:'follow',signal:AbortSignal.timeout(120000)});
  const bytes=new Uint8Array(await res.arrayBuffer());
  return {status:res.status,url:res.url,bytes};
}
// One group: find its file, download it, say what it is. fetchFn(url) -> {status,url,bytes}.
export async function stageOne(key,src,{fetchFn=fetchBytes,prev=null,today=new Date()}={}){
  const meta=PROBED[key],org=meta?.[0]||key,fetched=today.toISOString().slice(0,10);
  const rec={key,org,source:src.url||src.page,fetched};
  try{
    let url=src.url;
    if(!url){
      const page=await fetchFn(src.page);
      if(page.status>=400)return {...rec,kind:null,status:'failed',why:`the page answered HTTP ${page.status}`};
      url=findFileLink(new TextDecoder().decode(page.bytes),src.find,page.url||src.page);
      if(!url)return {...rec,kind:null,status:'failed',why:'no link to the scorecard file was found on its page'};
      rec.source=url;
    }
    const got=await fetchFn(url);
    const head=new TextDecoder().decode(got.bytes.slice(0,4000));
    if(botCheck(got.status,got.url||url,head))return {...rec,kind:'page',status:'failed',why:`the site answered with a bot check (HTTP ${got.status}); it is left out, never worked around`};
    if(got.status>=400)return {...rec,kind:null,status:'failed',why:`HTTP ${got.status}`};
    const kind=sniff(got.bytes);
    if(!extOf[kind])return {...rec,kind,status:'not-a-file',why:`the address gave a ${kind==='page'?'web page':'file we can\'t read'}, not the scorecard PDF or picture (moved, or blocked for scripts)`};
    const hash=sha(got.bytes);
    return {...rec,kind,bytes:got.bytes.length,sha256:hash,file:`${DIR}${key}/${key}.${extOf[kind]}`,status:prev?.sha256===hash?'unchanged':'staged',data:got.bytes};
  }catch(e){return {...rec,kind:null,status:'failed',why:e.message};}
}
export const waiting=queue=>queue.filter(q=>q.status==='staged');
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1]:null;
  const qf=new URL(DIR+'queue.json',root);
  const prev=await fs.readFile(qf,'utf8').then(JSON.parse,()=>[]);
  const queue=[];
  for(const [key,src] of Object.entries(SOURCES)){
    if(only&&only!==key)continue;
    process.stdout.write(`${PROBED[key]?.[0]||key}… `);
    const {data,...rec}=await stageOne(key,src,{prev:prev.find(p=>p.key===key)});
    if(data){await fs.mkdir(new URL(`${DIR}${key}/`,root),{recursive:true});await fs.writeFile(new URL(rec.file,root),data);}
    console.log(rec.status==='staged'?`saved ${rec.file} (${rec.kind}, ${Math.round(rec.bytes/1024)} KB)`:rec.status==='unchanged'?'same file as last time':`not saved: ${rec.why}`);
    // Two of the four PDFs have real text that `pdftotext -layout` reads; the rows go to a pulled file for ratings:import.
    const pr=PDF_READERS[key];
    if(data&&pr&&rec.kind==='pdf'){
      const text=await layoutText(new URL(rec.file,root).pathname);
      if(!text)console.log('  (pdftotext is not installed, so its text was not read: brew install poppler)');
      else{const {rows,skipped,note}=pr.parse(text,{year:pr.year});
        if(rows.length){await fs.mkdir(new URL('.local/ratings-pulled/',root),{recursive:true});
          await fs.writeFile(new URL(`.local/ratings-pulled/${key}.json`,root),JSON.stringify({group:key,year:pr.year,source:'pdf',url:pr.source,rows},null,1)+'\n');
          console.log(`  read ${rows.length} rows from its text${note?` (${note})`:''}: .local/ratings-pulled/${key}.json, ready for npm run ratings:import`);rec.read=rows.length;}
        else console.log('  its text gave no rows');}
    }
    queue.push(rec);
    await new Promise(r=>setTimeout(r,2000));
  }
  const keep=prev.filter(p=>!queue.some(q=>q.key===p.key));
  await fs.mkdir(new URL(DIR,root),{recursive:true});
  await fs.writeFile(qf,JSON.stringify([...keep,...queue],null,1)+'\n');
  const w=waiting(queue);
  console.log(w.length?`\n${w.length} scorecard file${w.length===1?'':'s'} waiting for a Claude session to read (${w.map(x=>x.org).join(', ')}). Ask: "read the picture scorecards" (plugins/ratings-finder).`:'\nNothing new waiting to be read.');
}
