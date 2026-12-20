// The claim checker (since Dec. 6, 2026): Trustworthy's Truthful Statements, for the sentences where someone says how
// they voted that the rules of npm run truth:auto can't decide alone ("I voted to lower costs via the Inflation
// Reduction Act", "I voted against the tax bill"). Claude reads each sentence (plugins/claim-checker) and says which
// federal bill it is about and which way it says they voted. This script then decides it from the record by the same
// rules truth:auto uses (their final votes on that bill before they said it, in one Congress, all one way) and queues
// it for a person to approve in the review desk (npm run review:desk). Claude never decides whether a claim is true:
// the roll calls do. Nothing counts on the site until a person approves it into data/record-claims.json.
//   npm run claims:check -- --status          how many sentences wait, how many are queued
//   npm run claims:check -- --batch 20        print the next 20 unread sentences (kept in .local/claim-batch.json)
//   npm run claims:check -- --finish          check what Claude saved (.local/claim-checks.json), queue it, mark read
//   npm run claims:check -- --finish --dry-run   print the report, save nothing
// The sentences are the ones npm run truth:find keeps (.local/record-claim-candidates/), so run that first.
// Claude's file: {"checks":[{"n":1,"bill":"117-hr-5376","said":"Yea","name":"the Inflation Reduction Act"},
//   {"n":2,"skip":"a city council vote"}]}. "name" is the words in the sentence that name or describe the bill,
//   copied exactly; "said" is the way the sentence says they voted, Yea or Nay.
// The checks, in place of trust: the sentence is one in the batch; the bill is a federal bill number with its Congress;
// the name is in the sentence word for word and shares a word with one of the bill's own titles (GovInfo; a bill
// number in the name must be that bill's); the record decides, as for truth:auto. A sentence decided, skipped or that
// the record can't decide is marked read (data/claim-check-queue.json), so it isn't read twice.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {recordCheck,namedBills,sentenceKey} from './auto-vote-claims.mjs';
import {billVotes} from './check-vote-claims.mjs';
import {voteviewFiles} from '../src/voteview.mjs';
import {billRecord} from './build-bill-index.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const QUEUE='data/claim-check-queue.json',BATCH='.local/claim-batch.json',INPUT='.local/claim-checks.json',REPORT='.local/claim-check-report.md';
export const CANDIDATES='.local/record-claim-candidates',TITLES='.local/bill-titles.json';
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
const write=(f,v)=>{fs.mkdirSync(path.dirname(path.join(root,f)),{recursive:true});fs.writeFileSync(path.join(root,f),JSON.stringify(v,null,1)+'\n');};
const ABOUT='Vote claims Claude linked to one federal bill and the record decided (scripts/claim-check.mjs), waiting for a person to approve them in the review desk (npm run review:desk); "read" lists the sentences already read, so none is read twice. Nothing here counts on the site until it is approved into data/record-claims.json.';

