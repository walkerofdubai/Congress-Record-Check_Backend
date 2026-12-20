import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MAINSTREAM_ISSUES,issueMark,issueMarks,issueBills,issueSources,issueTally} from '../public/mainstream-issues.js';

const Q=JSON.parse(fs.readFileSync(new URL('../public/questions.json',import.meta.url))).questions;
const byLabel=l=>[...MAINSTREAM_ISSUES.liberal,...MAINSTREAM_ISSUES.conservative].find(x=>x.label===l);

test('the owner\'s list: 15 liberal and 12 conservative issues, renamed labels, every question exists', ()=>{
  assert.equal(MAINSTREAM_ISSUES.liberal.length,15);assert.equal(MAINSTREAM_ISSUES.conservative.length,12);
  for(const l of ['Stop U.S. aid to Ukraine','Abolish the Department of Education','Require Ten Commandments displays in schools'])assert.ok(byLabel(l),l);
  for(const it of [...MAINSTREAM_ISSUES.liberal,...MAINSTREAM_ISSUES.conservative])if(!it.none){const q=Q.find(x=>x.id===it.q);assert.ok(q,it.q);assert.ok(it.support===0||it.support===1);}
});

test('unknown is not none: no record is "No evidence yet", an untracked issue is "Not tracked yet", never an X', ()=>{
  assert.equal(issueMark(byLabel('Abolish ICE'),{st:null}).mark,'none');
  assert.equal(issueMark(byLabel('Cancel Student Debt'),{}).mark,'untracked');
});

test('Expand the Court counts the Court-size bills, not the term-limit ones', ()=>{
  const meta={'court-reform':{'117-hr-2584':[0,'Judiciary Act: raises the number of Supreme Court justices from 9 to 13.','Judiciary Act of 2021'],'119-hr-1074':[0,'Sets 18-year term limits for Supreme Court justices, with regular appointments.','Supreme Court Term Limits and Regular Appointments Act of 2025'],'118-hjres-8':[1,'Constitutional amendment to keep the Supreme Court at nine justices.','Proposing an amendment']}};
  const bills=issueBills(meta)['Expand the Court'];
  assert.deepEqual(Object.keys(bills),['117-hr-2584','118-hjres-8']);
  assert.equal(issueMark(byLabel('Expand the Court'),{ev:[['119-hr-1074','c','2025-02-05',0]],bills}).mark,'none');
  assert.equal(issueMark(byLabel('Eliminate Tax on Tips and Overtime'),{}).mark,'untracked');
});


const said=(...sides)=>({statements:sides.map((side,i)=>({side,date:`2026-0${i+1}-01`,why:'"I said it"',src:{u:'https://example.com/'+i,t:'Source'},title:'Press release'}))});

test('only what they said counts: a statement on the issue\'s side is a check, on the other side an X, both is said both, none is none', ()=>{
  const m4a=byLabel('M4A'),ukr=byLabel('Stop U.S. aid to Ukraine');
  assert.equal(issueMark(m4a,{st:said(0)}).mark,'yes');
  assert.equal(issueMark(m4a,{st:said(1)}).mark,'no');
  assert.equal(issueMark(m4a,{st:said(0,1)}).mark,'mixed');
  assert.equal(issueMark(m4a,{st:said()}).mark,'none');
  assert.equal(issueMark(m4a,{st:null}).mark,'none');
  // Ukraine: "Stop aid" is the question's side 1, so a statement for the question's side 0 opposes the issue.
  assert.equal(issueMark(ukr,{st:said(0)}).mark,'no');
  assert.equal(issueMark(ukr,{st:said(1)}).mark,'yes');
});

test('no leans, and votes, bills and ratings do not count (only statements)', ()=>{
  const wall=byLabel('Finish the southern border wall');
  const votesOnly={a:9,b:0,statements:[],ratings:[{side:0,score:100}]};
  assert.equal(issueMark(wall,{st:votesOnly,ev:[['119-hr-1#H1','y','2025-07-03',0]]}).mark,'none');
  const marks=Object.values(issueMarks({stances:{'border-wall':said(0)}})).flat().map(x=>x.mark);
  assert.ok(marks.every(k=>['yes','no','mixed','none','untracked'].includes(k)),'no lean marks');
});

test('an issue narrower than its question is not read from a statement on the whole question', ()=>{
  const it=byLabel('Arms Embargo on Israel');
  const x=issueMark(it,{st:said(0)});
  assert.equal(x.mark,'none');assert.ok(x.narrow);
  assert.deepEqual(issueSources(it,{st:said(0)}),[]);
});

test('sources are their statements, the leading side first, newest first, with links', ()=>{
  const it=byLabel('M4A');
  const src=issueSources(it,{st:said(1,0,0)});
  assert.equal(src.length,3);assert.ok(src.every(x=>x.said));
  assert.ok(src[0].forIssue&&src[1].forIssue&&!src[2].forIssue,'the 2 for it come first');
  assert.ok(src[0].date>src[1].date);assert.match(src[0].url,/^https:\/\/example\.com/);
});

test('tally: supports, opposes, said both and none add up to all 27 issues', ()=>{
  const t=issueTally(issueMarks({stances:{'single-payer':said(0),'abolish-ice':said(1),'border-wall':said(0,1)}}));
  assert.deepEqual([t.supports,t.opposes,t.mixed],[1,1,1]);
  assert.equal(t.supports+t.opposes+t.mixed+t.none,27);
});

test('an issue that only approximates its question (a $15 level, a wealth tax) stays blank until a statement names it', ()=>{
  for(const l of ['Raise Minimum Wage $15+','Wealth Tax for Billionaires','Federalize Voter ID law']){
    const it=byLabel(l),x=issueMark(it,{st:said(0)});
    assert.equal(x.mark,'none',l);assert.deepEqual(issueSources(it,{st:said(0)}),[]);
  }
});
