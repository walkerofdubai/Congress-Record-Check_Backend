// Trustworthy (approved Dec. 2, 2026; Keeps Their Word before): 70% Campaign Promises Kept + 30% Truthful Statements, a
// part without enough dropping out; implied promises counted like stated ones; checked claims from cleared fact-checkers
// and reviewed vote claims (only those: the owner's call, Dec. 2, 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {TRUSTWORTHY,TRUTH_POINTS,claimPoints,truthfulStatements,trustworthy,keepsTheirWord,SIX} from '../public/six-scores.js';
import {promiseScore} from '../public/grades.js';
import {normalizeRating,publisherOf,personClaims,buildTruth} from '../scripts/build-truth.mjs';
import {claimantIs,exportClaims} from '../scripts/export-truth.mjs';
import {impliedPromise,buildPromises,IMPLIED_PARTS} from '../scripts/build-promises.mjs';
import {recordClaimIn,recordClaims} from '../scripts/find-record-claims.mjs';
import {voteviewBill,finalVote,billVotes} from '../scripts/check-vote-claims.mjs';
import {RANK_BY} from '../public/rankings.js';
import {JOBS} from '../scripts/autopilot.mjs';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const st=a=>({assessment:a});
const fc=rating=>({kind:'factcheck',claim:'x',rating,url:'https://example.org/'+Math.random()});

test('the formula: 70% promises and 30% truthful statements; a part without enough drops out',()=>{
  assert.deepEqual(TRUSTWORTHY,{promises:0.70,truth:0.30,minClaims:5,minFactChecks:1,firm:{promises:7,claims:10,factChecks:3}});
  assert.deepEqual(TRUTH_POINTS,{'true':1,'mostly-true':0.75,'half-true':0.5,'mostly-false':0.25,'false':0});
  assert.equal(SIX.find(s=>s.key==='word').name,'Trustworthy');
  assert.equal(keepsTheirWord,trustworthy,'the old name still works');
  // 4 kept, 2 partly, 1 broken: 71.4. Claims: true, mostly true, half true, false, a record check that matches: 3.25 ÷ 5 = 65.
  const promises={statements:[st('consistent'),st('consistent'),st('consistent'),st('consistent'),st('partial'),st('compromise'),st('contradiction')]};
  const truth={claims:[fc('true'),fc('mostly-true'),fc('half-true'),fc('false'),{kind:'record',claim:'I voted for it',matches:true}]};
  // (since Dec. 6, 2026 a grade needs 7 decided promises: these 7 have enough, the 5 claims (short of 10 with 3 fact-checks) drop out)
  const fewer={statements:promises.statements.slice(1)};
  const both=trustworthy(fewer,{truth});
  assert.deepEqual([both.score.pct,both.truth.pct,both.pct,both.provisional.pct],[66.7,65,null,66.2],'6 decided promises and 5 claims: provisional');
  assert.equal(trustworthy(promises,{truth}).pct,71.4,'7 decided promises: graded, the 5 claims drop out');
  assert.deepEqual(both.weights,{promises:0.7,truth:0.3});
  assert.match(both.why,/^Provisional: based on only 6 decided promises, 5 checked claims, 4 from fact-checkers; a grade needs at least 7 decided promises, or at least 10 checked claims, at least 3 of them from published fact-checkers$/);
  assert.equal(trustworthy(fewer,{truth:{claims:truth.claims.slice(0,4)}}).provisional.pct,66.7,'4 claims: Truthful Statements drops out, promises count in full');
  const onlyTruth=trustworthy({statements:[st('consistent')]},{truth});
  assert.deepEqual([onlyTruth.provisional.pct,onlyTruth.weights.truth],[65,1],'1 promise: Truthful Statements counts in full');
  // A grade: 7 decided promises, or 10 checked claims with 3 from fact-checkers; a part with enough counts alone
  const ten={statements:[...promises.statements,st('consistent'),st('consistent'),st('contradiction')]};
  const g=trustworthy(ten,{truth});assert.equal(g.score.clear,10);assert.equal(g.pct,g.score.pct,'promises with enough; the 5 claims drop out');assert.equal(g.provisional,null);
  assert.deepEqual(g.weights,{promises:1,truth:0});
  const tenClaims={claims:[...truth.claims,fc('true'),fc('true'),fc('mostly-true'),fc('false'),fc('true')]};
  const t10=trustworthy({},{truth:tenClaims});assert.equal(t10.truth.firm,true);assert.ok(Number.isFinite(t10.pct));
  assert.equal(trustworthy({},{truth:{claims:[...Array.from({length:8},()=>({kind:'record',claim:'I voted for it',matches:true})),fc('true'),fc('true')]}}).truth.firm,false,'10 claims, only 2 fact-checks: provisional');
  const none=trustworthy({},{});
  assert.equal(none.pct,null);assert.equal(none.provisional,null);assert.match(none.why,/^Needs at least 7 decided promises \(0 so far\), or at least 10 checked claims, at least 3 of them from published fact-checkers \(0 so far, 0 fact-checked\)$/);
  // Since Dec. 2, 2026: what they say about their own votes can't grade them alone.
  const votes={claims:Array.from({length:5},()=>({kind:'record',claim:'I voted for it',matches:true}))};
  assert.deepEqual([truthfulStatements(votes).n,truthfulStatements(votes).pct],[5,null],'5 vote claims, no fact-check: not counted');
  assert.equal(truthfulStatements({claims:[...votes.claims,fc('false')]}).pct,83.3,'one fact-check among them and it counts');
  assert.equal(trustworthy({},{truth:votes}).pct,null);
  assert.deepEqual(none.needs.map(n=>n[1]),[false,false]);
  assert.equal(claimPoints({kind:'factcheck',rating:'misleading'}),null,'off the scale: not counted');
  assert.equal(claimPoints({kind:'record',matches:false}),0);
  assert.deepEqual(truthfulStatements(truth).by,{'true':1,'mostly-true':1,'half-true':1,'mostly-false':0,'false':1});
});

