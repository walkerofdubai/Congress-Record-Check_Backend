import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{savedPath} from '../src/saved-worker.mjs';
const files={'/_api/profile/moore.json':'{"id":"moore"}','/_api/ticker.json':'[1]'};
const env={ASSETS:{fetch:async r=>{const p=new URL(r.url).pathname;return files[p]?new Response(files[p]):p==='/'?new Response('<html>'):new Response('no',{status:404});}}};
const get=(u,m='GET')=>worker.fetch(new Request('https://x.test'+u,{method:m}),env);
test('maps api questions to saved files, and refuses odd ids',()=>{
  assert.equal(savedPath('/api/ticker',null),'/_api/ticker.json');
  assert.equal(savedPath('/api/profile','moore'),'/_api/profile/moore.json');
  assert.equal(savedPath('/api/profile','../x'),null);assert.equal(savedPath('/api/profile',null),null);
  assert.equal(savedPath('/api/refresh',null),null);assert.equal(savedPath('/api/records','a'),null);
});
test('serves saved answers, 404s the rest, passes pages through, and is read-only',async()=>{
  const a=await get('/api/profile?id=moore');assert.equal(a.status,200);assert.deepEqual(await a.json(),{id:'moore'});
  assert.equal((await get('/api/profile?id=nobody')).status,404);
  assert.equal((await get('/api/records?job=x')).status,404);
  assert.equal((await get('/api/refresh','POST')).status,405);
  assert.equal(await (await get('/')).text(),'<html>');
});
