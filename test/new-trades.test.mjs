import test from 'node:test';
import assert from 'node:assert/strict';
import {publicView} from '../scripts/trade-watch.mjs';
import {newTradesHTML,tradeSummary,SHOWN} from '../public/new-trades.js';
const q={built:'2026-12-17',trades:[
  {person:'a',status:'new',traded:'2026-11-01',disclosed:'2026-12-10',daysToDisclose:39,owner:'member',asset:'Acme <Co>',ticker:'ACM',kind:'stock',side:'buy',amount:'$1K–$15K',filing:'https://x/1.pdf'},
  {person:'a',status:'wrong',traded:'2026-11-02',disclosed:'2026-12-11',owner:'member',asset:'Wrong',side:'sell',amount:'$1K–$15K',filing:'https://x/2.pdf'},
  {person:'a',status:'new',traded:'2026-10-01',disclosed:'2026-12-12',daysToDisclose:72,owner:'spouse',asset:'Bond',kind:'bond',side:'partial sell',amount:'$15K–$50K',filing:'https://x/3.pdf'},
  {person:'a',status:'new',asset:'No filing',side:'buy',owner:'member'},
  {person:'b',status:'checked',owner:'unknown',asset:'Z',side:'sell',filing:'https://x/4.pdf'}]};
test('the public view drops wrong matches and trades without a filing, newest first',()=>{
  const v=publicView(q);
  assert.equal(v.people.a.length,2);assert.equal(v.people.a[0].asset,'Bond');assert.equal(v.people.b.length,1);assert.ok(v.people.b[0].checked);
  assert.ok(!v.people.a.some(t=>t.asset==='Wrong'||t.asset==='No filing'));
});
test('summary counts buys, sells, late and accounts',()=>{
  const m=tradeSummary(publicView(q).people.a);
  assert.deepEqual([m.n,m.buys,m.sells,m.late],[2,1,1,1]);assert.deepEqual(m.owners.sort(),['Spouse','Their own']);
});
test('nothing is drawn without trades, and text is escaped, with the filing link and the not-scored line',()=>{
  assert.equal(newTradesHTML([],'x'),'');assert.equal(newTradesHTML(undefined,'x'),'');
  const h=newTradesHTML(publicView(q).people.a,'2026-12-17');
  assert.match(h,/Acme &lt;Co&gt;/);assert.match(h,/href="https:\/\/x\/1\.pdf"/);assert.match(h,/Not scored yet/);assert.match(h,/not a finding of wrongdoing/);
  assert.doesNotMatch(h,/suspicious/i);
});
test('only the first rows show; the rest are hidden behind Show all',()=>{
  const rows=Array.from({length:SHOWN+3},(_,i)=>({traded:'2026-11-0'+(i%9+1),owner:'member',asset:'A'+i,side:'buy',filing:'https://x/'+i}));
  const h=newTradesHTML(rows,'d');
  assert.equal((h.match(/nt-extra/g)||[]).length,3);assert.match(h,new RegExp(`Show all ${SHOWN+3}`));
});
