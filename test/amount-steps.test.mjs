import test from 'node:test';import assert from 'node:assert/strict';
import {amountSteps,stepOf,amountStepsBar,AMOUNT_EDGES} from '../public/seats.js';
test('every tracker uses the same six dollar steps',()=>{
  const a=amountSteps([600,9e5]),b=amountSteps([1e4,2.4e7]);
  assert.equal(a.count,6);assert.deepEqual(a.edges,b.edges);assert.deepEqual(a.edges,AMOUNT_EDGES);
});
test('a total falls in the step whose edge it has reached',()=>{
  const s=amountSteps([500,2e6]);
  assert.equal(stepOf(4999,s),0);assert.equal(stepOf(5000,s),1);assert.equal(stepOf(24999,s),1);assert.equal(stepOf(499999,s),3);assert.equal(stepOf(5e5,s),4);assert.equal(stepOf(999999,s),4);assert.equal(stepOf(1e6,s),5);
});
test('no amounts gives no steps',()=>{assert.equal(amountSteps([]),null);assert.equal(amountSteps([0,-5]),null);});
test('the legend lists all six steps, top first, even when the tracker has nobody in the top one',()=>{
  const h=amountStepsBar(amountSteps([500,9e5]));
  assert.equal((h.match(/<li>/g)||[]).length,6);
  assert.ok(h.indexOf('$1M and up')<h.indexOf('$500K – $1M'));assert.ok(h.includes('Under $5K'));assert.ok(h.includes('$5K – $25K')&&h.includes('$100K – $500K'));
  assert.ok(h.includes('Most · $900K')&&h.includes('Least · $500'));
});
