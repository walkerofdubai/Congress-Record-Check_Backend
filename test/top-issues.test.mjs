// The Trustworthy tab's Top 3 issues they talk about (Dec. 8, 2026): scripts/top-issues.mjs and public/top-issues.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {sentenceIssues,mainIssues,topIssues,statementsOf,MIN_STATEMENTS} from '../scripts/top-issues.mjs';
import {topIssuesCard,sourceWords} from '../public/top-issues.js';

test('issue words: the subject, not a lookalike',()=>{
  assert.deepEqual([...sentenceIssues('We must protect Medicaid for working families.')],['healthcare']);
  assert.ok(sentenceIssues('ICE agents detained him at the courthouse.').has('immigration'));
  assert.ok(!sentenceIssues('The ice storm knocked out roads across the county.').has('immigration'),'an ice storm');
  assert.ok(!sentenceIssues("The Veterans' Transition to Trucking Act passed today.").has('transportation'),'"transition" is not transit');
  assert.ok(!sentenceIssues('These job creators deserve better treatment.').has('technology'));
});

test('a statement counts for the issue most of its sentences name; three-way ties count for none',()=>{
  const two='Medicaid cuts would close rural hospitals across my state. Families would lose health insurance overnight. Tariffs also raise the cost of living.';
  assert.deepEqual(mainIssues(two),[['healthcare',2]]);
  const three='Medicaid cuts would close rural hospitals here. Tariffs raise the cost of living for families. The southern border needs more agents now.';
  assert.deepEqual(mainIssues(three),[]);
});

const st=(text,source='floor')=>({source,date:'2026-01-01',text});
test('top 3 by statements, a tie going to more sentences, and the minimum',()=>{
  const many=[...Array(8)].map(()=>st('We must protect Medicaid for working families.')),
    tie=[...Array(3)].map(()=>st('Our schools need more teachers in every classroom. Students deserve better schools than this.')),
    tie2=[...Array(3)].map(()=>st('We must honor our veterans and their service.')),
    econ=[...Array(4)].map(()=>st('Tariffs raise prices on every family in this state.'));
  const r=topIssues([...many,...tie,...tie2,...econ]);
  assert.equal(r.n,18);assert.ok(r.enough);
  assert.deepEqual(r.top.map(x=>x[0]),['healthcare','economic','education'],'education (6 sentences) beats national security (3) at 3 each');
  const few=topIssues(many.slice(0,MIN_STATEMENTS-8));
  assert.equal(few.enough,false);assert.deepEqual(few.top,[],'below the minimum: no guess');
});

test('arms-sale notices are paperwork, not their words; old statements and repeats are left out',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'ti-'));
  fs.mkdirSync(path.join(root,'data/record-statements'),{recursive:true});
  fs.writeFileSync(path.join(root,'data/record-statements/x.json'),JSON.stringify({statements:[
    {date:'2026-02-01',title:'ARMS SALES NOTIFICATION',url:'u1',sentences:['The military sale of missiles to an ally.']},
    {date:'2026-02-02',title:'IRAN',url:'u2',sentences:['Iran must never get a nuclear weapon.']},
    {date:'2026-02-02',title:'IRAN',url:'u2',sentences:['Iran must never get a nuclear weapon.']},
    {date:'2024-02-02',title:'TAXES',url:'u3',sentences:['Tax cuts for working families now.']}]}));
  const s=statementsOf('x',{root});
  assert.deepEqual(s.map(x=>x.url),['u2']);
});

