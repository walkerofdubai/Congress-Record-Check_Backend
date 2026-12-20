// The House members-elect (scripts/build-members-elect.mjs, public/members-elect.json) and how the page shows them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {districtOf,newMembers,electionBox,districtSection,nameFits,outOf,campOf,keepUnlisted,keepUnread,wiki} from '../scripts/build-members-elect.mjs';
const read=f=>JSON.parse(fs.readFileSync(new URL(`../${f}`,import.meta.url),'utf8'));
const E=read('public/members-elect.json'),D=read('public/research.json'),house=read('public/house.json').members,senate=read('public/senate.json').senators;
const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');

test('districts, names and counts are read from Wikipedia\'s markup',()=>{
  assert.equal(districtOf('! {{ushr|NC|9|X}}'),'NC-09');assert.equal(districtOf("![[Arizona's 6th congressional district|Arizona 6]]"),'AZ-06');
  assert.equal(districtOf('! {{ushr|WY|AL|X}}'),'WY-AL');assert.equal(districtOf('! nothing'),null);
  const page=`== House of Representatives ==\n{| class="wikitable"\n! District\n! Representative\n|-\n! {{ushr|NC|9|X}}\n| [[File:x.jpg]]\n| {{party shading/Democratic}} | {{sortname|Richard|Ojeda}} (D)\n| [[x|Yes]]<br>{{small|Defeated [[Richard Hudson (American politician)|Richard Hudson]] (R)}}\n| [[West Virginia Senate]]\n| 1970\n| <ref>{{cite web|url=https://example.org/ojeda|title=Ojeda wins|website=[[WFAE]]|date=November 4, 2026}}</ref>\n|-\n! {{ushr|MN|2|X}}\n| \n| {{party shading/DFL}}| {{sortname|Matt|Little}} (DFL)\n| [[x|No]]<br>{{small|Open seat; replacing [[Angie Craig]] (DFL)}}\n| Lawyer\n| 1984\n| \n|}\n====Non-voting delegates====`;
  const rows=newMembers(page);
  assert.deepEqual(rows.map(r=>[r.district,r.first,r.last,r.party,r.switched,r.how,r.born]),[['NC-09','Richard','Ojeda','D',true,'Defeated Richard Hudson (R)','1970'],['MN-02','Matt','Little','D',false,'Open seat; replacing Angie Craig (DFL)','1984']]);
  assert.deepEqual(rows[0].ref,{u:'https://example.org/ojeda',t:'Ojeda wins',site:'WFAE',date:'November 4, 2026'});
  const sec=districtSection('==District 8==\nx\n==District 9==\n{{Infobox election\n| reporting = 99\n| candidate1 = [[Richard Ojeda]]\n| party1 = Democratic Party (United States)\n| popular_vote1 = \'\'\'138,707\'\'\'\n| percentage1 = \'\'\'51.1%\'\'\'\n| nominee2 = Amy Chai\n| party2 = Republican Party (United States)\n| popular_vote2 = \n| percentage2 = \n}}\n==District 10==\ny','09');
  assert.deepEqual(electionBox(sec),{nominees:[{name:'Richard Ojeda',party:'D',votes:138707,pct:51.1},{name:'Amy Chai',party:'R',votes:null,pct:null}],reporting:99,updated:null},'an empty count stays empty');
  assert.ok(nameFits('TRONE GARRIOTT, SARAH','Sarah Trone Garriott'));assert.ok(nameFits('HAYNES, FREDERICK D III','Frederick Haynes III'));
  assert.ok(!nameFits('JONES, ERIC','Eric Johnson'));
});

