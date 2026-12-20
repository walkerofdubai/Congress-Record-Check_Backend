import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {problems,check,ISSUES} from '../scripts/interview-queue.mjs';

const people=new Set(['ossoff','collins']);
const ok={id:'ossoff-m4a-2020-10-01',person:'ossoff',issue:'M4A',side:'oppose',kind:'direct',asked:'Do you support Medicare for All?',quote:'No.',date:'2020-10-01',url:'https://www.axios.com/example/',outlet:'Axios',found:'2026-12-16',status:'pending'};

test('a complete item passes; the queue file on disk is clean', ()=>{
  assert.deepEqual(problems(ok,people,'2026-12-16'),[]);
  assert.deepEqual(check(JSON.parse(fs.readFileSync(new URL('../data/interview-queue.json',import.meta.url)))),[]);
});
test('the issues are the site\'s own list, no leans, no made-up people, no future dates', ()=>{
  assert.ok(ISSUES.includes('Raise Minimum Wage $15+')&&ISSUES.includes('Cancel Student Debt'));
  assert.ok(problems({...ok,issue:'Medicare'},people).length);
  assert.ok(problems({...ok,side:'lean-oppose'},people).length);
  assert.ok(problems({...ok,person:'smith'},people).length);
  assert.ok(problems({...ok,date:'2030-01-01'},people,'2026-12-16').length);
  assert.ok(problems({...ok,asked:''},people).length);
  assert.ok(problems({...ok,url:'http://x.com/a'},people).length);
});
test('the same answer found twice is flagged', ()=>{
  assert.equal(check({items:[ok,{...ok,id:'b',url:'https://other.com/x/'}]},people).length,1);
});
