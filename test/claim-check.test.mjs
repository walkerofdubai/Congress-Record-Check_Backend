// The claim checker (since Dec. 6, 2026): Claude links a vote claim to one bill and the way it says they voted; the
// roll calls decide it, by truth:auto's rules, and a person approves it in the review desk.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {words,titleFits,pickBatch,checkOne,sentenceKey} from '../scripts/claim-check.mjs';

const vote=(o={})=>({bill:'117-hr-55',congress:117,chamber:'H',roll:494,date:'2022-02-28',question:'On Motion to Suspend the Rules and Pass, as Amended',final:true,cast:'Yea',result:'Passed',url:'https://voteview.com/rollcall/RH1170494',...o});
const s={person:'adams',text:'Alma voted for the Emmitt Till Anti-lynching Act and she will support efforts.',date:'2022-11-04',url:'https://example.org/a',where:'Campaign website, 2022'};
const ok={n:1,bill:'117-hr-55',said:'Yea',name:'Emmitt Till Anti-lynching Act'};

test('claim checker: the way a sentence names a bill must share a word with its titles, or be its number',()=>{
  assert.deepEqual(words('the major tax-reform bill'),['major','tax','reform']);
  assert.ok(titleFits('major tax-reform','115-hr-1',['Tax Cuts and Jobs Act']));
  assert.ok(titleFits('Emmitt Till Anti-lynching Act','117-hr-55',['Emmett Till Antilynching Act']));
  assert.ok(!titleFits('the largest border security bill in history','119-hr-1',['One Big Beautiful Bill Act','An act to provide for reconciliation pursuant to title II of H. Con. Res. 14.']),'a description the titles don\'t share is left out');
  assert.ok(titleFits('H.R. 9','116-hr-9',[]));
  assert.ok(!titleFits('H.R. 9','116-hr-8',['Climate Action Now Act']),'a number in the name must be the bill\'s own');
});

test('claim checker: a batch skips what was decided, queued or read, and reaches many people',()=>{
  const c=(t,u='https://e.org/'+t)=>({text:t,url:u,date:'2022-01-01'});
  const cands={ann:[c('a1'),c('a2'),c('a3')],bob:[c('b1')],cat:[c('c1'),c('c2')]};
  const b=pickBatch(cands,{size:4});
  assert.deepEqual(b.map(x=>x.text),['a1','b1','c1','a2'],'one each before a second from anyone');
  assert.deepEqual(b.map(x=>x.n),[1,2,3,4]);
  const decided=new Set([sentenceKey('ann',c('a1'))]),queue={items:[{person:'bob',claim:'b1',url:'https://e.org/b1'}],read:{[sentenceKey('cat',c('c1'))]:{at:'x'}}};
  assert.deepEqual(pickBatch(cands,{decided,queue,size:10}).map(x=>x.text),['a2','c2','a3']);
});

test('claim checker: the record decides, and only a sure record is queued',()=>{
  const r=checkOne(s,ok,{titles:['Emmett Till Antilynching Act'],votes:[vote()],today:'2026-12-06'});
  assert.equal(r.queue.matches,true);assert.equal(r.queue.bill,'117-hr-55');assert.equal(r.queue.linkedBy,'claude');
  assert.match(r.queue.record.text,/^Voted yes on .* of H\.R\. 55 \(117th Congress; House, February 28, 2022\)\.$/);
  assert.equal(checkOne(s,{...ok,said:'Nay'},{titles:['Emmett Till Antilynching Act'],votes:[vote()]}).queue.matches,false,'said against, voted for: doesn\'t match');
  assert.match(checkOne(s,ok,{titles:['Emmett Till Antilynching Act'],votes:[vote(),vote({roll:600,cast:'Nay'})]}).read,/both ways/);
  assert.match(checkOne(s,ok,{titles:['Emmett Till Antilynching Act'],votes:[vote({date:'2023-01-05'})]}).read,/No final vote of theirs on that bill before they said it/);
  assert.match(checkOne(s,ok,{titles:['Emmett Till Antilynching Act'],votes:[vote({final:false})]}).read,/No final vote/,'a procedural vote doesn\'t decide it');
});

test('claim checker: what can\'t be checked is left out with the reason, and read only when trying again won\'t help',()=>{
  const why=(c,o={})=>checkOne(s,{...ok,...c},{titles:['Emmett Till Antilynching Act'],votes:[vote()],...o});
  assert.match(why({skip:'a city council vote'}).read,/not a claim about their own vote.*city council/);
  assert.match(why({bill:'HR 55'}).left,/Congress>-<type>-<number>/);
  assert.match(why({bill:'99-hr-55'}).left,/101st on/);
  assert.match(why({said:'yes'}).left,/Yea or Nay/);
  assert.match(why({name:'the Emmett Till Act'}).left,/word for word/,'the name must be copied from the sentence');
  assert.match(why({},{titles:null}).left,/couldn't be read/);
  assert.match(why({},{titles:[]}).read,/no titles on file/);
  assert.match(why({},{titles:['Climate Action Now Act']}).read,/doesn't share a word/);
});

test('claim checker: truth:auto leaves alone what the claim checker queued or a person turned down',()=>{
  const src=fs.readFileSync(new URL('../scripts/auto-vote-claims.mjs',import.meta.url),'utf8');
  assert.ok(src.includes("readIf('data/claim-check-queue.json')")&&src.includes('if(v.rejected)held.add(k)'));
  assert.ok(src.includes('export function recordCheck(item,dir,isBill,t,n)'),'one set of rules for both');
  const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.match(pkg.scripts['claims:check'],/scripts\/claim-check\.mjs/);
});
