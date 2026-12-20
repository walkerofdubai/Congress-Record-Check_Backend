// The "Before Congress" state legislative record (Dec. 6, 2026): who served (scripts/state-service.mjs, Wikidata matched
// by Bioguide ID) and what the profile section picks from their saved bills (public/state-record.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stateOfPost,isStatePost,rowsFromBindings,chamberNames,buildService,applyToConfig} from '../scripts/state-service.mjs';
import {isResolution,floorBills,keyVotes,recordCounts,billForItem,waitingNote} from '../public/state-record.js';

const read=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url),'utf8'));
const B=(bg,label,start,end)=>({bg:{value:bg},posLabel:{value:label},...(start?{start:{value:`${start}-01-01T00:00:00Z`}}:{}),...(end?{end:{value:`${end}-01-01T00:00:00Z`}}:{})});

test('a state post: its state, never Virginia for West Virginia, and never Congress or a city council',()=>{
  assert.equal(stateOfPost('member of the West Virginia House of Delegates'),'WV');
  assert.equal(stateOfPost('member of the Virginia House of Delegates'),'VA');
  assert.equal(stateOfPost('Member of the Legislature of Guam'),'GU');
  assert.ok(isStatePost('Ohio state representative'));
  assert.ok(isStatePost('Nebraska State Senator'));
  assert.ok(!isStatePost('United States representative'));
  assert.ok(!isStatePost('member of the United States Senate'));
  assert.ok(!isStatePost('member of the Los Angeles City Council'));
  assert.ok(!isStatePost('Governor of Alabama'));
});

test('one row a member: both chambers, the first and last year, and the state with the most posts',()=>{
  const rows=rowsFromBindings([B('B001277','member of the Connecticut House of Representatives',1984,1987),B('B001277','member of the State Senate of Connecticut',1987,1990),
    B('B001277','United States senator',2011,null),B('L000571','member of the Wyoming House of Representatives',1985,1983),B('X1','member of the Ohio Senate',2000,2004),
    B('Z000001','member of the Ohio House of Representatives',2001,2003),B('Z000001','member of the Ohio Senate',2003,2007),B('Z000001','member of the Kentucky Senate',1990,1992)]);
  assert.deepEqual(rows,[{bioguide:'B001277',state:'CT',chambers:'HS',from:1984,to:1990},{bioguide:'L000571',state:'WY',chambers:'H',from:1983,to:1985},
    {bioguide:'Z000001',state:'OH',chambers:'HS',from:2001,to:2007}],'a bad Bioguide ID is skipped; a reversed date still gives first and last');
});

test('chamber names: Nebraska has one, and some lower chambers are an Assembly or House of Delegates',()=>{
  assert.deepEqual(chamberNames('NE','HS'),['Nebraska Legislature']);
  assert.deepEqual(chamberNames('CA','HS'),['California State Assembly','California Senate']);
  assert.deepEqual(chamberNames('WV','H'),['West Virginia House of Delegates']);
  assert.deepEqual(chamberNames('AL','H'),['Alabama House of Representatives']);
});

test('matched to a member in office by Bioguide ID only: a namesake or a former member gets nothing',()=>{
  const people=[{id:'moore',name:'Barry Moore',bioguide:'M001212',inOffice:true},{id:'moorewv',name:'Riley Moore',bioguide:'M001235',inOffice:true},{id:'old',name:'Barry Moore',bioguide:'M000001',inOffice:false}];
  const s=buildService([{bioguide:'M001212',state:'AL',chambers:'H',from:2010,to:2018},{bioguide:'M000001',state:'AL',chambers:'H',from:1990,to:1994}],people,'2026-12-06');
  assert.deepEqual(Object.keys(s.people),['moore']);
  assert.equal(s.people.moore.src.u,'https://www.wikidata.org/w/index.php?search=haswbstatement%3AP1157%3DM001212');
  assert.deepEqual(s.people.moore.chambers,['Alabama House of Representatives']);
});

test('the config: set and marked, never over the research\'s own, and taken back when Wikidata drops it',()=>{
  const config={people:[{id:'a',stateLeg:null,stateLegYears:null},{id:'b',stateLeg:'NH',stateLegYears:[2003,2007]},{id:'c',stateLeg:'TX',stateLegYears:[2001,2005],stateLegFrom:'state-service'},{id:'d',stateLeg:null}]};
  const n=applyToConfig(config,{people:{a:{state:'AL',from:2010,to:2018},b:{state:'NH',from:2002,to:2006},d:{state:'FL',from:null,to:null}}});
  assert.equal(n,3);
  assert.deepEqual(config.people.map(p=>[p.stateLeg,p.stateLegYears,p.stateLegFrom]),[['AL',[2010,2018],'state-service'],['NH',[2003,2007],undefined],[null,null,undefined],['FL',null,'state-service']]);
  const ids=fs.readFileSync(new URL('../scripts/build-ids.mjs',import.meta.url),'utf8');
  assert.ok(ids.includes("p.stateLeg=p.basic||p.stateLegFrom==='state-service'?p.stateLeg??null:null"),'kept across rebuilds');
});

