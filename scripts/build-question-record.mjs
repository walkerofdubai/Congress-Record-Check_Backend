// Each member's record on the alignment questions, from the bills coded to them (data/question-bills.json), the bill
// index (.local/bills/, npm run bills:index) and Voteview's roll calls:
//   sponsored a coded bill       -> "s" on the bill's side (its introduction date)
//   cosponsored it (not withdrawn) -> "c" on the bill's side (the date they signed on)
//   voted on it                  -> "y" (Yea: the bill's side) or "n" (Nay: the other side), on a vote that decides the
//                                   bill: passage, suspension, agreeing to the resolution or conference report,
//                                   concurring, cloture, the motion to proceed, a veto override. Motions to recommit,
//                                   amendments, tabling and other procedure don't count (what a Yea means there varies).
//                                   The votes come from the bill's own actions and from Voteview's roll calls that name
//                                   the bill (Voteview's bill_number), each roll call once.
// A question may also code an amendment ("113-hamdt-748", from .local/amendments/): its sponsor and cosponsors take
// its side, and so does each recorded vote on it whose direction the index could tell: a Yea on agreeing to it, waiving
// a point of order against it or cloture on it takes its side, a Yea on tabling it the other side (Nays the reverse).
// A question may also code a roll call that belongs to no bill ("vote:H117-9", e.g. an objection to a state's electoral
// votes): a Yea takes the coded side, a Nay the other.
// A coded bill may name the only roll calls that count for it ([side, why, {votes: ["H117-549"]}]), for a bill number
// that was later reused as the vehicle for something else; and {sponsor: false} when the sponsor brought the measure up
// only to vote it down (as with the 2019 Senate vote on the Green New Deal), so the sponsorship doesn't count.
// Writes .local/question-record.json: {built, questions: {question: {bills: {bill: {side, why, title}}}},
// people: {bioguide: {question: [[bill, kind, date, side]]}}}, and prints how many sitting members each question reaches.
// For the site, for everyone it shows (both chambers and the reviewed profiles), it also writes:
//   public/question-stances.json   each person's points on each question, one credit per bill
//                                  and repeats once (public/question-scores.js recordPoints): [a, b, firstA, lastA,
//                                  firstB, lastB]
//   public/question-evidence/<bioguide>.json   their items on each question, [[bill, kind, date, side]]
//   public/question-meta.json      each coded bill's side, reason and title, by question
//   npm run bills:record
import {issueBills} from '../public/mainstream-issues.js';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {fileURLToPath} from 'node:url';
import {voteviewFiles} from '../src/voteview.mjs';
import {recordPoints,familyOf,QFORMULA} from '../public/question-scores.js';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// The votes that decide a bill, by Voteview's vote_question.
const DECIDES=/^(on (motion to suspend the rules and (pass|agree)|passage|the (joint |concurrent )?resolution|the resolution|agreeing to the (resolution|conference report)|the conference report|motion to concur|concurring|the cloture motion|cloture on the motion to proceed|the motion to proceed|overriding the veto|the bill)|passage, objections)/i;
const PROCEDURE=/recommit|table|previous question|agreeing to the amendment|the amendment$|reconsider|waive|point of order|quorum|adjourn|instruct/i;
export const decidesBill=q=>DECIDES.test(String(q||'').trim())&&!PROCEDURE.test(String(q||''));
export const castSide=(cast,side)=>Number(cast)===1?side:Number(cast)===6?1-side:null;
// How Voteview names a bill in its roll calls: "HR842", "SJRES8", "HRES1096".
// "vote:H117-9" -> {k: "H117", roll: 9}; anything else -> null.
export function voteKey(id){const m=/^vote:([HS]\d+)-(\d+)$/.exec(String(id));return m?{k:m[1],roll:Number(m[2])}:null;}
export const isAmendment=id=>/^\d+-[hs]amdt-\d+$/.test(String(id));
export const voteviewBill=b=>`${String(b.t).toUpperCase()}${b.n}`;
// A bill's roll calls, each once: those its actions list (matched by session and clerk roll number) and those Voteview
// files under the bill. vv: {"H117": {roll: Map("session-clerk" -> roll call), byBill: Map(bill -> [roll calls])}}.
export function billRollcalls(bill,vv,only=null){
  const out=[],seen=new Set(),take=(k,r)=>{const key=`${k}-${r.rollnumber}`;if(seen.has(key)||(only&&!only.includes(key)))return;seen.add(key);out.push({k,r});};
  for(const v of bill.votes||[]){const k=`${v.ch}${v.c}`,r=vv[k]?.roll.get(`${v.session}-${v.roll}`);if(r)take(k,r);}
  for(const ch of ['H','S']){const k=`${ch}${bill.c}`;for(const r of vv[k]?.byBill?.get(voteviewBill(bill))||[])take(k,r);}
  return out;
}

