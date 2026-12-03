// State legislature records as stances (Nov. 26, 2026): the export from the local database
// (scripts/export-state-records.mjs), the tags (scripts/state-acts.mjs) and how they count (public/question-scores.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {mergeBills,billNumber,stateBillKey,exportStateRecords,datasetBills,fillFromDataset,legiscanFill,votedBills,legiscanVotes} from '../scripts/export-state-records.mjs';
import {billQuestions,billActions,buildStateActs,decidesBill} from '../scripts/state-acts.mjs';
import {searchTests} from '../scripts/question-statements.mjs';
import {personStances,stateItems} from '../public/question-scores.js';

const root=new URL('../',import.meta.url);
const os1={id:'ocd-bill/1',state:'AZ',session:'56th-2nd-regular',identifier:'HB 2045',title:'Raise the state minimum wage to $18',role:'sponsor',date:'2024-03-02',url:'https://openstates.org/az/bills/56th-2nd-regular/HB2045/',
  votes:[{date:'2024-03-01',motion:'Third reading',option:'yes',result:'pass'}]};
const ls1={id:'ls-9',state:'AZ',session:'2024 Regular',year:'2024',identifier:'HB2045',title:'Minimum wage; increase',date:'2024-03-02',url:'https://legiscan.com/AZ/bill/HB2045/2024'};
const ls2={id:'ls-10',state:'AZ',session:'2023 Regular',year:'2023',identifier:'SB1001',title:'Border security; funding',date:'2023-02-10',url:'https://legiscan.com/AZ/bill/SB1001/2023'};

test('bills from both sources are merged once, Open States first, markers left out',()=>{
  assert.equal(billNumber('H.B. 2045'),'HB2045');
  const bills=mergeBills([{kind:'state-openstates',r:os1},{kind:'state-openstates',r:{id:'os-person',person:'x'}},{kind:'state-legiscan',r:ls1},{kind:'state-legiscan',r:ls2},{kind:'state-legiscan',r:{id:'ls-person',person:9}}]);
  assert.deepEqual(bills.map(b=>[b.key,b.source,b.role]),[['AZ-HB2045-2024','Open States','sponsor'],['AZ-SB1001-2023','LegiScan',null]]);
  assert.equal(stateBillKey({state:'az',identifier:'SB 1001',year:'2023'}),'AZ-SB1001-2023');
});

test('the export reads the published records of both feeds into one file a person',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'state-')),db=new DatabaseSync(path.join(dir,'r.sqlite'));
  db.exec(fs.readFileSync(new URL('migrations/0001_initial.sql',root),'utf8'));
  db.prepare("INSERT INTO jobs (id,kind,subject,args,published_run) VALUES (?,?,?,?,?)").run('state-openstates:shah','state-openstates','shah','{}','r1');
  db.prepare("INSERT INTO jobs (id,kind,subject,args,published_run) VALUES (?,?,?,?,?)").run('state-legiscan:shah','state-legiscan','shah','{}','r2');
  db.prepare("INSERT INTO records (run_id,id,payload) VALUES (?,?,?)").run('r1','a',JSON.stringify(os1));
  db.prepare("INSERT INTO records (run_id,id,payload) VALUES (?,?,?)").run('r2','b',JSON.stringify(ls1));
  db.prepare("INSERT INTO records (run_id,id,payload) VALUES (?,?,?)").run('r2','c',JSON.stringify(ls2));
  const out=path.join(dir,'out'),written=await exportStateRecords({db,names:{shah:'Amish Shah'},out,today:'2026-11-26'});
  // --only: just the people named
  assert.deepEqual(await exportStateRecords({db,names:{},out:path.join(dir,'only'),today:'2026-11-26',only:['nobody']}),[]);
  assert.deepEqual(written,[['shah',2]]);
  const f=JSON.parse(fs.readFileSync(path.join(out,'shah.json'),'utf8'));
  assert.equal(f.name,'Amish Shah');assert.deepEqual(f.counts,{bills:2,votes:1});
});

test('a bill title names a question by its search phrases; what they did gives their side',()=>{
  const tests=searchTests({minimum_wage:{any:['minimum wage']},border:{any:['border security'],not:['northern border']}});
  assert.deepEqual(billQuestions('Raise the state minimum wage to $18',tests),['minimum_wage']);
  assert.deepEqual(billQuestions('Northern border security study',tests),[]);
  const b={state:'AZ',identifier:'HB 2045',year:'2024',title:'Raise the state minimum wage',role:'sponsor',date:'2024-03-02',url:'u',
    votes:[{date:'2024-03-01',option:'yes'},{date:'2024-03-05',option:'no'},{date:'2024-03-06',option:'absent'}]};
  assert.deepEqual(billActions(b,0).map(x=>[x[0],x[1],x[2]]),[[0,'s','2024-03-02'],[0,'state','2024-03-01'],[1,'state','2024-03-05']]);
  assert.match(billActions(b,0)[0][5],/Sponsored it in the Arizona legislature/);
});

