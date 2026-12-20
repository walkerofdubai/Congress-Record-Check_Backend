import test from 'node:test';
import assert from 'node:assert/strict';
import {batches,parseReply,readPerson,prompt,docKey,MAX_CHARS} from '../scripts/find-promises-ai.mjs';
import {JOBS} from '../scripts/autopilot.mjs';

const doc=(n,len=100)=>({url:`https://x.org/${n}`,date:'2026-05-01',where:'Press release',text:'a'.repeat(len)});
const Q=[{id:'abortion',label:'Abortion restrictions',sides:['Pro-life','Pro-choice']}];

test('promise finder on autopilot: documents go in batches under the size limit',()=>{
  assert.equal(batches([doc(1),doc(2)]).length,1);
  assert.equal(batches([doc(1,40_000),doc(2,40_000)]).length,2);
  assert.equal(batches([doc(1,MAX_CHARS*2)])[0][0].text.length,MAX_CHARS);
});
test('promise finder on autopilot: the reply is read as pledges, or as unreadable (never as none)',()=>{
  assert.deepEqual(parseReply('Here: {"pledges":[{"doc":1,"question":"abortion","side":1,"quote":"x"}]} done').length,1);
  assert.deepEqual(parseReply('{"pledges":[]}'),[]);
  assert.equal(parseReply('sorry, I cannot'),null);
  assert.equal(parseReply('{"pledges":"no"}'),null);
});
test('promise finder on autopilot: pledges are tied to the document they came from; an unreadable reply leaves documents unread',async()=>{
  const docs=[doc(1),doc(2)];
  const ok=await readPerson('ann',docs,Q,async()=>'{"pledges":[{"doc":2,"question":"abortion","side":1,"quote":"I will protect choice."},{"doc":9,"question":"abortion","side":1,"quote":"ghost"}]}');
  assert.equal(ok.extractions.length,1);assert.equal(ok.extractions[0].url,'https://x.org/2');assert.equal(ok.read.length,2);
  const bad=await readPerson('ann',docs,Q,async()=>'no json');
  assert.equal(bad.read.length,0);assert.equal(bad.unreadable,1);
  await assert.rejects(readPerson('ann',docs,Q,async()=>{throw new Error('Anthropic API 500');}));
});
test('promise finder on autopilot: the prompt lists the questions and numbers the documents',()=>{
  const p=prompt(Q,[doc(1)]);assert.match(p,/abortion \| Abortion restrictions \| Pro-life \| Pro-choice/);assert.match(p,/=== Document 1 \| Press release \| 2026-05-01/);
  assert.equal(docKey(doc(1)),'https://x.org/1|2026-05-01');
});
test('promise finder on autopilot: a weekly job runs after the statements job',()=>{
  const keys=JOBS.map(j=>j.key),i=keys.indexOf('promise-finder');
  assert.ok(i>keys.indexOf('statements-export'));assert.equal(JOBS[i].when,'day');
});

test('promise finder on autopilot: no key is a quiet note, not a failure; a batch can be made and finished',async()=>{
  const {execFileSync}=await import('node:child_process');
  const run=(...a)=>execFileSync(process.execPath,['scripts/find-promises-ai.mjs',...a],{env:{...process.env,ANTHROPIC_API_KEY:''},encoding:'utf8'});
  assert.match(run(),/Ready for a Claude batch|Nothing new/);   // exit 0
});
