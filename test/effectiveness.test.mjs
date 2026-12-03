// Effectiveness (Nov. 29, 2026; Shows Up before): 0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the
// Aisle, a part without a record dropping out; the cross-party counts from the bill index (scripts/build-across.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {across,congressOn,LEADERS,MIN_BILLS,MIN_COSPONSORED} from '../scripts/build-across.mjs';
import {showsUp,acrossComponent,EFFECTIVENESS,SIX} from '../public/six-scores.js';
import {JOBS} from '../scripts/autopilot.mjs';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js');

test('the weights add to 1, and the score is called Effectiveness',()=>{
  assert.deepEqual(EFFECTIVENESS,{attendance:0.30,lawmaking:0.45,across:0.25});
  const s=SIX.find(x=>x.key==='showsup');
  assert.deepEqual([s.name,s.q,s.q2],['Effectiveness','All talk, no action? Do they actually do their job, or are they too busy campaigning, fundraising and going on TV to show up?','Do they show up to vote, move their bills forward and work across the aisle?']);
});

test('counting: bills with an other-party cosponsor, and cosponsorships on the other party\'s bills',()=>{
  const party={D1:'D',D2:'D',R1:'R',R2:'R',I1:'D',L1:'D'};
  const bills=[
    {t:'s',sponsor:{id:'D1',party:'D'},cosponsors:[{id:'R1'},{id:'D2'}]},             // bipartisan; R1 crosses
    {t:'s',sponsor:{id:'D1',party:'D'},cosponsors:[{id:'D2'},{id:'R2',out:'2025-05-01'}]}, // R2 withdrew: not bipartisan
    {t:'s',sponsor:{id:'R1',party:'R'},cosponsors:[{id:'I1'}]},                       // an independent counts as a Democrat
    {t:'sres',sponsor:{id:'R2',party:'R'},cosponsors:[{id:'D1'}]},                    // a simple resolution isn't counted
    {t:'s',sponsor:{id:'L1',party:'D'},cosponsors:[{id:'R1'}]}];
  const r=across(bills,id=>party[id]||null,{L1:'Senate Minority Leader'});
  assert.deepEqual(r.people.D1,{chamber:'S',party:'D',sponsored:2,bipartisan:1,cosponsored:0,crossing:0});
  assert.deepEqual(r.people.R1,{chamber:'S',party:'R',sponsored:1,bipartisan:1,cosponsored:2,crossing:2});
  assert.deepEqual(r.people.I1,{chamber:'S',party:'D',sponsored:0,bipartisan:0,cosponsored:1,crossing:1});
  assert.equal(r.people.D2.crossing,0);
  assert.equal(r.people.L1.leader,'Senate Minority Leader','a party leader is marked');
  assert.deepEqual(r.medians.S,{bills:null,crossing:null},'too few bills to set a typical rate');
  assert.deepEqual([MIN_BILLS,MIN_COSPONSORED],[5,10]);
});

test('party leaders are left out of the typical rate',()=>{
  const bills=[];for(let i=0;i<5;i++){bills.push({t:'hr',sponsor:{id:'A',party:'D'},cosponsors:[{id:'B'}]},{t:'hr',sponsor:{id:'L',party:'R'},cosponsors:[]});}
  const party={A:'D',B:'R',L:'R'};
  assert.equal(across(bills,id=>party[id],{}).medians.H.bills,0.5,'with the leader: the middle of 100% and 0%');
  assert.equal(across(bills,id=>party[id],{L:'Speaker of the House'}).medians.H.bills,1,'without the leader');
  assert.deepEqual(Object.keys(LEADERS[119]).length,9,'the Speaker, two floor leaders and two whips in each chamber');
});

test('the Congress sitting on a date: each starts January 3 of an odd year',()=>{
  const d=s=>new Date(s+'T12:00:00Z');
  assert.deepEqual([congressOn(d('2026-11-29')),congressOn(d('2027-01-02')),congressOn(d('2027-01-03')),congressOn(d('2025-01-03'))],[119,119,120,119]);
  const job=JOBS.find(j=>j.key==='across');
  assert.deepEqual(job.steps(d('2027-02-01')),[['scripts/build-bill-index.mjs','--from','120','--to','120'],['scripts/build-across.mjs','--congress','120']],'monthly: the new Congress\'s bills, then the counts');
});

