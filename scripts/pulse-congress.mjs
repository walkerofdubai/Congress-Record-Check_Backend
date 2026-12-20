// Congress's Top 3 Issues from America's Political Pulse too (since Dec. 8, 2026, the owner's call: press releases and
// newsletters, not floor speeches or posts). For each person on the site with a Top 3 card, it finds them in Pulse (members
// by bioguide ID; members-elect and anyone else by name and state with the legal check's name guards, and only when
// exactly one Pulse official passes), reads their press releases ("statements") and e-newsletters ("newsletters") since
// the Top 3 start date, and saves each one's issue counts, not its words:
//   data/pulse-statements/<id>.json  {id, pulse:{id,name}, match, checked, since, statements:[[date, link, source, words
//                                    hash, main issues [[issue, sentences]], subtopics named]]}
// scripts/top-issues.mjs reads these beside the site's own statements; one with the same link or the same first 400
// characters of words (the hash) as one the site already read counts once.
// Each later run reads only what's newer than the newest one saved (less 14 days, for late additions).
//   npm run pulse:congress                needs PULSE_KEY in .dev.vars. About 35-60 minutes the first time (one request a
//                                         second, under the 10,000 a day limit), a few minutes a week after.
//   npm run pulse:congress -- --only adams,aharris    just those people
//   npm run pulse:congress -- --fresh     read everything again from the start date
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {mainIssues,SUBTOPICS,SINCE,hashWords,linkKey} from './top-issues.mjs';
import {API,rowsOf,nextOf,dateOf,textOf,officialOf,sameName,wordsKey} from './pulse.mjs';
import {namesOf} from './legal-check.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const DIR='data/pulse-statements';
export const PULSE_SOURCES={statements:'press',newsletters:'newsletter'};
export const MAX_PAGES=20,OVERLAP_DAYS=14;
const pick=(o,...ks)=>{for(const k of ks)if(o?.[k]!=null&&o[k]!=='')return o[k];return null;};

// One Pulse row as saved: [date, link, source, hash, main, subtopics], or null when it can't count (no date, dated after
// today or before the start, a floor speech or post, too little text, or no main issue).
export function compactRow(r,{today=new Date().toISOString().slice(0,10),since=SINCE}={}){
  const src=PULSE_SOURCES[String(pick(r,'source','type')||'')];if(!src)return null;
  const d=dateOf(r);if(!d||d>today||d<since)return null;
  const text=textOf(r),w=wordsKey(text);if(w.length<=40)return null;
  const main=mainIssues(text);if(!main.length)return null;
  const subs=[];for(const [c] of main)for(const [name,re] of SUBTOPICS[c]||[])if(re.test(text))subs.push(name);
  return [d,pick(r,'url','link','source_url'),src,hashWords(w),main,subs];
}
// Old and new entries together, each link (or hash) once, newest first.
export function mergeEntries(old=[],add=[]){
  const seen=new Set(),out=[];
  for(const e of [...add,...old]){const k=linkKey(e[1])||e[3];if(seen.has(k))continue;seen.add(k);out.push(e);}
  return out.sort((a,b)=>b[0].localeCompare(a[0]));
}
// Rows that name another person: a sign the person filter didn't work. Left out.
export function otherPerson(r,o,p){
  const n=pick(r,'person','bioguide_id','person_name','speaker');const v=n&&typeof n==='object'?(n.id??n.bioguide_id??n.name):n;
  if(v==null||String(v)===String(o.id))return false;
  const clean=String(v).replace(/^(?:rep|representative|sen|senator|del|delegate|hon)\.?\s+/i,'').replace(/\s*\([^)]*\)\s*$/,'');
  return !(/[A-Za-z]\s+[A-Za-z]/.test(clean)&&sameName({...p,state:null},{name:clean}));
}
// Everyone with a Top 3 card, with what's needed to find them.
export function sitePeople(root=ROOT){
  const R=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
  const info=new Map(),put=(x,kind)=>{if(x?.id&&!info.has(x.id))info.set(x.id,{id:x.id,name:x.name,short:x.short,state:x.state,bioguide:x.bioguide||null,kind});};
  for(const x of R('data/config.json')?.people||[])put(x,'profile');
  for(const x of R('public/senate.json')?.senators||[])put(x,'senator');
  for(const x of R('public/house.json')?.members||[])put(x,'house');
  for(const x of R('public/members-elect.json')?.members||[])put(x,'member-elect');
  const top=R('public/top-issues.json')?.people||{};
  return Object.keys(top).filter(id=>info.has(id)).map(id=>info.get(id));
}
// The one Pulse official who is this person: by bioguide, else by name and state when exactly one passes the guards.
export function pickOfficial(p,byBio,hits=[]){
  if(p.bioguide&&byBio.get(p.bioguide))return {o:byBio.get(p.bioguide),match:'bioguide'};
  const ok=hits.filter(x=>sameName(p,x)),fed=ok.filter(x=>/federal/i.test(String(x.level||'')));
  if(ok.length===1)return {o:ok[0],match:'name'};
  if(fed.length===1&&p.kind!=='member-elect')return {o:fed[0],match:'name (federal)'};
  return {o:null,match:ok.length>1?'ambiguous':'none',candidates:ok.map(h=>`${h.name} (${h.level||h.chamber||'?'})`)};
}
const shiftDays=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// A network error as one line: "fetch failed (getaddrinfo ENOTFOUND api.americaspoliticalpulse.com)".
export const why=e=>{const c=e?.cause;return `${e?.message||e}${c?` (${c.code&&!String(c.message).includes(c.code)?c.code+' ':''}${c.message||c})`:''}`;};
// An error page as one line (a pretty-printed JSON error used to end the job's output with a lone "}").
export const oneLine=b=>String(b||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,300);
async function get(pathq,key,{fetchFn=fetch,wait=sleep}={}){
  let lastErr=null;
  for(let tries=0;tries<4;tries++){
    let res,body;
    // No answer in a minute, or the connection dropped: waited out and tried again (4 tries), not a crash.
    try{res=await fetchFn(API+pathq,{headers:{Authorization:`Bearer ${key}`,Accept:'application/json'},signal:AbortSignal.timeout(60_000)});body=await res.text();}
    catch(e){lastErr=why(e);console.log(`  Pulse didn't answer (${lastErr}); trying again`);await wait(15000*(tries+1));continue;}
    if(res.status===429){const w=Math.min(Number(res.headers.get('retry-after'))||30,900);console.log(`  rate limited, waiting ${w}s`);await wait(w*1000);lastErr='rate limited';continue;}
    let json=null;try{json=JSON.parse(body);}catch{}
    await wait(1000);
    return {status:res.status,json,error:res.ok?null:oneLine(body)||`HTTP ${res.status}`,left:res.headers.get('x-ratelimit-remaining-day')};
  }
  return {status:0,json:null,error:`no answer after 4 tries: ${lastErr}`};
}
export {get as pulseGet};

