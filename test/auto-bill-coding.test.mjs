import test from 'node:test';
import assert from 'node:assert/strict';
import {actName,noteName,namedSides,mixedNames,codeFederal,codeStates} from '../scripts/auto-bill-coding.mjs';
import {autoHoldings} from '../scripts/review-holdings.mjs';

test('bills, automatically: an act\'s own name, without its year',()=>{
  assert.equal(actName('Women’s Health Protection Act of 2023'),'womens health protection act');
  assert.equal(actName("The Women's Health Protection Act of 2021"),'womens health protection act');
  assert.equal(actName('Protecting Our Kids Act'),'protecting our kids act');
  // not a name: an act's description, too short, or not an act
  assert.equal(actName('To amend title 38, United States Code, to improve care'),null);
  assert.equal(actName('A bill to amend the Internal Revenue Code of 1986'),null);
  assert.equal(actName('AN ACT relating to public schools'),null);
  assert.equal(actName('Election Act'),null);
  assert.equal(actName('Providing for congressional disapproval of a rule'),null);
  assert.equal(noteName('Protect Children\'s Innocence Act: makes it a federal crime to provide care.'),'protect childrens innocence act');
  assert.equal(noteName('Clear Skies Act (2025): bans weather modification.'),'clear skies act');
  assert.equal(noteName('Lowers the minimum age to buy a handgun from a dealer to 18.'),null);
});

test('bills, automatically: the same bill introduced again gets the side its name was coded with; a name coded both ways waits',()=>{
  const coded={about:'',
    abortion:{'117-hr-3755':[1,'Women\'s Health Protection Act: makes abortion legal nationwide.'],'117-hr-1':[0,'Life Act: bans abortion.'],'118-hr-2':[1,'Life Act: something else.']},
    'voter-id':{'119-s-1383':[0,'SAVE America Act: requires photo ID to vote (passed the House on this bill number).']}};
  const index=[
    {id:'117-hr-3755',title:'Women’s Health Protection Act of 2021',party:'D',area:'Health'},
    {id:'118-hr-12',title:'Women’s Health Protection Act of 2023',party:'D',area:'Health'},
    {id:'118-hr-50',title:'Life Act',party:'R',area:'Health'},
    // the number S. 1383 carried another bill: its own title doesn't take the SAVE America Act's side
    {id:'119-s-1383',title:'Veterans Accessibility Advisory Committee Act of 2025',party:'R',area:'Government'},
    {id:'118-hr-7342',title:'Veterans Accessibility Advisory Committee Act',party:'D',area:'Veterans'},
    {id:'119-hr-9000',title:'SAVE America Act',party:'R',area:'Government'}];
  const titles=new Map(index.map(b=>[b.id,b.title]));
  const sides=namedSides(coded,k=>titles.get(k));
  assert.equal(sides.abortion.get('womens health protection act').side,1);
  assert.ok(!sides.abortion.has('life act'),'coded both ways');
  const add=codeFederal(coded,index,k=>titles.get(k));
  assert.deepEqual(Object.keys(add.abortion),['118-hr-12']);assert.equal(add.abortion['118-hr-12'][0],1);
  assert.match(add.abortion['118-hr-12'][1],/the same bill as 117-hr-3755/);
  assert.deepEqual(Object.keys(add['voter-id']),['119-hr-9000']);
  // a name bills of both parties, or of different policy areas, go by: left to a person
  const mixed=[...index,{id:'119-hr-9001',title:'SAVE America Act',party:'D',area:'Government'}];
  assert.ok(mixedNames(mixed).has('save america act'));
  assert.equal(codeFederal(coded,mixed,k=>titles.get(k))['voter-id'],undefined);
});

test('bills, automatically: a state bill with the name of one tagged in the same state',()=>{
  const acts={people:{a:{'climate-regulations':[[0,'CA-AB1395-2021']]}},bills:{'CA-SB100-2018':[['climate-regulations',0]]}};
  const records=[{bills:[
    {key:'CA-SB100-2018',state:'CA',title:'California Renewables Portfolio Standard Program: emissions of greenhouse gases.'},
    {key:'CA-AB1395-2021',state:'CA',title:'The California Climate Crisis Act'},
    {key:'CA-AB1279-2022',state:'CA',title:'The California Climate Crisis Act'},
    {key:'NV-AB1-2022',state:'NV',title:'California Climate Crisis Act'}]}];
  assert.deepEqual(codeStates(acts,records),{'CA-AB1279-2022':[['climate-regulations',0]]});
});

