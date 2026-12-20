// Each score's provisional tile uses its own wording and minimum (Dec. 8, 2026): before, every one used Working Families
// First's, so a provisional Trustworthy read "Only undefined scored actions on undefined bills".
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {provisionalDetail,trustworthy,peopleFirst,TRUSTWORTHY,PEOPLE_FIRST} from '../public/six-scores.js';

test('Trustworthy provisional tile names promises and claims, with its own minimum', () => {
  const s=provisionalDetail('word',{pct:58.3,promises:6,claims:2,factChecked:1});
  assert.equal(s,`Only 6 decided promises and 2 checked claims (1 fact-checked); a grade needs ${TRUSTWORTHY.firm.promises} promises, or ${TRUSTWORTHY.firm.claims} claims with ${TRUSTWORTHY.firm.factChecks} fact-checked`);
  assert.doesNotMatch(s,/undefined|scored action|bill/);
  assert.match(provisionalDetail('word',{pct:50,promises:1,claims:1,factChecked:0}),/Only 1 decided promise and 1 checked claim \(0 fact-checked\)/);
  assert.match(provisionalDetail('word',{pct:50,promises:3,claims:0,factChecked:0}),/^Only 3 decided promises and 0 checked claims; a grade/);
});

test('Working Families First keeps its wording', () => {
  assert.equal(provisionalDetail('peoplefirst',{pct:40,n:7,bills:3}),`Only 7 scored actions on 3 bills; a grade needs ${PEOPLE_FIRST.firm.actions} on ${PEOPLE_FIRST.firm.bills} bills`);
  assert.equal(provisionalDetail('peoplefirst',{pct:40,n:1,bills:1}),`Only 1 scored action on 1 bill; a grade needs ${PEOPLE_FIRST.firm.actions} on ${PEOPLE_FIRST.firm.bills} bills`);
});

test('never "undefined", for any score or a missing field', () => {
  for(const k of ['word','peoplefirst','showsup','unbought','aboveboard','other'])
    for(const p of [{},{pct:10},{pct:10,n:2,bills:1,promises:3,claims:4,factChecked:1}])
      assert.doesNotMatch(provisionalDetail(k,p),/undefined|NaN/,`${k} ${JSON.stringify(p)}`);
  assert.equal(provisionalDetail('word',null),'');
});

test('works on the objects the scores really return', () => {
  const w=trustworthy({statements:[],promises:[]},{truth:{claims:[...Array(5)].map((_,i)=>({rating:i<2?'true':'false'}))}});
  assert.ok(w.provisional,'5 fact-checked claims is provisional');
  assert.match(provisionalDetail('word',w.provisional),/^Only 0 decided promises and 5 checked claims \(5 fact-checked\)/);
  const scored=[...Array(4)].map((_,i)=>({bill:'b'+(i%2)}));
  const pf=peopleFirst({pct:50,n:4,nPeople:2,nProfit:2,scored},{index:null,why:'none'});
  assert.ok(pf.provisional);
  assert.match(provisionalDetail('peoplefirst',pf.provisional),/^Only 4 scored actions on 2 bills/);
});

test('the profile tile uses the helper, not Working Families First wording for everyone', () => {
  const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
  assert.match(app,/esc\(provisionalDetail\(k,pv\)\)/);
  assert.doesNotMatch(app,/Only \$\{pv\.n\} scored action/);
});
