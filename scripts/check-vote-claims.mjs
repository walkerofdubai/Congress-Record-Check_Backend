// Each vote claim's roll calls (Trustworthy's Truthful Statements, since Dec. 2, 2026): for every sentence npm run
// truth:find kept (someone saying how they voted on a bill they name), every roll call on that bill in Voteview (free,
// no key) and how they voted on each, for a reviewer to decide whether the claim matches the record. A bill number
// names a bill in the Congress of the claim's date, or in one of the four before it (a 2018 campaign page citing a 2012
// vote), so each of those is tried; the reviewer matches the bill's title to the claim.
//   npm run truth:votes                     everyone with vote claims (.local/record-claim-candidates/)
//   npm run truth:votes -- ossoff --print   just these people, listed
// Writes .local/vote-claim-checks/<id>.json: [{text, date, url, where, bills, votes: [{bill, congress, chamber, roll,
// date, question, final, description, cast, result, url}]}]. The reviewer adds the decided ones to data/record-claims.json.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {voteviewFiles,CAST} from '../src/voteview.mjs';
import {decidesBill} from './state-acts.mjs';
import {plainNumber} from './export-state-records.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
// Voteview's bill_number ("HR4405", "S5", "HJRES7") for a key ("119-hr-4405").
export const voteviewBill=key=>{const [,t,n]=String(key).split('-');return `${String(t||'').toUpperCase()}${n||''}`;};
// A vote that decides the bill itself (passage, agreeing to a resolution, to the other chamber's version or to the
// conference report, a veto override), not an amendment, a procedural motion or a motion to recommit: the one a claim like "I voted for it" is about.
export const finalVote=q=>/passage|suspend the rules and (pass|agree)|agreeing to the resolution|concur|conference report|veto/i.test(String(q||''))&&!/recommit|instruct|table|reconsider|adjourn|amendment to/i.test(String(q||''));
// The roll calls on a bill (key) in one chamber's files, and how the member (their Voteview ICPSR number) voted on each.
export function billVotes(files,key,icpsr,{congress,chamber}={}){
  // Numbers compared as numbers: some Congresses' files write them as "10713.0".
  const bill=voteviewBill(key),votes=new Map((files.votes||[]).filter(v=>Number(v.icpsr)===Number(icpsr)).map(v=>[Number(v.rollnumber),CAST[Number(v.cast_code)]||'Not a member']));
  return (files.rollcalls||[]).filter(r=>String(r.bill_number||'').toUpperCase()===bill).map(r=>({bill:key,congress,chamber,roll:Number(r.rollnumber),date:String(r.date||'').slice(0,10),
    question:r.vote_question||'',final:finalVote(r.vote_question),description:String(r.vote_desc||r.dtl_desc||'').slice(0,200),result:r.vote_result||'',cast:votes.get(Number(r.rollnumber))||'Not a member',
    url:`https://voteview.com/rollcall/R${chamber}${congress}${String(Number(r.rollnumber)).padStart(4,'0')}`}));
}
// A state legislature bill a claim names ("HB 1234"), looked up in their state record (data/state-records/<id>.json;
// since Dec. 2, 2026): the bill with that number in the six years up to the claim, their role on it, and their votes on
// it, each marked final when it decides the bill (passage, third reading, enactment, concurring, a veto override).
export function stateBillVotes(rec,number,date){
  const y=Number(String(date||'').slice(0,4))||9999,want=plainNumber(number);
  return (rec?.bills||[]).filter(b=>plainNumber(b.identifier)===want&&Number(b.year)<=y&&Number(b.year)>=y-6).flatMap(b=>{
    const base={bill:b.key,congress:null,chamber:'state',description:String(b.title||'').slice(0,200),url:b.url||null,role:b.role||null};
    const v=(b.votes||[]).filter(x=>x.option==='yes'||x.option==='no').map(x=>({...base,roll:null,date:x.date||null,question:x.motion||'',final:decidesBill(x.motion),result:x.result||'',cast:x.option==='yes'?'Yea':'Nay'}));
    return v.length?v:[{...base,roll:null,date:b.date||null,question:b.role?`${b.role==='sponsor'?'Sponsored':'Cosponsored'} it`:'On their record',final:false,result:'',cast:'No vote on file'}];});
}
const congressOf=d=>Math.floor((Number(String(d||'2026').slice(0,4))-1789)/2)+1;

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const only=process.argv.slice(2).filter(a=>!a.startsWith('--')),print=process.argv.includes('--print');
  const dir=path.join(root,'.local','record-claim-candidates'),out=path.join(root,'.local','vote-claim-checks');
  if(!fs.existsSync(dir)){console.log('No candidates yet: run npm run truth:find first.');process.exit(1);}
  fs.mkdirSync(out,{recursive:true});
  const R=readIf('public/research.json')||{},people=new Map();
  for(const p of [...(readIf('public/senate.json')?.senators||[]),...(readIf('public/house.json')?.members||[]),...(R.members||[]),...(R.cands||[])])people.set(p.id,{...(people.get(p.id)||{}),...p});
  const files=new Map(),load=async(c,ch)=>{const k=`${ch}${c}`;if(!files.has(k)){try{files.set(k,await voteviewFiles(c,{},ch));}catch(e){console.warn(`Voteview ${k}: ${e.message}`);files.set(k,null);}}return files.get(k);};
  let claims=0,found=0,n=0;
  for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort()){
    const id=f.slice(0,-5);if(only.length&&!only.includes(id))continue;
    const p=people.get(id),stateRec=readIf(`data/state-records/${id}.json`);if(!p?.bioguide&&!stateRec)continue;
    const list=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')).filter(c=>c.bills?.length||c.stateBills?.length),checked=[];
    for(const c of list){
      const votes=[];
      if(stateRec)for(const n of c.stateBills||[])votes.push(...stateBillVotes(stateRec,n,c.date));
      if(p?.bioguide)for(const key of c.bills||[]){
        const [kc,t,num]=key.split('-'),base=Number(kc)||congressOf(c.date),tries=[...new Set([Number(kc),base-1,base-2,base-3,base-4])].filter(x=>x>=101);
        for(const cg of tries)for(const ch of ['H','S']){
          const fl=await load(cg,ch);if(!fl)continue;
          const m=(fl.members||[]).find(x=>x.bioguide_id===p.bioguide);if(!m)continue;
          votes.push(...billVotes(fl,`${cg}-${t}-${num}`,m.icpsr,{congress:cg,chamber:ch}));
        }
      }
      claims++;if(votes.length)found++;
      checked.push({...c,votes});
    }
    if(!checked.length)continue;n++;
    fs.writeFileSync(path.join(out,`${id}.json`),JSON.stringify(checked));
    if(print){console.log(`## ${id}`);for(const c of checked){console.log(`  ${c.date} "${c.text.slice(0,200)}"`);for(const v of c.votes.some(v=>v.final)?c.votes.filter(v=>v.final):c.votes)console.log(`     ${v.cast} · ${v.bill} ${v.chamber} roll ${v.roll} ${v.date}: ${v.question} (${v.result})`);}}
  }
  console.log(`Wrote .local/vote-claim-checks/: ${claims} vote claims naming a bill for ${n} people, ${found} with roll calls on it. A reviewer decides each (data/record-claims.json).`);
}
