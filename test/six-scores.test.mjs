import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {leanLabel,issueLeans,ideology,ratingsLean,dwLean,keepsTheirWord,showsUp,unbought,unboughtPledges,stockHoldings,aboveBoard,tradeConflicts,behaviorCci,peopleFirst,SIX,UNBOUGHT,lobbySummary,tradeCoverage,tradesIn,TRADES_FRESH_DAYS,provisionalDetail} from '../public/six-scores.js';
import {makeScorer} from '../public/scoring.js';

const read=f=>JSON.parse(fs.readFileSync(new URL(`../${f}`,import.meta.url),'utf8'));

test('Ideology: a lean on each left–right issue, the overall average, and the two checks',()=>{
  assert.deepEqual([-100,-61,-60,-20,0,20,21,60,61,100,null].map(leanLabel),['Very liberal','Very liberal','Liberal','Moderate','Moderate','Moderate','Conservative','Conservative','Very conservative','Very conservative',null]);
  const issues=[{id:'guns',label:'Guns',liberalSide:'A'},{id:'taxes',label:'Taxes',liberalSide:'A'},{id:'imm',label:'Immigration',liberalSide:'B'},{id:'tariffs',label:'Tariffs',liberalSide:null,leanNote:'Not left–right'}];
  const vote=(side,bill)=>({type:'senate_vote',side,bill});
  const person={evidence:{
    guns:[vote('B','a'),vote('B','b'),vote('A','c'),vote('B','d')],           // 3 conservative, 1 liberal: +50
    taxes:[vote('B','e'),{type:'stated',side:'A'}],                            // the vote counts, the statement doesn't: +100
    imm:[{type:'stated',side:'B'},{type:'stated',side:'B'}],                    // statements only, both liberal (B): −100
    tariffs:[vote('A','f')]}};                                                 // shown, no lean
  const leans=issueLeans(person,issues);
  assert.deepEqual(leans.map(x=>[x.id,x.lean,x.basis]),[['guns',50,'record'],['taxes',100,'record'],['imm',-100,'statements'],['tariffs',null,'record']]);
  assert.equal(leans[3].cross,true);
  const x=ideology({...person,ideo:{dim1:0.45}},issues,{ratings:[{org:'NRA',lean:'conservative',grade:'A'},{org:'LCV',lean:'liberal',score:20},{org:'AFL-CIO',lean:'liberal',score:30}]});
  assert.deepEqual([x.lean,x.label,x.dw,x.ratings.lean],[17,'Moderate',45,67]);
  // Fewer than three left–right issues: no overall lean.
  assert.equal(ideology({evidence:{guns:person.evidence.guns}},issues).lean,null);
  assert.equal(dwLean(null),null);
  assert.deepEqual(ratingsLean([{org:'X',lean:'liberal'}]),{lean:null,rows:[]});
});

