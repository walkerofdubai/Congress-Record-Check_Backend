// Keeps Their Word: which statements are promises, how each is judged against what they did afterward
// (scripts/build-promises.mjs), and how the grade counts them (public/grades.js promiseScore).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {promiseWords,fullSentence,officeWindow,judge,buildPromises,addMonths,activityIndex,chamberOfRef,GRACE_MONTHS,STATUSES,compactPromise} from '../scripts/build-promises.mjs';
import {promiseScore,promiseStatus,PROMISE_WEIGHT} from '../public/grades.js';

const read=f=>JSON.parse(fs.readFileSync(new URL(`../${f}`,import.meta.url),'utf8'));
const today='2026-11-13';
// An action: [question, bill, kind, date, side].
const act=(date,side,bill='119-s-1',kind='c',q='minimum-wage')=>[q,bill,kind,date,side];
const promise={date:'2020-11-03',qs:[['minimum-wage',0]]};
const office={from:'2021-01-03',to:today,current:true,chamber:'S'};

test('promise wording: "I will", "I\'ll", "I support", the campaign about them; not their record or others',()=>{
  for(const t of ['I will support the Equality Act.','I’ll vote to crack down on price gouging by drug companies.','I support a ban on the sale of semi-automatic rifles.',
    'He will support an increase in the federal minimum wage.','Jon will defend Planned Parenthood in Congress.','We will cancel student debt.','I want to end the blanket tariffs.'])
    assert.ok(promiseWords(t,['Ossoff','Jon']),t);
  for(const t of ['Congressman Marshall also supported a food stamp work requirement.','I supported efforts in Congress to block taxpayer funding.',
    'The President should pause these operations.','Sen. Ossoff tried to ban Senators from trading stocks.','He has consistently delivered for Georgia.'])
    assert.equal(promiseWords(t,['Marshall','Ossoff','Jon']),null,t);
  assert.equal(promiseWords('Jon will oppose legislation that undermines strong encryption.',['Jon']).reactive,true,'a promise to oppose');
  assert.equal(promiseWords('I stand with America’s Police and pledge to oppose any bill to defund them.',[]).reactive,true);
  assert.equal(promiseWords('I will work to reverse the militarization of local police forces.',[]).reactive,false);
});

test('a short quote is read in its full sentence, which has to make the promise',()=>{
  const docs=[{text:'In the Senate, I will fight for reform. I will work to reverse the militarization of local police forces, ban private prisons, and legalize cannabis.'}];
  assert.equal(fullSentence('legalize cannabis',docs),'I will work to reverse the militarization of local police forces, ban private prisons, and legalize cannabis.');
  assert.equal(fullSentence('I will fight for reform. And more words to make this a long enough quote',docs),null,'a full sentence is its own');
  assert.equal(fullSentence('repeal the estate tax',docs),null);
});

test('verdicts: kept, broken, a reversal, unclear when actions go both ways; earlier actions are background',()=>{
  assert.equal(judge(promise,[act('2021-02-01',0),act('2023-05-01',0,'118-s-2')],office,{today}).status,'kept');
  assert.equal(judge(promise,[act('2021-02-01',1),act('2023-05-01',1,'118-s-2')],office,{today}).status,'broken');
  const before=judge(promise,[act('2019-01-01',1),act('2021-02-01',0),act('2023-05-01',0,'118-s-2')],office,{today});
  assert.deepEqual([before.status,before.before.length,before.acts.length],['kept',1,2],'an action before the promise is background');
  const rev=judge(promise,[act('2021-02-01',0),act('2024-03-01',1,'118-s-9'),act('2025-03-01',1,'119-s-9')],office,{today});
  assert.deepEqual([rev.status,rev.rule],['broken','reversal']);
  assert.deepEqual(Object.values((({status,rule})=>({status,rule}))(judge(promise,[act('2021-02-01',0),act('2024-03-01',1,'118-s-9')],office,{today}))),['unclear','mixed'],'one bill against is for a reviewer');
  assert.equal(judge(promise,[act('2021-02-01',1),act('2024-03-01',0,'118-s-9'),act('2025-03-01',1,'119-s-9')],office,{today}).status,'unclear','against, then for, then against: not a clean reversal');
  // A cosponsorship and a vote on the same bill count once.
  const one=judge(promise,[act('2021-02-01',0,'117-s-53','c'),act('2021-03-05',0,'117-s-53#S117-74','y')],office,{today});
  assert.deepEqual([one.forN,one.acts.length],[1,2]);
});