test('fact-check ratings: the scale, Pinocchios, and nothing off it',()=>{
  const r=['True','Mostly True','Half True','Mostly False','False','Pants on Fire!','Four Pinocchios','One Pinocchio','Mixture','Misleading','Needs Context','Lacks context.','False.'];
  assert.deepEqual(r.map(normalizeRating),['true','mostly-true','half-true','mostly-false','false','false','false','mostly-true','half-true',null,null,null,'false']);
  const pubs={politifact:{name:'PolitiFact',match:'politifact',status:'allowed'},snopes:{name:'Snopes',match:'snopes',status:'pending'}};
  assert.equal(publisherOf('PolitiFact',pubs).key,'politifact');assert.equal(publisherOf('Someone',pubs),null);
  const x=personClaims({claims:[{claim:'A',publisher:'PolitiFact',rating:'Mostly True',url:'https://p/1',date:'2025-01-02'},{claim:'B',publisher:'Snopes',rating:'False',url:'https://s/1'},
    {claim:'C',publisher:'PolitiFact',rating:'Misleading',url:'https://p/2'},{claim:'A again',publisher:'PolitiFact',rating:'True',url:'https://p/1'}]},
    [{type:'vote',claim:'I voted for S. 46',date:'2025-03-01',url:'https://c/1',record:{text:'Voted yes on passage of S. 46'},matches:true,reviewed:'2026-12-02'},
     {type:'vote',claim:'Not reviewed',date:'2025-03-01',url:'https://c/2',record:{text:'x'},matches:true},
     {claim:'I cosponsored it',date:'2025-03-01',url:'https://c/3',record:{text:'Cosponsored S. 46'},matches:true,reviewed:'2026-12-02'}],pubs);
  assert.deepEqual(x.claims.map(c=>[c.kind,c.rating||c.matches]),[['record',true],['factcheck','mostly-true']],'newest first; the pending fact-checker, the off-scale rating, the repeat, the unreviewed check and the check that isn\'t about a vote left out');
  assert.deepEqual(x.left,{publisher:1,rating:1});
  const {file}=buildTruth({exports:{ossoff:{claims:[]}},records:{},publishers:pubs,built:'2026-12-02'});
  assert.deepEqual([file.publishers,file.people],[['PolitiFact'],{}],'no claims, no entry');
  const fcs=JSON.parse(read('../data/fact-checkers.json')).publishers;
  assert.ok(Object.values(fcs).length>=10&&Object.values(fcs).every(p=>p.checked&&p.terms),'each fact-checker\'s terms are noted');
  assert.deepEqual(Object.entries(fcs).filter(([,p])=>p.status==='allowed').map(([k])=>k),['factcheck-org'],'only FactCheck.org allows it (Dec. 2, 2026); PolitiFact and Check Your Fact need written permission, the others couldn\'t be read');
});

