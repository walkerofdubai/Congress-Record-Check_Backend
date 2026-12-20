// The review queue for interview and press Q&A answers on the Stance on Mainstream Issues items (since Dec. 16, 2026).
// The weekly interview finder (docs/INTERVIEW_FINDER.md) appends to data/interview-queue.json; nothing reaches the site until
// the owner sets an item's status to "approved". This file checks the queue so a bad entry can't slip in:
//   node scripts/interview-queue.mjs            check the file, print counts, exit 1 on any problem
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MAINSTREAM_ISSUES} from '../public/mainstream-issues.js';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const QUEUE='data/interview-queue.json';
export const ISSUES=[...MAINSTREAM_ISSUES.liberal,...MAINSTREAM_ISSUES.conservative].map(x=>x.label);
export const STATUSES=['pending','approved','rejected'];
// direct = their own words in the transcript or video; reported = a news story says they answered yes or no (quoted or not)
export const KINDS=['direct','reported'];
const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
export function knownPeople(){
  const ids=new Set();
  for(const [f,k] of [['public/senate.json','senators'],['public/house.json','members'],['public/members-elect.json','members']])
    try{for(const p of read(f)[k]||[])if(p.id)ids.add(p.id);}catch{}
  return ids;
}
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s));
// Problems with one item (an empty list means it is fine).
export function problems(it,people=knownPeople(),today=new Date().toISOString().slice(0,10)){
  const p=[];
  if(!people.has(it.person))p.push(`unknown person "${it.person}"`);
  if(!ISSUES.includes(it.issue))p.push(`unknown issue "${it.issue}"`);
  if(!['support','oppose'].includes(it.side))p.push('side must be "support" or "oppose" (a lean or a dodge is not an answer)');
  if(!KINDS.includes(it.kind))p.push('kind must be direct or reported');
  if(!STATUSES.includes(it.status))p.push('status must be pending, approved or rejected');
  if(String(it.asked||'').trim().length<10)p.push('asked: the question as put to them, naming the issue, is required');
  if(String(it.quote||'').trim().length<2)p.push('quote is required (their exact words, or for a reported answer the sentence that says what they answered)');
  if(!/^https:\/\/[^\s/]+\.[^\s/]+\//.test(String(it.url||'')))p.push('url must be an https link to the interview or story');
  if(!isDate(it.date||''))p.push('date must be YYYY-MM-DD, the day of the interview');
  else if(it.date>today)p.push('date is in the future');
  if(!it.outlet)p.push('outlet is required');
  if(!isDate(it.found||''))p.push('found must be YYYY-MM-DD');
  return p;
}
// The same answer found twice: same person, issue, link or same person, issue and day.
export const dupKey=it=>`${it.person}|${it.issue}|${it.date}`;
export function check(q,people=knownPeople()){
  const out=[],seenUrl=new Set(),seen=new Set();
  for(const it of q.items||[]){
    const p=problems(it,people);
    if(seenUrl.has(it.person+'|'+it.issue+'|'+it.url)||seen.has(dupKey(it)))p.push('duplicate');
    seenUrl.add(it.person+'|'+it.issue+'|'+it.url);seen.add(dupKey(it));
    if(p.length)out.push({id:it.id,problems:p});
  }
  return out;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const q=read(QUEUE),bad=check(q),n=s=>(q.items||[]).filter(x=>x.status===s).length;
  console.log(`${(q.items||[]).length} items: ${n('pending')} pending, ${n('approved')} approved, ${n('rejected')} rejected`);
  for(const b of bad)console.log(`  ${b.id}: ${b.problems.join('; ')}`);
  process.exit(bad.length?1:0);
}