test('Trustworthy (Keeps Their Word before Dec. 2, 2026) and Effectiveness (Shows Up before Nov. 29, 2026): the examples in the proposal',()=>{
  const st=a=>({assessment:a});
  // 4 kept, 2 partially kept (one a compromise), 1 broken: 100 × (4 + 0.5 + 0.5) ÷ 7 = 71.
  const w=keepsTheirWord({statements:[st('consistent'),st('consistent'),st('consistent'),st('consistent'),st('partial'),st('compromise'),st('contradiction'),{assessment:'consistent',debate:true}]});
  // 7 decided: a grade (since Dec. 6, 2026 it needs 7; 10 before)
  assert.deepEqual([w.pct,w.letter,w.provisional],[71.4,'C',null]);
  assert.deepEqual(w.parts.find(p=>p.key==='partly'),{key:'partly',label:'Partially kept (½)',value:2});
  assert.deepEqual(w.parts.map(p=>p.key),['promises','truth','kept','partly','broken','alleged','clear'],'the two parts, then the four verdicts and the count');
  assert.deepEqual([w.parts[0].value,w.parts[0].weight,w.parts[1].value,w.parts[1].weight],[71.4,1,null,0],'no checked claims: promises count in full');
  assert.equal(keepsTheirWord({statements:[st('consistent')]}).pct,null);
  const attendance={source:'https://voteview.com/data',people:{x:{years:{2025:{votes:100,missed:2}},spans:[],missed:{}}},days:{}};
  const getItDone={people:{x:{congresses:{119:{chamber:'S',party:'D',sponsored:10,advanced:4}}}},medians:{119:{S:{D:0.2}}}};
  // Attendance 90 and Lawmaking (Get It Done) 100; no cross-party record, so its 25% goes to the other two: 0.4 × 90 + 0.6 × 100.
  const u=showsUp({id:'x'},{attendance,getItDone,asOfYear:2026});
  assert.deepEqual([u.pct,u.letter,u.parts.map(p=>p.value),u.parts.map(p=>p.weight)],[96,'A',[90,100,null],[0.4,0.6,0]]);
  // Without Get It Done, Attendance alone.
  assert.equal(showsUp({id:'x'},{attendance,getItDone:null,asOfYear:2026}).pct,90);
  assert.equal(showsUp({id:'y'},{attendance,getItDone,asOfYear:2026}).pct,null);
  // Which way it was graded, so the two kinds are never ranked together.
  assert.deepEqual([u.basis,showsUp({id:'x'},{attendance,getItDone:null,asOfYear:2026}).basis,showsUp({id:'y'},{attendance,getItDone,asOfYear:2026}).basis],['both','attendance',null]);
});

