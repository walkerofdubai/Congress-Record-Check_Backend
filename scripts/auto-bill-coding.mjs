// Bills coded to the alignment questions with no one reviewing (since Dec. 3, 2026, the owner's call): a bill that is
// the same bill as one already coded for a question, introduced again under the same name, gets the same side.
//   Congress   a bill in the bill index (.local/bills/, npm run bills:index) whose title, without its year, is the name
//              of a bill coded for the question (data/question-bills.json): its title in the index, or the name its
//              coding note starts with ("Protect Children's Innocence Act: …")
//   states     a state bill on someone's record (data/state-records/) whose title, without its year, is the title of a
//              bill tagged in the same state (data/question-state-acts.json, a person's tags or the shared ones)
// Only names that are an act's own name count (they end in "Act", "Amendment" or "Resolution", three words or more, and
// aren't "A bill to amend…" or "AN ACT to amend…"), and only when every bill coded under that name for that question
// has the same side; a name coded both ways is left to a person. A coded bill's name is the one its coding note gives
// when it gives one (a bill number can carry another bill, as the SAVE America Act rode on S. 1383), else its title. In
// Congress the bills under one name must also be one bill in substance: every bill in the index with that name has a
// sponsor of the same party and the same policy area, or the name is left to a person.
//   npm run bills:auto                 code and add (then npm run bills:record and npm run state:acts)
//   npm run bills:auto -- --dry-run    only print what would be added
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
// An act's own name, compared without its year, case, punctuation or a leading "the": null when it isn't one.
export function actName(title){
  const t=String(title||'').replace(/\s+/g,' ').trim();
  if(!t||/^(?:a|an) (?:bill|act|joint resolution|resolution) (?:to|for|relating|making|providing)\b/i.test(t)||/^to\s/i.test(t))return null;
  const n=t.toLowerCase().replace(/\b(?:of|for) (?:19|20)\d\d\b/g,'').replace(/\((?:19|20)\d\d\)/g,'').replace(/['’`]/g,'').replace(/[^a-z0-9]+/g,' ').replace(/^the /,'').trim();
  if(!/\b(?:act|amendment|resolution)$/.test(n)||n.split(' ').length<3)return null;
  return n;
}
// The name a coding note starts with: "Protect Children's Innocence Act: makes it a federal crime…".
export const noteName=note=>{const m=/^([^:]{6,120}?(?:Act|Amendment|Resolution))(?: of (?:19|20)\d\d)?\s*(?:\([^)]*\))?\s*:/.exec(String(note||''));return m?actName(m[1]):null;};
// Each question's names with one side: {question: Map(name -> {side, from})}; names coded both ways are left out.
export function namedSides(coded,titleOf){
  const out={};
  for(const [q,bills] of Object.entries(coded||{})){if(q==='about')continue;const by=new Map();
    for(const [key,[side,note]] of Object.entries(bills||{})){if(/amdt/.test(key))continue;
      const name=noteName(note)||actName(titleOf(key));if(!name)continue;const e=by.get(name)||{sides:new Set(),from:key};e.sides.add(side);by.set(name,e);}
    out[q]=new Map([...by].filter(([,e])=>e.sides.size===1).map(([n,e])=>[n,{side:[...e.sides][0],from:e.from}]));}
  return out;
}
// Names in the index that more than one bill in substance goes by: sponsors of both parties, or more than one policy area.
export function mixedNames(index){
  const by=new Map();
  for(const b of index){const name=actName(b.title);if(!name)continue;const e=by.get(name)||{party:new Set(),area:new Set()};if(b.party)e.party.add(b.party);if(b.area)e.area.add(b.area);by.set(name,e);}
  return new Set([...by].filter(([,e])=>e.party.size>1||e.area.size>1).map(([n])=>n));
}
// Federal: {question: {bill key: [side, note]}} to add, from the bill index's bills ([{id, title, party, area}]).
export function codeFederal(coded,index,titleOf){
  const sides=namedSides(coded,titleOf),mixed=mixedNames(index),add={};
  for(const b of index){const name=actName(b.title);if(!name||mixed.has(name)||/amdt/.test(b.id))continue;
    for(const [q,names] of Object.entries(sides)){const e=names.get(name);if(!e||coded[q]?.[b.id]||e.from===b.id)continue;
      (add[q]||={})[b.id]=[e.side,`Coded automatically: the same bill as ${e.from}, introduced again under the same name (${b.title}).`];}}
  return add;
}
// States: {bill key: [[question, side]]} to add under bills in data/question-state-acts.json.
export function codeStates(acts,records){
  const tagged=new Map(),titles=new Map();
  for(const r of records)for(const b of r.bills||[])if(!titles.has(b.key))titles.set(b.key,b);
  const note=(key,q,side)=>{const b=titles.get(key)||titles.get(String(key).replace(/^([A-Z]{2})-([A-Z]+)0+(\d)/,'$1-$2$3'));const name=actName(b?.title);if(!name)return;
    const k=`${b.state}|${name}`,e=tagged.get(k)||new Map();const s=e.get(q)||new Set();s.add(side);e.set(q,s);tagged.set(k,e);};
  for(const [key,list] of Object.entries(acts?.bills||{}))for(const [q,side] of list)note(key,q,side);
  for(const byQ of Object.values(acts?.people||{}))for(const [q,list] of Object.entries(byQ))for(const [side,key] of list)note(key,q,side);
  const have=new Set([...Object.keys(acts?.bills||{}),...Object.values(acts?.people||{}).flatMap(byQ=>Object.values(byQ).flat().map(x=>x[1]))]),add={};
  for(const [key,b] of titles){if(have.has(key))continue;const name=actName(b.title);if(!name)continue;const e=tagged.get(`${b.state}|${name}`);if(!e)continue;
    const tags=[...e].filter(([,s])=>s.size===1).map(([q,s])=>[q,[...s][0]]);if(tags.length)add[key]=tags;}
  return add;
}

// The new codings written into data/question-bills.json's text, each on its own line at the end of its question, so
// every line already there stays as it is.
const py=v=>Array.isArray(v)?`[${v.map(py).join(', ')}]`:v&&typeof v==='object'?`{${Object.entries(v).map(([k,x])=>`${JSON.stringify(k)}: ${py(x)}`).join(', ')}}`:JSON.stringify(v);
export function insertCoded(text,add){
  let t=text;
  for(const [q,bills] of Object.entries(add)){
    const head=`\n ${JSON.stringify(q)}: {\n`,at=t.indexOf(head);if(at<0)throw new Error(`no question ${q} in the file`);
    const end=t.indexOf('\n }',at+head.length);
    t=t.slice(0,end)+Object.entries(bills).map(([k,x])=>`,\n  ${JSON.stringify(k)}: ${py(x)}`).join('')+t.slice(end);
  }
  return t;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dry=process.argv.includes('--dry-run'),coded=readIf('data/question-bills.json')||{},acts=readIf('data/question-state-acts.json')||{people:{},bills:{}};
  const dir=path.join(root,'.local','bills'),index=[];
  if(fs.existsSync(dir))for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.jsonl')))for(const line of fs.readFileSync(path.join(dir,f),'utf8').split('\n'))if(line.trim()){try{const b=JSON.parse(line);index.push({id:b.id,title:b.title,party:b.sponsor?.party||null,area:b.area||null});}catch{}}
  const titles=new Map(index.map(b=>[b.id,b.title])),fed=codeFederal(coded,index,k=>titles.get(k));
  const recDir=path.join(root,'data','state-records'),records=fs.existsSync(recDir)?fs.readdirSync(recDir).filter(f=>f.endsWith('.json')).map(f=>readIf(`data/state-records/${f}`)):[];
  const st=codeStates(acts,records);
  const nf=Object.values(fed).reduce((n,x)=>n+Object.keys(x).length,0),ns=Object.keys(st).length;
  for(const [q,bills] of Object.entries(fed))for(const [k,[side,why]] of Object.entries(bills))console.log(`  ${q} ${side} · ${k} · ${why.slice(0,120)}`);
  for(const [k,tags] of Object.entries(st))console.log(`  state · ${k} · ${tags.map(t=>t.join(' ')).join(', ')}`);
  if(!dry){
    if(nf){const f=path.join(root,'data','question-bills.json');fs.writeFileSync(f,insertCoded(fs.readFileSync(f,'utf8'),fed));}
    if(ns){acts.bills=acts.bills||{};for(const [k,tags] of Object.entries(st))acts.bills[k]=[...(acts.bills[k]||[]),...tags];fs.writeFileSync(path.join(root,'data','question-state-acts.json'),JSON.stringify(acts,null,1)+'\n');}
  }
  console.log(`Coded automatically: ${nf} federal bill${nf===1?'':'s'}${index.length?'':' (no bill index here: npm run bills:index)'} and ${ns} state bill${ns===1?'':'s'}, each the same bill as one already coded, under the same name${dry?' (dry run, nothing written)':''}.`);
}
