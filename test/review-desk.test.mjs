// The review desk (since Dec. 6, 2026): every queue that waits for a person, decided with one-letter answers through
// each queue's own files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openItems,counts,parseAnswers,apply,card} from '../scripts/review-desk.mjs';
import {sentenceKey} from '../scripts/auto-vote-claims.mjs';

const claim={person:'adams',claim:'Alma voted for the Emmitt Till Anti-lynching Act.',date:'2022-11-04',url:'https://e.org/a',where:'Campaign website, 2022',bill:'117-hr-55',named:'Emmitt Till Anti-lynching Act',
  titles:['Emmett Till Antilynching Act'],said:'Yea',record:{text:'Voted yes on passage of H.R. 55.',url:'https://voteview.com/x',votes:[]},matches:true,why:'Their final votes match what they said.',linkedBy:'claude'};
const pledge={person:'walberg',question:'gun-purchase-limits',side:1,quote:'I will continue to stand up for your right to keep and bear arms.',date:'2021-02-27',url:'https://e.org/w',where:'Campaign website, 2022'};
const trade={id:'t1',status:'new',person:'pelosi',name:'Nancy Pelosi',chamber:'H',owner:'spouse',side:'buy',ticker:'NVDA',kind:'stock',traded:'2026-11-01',disclosed:'2026-11-20',amount:'$1M',filing:'https://disclosures-clerk.house.gov/x'};
const promise=(o={})=>({id:'ann|116-hr-1|support',person:'ann',name:'Ann A',kind:'promise',side:'support',confidence:'high',bill:'116-hr-1',measure:'H.R. 1',title:'For the People Act',
  said:{text:'I will vote for H.R. 1.',date:'2019-01-02',src:{t:'Press release',u:'https://e.org/p'}},link:{how:'named'},
  did:[{kind:'vote',vote:'Yea',question:'On Passage',what:'',date:'2019-03-08',chamber:'H',number:118,url:'https://e.org/v'}],
  draft:{assessment:'consistent',label:'Kept',why:'They voted for it.'},flags:[],...o});
const state=()=>({claim:{items:[{...claim}],read:{}},pledge:{items:[{...pledge}]},trade:{trades:[{...trade},{...trade,id:'t2',status:'checked'}]},
  legal:{people:{bob:{name:'Bob B',found:[{source:'fec',title:'MUR 1',url:'https://fec.gov/1'},{source:'house',title:'Statement',url:'https://ethics.house.gov/2'}]}}},
  legalReviews:{people:{}},claims:{about:'',people:{}},coded:{},
  promise:{items:[promise({id:'d',debate:true}),promise({id:'low',confidence:'low'}),promise(),promise({id:'x',person:'nobody'})]},decisions:{},
  research:{members:[{id:'ann',statements:[]}],cands:[]},profiled:new Set(['ann'])});

test('review desk: every queue, in order, what counts first',()=>{
  const s=state(),o=openItems(s);
  assert.deepEqual(o.map(x=>x.kind),['claim','pledge','trade','legal','legal','promise','promise','promise']);
  assert.deepEqual(o.filter(x=>x.kind==='promise').map(x=>x.ref),['ann|116-hr-1|support','low','d'],'outside debate and surest first; no one without a profile');
  assert.equal(counts(s).trade,1,'a trade already reviewed is not shown');
});

test('review desk: answers like "1y 2n 3-5 y, 6=k"',()=>{
  assert.deepEqual(parseAnswers('1y 2n 3-5 y, 6=k 7: s'),{1:'y',2:'n',3:'y',4:'y',5:'y',6:'k',7:'s'});
});