test('only votes that decide the bill count, as in Congress (Dec. 2, 2026)',()=>{
  for(const m of ['Enactment RC #343','passage','Read 3rd time RV#12','Senate Third Reading: Passed Roll Call # 4','Third Reading in House','FLOOR VOTE: CONSENT CALENDAR PASSAGE ON THIRD CONSIDERATION',
    'Assembly Final Passage','House concurs in Senate amendment(s) RV#9','House: Senate Amendments Concur','Override Veto','Passage: House Vote 12','',
    // Iowa's journal wording (Dec. 3, 2026)
    'Shall the bill pass?','Shall the bill as amended pass?','House: Shall the bill, as amended by the Senate, pass?','Shall the joint resolution pass?'])assert.ok(decidesBill(m),m);
  for(const m of ['Shall amendment H-1234 be adopted?','Shall the bill be referred to committee?','Shall the motion to reconsider the vote by which the bill passed prevail?'])assert.ok(!decidesBill(m),m);
  for(const m of ['Indefinitely Postpone RC #560','Table Until Later RC #559','Ruling RC #558','Amendment fails of adoption RV#3','Amended RV#4','Recede And Concur RC #245',
    "Accept Maj Otp-a Rpt",'Do pass as amended, but first amend','House: Committee of the Whole Amd (h.1)','Reported Favorably With Substitute S-1','Placed on suspense file','Second Reading'])assert.ok(!decidesBill(m),m);
  const b={state:'ME',identifier:'LD 2238',year:'2023',title:'Require a waiting period for certain firearm purchases',role:'cosponsor',date:'2024-01-02',url:'u',
    votes:[{date:'2024-02-28',motion:'Indefinitely Postpone RC #560',option:'no'},{date:'2024-04-12',motion:'Enactment RC #700',option:'yes'}]};
  assert.deepEqual(billActions(b,0).map(x=>[x[0],x[1],x[2]]),[[0,'c','2024-01-02'],[0,'state','2024-04-12']],'a no on killing it isn\'t a vote against it');
});

test('tags are checked against the questions and the exported bills',()=>{
  const records=id=>id==='shah'?{bills:mergeBills([{kind:'state-openstates',r:os1}])}:null;
  const questions=[{id:'minimum-wage'}];
  const ok=buildStateActs({shah:{'minimum-wage':[[0,'AZ-HB2045-2024']]}},{questions,records});
  assert.deepEqual(ok.problems,[]);
  assert.deepEqual(ok.out.shah['minimum-wage'].map(x=>[x[0],x[1]]),[[0,'s'],[0,'state']]);
  const bad=buildStateActs({shah:{nope:[[0,'AZ-HB2045-2024']],'minimum-wage':[[2,'AZ-HB2045-2024'],[0,'AZ-XX1-2020']]},nobody:{}},{questions,records});
  assert.equal(bad.problems.length,4);
});

test('state actions count like Congress\'s bills and votes, one credit per bill',()=>{
  const state={'minimum-wage':[[0,'s','2024-03-02','AZ HB 2045 (2024): Raise the state minimum wage','u','Sponsored it in the Arizona legislature.'],[0,'state','2024-03-01','AZ HB 2045 (2024): Raise the state minimum wage','u','Voted yes.']]};
  assert.equal(stateItems(state)['minimum-wage'].length,2);
  const p=personStances(null,null,{state});
  assert.equal(p['minimum-wage'].a,1.5,'the sponsorship (1.5) is the bill\'s one credit');
  assert.equal(p['minimum-wage'].carried.items[0].kind,'s');
  const two=personStances(null,null,{state:{'minimum-wage':[...state['minimum-wage'],[1,'state','2023-02-10','AZ SB 9 (2023): Freeze the wage','u2','Voted yes.']]}});
  assert.deepEqual([two['minimum-wage'].a,two['minimum-wage'].b],[1.5,1]);
});

