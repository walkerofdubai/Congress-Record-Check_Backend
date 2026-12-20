import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {summaryRow,addUp,careerCyclesOf} from '../scripts/build-money-periods.mjs';
import {moneyMapBlock,periodCamp} from '../public/money-map.js';

const row=(over={})=>({receipts:100,transfers:10,disbursements:90,cash:5,own:0,indiv:60,pac:20,party:2,end:'2026-11-23',...over});
test('summaryRow reads the FEC candidate summary columns',()=>{
  const c=new Array(30).fill('');Object.assign(c,{5:'123841218.87',6:'12065927.92',7:'126451000.4',10:'2380785.18',11:'0',12:'0',17:'109669896.56',25:'1131217.12',26:'11000',27:'11/23/2026'});
  const r=summaryRow(c);assert.equal(r.receipts,123841218.87);assert.equal(r.pac,1131217.12);assert.equal(r.end,'2026-11-23');assert.equal(r.cash,2380785.18);
});
test('addUp adds the cycles, takes cash from the last one, and starts Jan 1 of the first cycle’s first year',()=>{
  const x=addUp({2022:[row()],2024:[row({receipts:50,cash:1})],2026:[row({cash:7})]},[2022,2024,2026]);
  assert.equal(x.camp.receipts,250);assert.equal(x.camp.cash,7);assert.equal(x.camp.start,'2021-01-01');assert.equal(x.camp.indiv,180);
});
test('a cycle with no candidate row makes the period unread, never zero',()=>{
  const x=addUp({2022:[row()],2026:[row()]},[2022,2024,2026]);
  assert.ok(x.why.includes('2023–2024'));assert.equal(x.camp,undefined);
});
test('the career runs from the first cycle on file to the latest, so a gap is seen',()=>{
  assert.deepEqual(careerCyclesOf({2018:1,2024:1,2026:1},2026),[2018,2020,2022,2024,2026]);
});
test('the real file: Kaptur’s last 5 years are her three cycles added up',()=>{
  const d=JSON.parse(fs.readFileSync(new URL('../public/money-periods.json',import.meta.url),'utf8'));
  assert.equal(d.people.kaptur.five.receipts,14753343.96);assert.deepEqual(d.people.kaptur.five.cycles,[2022,2024,2026]);
});
const s={id:'x',camp:{receipts:1000,itemized:300,unitemized:200,pac:100,start:'2025-01-01',end:'2026-09-30',cmte:'X for Congress',cmteId:'C1'}};
const mp={people:{x:{five:{receipts:5000,indiv:3000,pac:900,party:0,transfers:0,candidate:0,other:0,disbursements:4000,cash:50,start:'2021-01-01',end:'2026-09-30',cycles:[2022,2024,2026]}}},why:{y:{five:'because'}}};
test('the shared switch: this cycle is the profile’s own figures, the five years the added-up ones with individuals not split',()=>{
  const base={sharedSwitch:true,v2:true,moneyPeriods:mp};
  assert.equal(periodCamp(s,{...base,period:'cycle'}),null);
  const five=moneyMapBlock(s,{...base,period:'five'});
  assert.match(five,/Individual donors/);assert.match(five,/not split by gift size yet/);assert.match(five,/data-mm-period="five" aria-pressed="true"/);
  assert.match(five,/\$5,000/);assert.doesNotMatch(five,/Small donors/);
  assert.match(five,/Not read yet.*corporate PACs/s);
  const cycle=moneyMapBlock(s,{...base,period:'cycle'});assert.match(cycle,/Small donors/);assert.doesNotMatch(cycle,/Individual donors/);
});
test('a member the file couldn’t add up says Not read yet, not $0',()=>{
  const un=moneyMapBlock({...s,id:'y'},{sharedSwitch:true,v2:true,moneyPeriods:mp,period:'five'});
  assert.match(un,/Not read yet.*Because/);assert.doesNotMatch(un,/mm2-bars/);
});
test('without the shared switch (the Finance tab) the card keeps its own switch and the cycle figures',()=>{
  const old=moneyMapBlock(s,{v2:true,moneyPeriods:mp,period:'five'});assert.doesNotMatch(old,/data-mm-period/);assert.match(old,/Small donors/);
});
