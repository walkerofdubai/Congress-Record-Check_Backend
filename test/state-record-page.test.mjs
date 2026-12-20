// A state legislator's bills and votes on the profile, from the saved copy (public/state-records/<id>.json, Dec. 2,
// 2026), so they show without the live refresh: the bills they sponsored or cosponsored, newest first, with only the votes
// that decide each, and the issue questions each counts toward in Ideology.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {publicRecord} from '../scripts/state-acts.mjs';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');

test('the saved copy: short keys, deciding votes only and once each, the tags, newest first',()=>{
  const rec={person:'x',name:'X',built:'2026-12-01',bills:[
    {key:'ME-LD1-2023',state:'ME',identifier:'LD 1',year:'2023',title:'Old bill',role:'sponsor',date:'2023-01-05',url:'u1',source:'LegiScan',votes:[]},
    {key:'ME-LD2-2024',state:'ME',identifier:'LD 2',year:'2024',title:'New bill',role:'cosponsor',date:'2024-02-01',url:'u2',source:'LegiScan',
      votes:[{date:'2024-03-01',motion:'Indefinitely Postpone RC #5',option:'no'},{date:'2024-04-01',motion:'Enactment RC #9',option:'yes'},{date:'2024-04-01',motion:'Enactment RC #9',option:'yes'},{date:'2024-04-02',motion:'',option:'absent'}]}]};
  const out=publicRecord(rec,{'paid-leave':[[0,'ME-LD2-2024']]});
  assert.deepEqual(out.bills.map(b=>b.k),['ME-LD2-2024','ME-LD1-2023']);
  assert.deepEqual(out.bills[0],{k:'ME-LD2-2024',s:'ME',i:'LD 2',y:'2024',t:'New bill',r:'cosponsor',d:'2024-02-01',u:'u2',v:[['2024-04-01','yes','Enactment']],q:[['paid-leave',0]]});
  assert.ok(!('v' in out.bills[1])&&!('q' in out.bills[1]),'nothing empty is written');
});

test('written for everyone with a state record by npm run state:acts',()=>{
  const s=read('../scripts/state-acts.mjs');
  assert.ok(s.includes("const pub=path.join(ROOT,'public','state-records')"));
  assert.ok(s.includes('JSON.stringify(publicRecord(rec,tags[rec.person||f.slice(0,-5)]))'));
});

test('on the profile: totals, filters, 10 at a time, the votes and the Ideology tags',()=>{
  const app=read('../public/app.js'),css=read('../public/remake.css');
  assert.ok(app.includes('const SB_SHOW=10;'));
  // Since Dec. 6, 2026 the saved bills show beside a reviewed state record too, and for every member Wikidata says served.
  assert.ok(app.includes("const hasStateRecord=s=>!!(s.stateRecord||(s.stateLeg||[]).length||s.recordType==='state_legislator'||stateSvc(s));"));
  assert.ok(app.includes("[['all','All',()=>true],['sponsor','Listed sponsor',b=>b.r==='sponsor'],['cosponsor','Cosponsored',b=>b.r==='cosponsor'],['voted','Voted on',b=>!!b.v],['tagged','Counts in Ideology',b=>!!b.q]]"));
  assert.ok(app.includes('Counts in Ideology: “${esc(QB[q].label||QB[q].q)}” (the bill takes the ${esc(QB[q].sides[side])} side)'));
  assert.ok(app.includes('votes that decided a bill'));
  assert.ok(app.includes("their votes on other bills aren't collected yet"),'says what it can\'t show');
  assert.ok(app.includes("hasStateRecord(s)?'<section class=\"recsec state\" id=\"state-bills\">"));
  assert.ok(app.includes("window.RecordLive?.profile(s,host.querySelector('.sb-live'),['stateBills'])"),'no saved copy yet: the live one');
  assert.match(css,/\.sb-y \{ color: var\(--good\); \} \.sb-n \{ color: var\(--crit\); \}/);
});

test('the bills they only voted on (since Dec. 2, 2026) read "Voted on", and the note says they\'re included',()=>{
  const app=read('../public/app.js');
  assert.ok(app.includes("<b>${esc(ROLE[b.r]||(b.v?'Voted on':'Listed'))}</b>"));
  assert.ok(app.includes('and the other bills on the issue questions they voted on.'));
});
