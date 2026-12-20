import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {congressModel,withDistricts,senatePanel,housePanel,stateFill,seatFill,summary,congressHTML,seatLabel} from '../public/race-2028-congress.js';
import {project,toPath,seatKey,buildDistricts,readLayer,REDRAWN,FIPS} from '../scripts/build-house-districts.mjs';
const J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const senate=J('public/senate.json'),seats=J('public/house-seats.json'),cur=J('public/race-2028-congress.json'),geo=J('public/us-states.json');
const m=congressModel(senate,seats,cur);
const allIds=new Set([...senate.senators.map(s=>s.id),...J('public/house.json').members.map(x=>x.id),...J('public/members-elect.json').members.map(x=>x.id)]);

test('Senate: every class 3 seat is up, with the 2026 special-election winners in Florida and Ohio', () => {
  assert.equal(Object.keys(m.sen).length,34,'class 3 has 34 seats');
  assert.equal(m.sen.FL.name,'Ashley Moody');assert.equal(m.sen.OH.name,'Sherrod Brown');
  assert.equal(m.sen.NY.name,senate.senators.find(s=>s.state==='NY'&&s.class===3).name);
  for(const st of ['TX','ME','MA','MI'])assert.ok(!m.sen[st],`${st} has no Senate race in 2028`);
  for(const s of Object.values(cur.senate))assert.match(s.url,/^https:\/\//,'each hand-added seat links its source');
});

test('announcements: every seat entry has a dated source, and the map files them by state or district', () => {
  for(const a of cur.seats){
    assert.match(a.date,/^\d{4}-\d{2}-\d{2}$/);assert.match(a.url,/^https:\/\//);assert.ok(a.source&&a.name);
    assert.ok(['challenger','running','retiring'].includes(a.kind));assert.ok(['senate','house'].includes(a.chamber));
    if(a.id)assert.ok(allIds.has(a.id),`${a.name}: id ${a.id} is a real profile`);
  }
  assert.equal(m.challengers.senate.NY[0].name,'Alexandria Ocasio-Cortez');
});

const T=congressModel(senate,seats,{senate:cur.senate,seats:[
  {chamber:'house',state:'CA',district:7,kind:'retiring',name:'Doris O. Matsui',date:'2027-01-05',source:'X',url:'https://x.test/'},
  {chamber:'house',state:'CA',district:7,kind:'challenger',name:'Jane Roe',party:'R',date:'2027-02-05',source:'Z',url:'https://z.test/'},
  {chamber:'house',state:'AZ',district:1,kind:'running',name:'Amish Shah',date:'2027-03-01',source:'W',url:'https://w.test/'},
  {chamber:'senate',state:'AZ',district:null,kind:'running',name:'Mark Kelly',date:'2027-02-01',source:'Y',url:'https://y.test/'},
  {chamber:'senate',state:'AZ',district:null,kind:'challenger',name:'Rick Doe',party:'R',date:'2027-02-02',source:'V',url:'https://v.test/'}]});

test('hover lays out the race by party: incumbent with (Retiring) or (Up for re-election), then challengers', () => {
  const ny=senatePanel(m,'NY',allIds);
  assert.match(ny,/New York Senate Race/);
  assert.match(ny,/<div class="cg-party inc"><h4><span class="cg-dot D"><\/span>Democrat:<\/h4>[\s\S]*Charles E\. Schumer<\/a>[\s\S]*\(Retiring\)[\s\S]*Dec\. 6, 2026[\s\S]*New Challengers\/Nominees:[\s\S]*Ocasio-Cortez[\s\S]*Republican:<\/h4>/);
  assert.match(ny,/<div class="cg-party"><h4><span class="cg-dot R"><\/span>Republican:<\/h4><ul class="cg-ul"><li class="cg-na">\(Not Yet Announced\)/);
  assert.match(ny,/Other:<\/h4><ul class="cg-ul"><li class="cg-na">\(Not Yet Announced\)/);
  const az=senatePanel(m,'AZ',allIds);assert.match(az,/Mark Kelly<\/a>[\s\S]*\(Up for re-election\)/);assert.match(az,/href="#kelly"/);
  assert.equal((az.match(/Not Yet Announced/g)||[]).length,2);
  const ca7=housePanel(T,'CA',allIds,'CA-7');
  assert.match(ca7,/CA-7 House Race/);assert.match(ca7,/Doris (O\. )?Matsui<\/a>[\s\S]*\(Retiring\)/,"her name as the House seats file has it, with or without the middle initial");
  assert.match(ca7,/Republican:<\/h4><div class="cg-newh">New Challengers\/Nominees:<\/div>[\s\S]*Jane Roe/);
  assert.doesNotMatch(ca7,/CA-1|Mike McGuire/,'a district panel shows only that seat');
  assert.match(housePanel(T,'AZ',allIds,'AZ-1'),/\(Up for re-election\)/);
});

test('unknown is not none: no announcements read "(Not Yet Announced)", and no profile reads Waiting', () => {
  assert.match(senatePanel(m,'TX',allIds),/No Senate election here in 2028/);
  const oh=senatePanel(m,'OH',allIds);assert.match(oh,/Sherrod Brown/);assert.match(oh,/Waiting/);assert.doesNotMatch(oh,/href="#brown/);
  assert.match(oh,/special election/);
  const pend=Object.keys(seats.seats).find(k=>seats.seats[k].pending);
  if(pend){const p=housePanel(m,pend.split('-')[0],allIds,pend);assert.match(p,/isn't called yet/);assert.equal((p.match(/Not Yet Announced/g)||[]).length,3);}
});

test('House: all 435 seats are up; a state panel lists every seat', () => {
  const all=Object.values(m.house).flat();assert.equal(all.length,435);
  assert.deepEqual(m.house.CA.slice(0,3).map(x=>x.seat),['CA-1','CA-2','CA-3'],'districts in number order');
  assert.equal(seatLabel('AK-0'),'AK at large');
  const ca=housePanel(T,'CA',allIds);assert.equal((ca.match(/<li data-seat=/g)||[]).length,52);assert.match(ca,/1 retiring/);
  assert.match(summary(m,'house'),/All 435 House seats<\/b> are up in 2028/);
  assert.match(summary(m,'senate'),/34 Senate seats<\/b> are up in 2028: 16 held by Democrats, 18 by Republicans\. 1 of them retiring/);
  assert.match(summary(T,'house'),/1 retiring/);
});

test('map colors: incumbent party, darker when retiring, gray only where there is no 2028 election', () => {
  assert.equal(stateFill(m,'senate','AZ'),'var(--cg-D)');assert.equal(stateFill(m,'senate','NY'),'var(--cg-D-ret)','Schumer is retiring');assert.equal(stateFill(m,'senate','AK'),'var(--cg-R)');
  assert.equal(stateFill(m,'senate','TX'),'var(--cg-none)','no Senate race is gray');
  const r=congressModel(senate,seats,{seats:[{chamber:'senate',state:'AK',kind:'retiring',name:'Lisa Murkowski',date:'2027-01-01',source:'S',url:'https://s.test/'}]});
  assert.equal(stateFill(r,'senate','AK'),'var(--cg-R-ret)');
  assert.equal(seatFill(T,'CA-7'),'var(--cg-D-ret)');assert.equal(seatFill(T,'AZ-1'),'var(--cg-D)');
  const pend=Object.keys(seats.seats).find(k=>seats.seats[k].pending);if(pend)assert.equal(seatFill(m,pend),'var(--cg-tbd)');
  assert.equal(seatFill(m,'NOPE-1'),'var(--cg-tbd)');
  for(const [k,v] of Object.entries(seats.seats))if(!v.pending)assert.equal(seatFill(m,k),`var(--cg-${v.party==='D'||v.party==='R'?v.party:'I'})`,k);
});

test('page: switch, both chambers, escaping, and districts only when the shapes are there', () => {
  const h=congressHTML(withDistricts(m,null),geo,'senate',allIds);
  assert.match(h,/href="#race-2028"[^>]*>Presidential races/);assert.match(h,/class="on" aria-current="page">Congressional races/);
  assert.equal((h.match(/<path data-st=/g)||[]).length,51);assert.doesNotMatch(h,/cg-dists/);
  assert.match(h,/Gray means no election there in 2028/);
  const dist={districts:{'AZ-1':{d:'M1,1L2,2L1,2Z'}},redrawn:{FL:'Florida enacted a new map on May 4, 2026'},redrawnSource:'https://ballotpedia.org/x'};
  const md=withDistricts(m,dist);const hd=congressHTML(md,geo,'house',allIds,dist);
  assert.match(hd,/<path data-seat="AZ-1" data-st="AZ"/);assert.match(hd,/has-dists/);assert.match(hd,/Republican incumbent retiring/);assert.match(hd,/2026 race not called yet/);
  assert.match(housePanel(md,'FL',allIds,'FL-1'),/District lines may be out of date: Florida enacted/);
  const evil=congressModel({senators:[{class:3,nextElection:2028,state:'AZ',name:'<img src=x onerror=1>',party:'D',id:'x"y',since:'2020'}]},{seats:{}},{seats:[{chamber:'senate',state:'AZ',kind:'challenger',name:'<b>x</b>',party:'R',date:'2027-01-01',source:'<i>',url:'https://e.test/"'}]});
  const p=senatePanel(evil,'AZ',new Set(['x"y']));assert.doesNotMatch(p,/<img|<b>x|<i>/);assert.doesNotMatch(p,/href="#x"y"/);
  assert.match(congressHTML(null,geo),/Waiting: the seat data or the map didn't load/);
});

test('district shapes: the projection matches the state map, and seats key the way house-seats.json does', () => {
  const first=geo.states.CO.d.match(/^M([\d.]+),([\d.]+)/);assert.ok(first);
  const [x,y]=project('CO',-105.5,39);assert.ok(x>300&&x<480&&y>200&&y<330,'Colorado lands where the state map draws it');
  const [ax,ay]=project('AK',-150,64);assert.ok(ax<300&&ay>450,'Alaska is moved under the West');
  assert.equal(seatKey('06','07'),'CA-7');assert.equal(seatKey('02','00'),'AK-0');assert.equal(seatKey('11','98'),null,'DC delegate left out');assert.equal(seatKey('09','ZZ'),null,'water areas left out');
  assert.equal(Object.keys(FIPS).length,50);
  const sq=(lon,lat,s)=>({type:'Polygon',coordinates:[[[lon,lat],[lon+s,lat],[lon+s,lat+s],[lon,lat+s],[lon,lat]]]});
  const {districts,skipped}=buildDistricts([{properties:{STATE:'08',CD120:'01'},geometry:sq(-105,39.6,.2)},{properties:{STATE:'36',CD120:'12'},geometry:sq(-73.99,40.75,.004)},{properties:{STATE:'11',CD120:'98'},geometry:sq(-77,38.9,.1)}]);
  assert.deepEqual(Object.keys(districts),['CO-1','NY-12']);assert.deepEqual(skipped,['11-98']);
  assert.ok(districts['NY-12'].d.startsWith('M'),'a district too small for the simplifier is still drawn');
  assert.equal(toPath('CO',sq(-105,39,.00001)),'','a speck is dropped');
  for(const st of Object.keys(REDRAWN))assert.ok(Object.values(FIPS).includes(st));
});

test('readLayer pages through TIGERweb and stops on an error', async () => {
  const pages=[Array.from({length:100},()=>({})),[{}]];let n=0;
  const got=await readLayer({fetchImpl:async u=>{assert.match(u,/outSR=4326/);return {ok:true,json:async()=>({features:pages[n++]})};}});
  assert.equal(got.length,101);
  await assert.rejects(readLayer({fetchImpl:async()=>({ok:false,status:403})}),/403/);
  await assert.rejects(readLayer({fetchImpl:async()=>({ok:true,json:async()=>({error:{code:400}})})}),/TIGERweb/);
});