// The proposal's Big Money Independence example: a House member who raised $2 million.
const member={id:'m',chamber:'H',statements:[],camp:{receipts:2_000_000,indiv:1_600_000,unitemized:1_000_000,itemized:600_000,pac:400_000,self:0,transfers:0,start:'2025-01-01',end:'2026-10-14'}};
const sizes={start:'2025-01-01',end:'2026-10-14',notSorted:0,brackets:[{size:0,total:1_000_000},{size:200,total:0},{size:500,total:0},{size:1000,total:0},{size:2000,total:600_000}]};
const snapshot={year:2025,url:'https://disclosures-clerk.house.gov/x.pdf',assets:[{name:'Acme Corp',type:'Stock',value:'$200,000'},{name:'Index fund',type:'Mutual fund',value:'$1,001 - $15,000'}]};
const trades={covered:true,rows:Array.from({length:10},(_,i)=>({traded:`2025-0${1+(i%9)}-15`,low:1001,high:15000}))};
const bills=[{id:'119-hr-1',reform:['stock-trading'],cosponsors:[{person:'m'}]}];
test('Big Money Independence: their published formula, with the House weights',()=>{
  const pledges=unboughtPledges(member,bills);
  assert.deepEqual(pledges.map(p=>[p.kind,p.points,p.via]),[['corporate-pac',0,null],['lobbying',0,null],['stock-trading',1,'bill'],['citizens-united',0,null]]);
  // A reform bill they introduced counts like one they cosponsored, even when the bill's own sponsor list doesn't have them.
  const own=unboughtPledges({...member,bills:[{congress:118,num:'H.R. 7'}]},[{id:'119-hr-2',versions:['118-hr-7'],reform:['lobbying']}]);
  assert.deepEqual([own[1].points,own[1].via,own[1].how],[1,'bill','sponsored']);
  const u=unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000},{kind:'labor',amount:100_000}],earmarks:[{group:'J Street',amount:50_000},{group:'ActBlue',amount:9e6}],snapshot,trades,pledges});
  assert.deepEqual(Object.fromEntries(u.parts.map(p=>[p.key,p.points])),{donor:8.6,pac:-4.6,reliance:-5,earmarks:-1,stocks:-7.5,trades:-4.6,bonuses:0,pledges:1});
  assert.deepEqual([u.pct,u.letter],[61.9,'D']);
  // The stock terms are never dropped: without the disclosure there is no grade, only the parts read so far.
  const waiting=unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000}],snapshot:null,trades,pledges});
  assert.equal(waiting.pct,null);assert.match(waiting.why,/annual financial disclosure hasn't been read/);
  // No PAC money, no individual stocks: both bonuses.
  const clean=unbought({...member,camp:{...member.camp,pac:0}},{sizes,pacRows:[],snapshot:{assets:[{name:'Fund',type:'Mutual fund',value:'$1,001 - $15,000'}]},trades:{covered:true,rows:[]},pledges:[]});
  assert.deepEqual(clean.parts.find(p=>p.key==='bonuses').points,6);
  // The Senate's weights: smaller donor weights and per-dollar PAC rates.
  const sen=unbought({...member,chamber:'S'},{sizes,pacRows:[{kind:'corporate',amount:400_000}],snapshot,trades,pledges});
  assert.deepEqual([sen.parts[0].points,sen.parts[1].points],[7.6,-4]);
  // An open-ended value on their report, or a blind trust.
  // Rule 1 (Dec. 9, 2026): an open-ended value counts at its floor, and the total is a minimum.
  const openH=stockHoldings({assets:[{name:'Acme',type:'Stock',value:'Over $50,000,000'},{name:'CMG - Chipotle',type:'Corporate Securities Stock',owner:'spouse',value:'Over $1,000,000 and held independently by spouse or dependent child'},{name:'Beta',type:'Stock',value:'$1,001 - $15,000'}]});
  assert.equal(openH.why,null);assert.equal(openH.atLeast,true);assert.equal(openH.value,50_000_001+1_000_001+8000.5);
  assert.deepEqual(openH.open.map(o=>o.floor),[50_000_001,1_000_001]);
  // The grade is a maximum: its worst case takes the full 20 points; it stands ("at most") when the letter is the same.
  const spouseOpen={assets:[{name:'CMG - Chipotle',type:'Corporate Securities Stock',owner:'spouse',value:'Over $1,000,000 and held independently by spouse or dependent child'}]};
  const atMost=unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000},{kind:'labor',amount:100_000}],snapshot:spouseOpen,trades,pledges});
  const st1=atMost.parts.find(p=>p.key==='stocks');
  assert.equal(st1.floor,true);assert.match(st1.note,/^At least \$1,000,001 in 1 individual stock: 1 is listed only as "Over \$1,000,000", counted at the bottom/);
  assert.ok(atMost.range.low<atMost.range.high);
  assert.equal(atMost.range.low,Math.round((atMost.raw+(-st1.points)-UNBOUGHT.stocks.max)*10)/10);
  if(atMost.pct!=null){assert.equal(atMost.atMost,true);assert.equal(atMost.letter,atMost.pct>=60?atMost.pct>=70?atMost.letter:'D':'F');}
  // When the worst case would change the letter, it is provisional with the range: no letter, not ranked.
  let split=null;
  for(let g=0;g<=400_000&&!split;g+=2_000){const x=unbought(member,{sizes,pacRows:[{kind:'labor',amount:100_000}],earmarks:g?[{group:'J Street',amount:g}]:[],snapshot:spouseOpen,trades,pledges});
    if(x.provisional?.openEnded)split=x;}
  assert.ok(split,'some earmark total puts the floor and the worst case on two letters');
  assert.equal(split.pct,null);assert.equal(split.letter,undefined);assert.match(split.why,/^Between [\d.]+% and [\d.]+%: a stock on their annual report has an open-ended value/);
  assert.match(provisionalDetail('unbought',split.provisional),/^Between/);
  // A House report's "None" (sold during the year, so nothing held at its end) counts as $0, not unreadable; seen on
  // Pelosi's 2025 report (PayPal, [ST], value None, income "Dividends, Capital Loss").
  const sold=stockHoldings({assets:[{name:'PayPal Holdings, Inc. (PYPL)',code:'ST',owner:'spouse',value:'None'},{name:'Apple Inc. (AAPL)',code:'ST',value:'$15,001 - $50,000'}]});
  assert.equal(sold.why,null);assert.equal(sold.value,32500.5);assert.equal(sold.count,2);
  assert.match(stockHoldings({assets:[{name:'Acme',type:'Stock',value:'Undetermined'}]}).why,/can't be read/,'unknown stays unknown');
  assert.equal(stockHoldings({assets:[{name:'Acme',type:'Stock',value:'Undetermined'}]}).value,null);
  assert.equal(stockHoldings(null,{status:'blind-trust'}).value,0);
  assert.match(unbought({...member,office:'President'}).why,/2016, 2020 and 2024/);
  // Not in Congress (a candidate, a member-elect): no trade reports are filed, so the grade needs only their report.
  const cand=unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000},{kind:'labor',amount:100_000}],earmarks:[{group:'J Street',amount:50_000}],snapshot,trades:null,pledges,inCongress:false});
  assert.equal(cand.parts.find(p=>p.key==='trades').points,0);assert.match(cand.parts.find(p=>p.key==='trades').note,/Not in Congress/);
  assert.ok(Math.abs(cand.pct-(u.pct+4.6))<=0.15,`the member's grade without the Trade Penalty: ${cand.pct} vs ${u.pct}`);
  assert.match(cand.needs[1][0],/candidate financial report/);assert.equal(cand.needs[1][1],true);
  assert.equal(unbought(member,{sizes,pacRows:[{kind:'corporate',amount:1}],snapshot,trades:null,pledges}).pct,null,'a member still waits on trade reports');
  assert.equal(unbought(member,{sizes,pacRows:[{kind:'corporate',amount:1}],snapshot:null,trades:null,pledges,inCongress:false}).pct,null,'a candidate still waits on their report');
  // The Earmark Penalty stops at 30 points, the PAC penalty's cap (their page gives none).
  assert.equal(UNBOUGHT.earmarkMax,30);
  const big=unbought(member,{sizes,pacRows:[{kind:'labor',amount:400_000}],earmarks:[{group:'AIPAC',amount:3_348_020}],snapshot,trades,pledges});
  const e=big.parts.find(p=>p.key==='earmarks');assert.equal(e.points,-30);assert.match(e.note,/capped at 30 points \(it would be 67\)/);
  // A grade is a percentage: at most 100% (their final score has no upper cap), with the raw total kept.
  const rich={...member,camp:{...member.camp,pac:0,itemized:0,unitemized:member.camp.receipts,indiv:member.camp.receipts}};
  const top=unbought(rich,{sizes:null,pacRows:[],earmarks:[],snapshot:{assets:[]},trades:{covered:true,rows:[]},pledges:pledges.map(p=>({...p,points:1,via:'pledge'}))});
  assert.ok(top.raw>100,`raw ${top.raw}`);assert.deepEqual([top.pct,top.letter,top.capped],[100,'A',true]);
});