test('holdings, automatically: only a report that makes it sure, for someone with no reviewed status',()=>{
  const lead=x=>({status:'no-stocks',year:2025,url:'https://example.gov/r.pdf',n:12,stocks:0,stockNames:[],blindTrusts:[],managed:0,funds:10,private:2,other:0,...x});
  const row=x=>({result:'lead',lead:lead(x),report:{unreadable:false}});
  assert.equal(autoHoldings(row()).status,'no-stocks');assert.equal(autoHoldings(row()).since,'2025');assert.equal(autoHoldings(row()).auto,true);
  assert.equal(autoHoldings(row({status:'blind-trust',blindTrusts:['Qualified Blind Trust']})).status,'blind-trust');
  // anything it can't place, a managed account, a stock trade that year or after, or a reviewed status: waits
  assert.equal(autoHoldings(row({other:1})),null);
  assert.equal(autoHoldings(row({managed:1})),null);
  assert.equal(autoHoldings(row(),[{asset:'stock',traded:'2025-06-01'}]),null);
  assert.equal(autoHoldings(row({status:'blind-trust',blindTrusts:['QBT'],stocks:3})),null);
  assert.equal(autoHoldings({...row(),result:'differs'}),null);
  assert.equal(autoHoldings(row({url:null})),null);
});

test('the autopilot runs the automatic rules where their inputs are ready',async()=>{
  const {JOBS}=await import('../scripts/autopilot.mjs');
  const steps=k=>{const j=JOBS.find(x=>x.key===k);return (typeof j.steps==='function'?j.steps(new Date()):j.steps).map(s=>s[0]);};
  assert.deepEqual(steps('bills'),['scripts/build-bill-index.mjs','scripts/auto-bill-coding.mjs','scripts/build-question-record.mjs','scripts/build-promises.mjs','scripts/build-bill-issues.mjs']);
  assert.deepEqual(steps('state-export'),['scripts/state-service.mjs','scripts/export-state-records.mjs','scripts/auto-bill-coding.mjs','scripts/state-acts.mjs','scripts/collect-state-positions.mjs','scripts/collect-state-positions.mjs','scripts/build-state-pvp.mjs']);
  assert.deepEqual(steps('statements-export'),['scripts/export-statements.mjs','scripts/auto-statements.mjs','scripts/question-statements.mjs','scripts/build-promises.mjs']);
  assert.deepEqual(JOBS.find(x=>x.key==='holdings').steps,[['scripts/review-holdings.mjs','--auto']]);
});

test('the question record won\'t write from a bill index missing a Congress with coded bills',async()=>{
  const {indexGaps}=await import('../scripts/build-question-record.mjs');
  assert.deepEqual(indexGaps(['114-hr-1','117-hr-2','119-s-3','vote:H117-9'],['117-hr.jsonl','119-s.jsonl']),[114]);
  assert.deepEqual(indexGaps(['117-hr-2'],['117-hr.jsonl']),[]);
});

test('bmi:why names what a member\'s Big Money Independence grade waits on',async()=>{
  const {waitsOn}=await import('../scripts/bmi-coverage.mjs');
  const now=Date.parse('2026-12-03T12:00:00Z'),p={id:'x',chamber:'H'},kinds={x:{corporate:5000}};
  const ok={people:{x:{netWorth:{assets:[{name:'Fund'}]}}},sourceCoverage:{x:{'trades-house':{status:'ready',stale:false,last_success:'2026-12-02T00:00:00Z'}}}};
  assert.deepEqual(waitsOn(p,ok,{bulkKinds:kinds,now}),[]);
  assert.deepEqual(waitsOn(p,{people:{}},{bulkKinds:{},now}),['PAC money not sorted by type (FEC bulk files)','annual disclosure not read yet','trade reports never read']);
  const old={people:{x:{netWorth:{assets:[]},tradesUnread:[{}]}},sourceCoverage:{x:{'trades-house':{status:'ready',stale:true,last_success:'2026-10-01T00:00:00Z'}}}};
  // a trade report filed on paper no longer holds the grade back (Dec. 3, 2026): what does here is the out-of-date read
  assert.deepEqual(waitsOn(p,old,{bulkKinds:kinds,now}),['trade reports last read over 14 days ago']);
  const paper={people:{x:{netWorth:{unreadable:true},tradesUnread:[{filed:'2025-05-01'}]}},sourceCoverage:{x:{'trades-house':{status:'ready',stale:false,last_success:'2026-12-02T00:00:00Z'}}}};
  assert.deepEqual(waitsOn(p,paper,{bulkKinds:kinds,now}),[],'paper trade and annual reports are noted, not waited on');
  const stale={people:{x:{netWorth:{assets:[]}}},sourceCoverage:{x:{'trades-house':{status:'ready',stale:true,last_success:'2026-10-01T00:00:00Z'}}}};
  assert.deepEqual(waitsOn(p,stale,{bulkKinds:kinds,now}),['trade reports last read over 14 days ago']);
  assert.deepEqual(waitsOn({...p,holdings:{status:'blind-trust'}},{people:{}},{bulkKinds:kinds,now}),['trade reports never read']);
  assert.deepEqual(waitsOn({...p,pac:0},ok,{bulkKinds:{},now}),[],'no PAC money at all: nothing to sort');
  // a stock value that can't be read holds it back and is named (Dec. 9, 2026); an open-ended one (counted at its floor,
  // Rule 1) and a House "None" (sold in the year) don't
  const withAssets=assets=>({...ok,people:{x:{netWorth:{assets}}}});
  assert.deepEqual(waitsOn(p,withAssets([{name:'Chipotle (CMG)',code:'ST',value:'Spouse/DC Over $1,000,000'}]),{bulkKinds:kinds,now}),[]);
  assert.deepEqual(waitsOn(p,withAssets([{name:'Acme',type:'Stock',value:'Undetermined'}]),{bulkKinds:kinds,now}),['a stock value on their annual report can\'t be read']);
  assert.deepEqual(waitsOn(p,withAssets([{name:'PayPal (PYPL)',code:'ST',value:'None'}]),{bulkKinds:kinds,now}),[]);
});