// A zip of stored (uncompressed) files, laid out as LegiScan's datasets are: <state>/<session>/bill|vote/<n>.json.
function zipOf(files){
  const parts=[],central=[];let at=0;
  for(const [name,text] of Object.entries(files)){const n=Buffer.from(name),d=Buffer.from(text),h=Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50,0);h.writeUInt32LE(d.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(n.length,26);
    const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt32LE(d.length,20);c.writeUInt32LE(d.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(at,42);
    parts.push(h,n,d);central.push(c,n);at+=30+n.length+d.length;}
  const cd=Buffer.concat(central),e=Buffer.alloc(22),k=Object.keys(files).length;e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(k,8);e.writeUInt16LE(k,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(at,16);
  return Buffer.concat([...parts,cd,e]);
}
const DS=zipOf({'IL/2017-2018_100th/bill/HB0040.json':JSON.stringify({bill:{bill_number:'HB0040',title:'Minimum wage; raise to $15',sponsors:[{people_id:77,sponsor_type_id:1}],votes:[{roll_call_id:5,date:'2017-04-01',desc:'Third Reading'}]}}),
  'IL/2017-2018_100th/bill/SB0002.json':JSON.stringify({bill:{bill_number:'SB0002',title:'Border security; funding',sponsors:[{people_id:77,sponsor_type_id:2}],votes:[]}}),
  'IL/2017-2018_100th/vote/5.json':JSON.stringify({roll_call:{roll_call_id:5,date:'2017-04-01',desc:'Third Reading',passed:1,votes:[{people_id:77,vote_text:'Yea'},{people_id:8,vote_text:'Nay'}]}})});

test("LegiScan's datasets fill in a bill listed by number: its title, their role and their votes",async()=>{
  const ds=datasetBills(DS);assert.deepEqual([...ds.bills.keys()].sort(),['HB0040','SB0002']);
  const b={key:'IL-HB0040-2017',state:'IL',session:'100th General Assembly',year:'2017',identifier:'HB0040',title:null,role:null,date:null,url:'https://legiscan.com/IL/bill/HB0040/2017',source:'LegiScan',votes:[]};
  const f=fillFromDataset(b,ds,77);
  assert.deepEqual([f.title,f.role,f.votes.map(v=>[v.option,v.result])],['Minimum wage; raise to $15','sponsor',[['yes','pass']]]);
  assert.equal(fillFromDataset({...b,identifier:'SB0002'},ds,77).role,'cosponsor');
  const asked=[];
  const get=async url=>{asked.push(url.replace(/.*op=/,''));return /getDatasetList/.test(url)?{datasetlist:[{session_id:1413,session_name:'100th General Assembly',dataset_hash:'abc',access_key:'k'}]}:{dataset:{zip:DS.toString('base64')}};};
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ls-'));
  const out=await legiscanFill([b,{...b,key:'IL-SB0002-2017',identifier:'SB0002'}],{personId:77,get,cacheDir:dir});
  assert.deepEqual(out.map(x=>[x.title,x.role]),[['Minimum wage; raise to $15','sponsor'],['Border security; funding','cosponsor']]);
  assert.equal(asked.length,2,'one dataset list and one dataset');
  await legiscanFill([b],{personId:77,get,cacheDir:dir});assert.equal(asked.length,3,'the dataset is kept: only the list is asked again');
});

test('their votes on other bills on the issue questions: deciding votes only, bills already listed kept once (Dec. 2, 2026)',async()=>{
  const tests=searchTests({minimum_wage:{any:['minimum wage']}});
  const Z=zipOf({'IL/2019-2020_101st/bill/SB0001.json':JSON.stringify({bill:{bill_number:'SB0001',title:'Minimum wage; raise to $15',sponsors:[{people_id:9,sponsor_type_id:1}],state_link:'https://ilga.gov/SB1',
      votes:[{roll_call_id:11,date:'2019-02-07',desc:'Third Reading'},{roll_call_id:12,date:'2019-02-06',desc:'Amendment No. 1 Adopted'}]}}),
    'IL/2019-2020_101st/bill/HB0040.json':JSON.stringify({bill:{bill_number:'HB0040',title:'Minimum wage; tip credit',votes:[{roll_call_id:13,date:'2019-03-01',desc:'Third Reading'}]}}),
    'IL/2019-2020_101st/bill/HB0099.json':JSON.stringify({bill:{bill_number:'HB0099',title:'Fishing licenses',votes:[{roll_call_id:14,date:'2019-03-02',desc:'Third Reading'}]}}),
    'IL/2019-2020_101st/vote/11.json':JSON.stringify({roll_call:{roll_call_id:11,date:'2019-02-07',desc:'Third Reading',passed:1,votes:[{people_id:77,vote_text:'Nay'}]}}),
    'IL/2019-2020_101st/vote/12.json':JSON.stringify({roll_call:{roll_call_id:12,date:'2019-02-06',desc:'Amendment No. 1 Adopted',passed:1,votes:[{people_id:77,vote_text:'Yea'}]}}),
    'IL/2019-2020_101st/vote/13.json':JSON.stringify({roll_call:{roll_call_id:13,date:'2019-03-01',desc:'Third Reading',passed:0,votes:[{people_id:77,vote_text:'Yea'}]}}),
    'IL/2019-2020_101st/vote/14.json':JSON.stringify({roll_call:{roll_call_id:14,date:'2019-03-02',desc:'Third Reading',passed:1,votes:[{people_id:77,vote_text:'Yea'}]}})});
  const ds=datasetBills(Z),v=votedBills(ds,77,{state:'IL',session:'101st General Assembly',year:'2019',tests});
  assert.deepEqual(v.map(b=>[b.identifier,b.key,b.role,b.votes.map(x=>[x.option,x.motion])]).sort(),[['HB 40','IL-HB40-2019',null,[['yes','Third Reading']]],['SB 1','IL-SB1-2019',null,[['no','Third Reading']]]],'a no on a bill they didn\'t back; not the amendment, not a bill off the questions');
  const listed={state:'IL',session:'101st General Assembly',year:'2019',identifier:'HB 40',title:'Minimum wage; tip credit',role:'sponsor',date:'2019-01-10',url:'u',source:'Open States',votes:[]};listed.key=stateBillKey(listed);
  const get=async url=>/getDatasetList/.test(url)?{datasetlist:[{session_id:1,session_name:'101st General Assembly',year_start:2019,year_end:2020,dataset_hash:'h',access_key:'k'},{session_id:2,session_name:'99th',year_start:2015,year_end:2016,dataset_hash:'h',access_key:'k'}]}:{dataset:{zip:Z.toString('base64')}};
  const out=await legiscanVotes([listed],{personId:77,state:'IL',years:[2019,2022],get,cacheDir:fs.mkdtempSync(path.join(os.tmpdir(),'lv-')),tests});
  assert.equal(out.length,2,'HB 40 kept once, SB 1 added');
  assert.equal(out.find(b=>billNumber(b.identifier)==='HB40').role,'sponsor');assert.deepEqual(out.find(b=>billNumber(b.identifier)==='HB40').votes.map(x=>x.option),['yes'],'and gets its vote');
  assert.equal(out.find(b=>b.identifier==='SB 1').votes[0].option,'no');
  // each session says how many of its roll calls include them, so a session with none stands out (Dec. 3, 2026)
  const said=[];await legiscanVotes([listed],{personId:77,state:'IL',years:[2019,2022],get,cacheDir:fs.mkdtempSync(path.join(os.tmpdir(),'lv-')),tests,log:m=>said.push(m)});
  assert.ok(said.some(m=>/IL 101st General Assembly: \d+ roll calls, they voted in [1-9]\d*; 2 bills on the issue questions$/.test(m)),said.join('\n'));
  const none=[];await legiscanVotes([listed],{personId:999,state:'IL',years:[2019,2022],get,cacheDir:fs.mkdtempSync(path.join(os.tmpdir(),'lv-')),tests,log:m=>none.push(m)});
  assert.ok(none.some(m=>/they voted in 0; 0 bills on the issue questions \(none: check their LegiScan ID for this session\)/.test(m)),none.join('\n'));
});

test('a bill tagged once counts for everyone whose record has it (Dec. 2, 2026)',async()=>{
  const {personTags}=await import('../scripts/state-acts.mjs');
  const rec={bills:[{key:'TX-HB1-2025'},{key:'TX-HB2-2025'}]};
  assert.deepEqual(personTags({abortion:[[1,'TX-HB9-2025']]},{'TX-HB1-2025':[['minimum-wage',0]],'TX-HB7-2025':[['abortion',0]]},rec),{abortion:[[1,'TX-HB9-2025']],'minimum-wage':[[0,'TX-HB1-2025']]},'only bills on their record');
  assert.deepEqual(personTags({'minimum-wage':[[0,'TX-HB1-2025']]},{'TX-HB1-2025':[['minimum-wage',0]]},rec),{'minimum-wage':[[0,'TX-HB1-2025']]},'once');
});

test('the same bill however its number is spelled: "S 275" and LegiScan\'s "S0275" (Dec. 2, 2026)',async()=>{
  const {plainKey}=await import('../scripts/state-acts.mjs');
  assert.equal(plainKey('SC-S0275-2025'),'SC-S275-2025');assert.equal(plainKey('TX-HB5310-2025'),'TX-HB5310-2025');assert.equal(plainKey('ME-LD1-2023'),'ME-LD1-2023');
  const merged=mergeBills([{kind:'state-openstates',r:{id:'o',state:'SC',identifier:'S 275',year:'2025',title:'EV Charging Stations',role:'sponsor',votes:[]}},
    {kind:'state-legiscan',r:{id:'l',state:'SC',identifier:'S0275',year:'2025',title:'EV Charging Stations'}}]);
  assert.equal(merged.length,1,'kept once, Open States first');
  const rec={bills:[{key:'SC-S0001-2021',state:'SC',identifier:'S0001',year:'2021',title:'Fetal Heartbeat',role:'cosponsor',votes:[]}]};
  const {out,problems}=buildStateActs({x:{abortion:[[0,'SC-S1-2021']]}},{questions:[{id:'abortion'}],records:()=>rec});
  assert.deepEqual(problems,[]);assert.equal(out.x.abortion.length,1,'a tag finds the bill either way');
});
