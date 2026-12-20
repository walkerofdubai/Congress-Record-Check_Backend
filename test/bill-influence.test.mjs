import test from 'node:test';
import assert from 'node:assert/strict';
import {build,lobbyingFor,sponsorFor,goodLink,looseName,report,TOP_CLIENTS} from '../scripts/bill-influence.mjs';
import {billInfluenceHTML,lobbyingHTML} from '../public/bill-influence.js';

const C=(name,reports,url)=>({name,reports,url:url??`https://govrelations.ai/clients/${name.toLowerCase().replace(/\W+/g,'-')}-1`,through:['in-house']});
const L=(top)=>({reports:319,clients:113,firms:86,url:'https://govrelations.ai/bills/119/s-1582',xcheck:{filings:382,source:'Poliscope'},top});
const S={name:'Bill Hagerty',bioguide:'H000601',party:'Republican',state:'TN',funding:{cycles:[2020,2026],donors:10999,raised:33337851.47,smallPct:11.79,
  top:[{name:'NRSC',type:'pac',total:106600,gifts:2},{name:'JANE DOE',type:'individual',total:5000,gifts:1},{name:'MORPAC',type:'pac',total:31750,gifts:10}]}};
const people=[{id:'hagerty',bioguide:'H000601',fecCand:'S0TN00169'}];

test('a client without a govrelations.ai or lda.gov link is left out, with the reason',()=>{
  const r=lobbyingFor(L([C('Visa',18),C('Evil Co',9,'https://evil.example/x'),C('NoLink',5,''),C('Lookalike',4,'https://govrelations.ai.evil.com/x')]));
  assert.deepEqual(r.lobbying.top.map(c=>c.name),['Visa']);
  assert.equal(r.left.length,3);assert.match(r.left[0].why,/not a govrelations/);assert.match(r.left[1].why,/no link/);
  assert.equal(goodLink('http://lda.gov/a'),null);assert.equal(goodLink('https://lda.gov/filings/public/filing/x/print/'),'https://lda.gov/filings/public/filing/x/print/');
});
test('similar client names are flagged for review and never merged',()=>{
  const r=lobbyingFor(L([C('Visa Inc',1),C('VISA U.S.A., INC.',5),C('Block, Inc.',13),C('BLOCK INC.',2),C('Visage Labs',3)]));
  assert.equal(r.lobbying.top.length,5);                       // nothing merged
  assert.equal(r.flags.length,2);
  const visa=r.lobbying.top.find(c=>c.name==='Visa Inc');assert.deepEqual(visa.similar,['VISA U.S.A., INC.']);
  assert.equal(r.lobbying.top.find(c=>c.name==='Visage Labs').similar,undefined);   // a longer word is not the same company
  assert.equal(looseName('Block, Inc.'),looseName('BLOCK INC.'));
});
test('clients are sorted by reports and cut to the top few',()=>{
  const many=Array.from({length:30},(_,i)=>C(`Firm ${String.fromCharCode(65+i%26)}${i}`,i+1));
  const r=lobbyingFor(L(many));assert.equal(r.lobbying.top.length,TOP_CLIENTS);assert.equal(r.lobbying.top[0].reports,30);
});
test('counts that are missing make the lobbying unread, never zero',()=>{
  assert.equal(lobbyingFor({reports:null,clients:1,firms:1,top:[]}).lobbying,null);
  assert.equal(lobbyingFor(undefined).lobbying,null);
  assert.match(lobbyingHTML(null),/not read yet/);
});
test('individual donors are dropped and counted, never named; the sponsor is matched by bioguide ID',()=>{
  const s=sponsorFor(S,people);
  assert.deepEqual(s.top.map(d=>d.name),['NRSC','MORPAC']);assert.equal(s.individualsDropped,1);
  assert.equal(s.person,'hagerty');assert.equal(s.fec,'https://www.fec.gov/data/candidate/S0TN00169/');assert.equal(s.raised,33337851);
  assert.equal(sponsorFor({...S,bioguide:'X999999'},people).person,null);                 // same name, other ID: no match
  assert.equal(sponsorFor({name:'x'},people),null);
});
test('a bad bill id and an unreadable file are reported, not saved',()=>{
  const r=build({bills:[{bill:'S. 1582',lobbying:L([C('Visa',1)])}]},{bills:{}});
  assert.equal(r.added.length,0);assert.match(r.left[0].why,/not a bill id/);
  const n=build(null,{bills:{}});assert.equal(n.checked,false);assert.match(report(n),/Not checked/);
  assert.doesNotMatch(report(n),/no lobbying/i);
});
test('a later run keeps the bills it did not pull again, and queues duplicates once per bill',()=>{
  const a=build({pulled:'2026-12-06',bills:[{bill:'119-s-1582',lobbying:L([C('Block, Inc.',13),C('BLOCK INC.',2)]),sponsor:S}]},{bills:{}},{people,today:'2026-12-06'});
  assert.equal(a.queue.length,1);
  const b=build({bills:[{bill:'119-hr-1',sponsor:S}]},a.out,{people});
  assert.deepEqual(Object.keys(b.out.bills).sort(),['119-hr-1','119-s-1582']);
  assert.deepEqual(b.out.bills['119-hr-1'].notRead,['lobbying']);
});
test('the page shows "not read yet" for a bill with no entry, and links every client to its filings',()=>{
  assert.match(billInfluenceHTML(undefined),/not read yet/);
  const e=build({bills:[{bill:'119-s-1582',lobbying:L([C('Visa',18)]),sponsor:S}]},{bills:{}},{people}).out.bills['119-s-1582'];
  const h=billInfluenceHTML(e);
  assert.match(h,/href="https:\/\/govrelations\.ai\/clients\/visa-1"/);assert.match(h,/never named/);assert.match(h,/don't show that money changed a vote/);
  assert.doesNotMatch(h,/JANE DOE|Jane Doe/);assert.match(h,/NRSC/);
});
test('a bill with counts but no client list, and a Congress Gov Relations has no record of, are said plainly',()=>{
  const r=build({bills:[{bill:'118-hr-815',lobbying:{reports:118,clients:69,firms:60,url:'https://govrelations.ai/bills/118/hr-815',top:[]}},
    {bill:'117-hr-8404',lobbyingNote:'Gov Relations returned nothing for the 117th Congress, so this isn\'t a finding that no one lobbied.',sponsor:S},{bill:'117-hr-3684'}]},{bills:{}},{people});
  assert.deepEqual(r.added,['118-hr-815','117-hr-8404']);assert.equal(r.left.length,1);   // nothing readable: left out, not saved as "none"
  assert.match(billInfluenceHTML(r.out.bills['118-hr-815']),/doesn't list its clients/);
  const h=billInfluenceHTML(r.out.bills['117-hr-8404']);assert.match(h,/not read yet/);assert.match(h,/returned nothing for the 117th/);assert.doesNotMatch(h,/no one lobbied\.<\/p>.*<table/);
});
