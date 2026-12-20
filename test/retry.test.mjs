import test from 'node:test';
import assert from 'node:assert/strict';
import {withRetry,transient,SourceError} from '../src/sources.mjs';
const reset=()=>Object.assign(new TypeError('fetch failed'),{cause:{code:'ECONNRESET'}});
const nap=()=>Promise.resolve();
test('a dropped connection is tried again, then succeeds',async()=>{
  let n=0;const r=await withRetry(async()=>{if(++n<3)throw reset();return 'ok';},{sleep:nap});
  assert.equal(r,'ok');assert.equal(n,3);
});
test('a timeout is tried again; giving up rethrows the last error after 4 attempts',async()=>{
  let n=0;await assert.rejects(withRetry(async()=>{n++;throw new DOMException('t','TimeoutError');},{sleep:nap}),{name:'TimeoutError'});
  assert.equal(n,4);
});
test('an HTTP answer such as 429 or 403 is never retried here',async()=>{
  let n=0;await assert.rejects(withRetry(async()=>{n++;throw new SourceError('x.gov returned HTTP 403',0,403);},{sleep:nap}));
  assert.equal(n,1);assert.equal(transient(new SourceError('Source returned invalid JSON')),false);
});