test('one bill isn\'t enough to call a promise kept or broken: it waits for a second (Nov. 18, 2026 audit)',()=>{
  const kept1=judge(promise,[act('2021-02-01',0)],office,{today});
  assert.deepEqual([kept1.status,kept1.rule],['not-tested','one-bill']);
  assert.match(kept1.why,/^Only one bill since the promise, and their action on it went its way \(Feb\. 1, 2021\)\. One bill isn't enough to call it kept/);
  const broken1=judge(promise,[act('2021-02-01',1)],office,{today});
  assert.deepEqual([broken1.status,broken1.rule],['not-tested','one-bill']);
  assert.match(broken1.why,/went against it .*call it broken/);
  // A cosponsorship and two roll calls on one bill are still one bill.
  const same=judge(promise,[act('2021-02-01',0,'117-s-53','c'),act('2021-03-05',0,'117-s-53#S117-74','y'),act('2021-03-09',0,'117-s-53#S117-80','y')],office,{today});
  assert.deepEqual([same.status,same.rule,same.acts.length],['not-tested','one-bill',3]);
  assert.match(same.why,/all 3 of their actions on it went its way/);
  // Both ways on one bill is still for a reviewer, and a reviewer can settle a one-bill promise.
  assert.equal(judge(promise,[act('2021-02-01',0,'117-s-53','c'),act('2021-03-05',1,'117-s-53#S117-74','y')],office,{today}).status,'unclear');
  assert.equal(judge(promise,[act('2021-02-01',0)],office,{today,review:{status:'kept',why:'Checked by hand.',date:'2026-11-18'}}).status,'kept');
  // The file: no automatic kept or broken rests on fewer than 2 bills.
  const file=JSON.parse(fs.readFileSync(new URL('../public/promises.json',import.meta.url),'utf8'));
  for(const [id,list] of Object.entries(file.people))for(const p of list)if(['all-for','all-against'].includes(p.rule)){
    const bills=new Set(p.acts.map(a=>a[1].split('#')[0]));assert.ok(bills.size>=2,`${id} ${p.key}: ${p.rule} on ${bills.size} bill`);}
});

test('no action: allegedly broken after 6 months in office while others acted; within them "no action yet"; candidates and promises to oppose are not tested',()=>{
  assert.equal(GRACE_MONTHS,6);
  const none=judge(promise,[],office,{today,activity:()=>12});
  assert.deepEqual([none.status,none.rule],['alleged','no-action']);assert.match(none.why,/other members of the Senate acted on it 12 times\. Nothing they said on it since is on file\./);
  assert.match(judge(promise,[],office,{today,activity:()=>3,spoke:'2024-05-01'}).why,/They last spoke on it on May 1, 2024\./);
  // Rule A: nobody else in their chamber acted on it either, so it is not tested yet (it used to wait for a reviewer).
  const quiet=judge(promise,[],office,{today,activity:()=>0});
  assert.deepEqual([quiet.status,quiet.rule],['not-tested','no-record']);
  // Rule B: no action after the promise, but 2+ bills joined this Congress on its side and none against: kept. Votes don't count.
  const joined=[act('2025-06-10',0,'119-hr-18','c'),act('2025-06-10',0,'119-hr-3868','c')];
  const p2={...promise,date:'2026-03-22'},o2={...office,from:'2025-01-03'};
  assert.deepEqual([judge(p2,joined,o2,{today}).status,judge(p2,joined,o2,{today}).rule],['kept','joined-this-congress']);
  assert.equal(judge(p2,[joined[0]],o2,{today,activity:()=>3}).status,'no-action'.replace('no-action','alleged'),'one bill is not enough');
  assert.notEqual(judge(p2,[...joined,act('2025-07-01',1,'119-hr-9','c')],o2,{today,activity:()=>3}).rule,'joined-this-congress','a bill the other way blocks it');
  assert.notEqual(judge(p2,[act('2025-06-10',0,'119-hr-18#H1','y'),act('2025-06-11',0,'119-hr-3868#H2','y')],o2,{today,activity:()=>3}).rule,'joined-this-congress','votes alone do not count');
  assert.notEqual(judge(p2,[act('2023-06-10',0,'118-hr-18','c'),act('2023-06-11',0,'118-hr-3868','c')],o2,{today,activity:()=>3}).rule,'joined-this-congress','an earlier Congress does not count');
  const fresh=judge({date:'2026-08-01',qs:promise.qs},[],office,{today});
  assert.deepEqual([fresh.status,fresh.deadline],['no-action','2027-02-01']);
  assert.equal(judge({...promise,date:'2026-10-01'},[],{from:null,to:null,current:false,takes:true},{today}).status,'not-tested','a member-elect');
  // A 2026 winner who served before is still checked on promises made while they served.
  assert.equal(judge({...promise,date:'2021-02-01'},[],{from:'2007-01-03',to:'2024-12-20',current:false,takes:true,chamber:'S'},{today,activity:()=>3}).status,'alleged');
  assert.match(judge({...promise,date:'2026-02-01'},[],{from:'2007-01-03',to:'2024-12-20',current:false,takes:true},{today}).why,/Won in 2026/);
  assert.equal(judge(promise,[],{from:null,to:null,current:false},{today}).status,'not-tested','never in Congress');
  assert.equal(judge({...promise,date:'2026-05-01'},[],{from:'2019-01-03',to:'2025-01-03',current:false},{today}).status,'not-tested','made after leaving');
  assert.equal(judge({...promise,reactive:true},[],office,{today}).rule,'nothing-to-oppose');
  // The clock starts when they take office, for a promise made as a candidate.
  assert.equal(judge({...promise,date:'2024-11-01'},[],{from:'2025-01-03',to:'2025-05-01',current:true},{today:'2025-05-01'}).status,'no-action');
  assert.equal(addMonths('2025-08-31',6),'2026-02-28');
});

test('a reviewer settles a promise: partially kept, or any other verdict, with the reason shown; an earlier first step or compromise is partially kept',()=>{
  const r=judge(promise,[act('2021-02-01',0),act('2024-03-01',1,'118-s-9')],office,{today,review:{status:'partly',why:'Cosponsored $12, not $15.',date:'2026-11-13'}});
  assert.deepEqual([r.status,r.rule,r.why],['partly','reviewed','Cosponsored $12, not $15.']);
  for(const old of ['step','compromise'])assert.equal(judge(promise,[],office,{today,review:{status:old,why:'x'}}).status,'partly',old);
});

test('office window: sitting members from the directory, former members from their record, members-elect from January',()=>{
  const ev={q:[['119-s-1','c','2019-04-01',0],['119-hr-2#S119-5','y','2024-06-01',0]]};
  assert.deepEqual(officeWindow({bioguide:'X'},{dirs:new Map([['X',{since:'2021-01-03',chamber:'S'}]]),evidence:ev,today}),{from:'2019-04-01',to:today,current:true,chamber:'S'});
  assert.deepEqual(officeWindow({bioguide:'Y'},{dirs:new Map(),evidence:ev,today}),{from:'2019-04-01',to:'2024-06-01',current:false,chamber:'S'});
  assert.equal(officeWindow({},{dirs:new Map(),evidence:{},elect:true,today}).takes,true);
  assert.deepEqual(['117-s-53','117-samdt-972','117-hr-5376#S117-853','117-hr-5376','118-hres-9#H118-4','119-sjres-1'].map(chamberOfRef),['S','S','S','H','H','S']);
  const act=activityIndex({A:{q:[['119-s-1','c','2025-02-01',0],['119-hr-1','c','2025-03-01',0]]},B:{q:[['119-s-2','c','2025-04-01',1]]}});
  assert.deepEqual([act(['q'],'S','2025-01-01','2026-01-01'),act(['q'],'S','2025-01-01','2026-01-01','A'),act(['q'],'H','2025-01-01','2026-01-01'),act(['q'],'S','2025-03-15','2026-01-01')],[2,1,1,1]);
});

test('the grade, four verdicts: kept 1, partially kept 1/2, broken and allegedly broken 0; waiting promises aren\'t counted; an automatic allegedly broken waits for review',()=>{
  assert.deepEqual(PROMISE_WEIGHT,{kept:1,partly:0.5,broken:0,alleged:0});
  const P=(status,extra={})=>({status,qs:[['q',0]],...extra});
  const s=promiseScore([],[],[P('kept'),P('kept'),P('partly'),P('compromise'),P('broken'),P('alleged'),P('unclear'),P('not-tested'),P('no-action',{deadline:'2027-01-01'})],today);
  // Since Nov. 20, 2026 an automatic "allegedly broken" (no action while others acted) is shown but not counted until a
  // reviewer confirms it.
  assert.deepEqual([s.kept,s.partly,s.broken,s.alleged,s.clear,s.open,s.review,s.pct],[2,2,1,0,5,4,1,60],'an older compromise counts as partially kept');
  const r=promiseScore([],[],[P('alleged',{reviewed:'2026-11-13'}),P('kept'),P('kept')],today);
  assert.deepEqual([r.alleged,r.clear,r.review,r.pct],[1,3,0,66.7],'a reviewed one counts as broken');
  assert.equal(promiseStatus(P('alleged'),today),'alleged-review');
  assert.equal(promiseStatus(P('step'),today),'partly');
  assert.equal(promiseStatus(P('no-action',{deadline:'2026-11-01'}),today),'alleged-review','a passed deadline is allegedly broken, waiting for review');
  assert.equal(promiseStatus(P('no-action',{deadline:'2026-11-01',reviewed:'2026-11-13'}),today),'alleged');
  // A reviewed check left unacted at the end of the term is allegedly broken; a plain contradiction is broken; a partly
  // supported check or a changed position is partially kept (1/2).
  const c=promiseScore([{assessment:'contradiction',unacted:{reason:'x'}},{assessment:'contradiction'},{assessment:'changed'},{assessment:'partial'}]);
  assert.deepEqual([c.alleged,c.broken,c.partly,c.clear,c.points],[1,1,2,4,1]);
  assert.equal(promiseStatus(P('no-action',{deadline:'2027-11-01'}),today),'no-action');
  // A promise on the question of a reviewed stock-trading pledge is left to the reviewed check.
  const dup=promiseScore([{assessment:'unclear',pledge:{kind:'stock-trading'}}],[],[{status:'broken',qs:[['congress-stock-trading',1]]}],today);
  assert.equal(dup.broken,0);
});

test('public/promises.json: every promise has a known status, a reason, a dated source and its questions',()=>{
  const P=read('public/promises.json'),Q=new Set(read('public/questions.json').questions.map(q=>q.id));
  const R=read('public/research.json'),ids=new Set([...R.members,...R.cands,...(R.featured||[])].map(p=>p.id));
  // Since Nov. 26, 2026 every sitting senator and House member too: in short here, in full in public/promises/<id>.json.
  // and every member-elect (their campaign promises wait, not tested, until they take office).
  const seats=new Set([...read('public/senate.json').senators,...read('public/house.json').members,...(read('public/members-elect.json').members||[])].map(p=>p.id));
  assert.equal(P.graceMonths,GRACE_MONTHS);
  for(const [id,short] of Object.entries(P.people)){
    assert.ok(ids.has(id)||seats.has(id),`${id} has a profile or a seat`);
    let list=short;
    if(!ids.has(id)){list=read(`public/promises/${id}.json`).promises;
      assert.deepEqual(short,list.map(compactPromise),`${id}: the short list matches the full one`);}
    for(const p of list){
      assert.ok(STATUSES.includes(p.status),`${id} ${p.key}: ${p.status}`);
      assert.ok(p.why&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&p.quote&&p.where,`${id} ${p.key}`);
      for(const [q,side] of p.qs)assert.ok(Q.has(q)&&(side===0||side===1),`${id} ${p.key}: ${q}`);
      if(p.status==='no-action')assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(p.deadline),`${id} ${p.key}: a deadline`);
      for(const a of p.acts)assert.ok(a[3]>p.date,`${id} ${p.key}: actions after the promise`);
    }
  }
  const reviews=read('data/promise-reviews.json').people;
  for(const [id,r] of Object.entries(reviews))for(const [key,v] of Object.entries(r)){
    assert.ok([...STATUSES,'not-a-promise','promise'].includes(v.status)&&v.why,`${id} ${key}`);
    if(!['not-a-promise'].includes(v.status))assert.ok(P.people[id]?.some(p=>p.key===key),`${id} ${key} matches a promise`);
  }
});

