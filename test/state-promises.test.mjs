// Promises of someone who never served in Congress, checked against their state legislature record (Dec. 2, 2026): their
// tagged state bills (public/question-state.json) stand in for congressional votes, with the same verdict rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stateEvidence,buildPromises} from '../scripts/build-promises.mjs';

const items={'minimum-wage':[[0,'s','2019-02-01','TX HB 1 (2019): Relating to the minimum wage increase','https://openstates.org/tx/1','Sponsored it in the Texas legislature.'],
  [0,'state','2021-05-01','TX HB 7 (2021): Raise the minimum wage','https://openstates.org/tx/7','Voted yes in the Texas legislature on: passage.'],
  [0,'state','2021-05-02','TX HB 9 (2021): Lower the minimum wage','https://openstates.org/tx/9','Voted no in the Texas legislature on: passage.']]};

test('state bills as actions: one per bill and side, with the bill\'s name and link',()=>{
  const ev=stateEvidence(items);
  assert.deepEqual(ev['minimum-wage'].map(a=>[a[0].split(' (')[0],a[1],a[2],a[3]]),[['state:TX HB 1','s','2019-02-01',0],['state:TX HB 7','y','2021-05-01',0],['state:TX HB 9','n','2021-05-02',0]]);
  assert.deepEqual(ev['minimum-wage'][0][4],{t:'TX HB 1 (2019): Relating to the minimum wage increase',u:'https://openstates.org/tx/1'});
});

test('kept on two state bills; a promise after their last state action isn\'t tested yet',()=>{
  const statements={x:{'minimum-wage':[[0,'I will raise the minimum wage to $15.','2018-10-01','https://x.example','Campaign website, 2018: Issues'],
    [0,'I will fight to raise the minimum wage.','2026-10-01','https://x.example/2026','Campaign website, 2026: Issues']]}};
  const {people}=buildPromises({statements,people:[{id:'x',name:'Pat Example',short:'Example'}],evidence:()=>null,campaign:()=>null,dirs:new Map(),elect:()=>false,today:'2026-12-02',state:id=>id==='x'?items:null});
  const [late,early]=[people.x.find(p=>p.date==='2026-10-01'),people.x.find(p=>p.date==='2018-10-01')];
  assert.equal(early.status,'kept');assert.match(early.why,/All 3 actions after the promise/);assert.ok(early.acts.every(a=>a[1].startsWith('state:')));
  assert.equal(late.status,'not-tested');assert.match(late.why,/after their last action on file in the state legislature/);
});

test('the promise card names the state bill and says where it\'s from',()=>{
  const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
  assert.ok(app.includes("if(String(a[1]).startsWith('state:'))"));
  assert.ok(app.includes('<small>In the state legislature</small>'));
});