test('the card: three issue names, or not enough yet with the count',()=>{
  const file={since:'2025-01-03',min:15,minIssue:3,people:{
    a:{n:232,src:{floor:231,site:1},enough:true,top:[['economic',55],['immigration',52],['criminal',27]]},
    b:{n:6,src:{floor:4,site:2},enough:false,top:[]},
    c:{n:30,src:{floor:27,site:3},enough:true,top:[['foreign',23],['national-security',3]]}}};
  const names={economic:'Economic',immigration:'Immigration',criminal:'Criminal',foreign:'Foreign Policy','national-security':'National Security'};
  const a=topIssuesCard('a',file,names);
  assert.equal((a.match(/class="ti-name"/g)||[]).length,3);
  assert.match(a,/Economic[\s\S]*Immigration[\s\S]*Criminal/);
  assert.match(a,/From 232 speeches, posts and pages since Jan\. 2025: 231 floor speeches and 1 campaign-site page\./);
  const b=topIssuesCard('b',file,names);
  assert.match(b,/Not enough to tell yet\.<\/b> Only 6 of their speeches/);assert.doesNotMatch(b,/ti-name/);
  assert.match(topIssuesCard('c',file,names),/Only 2 issues come up in at least 3/);
  assert.match(topIssuesCard('nobody',file,names),/Not enough to tell yet/,'no file read for them: unknown, not none');
  assert.equal(topIssuesCard('a',null,names),'','no data file: no card');
  assert.equal(sourceWords({press:1,post:2}),'1 press release and 2 posts');
});

test('subtopics under Economic, Foreign Policy and Healthcare: each needs 3, fewer show when fewer reach it',()=>{
  const st=(text)=>({source:'floor',date:'2026-01-01',text});
  const econ=[...Array(5)].map(()=>st('Tariffs raise prices on every family in this state.')),
    tax=[...Array(3)].map(()=>st('These tax cuts went to the billionaires first.')),
    farm=[...Array(2)].map(()=>st('Our farmers cannot sell their crops abroad anymore.')),
    iran=[...Array(3)].map(()=>st('Iran must never get a nuclear weapon, and the regime knows it.')),
    med=[...Array(4)].map(()=>st('Cutting Medicaid would close rural clinics in my state.'));
  const r=topIssues([...econ,...tax,...farm,...iran,...med]);
  assert.deepEqual(r.subs.economic.map(x=>x[0]),['Tariffs','Taxes'],'farming named twice: not shown');
  assert.deepEqual(r.subs.foreign,[['Iran',3]]);
  assert.deepEqual(r.subs.healthcare,[['Medicaid',4]]);
  const file={since:'2025-01-03',min:15,minIssue:3,minSubtopic:3,people:{x:r}};
  const html=topIssuesCard('x',file,{economic:'Economic',foreign:'Foreign Policy',healthcare:'Healthcare'});
  assert.match(html,/Economic<span class="ti-n"[^>]*>[^<]*<\/span><\/span><span class="ti-sub">\(Tariffs, Taxes\)<\/span>/);
  assert.match(html,/Foreign Policy<span class="ti-n"[^>]*>[^<]*<\/span><\/span><span class="ti-sub">\(Iran\)<\/span>/);
});

test('the same words printed under two headings count once',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'ti-'));
  fs.mkdirSync(path.join(root,'data/record-statements'),{recursive:true});
  const words=['This Act may be cited as the End the Tariff Tax Act, and it repeals the duties.'];
  fs.writeFileSync(path.join(root,'data/record-statements/y.json'),JSON.stringify({statements:[
    {date:'2026-09-14',title:'Introductory Statement on S. 5390',url:'a',sentences:words},
    {date:'2026-09-14',title:'STATEMENTS ON INTRODUCED BILLS AND JOINT RESOLUTIONS',url:'b',sentences:words}]}));
  assert.equal(statementsOf('y',{root}).length,1);
});

test('each issue shows how many statements it was found in, with the kinds on hover',()=>{
  const st=(text,source)=>({source,date:'2026-01-01',text});
  const med=[st('Cutting Medicaid would close rural clinics here.','floor'),st('Cutting Medicaid would close rural clinics here.','floor'),st('Medicaid keeps our hospitals open in small towns.','post')];
  const r=topIssues([...med,...[...Array(12)].map(()=>st('Tariffs raise prices on every family in this state.','site'))]);
  assert.deepEqual(r.bySrc.healthcare,{floor:2,post:1});
  const html=topIssuesCard('x',{since:'2025-01-03',min:15,minIssue:3,people:{x:r}},{economic:'Economic',healthcare:'Healthcare'});
  assert.match(html,/Economic<span class="ti-n" title="12 campaign-site pages">· 12 statements<\/span>/);
  assert.match(html,/Healthcare<span class="ti-n" title="2 floor speeches and 1 post">· 3 statements<\/span>/);
});
