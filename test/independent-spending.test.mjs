import test from 'node:test';
import assert from 'node:assert/strict';
import {independentSupport,independentOppose,rivalsOf,committeeCheck} from '../scripts/build-corporate-pacs.mjs';
import {careerAmount} from '../public/career.js';

// itpas2.txt: cmte|amndt|rpt|pgi|image|type|entity|name|city|state|zip|employer|occupation|date|amount|other id|cand id|tran id|file|memo|memo text|sub id
const row=(type,cand,amt,memo='')=>['C00799031','N','Q2','P2024','1',type,'COM','VENDOR','X','DC','20001','','','06032024',amt,'',cand,'T1','1',memo,'','9'].join('|');
test('ads for a candidate (24E) are counted apart from checks; a check or an opposing ad is not one',()=>{
  assert.deepEqual(independentSupport(row('24E','H8MI11254',1000)),{cand:'H8MI11254',cmte:'C00799031',amount:1000,date:'06032024'});
  assert.equal(independentSupport(row('24A','H8MI11254',1000)),null);
  assert.equal(independentSupport(row('24K','H8MI11254',1000)),null);
  assert.equal(independentSupport(row('24E','H8MI11254',1000,'X')),null,'a memo line is detail of another entry');
  assert.equal(committeeCheck(row('24E','H8MI11254',1000)),null,'ads are never a check');
});
test('ads against a candidate (24A) are read; presidential races and blank IDs are not',()=>{
  assert.equal(independentOppose(row('24A','H8MO01143',3724884)).opposed,'H8MO01143');
  assert.equal(independentOppose(row('24A','P00009423',9499999)),null,'a presidential race has no members');
  assert.equal(independentOppose(row('24A','',100)),null);
  assert.equal(independentOppose(row('24E','H8MO01143',100)),null);
});
test("an opposed candidate's rivals are the others in the same race, never the candidate",()=>{
  const raceOf=new Map([['H8MO01143','MO|H|01'],['H4MO01234','MO|H|01'],['H0TX02001','TX|H|02']]);
  const inRace=new Map([['MO|H|01',['H8MO01143','H4MO01234']],['TX|H|02',['H0TX02001']]]);
  assert.deepEqual(rivalsOf('H8MO01143',raceOf,inRace),['H4MO01234']);
  assert.deepEqual(rivalsOf('H0TX02001',raceOf,inRace),[],'unopposed: nobody to credit');
  assert.deepEqual(rivalsOf('H9XX00000',raceOf,inRace),[],'a candidate not on file credits nobody');
});
test('the career amount keeps ads apart from the checks total',()=>{
  const h={people:{a:1},trackers:{aipac:{a:[100,1,2020,2024]}},ie:{aipac:{a:[5000,1,2024,2024]}},ieAgainst:{aipac:{a:[7000,1,2024,2024]}},routed:{aipac:{2024:{a:300}}}};
  const c=careerAmount(h,'aipac','a');
  assert.deepEqual([c.pac,c.routed,c.ie,c.against,c.total],[100,300,5000,7000,400]);
});