test('coverage:scores and the Who\'s graded view say, for each score, whether someone is graded, what was counted and why not',async()=>{
  const {coverageOf,SCORES}=await import('../scripts/score-coverage.mjs');
  const {coverageRow,coverageHTML,reasonOf}=await import('../public/coverage.js');
  assert.deepEqual(SCORES.map(s=>s[0]),['ideology','word','showsup','unbought','aboveboard','peoplefirst']);
  const x={ideology:{lean:-40,categories:[{n:2,lean:-50},{n:1,lean:-30},{n:0,lean:null}],why:null},word:{pct:null,score:{clear:2,promises:5},truth:{n:1},why:'Needs at least 3 counted promises (2 so far)'},
    showsup:{pct:91,detail:{attendance:{votes:1200}},why:null},aboveboard:{pct:null,parts:[{key:'outside',index:0},{key:'gifts',index:null},{key:'legal',index:null}],why:'The legal record hasn\'t been reviewed yet'},
    peoplefirst:{pct:null,provisional:{pct:80},v:{n:4},why:'Provisional'},unbought:{pct:null,why:'No FEC report for this cycle yet',needs:[['The cycle\'s FEC report',false],['Their financial disclosure read (holdings and trades)',true]]}};
  const r=coverageOf(x);
  assert.equal(r.ideology.graded,true);assert.equal(r.ideology.what,'3 questions with a stance, 1 category with 2 or more');
  assert.equal(r.word.graded,false);assert.equal(r.word.what,'2 decided of 5 promises found, 1 checked claim');assert.equal(r.word.gap,'Needs 5 more decided promises, or 9 more checked claims (3 more from fact-checkers)');
  assert.equal(reasonOf(r.word),'1 or 2 decided promises');
  assert.equal(r.showsup.what,'1,200 roll calls');
  assert.equal(r.aboveboard.what,'legal record not reviewed, 1 of 4 other parts read');
  assert.equal(r.peoplefirst.provisional,true);assert.equal(r.peoplefirst.value,80);
  assert.equal(r.unbought.graded,null,'the script leaves Big Money Independence to bmi:why');
  const pv=coverageOf({...x,word:{...x.word,score:{clear:4,promises:6},provisional:{pct:75},why:'Provisional: based on only 4 decided promises'},ideology:{lean:null,provisional:{lean:-30},categories:[],questions:6,deep:2,why:'Provisional'}});
  assert.deepEqual([pv.word.graded,pv.word.provisional,pv.word.value,reasonOf(pv.word)],[false,true,75,'Provisional: fewer than 7 decided promises']);
  assert.deepEqual([pv.ideology.graded,pv.ideology.provisional,pv.ideology.value,pv.ideology.what],[false,true,-30,'6 questions with a stance, 2 categories with 2 or more']);
  assert.deepEqual([reasonOf(pv.ideology),pv.ideology.gap],['Provisional: short of 15 questions across 5 categories','Provisional: needs 9 more questions and 3 more categories with 2 or more']);
  assert.match(coverageHTML([{id:'p',name:'P',cover:pv}],{key:'ideology'}),/−30 <span class="prov-q"[^>]*data-prov="Provisional: not enough evidence to place them on the scale yet\. This is based on stances on 6 questions, with 2 categories having 2 or more, and placing them needs 15 questions[^"]*">provisional<\/span>/);
  // the page: with the refresh's records, Big Money Independence counts too
  const page=coverageRow(x);assert.equal(page.unbought.graded,false);assert.match(page.unbought.what,/waiting on the cycle's FEC report/);
  const rows=[{id:'a',name:'Ann A',party:'D',state:'CA',chamber:'H',cover:page},{id:'b',name:'Bob B',party:'R',state:'TX',chamber:'S',cover:{...page,word:{graded:true,value:90,what:'5 decided',why:null}}}];
  const html=coverageHTML(rows,{key:'word',show:'not'});
  assert.match(html,/<b>1<\/b> of 2 graded/);assert.match(html,/Trustworthy: why 1 person isn't graded yet/);
  assert.match(html,/href="#a"/);assert.doesNotMatch(html,/href="#b"/,'only those not graded yet, by default');
  assert.match(coverageHTML(rows,{key:'word',show:'graded'}),/href="#b"/);
  assert.match(coverageHTML(rows,{key:'unbought'},{loading:true}),/Reading their disclosures/);
});
