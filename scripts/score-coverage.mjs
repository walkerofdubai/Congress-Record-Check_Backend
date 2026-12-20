// Who has each grade and who doesn't yet, with the evidence behind each (since Dec. 3, 2026): for everyone the site
// shows (the reviewed profiles, every senator and House member, and the members-elect), each score as the page works
// it out (public/scoring.js six, public/question-scores.js personStances, public/coverage.js), with what it counted ("3 decided promises")
// and, when there's no grade, the reason the page gives. Big Money Independence also needs the local server's records of
// their disclosures, so it's counted by npm run bmi:why on the computer that runs npm start, not here.
// Writes data/score-coverage.json (read by the coverage page) and prints the totals. Also adds today's date to
// public/first-graded.json for anyone graded on a score for the first time (the Rankings tab's dot, public/first-graded.js).
//   npm run coverage:scores
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {makeScorer,gradedPeople,sixContext,markBasic,withPresident} from '../public/scoring.js';
import {applyLegalCheck} from '../public/legal-checks.js';
import {personStances} from '../public/question-scores.js';
import {sixFiles} from './scores-monthly.mjs';
import {coverageRow} from '../public/coverage.js';
import {recordFirstGraded,FIRST_FILE} from '../public/first-graded.js';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8')),readIf=f=>{try{return read(f);}catch{return null;}};
export const OUT='data/score-coverage.json';
export const SCORES=[['ideology','Ideology'],['word','Trustworthy'],['showsup','Effectiveness'],['unbought','Big Money Independence'],['aboveboard','Ethics Record'],['peoplefirst','Working Families First']];
// One person's row: for each score, {graded, value, what (the evidence counted, in words), why (no grade yet)}, as the
// Rankings page's Who's graded view works it out (public/coverage.js). Big Money Independence is null here: it needs the
// refresh's records of their disclosures.
export const coverageOf=x=>coverageRow(x,{unbought:null});

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const files=sixFiles(),research=withPresident(read('public/research.json'),files),today=new Date().toISOString().slice(0,10);
  const scorer=makeScorer(research,read('public/committees.json'),read('public/committee-sectors.json').committees||{},readIf('public/vote-party.json')?.votes||null,{statePvp:files.statePvp||null});
  const Q=read('public/questions.json'),ctx=sixContext({...files,today,questions:{list:Q.questions,categories:Q.categories}});
  const elect=(readIf('public/members-elect.json')?.members||[]).map(x=>({...x,chamber:x.chamber||'H'}));
  const legal=readIf('public/legal-checks.json');
  const people=gradedPeople(research,{senate:files.senate?.senators||[],house:files.house?.members||[],legal});
  const have=new Set(people.map(p=>p.id));for(const e of elect)if(!have.has(e.id)){have.add(e.id);people.push(applyLegalCheck(markBasic(e),legal));}
  const QS=readIf('public/question-stances.json')||{people:{}},ratings=readIf('public/group-ratings.json')?.people||{};
  const said=readIf('public/question-statements.json')?.people||{},state=readIf('public/question-state.json')?.people||{};
  const reviewed=new Set([...(research.members||[]),...(research.cands||[]),...(research.featured||[])].map(p=>p.id)),electIds=new Set(elect.map(p=>p.id));
  const rows=[];
  for(const p of people){
    p.qst=personStances(QS.people?.[p.bioguide]||null,p.evidence||{},{ratings:ratings[p.id]||null,questions:Q.questions,said:said[p.id]||null,state:state[p.id]||null});
    let x;try{x=scorer.six(p,ctx);}catch(e){console.error(`${p.id}: ${e.message}`);continue;}
    rows.push({id:p.id,name:p.name,party:p.party||null,state:p.state||null,chamber:p.chamber||null,
      kind:p.office?'president':reviewed.has(p.id)?(p.cand?'candidate':'reviewed'):electIds.has(p.id)?'member-elect':p.chamber==='S'?'senator':'house',scores:coverageOf(x)});
  }
  const totals=Object.fromEntries(SCORES.map(([k])=>[k,{graded:rows.filter(r=>r.scores[k].graded===true).length,not:rows.filter(r=>r.scores[k].graded===false).length}]));
  fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify({about:'Who has each grade and who doesn\'t yet, with the evidence behind each, worked out as the page does (scripts/score-coverage.mjs). Big Money Independence: npm run bmi:why on the computer running npm start.',built:today,totals,people:rows})+'\n');
  console.log(`${rows.length} people.`);
  // Ethics Record needs the disclosures the page reads and this script can't, so it never records a first Ethics Record grade here.
  const first=recordFirstGraded(readIf(FIRST_FILE),rows.map(r=>({...r,scores:{...r.scores,aboveboard:{graded:false}}})),today);
  if(first.added.length){fs.writeFileSync(path.join(ROOT,FIRST_FILE),JSON.stringify(first.file)+'\n');
    const name=Object.fromEntries(rows.map(r=>[r.id,r.name])),label=Object.fromEntries(SCORES);
    console.log(`Graded for the first time today (${FIRST_FILE}):`);for(const {id,key} of first.added)console.log(`  ${name[id]}: ${label[key]}`);}
  // Big Money Independence: the counts npm run bmi:why -- --save last saved on the computer that runs npm start (since Dec. 10, 2026).
  const bmi=readIf('data/bmi-coverage.json'),bmiLine=bmi?`${bmi.ready} of ${bmi.members} members have what their disclosures need, ${bmi.waiting} wait (npm run bmi:why, ${bmi.built})`:'counted by npm run bmi:why (not saved yet)';
  for(const [k,name] of SCORES)console.log(`  ${name.padEnd(24)} ${k==='unbought'?bmiLine:`${totals[k].graded} graded, ${totals[k].not} not yet`}`);
  const reasons=k=>{const m=new Map();for(const r of rows){const s=r.scores[k];if(s.graded===false){const w=String(s.why||'no reason given').replace(/\(\d+ so far\)|\d+(\.\d+)?/g,'#');m.set(w,(m.get(w)||0)+1);}}return [...m].sort((a,b)=>b[1]-a[1]).slice(0,4);};
  for(const [k,name] of SCORES)if(k!=='unbought'){console.log(`\n${name}: why not graded`);for(const [w,c] of reasons(k))console.log(`  ${String(c).padStart(4)}  ${w.slice(0,150)}`);}
}