test('review desk: a vote claim approved counts in data/record-claims.json; one turned down never comes back',()=>{
  let s=state(),o=openItems(s)[0];
  const r=apply(s,o,'y',{today:'2026-12-06'});
  assert.deepEqual(r.dirty,['claim','claims']);assert.equal(r.next,'truth');
  const c=s.claims.people.adams[0];
  assert.equal(c.type,'vote');assert.equal(c.matches,true);assert.equal(c.linked,'claude');assert.equal(c.reviewed,'2026-12-06');
  assert.match(c.note,/linked by Claude and approved by a person/);
  assert.equal(s.claim.items.length,0);
  s=state();o=openItems(s)[0];apply(s,o,'n',{today:'2026-12-06'});
  assert.equal(s.claim.read[sentenceKey('adams',claim)].rejected,true);assert.equal(Object.keys(s.claims.people).length,0);
});

test('review desk: a pledge is checked again before it\'s approved; one turned down is remembered',()=>{
  let s=state(),o=openItems(s)[1];
  const r=apply(s,o,'y',{pledgeCheck:list=>({queue:list,left:[]})});
  assert.deepEqual(s.coded.walberg['gun-purchase-limits'][0],[1,pledge.quote,pledge.date,pledge.url,pledge.where]);assert.equal(r.next,'statements');
  s=state();o=openItems(s)[1];
  assert.match(apply(s,o,'y',{pledgeCheck:()=>({queue:[],left:[{why:'the quote isn\'t word for word'}]})}).skip,/no longer passes.*word for word/);
  assert.equal(s.pledge.items.length,1,'left in the queue');
  apply(s,o,'n');assert.equal(s.pledge.items.length,0);assert.equal(s.pledge.rejected.length,1);
});

test('review desk: trades are marked, and legal records cleared or kept for a case',()=>{
  const s=state(),o=openItems(s);
  apply(s,o[2],'y',{today:'2026-12-06'});assert.equal(s.trade.trades[0].status,'checked');
  apply(s,o[3],'n',{today:'2026-12-06'});
  assert.deepEqual(s.legalReviews.people.bob.records,['https://fec.gov/1']);assert.equal(s.legal.people.bob.found.length,1);
  const r=apply(s,o[4],'y');assert.equal(r.next,'case');
  assert.equal(counts(s).legal,0);assert.equal(counts(s).caseToWrite,1,'kept for a case to be written, not shown again');
});

test('review desk: a verdict on a promise adds the reviewed check, and every decision is kept',()=>{
  let s=state(),o=openItems(s).find(x=>x.ref==='ann|116-hr-1|support');
  const r=apply(s,o,'y',{today:'2026-12-06'});
  assert.deepEqual(r.dirty,['decisions','research']);
  assert.equal(s.research.members[0].statements[0].assessment,'consistent');assert.equal(s.decisions['ann|116-hr-1|support'].decision,'consistent');
  s=state();o=openItems(s).find(x=>x.ref==='ann|116-hr-1|support');apply(s,o,'b');assert.equal(s.research.members[0].statements[0].assessment,'contradiction');
  s=state();o=openItems(s).find(x=>x.ref==='ann|116-hr-1|support');apply(s,o,'n');assert.equal(s.decisions[o.ref].decision,'left out');assert.equal(s.research.members[0].statements.length,0);
  s=state();o=openItems(s).find(x=>x.ref==='ann|116-hr-1|support');o.item.draft={assessment:'unclear',label:'Unclear',why:''};
  assert.match(apply(s,o,'y').skip,/no draft verdict/);
  assert.match(apply(s,openItems(s)[2],'k').skip,/isn't an answer for a trade/);
});

test('review desk: each card has the link, and the plugins are listed for install',()=>{
  const s=state();for(const o of openItems(s))assert.ok(card(o,1).includes('https://'),o.kind);
  assert.match(card(openItems(s)[0],1),/MATCHES/);assert.match(card(openItems(s)[2],1),/isn't wrongdoing/);
  const m=JSON.parse(fs.readFileSync(new URL('../.claude-plugin/marketplace.json',import.meta.url),'utf8'));
  for(const n of ['promise-finder','claim-checker','review-desk'])assert.ok(m.plugins.some(p=>p.name===n&&fs.existsSync(new URL(`../plugins/${n}/skills/${n}/SKILL.md`,import.meta.url))),n);
});