export {sentenceKey};
export const BILL=/^(\d{2,3})-(hr|s|hjres|sjres|hconres|sconres|hres|sres)-(\d{1,5})$/;
// The words that tell bills apart: "the tax bill" gives tax; "Inflation Reduction Act" gives inflation, reduction.
const STOP=new Set(['the','and','for','act','acts','bill','bills','law','laws','legislation','resolution','measure','package','amendment','amendments','this','that','these','those','with','from','into','our','their','his','her','its','which','who','what','would','will','was','were','has','have','had','been','being','vote','voted','votes','voting','congress','federal','government','year','years','new','first','last']);
export const words=s=>[...new Set(String(s||'').toLowerCase().replace(/[’']/g,'').split(/[^a-z0-9]+/).filter(w=>w.length>=3&&!STOP.has(w)&&!/^\d+$/.test(w)).map(w=>w.length>4&&w.endsWith('es')?w.slice(0,-2):w.length>3&&w.endsWith('s')?w.slice(0,-1):w))];
const plain=s=>String(s||'').toLowerCase().replace(/[“”"’']/g,'').replace(/\s+/g,' ').trim();
// Does the way the sentence names the bill fit the bill? A number in the name must be this bill's; otherwise a word of
// the name must be in one of the bill's titles.
export function titleFits(name,key,titles){
  const [,,t,n]=BILL.exec(key)||[];const nums=namedBills(name);
  if(nums.length)return nums.length===1&&nums[0]===`${t}-${Number(n)}`;
  const have=new Set(titles.flatMap(words));return words(name).some(w=>have.has(w));
}

// The next sentences to read: not decided (data/record-claims.json), queued or read before; spread across people, a
// few each, newest first, so one batch reaches many people.
export function pickBatch(cands,{decided=new Set(),queue={},size=20}={}){
  const skip=new Set([...decided,...(queue.items||[]).map(x=>sentenceKey(x.person,x)),...Object.keys(queue.read||{})]);
  const per=Object.entries(cands).sort(([a],[b])=>a.localeCompare(b)).map(([pid,list])=>(list||[]).filter(x=>x?.text&&x.url&&!skip.has(sentenceKey(pid,x))).map(x=>({person:pid,text:x.text,date:x.date||null,url:x.url,where:x.where||'',bills:x.bills||[]})));
  const out=[];for(let i=0;out.length<size&&per.some(l=>l.length>i);i++)for(const l of per)if(l[i]&&out.length<size)out.push(l[i]);
  return out.map((x,i)=>({n:i+1,...x}));
}
export function batchText(batch,names={}){
  if(!batch.length)return 'No unread sentences: every one npm run truth:find kept has been read.';
  return [`${batch.length} sentences. For each, the federal bill it is about (its Congress, type and number, e.g. 117-hr-5376) and the way it says they voted (Yea or Nay), or skip with the reason.`,'',
    ...batch.map(x=>`[${x.n}] ${names[x.person]||x.person} (${x.person}) · ${x.date||'no date'} · ${x.where}\n    ${x.url}\n    "${x.text}"${x.bills.length?`\n    Bills it names: ${x.bills.join(', ')}`:''}`)].join('\n');
}

// One sentence and what Claude said of it, checked. ctx gives the bill's titles and the person's votes on it.
// {queue: item} | {read: why} | {left: why} (left: not marked read, tried again next time)
export function checkOne(x,c,{titles=null,votes=[],today=new Date().toISOString().slice(0,10)}={}){
  if(c.skip)return {read:`not a claim about their own vote on one bill in Congress: ${String(c.skip).slice(0,160)}`};
  const key=String(c.bill||'').trim().toLowerCase(),m=BILL.exec(key);
  if(!m)return {left:'no bill given as <Congress>-<type>-<number>, e.g. 117-hr-5376'};
  if(Number(m[1])<101||Number(m[1])>Math.floor((Number(String(today).slice(0,4))-1789)/2)+1)return {left:'that Congress is outside the roll calls on file (101st on)'};
  if(!['Yea','Nay'].includes(c.said))return {left:'no way they said they voted (Yea or Nay)'};
  const name=String(c.name||'').trim();
  if(name.length<3||!plain(x.text).includes(plain(name)))return {left:'the name given for the bill isn\'t in the sentence word for word'};
  if(!titles)return {left:'the bill\'s titles couldn\'t be read (GovInfo); tried again next time'};
  if(!titles.length)return {read:`no titles on file for ${key} (GovInfo has bills from 2003 on), so the link can't be checked`};
  if(!titleFits(name,key,titles))return {read:`"${name}" doesn't share a word with ${key}'s titles (${titles.slice(0,2).join('; ')}): the link may be wrong`};
  const d=recordCheck({date:x.date,votes},c.said,v=>v.bill===key,m[2],Number(m[3]));
  if(!d.decision)return {read:`the record can't decide it: ${d.why}`};
  return {queue:{person:x.person,claim:x.text,date:x.date,url:x.url,where:x.where,bill:key,named:name,titles:titles.slice(0,3),said:c.said,
    record:d.record,matches:d.decision==='match',why:d.why,linkedBy:'claude',found:today}};
}

// The bill's own titles: the local bill index when it has the bill, else GovInfo's BILLSTATUS file (no key), kept in
// .local/bill-titles.json. [] when GovInfo has no file for it; null when it couldn't be reached.
export async function titlesOf(key,{fetchImpl=fetch}={}){
  const cache=readIf(TITLES)||{};if(cache[key])return cache[key];
  const [,c,t,n]=BILL.exec(key);let titles=null;
  const idx=path.join(root,'.local','bills',`${c}-${t}.jsonl`);
  if(fs.existsSync(idx)){const line=fs.readFileSync(idx,'utf8').split('\n').find(l=>l.startsWith(`{"id":"${key}"`));if(line){const b=JSON.parse(line);titles=[b.title,...(b.short||[])].filter(Boolean);}}
  if(!titles){
    try{const r=await fetchImpl(`https://www.govinfo.gov/bulkdata/BILLSTATUS/${c}/${t}/BILLSTATUS-${c}${t}${n}.xml`);
      if(r.status===404)titles=[];else if(r.ok){const b=billRecord(await r.text());titles=b?[b.title,...(b.short||[])].filter(Boolean):[];}}catch{titles=null;}
  }
  if(titles?.length){cache[key]=titles;write(TITLES,cache);}
  return titles;
}
// Everyone's Bioguide ID, from the files the site is built from.
function bioguides(){
  const R=readIf('public/research.json')||{},m=new Map();
  for(const p of [...(readIf('public/senate.json')?.senators||[]),...(readIf('public/house.json')?.members||[]),...(R.members||[]),...(R.cands||[])])if(p.bioguide)m.set(p.id,p.bioguide);
  return m;
}
const names=()=>Object.fromEntries((readIf('data/config.json')?.people||[]).map(p=>[p.id,p.name]));
function candidates(){
  const dir=path.join(root,CANDIDATES);if(!fs.existsSync(dir))return null;
  return Object.fromEntries(fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),readIf(`${CANDIDATES}/${f}`)||[]]));
}
function decidedKeys(){
  const out=new Set();for(const [p,list] of Object.entries(readIf('data/record-claims.json')?.people||{}))for(const x of list)out.add(sentenceKey(p,x));return out;
}
export const emptyQueue=()=>({about:ABOUT,built:null,items:[],read:{}});

export async function finish({dry=false,today=new Date().toISOString().slice(0,10),fetchImpl=fetch}={}){
  const batch=readIf(BATCH),input=readIf(INPUT);
  if(!batch?.items?.length)return {report:'Not checked: no batch to finish. Run npm run claims:check -- --batch 20 first.'};
  if(!input||!Array.isArray(input.checks))return {report:`Not checked: ${INPUT} is missing or has no "checks" list. The batch stays unread.`};
  const queue=readIf(QUEUE)||emptyQueue(),bio=bioguides(),files=new Map();
  const load=async(cg,ch)=>{const k=`${ch}${cg}`;if(!files.has(k)){try{files.set(k,await voteviewFiles(cg,{},ch));}catch{files.set(k,null);}}return files.get(k);};
  const queued=[],read=[],left=[],byN=new Map(batch.items.map(x=>[x.n,x]));
  for(const c of input.checks){
    const x=byN.get(Number(c?.n));if(!x){left.push({n:c?.n,why:'not a sentence in the batch'});continue;}
    byN.delete(x.n);
    let titles=null,votes=[],r;
    const m=BILL.exec(String(c.bill||'').trim().toLowerCase());
    if(!c.skip&&m){
      titles=await titlesOf(m[0],{fetchImpl});
      const id=bio.get(x.person);
      if(!id)r={read:'not someone with a vote in Congress on file'};
      else{let reached=0;
        for(const ch of ['H','S']){const fl=await load(Number(m[1]),ch);if(!fl)continue;reached++;
          const mem=(fl.members||[]).find(y=>y.bioguide_id===id);if(mem)votes.push(...billVotes(fl,m[0],mem.icpsr,{congress:Number(m[1]),chamber:ch}));}
        if(!reached)r={left:'Voteview couldn\'t be reached; tried again next time'};}
    }
    r??=checkOne(x,c,{titles,votes,today});
    const k=sentenceKey(x.person,x);
    if(r.queue){queued.push(r.queue);queue.read[k]={at:today,why:'queued for review'};}
    else if(r.read){read.push({...x,why:r.read});queue.read[k]={at:today,why:r.read};}
    else left.push({n:x.n,person:x.person,text:x.text,why:r.left});
  }
  const unanswered=[...byN.values()];
  queue.items=[...(queue.items||[]),...queued];queue.built=today;
  const lines=['# Claim checker report','',`${batch.items.length} sentences in the batch: ${queued.length} decided by the record and queued for review (${queued.filter(q=>q.matches).length} match what they said, ${queued.filter(q=>!q.matches).length} don't), ${read.length} read and left out, ${left.length} not checked${unanswered.length?`, ${unanswered.length} not answered (still unread)`:''}.`,'',
    'Queued claims count on the site only once a person approves them (npm run review:desk).','',
    ...(queued.length?['## Queued',...queued.map(q=>`- **${q.person}**: "${q.claim}" (${q.where}, ${q.date}) ${q.url}\n  Bill: ${q.bill} (${q.titles[0]}). Said ${q.said==='Yea'?'for':'against'}; record: ${q.record.text} **${q.matches?'Matches':'Doesn\'t match'}.**`),'']:[]),
    ...(read.length?['## Read, left out',...read.map(r=>`- ${r.person}: "${r.text.slice(0,140)}": ${r.why}`),'']:[]),
    ...(left.length?['## Not checked (tried again next time)',...left.map(l=>`- ${l.person||''} [${l.n}]: ${l.why}`),'']:[])];
  const report=lines.join('\n');
  if(!dry){
    write(QUEUE,queue);
    if(unanswered.length)write(BATCH,{made:batch.made,items:unanswered});else fs.rmSync(path.join(root,BATCH),{force:true});
    fs.mkdirSync(path.join(root,'.local'),{recursive:true});fs.writeFileSync(path.join(root,REPORT),report+'\n');
  }
  return {queued,read,left,report};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),flag=f=>args.includes(f),arg=(f,d)=>{const i=args.indexOf(f);return i>=0&&args[i+1]&&!args[i+1].startsWith('--')?args[i+1]:d;};
  const queue=readIf(QUEUE)||emptyQueue();
  if(flag('--finish')){const r=await finish({dry:flag('--dry-run')});console.log(r.report);process.exit(0);}
  const cands=candidates();
  if(!cands){console.log('No sentences yet: run npm run truth:find first (it reads the saved campaign text, speeches and statements).');process.exit(1);}
  const all=pickBatch(cands,{decided:decidedKeys(),queue,size:1e9});
  if(flag('--batch')){
    const batch=pickBatch(cands,{decided:decidedKeys(),queue,size:Number(arg('--batch',20))||20});
    write(BATCH,{made:new Date().toISOString(),items:batch});
    console.log(batchText(batch,names()));
    if(batch.length)console.log(`\nSave your answers as ${INPUT}, then run npm run claims:check -- --finish.`);
    process.exit(0);
  }
  console.log(`${all.length} sentences unread for ${new Set(all.map(x=>x.person)).size} people; ${(queue.items||[]).length} claims queued for review; ${Object.keys(queue.read||{}).length} read before.`);
}