test('Working Across the Aisle: each rate against the typical member, capped at 100%; either alone when the other is thin; leaders drop out',()=>{
  const file={congress:119,medians:{S:{bills:0.4,crossing:0.2}},people:{
    x:{chamber:'S',sponsored:10,bipartisan:2,cosponsored:20,crossing:2},
    y:{chamber:'S',sponsored:10,bipartisan:8,cosponsored:3,crossing:3},
    l:{chamber:'S',sponsored:2,bipartisan:0,cosponsored:0,crossing:0,leader:'Senate Majority Leader'}}};
  const x=acrossComponent({id:'x'},file);
  assert.deepEqual([x.complete,x.bills.value,x.cross.value,x.value],[true,50,50,50]);
  const y=acrossComponent({id:'y'},file);
  assert.deepEqual([y.bills.value,y.cross,y.value],[100,null,100],'80% of their bills, past the typical 40%: 100%; too few cosponsorships to count');
  const l=acrossComponent({id:'l'},file);
  assert.deepEqual([l.complete,l.leader],[false,'Senate Majority Leader']);
  assert.match(l.why,/^Left out: as Senate Majority Leader, they rarely sponsor or cosponsor bills/);
  assert.equal(acrossComponent({id:'z'},file).complete,false);
});

test('the three parts, and what drops out',()=>{
  const attendance={source:'https://voteview.com/data',people:{x:{years:{2025:{votes:100,missed:2}},spans:[],missed:{}},l:{years:{2025:{votes:100,missed:2}},spans:[],missed:{}}},days:{}};
  const getItDone={people:{x:{congresses:{119:{chamber:'S',party:'D',sponsored:10,advanced:4}}},l:{congresses:{119:{chamber:'S',party:'D',sponsored:10,advanced:4}}}},medians:{119:{S:{D:0.2}}}};
  const file={congress:119,medians:{S:{bills:0.4,crossing:0.2}},people:{x:{chamber:'S',sponsored:10,bipartisan:2,cosponsored:20,crossing:2},l:{chamber:'S',sponsored:10,bipartisan:0,cosponsored:20,crossing:0,leader:'Senate Majority Leader'}}};
  // 0.30 × 90 + 0.45 × 100 + 0.25 × 50
  const all=showsUp({id:'x'},{attendance,getItDone,across:file,asOfYear:2026});
  assert.deepEqual([all.pct,all.letter,all.basis,all.parts.map(p=>[p.key,p.value,p.weight])],[84.5,'B','both',[['attendance',90,0.3],['lawmaking',100,0.45],['across',50,0.25]]]);
  assert.match(all.parts[1].note,/The Center for Effective Lawmaking's score: waiting for permission/);
  // A party leader: Working Across the Aisle drops out, so 0.4 × 90 + 0.6 × 100, not a 0 for it.
  const lead=showsUp({id:'l'},{attendance,getItDone,across:file,asOfYear:2026});
  assert.deepEqual([lead.pct,lead.parts[2].value],[96,null]);
  assert.equal(lead.needs.find(n=>/GovInfo/.test(n[0]))[1],true,'their bills were read; they\'re left out, not waiting');
  // Attendance and Working Across the Aisle without Lawmaking: 0.30/0.55 × 90 + 0.25/0.55 × 50; more than one part, so 'both'.
  const noLaw=showsUp({id:'x'},{attendance,getItDone:null,across:file,asOfYear:2026});
  assert.deepEqual([noLaw.pct,noLaw.basis],[71.8,'both']);
  // Attendance alone: graded, marked attendance only. No attendance: not graded at all.
  assert.deepEqual([showsUp({id:'x'},{attendance,asOfYear:2026}).basis,showsUp({id:'x'},{attendance,asOfYear:2026}).pct],['attendance',90]);
  assert.equal(showsUp({id:'x'},{getItDone,across:file,asOfYear:2026}).pct,null);
  assert.ok(all.needs.some(([t,ok])=>/Center for Effective Lawmaking/.test(t)&&ok===false),'the Center\'s scores listed as not read yet');
});

test('the tab: the formula, both cards, and old and new links',()=>{
  assert.ok(app.includes("formula:'0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the Aisle'"));
  assert.ok(app.includes("stCardBox('⚖','Lawmaking','How far their bills get, compared with what\\'s expected of them',"));
  assert.ok(app.includes("stCardBox('⇄','Working Across the Aisle',"));
  assert.ok(app.includes('<span class="ef-wait">Waiting for permission</span>'));
  assert.ok(app.includes("const TAB_ALIAS={effectiveness:['showsup'],"),'#…-effectiveness opens the tab; #…-showsup still does');
  assert.ok(app.includes("['showsup','Effectiveness']"));
});
