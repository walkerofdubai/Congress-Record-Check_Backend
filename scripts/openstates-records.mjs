// "Before Congress": the state legislature bills of members and members-elect who served in one, read straight from the
// Open States API (v3), so the profile's state record no longer depends on any other connector (since Dec. 16, 2026).
//   npm run state:openstates                  read up to 40 people (those with no record first), at most 450 requests
//   npm run state:openstates -- --only turek,talarico   just these people (ignores the 30-day rule)
//   npm run state:openstates -- --max 10 --budget 100   fewer people, fewer requests
//   npm run state:openstates -- --dry-run     work out who would be read and write nothing
// Needs OPENSTATES_API_KEY in .dev.vars (free: https://openstates.org/accounts/signup/). Writes public/state-records/<id>.json
// in the short format scripts/state-acts.mjs publicRecord makes, plus "source": "Open States", and data/state-record-queue.json
// for everyone it would not pick silently. A person with a data/state-records/<id>.json (the weekly state:export, which also
// reads LegiScan and the votes on other bills) is left to that job. A person nobody could be found for is "Waiting", never a
// record with no bills; an empty search is not "no record".
//
// Who counts as the same person (the namesake trap): the Open States person must have the same last name, a first name that
// is one of theirs (src/feeds.mjs sameName), and no middle name or suffix that disagrees (John A. Smith is not John B.
// Smith, nor Smith Jr.); and, when the years they served are known, sponsor at least one bill in those years (a year of
// slack either side) in their state. Exactly one candidate must pass: none or several goes to the queue with the reason.
// Set "openstates" (the ocd-person ID) on the person in data/config.json to settle a queued one by hand.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {requestSource,SourceError,transient,list,day} from '../src/sources.mjs';
import {sameName,billYear,surname,firstName,STATE_COVERAGE_FROM} from '../src/feeds.mjs';
import {publicRecord,decidesBill} from './state-acts.mjs';
import {stateBillKey} from './export-state-records.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const QUEUE='data/state-record-queue.json',API='https://v3.openstates.org';
// Open States covers the states, D.C. and Puerto Rico; Guam and the other territories are not there (they stay "Waiting").
export const NOT_IN_OPEN_STATES=new Set(['GU','VI','AS','MP']);
const DAY=864e5,FRESH_DAYS=30,PAGE_CAP=40,MAX_CANDIDATES=4;
const fold=v=>String(v||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase();
const SUFFIX=/,?\s+(Jr\.?|Sr\.?|III|II|IV)$/i;
const cut=(t,n)=>t&&t.length>n?t.slice(0,n-1)+'…':t||null;
const https=u=>{try{const x=new URL(u);return x.protocol==='https:'?x.href:null;}catch{return null;}};

// The middle names and suffix of a written name: "John A. Smith Jr." -> {middle: "a", suffix: "jr"}.
function nameParts(name){
  const s=String(name||'').match(SUFFIX),words=String(name||'').replace(SUFFIX,'').split(/\s+/).filter(Boolean);
  return {middle:words.length>2?fold(words[1]).replace(/[^a-z]/g,''):'',suffix:s?fold(s[1]).replace(/[^a-z]/g,''):''};
}
// Do two written names leave room for being the same person? A middle name or suffix present in both must agree
// (an initial agrees with the name it starts); one present on only one side is not a conflict.
export function middleOk(ours,theirs){
  const a=nameParts(ours),b=nameParts(theirs);
  if(a.suffix&&b.suffix&&a.suffix!==b.suffix)return false;
  if(a.middle&&b.middle){const [x,y]=a.middle.length<b.middle.length?[a.middle,b.middle]:[b.middle,a.middle];if(!y.startsWith(x))return false;}
  return true;
}
// Is an Open States person (from the people search, or a bill's sponsorship) this person?
export function sameOpenStatesPerson(r,p){
  const full=String(r.name||'').trim(),words=full.replace(SUFFIX,'').split(/\s+/);
  const given=r.given_name||words.slice(0,-1).join(' '),family=r.family_name||words.at(-1);
  if(!given||!family)return false;
  return [p,goesBy(p)].filter(Boolean).some(q=>sameName(given,family,q))&&middleOk(p.name,full);
}
// "H. Morgan Griffith" goes by Morgan, "W. Gregory Steube" by Gregory: when the first name is only an initial, the name
// they go by is the next one (Open States writes "Morgan Griffith"). Null for anyone else.
export function goesBy(p){
  const w=p.name.replace(SUFFIX,'').split(/\s+/);
  return w.length>=3&&/^[A-Za-z]\.?$/.test(w[0])?{...p,name:w.slice(1).join(' ')}:null;
}
// Years: do the bills show them serving in the years they served (a year of slack)? null when the years aren't known.
export const servedIn=(bills,years)=>years?.[0]?bills.some(b=>{const y=billYear(b);return y&&y>=years[0]-1&&y<=(years[1]||years[0]+60)+1;}):null;

// One bill, as the exported long record's bill, for one person: the role they had (the sponsorship naming their ID) and
// their yes or no votes that decide it. A bill that doesn't name them as a sponsor is left out (role unknown).
export function toBill(b,id,state){
  const sp=list(b.sponsorships).find(s=>s.person?.id===id);if(!sp)return null;
  const votes=[];
  for(const v of list(b.votes))for(const x of list(v.votes)){
    if(x.voter?.id!==id)continue;
    const option=({yes:'yes',yea:'yes',aye:'yes',no:'no',nay:'no'})[fold(x.option)];
    const motion=cut(String(v.motion_text||'').trim(),200)||'';
    if(option&&decidesBill(motion))votes.push({date:day(v.start_date),motion,option});
  }
  const bill={state:state.toUpperCase(),session:String(b.session),year:String(billYear(b)||''),identifier:b.identifier,title:cut(b.title,300),
    role:sp.primary?'sponsor':'cosponsor',date:day(b.latest_action_date),url:https(b.openstates_url),votes};
  bill.key=stateBillKey(bill);return bill;
}

// ---------- reading ----------
// A paced client: Open States' free plan allows a few requests a minute and a few hundred a day, so each request waits,
// and a refusal for the day's allowance stops the run (what was read is kept; the rest goes next run).
export function client(env,{pause=6500,budget=450,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  let used=0,last=0;
  const c={env,get used(){return used;},left:()=>budget-used,
    async get(pathAndQuery){
      if(used>=budget)throw Object.assign(new SourceError('request budget for this run used'),{budget:true});
      const wait=last+pause-Date.now();if(wait>0)await sleep(wait);
      for(let tries=0;;tries++){
        last=Date.now();used++;
        try{return await requestSource(API+pathAndQuery,env,{timeout:60000});}
        catch(e){
          if(e.statusCode===429&&tries<2&&e.retryAfter&&e.retryAfter<=90_000){await sleep(e.retryAfter+500);continue;}
          if(e.statusCode===429)throw Object.assign(e,{limited:true});
          // A timeout or a 5xx (Open States answers 502 under load) is tried again, 5, 10, then 20 seconds later.
          if(tries<3&&(transient(e)||e.statusCode>=500)){await sleep(5000*2**tries);continue;}
          throw e;}
      }}};
  return c;
}
const enc=encodeURIComponent;
// The legislative sessions of every state, read once: [{identifier, start, end}] newest first.
const sessionsCache=new WeakMap();
async function sessionsOf(os,state){
  let all=sessionsCache.get(os);
  if(!all){
    all={};
    try{const d=await os.get('/jurisdictions?classification=state&include=legislative_sessions&per_page=52');
      for(const j of list(d?.results)){const m=String(j.id||'').match(/state:(\w\w)\//)||String(j.url||'').match(/state:(\w\w)\//);if(!m)continue;
        all[m[1].toUpperCase()]=list(j.legislative_sessions).map(x=>({identifier:String(x.identifier),start:Number(String(x.start_date||'').slice(0,4))||null,end:Number(String(x.end_date||'').slice(0,4))||null}))
          .sort((x,y)=>(y.start||0)-(x.start||0));}}
    catch(e){if(e.budget||e.limited)throw e;}
    sessionsCache.set(os,all);
  }
  return all[state.toUpperCase()]||[];
}
// Open States' own list of retired legislators (github.com/openstates/people, data/<state>/retired/<name>-<uuid>.yml): a
// former legislator's ID is that uuid, and the file's roles give the dates they served. Not the API, so it costs none of its
// requests. {file, id, name, roles: [firstYear, lastYear] | null} for each file whose name passes the name guards.
const UUID=/^(.*)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.yml$/;
const retiredCache=new WeakMap();
export async function retiredFiles(os,state){
  let by=retiredCache.get(os);if(!by)retiredCache.set(os,by={});
  const st=state.toLowerCase();if(by[st])return by[st];
  const get=u=>requestSource(u,os.env,{timeout:60000});
  const dir=list(await get(`https://api.github.com/repos/openstates/people/contents/data/${st}`)).find(x=>x.name==='retired'&&x.type==='dir');
  const tree=dir?list((await get(`https://api.github.com/repos/openstates/people/git/trees/${dir.sha}`)).tree):[];
  return by[st]=tree.map(t=>String(t.path||'').match(UUID)).filter(Boolean).map(m=>({file:m[0],slug:m[1],uuid:m[2]}));
}
// The first and last year of the roles in a retired person's file (their start_date and end_date lines).
export function rolesYears(yml){
  const yrs=k=>[...String(yml).matchAll(new RegExp(`${k}:\\s*['"]?(\\d{4})`,'g'))].map(m=>Number(m[1]));
  const s=yrs('start_date'),e=yrs('end_date');
  return s.length||e.length?[Math.min(...s,...e),Math.max(...s,...e)]:null;
}
export async function retiredCandidates(os,p){
  const state=p.stateLeg.toLowerCase(),last=fold(surname(p)).replace(/[^a-z]/g,'');
  const out=[];
  for(const f of await retiredFiles(os,state)){
    const words=f.slug.split('-');if(!words.includes(last))continue;
    const name=words.join(' ');if(!sameOpenStatesPerson({name},p))continue;
    let roles=null;
    try{roles=rolesYears(await requestSource(`https://raw.githubusercontent.com/openstates/people/main/data/${state}/retired/${encodeURIComponent(f.file)}`,os.env,{json:false,as:'text',timeout:60000}));}catch{}
    out.push({id:'ocd-person/'+f.uuid,name,party:null,via:'retired',roles});
  }
  return out;
}
// The candidates for a person: the people search (sitting legislators only) by full name, then without a middle name.
// A former legislator isn't in it, but the bills they sponsored name them: search by last name in each session they served
// in (newest first), then without a session, and keep the sponsors who pass the name guards. {found, seen}: seen is the
// names Open States did give with that last name, to say what was there when nobody passes.
export async function findCandidates(os,p){
  const state=p.stateLeg.toLowerCase(),found=new Map(),seen=new Set();
  const names=[...new Set([p.name.replace(SUFFIX,''),`${firstName(p)} ${surname(p)}`,goesBy(p)?.name].filter(Boolean))];
  for(const name of names){
    const d=await os.get(`/people?jurisdiction=${state}&name=${enc(name)}&per_page=10`);
    for(const r of list(d?.results)){if(/^ocd-person\//.test(r.id||'')&&sameOpenStatesPerson(r,p))found.set(r.id,{id:r.id,name:r.name,party:r.party||null,via:'people'});}
    if(found.size)break;
  }
  if(!found.size){
    try{for(const c of await retiredCandidates(os,p))found.set(c.id,c);}catch(e){if(e.budget||e.limited)throw e;}
  }
  if(!found.size){
    const y=p.stateLegYears,all=await sessionsOf(os,state);
    const sessions=(y?.[0]?all.filter(x=>(x.end||x.start||0)>=y[0]-1&&(x.start||0)<=y[1]+1):all).slice(0,5);
    const queries=[...sessions.map(x=>`&session=${enc(x.identifier)}`),''];
    const q=surname(p);
    for(const sess of queries){
      const d=await os.get(`/bills?jurisdiction=${state}&sponsor=${enc(q)}${sess}&per_page=20&include=sponsorships`);
      for(const b of list(d?.results))for(const s of list(b.sponsorships)){
        const r={id:s.person?.id,name:s.person?.name||s.name};
        if(r.name&&fold(r.name).includes(fold(q)))seen.add(String(r.name));
        if(/^ocd-person\//.test(r.id||'')&&r.name&&sameOpenStatesPerson(r,p))found.set(r.id,{id:r.id,name:r.name,party:s.person?.party||null,via:'bills'});}
      if(found.size)break;
    }
  }
  return {found:[...found.values()],seen:[...seen].slice(0,8)};
}
// All the bills a person sponsored or cosponsored in a state, newest first, up to PAGE_CAP pages; {raw, complete}.
export async function readBills(os,id,state){
  const raw=[];let complete=false;
  for(let page=1;page<=PAGE_CAP;page++){
    const d=await os.get(`/bills?jurisdiction=${state.toLowerCase()}&sponsor=${enc(id)}&sort=updated_desc&per_page=10&page=${page}&include=sponsorships&include=votes`);
    if(!Array.isArray(d?.results)||!d.pagination)throw new SourceError('Open States bill list incomplete');
    raw.push(...d.results);
    if(page>=(d.pagination.max_page||1)){complete=true;break;}
  }
  return {raw,complete};
}

// One person: {record} to write, or {queue} (why nothing was written: never a silent pick).
export async function readPerson(os,p,{today=new Date().toISOString().slice(0,10)}={}){
  const years=p.stateLegYears||null,state=p.stateLeg.toUpperCase();
  let candidates;
  if(p.openstates)candidates=[{id:p.openstates,name:p.name,party:null,via:'config'}];
  else{
    const f=await findCandidates(os,p);candidates=f.found;
    if(!candidates.length)return {queue:{reason:'No Open States person with their name was found in the state, so nothing is written; set "openstates" in data/config.json if they are there under another name',candidates:[],sponsorsWithThatLastName:f.seen}};
    if(candidates.length>MAX_CANDIDATES)return {queue:{reason:`${candidates.length} Open States people match the name; set "openstates" in data/config.json`,candidates:candidates.map(c=>({id:c.id,name:c.name}))}};
  }
  const read=[];
  for(const c of candidates){const {raw,complete}=await readBills(os,c.id,state);
    read.push({c,raw,complete,ok:p.openstates?raw.length>0:c.roles&&years?.[0]?(raw.length>0&&c.roles[0]<=years[1]+1&&c.roles[1]>=years[0]-1):years?servedIn(raw,years):null,span:[...new Set(raw.map(billYear).filter(Boolean))].sort()});}
  const brief=r=>({id:r.c.id,name:r.c.name,party:r.c.party,bills:r.raw.length,years:r.span.length?`${r.span[0]}–${r.span.at(-1)}`:null});
  const passed=read.filter(r=>r.ok===true);
  if(passed.length>1)return {queue:{reason:`Several Open States people match the name and sponsored bills in the years served (${years?.join('–')}); set "openstates" in data/config.json`,candidates:read.map(brief)}};
  if(!passed.length){
    if(read.every(r=>r.ok===null))return {queue:{reason:'No years served on file to check the Open States person against; set "openstates" in data/config.json to confirm them',candidates:read.map(brief)}};
    return {queue:{reason:years?`${read.map(r=>r.c.name).join(', ')} sponsored no bills in the years served (${years.join('–')}): probably a namesake`:'The Open States person has no bills',candidates:read.map(brief)}};
  }
  const r=passed[0],bills=r.raw.map(b=>toBill(b,r.c.id,state)).filter(Boolean);
  const byKey=new Map();for(const b of bills)if(!byKey.has(b.key))byKey.set(b.key,b);
  const rec=publicRecord({person:p.id,name:p.name,built:today,bills:[...byKey.values()]},null);
  return {record:{...rec,source:'Open States',openstates:r.c.id,...(r.complete?{}:{partial:true})},dropped:r.raw.length-bills.length};
}

// ---------- who to read ----------
export function people(config,elect){
  const out=new Map();
  for(const p of [...(config.people||[]),...(elect?.members||[])])if(p?.id&&p.stateLeg&&p.name&&!out.has(p.id))out.set(p.id,p);
  return [...out.values()];
}
// The order and the skips: no one whose years end before Open States' coverage; no one the weekly export owns; no one with
// a record built in the last 30 days (unless named with --only); people with no record first, then the oldest.
export function plan(all,{built,hasExport,only=null,max=40,now=Date.now(),force=false}){
  const skipped={early:[],export:[],fresh:[],territory:[]},todo=[];
  for(const p of all){
    if(only){if(!only.includes(p.id))continue;todo.push(p);continue;}
    if(NOT_IN_OPEN_STATES.has(String(p.stateLeg).toUpperCase())){skipped.territory.push(p.id);continue;}
    if(p.stateLegYears&&p.stateLegYears[1]<STATE_COVERAGE_FROM){skipped.early.push(p.id);continue;}
    if(hasExport(p.id)&&!force){skipped.export.push(p.id);continue;}
    const b=built(p.id);if(b&&now-Date.parse(b)<FRESH_DAYS*DAY){skipped.fresh.push(p.id);continue;}
    todo.push(p);
  }
  todo.sort((x,y)=>(built(x.id)||'').localeCompare(built(y.id)||'')||x.id.localeCompare(y.id));
  return {todo:only?todo:todo.slice(0,max),skipped,waiting:Math.max(0,todo.length-(only?todo.length:max))};
}

async function main(){
  const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:d;};
  const read=f=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));}catch{return null;}};
  const dry=process.argv.includes('--dry-run'),only=arg('--only',null)?.split(',').map(x=>x.trim()).filter(Boolean)||null;
  if(!process.env.OPENSTATES_API_KEY&&!dry){console.log('No OPENSTATES_API_KEY in .dev.vars (free key: https://openstates.org/accounts/signup/): nothing read.');process.exit(1);}
  const all=people(read('data/config.json')||{},read('public/members-elect.json')||{});
  const pubFile=id=>path.join(ROOT,'public','state-records',`${id}.json`);
  const builtOf=id=>read(`public/state-records/${id}.json`)?.built||null;
  const {todo,skipped,waiting}=plan(all,{built:builtOf,hasExport:id=>fs.existsSync(path.join(ROOT,'data','state-records',`${id}.json`)),only,max:Number(arg('--max',40))});
  console.log(`${all.length} people served in a state legislature: ${skipped.early.length} ended before ${STATE_COVERAGE_FROM}, ${skipped.territory.length} in a territory Open States doesn't cover, ${skipped.export.length} read by the weekly export, ${skipped.fresh.length} read in the last ${FRESH_DAYS} days; ${todo.length} to read now${waiting?`, ${waiting} more next run`:''}.`);
  if(dry){for(const p of todo)console.log(`  ${p.id.padEnd(16)} ${p.stateLeg} ${p.stateLegYears?.join('–')||'years unknown'}${builtOf(p.id)?` (record built ${builtOf(p.id)})`:''}`);return;}
  const os=client(process.env,{budget:Number(arg('--budget',450)),pause:Number(arg('--pause-ms',6500))});
  const queue=read(QUEUE)||{about:'Everyone scripts/openstates-records.mjs would not pick silently: no Open States match, several, or one whose bills fall outside the years served. Nothing is written for them (they show "Waiting"). Set "openstates" (the ocd-person ID) on the person in data/config.json to settle one; its entry is then removed here.',updated:null,people:{}};
  const today=new Date().toISOString().slice(0,10);let wrote=0,queued=0,stopped=null;const failed=[];
  for(const p of todo){
    try{
      const r=await readPerson(os,p,{today});
      if(r.record){
        // The record's Ideology tags (q) from an earlier build stay on the bills they were on.
        const old=read(`public/state-records/${p.id}.json`),q=new Map((old?.bills||[]).filter(b=>b.q).map(b=>[b.k,b.q]));
        for(const b of r.record.bills)if(q.has(b.k))b.q=q.get(b.k);
        fs.mkdirSync(path.dirname(pubFile(p.id)),{recursive:true});fs.writeFileSync(pubFile(p.id),JSON.stringify(r.record));
        delete queue.people[p.id];wrote++;
        console.log(`  ${p.id.padEnd(16)} ${r.record.bills.length} bills${r.record.partial?' (first '+PAGE_CAP*10+' only)':''}${r.dropped?`, ${r.dropped} left out (no sponsorship naming them)`:''}`);
      }else{queue.people[p.id]={name:p.name,state:p.stateLeg,years:p.stateLegYears||null,at:today,...r.queue};queued++;console.log(`  ${p.id.padEnd(16)} queued: ${r.queue.reason}`);}
    }catch(e){
      if(e.budget||e.limited){stopped=e.limited?'Open States refused: its allowance is used up':'this run\'s request budget is used up';break;}
      failed.push(p.id);console.log(`  ${p.id.padEnd(16)} not read: ${e.message}`);
    }
  }
  queue.updated=today;fs.writeFileSync(path.join(ROOT,QUEUE),JSON.stringify(queue,null,1)+'\n');
  console.log(`Open States: ${wrote} records written, ${queued} queued for a decision, ${failed.length} not read (will be tried again)${stopped?`; stopped early: ${stopped}`:''}. ${os.used} requests used.`);
  if(failed.length&&!wrote&&!queued)process.exit(1);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
