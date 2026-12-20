// Why sitting members don't have a Big Money Independence grade yet (since Dec. 3, 2026): for every senator and House
// member, what the grade still waits on, counted, from the running local server's records (/api/finance-overview, the
// same ones the Rankings page reads). A grade needs the cycle's FEC report, their PAC money sorted by type (from the
// FEC's bulk files, public/corporate-pacs.json), their latest annual disclosure read (holdings) and their stock trade
// reports read in full within TRADES_FRESH_DAYS (public/six-scores.js tradeCoverage; since Dec. 3, 2026 a report filed on
// paper doesn't hold it back, and a paper annual report leaves Stocks Owned out). Nothing is written unless --save.
//   npm run bmi:why               (with npm start running)
//   npm run bmi:why -- --names    also lists who waits on each
//   npm run bmi:why -- --save     also saves the counts to data/bmi-coverage.json (since Dec. 10, 2026; autopilot runs it
//                                 monthly, before npm run coverage:scores, which prints them)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tradeCoverage,stockHoldings,TRADES_FRESH_DAYS} from '../public/six-scores.js';

export const OUT='data/bmi-coverage.json';
const read=f=>JSON.parse(fs.readFileSync(fileURLToPath(new URL(`../${f}`,import.meta.url)),'utf8'));
// What one member's grade waits on: a list of reasons (empty when nothing in the disclosures holds it back).
export function waitsOn(person,fin,{bulkKinds={},now=Date.now()}={}){
  const out=[],d=fin?.people?.[person.id]||null;
  // person.pac: the PAC money on their FEC report (the refresh's /api/cards), when known; none at all needs no sorting
  if(person.pac!==0&&!Object.values(bulkKinds[person.id]||{}).some(a=>a>0))out.push('PAC money not sorted by type (FEC bulk files)');
  const snap=d?.netWorth;
  if(person.holdings?.status!=='blind-trust'&&(!snap||(!snap.unreadable&&!Array.isArray(snap.assets))))out.push('annual disclosure not read yet');
  // A read report whose stocks can't be totaled (an open-ended "Over $1,000,000" value, or one that can't be read).
  else if(person.holdings?.status!=='blind-trust'&&Array.isArray(snap?.assets)&&!snap.unreadable){const h=stockHoldings(snap);if(h.value==null)out.push(/open-ended/.test(h.why)?'a stock value on their annual report is open-ended':'a stock value on their annual report can\'t be read');}
  const kind=person.chamber==='S'?'trades-senate':'trades-house',job=fin?.sourceCoverage?.[person.id]?.[kind];
  const t=tradeCoverage(job?.last_success?{more:!!d?.tradesMore}:null,job,d?.tradesUnread||[],now);
  if(!t.readable){
    const why=String(t.readWhy||'');
    out.push(/still being read/.test(why)?'older trade reports still being read':
      /haven't been read yet/.test(why)?'trade reports never read':new RegExp(`over ${TRADES_FRESH_DAYS} days ago`).test(why)?`trade reports last read over ${TRADES_FRESH_DAYS} days ago`:
      `trade report check failing: ${why.slice(0,80)}`);
  }
  return out;
}

// The counts for everyone given ([{id, name, chamber, holdings, pac}]): how many have everything their disclosures need, and
// for each reason, how many senators and House members wait on it and who, most common first.
export function summarize(people,fin,opts={}){
  const tally=new Map();let ready=0;
  for(const p of people){
    const why=waitsOn(p,fin,opts);
    if(!why.length){ready++;continue;}
    for(const w of why){const e=tally.get(w)||{why:w,senators:0,house:0,who:[]};e[p.chamber==='S'?'senators':'house']++;e.who.push(p.id);tally.set(w,e);}
  }
  const waits=[...tally.values()].map(e=>({...e,count:e.senators+e.house})).sort((a,b)=>b.count-a.count);
  return {members:people.length,senators:people.filter(p=>p.chamber==='S').length,house:people.filter(p=>p.chamber!=='S').length,ready,waiting:people.length-ready,waits};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const base=process.env.LEDGER_URL||`http://127.0.0.1:${process.env.PORT||8787}`;
  let fin;try{const r=await fetch(`${base}/api/finance-overview`,{cache:'no-store'});if(!r.ok)throw new Error(`HTTP ${r.status}`);fin=await r.json();}
  catch(e){console.log(`The local server isn't answering at ${base} (${e.message}). Start it with npm start, then run this again.`);process.exit(1);}
  let cards={};try{const r=await fetch(`${base}/api/cards`,{cache:'no-store'});if(r.ok)cards=(await r.json()).people||{};}catch{}
  const pacOf=id=>{const v=cards[id]?.campaign?.pac;return v==null?undefined:Number(v)||0;};
  const S=read('public/senate.json').senators.map(p=>({...p,chamber:'S'})),H=read('public/house.json').members.map(p=>({...p,chamber:'H'}));
  let bulkKinds={};try{bulkKinds=read('public/corporate-pacs.json').kinds||{};}catch{}
  const research=read('public/research.json'),holdings=new Map([...(research.members||[])].map(p=>[p.id,p.holdings]));
  const names=process.argv.includes('--names'),nameOf=new Map([...S,...H].map(p=>[p.id,p.name]));
  const sum=summarize([...S,...H].map(p=>({...p,holdings:holdings.get(p.id),pac:pacOf(p.id)})),fin,{bulkKinds});
  console.log(`Big Money Independence for the ${sum.members} senators and House members: ${sum.ready} have everything their disclosures need; the rest wait on (a member can wait on more than one):`);
  for(const e of sum.waits){
    console.log(`  ${String(e.count).padStart(4)}  ${e.why}  (${e.senators} senators, ${e.house} House)`);
    if(names){const who=e.who.map(id=>nameOf.get(id)||id);console.log(`        ${who.slice(0,40).join(', ')}${who.length>40?` and ${who.length-40} more`:''}`);}
  }
  if(process.argv.includes('--save')){
    const file=fileURLToPath(new URL(`../${OUT}`,import.meta.url));fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,JSON.stringify({about:'What each senator\'s and House member\'s Big Money Independence grade still waits on, from the records of the computer that runs npm start (npm run bmi:why -- --save, monthly on autopilot). who: their ids on this site. A member can wait on more than one thing.',
      built:new Date().toISOString().slice(0,10),...sum},null,1)+'\n');
    console.log(`Saved ${OUT}.`);
  }
}