test('the export keeps only claims the person made',()=>{
  const p={name:'Jon Ossoff',short:'Jon'};
  assert.ok(claimantIs('Jon Ossoff',p));assert.ok(claimantIs('Sen. Jon Ossoff',p));
  assert.ok(!claimantIs('Ossoff',p),'a surname alone could be anyone');assert.ok(!claimantIs('Viral image',p));assert.ok(!claimantIs('Jon Smith',p));
  const trump={name:'Donald J. Trump',short:'Trump'};
  assert.ok(claimantIs('Donald Trump',trump));assert.ok(claimantIs('Donald J. Trump',trump));
  assert.ok(!claimantIs('Donald Trump Jr.',trump),'his son is someone else');assert.ok(!claimantIs('Donald J. Trump Jr.',trump));
  assert.ok(!claimantIs('Eric Trump',trump));
  const jr={name:'Hank Johnson Jr.',short:'Johnson'};
  assert.ok(claimantIs('Hank Johnson Jr.',jr));assert.ok(claimantIs('Hank Johnson',jr),'people often drop their own suffix');assert.ok(!claimantIs('Hank Johnson Sr.',jr));
  const out=exportClaims([{subject:'ossoff',payload:JSON.stringify({claim:'X',claimant:'Jon Ossoff',url:'https://p/1',date:'2024-05-01',rating:'True',publisher:'PolitiFact'})},
    {subject:'ossoff',payload:{claim:'Y',claimant:'Facebook posts',url:'https://p/2'}}],new Map([['ossoff',p]]));
  assert.deepEqual(out.ossoff.map(c=>c.claim),['X']);
});

test('implied promises: all three parts with sources, a verdict and a review, then they count like stated ones',()=>{
  assert.deepEqual(IMPLIED_PARTS,['signal','break','reaction']);
  const part=t=>({text:t,sources:[{t:'Source',u:'https://example.org/'+t}]});
  const e={question:'abortion',side:1,date:'2018-10-06',signal:part('backed'),break:part('confirmed'),reaction:part('turned away'),status:'broken',why:'Went against it.',reviewed:'2026-12-02'};
  const p=impliedPromise(e);
  assert.deepEqual([p.key,p.kind,p.status,p.qs],['implied:abortion@2018-10-06','implied','broken',[['abortion',1]]]);
  assert.match(impliedPromise({...e,reaction:{text:'x',sources:[]}}).error,/the reaction needs its text and a source/);
  assert.match(impliedPromise({...e,reviewed:null}).error,/not reviewed/);
  const {people,skipped}=buildPromises({statements:{},people:[{id:'collins',name:'Susan Collins'}],evidence:()=>null,campaign:()=>null,dirs:new Map(),elect:()=>false,today:'2026-12-02',
    implied:{collins:[e,{...e,date:'2020-01-01',status:'nope'}]}});
  assert.equal(people.collins.length,1);assert.equal(skipped.length,1);
  assert.deepEqual([promiseScore([],[],people.collins,'2026-12-02').broken],[1],'counted as a broken promise');
  assert.deepEqual(JSON.parse(read('../data/implied-promises.json')).people,{},'none approved yet');
});

