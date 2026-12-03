// The conflict lookups can't stall (Nov. 28, 2026): a request that never answers is given up on and asked again, a busy
// server is waited out, and the daily run in npm start stops itself after its time budget.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {getJSON,REQUEST_MS} from '../scripts/match-conflicts.mjs';

const serve=handler=>new Promise(ok=>{const srv=http.createServer(handler);srv.listen(0,'127.0.0.1',()=>ok(srv));});

test('a request that never answers is given up on after its time, four tries, then an error (not a stall)',async()=>{
  let hits=0;const srv=await serve(()=>{hits++;});   // never answers
  const url=`http://127.0.0.1:${srv.address().port}/x`,t0=Date.now();
  await assert.rejects(getJSON(url,{timeoutMs:200,waitMs:10}),/no answer in 0\.2 s after 4 tries/);
  assert.equal(hits,4);assert.ok(Date.now()-t0<5000,'seconds, not hours');
  srv.closeAllConnections();srv.close();
  assert.equal(REQUEST_MS,45000);
});

test('a busy or failing server is asked again, and the answer used once it comes',async()=>{
  let hits=0;const srv=await serve((req,res)=>{hits++;if(hits<3){res.writeHead(hits===1?429:503);res.end();}else{res.writeHead(200,{'Content-Type':'application/json'});res.end('{"ok":1}');}});
  assert.deepEqual(await getJSON(`http://127.0.0.1:${srv.address().port}/x`,{timeoutMs:2000,waitMs:5}),{ok:1});
  assert.equal(hits,3);srv.close();
});

test('the daily run has a time budget and always says where it stopped',()=>{
  const src=fs.readFileSync(new URL('../scripts/match-conflicts.mjs',import.meta.url),'utf8'),local=fs.readFileSync(new URL('../scripts/local.mjs',import.meta.url),'utf8');
  assert.ok(local.includes("'lookup','--minutes','300'"));
  assert.ok(src.includes('for(const org of todo){if(Date.now()>until){n--;break;}n++;'));
  assert.ok(src.includes('fs.writeSync(1,`\\nStopped: saved'),'written straight out, so the message isn\'t lost when it exits');
  assert.ok(src.includes("left for the next run"));
});
