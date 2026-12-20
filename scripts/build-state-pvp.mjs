// Working Families First for state legislators (since Dec. 2, 2026): their state bills scored the way the federal ones are
// when no who-gains study exists (public/grades.js billScore): from which worker groups and which business groups took a
// side, as the state's own records show it (data/state-positions/<ST>.json, npm run state:positions). A bill is scored
// only when both a worker group and a business group took a side; each side's stance is +100 for the working-people
// side and -100 for the other, averaged, and the bill's score is the average of the two sides' stances (both for it: 0,
// even, not scored). Then each legislator's actions on the scored bills (data/state-records/<id>.json): sponsoring or
// cosponsoring takes the bill's side, and their latest vote that decided the bill wins over that (as in Congress).
//   npm run state:pvp
// Writes public/state-pvp.json: {about, built, rule, bills: {bill key: {score, side, weight, title, url, worker: [[group,
// for|against]], business: [[group, for|against]]}}, people: {id: [[bill key, 'vote'|'sponsored'|'cosponsored', pos?]]}}.
// The page (public/scoring.js) counts them for someone with no actions on scored bills in Congress.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {decidesBill,plainKey} from './state-acts.mjs';
import {profileOnly} from './state-service.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
// Worker groups: labor federations, unions and teachers' associations. Police and sheriffs' associations are left out:
// their positions are mostly on criminal-justice bills, not on pay and working conditions. So are groups with "union" in
// the name that aren't labor unions (civil liberties unions, farmers unions, the Union of Concerned Scientists, credit
// unions, the Union Pacific Railroad).
const WORKER=/AFL-?CIO|Federation of Labor|Labor Federation|Labor Council|Building (and|&) Construction Trades|\bunions?\b|Teamsters|\bSEIU\b|AFSCME|\bUFCW\b|United Auto Workers|\bUAW\b|\bUE\b|Communications Workers|Steelworkers|\bIBEW\b|Electrical Workers|Carpenters|Laborers|Plumbers|Pipefitters|Operating Engineers|Ironworkers|Machinists|Fire ?Fighters|Education Association|Federation of Teachers|Nurses United|Working Families|Workers United|Jobs with Justice/i;
const NOT_WORKER=/police|sheriff|peace officers?|deputies|troopers|civil liberties|farmers union|concerned scientists/i;
// Business groups (since Dec. 2, 2026, approved): the broad business federations only, as in Congress (the Chamber of
// Commerce, NFIB, the manufacturers' association): chambers of commerce, state business and industry associations,
// business councils and roundtables, NFIB, manufacturers' and retailers' associations, restaurant associations,
// employers' associations and taxpayers' associations. Single industries (insurers, hospitals, drug makers, bankers,
// truckers, builders, one company) are left out: they speak for their own industry on a bill, not for business against
// workers.
const BUSINESS=/Chamber|Association of Business|Business (and Industry|Council|Roundtable|Association|Alliance|Coalition)|\bNFIB\b|Independent Business|Association of Manufacturers|Manufacturers'? Association|Retail (Federation|Association|Merchants)|Retailers|Restaurant|Economic Alliance|Employers'? (Association|Council|Federation)|Taxpayers'? Association/i;
const NOT_BUSINESS=/Pharmaceutical|PhRMA|Biotechnology/i;
export function groupSide(name){
  const n=String(name||'');
  if(/credit union|union pacific|railroad|railway/i.test(n))return null;
  if(NOT_WORKER.test(n))return null;
  if(WORKER.test(n))return 'worker';
  if(BUSINESS.test(n)&&!NOT_BUSINESS.test(n))return 'business';
  return null;
}
// One bill's score from [[group, 'for'|'against', date]].
export function stateBillScore(list){
  const worker=[],business=[];for(const [g,pos] of list||[]){const s=groupSide(g);if(s==='worker')worker.push([g,pos]);else if(s==='business')business.push([g,pos]);}
  const stance=(ps,sign)=>ps.length?ps.reduce((t,[,p])=>t+(p==='for'?100:-100)*sign,0)/ps.length:null;
  const w=stance(worker,1),b=stance(business,-1);
  if(w==null||b==null)return {status:w==null&&b==null?'none':'one-side',worker,business,score:null,side:null,weight:0};
  const score=Math.round((w+b)/2);
  return {status:score===0?'even':'scored',worker,business,score,side:score>0?'people':score<0?'profit':null,weight:Math.abs(score)/100};
}
// One legislator's actions on the scored bills: their latest vote that decided a bill, or else their sponsorship.
export function stateActions(rec,scored){
  const out=[];
  for(const b of rec?.bills||[]){const k=plainKey(b.key);if(!scored.has(k))continue;
    const v=(b.votes||[]).filter(x=>(x.option==='yes'||x.option==='no')&&decidesBill(x.motion)).sort((x,y)=>String(y.date||'').localeCompare(String(x.date||'')))[0];
    if(v)out.push([k,'vote',v.option==='yes'?'Yea':'Nay']);
    else if(b.role==='sponsor'||b.role==='cosponsor')out.push([k,b.role==='sponsor'?'sponsored':'cosponsored']);}
  return out;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
  // Bills that score under the rule but aren't about working families against business (data/state-bills-not-scored.json,
  // each with why, approved by hand).
  const skip=fs.existsSync(path.join(root,'data','state-bills-not-scored.json'))?read('data/state-bills-not-scored.json').bills||{}:{};
  const posDir=path.join(root,'data','state-positions'),recDir=path.join(root,'data','state-records'),bills={},count={};
  const recs=fs.readdirSync(recDir).filter(f=>f.endsWith('.json')).map(f=>read(`data/state-records/${f}`)),info=new Map();
  for(const r of recs)for(const b of r.bills||[])if(!info.has(plainKey(b.key)))info.set(plainKey(b.key),b);
  for(const f of fs.existsSync(posDir)?fs.readdirSync(posDir).filter(f=>f.endsWith('.json')):[]){
    for(const [key,list] of Object.entries(read(`data/state-positions/${f}`).bills||{})){const s=stateBillScore(list);count[s.status]=(count[s.status]||0)+1;
      if(s.status!=='scored')continue;const b=info.get(plainKey(key))||{};
      bills[plainKey(key)]={score:s.score,side:s.side,weight:s.weight,title:b.title||null,url:b.url||null,worker:s.worker,business:s.business};}
  }
  const scored=new Set(Object.keys(bills)),people={};
  for(const k of Object.keys(skip))if(bills[plainKey(k)]){delete bills[plainKey(k)];scored.delete(plainKey(k));count.scored--;count['left out by hand']=(count['left out by hand']||0)+1;}
  // Members whose state record is shown on the profile only (scripts/state-service.mjs, Dec. 6, 2026) are left out.
  const shownOnly=profileOnly(JSON.parse(fs.readFileSync(path.join(root,'data','config.json'),'utf8')));
  for(const r of recs){if(shownOnly.has(r.person))continue;const a=stateActions(r,scored);if(a.length)people[r.person]=a;}
  fs.writeFileSync(path.join(root,'public','state-pvp.json'),JSON.stringify({about:'Working Families First for state legislators: their state bills scored from which worker groups and business groups took a side, as the state\'s own records show it (a bill is scored only when both did), and each legislator\'s actions on them. Written by npm run state:pvp (scripts/build-state-pvp.mjs) from data/state-positions/ and data/state-records/.',
    built:new Date().toISOString().slice(0,10),rule:'Both a worker group (labor federations, unions, teachers\' associations) and a broad business group (chambers, business and industry associations, NFIB, manufacturers\' and retailers\' associations) took a side; score = average of the two sides\' stances (+100 the working-people side).',bills,people}));
  console.log(`Wrote public/state-pvp.json: ${scored.size} state bills scored (${Object.entries(count).map(([k,v])=>`${v} ${k}`).join(', ')}), actions for ${Object.keys(people).length} people.`);
}
