// State legislature records as stances on the alignment questions (Nov. 26, 2026): what members-elect, and profiles
// who served in a state legislature, did there, from their bills (data/state-records/<id>.json, npm run state:export).
//
// Each bill is tagged by hand with the question it decides and the side passing it would take, in
// data/question-state-acts.json: {about, people: {person: {question: [[side the bill takes, bill key]]}}}. What the
// person did then gives their side: sponsoring or cosponsoring it takes the bill's side; a yes vote takes it and a no
// vote the other side; other votes (absent, not voting) count for nothing. Their actions count like a member of
// Congress's (public/question-scores.js QPOINTS: sponsored 1.5, cosponsored 1, a state vote 1; one credit per bill).
//   npm run state:acts -- --queue shah ortiz   for tagging: each bill whose title names a question's search phrases
//                                              (data/question-search.json), with the questions it may be about
//   npm run state:acts                         checks the tags and writes public/question-state.json for the site:
//                                              {person: {question: [[side, kind, date, title, link, why]]}}
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {searchTests} from './question-statements.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
const readIf=f=>{try{return read(f);}catch{return null;}};
export const TAGS='data/question-state-acts.json',OUT='public/question-state.json',RECORDS='data/state-records';
const STATES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};

// The questions a bill's title may be about: those whose search phrases it names, without the ones that rule it out.
export function billQuestions(title,tests){
  const t=String(title||'').toLowerCase();if(!t)return [];
  return tests.filter(x=>x.re.some(r=>r.test(t))&&!x.not.some(r=>r.test(t))).map(x=>x.q);
}
// A bill key without LegiScan's zero padding ("SC-S0275-2025" -> "SC-S275-2025"), so a tag finds the bill however the
// sources spelled its number (since Dec. 2, 2026).
export const plainKey=k=>String(k||'').replace(/^([A-Z]{2})-([A-Z]+)0+(\d)/,'$1-$2$3');
const VOTE={yes:'yes',yea:'yes',aye:'yes',y:'yes',no:'no',nay:'no',n:'no'};
// A state vote counts only when it decides the bill, as in Congress (since Dec. 2, 2026): passage, third reading,
// enactment, concurring with the other chamber, a veto override. A "no" on a motion to table or postpone a bill is a
// vote for it, and amendments, committee votes and other procedure say nothing clear about the bill, so they're left
// out. A vote with no motion named is counted.
// Iowa's journals ask "Shall the bill pass?" and, for a bill changed on the way, "Shall the bill as amended pass?" (since
// Dec. 3, 2026): passage, though the wording names an amendment.
export function decidesBill(motion){
  const m=String(motion||'');if(!m.trim())return true;
  if(/non-?concur|recede/i.test(m))return false;
  if(/concur|repass|veto|final passage|enact/i.test(m))return true;
  if(/\bshall the (?:bill|joint resolution|resolution)\b[^?]{0,80}\bpass\b/i.test(m)&&!/amendment\b(?! to)|\btable|postpone|reconsider|recommit|refer/i.test(m.replace(/as amended(?: by the (?:house|senate))?/ig,'')))return true;
  return /(third|3rd) (reading|time|consideration)|\bpassage\b|\bpassed?\b/i.test(m)&&!/amend|table|postpone|reconsider|recommit|refer|ruling|substitute|suspense|committee|do pass|\brpt\b|report/i.test(m);
}
// What one person did on one tagged bill, as stance items: [[side, kind, date, title, link, why]].
export function billActions(bill,side){
  const out=[],st=STATES[bill.state]||bill.state,title=`${bill.state} ${bill.identifier}${bill.year?` (${bill.year})`:''}${bill.title?`: ${bill.title}`:''}`;
  if(bill.role==='sponsor'||bill.role==='cosponsor')out.push([side,bill.role==='sponsor'?'s':'c',bill.date||null,title,bill.url||null,`${bill.role==='sponsor'?'Sponsored':'Cosponsored'} it in the ${st} legislature.`]);
  for(const v of bill.votes||[]){const o=VOTE[String(v.option||'').toLowerCase()];if(!o||!decidesBill(v.motion))continue;
    out.push([o==='yes'?side:1-side,'state',v.date||null,title,bill.url||null,`Voted ${o} in the ${st} legislature${v.motion?` on: ${String(v.motion).slice(0,120)}`:''}.`]);}
  return out;
}
// Checks the tags against the questions and the exported bills; {problems, out} with out as public/question-state.json's people.
// A person's tags: their own (people) and, since Dec. 2, 2026, each bill tagged once for everyone (bills: {bill key:
// [[question, side]]}) that's on their record, as {question: [[side, bill key]]}, each bill once per question.
export function personTags(own,shared,rec){
  const out={};const add=(q,side,key)=>{const l=(out[q]||=[]);if(!l.some(x=>x[1]===key))l.push([side,key]);};
  for(const [q,list] of Object.entries(own||{}))for(const [side,key] of list)add(q,side,key);
  if(shared&&rec){const sh={};for(const [k,v] of Object.entries(shared))sh[plainKey(k)]=v;for(const b of rec.bills||[])for(const [q,side] of sh[plainKey(b.key)]||[])add(q,side,b.key);}
  return out;
}
export function buildStateActs(tags,{questions,records}){
  const problems=[],out={},qs=new Set(questions.map(q=>q.id));
  for(const [pid,byQ] of Object.entries(tags||{})){
    const rec=records(pid);if(!rec){problems.push(`${pid}: no exported state records (npm run state:export)`);continue;}
    const bills=new Map(rec.bills.flatMap(b=>[[plainKey(b.key),b],[b.key,b]]));
    for(const [qid,list] of Object.entries(byQ)){
      if(!qs.has(qid)){problems.push(`${pid}: unknown question ${qid}`);continue;}
      for(const [side,key] of list){
        if(![0,1].includes(side)){problems.push(`${pid} ${qid}: side must be 0 or 1`);continue;}
        const b=bills.get(key)||bills.get(plainKey(key));if(!b){problems.push(`${pid} ${qid}: no bill ${key} in their records`);continue;}
        const items=billActions(b,side);if(items.length)((out[pid]||={})[qid]||=[]).push(...items);
      }
      out[pid]?.[qid]?.sort((a,b)=>String(b[2]).localeCompare(String(a[2])));
    }
  }
  return {problems,out};
}

