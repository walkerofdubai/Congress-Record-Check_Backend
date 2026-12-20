import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {exportApi,peopleIds,WHOLE} from '../scripts/export-api.mjs';

test('api export: saves each answer as a file, lists what was missing, never writes an empty file',async()=>{
  const out=await fs.mkdtemp(path.join(os.tmpdir(),'api-'));
  const asked=[];
  const get=async u=>{asked.push(u);
    if(u.endsWith('/api/ticker'))return {ok:true,status:200,text:'{"items":[]}'};
    if(u.includes('/api/profile?id=ossoff'))return {ok:true,status:200,text:'{"id":"ossoff"}'};
    if(u.includes('/api/profile?id=nobody'))return {ok:false,status:404,text:'{"error":"Profile not found"}'};
    if(u.includes('/api/consistency'))return {ok:true,status:200,text:'<html>oops</html>'};
    return {ok:true,status:200,text:'{}'};};
  const r=await exportApi({base:'http://x',ids:['ossoff','nobody'],out,get});
  assert.equal(asked.length,WHOLE.length+4);
  assert.equal(await fs.readFile(path.join(out,'profile/ossoff.json'),'utf8'),'{"id":"ossoff"}');
  assert.equal(await fs.readFile(path.join(out,'ticker.json'),'utf8'),'{"items":[]}');
  await assert.rejects(fs.readFile(path.join(out,'profile/nobody.json')),'a 404 is not saved');
  await assert.rejects(fs.readFile(path.join(out,'consistency/ossoff.json')),'a page that is not JSON is not saved');
  assert.deepEqual(r.missing.map(m=>m.file).sort(),['consistency/nobody.json','consistency/ossoff.json','profile/nobody.json']);
  assert.ok(r.files.every(f=>f.bytes>0&&f.gz>0));
});

test('api export: asks for every person on the site, once',async()=>{
  const ids=await peopleIds(async f=>JSON.parse(await fs.readFile(new URL('../'+f,import.meta.url),'utf8')));
  assert.ok(ids.length>=600&&new Set(ids).size===ids.length,`${ids.length} people`);
  assert.ok(ids.includes('ossoff')&&ids.includes('murkowski'));
});
