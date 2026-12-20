// The 2028 presidential race page: the Filed rule, the sourced lists, profile matching and the page itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pickFiled,buildRace,displayName,partyOf,MIN_RAISED,readFec} from '../scripts/build-race-2028.mjs';
import {raceHTML,fmtDate,isOld} from '../public/race-2028.js';

const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const people=read('data/race-2028.json'),fec=read('data/race-2028-fec.json');
const senate=read('public/senate.json').senators,house=read('public/house.json').members;
const roster=new Map([...senate,...house].map(p=>[p.id,p]));

test('Filed: $50,000 or more raised, and nobody under it', ()=>{
  assert.equal(MIN_RAISED,50000);
  const {filed,under}=pickFiled(fec.candidates,people);
  assert.deepEqual(filed.map(f=>f.name),['Phyllis Jager','Diane Sare','Dan Greaney']);
  assert.ok(filed.every(f=>f.raised>=MIN_RAISED));
  const pope=under.find(u=>u.fec==='P00013045');
  assert.equal(pope.raised,44060,'the largest Democrat stays under the bar');
  assert.ok(fec.candidates.every(c=>c.raised>0),'every saved filer reported money');
});

test('Filed: the bar is exact, the officeholder exception, the won\'t-run list and duplicate rows', ()=>{
  const c=[{id:'A',name:'DOE, JANE',party:'DEM',raised:50000},{id:'B',name:'ROE, RICK',party:'REP',raised:49999},
    {id:'C',name:'GOV, MAJOR',party:'REP',raised:0},{id:'D',name:'SCOTT, RICK',party:'REP',raised:900000},{id:'A',name:'DOE, JANE',party:'DEM',raised:50000}];
  const p={considering:[{name:'Major Gov',party:'R',fec:'C',major:true}],off:[{name:'Rick Scott',party:'R'}]};
  const {filed,under}=pickFiled(c,p);
  assert.deepEqual(filed.map(f=>[f.fec,f.why]),[['A','raised'],['C','major']]);
  assert.deepEqual(under.map(u=>u.fec),['B']);
  assert.ok(!filed.concat(under).some(x=>x.fec==='D'),'someone who said they won\'t run never shows');
});

test('a curated person who meets the Filed rule moves to Filed and shows once', ()=>{
  const p={considering:[{party:'O',name:'Jo Jorgensen',fec:'P00013524',exploratory:true,date:'2026-05-28',source:'x',url:'https://x'}]};
  const low=buildRace(p,{read:'2026-12-09',candidates:[{id:'P00013524',name:'JORGENSEN, JO DR.',party:'LIB',raised:11766}]});
  assert.equal(low.parties.O.considering.length,1);assert.equal(low.parties.O.filed.length,0);
  const high=buildRace(p,{read:'2026-12-09',candidates:[{id:'P00013524',name:'JORGENSEN, JO DR.',party:'LIB',raised:60000}]});
  assert.equal(high.parties.O.considering.length,0);assert.equal(high.parties.O.filed.length,1);
});

test('FEC names and parties read plainly', ()=>{
  assert.equal(displayName('POPE SR, WAYNE ANTHONY'),'Wayne Anthony Pope Sr.');
  assert.equal(displayName('AYYADURAI, SHIVA DR.'),'Shiva Ayyadurai');
  assert.equal(displayName('WASHINGTON, GEORGE LEE III'),'George Lee Washington III');
  assert.deepEqual(['DEM','REP','LIB','UN','IND'].map(partyOf),['D','R','O','O','O']);
});