// The profile's copy of a state record (public/state-records/<id>.json, since Dec. 2, 2026), so the bills and votes show
// without the live refresh: each bill they sponsored or cosponsored, newest first, with only the votes that decide it and
// the questions it's tagged to (tags: their rows in data/question-state-acts.json). Short keys keep it small:
// {person, name, built, bills: [{k key, s state, i identifier, y year, t title, r role, d date, u link, v: [[date, yes|no,
// motion]], q: [[question, side]]}]}.
export function publicRecord(rec,tags){
  const byBill={};for(const [q,list] of Object.entries(tags||{}))for(const [side,key] of list)(byBill[plainKey(key)]||=[]).push([q,side]);
  const bills=(rec.bills||[]).map(b=>{const v=(b.votes||[]).map(x=>[x.date||null,VOTE[String(x.option||'').toLowerCase()],String(x.motion||'').replace(/\s*R[CV]\s*#\s*\d+\s*$/,'')]).filter((x,i,a)=>x[1]&&decidesBill(x[2])&&a.findIndex(y=>y.join('|')===x.join('|'))===i);
    return {k:b.key,s:b.state,i:b.identifier,y:b.year,t:b.title,r:b.role||null,d:b.date||null,u:b.url||null,...(v.length?{v}:{}),...(byBill[plainKey(b.key)]?{q:byBill[plainKey(b.key)]}:{})};});
  bills.sort((a,b)=>String(b.d||'').localeCompare(String(a.d||'')));
  return {person:rec.person,name:rec.name,built:rec.built,bills};
}

function main(){
  const args=process.argv.slice(2);
  if(args.includes('--queue')){
    const searches=read('data/question-search.json');delete searches.about;const tests=searchTests(searches);
    const dir=path.join(ROOT,RECORDS),only=args.filter(a=>!a.startsWith('--'));
    const ids=fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).filter(id=>!only.length||only.includes(id)):[];
    if(!ids.length){console.log('No exported state records yet: run npm run state:export on the computer that runs npm start, and push data/state-records/.');return;}
    // --by-bill: each bill once, with everyone on the site who sponsored, cosponsored or voted on it, for tagging once
    // under "bills" (since Dec. 2, 2026).
    if(args.includes('--by-bill')){const by=new Map();
      for(const id of ids){const r=read(`${RECORDS}/${id}.json`);for(const b of r.bills){const qs=billQuestions(b.title,tests);if(!qs.length)continue;
        const e=by.get(b.key)||by.set(b.key,{b,qs,who:[]}).get(b.key);e.who.push(`${id} (${[b.role,...(b.votes||[]).filter(v=>decidesBill(v.motion)).map(v=>`voted ${v.option}`)].filter(Boolean).join(', ')||'listed'})`);}}
      for(const [key,{b,qs,who}] of [...by].sort((x,y)=>y[1].who.length-x[1].who.length||x[0].localeCompare(y[0])))console.log(`${qs.join(',')} | ${key} | ${who.join('; ')} | ${String(b.title||'').slice(0,300)}`);
      return;}
    for(const id of ids.sort()){
      const r=read(`${RECORDS}/${id}.json`),lines=[];
      for(const b of r.bills){const qs=billQuestions(b.title,tests);if(!qs.length)continue;
        const did=[b.role,...(b.votes||[]).map(v=>`voted ${v.option}`)].filter(Boolean).join(', ')||'listed';
        lines.push(`${qs.join(',')} | ${b.key} | ${did} | ${b.date||b.year||''} | ${String(b.title||'').slice(0,300)}`);}
      console.log(`## ${id} (${r.name}): ${lines.length} of ${r.bills.length} bills name a question's topic`);for(const l of lines)console.log(l);
    }
    return;
  }
  const file=readIf(TAGS)||{},own=file.people||{},shared=file.bills||{},tags={};
  const ids=new Set([...Object.keys(own),...(Object.keys(shared).length&&fs.existsSync(path.join(ROOT,RECORDS))?fs.readdirSync(path.join(ROOT,RECORDS)).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)):[])]);
  // Since Dec. 18, 2026 the state record of a sitting member from before Congress (scripts/state-service.mjs) counts in
  // Ideology like anyone's once tagged. It still counts in no other score (scripts/build-state-pvp.mjs).
  for(const id of ids){const t=personTags(own[id],shared,readIf(`${RECORDS}/${id}.json`));if(Object.keys(t).length)tags[id]=t;}
  const {problems,out}=buildStateActs(tags,{questions:read('public/questions.json').questions,records:id=>readIf(`${RECORDS}/${id}.json`)});
  if(problems.length){console.error(problems.join('\n'));process.exit(1);}
  fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify({about:'What members-elect, and profiles who served in a state legislature, did there on the alignment questions: {person: {question: [[side, kind (s sponsored, c cosponsored, state a vote), date, bill, link, what they did]]}}. Each bill tagged by hand in data/question-state-acts.json with the side it takes; written by npm run state:acts (scripts/state-acts.mjs). Counted in public/question-scores.js like a member of Congress\'s bills and votes.',
    built:new Date().toISOString().slice(0,10),people:out}));
  const pub=path.join(ROOT,'public','state-records');fs.mkdirSync(pub,{recursive:true});let written=0;
  for(const f of fs.existsSync(path.join(ROOT,RECORDS))?fs.readdirSync(path.join(ROOT,RECORDS)).filter(f=>f.endsWith('.json')):[]){
    const rec=read(`${RECORDS}/${f}`);fs.writeFileSync(path.join(pub,f),JSON.stringify(publicRecord(rec,tags[rec.person||f.slice(0,-5)])));written++;}
  const n=Object.values(out).reduce((t,b)=>t+Object.values(b).reduce((u,l)=>u+l.length,0),0);
  console.log(`Wrote public/state-records/ for ${written} people.`);
  console.log(`${n} state actions for ${Object.keys(out).length} people on ${new Set(Object.values(out).flatMap(Object.keys)).size} questions.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
