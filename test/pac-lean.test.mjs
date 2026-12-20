// Which party a PAC gives to (scripts/build-pac-lean.mjs): by FEC committee ID, last three cycles, from its own gifts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {giftSide,summarize,MIN_GIFTS} from '../scripts/build-pac-lean.mjs';
const party=new Map([['H1','REP'],['H2','DEM'],['H3','LIB']]);
const line=(id,tp,cand,amt,elect='P2026')=>{const f=new Array(21).fill('');f[0]=id;f[3]=elect;f[5]=tp;f[14]=String(amt);f[16]=cand;return f;};
test('a gift counts for the candidate\'s party; spending against counts for the other, in general elections only',()=>{
  assert.deepEqual(giftSide(line('C1','24K','H1',5000),party),{id:'C1',side:'R',amount:5000});
  assert.deepEqual(giftSide(line('C1','24K','H2',5000),party),{id:'C1',side:'D',amount:5000});
  assert.deepEqual(giftSide(line('C1','24A','H1',900,'G2026'),party),{id:'C1',side:'D',amount:900});
  assert.equal(giftSide(line('C1','24A','H1',900,'P2026'),party),null,'against in a primary says nothing');
  assert.equal(giftSide(line('C1','24K','H3',5000),party),null,'another party is not counted');
  assert.equal(giftSide(line('C1','24K','NOPE',5000),party),null,'an unknown candidate is not counted');
});
test('too few gifts name no side; the shares are kept',()=>{
  const s=summarize({A:{R:MIN_GIFTS-1,D:0},B:{R:75,D:25000},C:{R:0,D:0}});
  assert.equal(s.A.lean,null);assert.equal(s.B.lean,'democrat');assert.equal(s.B.rShare,0.3);assert.equal(s.C.lean,null);assert.equal(s.C.rShare,null);
});