test('every Considering and Media entry has a date and a link; Considering has their own words or an exploratory committee', ()=>{
  for(const p of [...people.considering,...people.media]){
    assert.match(p.date,/^\d{4}-\d{2}(-\d{2})?$/,p.name);
    assert.match(p.url,/^https:\/\//,p.name);assert.ok(p.source,p.name);
    assert.ok(['D','R','O'].includes(p.party),p.name);
  }
  for(const p of people.considering)assert.ok(p.exploratory||p.quote?.length>5,`${p.name}: a quote or an exploratory committee`);
  for(const p of people.media)assert.ok(!p.quote,`${p.name}: media speculation carries no quote of theirs`);
  const names=[...people.considering,...people.media].map(p=>p.name);
  assert.equal(new Set(names).size,names.length,'no one is in two columns');
  const off=new Set(people.off.map(o=>o.name));
  assert.ok(!names.some(n=>off.has(n)),'no one who said they won\'t run is listed');
});

test('profile links only to the same person: id, first and last name match (no namesakes)', ()=>{
  for(const p of [...people.considering,...people.media].filter(p=>p.id)){
    const r=roster.get(p.id);
    assert.ok(r,`${p.name}: ${p.id} is on the site`);
    const [first,...rest]=p.name.split(' '),last=rest.at(-1);
    assert.ok(r.name.includes(last)&&r.name.includes(first),`${p.name} is ${r.name}`);
  }
  // The usual trap: Kelly and Kennedy have namesakes on the site.
  assert.equal(people.considering.find(p=>p.name==='Mark Kelly').id,'kelly');
  assert.equal(roster.get('mkelly').name.includes('Mark'),false);
  assert.equal(people.considering.find(p=>p.name==='John Kennedy').id,'kennedy');
  assert.equal(roster.get('kennedy').state,'LA');
});

test('the page: three columns per party, Waiting for anyone without a profile, links escaped', ()=>{
  const race=buildRace(people,fec);
  const html=raceHTML(race,new Set(['kelly','paul']));
  assert.equal((html.match(/class="r28-row /g)||[]).length,3);
  assert.equal((html.match(/class="r28-cell /g)||[]).length,9);
  assert.match(html,/href="#kelly">Profile/);
  assert.doesNotMatch(html,/href="#khanna"/,'a profile not loaded gets Waiting, not a link');
  assert.match(html,/<h4><a class="r28-pl" href="#kelly">Mark Kelly<\/a><\/h4>/,'a name with a page gets the dotted underline link');
  assert.match(html,/<h4>Ro Khanna<\/h4>/,'a name without a page has no line');
  assert.ok(html.includes(`Media speculated · ${people.media.length}`),'the count is the reviewed list\'s (11 until Dec. 10, 2026)');assert.match(html,/Not their own words/);
  assert.match(html,/No one meets the bar yet\./,'Democrats have no one filed');
  assert.match(html,/Oct\. 17, 2025 · <a [^>]+>AP, via OPB<\/a> · <span class="r28-old">over a year old/);
  assert.match(html,/Rick Scott is left off/);
  const evil=raceHTML(buildRace({considering:[{party:'D',name:'<b>x</b>',quote:'"><script>',date:'2026-01-01',source:'s',url:'https://x'}]},{candidates:[]}));
  assert.doesNotMatch(evil,/<script>|<b>x/);
  assert.match(raceHTML(null),/Waiting/);
});

test('dates', ()=>{
  assert.equal(fmtDate('2026-10-28'),'Oct. 28, 2026');assert.equal(fmtDate('2026-09'),'Sept. 2026');
  assert.equal(isOld('2025-10-17','2026-12-09'),true);assert.equal(isOld('2026-01-01','2026-12-09'),false);
});

test('the FEC read takes every page and stops on an error', async ()=>{
  const pages=[{pagination:{pages:2,count:3},results:[{candidate_id:'A',name:'A, B',party:'DEM',receipts:'10.4',coverage_end_date:'2026-09-30T00:00:00'}]},
    {pagination:{pages:2,count:3},results:[{candidate_id:'C',name:'C, D',party:'REP',receipts:0}]}];
  let i=0;const got=await readFec('k',{fetchImpl:async u=>{assert.match(u,/api_key=k/);return {ok:true,json:async()=>pages[i++]};},sleep:async()=>{}});
  assert.deepEqual(got,{filedTotal:3,candidates:[{id:'A',name:'A, B',party:'DEM',raised:10,through:'2026-09-30'},{id:'C',name:'C, D',party:'REP',raised:0,through:null}]});
  await assert.rejects(readFec('header',{fetchImpl:async u=>{assert.doesNotMatch(u,/api_key/);return {ok:false,status:429};}}),/429/);
});

test('the monthly job runs it', async ()=>{
  const {JOBS}=await import('../scripts/autopilot.mjs');
  assert.deepEqual(JOBS.find(j=>j.key==='race-2028').steps,[['scripts/build-race-2028.mjs']]);
});
