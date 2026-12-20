import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReport,formatReport} from '../scripts/ratings-watch.mjs';
test('watch: flags old editions, House-only coverage and empty slots',()=>{
  const members=[{id:'a',chamber:'S'},{id:'b',chamber:'S'},{id:'c',chamber:'H'},{id:'d',chamber:'H'}];
  const groups={x:{org:'X',lean:'liberal',issue:'Guns',year:'2023',matched:3},y:{org:'Y',lean:'conservative',issue:'Guns',status:'to-build'}};
  const people={c:[{group:'x'}],d:[{group:'x'}]};
  const r=buildReport({groups,people,members});
  assert.equal(r.stale[0].key,'x');
  assert.equal(r.chamberGaps[0].key,'x');
  assert.ok(r.waiting[0].fills);
  assert.match(formatReport(r,{date:'2026-12-19'}),/Out of date/);
});
