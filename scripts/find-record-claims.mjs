// Candidates for Trustworthy's own-record checks (since Dec. 2, 2026): sentences where someone says how they voted ("I
// voted to…", "I voted against…", "I never voted for…", or their campaign saying "Jon voted…"), from their campaign
// text, their floor speeches and the statements the local refresh collected (data/campaign-text, data/record-statements,
// data/collected-statements), with any bills named. Only vote claims count (the owner's call, Dec. 2, 2026): "I
// introduced…" or "I cosponsored…" is nearly always true, so counting it would only pad the score. npm run truth:votes
// looks up their vote on each named bill (Voteview); a reviewer decides each and adds it to data/record-claims.json
// ({people: {id: [{type: 'vote', claim, date, url, where, record: {text, url}, matches, note, reviewed}]}}); npm run
// truth:build counts it: matches 1, doesn't 0.
//   npm run truth:find                      everyone with text
//   npm run truth:find -- ossoff --print    just these people, listed
// Writes .local/record-claim-candidates/<id>.json: [{text, date, url, where, bills}], newest first.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {sentences,billNumbers,surnameOf,ALIASES} from '../src/promise-finder.mjs';
// Bills named by a well-known name ("the Inflation Reduction Act"), as keys.
const aliasesIn=t=>{const s=` ${String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ')} `;return ALIASES.filter(([n])=>s.includes(` ${n} `)).map(([,k])=>k);};
import {campaignDocs,collectedDocs} from './question-statements.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
const ACTS=String.raw`(?:voted|cast (?:my|his|her|the deciding) vote|never voted|has never voted|have never voted)`;
// Does this sentence say how they voted? names: their surname and first or short name (campaign sites write about them
// in the third person).
export function recordClaimIn(sentence,names=[]){
  const subj=['I',"I've",'I have',...names.filter(Boolean)].map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  return new RegExp(String.raw`\b(?:${subj})\s+(?:also\s+|proudly\s+|already\s+|recently\s+|repeatedly\s+|consistently\s+|have\s+|has\s+|then\s+)*${ACTS}\b`).test(String(sentence||''));
}
// State legislature bills named in a sentence (since Dec. 2, 2026): "HB 1234", "H.B. 1234", "SB 31", "LD 1619", "HF 281",
// "AB 5", "HJR 12", as "HB 1234" (federal "H.R." and "S." numbers are left to billNumbers).
export function stateBillsIn(t){
  const out=new Set();
  for(const m of String(t||'').matchAll(/\b(H\.?\s?J\.?\s?R|S\.?\s?J\.?\s?R|H\.?\s?C\.?\s?R|H\.?\s?B|S\.?\s?B|L\.?\s?D|H\.?\s?F|S\.?\s?F|A\.?\s?B)\.?\s?(\d{1,5})\b/g))out.add(`${m[1].replace(/[^A-Za-z]/g,'').toUpperCase()} ${Number(m[2])}`);
  return [...out];
}
// One person's candidates from their documents ([{text, date, url, where}]).
export function recordClaims(docs,names=[]){
  const out=[],seen=new Set();
  for(const d of docs)for(const line of String(d.text||'').split(/\n+/))for(const s of sentences(line)){
    const t=s.trim();if(t.length<25||t.length>500||!recordClaimIn(t,names))continue;
    const k=t.toLowerCase();if(seen.has(k))continue;seen.add(k);
    const st=stateBillsIn(t);
    out.push({text:t,date:d.date||null,url:d.url||null,where:d.where||null,bills:[...new Set([...billNumbers(t,d.date||'2026-01-01'),...aliasesIn(t)])],...(st.length?{stateBills:st}:{})});
  }
  return out.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const only=process.argv.slice(2).filter(a=>!a.startsWith('--')),print=process.argv.includes('--print');
  const dirs=['campaign-text','record-statements','collected-statements'],ids=new Set();
  for(const d of dirs){const p=path.join(root,'data',d);if(fs.existsSync(p))for(const f of fs.readdirSync(p))if(f.endsWith('.json')&&!f.startsWith('_'))ids.add(f.slice(0,-5));}
  const R=readIf('public/research.json')||{},people=new Map();
  for(const p of [...(readIf('public/senate.json')?.senators||[]),...(readIf('public/house.json')?.members||[]),...(R.members||[]),...(R.cands||[]),...(R.featured||[])])people.set(p.id,p);
  const out=path.join(root,'.local','record-claim-candidates');fs.mkdirSync(out,{recursive:true});let total=0,n=0;
  for(const id of [...ids].sort()){
    if(only.length&&!only.includes(id))continue;
    const f=d=>readIf(`data/${d}/${id}.json`),p=people.get(id)||{name:f('campaign-text')?.name||id};
    const docs=[...campaignDocs(f('campaign-text')),...collectedDocs(f('record-statements')),...collectedDocs(f('collected-statements'))];
    const list=recordClaims(docs,[surnameOf(p),String(p.name||'').split(/\s+/)[0],p.short]);
    if(!list.length)continue;fs.writeFileSync(path.join(out,`${id}.json`),JSON.stringify(list));total+=list.length;n++;
    if(print){console.log(`## ${id}`);for(const c of list)console.log(`  ${c.date} | ${c.bills.join(',')||'-'} | ${c.text.slice(0,300)}`);}
  }
  console.log(`Wrote .local/record-claim-candidates/: ${total} sentences about how they voted, for ${n} people. Then: npm run truth:votes`);
}
