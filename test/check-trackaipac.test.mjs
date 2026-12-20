import test from 'node:test';
import assert from 'node:assert/strict';
import {slugParts,matchMember,parseTotal,compare} from '../scripts/check-trackaipac.mjs';

const members=[
  {id:'cruz',name:'Ted Cruz',state:'TX',chamber:'S'},
  {id:'ajohnson',name:'Andy Johnson',state:'TX',chamber:'H'},
  {id:'bjohnson',name:'Andy B. Johnson',state:'TX',chamber:'H'},
  {id:'bell',name:'Wesley Bell',state:'MO',chamber:'H'},
  {id:'stevens',name:'Haley M. Stevens',state:'MI',chamber:'H'},
  {id:'carson',name:'Andre Carson',state:'IN',chamber:'H'},
  {id:'juliacarson',name:'Julia Carson',state:'IN',chamber:'H'},
];
test('member page addresses read, candidate pages skipped',()=>{
  assert.deepEqual(slugParts('/tracker/people/member-ted-cruz-tx-sen-r'),{name:'ted cruz',state:'TX',seat:'sen',party:'R'});
  assert.equal(slugParts('/tracker/people/candidate-candidates-1-40'),null);
});
test('a person is matched by first name, last name, state and chamber; a middle initial is ignored',()=>{
  assert.equal(matchMember(slugParts('/tracker/people/member-ted-cruz-tx-sen-r'),members).id,'cruz');
  assert.equal(matchMember(slugParts('/tracker/people/member-haley-stevens-mi-11-d'),members).id,'stevens');
});
test('a namesake is never guessed: same last name, other first name, other chamber',()=>{
  assert.equal(matchMember(slugParts('/tracker/people/member-andre-carson-in-07-d'),members).id,'carson');
  assert.equal(matchMember(slugParts('/tracker/people/member-ted-cruz-tx-12-r'),members),null,'House seat is not the senator');
  assert.equal(matchMember(slugParts('/tracker/people/member-ted-bell-mo-01-d'),members),null);
  // two House members with the same state, first and last name match more than one: skipped, not picked
  const dup=[...members,{id:'ajohnson2',name:'Andy Johnson Jr.',state:'TX',chamber:'H'}];
  assert.equal(matchMember(slugParts('/tracker/people/member-andy-johnson-tx-05-r'),dup),null);
});
test('a nickname is matched by last name, party and seat, never by last name alone',()=>{
  const m=[{id:'sanders',name:'Bernard Sanders',state:'VT',chamber:'S',party:'I'},{id:'huizenga',name:'William P. Huizenga',state:'MI',chamber:'H',party:'R',district:4},{id:'other',name:'Pat Huizenga',state:'MI',chamber:'H',party:'R',district:9}];
  assert.equal(matchMember(slugParts('/tracker/people/member-bernie-sanders-vt-sen-i'),m).id,'sanders');
  assert.equal(matchMember(slugParts('/tracker/people/member-bill-huizenga-mi-04-r'),m).id,'huizenga');
  assert.equal(matchMember(slugParts('/tracker/people/member-bill-huizenga-mi-05-r'),m),null,'other district');
  assert.equal(matchMember(slugParts('/tracker/people/member-bill-huizenga-mi-04-d'),m),null,'other party');
});
test("their page's total is read",()=>{
  assert.equal(parseTotal('<h2>Israel Lobby <span>Total</span> <b>$1,611,495</b></h2>'),1611495,'tags between the words are ignored');
  assert.equal(parseTotal('<div>Israel Lobby Total $1,611,495</div>'),1611495);
  assert.equal(parseTotal('<p>nothing</p>'),null,'no total is unknown, not $0');
});
test('which gaps are leads',()=>{
  assert.equal(compare(1611495,873000),'they-show-more');
  assert.equal(compare(36298931,1277496),'they-show-more');
  assert.equal(compare(1230328,1168798),'close');
  assert.equal(compare(50000,0),'close','a small gap is not a lead');
  assert.equal(compare(100000,300000),'we-show-more');
});