test('No lobby money (Nov. 26, 2026): +5 for nothing from any tracked lobby, apart from no corporate PAC money; the corporate PAC pledge moves to Pledges and bills',()=>{
  // Tracking Lobby Money's lines, summed up: took from any one, else waiting while one isn't read, else none.
  const took=lobbySummary([{key:'oil',name:'Big Oil',status:'none',total:0},{key:'aipac',name:'Pro-Israel Lobby',status:'took',total:711_891},{key:'aipac2',name:'Wall Street',status:'took',total:5_000}]);
  assert.deepEqual([took.status,took.total,took.took.map(x=>x.name)],['took',716_891,['Pro-Israel Lobby','Wall Street']]);
  assert.equal(lobbySummary([{name:'Big Oil',status:'none'},{name:'Crypto',status:'waiting'}]).status,'waiting');
  assert.deepEqual(lobbySummary([{name:'Big Oil',status:'none',total:0}]),{status:'none',total:0,took:[]});
  assert.equal(lobbySummary([]),null);
  // No corporate PAC checks but lobby money routed through a group: one bonus, not the other, with the amount.
  const base=[sizes,{assets:[{name:'Fund',type:'Mutual fund',value:'$1,001 - $15,000'}]}];
  const one=unbought(member,{sizes:base[0],pacRows:[{kind:'labor',amount:100_000}],snapshot:base[1],trades:{covered:true,rows:[]},pledges:[],lobby:{status:'took',total:716_891,took:[{name:'Pro-Israel Lobby',total:716_891}]}});
  const b=Object.fromEntries(one.bonusItems.map(x=>[x.label,[x.status,x.points]]));
  assert.deepEqual(b,{'No corporate PAC money':['yes',5],'No lobby money':['no',0],'Holds no individual stocks':['yes',1]});
  assert.match(one.bonusItems[1].why,/^\$716,891 from the Pro-Israel Lobby this cycle$/);
  // None from any of them: both, with no stocks 11 points; a tracker not read yet leaves it waiting, worth nothing yet.
  const clean=unbought({...member,camp:{...member.camp,pac:0}},{sizes,pacRows:[],snapshot:base[1],trades:{covered:true,rows:[]},pledges:[],lobby:{status:'none',total:0,took:[]}});
  assert.equal(clean.parts.find(p=>p.key==='bonuses').points,UNBOUGHT.bonus.noCorporatePac+UNBOUGHT.bonus.noLobby+UNBOUGHT.bonus.noStocks);
  const wait=unbought({...member,camp:{...member.camp,pac:0}},{sizes,pacRows:[],snapshot:base[1],trades:{covered:true,rows:[]},pledges:[]});
  assert.deepEqual(['status','points'].map(k=>wait.bonusItems[1][k]),['waiting',0]);assert.ok(wait.pct!=null,'the grade doesn\'t wait on it');
  // The pledge: under Pledges and bills now, for the same +1, and no longer a bonus.
  const pl=unboughtPledges({...member,statements:[{pledge:{kind:'corporate-pac'},assessment:'consistent'}]},[]);
  const p=unbought(member,{sizes,pacRows:[{kind:'labor',amount:100_000}],snapshot:base[1],trades:{covered:true,rows:[]},pledges:pl,lobby:null});
  assert.deepEqual(p.pledgeItems.map(x=>[x.label,x.points]),[['Take no corporate PAC money',UNBOUGHT.bonus.corporatePacPledge],['Ban lobbying by former members',0],['Ban congressional stock trading',0],['Overturn Citizens United',0]]);
  assert.ok(!p.bonusItems.some(x=>/pledge/i.test(x.label)));assert.equal(p.parts.find(x=>x.key==='pledges').points,1);
});