test('buildPromises: one promise per quote and date, tagged to several questions; not-a-promise reviews leave it out',()=>{
  const statements={x:{'minimum-wage':[[0,'I will raise the minimum wage.','2020-11-03','u','Campaign website, 2020']],'paid-leave':[[0,'I will raise the minimum wage.','2020-11-03','u','Campaign website, 2020'],[0,'He has fought for paid leave.','2020-11-03','u','Campaign website, 2020']],
    'tariffs':[[1,'I will end the tariffs.','2020-11-03','u','Campaign website, 2020']]}};
  const out=buildPromises({statements,people:[{id:'x',name:'Pat X',short:'X',bioguide:'B1'}],dirs:new Map([['B1',{since:'2021-01-03',chamber:'S'}]]),today,
    evidence:()=>({'minimum-wage':[['117-s-53','c','2021-01-26',0],['118-s-2','c','2023-05-01',0]]}),campaign:()=>null,elect:()=>null,reviews:{x:{'tariffs@2020-11-03':{status:'not-a-promise',why:'x'}}}});
  const l=out.people.x;
  assert.equal(l.length,1);assert.deepEqual(l[0].qs,[['minimum-wage',0],['paid-leave',0]]);assert.equal(l[0].status,'kept');assert.equal(l[0].kind,'campaign');
});

