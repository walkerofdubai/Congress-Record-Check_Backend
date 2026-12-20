// "Not yet due" and the evidence behind each verdict (since Dec. 8, 2026): what an uncounted promise is waiting for,
// shown as its own group, and a label for the strength of the evidence. Neither changes a grade.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {judge,takesOfficeOn,waitingReview,compactPromise} from '../scripts/build-promises.mjs';
import {promiseScore} from '../public/grades.js';

const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../public/remake.css',import.meta.url),'utf8');
const promise={date:'2026-10-01',qs:[['minimum-wage',1]]};

test('someone who won gets the day they take office: the next Jan. 3',()=>{
  assert.equal(takesOfficeOn('2026-12-08'),'2027-01-03');
  assert.equal(takesOfficeOn('2027-01-03'),'2027-01-03');
  assert.equal(takesOfficeOn('2027-01-04'),'2028-01-03');
  const v=judge(promise,[],{from:null,to:null,current:false,takes:true},{today:'2026-12-08'});
  assert.equal(v.status,'not-tested','the status stays as it was');
  assert.equal(v.starts,'2027-01-03');
  assert.equal(judge(promise,[],{from:null,to:null,current:false},{today:'2026-12-08'}).starts,undefined,'a candidate who lost gets none');
});

test('the start day leaves the grade alone',()=>{
  const p={key:'minimum-wage@2026-10-01',qs:[['minimum-wage',1]],status:'not-tested',date:'2026-10-01',kind:'campaign',starts:'2027-01-03'};
  assert.deepEqual(compactPromise(p),{key:p.key,qs:p.qs,status:p.status,date:p.date,kind:p.kind},'not in what the grade reads');
  assert.deepEqual(promiseScore([],[],[p],'2026-12-08'),promiseScore([],[],[{...p,starts:undefined}],'2026-12-08'));
});

test('possible promises waiting for a first review are counted by person from both queues',()=>{
  assert.deepEqual(waitingReview({items:[{person:'pappas'},{person:'pappas'},{person:'durbin'}]},{items:[{person:'pappas'}]},null),{pappas:3,durbin:1});
});

test('each uncounted promise is grouped by what it waits for; only the label changes',()=>{
  assert.ok(app.includes("if(status==='no-action')return 'due';"),'no action yet, with a deadline, is not yet due');
  assert.ok(app.includes("{'one-bill':'second-bill','nothing-to-oppose':'nothing-yet',reviewed:'reviewed-wait','not-in-office':'out','left-office':'out'}[p.rule]||'not-tested'"));
  assert.ok(app.includes("status:waitKind(p,promiseStatus(p,today),today)"),'built on the same status the grade reads');
  assert.ok(app.includes('Not looked at yet: ${wr} more.'),'unknown is not none: the list says it isn\'t complete');
});

test('the evidence label: official records, an independent fact-check, or none yet',()=>{
  assert.ok(app.includes("const EVC={official:['ev-off','Official records'],independent:['ev-ind','Independent fact-check'],none:['ev-none','None yet']};"));
  assert.ok(app.includes("return evLine('none','No bill or vote of theirs on it since the promise.');"));
  assert.ok(app.includes("${evLine('official','Checked against the roll call.')}"),'a vote claim');
  assert.match(css,/\.ev-none \{[^}]*border-style: dashed;/);
});
