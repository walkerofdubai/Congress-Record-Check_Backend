// The state legislature bills of everyone who served in one (the members-elect and profiles with "stateLeg" in
// data/config.json), as the local refresh collected them (.local/records.sqlite: Open States' bills they sponsored or
// cosponsored, with their votes on them, and LegiScan's list of bills they sponsored), exported so a session without
// the local database can match them to the alignment questions (npm run state:acts -- --queue) (Nov. 26, 2026).
//   npm run state:export
//   npm run state:export -- --legiscan   also fill in the bills LegiScan's sponsored list gives only by number (no
//                                        title, no role): its dataset for each session they served in (one request
//                                        a session, kept in .local/legiscan/ until LegiScan's hash for it changes),
//                                        with each bill's title, whether they were its primary sponsor or a
//                                        cosponsor, and their recorded votes on it. Needs LEGISCAN_API_KEY.
// Writes data/state-records/<id>.json: {about, person, name, built, counts, bills: [{key, state, session, year,
// identifier, title, role, date, url, source, votes: [{date, motion, option, result}]}]}, newest first. A bill both
// sources list is kept once (Open States', which has their role and votes), matched by state, number and year.
// --db and --out point it elsewhere (the tests use them).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {unzip} from './xlsx.mjs';
import {billQuestions,decidesBill} from './state-acts.mjs';
import {searchTests} from './question-statements.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const KINDS=['state-openstates','state-legiscan'],MARKERS=new Set(['os-person','ls-person','coverage']);
// "HB 2045", "H.B. 2045", "HB2045" -> "HB2045".
export const billNumber=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
// LegiScan pads numbers with zeros ("HB0040"); the same bill elsewhere is "HB 40". plainNumber: "HB 40" from either.
export const plainNumber=s=>billNumber(s).replace(/^([A-Z]+)0*(\d)/,'$1 $2');
const yearOf=r=>String(r.year||r.date||'').slice(0,4)||null;
// A bill's key: state, number and year ("AZ-HB2045-2024").
export const stateBillKey=b=>`${String(b.state||'').toUpperCase()}-${billNumber(b.identifier)}-${b.year||'?'}`;
// One person's bills from the rows of both sources: Open States first, then LegiScan's not already listed (same state
// and number, in the same or the next year: a session that spans two).
export function mergeBills(rows){
  const os=[],ls=[];
  for(const {kind,r} of rows){if(!r||MARKERS.has(r.id)||!r.identifier)continue;(kind==='state-openstates'?os:ls).push(r);}
  const out=new Map();
  const add=(r,source)=>{const b={state:String(r.state||'').toUpperCase(),session:r.session||null,year:yearOf(r),identifier:r.identifier,title:r.title||null,
    role:r.role||null,date:r.date||null,url:r.url||null,source,votes:(r.votes||[]).filter(v=>v&&v.option)};b.key=stateBillKey(b);if(!out.has(b.key))out.set(b.key,b);};
  for(const r of os)add(r,'Open States');
  // The same bill is "S 275" in Open States and "S0275" in LegiScan: compared without the zeros (since Dec. 2, 2026).
  for(const r of ls){const n=plainNumber(r.identifier),y=Number(yearOf(r));
    const dup=[...out.values()].some(b=>b.state===String(r.state||'').toUpperCase()&&plainNumber(b.identifier)===n&&(Number(b.year)===y||Number(b.year)===y+1));
    if(!dup)add(r,'LegiScan');}
  return [...out.values()].sort((a,b)=>String(b.date||b.year||'').localeCompare(String(a.date||a.year||''))||a.key.localeCompare(b.key));
}
// ---------- LegiScan's datasets ----------
// A LegiScan dataset's bills, by number ("HB0040"), from its zip of bill/<n>.json and vote/<roll call>.json files:
// {number: {title, sponsors: [{people_id, sponsor_type_id}], votes: [{roll_call_id, date, desc}]}}, and the roll calls by id.
export function datasetBills(zipBytes){
  const files=unzip(zipBytes,n=>/\/(bill|vote)\/[^/]+\.json$/.test(n)),bills=new Map(),rolls=new Map();
  for(const [name,buf] of files){if(!buf)continue;let j;try{j=JSON.parse(buf.toString('utf8'));}catch{continue;}
    if(/\/bill\//.test(name)&&j.bill)bills.set(billNumber(j.bill.bill_number||j.bill.number),j.bill);
    else if(/\/vote\//.test(name)&&j.roll_call)rolls.set(Number(j.roll_call.roll_call_id),j.roll_call);}
  return {bills,rolls};
}
const VOTE_TEXT={yea:'yes',aye:'yes',yes:'yes',nay:'no',no:'no'};
// A bill LegiScan listed by number only, filled in from its dataset for the person (their LegiScan people_id).
export function fillFromDataset(bill,ds,personId){
  const b=ds.bills.get(billNumber(bill.identifier));if(!b)return bill;
  const sp=(b.sponsors||[]).find(x=>Number(x.people_id)===Number(personId));
  const role=sp?(Number(sp.sponsor_type_id)===2?'cosponsor':'sponsor'):bill.role;
  const votes=[];
  for(const v of b.votes||[]){const rc=ds.rolls.get(Number(v.roll_call_id));const mine=rc?.votes?.find(x=>Number(x.people_id)===Number(personId));if(!mine)continue;
    const t=String(mine.vote_text||'').toLowerCase();votes.push({date:rc.date||v.date||null,motion:String(rc.desc||v.desc||'').slice(0,200),option:VOTE_TEXT[t]||t,result:rc.passed===1?'pass':rc.passed===0?'fail':null});}
  return {...bill,title:bill.title||b.title||b.description||null,role,date:bill.date||b.status_date||b.last_action_date||null,url:bill.url||b.state_link||b.url||null,votes:bill.votes?.length?bill.votes:votes};
}
// One session's dataset, kept in cacheDir until LegiScan's hash for it changes.
async function datasetBytes(d,{get,cacheDir,log}){
  const file=path.join(cacheDir,`${d.session_id}-${d.dataset_hash}.zip`);
  if(fs.existsSync(file))return fs.readFileSync(file);
  try{const z=await get(`https://api.legiscan.com/?op=getDataset&id=${d.session_id}&access_key=${d.access_key}`);
    if(z?.dataset?.zip){const bytes=Buffer.from(z.dataset.zip,'base64');fs.mkdirSync(cacheDir,{recursive:true});fs.writeFileSync(file,bytes);return bytes;}
    log(`  ${d.state||''} ${d.session_name||d.session_id}: LegiScan sent no dataset (${String(z?.alert?.message||z?.status||'no answer').slice(0,120)})`);}
  catch(e){log(`  ${d.state||''} ${d.session_name||d.session_id}: ${e.message}`);}
  return null;
}
// Fills in one person's LegiScan-only bills: the state's dataset list, then each needed session's dataset.
export async function legiscanFill(bills,{personId,get,cacheDir,log=()=>{}}){
  const need=bills.filter(b=>b.source==='LegiScan'&&!b.title);if(!need.length||!personId)return bills;
  const byState=new Map();for(const b of need)(byState.get(b.state)||byState.set(b.state,new Set()).get(b.state)).add(b.session);
  const filled=new Map();
  for(const [state,sessions] of byState){
    const list=(await get(`https://api.legiscan.com/?op=getDatasetList&state=${state}`))?.datasetlist||[];
    for(const name of sessions){
      const d=list.find(x=>x.session_name===name||x.session_title===name);if(!d){log(`  no LegiScan dataset for ${state} ${name}`);continue;}
      const bytes=await datasetBytes({...d,state},{get,cacheDir,log});
      if(!bytes)continue;
      const ds=datasetBills(bytes);for(const b of need)if(b.state===state&&b.session===name)filled.set(b.key,fillFromDataset(b,ds,personId));
    }
  }
  return bills.map(b=>filled.get(b.key)||b);
}

// ---------- Their votes on other bills (since Dec. 2, 2026) ----------
// The bills they voted on but didn't sponsor or cosponsor, from the same datasets: in each session they served, every
// roll call where they voted yes or no on a bill whose title names an issue question (billQuestions), counting only
// the votes that decide the bill (decidesBill: passage, third reading, enactment, concurring, a veto override).
// Without them a record shows only the bills they backed, never the ones they voted down.
// stats (optional) gets how many bills on the questions they voted on at all, and the wording of the motions left out as
// not deciding the bill, so a session where few votes count can be checked (since Dec. 3, 2026).
export function votedBills(ds,personId,{state,session,year,tests,stats=null}){
  const out=[];
  for(const b of ds.bills.values()){
    // LegiScan's short title, or its full description, whichever names the topic
    const title=b.title||b.description||'';if(!billQuestions(`${b.title||''} ${b.description||''}`,tests).length)continue;
    const votes=[];let any=false;
    for(const v of b.votes||[]){const rc=ds.rolls.get(Number(v.roll_call_id)),mine=rc?.votes?.find(x=>Number(x.people_id)===Number(personId));if(!mine)continue;
      const option=VOTE_TEXT[String(mine.vote_text||'').toLowerCase()],motion=String(rc.desc||v.desc||'').slice(0,200);any=true;
      if(option&&decidesBill(motion))votes.push({date:rc.date||v.date||null,motion,option,result:rc.passed===1?'pass':rc.passed===0?'fail':null});
      else if(option&&stats){const k=motion.replace(/\d+/g,'#').slice(0,70);stats.left.set(k,(stats.left.get(k)||0)+1);}}
    if(any&&stats)stats.topic++;
    if(!votes.length)continue;
    const bill={state,session,year,identifier:plainNumber(b.bill_number||b.number),title,role:null,date:votes.map(v=>v.date).filter(Boolean).sort().at(-1)||null,url:b.state_link||b.url||null,source:'LegiScan',votes};
    bill.key=stateBillKey(bill);out.push(bill);
  }
  return out;
}
// Adds one person's votes on other bills: the datasets of the sessions overlapping the years they served (years: [from,
// to]) in their legislature's state. A bill already on their record keeps its entry (and gets these votes if it had none).
export async function legiscanVotes(bills,{personId,state,years,get,cacheDir,tests,log=()=>{}}){
  if(!personId||!state||!years?.[0])return bills;
  const [from,to]=[Number(years[0]),Number(years[1]||new Date().getFullYear())];
  const list=(await get(`https://api.legiscan.com/?op=getDatasetList&state=${state}`))?.datasetlist||[];
  const out=bills.map(b=>({...b})),same=(x,b)=>x.state===b.state&&plainNumber(x.identifier)===plainNumber(b.identifier)&&Math.abs(Number(x.year)-Number(b.year))<=1;
  let added=0;
  for(const d of list){if(Number(d.year_end||d.year_start)<from||Number(d.year_start)>to)continue;
    const bytes=await datasetBytes({...d,state},{get,cacheDir,log});if(!bytes)continue;
    // How much of this session's roll calls include them (since Dec. 3, 2026): none at all usually means LegiScan lists
    // them under another person ID in that session, or the dataset has no roll calls.
    const stats={topic:0,left:new Map()};
    const ds=datasetBills(bytes),voted=votedBills(ds,personId,{state,session:d.session_name||d.session_title||null,year:String(d.year_start),tests,stats});
    const theirs=[...ds.rolls.values()].filter(rc=>rc.votes?.some(x=>Number(x.people_id)===Number(personId))).length;
    log(`  ${state} ${d.session_name||d.session_title||d.year_start}: ${ds.rolls.size} roll calls, they voted in ${theirs}; ${voted.length} bills on the issue questions${ds.rolls.size&&!theirs?' (none: check their LegiScan ID for this session)':''}`);
    // Most of their votes on those bills left out as not deciding the bill: the wording, so a missed form can be added.
    if(stats.topic>voted.length*2&&stats.left.size)log(`    they voted on ${stats.topic} bills on the questions; votes left out, by wording: ${[...stats.left].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,n])=>`"${k}" ${n}`).join(', ')}`);
    for(const b of voted){
      const dup=out.find(x=>same(x,b));if(dup){if(!dup.votes?.length)dup.votes=b.votes;continue;}
      out.push(b);added++;}
  }
  if(added)log(`  added ${added} bills on the issue questions they voted on`);
  return out.sort((a,b)=>String(b.date||b.year||'').localeCompare(String(a.date||a.year||''))||a.key.localeCompare(b.key));
}

export async function exportStateRecords({db,names={},out,today=new Date().toISOString().slice(0,10),fill=null,only=null}){
  const rows=db.prepare(`SELECT j.kind,j.subject,r.payload FROM jobs j JOIN records r ON r.run_id=j.published_run WHERE j.kind IN (${KINDS.map(()=>'?').join(',')})`).all(...KINDS);
  const by=new Map();for(const x of rows){let r;try{r=JSON.parse(x.payload);}catch{continue;}(by.get(x.subject)||by.set(x.subject,[]).get(x.subject)).push({kind:x.kind,r});}
  fs.mkdirSync(out,{recursive:true});const written=[];
  for(const [id,list] of [...by].sort()){
    if(only&&!only.includes(id))continue;
    let bills=mergeBills(list);if(!bills.length)continue;
    const personId=list.find(x=>x.r?.id==='ls-person')?.r?.person??null;
    if(fill)bills=await fill(bills,{id,personId});
    fs.writeFileSync(path.join(out,`${id}.json`),JSON.stringify({about:'The state legislature bills this person sponsored or cosponsored, with their votes on them, from Open States and LegiScan as the local refresh collected them, and (with --legiscan, since Dec. 2, 2026) the other bills on the issue questions they voted on (role null), with the votes that decided them. Written by npm run state:export (scripts/export-state-records.mjs); matched to the alignment questions with npm run state:acts.',
      person:id,name:names[id]||id,built:today,counts:{bills:bills.length,votes:bills.reduce((n,b)=>n+b.votes.length,0)},bills},null,1)+'\n');
    written.push([id,bills.length]);
  }
  return written;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:d;};
  const dbFile=arg('--db',path.join(root,'.local','records.sqlite')),out=arg('--out',path.join(root,'data','state-records'));
  if(!fs.existsSync(dbFile)){console.log('No local database yet: run npm start once (it collects the state records), then this.');process.exit(1);}
  const read=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return {};}};
  const names=Object.fromEntries([...(read('data/config.json').people||[]),...(read('public/members-elect.json').members||[])].map(p=>[p.id,p.name]));
  let fill=null;
  if(process.argv.includes('--legiscan')){
    if(!process.env.LEGISCAN_API_KEY){console.log('No LEGISCAN_API_KEY in .dev.vars: run it without --legiscan, or add the key.');process.exit(1);}
    const {requestSource,withRetry}=await import('../src/sources.mjs');
    // A big state's session dataset (Texas, New York, Tennessee) runs past the usual 40 MB.
    const get=url=>withRetry(()=>requestSource(url,process.env,{maxChars:450_000_000,big:true,timeout:300_000}),{onRetry:(e,n)=>console.log(`  LegiScan connection dropped (${e.cause?.code||e.message}); trying again (${n})…`)});
    const cacheDir=path.join(root,'.local','legiscan'),searches=read('data/question-search.json');delete searches.about;const tests=searchTests(searches);
    // Where and when each served: the legislature's state (the most common on their bills) and stateLegYears in data/config.json.
    const years=Object.fromEntries([...(read('data/config.json').people||[]),...(read('public/members-elect.json').members||[])].filter(p=>p.stateLegYears).map(p=>[p.id,p.stateLegYears]));
    fill=async(bills,{id,personId})=>{const n=bills.filter(b=>b.source==='LegiScan'&&!b.title).length;if(n)console.log(`  ${id}: filling in ${n} bills from LegiScan's datasets…`);
      bills=await legiscanFill(bills,{personId,get,cacheDir,log:console.log});
      const st=Object.entries(bills.reduce((m,b)=>(m[b.state]=(m[b.state]||0)+1,m),{})).sort((a,b)=>b[1]-a[1])[0]?.[0];
      if(personId&&st&&years[id])console.log(`  ${id}: their votes on other ${st} bills on the issue questions…`);
      else if(st&&years[id])console.log(`  ${id}: no LegiScan person ID on file, so their votes on other bills can't be read`);
      return legiscanVotes(bills,{personId,state:st,years:years[id],get,cacheDir,tests,log:console.log});};
  }
  // --only turek,jamesia: just these people (the others' files are left as they are).
  const only=arg('--only',null)?.split(',').map(x=>x.trim()).filter(Boolean)||null;
  const written=await exportStateRecords({db:new DatabaseSync(dbFile,{readOnly:true}),names,out,fill,only});
  for(const [id,n] of written)console.log(`  ${id.padEnd(16)} ${n} bills`);
  console.log(`Wrote data/state-records/ (${written.length} people). Commit and push it so the bills can be matched to the questions.`);
}