test('their money: the principal committee\'s totals, and outside spending for and against them through Sept. 30',()=>{
  const T={principal:new Map([['H1','C1']]),totals:new Map([['C1',{CMTE_NM:'OJEDA FOR NC',TTL_RECEIPTS:'100',INDV_CONTB:'80',INDV_ITEM_CONTB:'50',INDV_UNITEM_CONTB:'30',OTH_CMTE_CONTB:'10',PTY_CMTE_CONTB:'0',TRANF_FROM_OTHER_AUTH_CMTE:'5',CAND_CNTB:'0',CAND_LOAN:'0',TTL_DISB:'60',COH_COP:'40',DEBTS_OWED_BY_CMTE:'0',CVG_START_DT:'20250101',CVG_END_DT:'20261014'}]]),
    committees:new Map([['S1',{type:'O'}],['P1',{type:'X'}]]),
    byCand:new Map([['H1',[{spe_id:'S1',tran_id:'a',file_num:'1',exp_amo:'10',sup_opp:'S',dissem_dt:'01-SEP-26'},{spe_id:'S1',tran_id:'a',file_num:'2',prev_file_num:'1',exp_amo:'12',sup_opp:'S',dissem_dt:'01-SEP-26'},{spe_id:'S1',tran_id:'b',file_num:'3',exp_amo:'99',sup_opp:'S',dissem_dt:'02-OCT-26'}]],
      ['H2',[{spe_id:'P1',tran_id:'c',file_num:'4',exp_amo:'7',sup_opp:'O',dissem_dt:'03-SEP-26'}]]]),
    rootFile:f=>f==='2'?'1':String(f)};
  const c=campOf(T,'H1');assert.deepEqual([c.receipts,c.itemized,c.unitemized,c.other,c.cmte,c.start,c.end],[100,50,30,5,'Ojeda For NC','2025-01-01','2026-10-14']);
  const o=outOf(T,'H1',['H2']);
  assert.deepEqual([o.for.super_pac,o.for.party,o.for.total,o.against.total,o.n],[12,7,19,0,2],'the latest version of an item, after Sept. 30 left out, opposing the rival counts for them');
  // A transaction ID is unique only within one report and its amendments: the same ID in another report is another item.
  const T2={...T,byCand:new Map([['H1',[{spe_id:'S1',tran_id:'SE.1',file_num:'5',exp_amo:'10',sup_opp:'S',dissem_dt:'01-SEP-26'},{spe_id:'S1',tran_id:'SE.1',file_num:'6',exp_amo:'20',sup_opp:'S',dissem_dt:'08-SEP-26'}]]]),rootFile:String};
  assert.equal(outOf(T2,'H1',[]).for.total,30);
  // Through the bulk file's latest filing when it has one (fecTables sets it), so a member-elect's figures run as late as the profiles'.
  assert.equal(outOf({...T,through:'2026-11-17'},'H1',['H2']).for.total,118,'12 + 99 after Sept. 30 + 7 opposing the rival');
});

test('the members-elect file: each a basic profile with its race, none already on the site',()=>{
  assert.match(E.about,/Unofficial/);assert.ok(E.members.length>50&&E.races.length>=E.members.length);
  const taken=new Set([...D.members,...D.cands,...house,...senate].map(x=>x.id)),covered=new Set([...D.races,...D.liteRaces].map(r=>r.id));
  const ids=new Set();
  for(const m of E.members){
    assert.ok(/^[a-z0-9]+$/.test(m.id)&&!taken.has(m.id)&&!ids.has(m.id),m.id);ids.add(m.id);
    assert.ok(m.elect&&m.name&&['D','R','I'].includes(m.party)&&/^[A-Z]{2}-(\d+|AL)$/.test(m.seat),m.id);
    const r=E.races.find(x=>x.id===m.race);assert.ok(r,m.id+' has a race');assert.equal(r.result.winner,m.id);
    assert.ok(m.call?.u?.startsWith('http'),m.id+': a source for the win');
    if(m.camp)assert.ok(m.camp.receipts>=0&&m.camp.end&&m.camp.cmteId,m.id);
  }
  for(const r of E.races){
    assert.ok(!covered.has(r.id),r.id+' is already on the Races page');
    const keys=r.nominees.map(n=>n.id||n.fecCand);assert.ok(keys.includes(r.result.winner),r.id);
    for(const k of Object.keys(r.result.tally?.shares||{}))assert.ok(keys.includes(k),`${r.id}: ${k}`);
    if(r.held)assert.ok(['D','R','I'].includes(r.held.party),r.id);
    const w=r.nominees.find(n=>(n.id||n.fecCand)===r.result.winner);assert.ok(w.id?ids.has(w.id):D.cands.some(c=>c.id===w.profile),r.id+': the winner has a profile');
  }
  const skip=read('data/members-elect-skip.json').skip;for(const d of Object.keys(skip))assert.ok(!E.races.some(r=>r.district===d),d+' is left out');
});

test('the page shows them: basic profiles and the House page list',()=>{
  assert.match(app,/const ELECT=\(window\.MEMBERS_ELECT\|\|\[\]\)/);assert.match(app,/\[\.\.\.SENATE,\.\.\.HOUSE,\.\.\.ELECT\]/);
  assert.match(app,/function electBlock\(\)/);assert.match(app,/HOUSE · MEMBER-ELECT/);
  assert.ok(app.indexOf('${electBlock()}')>app.indexOf('function renderHouse('),'on the House page');
  assert.match(fs.readFileSync(new URL('../public/boot.js',import.meta.url),'utf8'),/members-elect\.json/);
});