// An amendment's recorded votes whose direction is known, each once: [{k: "H113", r: roll call, yea: true|false}].
export function amendmentRollcalls(a,vv,only=null){
  const out=[],seen=new Set();
  for(const v of a.votes||[]){if(v.yea==null)continue;const k=`${v.ch}${v.c}`,r=vv[k]?.roll.get(`${v.session}-${v.roll}`);if(!r)continue;
    const key=`${k}-${r.rollnumber}`;if(seen.has(key)||(only&&!only.includes(key)))continue;seen.add(key);out.push({k,r,yea:v.yea});}
  return out;
}

// One member's items from one coded bill: their sponsorship or cosponsorship. (Votes are added from Voteview.)
export function billItems(bill,side,opt={}){
  const out=[];
  if(bill.sponsor?.id&&opt?.sponsor!==false)out.push([bill.sponsor.id,'s',bill.intro]);
  for(const c of bill.cosponsors||[])if(!c.out)out.push([c.id,'c',c.date||bill.intro]);
  return out.map(([id,kind,date])=>({id,kind,date,side}));
}

// The Congresses whose bills are coded but which have no file in the bill index (.local/bills/<congress>-<type>.jsonl).
export function indexGaps(ids,files){
  const have=new Set([...files].map(f=>Number(String(f).split('-')[0])).filter(Boolean));
  return [...new Set([...ids].map(id=>Number(String(id).split('-')[0])).filter(c=>c&&!have.has(c)))].sort((a,b)=>a-b);
}