const cov=r=>({covered:r.covered,why:r.why,asOf:r.asOf});
test('trade reports read in full count for two weeks while the daily re-read waits its turn, runs or fails (Nov. 19, 2026)',()=>{
  const now=Date.parse('2026-11-19T12:00:00Z'),sec={rows:[]};
  assert.deepEqual(cov(tradeCoverage(sec,{status:'ready',stale:false},0,now)),{covered:true,why:null,asOf:null},'current');
  assert.deepEqual(cov(tradeCoverage(sec,{status:'pending',stale:true,last_success:'2026-11-16T08:00:00Z'},0,now)),{covered:true,why:null,asOf:'2026-11-16'},'three days old, waiting to be read again');
  assert.equal(tradeCoverage(sec,{status:'error',stale:true,last_success:'2026-11-10T08:00:00Z',error:'eFD refused'},0,now).asOf,'2026-11-10','a failed re-read keeps the last full read');
  assert.equal(TRADES_FRESH_DAYS,14);
  assert.deepEqual(cov(tradeCoverage(sec,{status:'pending',stale:true,last_success:'2026-11-01T08:00:00Z'},0,now)),{covered:false,why:'Their trade reports were last read in full on Nov. 1, 2026, over 14 days ago; they\'re waiting to be read again',asOf:null});
  assert.match(tradeCoverage(sec,{status:'error',stale:true,last_success:'2026-11-01T08:00:00Z',error:'eFD refused'},0,now).why,/eFD refused/);
  assert.match(tradeCoverage(null,null,0,now).why,/haven't been read yet/);
  assert.match(tradeCoverage({more:true},{status:'ready',stale:false},0,now).why,/older trade reports/,'a read that isn\'t complete never counts');
  assert.match(tradeCoverage(sec,{status:'ready',stale:false},2,now).why,/2 trade reports were filed on paper/);
  // The grade says when an older read was made.
  assert.equal(tradesIn({rows:[{traded:'2026-02-01',low:1001,high:15000}],covered:true,asOf:'2026-11-16'},'2025-01-01','2026-06-30').asOf,'2026-11-16');
});

test('Ethics Record: the four parts, rescaled over the ones available, minus Legal Trouble',()=>{
  const rows=Array.from({length:20},(_,i)=>({traded:'2025-03-01',filed:i<5?'2025-05-01':'2025-03-20',asset:'stock',amount:'$1,001 - $15,000',sector:i<10?'Energy':'Tech',flag:i<8?'near a vote':null}));
  const person={id:'p',ethicsSearched:'Searched court, ethics and DOJ records, 2026-11-01',ethics:[{status:'investigation',stage:'closed',kind:'ethics'}]};
  const a=aboveBoard(person,{trades:{rows,covered:true,overseen:['Energy'],inDonors:4}});
  // Trade Conflicts = 0.45 × 50% + 0.30 × 40% + 0.25 × 20% = 39.5%; Dodger = 25% (5 of 20 late).
  assert.deepEqual([a.tradeConflicts.index,a.dodger.index],[39.5,25]);
  // 100% − (0.25 × 39.5% + 0.20 × 25%) ÷ 0.45 − 5 = 61.9%.
  assert.deepEqual([a.pct,a.letter],[61.9,'D']);
  assert.deepEqual(a.parts.map(p=>p.points),[null,null,-21.9,-11.1,-5]);
  // Legal records alone aren't enough; no review, no grade.
  assert.match(aboveBoard(person,{}).why,/Needs at least 2 of the four parts/);
  assert.match(aboveBoard({...person,ethicsSearched:''},{trades:{rows,covered:true}}).why,/legal record/);
  // Fewer than 5 trades, or none: no Trade Conflicts (since Nov. 20, 2026 no trades isn't a clean 0).
  assert.equal(tradeConflicts(rows.slice(0,3)).index,null);
  assert.equal(tradeConflicts([]).index,null);assert.match(tradeConflicts([]).why,/No trades in the reports read \(it takes 5\)/);
  // A grade needs two parts: no trades at all, or a few filed on time (the late-filing part alone), isn't an A.
  const clean={...person,ethics:[]},few=n=>({rows:rows.slice(0,n).map(r=>({...r,filed:'2025-03-20'})),covered:true});
  for(const n of [0,3]){const x=aboveBoard(clean,{trades:few(n)});assert.equal(x.pct,null,`${n} trades`);assert.match(x.why,/Needs at least 2 of the four parts/);}
  assert.ok(aboveBoard(clean,{trades:few(6)}).pct!=null,'enough trades for both trade parts');
});

test('Working Families First: legislative action and the behavior-only Corporation Compromised',()=>{
  const cci=behaviorCci({businessVotes:{index:50},lobbied:{profit:3,n:14}});
  assert.equal(cci.index,40);
  const scored=Array.from({length:10},(_,i)=>({bill:`b${i%5}`,credit:`b${i%5}`}));
  const p=peopleFirst({pct:70,n:10,nPeople:7,nProfit:3,scored},cci);
  assert.deepEqual([p.pct,p.letter,p.provisional],[67.5,'D',null]);
  assert.equal(peopleFirst({pct:70,n:10,scored},behaviorCci({})).pct,70);
  assert.equal(peopleFirst({pct:null,n:1},cci).pct,null);
  // Under 10 scored actions on 5 bills: the number is provisional, with no letter (option A, Nov. 20, 2026).
  const thin=peopleFirst({pct:100,n:3,nPeople:3,nProfit:0,scored:scored.slice(0,3)},behaviorCci({}));
  assert.deepEqual([thin.pct,thin.letter,thin.provisional],[null,undefined,{pct:100,n:3,bills:3}]);
  assert.match(thin.why,/^Provisional: based on only 3 scored actions on 3 bills; a grade needs 10 actions on at least 5 bills/);
  assert.equal(peopleFirst({pct:80,n:12,scored:scored.slice(0,4).concat(scored.slice(0,4),scored.slice(0,4))},behaviorCci({})).provisional?.bills,4,'enough actions on too few bills');
});

test('every profile: the six scores compute without errors and say why one isn\'t graded',()=>{
  const r=read('public/research.json');
  const sc=makeScorer(r,read('public/committees.json'),read('public/committee-sectors.json').committees||{},read('public/vote-party.json').votes);
  const ctx={attendance:read('public/attendance.json'),getItDone:read('public/get-it-done.json')};
  for(const s of [...r.members,...r.cands]){
    const x=sc.six(s,ctx);
    for(const k of ['word','showsup','aboveboard','peoplefirst']){
      const g=x[k];assert.ok(g.pct==null?typeof g.why==='string'&&g.why.length>0:g.pct>=0&&g.pct<=100,`${s.id} ${k}`);
    }
    assert.ok(x.ideology.lean==null||Math.abs(x.ideology.lean)<=100,s.id);
  }
  assert.deepEqual(SIX.map(x=>x.key),['ideology','word','showsup','unbought','aboveboard','peoplefirst']);
});

test('the Ideology number is in the color of its place on the bar, wherever it shows',async()=>{
  const fs=await import('node:fs');
  const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../public/remake.css',import.meta.url),'utf8');
  // The bar: blue at −100, its dark middle at 0, red at +100. The number: the same share of blue or red, with the light
  // text gray in place of the dark middle so it stays readable.
  assert.match(css,/\.st-scale-bar \{[^}]*linear-gradient\(90deg, var\(--dem\), var\(--surface-2\) 50%, var\(--rep\)\)/);
  const leanColor=new Function(`${app.match(/const leanColor=[\s\S]*?\};/)[0]};return leanColor;`)();
  assert.equal(leanColor(-100),'color-mix(in oklab, var(--dem) 100%, var(--ink-2))');
  assert.equal(leanColor(-14),'color-mix(in oklab, var(--dem) 14%, var(--ink-2))');
  assert.equal(leanColor(0),'var(--ink-2)');
  assert.equal(leanColor(67),'color-mix(in oklab, var(--rep) 67%, var(--ink-2))');
  assert.equal(leanColor(250),'color-mix(in oklab, var(--rep) 100%, var(--ink-2))');
  assert.equal(leanColor(null),'');
  // The home cards and profile tiles, the Ideology tab, and the Scores ranking.
  assert.match(app,/<b class="lean"\$\{leanStyle\(i\.lean\)\}>/);
  assert.match(app,/<b\$\{leanStyle\(x\.lean\)\}>\$\{signed\(x\.lean\)\}<\/b><span>/);
  assert.match(app,/'Not placed yet':`<b\$\{leanStyle\(x\.lean\)\}>\$\{signed\(x\.lean\)\} ?<\/b> · /);
});

test('each score asks its question in everyday words, with what it\'s built from underneath (Dec. 2, 2026)',()=>{
  // A question somewhere in it; it may end on a statement (Ideology's ends "…where their campaign ads say they do.", Dec. 20, 2026).
  for(const x of SIX){assert.match(x.q,/\?/,`${x.key} asks a question`);assert.match(x.q,/[.?]$/,`${x.key} ends a sentence`);assert.match(x.q2,/[.?]$/,`${x.key} says what it\'s built from`);}
  const by=Object.fromEntries(SIX.map(x=>[x.key,x]));
  assert.match(by.unbought.q,/^Are they bought and paid for by special interests/);
  assert.match(by.aboveboard.q,/^Part of the swamp\?/);assert.match(by.aboveboard.q2,/Red flags, not proof of wrongdoing\.$/);
  assert.match(by.peoplefirst.q,/^Main Street or Wall Street\?/);
});

test('Big Money Independence counts the trade reports it can read; one filed on paper this cycle is noted, an older one ignored',()=>{
  const now=Date.parse('2026-12-03T12:00:00Z'),job={status:'ready',stale:false};
  const paper=tradeCoverage({},job,[{filed:'2025-06-02'},{filed:'2019-03-01'}],now);
  // the Ethics Record's trade parts still wait for every report; Big Money Independence needs only the readable ones
  assert.equal(paper.covered,false);assert.match(paper.why,/2 trade reports were filed on paper/);
  assert.equal(paper.readable,true);assert.deepEqual(paper.paperFiled,['2025-06-02','2019-03-01']);
  const t=tradesIn({...trades,covered:false,why:paper.why,readable:true,paperFiled:paper.paperFiled},'2025-01-01','2026-10-14');
  assert.equal(t.count,10);assert.equal(t.paper,1,'the 2019 report can\'t hold this cycle\'s trades');
  const u=unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000},{kind:'labor',amount:100_000}],snapshot,pledges:[],
    trades:{...trades,covered:false,why:paper.why,readable:true,paperFiled:paper.paperFiled}});
  assert.ok(Number.isFinite(u.pct));
  assert.match(u.parts.find(p=>p.key==='trades').note,/10 trades in this period; 1 trade report was filed on paper this cycle and wasn't read/);
  // only old paper reports: nothing to note
  assert.equal(tradesIn({...trades,covered:false,readable:true,paperFiled:['2019-03-01']},'2025-01-01','2026-10-14').paper,0);
  // a paper report while the rest aren't read (or are out of date) still waits, for the reason that holds it back
  const stale=tradeCoverage({},{status:'ready',stale:true,last_success:'2026-10-01T00:00:00Z'},[{filed:'2025-06-02'}],now);
  assert.equal(stale.readable,false);assert.match(stale.readWhy,/over 14 days ago/);
  assert.equal(tradesIn({rows:[],covered:false,why:stale.why,readable:false,readWhy:stale.readWhy},'2025-01-01').count,null);
  assert.match(tradesIn({rows:[],covered:false,why:stale.why,readable:false,readWhy:stale.readWhy},'2025-01-01').why,/over 14 days ago/);
});

test('Big Money Independence leaves Stocks Owned out when the annual report was filed on paper, and says so',()=>{
  const paperReport={year:2025,url:'https://disclosures-clerk.house.gov/p.pdf',unreadable:true};
  assert.match(stockHoldings(paperReport).why,/filed on paper/);
  const u=unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000},{kind:'labor',amount:100_000}],snapshot:paperReport,trades,pledges:[]});
  const full=unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000},{kind:'labor',amount:100_000}],snapshot,trades,pledges:[]});
  assert.ok(Number.isFinite(u.pct));
  const st=u.parts.find(p=>p.key==='stocks');assert.equal(st.points,null);assert.match(st.note,/^Left out: their latest annual report was filed on paper/);
  assert.equal(u.bonusItems.find(b=>b.label==='Holds no individual stocks').status,'waiting','the no-stocks bonus isn\'t given');
  assert.equal(Math.round((u.raw-full.raw)*10)/10,7.5,'only the Stocks Owned penalty is left out');
  // not read at all is still waited for
  assert.equal(unbought(member,{sizes,pacRows:[{kind:'corporate',amount:300_000}],snapshot:null,trades,pledges:[]}).pct,null);
});