test('a member-elect whose row drops off Wikipedia\'s list is kept, unless their race is now skipped or profiled (Tedford, Dec. 10, 2026)',()=>{
  const ted={id:'tedford',name:'Mark Tedford',seat:'OK-1',race:'H-OK-01'},rabb={id:'rabb',name:'Chris Rabb',seat:'PA-3',race:'H-PA-03'};
  const previous=[ted,rabb],previousRaces=[{id:'H-OK-01',district:'OK-01'},{id:'H-PA-03',district:'PA-03'}];
  const rows=[{district:'PA-03',first:'Chris',last:'Rabb'}];
  assert.deepEqual(keepUnlisted({previous,previousRaces,rows}),{members:[ted],races:[previousRaces[0]]},'Rabb is rebuilt from the list; Tedford is kept');
  assert.deepEqual(keepUnlisted({previous,previousRaces,rows,skip:{'OK-01':'Recount'}}).members,[],'a race put back on the skip list');
  assert.deepEqual(keepUnlisted({previous,previousRaces,rows,profiled:new Map([['OK-01',{covered:true}]])}).members,[],'a race the site now profiles');
});

test('a district whose state page isn\'t read keeps its race and member-elect as the last run had them (Wyoming, Dec. 20, 2026)',()=>{
  const gray={id:'graywy',name:'Chuck Gray',seat:'WY-AL',race:'H-WY-AL',out:{n:2}},rabb={id:'rabb',name:'Chris Rabb',seat:'PA-3',race:'H-PA-03'};
  const was={id:'H-WY-AL',district:'WY-AL',nominees:[{name:'Chuck Gray'},{name:'Lisa Kinney'}],result:{tally:{shares:{graywy:54.22}}}};
  const members=[{...gray,out:{n:0}},rabb],races=[{id:'H-WY-AL',district:'WY-AL',nominees:[{name:'Chuck Gray'}],result:{tally:null}},{id:'H-PA-03',district:'PA-03'}];
  assert.deepEqual(keepUnread({members,races,previous:[gray],previousRaces:[was],unread:new Set(['WY-AL'])}),['WY-AL']);
  assert.equal(races[0],was,'the race with its count and both nominees');assert.equal(members[0],gray,'and its member-elect');assert.equal(members[1],rabb);
  const none=[{id:'H-OK-01',district:'OK-01'}];
  assert.deepEqual(keepUnread({members:[],races:none,previousRaces:[],unread:new Set(['OK-01'])}),[],'nothing from the last run: built as read');
  assert.deepEqual(keepUnread({members:[],races:[],previousRaces:[was],unread:new Set(['WY-AL'])}),[],'a race this run left out (skipped or profiled) is not put back');
});

test('Wikipedia: a dropped connection or a busy server is read again; a page still not read is the copy saved last time',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wiki-')),opts=f=>({fetch:f,dir,wait:async()=>{}});
  const ok=text=>({ok:true,status:200,text:async()=>text});
  try{
    let n=0;
    const flaky=async()=>{n++;if(n===1)throw new TypeError('terminated');if(n===2)return {ok:false,status:503};return ok('== District 1 ==');};
    assert.equal(await wiki('Kentucky',false,opts(flaky)),'== District 1 ==');assert.equal(n,3,'twice more');
    assert.equal(fs.readFileSync(path.join(dir,'Kentucky.wiki'),'utf8'),'== District 1 ==','saved');
    n=0;const down=async()=>{n++;throw new TypeError('terminated');};
    assert.equal(await wiki('Kentucky',false,opts(down)),'== District 1 ==','the saved copy');assert.equal(n,3);
    await assert.rejects(wiki('Vermont',false,opts(down)),/terminated/,'no saved copy: the read fails');
    n=0;await assert.rejects(wiki('Nowhere',false,opts(async()=>{n++;return {ok:false,status:404};})),/HTTP 404/);assert.equal(n,1,'a missing page is not read again');
    const redirect=async u=>ok(/Old_name/.test(u)?'#REDIRECT [[New name]]':'moved here');
    assert.equal(await wiki('Old_name',false,opts(redirect)),'moved here','a redirect is followed');
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