test('Rule 1: listed-sponsor bills, not resolutions, that reached a floor vote, newest first',()=>{
  assert.ok(isResolution({i:'HR 467'})&&isResolution({i:'HJR299'})&&isResolution({i:'SCR 4'})&&isResolution({i:'AJR 2'}));
  assert.ok(!isResolution({i:'HB 92'})&&!isResolution({i:'H 123'})&&!isResolution({i:'A 1234'})&&!isResolution({i:'LD 2'}));
  const bills=[{k:'1',i:'HB 1',r:'sponsor',d:'2012-01-01',v:[['2012-02-01','yes','Third Reading']]},{k:'2',i:'HR 2',r:'sponsor',d:'2014-01-01',v:[['x','yes','Adopt']]},
    {k:'3',i:'HB 3',r:'sponsor',d:'2015-01-01'},{k:'4',i:'HB 4',r:'cosponsor',d:'2016-01-01',v:[['x','yes','m']]},{k:'5',i:'HB 5',r:'sponsor',d:'2013-01-01',v:[['x','no','m']],q:[['q1',0]]}];
  assert.deepEqual(floorBills(bills).map(b=>b.k),['5','1']);
  assert.deepEqual(keyVotes(bills).map(b=>b.k),['5']);
  assert.deepEqual(recordCounts(bills),{bills:5,sponsor:4,cosponsor:1,votes:4,resolutions:1,sponsoredBills:3});
});

test('a reviewed item finds its bill only by number, year and state',()=>{
  const bills=[{s:'AL',i:'HB56',y:'2011',k:'AL-HB56-2011'},{s:'AL',i:'HB 56',y:'2015',k:'AL-HB56-2015'},{s:'GA',i:'HB 274',y:'2012',k:'GA-HB274-2012'}];
  assert.equal(billForItem({title:'Beason-Hammon Act (HB 56)',date:'2011'},bills,'AL').k,'AL-HB56-2011');
  assert.equal(billForItem({title:'Same number, other session (HB 56)',date:'2013'},bills,'AL'),null);
  assert.equal(billForItem({title:'Another state\'s bill (HB 274)',date:'2012'},bills,'AL'),null);
  assert.equal(billForItem({title:'Chair, House Military and Veterans Affairs Committee',date:'2010'},bills,'AL'),null);
});

test('no bills read is "Waiting", never a clean record',()=>{
  assert.match(waitingNote('Pappas',[2003,2007]).head,/online bill records don't reach/);
  assert.match(waitingNote('Min',[2020,2024]).head,/first read/);
  assert.match(waitingNote('Min',[2020,2024],{read:true}).head,/no bills found yet/);
  assert.match(waitingNote('Steube',null).head,/years served aren't recorded/);
  for(const w of [waitingNote('A',[2003,2007]),waitingNote('A',null),waitingNote('A',[2020,2024],{read:true})])assert.match(w.body,/not a clean record/);
});

test('on real data: 231 members in office, every one in the config, and Moore\'s record picks what the hand review couldn\'t find',()=>{
  const svc=read('../public/state-service.json'),config=read('../data/config.json'),by=Object.fromEntries(config.people.map(p=>[p.id,p]));
  const P=Object.entries(svc.people);
  assert.equal(P.length,231);
  for(const [id,s] of P){const p=by[id];assert.ok(p?.inOffice,`${id} is in office`);assert.equal(p.bioguide,s.bioguide,`${id}: same Bioguide ID`);
    assert.equal(p.state,s.state,`${id} served in the state they represent (a member who didn't would need a look)`);
    assert.ok(p.stateLeg===s.state,`${id}: the config's legislature agrees`);}
  const moore=read('../public/state-records/moore.json').bills;
  assert.equal(floorBills(moore).length,45);
  assert.equal(recordCounts(moore).resolutions,96);
  const hb56=billForItem({title:'Beason-Hammon Alabama Taxpayer and Citizen Protection Act (HB 56)',date:'2011'},moore,'AL');
  assert.deepEqual(hb56.v[0],['2011-04-05','yes','Motion to Read a Third Time and Pass']);
});

test('the profile: one section, "Before Congress" for members, Wikidata\'s service with its link, and the hand search labeled',()=>{
  const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),boot=fs.readFileSync(new URL('../public/boot.js',import.meta.url),'utf8');
  assert.ok(boot.includes("window.STATE_SERVICE=(await stateService)||{people:{}};"));
  assert.ok(app.includes("'Before Congress · state legislature · not part of any grade'"));
  assert.ok(app.includes("['member_of_congress','senator','former_member_of_congress'].includes(s.recordType)"));
  assert.ok(app.includes('What the hand review searched, before the bill record was read'));
  assert.ok(app.includes('so it doesn\'t mean they wrote the bill'));
  assert.ok(!app.includes('function stateServiceBlock('),'the members-elect block is part of the one section now');
});

test('a sitting member\'s pre-Congress state record counts in Ideology (approved Dec. 18, 2026) but not in Working Families First',async()=>{
  const {profileOnly}=await import('../scripts/state-service.mjs');
  assert.deepEqual([...profileOnly({people:[{id:'a',stateLegFrom:'state-service'},{id:'b',stateLeg:'TX'}]})],['a']);
  const acts=fs.readFileSync(new URL('../scripts/state-acts.mjs',import.meta.url),'utf8'),pvp=fs.readFileSync(new URL('../scripts/build-state-pvp.mjs',import.meta.url),'utf8');
  assert.ok(!acts.includes('shownOnly'),'Ideology tags them');
  assert.ok(pvp.includes("for(const r of recs){if(shownOnly.has(r.person))continue;"),'no Working Families First actions');
  const sp=read('../public/state-pvp.json'),only=profileOnly(read('../data/config.json'));
  assert.ok(only.size>=200);
  for(const id of only){assert.ok(!(id in sp.people),`${id} not in Working Families First's`);}
});

test('years Wikidata lacks are filled from data/state-service-years.json, and a date Wikidata has wins',async()=>{
  const {fillYears}=await import('../scripts/state-service.mjs');
  const out=fillYears([{bioguide:'A',from:null,to:null},{bioguide:'B',from:2001,to:2004},{bioguide:'C',from:null,to:null}],{A:{from:1995,to:2010},B:{from:1990,to:2020}});
  assert.deepEqual(out.map(r=>[r.from,r.to]),[[1995,2010],[2001,2004],[null,null]]);
});