test('vote claims: what they say about how they voted, and the roll calls on the bill',()=>{
  assert.ok(recordClaimIn('I voted for the Inflation Reduction Act.',[]));assert.ok(recordClaimIn('Jon consistently voted against the bill to ban stock trading.',['Ossoff','Jon']));
  assert.ok(recordClaimIn('I have never voted for a tax increase.',[]));
  assert.ok(!recordClaimIn('Jon cosponsored the bill to ban stock trading.',['Ossoff','Jon']),'only vote claims count (Dec. 2, 2026)');
  assert.ok(!recordClaimIn('I will vote for it.',[]));assert.ok(!recordClaimIn('Republicans voted against it.',[]));
  const c=recordClaims([{text:'In 2025 I voted for S. 46 to protect patients. We must act. I also voted for the Inflation Reduction Act.',date:'2025-07-01',url:'https://x',where:'Campaign website, 2026'}],[]);
  assert.deepEqual(c.map(x=>[x.text,x.bills]),[['In 2025 I voted for S. 46 to protect patients.',['119-s-46']],['I also voted for the Inflation Reduction Act.',['117-hr-5376']]],'bill numbers and well-known names');
  assert.deepEqual(['119-hr-1','117-s-2938','112-hconres-13'].map(voteviewBill),['HR1','S2938','HCONRES13']);
  assert.deepEqual(['On Passage','On Motion to Concur in the Senate Amendment','On Agreeing to the Conference Report','On Motion to Suspend the Rules and Agree','On Passage of the Bill',
    'On Motion to Recommit','On Agreeing to the Amendment','On Motion to Recommit Conference Report with Instructions','Table Motion to Reconsider'].map(finalVote),[true,true,true,true,true,false,false,false,false]);
  // Some Congresses' files write numbers as "10713.0".
  const files={rollcalls:[{rollnumber:'549',bill_number:'HR6833',date:'2022-03-31',vote_question:'On Passage',vote_desc:'Affordable Insulin Now Act',vote_result:'Passed'},{rollnumber:'548',bill_number:'HR6833',date:'2022-03-31',vote_question:'On Motion to Recommit'},{rollnumber:'550',bill_number:'HR6834'}],
    votes:[{rollnumber:'549.0',icpsr:'21178.0',cast_code:'1.0'},{rollnumber:'548',icpsr:'21178',cast_code:'6'},{rollnumber:'549',icpsr:'99',cast_code:'6'}]};
  const v=billVotes(files,'117-hr-6833',21178,{congress:117,chamber:'H'});
  assert.deepEqual(v.map(x=>[x.roll,x.cast,x.final]),[[549,'Yea',true],[548,'Nay',false]]);
  assert.equal(v[0].url,'https://voteview.com/rollcall/RH1170549');
  assert.equal(billVotes({...files,votes:[]},'117-hr-6833',21178,{congress:117,chamber:'H'})[0].cast,'Not a member','not in the chamber that day');
});

test('the tab, Rankings and the monthly job',()=>{
  const app=read('../public/app.js'),css=read('../public/remake.css');
  assert.ok(app.includes("formula:'Trustworthy = 70% × Campaign Promises Kept + 30% × Truthful Statements'"));
  assert.ok(app.includes("['word','Trustworthy']"),'the tab');
  assert.ok(app.includes('<h4 class="st-sub">Implied promises</h4>')&&app.includes('<h4 class="st-sub" id="w-stated">How promises are checked</h4>')&&app.includes('<h4 class="st-sub">How statements are checked</h4>'));
  assert.ok(app.includes("An example: Susan Collins, who isn\\'t on the site."),'the approved example when someone has none');
  assert.ok(app.includes("{label:'Campaign Promises Kept',tip:TM.promises,")&&app.includes("{label:'Truthful Statements',tip:TM.truth,"));
  assert.ok(!/Mockup|tw-mock/.test(app+css),'no mockup leftovers');
  assert.deepEqual([RANK_BY.word.name,RANK_BY.word.left,RANK_BY.word.right],['Trustworthy','Top 10 Most Trustworthy','Top 10 Least Trustworthy']);
  const job=JOBS.find(j=>j.key==='truth');assert.deepEqual(job.steps.map(s=>s[0]),['scripts/export-truth.mjs','scripts/find-record-claims.mjs','scripts/check-vote-claims.mjs','scripts/auto-vote-claims.mjs','scripts/build-truth.mjs'],'since Dec. 3, 2026 the vote claims are found, looked up and decided automatically too');
  assert.ok(fs.existsSync(new URL('../public/truth.json',import.meta.url)));
});