test('a basic profile\'s promise in short keeps what the grade needs and nothing else',()=>{
  const p={key:'tariffs@2026-02-23',qs:[['tariffs',1]],quote:'we will do everything we can to stop these odious tariffs',date:'2026-02-23',kind:'statement',status:'no-action',deadline:'2026-08-23',why:'x',acts:[[1]],before:[],url:'u'};
  assert.deepEqual(compactPromise(p),{key:'tariffs@2026-02-23',qs:[['tariffs',1]],status:'no-action',date:'2026-02-23',kind:'statement',deadline:'2026-08-23'});
  assert.equal(promiseStatus(compactPromise(p),'2026-11-26'),promiseStatus(p,'2026-11-26'));
});

test('a clear majority of bills its way is kept; a closer split waits for a reviewer',()=>{
  const ways=(n,m)=>[...Array(n).keys()].map(i=>act(`2022-0${i+1}-01`,0,`118-s-${i+10}`)).concat([...Array(m).keys()].map(i=>act(`2021-0${i+1}-15`,1,`118-s-${i+50}`)));
  const five=judge(promise,ways(5,1),office,{today});
  assert.deepEqual([five.status,five.rule],['kept','clear-majority'],'5 of 6 bills its way');
  assert.equal(judge(promise,ways(4,1),office,{today}).status,'unclear','4 bills is under the 5-bill minimum');
  assert.equal(judge(promise,ways(5,2),office,{today}).status,'unclear','5 of 7 is 71%, under 80%');
  assert.equal(judge(promise,[...ways(8,0),act('2023-01-01',1,'119-s-80'),act('2023-02-01',1,'119-s-81')],office,{today}).rule,'reversal','a reversal is still checked first');
});
