// The split-flap reveal's rules (public/split-flap.js): what flips, what never does, and that a run lands on the real value.
import test from 'node:test';
import assert from 'node:assert/strict';
import {flipSet,isFigure,runFor,blankFor} from '../public/split-flap.js';

test('split-flap: a digit, a sign and (on a score tile) a grade letter flip; a "$", "M", "~" or "." never do',()=>{
  assert.equal(flipSet('7',false),'0123456789');
  assert.equal(flipSet('−',true),' +−');
  assert.equal(flipSet('D',true),'ABCDF');
  assert.equal(flipSet('M',false),null,'a letter in a dollar amount stays still');
  for(const ch of '$~.%')assert.equal(flipSet(ch,true),null);
});

test('split-flap: only a real figure flips, so an unread record never looks like it has a number',()=>{
  for(const t of ['A+','D−','F','−97','+68','34.7%','100.0%'])assert.ok(isFigure(t,'tile'),t);
  for(const t of ['Not graded yet','Provisional','Very liberal','Not read yet','None',"Can't read"])assert.ok(!isFigure(t,'tile')&&!isFigure(t,'wealth'),t);
  for(const t of ['$1M–$5M','~$2.4M','14','0'])assert.ok(isFigure(t,'wealth'),t);
});

test('split-flap: every run ends on the real character',()=>{
  for(const [ch,set] of [['7','0123456789'],['0','0123456789'],['D','ABCDF'],['−',' +−'],['A','ABCDF']])
    for(const n of [7,12,21]){const r=runFor(ch,set,n);assert.equal(r.length,n+1);assert.equal(r.at(-1),ch);assert.ok(r.slice(1).every(c=>set.includes(c)));}
});

test('split-flap: every cell starts blank, a digit at 0 and a letter or sign at "-"',()=>{
  assert.equal(runFor('7','0123456789',9)[0],'0');
  assert.equal(runFor('D','ABCDF',9)[0],'-');
  assert.equal(runFor('−',' +−',9)[0],'-');
  assert.equal(blankFor('0123456789'),'0');
  assert.equal(blankFor('ABCDF'),'-');
});