async function main(){
  const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
  const coded=read('data/question-bills.json'),Q=read('public/questions.json');
  const want=new Set();const voteKeys=new Set();
  for(const [q,bills] of Object.entries(coded))if(q!=='about')for(const id of Object.keys(bills)){const v=voteKey(id);if(v)voteKeys.add(v.k);else want.add(id);}
  const bills=new Map();
  for(const sub of ['bills','amendments']){const dir=path.join(ROOT,'.local',sub);if(!fs.existsSync(dir))continue;
    for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.jsonl')))
      for await(const line of readline.createInterface({input:fs.createReadStream(path.join(dir,f)),crlfDelay:Infinity})){
        if(!line)continue;const id=line.slice(7,line.indexOf('"',7));if(want.has(id)&&!bills.has(id))bills.set(id,JSON.parse(line));
      }}
  const missing=[...want].filter(id=>!bills.has(id));if(missing.length)console.log(`Not in the bill index: ${missing.join(', ')}`);
  // A Congress with coded bills but no bill index files here: writing now would drop every action on its bills from the
  // records (as on Dec. 2, 2026, when a rebuild with only part of the index cut the issue evidence by more than half).
  const gaps=indexGaps(want,fs.existsSync(path.join(ROOT,'.local','bills'))?fs.readdirSync(path.join(ROOT,'.local','bills')):[]);
  if(gaps.length&&!process.argv.includes('--partial')){console.error(`The bill index here has no files for the ${gaps.join(', ')} Congress${gaps.length===1?'':'es'}, where bills are coded: run npm run bills:index first (or pass --partial to write anyway). Nothing written.`);process.exitCode=1;return;}
  // Voteview: each needed Congress and chamber once.
  const need=new Set();for(const b of bills.values()){need.add(`H${b.c}`);need.add(`S${b.c}`);for(const v of b.votes||[])need.add(`${v.ch}${v.c}`);}
  for(const k of voteKeys)need.add(k);
  const vv={};
  for(const k of need){
    const f=await voteviewFiles(Number(k.slice(1)),process.env,k[0]);
    // (some years' vote files write member IDs as "14009.0", so they're matched as numbers)
    const roll=new Map(),byBill=new Map(),byNumber=new Map(),bio=new Map(),cast=new Map();
    for(const r of f.rollcalls){byNumber.set(Number(r.rollnumber),r);roll.set(`${r.session}-${r.clerk_rollnumber}`,r);if(r.bill_number){const a=byBill.get(r.bill_number)||[];a.push(r);byBill.set(r.bill_number,a);}}
    for(const m of f.members)if(m.bioguide_id)bio.set(Number(m.icpsr),m.bioguide_id);
    for(const v of f.votes){const a=cast.get(v.rollnumber)||[];a.push([v.icpsr,v.cast_code]);cast.set(v.rollnumber,a);}
    vv[k]={roll,byBill,byNumber,bio,cast};console.log(`Voteview ${k}: ${f.rollcalls.length} roll calls`);
  }
  const people={},questions={};let votesUsed=0,votesSkipped=0;
  const add=(id,q,item)=>{((people[id]||={})[q]||=[]).push(item);};
  for(const [q,list] of Object.entries(coded)){
    if(q==='about')continue;questions[q]={bills:{}};
    for(const [id,[side,why,opt]] of Object.entries(list)){
      const vk=voteKey(id);
      if(vk){const f=vv[vk.k],r=f?.byNumber.get(vk.roll);if(!r){console.log(`Roll call not found: ${id}`);continue;}
        questions[q].bills[id]={side,why,title:r.vote_desc||why};votesUsed++;
        for(const [icpsr,code] of f.cast.get(r.rollnumber)||[]){const s=castSide(code,side),bg=f.bio.get(Number(icpsr));if(s==null||!bg)continue;add(bg,q,[id,Number(code)===1?'y':'n',r.date,s]);}
        continue;}
      const b=bills.get(id);if(!b)continue;questions[q].bills[id]={side,why,title:isAmendment(id)?b.purpose||why:b.short?.[0]||b.title};
      for(const it of billItems(b,side,opt))add(it.id,q,[id,it.kind,it.date,it.side]);
      if(isAmendment(id)){
        for(const {k,r,yea} of amendmentRollcalls(b,vv,opt?.votes||null)){votesUsed++;const f=vv[k],s0=yea?side:1-side;
          for(const [icpsr,code] of f.cast.get(r.rollnumber)||[]){const s=castSide(code,s0),bg=f.bio.get(Number(icpsr));if(s==null||!bg)continue;add(bg,q,[`${id}#${k}-${r.rollnumber}`,Number(code)===1?'y':'n',r.date,s]);}
        }
        continue;}
      for(const {k,r} of billRollcalls(b,vv,opt?.votes||null)){
        if(!decidesBill(r.vote_question)){votesSkipped++;continue;}votesUsed++;const f=vv[k];
        for(const [icpsr,code] of f.cast.get(r.rollnumber)||[]){const s=castSide(code,side),bg=f.bio.get(Number(icpsr));if(s==null||!bg)continue;add(bg,q,[`${id}#${k}-${r.rollnumber}`,Number(code)===1?'y':'n',r.date,s]);}
      }
    }
  }
  const built=new Date().toISOString().slice(0,10);
  fs.writeFileSync(path.join(ROOT,'.local','question-record.json'),JSON.stringify({built,questions,people}));
  writePublic({built,questions,people,read});
  // How far each question reaches among sitting members.
  const sitting=[...read('public/senate.json').senators,...read('public/house.json').members].map(m=>m.bioguide).filter(Boolean);
  console.log(`${votesUsed} deciding votes used, ${votesSkipped} procedural votes left out.`);
  for(const q of Object.keys(questions)){
    const reached=sitting.filter(id=>people[id]?.[q]);let a=0,b=0;
    for(const id of reached){const items=people[id][q];const s=items.reduce((t,[,,,side])=>t+(side===0?1:-1),0);if(s>0)a++;else if(s<0)b++;}
    const sides=Q.questions.find(x=>x.id===q)?.sides||['A','B'];
    console.log(`${q}: ${Object.keys(questions[q].bills).length} bills; ${reached.length} of ${sitting.length} sitting members have a record (${a} lean ${sides[0]}, ${b} lean ${sides[1]}).`);
  }
}
// The site's files (see the top of this file), for the people it shows.
function writePublic({built,questions,people,read}){
  const R=read('public/research.json'),shown=new Set(),profiled=new Set([...R.members,...(R.cands||[]),...(R.featured||[])].map(p=>p?.bioguide).filter(Boolean));
  for(const p of [...read('public/senate.json').senators,...read('public/house.json').members,...R.members,...(R.cands||[]),...(R.featured||[])])if(p?.bioguide)shown.add(p.bioguide);
  const dir=path.join(ROOT,'public','question-evidence');fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  const stances={};let files=0;
  for(const bg of [...shown].sort()){const pq=people[bg];if(!pq)continue;const st={},ev={};
    for(const [q,items] of Object.entries(pq)){
      // (repeats count once: a bill's family from the same title the page shows, public/question-meta.json)
      const p=recordPoints(items.map(([ref,kind,date,side])=>({ref,kind,date,side})),{family:id=>familyOf(id,questions[q]?.bills?.[id]?.title)});
      // (the vote dates only for the reviewed profiles, whose statements the contradiction rule checks)
      if(p.a||p.b)st[q]=profiled.has(bg)?[p.a,p.b,p.firstA,p.lastA,p.firstB,p.lastB]:[p.a,p.b];
      ev[q]=items.slice().sort((x,y)=>String(y[2]).localeCompare(String(x[2])));
    }
    stances[bg]=st;fs.writeFileSync(path.join(dir,`${bg}.json`),JSON.stringify(ev));files++;}
  const coded=Object.fromEntries(Object.keys(questions).map(q=>[q,Object.keys(questions[q].bills).length]).filter(([,n])=>n));
  fs.writeFileSync(path.join(ROOT,'public','question-stances.json'),JSON.stringify({about:'Each person\'s points on each alignment question from the bills, amendments and roll calls coded to it (data/question-bills.json), one credit per bill and repeats once (a reintroduced bill\'s (co)sponsorship, votes on one bill in one Congress): {bioguide: {question: [points for sides[0], points for sides[1], and, for the reviewed profiles, the first and latest vote toward sides[0] and toward sides[1]]}}. coded: how many bills, amendments and roll calls are coded to each question. Written by scripts/build-question-record.mjs; the stances, leans and matches are worked out in public/question-scores.js.',formula:QFORMULA,built,coded,people:stances}));
  const meta={};for(const [q,{bills}] of Object.entries(questions))meta[q]=Object.fromEntries(Object.entries(bills).map(([id,b])=>[id,[b.side,b.why,b.title]]));
  fs.writeFileSync(path.join(ROOT,'public','question-meta.json'),JSON.stringify({about:'Each coded bill, amendment or roll call on each alignment question: [side, why, title]. Written by scripts/build-question-record.mjs.',built,questions:meta}));
  // The bills that count for each narrowed mainstream issue on the Ideology tab (public/mainstream-issues.js), so the page
  // can count them without loading question-meta.json.
  fs.writeFileSync(path.join(ROOT,'public','mainstream-issues.json'),JSON.stringify({about:'The coded bills that count for each narrowed mainstream issue, with their titles so a reintroduced bill counts once (public/mainstream-issues.js). Written by scripts/build-question-record.mjs.',built,bills:issueBills(meta)}));
  console.log(`Site files: stances for ${Object.keys(stances).length} people, ${files} evidence files, ${Object.keys(coded).length} coded questions.`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exit(1);});