async function main(){
  const key=String(process.env.PULSE_KEY||'').trim().replace(/^['"]|['"]$/g,'');
  if(!key){console.log('No PULSE_KEY. Add it to .dev.vars (PULSE_KEY=...) and run again.');process.exit(1);}
  const u=await get('/usage',key);
  if(u.status===401||u.status===403){console.log(`The key was refused (HTTP ${u.status}). Nothing was written.`);process.exit(1);}
  const today=new Date().toISOString().slice(0,10),fresh=process.argv.includes('--fresh');
  const oi=process.argv.indexOf('--only'),only=oi>0?new Set(String(process.argv[oi+1]||'').split(',')):null;
  fs.mkdirSync(path.join(ROOT,DIR),{recursive:true});
  const byBio=new Map();let cursor=null;
  for(let page=0;page<10;page++){
    const r=await get(`/officials?level=federal&limit=100${cursor?`&cursor=${encodeURIComponent(cursor)}`:''}`,key);
    // Without the list, members would be looked up by name instead of bioguide ID: stopped, nothing written.
    if(r.error&&!page){console.error(`Error: Pulse's list of federal officials didn't load (HTTP ${r.status}: ${r.error.slice(0,160)}). Nothing was written; the weekly job tries again.`);process.exit(1);}
    if(r.error)break;
    for(const o of rowsOf(r.json).map(officialOf))if(o.bioguide)byBio.set(o.bioguide,o);
    cursor=nextOf(r.json);if(!cursor)break;
  }
  const people=sitePeople().filter(p=>!only||only.has(p.id));
  console.log(`${people.length} people with a Top 3 card; Pulse lists ${byBio.size} federal officials with a bioguide ID.`);
  const tally={found:0,none:0,ambiguous:0,added:0,other:0,future:0,filterFailed:0},failed=[];
  for(const p of people)try{
    const file=path.join(ROOT,DIR,`${p.id}.json`);let old=null;try{old=JSON.parse(fs.readFileSync(file,'utf8'));}catch{}
    let hits=[];
    if(!(p.bioguide&&byBio.has(p.bioguide))&&p.name&&p.state){const r=await get(`/officials?${new URLSearchParams({q:namesOf(p).last||'',state:p.state,limit:'25'})}`,key);
      // A search that failed isn't "not in Pulse": left as it was, and counted below.
      if(r.error){failed.push(`${p.id}: name search ${r.status} ${r.error.slice(0,120)}`);console.log(`${p.id.padEnd(18)} not read: name search ${r.status} ${r.error.slice(0,120)}`);continue;}
      hits=rowsOf(r.json).map(officialOf);}
    const m=pickOfficial(p,byBio,hits);
    if(!m.o){tally[m.match==='ambiguous'?'ambiguous':'none']++;console.log(`${p.id.padEnd(18)} not in Pulse (${m.match}${m.candidates?.length?`: ${m.candidates.join('; ')}`:''})`);continue;}
    tally.found++;
    const from=!fresh&&old?.statements?.length&&old.pulse?.id===m.o.id?shiftDays(old.statements[0][0],-OVERLAP_DAYS):SINCE;
    const add=[];let other=0,future=0,more=false,broke=null;
    for(const source of Object.keys(PULSE_SOURCES)){
      let c=null,pages=0;
      do{const q=new URLSearchParams({person:String(m.o.id),source,date_from:from,limit:'100'});if(c)q.set('cursor',c);
        const r=await get(`/statements?${q}`,key);if(r.error){broke=`${source} ${r.status} ${r.error.slice(0,120)}`;break;}
        const rows=rowsOf(r.json);
        // The source filter not working shows as other kinds coming back: counted, and they don't count.
        if(rows.some(x=>pick(x,'source')&&pick(x,'source')!==source))tally.filterFailed++;
        for(const x of rows){if(otherPerson(x,m.o,p)){other++;continue;}if((dateOf(x)||'')>today){future++;continue;}const e=compactRow(x,{today});if(e)add.push(e);}
        c=nextOf(r.json);pages++;}while(c&&pages<MAX_PAGES);
      if(broke)break;if(c)more=true;
    }
    // Part of their record didn't load: the file stays as it was (not marked checked today), and it's read next run.
    if(broke){failed.push(`${p.id}: ${broke}`);console.log(`${p.id.padEnd(18)} not read: ${broke}`);continue;}
    const statements=mergeEntries(old?.pulse?.id===m.o.id&&!fresh?old.statements:[],add);
    tally.added+=statements.length-(old?.pulse?.id===m.o.id&&!fresh?old.statements.length:0);tally.other+=other;tally.future+=future;
    fs.writeFileSync(file,JSON.stringify({id:p.id,pulse:{id:m.o.id,name:m.o.name},match:m.match,checked:today,since:SINCE,more,statements})+'\n');
    console.log(`${p.id.padEnd(18)} ${String(statements.length).padStart(4)} with a main issue (${m.match})${other?`, ${other} rows named someone else, left out`:''}${more?', more than 20 pages, the rest next run':''}`);
  }catch(e){const w=e?.stack?String(e.stack).split('\n').find(l=>/^\s+at /.test(l))?.trim():'';failed.push(`${p.id}: ${why(e)}`);console.log(`${p.id.padEnd(18)} not read: ${why(e)}${w?` (${w})`:''}`);}
  console.log(`\nFound ${tally.found}; ${tally.none} not in Pulse, ${tally.ambiguous} with two or more possible matches (left out). ${tally.added} new statements with a main issue saved in ${DIR}/.`);
  if(tally.other)console.log(`${tally.other} rows named someone else and were left out.`);
  if(tally.filterFailed)console.log(`Warning: ${tally.filterFailed} pages had other kinds of statements than asked for; they were left out.`);
  if(failed.length)console.log(`${failed.length} not read this time (kept as they were, read again next run). First: ${failed[0]}`);
  // Most people failing is a problem with Pulse or the key, not with a few records: the job shows it as failed.
  if(failed.length&&failed.length>=Math.max(5,people.length/4)){console.error(`Error: ${failed.length} of ${people.length} people couldn't be read from Pulse. First: ${failed[0]}`);process.exit(1);}
  console.log('Next: npm run top-issues');
}
// Any crash as one line the autopilot's reminder can show.
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(String(e?.stack||'').split('\n').slice(1).join('\n'));console.error(`Error: the Pulse check stopped: ${why(e)}`);process.exit(1);});
