import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {makeOrgs,GROUP_ABOUT,employerAbout,tipSpan} from '../public/orgs.js';
const data=JSON.parse(await fs.readFile(new URL('../public/research.json',import.meta.url),'utf8'));
const orgs=makeOrgs(data);

test('every group whose positions are collected has a description',()=>{
  for(const g of data.groupPos)assert.ok(GROUP_ABOUT[g.key],g.key);
  assert.equal(orgs.about(data.groupPos[0].org),orgs.group(data.groupPos[0].key));
  assert.match(orgs.group(data.groupPos[0].key),/\n• Who: /);
});
test('outside spenders: the researched note first, then what kind of committee it is',()=>{
  const noted=data.ie.cm.find(c=>c[3]&&c[2]==='super_pac');
  const a=orgs.spender(noted);assert.ok(a.includes(noted[3].split(/(?<=[.!?])\s/)[0].replace(/\.$/,'')));assert.match(a,/Super PAC/);
  const party=data.ie.cm.find(c=>c[2]==='party');assert.match(orgs.spender(party),/Party committee/);
  assert.match(orgs.about('Nrsc'),/Republican Party's committee for Senate races/);
});
test('PACs: built from the assigned sector and stated orientation; employers say they are employees\' giving',()=>{
  const i=Object.keys(data.pacOrient).map(Number).find(n=>data.members.some(s=>s.pac.rows.some(r=>r[0]===n)));
  assert.match(orgs.pac(i),new RegExp(`orientation: ${data.pacOrient[i].replace(/[()]/g,'\\$&')}`));
  const labor=data.members.flatMap(s=>s.pac.rows).find(r=>r[2]==='labor');
  assert.match(orgs.pac(labor[0]),/Who: PAC of a labor union or employee association/);
  assert.equal(orgs.about('Anything Inc','employer'),employerAbout('Anything Inc'));
  assert.equal(orgs.about('A name found nowhere'),null,'no description is made up for an unknown name');
});

test('hover cards: a header line, then titled bullets; a trade is named only when the PAC\'s name says it',()=>{
  const lean={groupLean:{cycles:['2022','2024','2026'],groups:{},ratings:{}},pacLean:{cycles:['2022','2024','2026'],pacs:{}}};
  const idx=n=>data.pacNames.findIndex(x=>x.startsWith(n));
  const fire=idx('International Association of Firefighters'),id=data.pacIds[fire];
  lean.pacLean.pacs[id]={R:100000,D:400000,lean:'democrat',rShare:20};
  const o=makeOrgs(data,lean),c=o.pac(fire);
  assert.match(c,/^\n\[PAC\]\n\(Mainly gives to Democrats: 80% of \$500K, 2022–2026\)\n• Who: PAC of a labor union or employee association for firefighters\n/);
  assert.match(c,/• Type: Labor union PAC · registered lobbyist PAC · Firefighters\n?$/);
  // A PAC not in the lean file says "not read yet", never a side; too few gifts says so; no gifts says none.
  assert.match(makeOrgs(data,{pacLean:{pacs:{}}}).pac(fire),/^\n\[PAC\]\n\(Who they back: not read yet\)/);
  lean.pacLean.pacs[id]={R:300,D:200,lean:null,rShare:60};assert.match(o.pac(fire),/Too few gifts to say: \$500/);
  lean.pacLean.pacs[id]={R:0,D:0,lean:null,rShare:null};assert.match(o.pac(fire),/No gifts to candidates found/);
  assert.match(orgs.about('Anything Inc','employer'),/^\n\[Employer of individual donors\]\n• Who: Employer named by individual donors[^\n]*\n• Type: Not read yet$/);
  assert.match(orgs.about('Google','employer'),/• Type: Technology$/);
  assert.match(orgs.about('Kirkland and Ellis','employer'),/• Type: Law firm$/);
  assert.match(orgs.about('National Diaper Bank Network','employer'),/• Type: Not read yet$/);
  
  // Every PAC card has exactly two bullets, every rating card one; nothing read says so.
  const bullets=t=>(t.match(/^• /gm)||[]).length;
  for(let i=0;i<data.pacNames.length;i+=37)assert.equal(bullets(orgs.pac(i)),2,data.pacNames[i]);
  for(const g of data.groupPos)assert.equal(bullets(orgs.rating(g.key)),1,g.key);
  assert.match(orgs.pac(data.pacNames.length-1),/• Type: /);
});
test('Heritage Action\'s card uses the owner\'s wording',()=>{
  assert.match(orgs.rating('heritage'),/• Who: Conservative advocacy group, the lobbying arm of the Heritage Foundation$/);
});

test('a name the caller knows is a PAC or spender always gets the same card; an unknown plain name still gets none',()=>{
  const c=orgs.about('Nowhere Votes Fund','pac',true);
  assert.match(c,/^\n\[PAC\]\n\(Who they back: not read yet\)\n• Who: Not read yet\n• Type: Not read yet$/);
  assert.equal(orgs.about('Nowhere Votes Fund','pac'),null);
  assert.equal(orgs.about('Nowhere Votes Fund',undefined,true),null);
  const h=tipSpan((n,k)=>orgs.about(n,k,true),'A & B <PAC>','pac');
  assert.match(h,/^<span class="org" data-tip-name="A &amp; B &lt;PAC&gt;" data-tip="A &amp; B &lt;PAC&gt;: \n/);
  assert.equal(tipSpan(()=>null,'A <b>'),'A &lt;b&gt;');
});

test('the lean line draws as a bar only when it has a split',async()=>{
  const {leanBar}=await import('../public/charts.js').catch(()=>({}));
  if(!leanBar)return;
  assert.deepEqual(leanBar('(Mainly gives to Democrats: 80.4% of $5.0M, 2022–2026)'),{r:19.6,d:80.4,total:'$5.0M',span:'2022–2026'});
  assert.deepEqual(leanBar('(Both parties: 54.1% Republican, 45.9% Democratic, of $2.3M, 2022–2026)'),{r:54.1,d:45.9,total:'$2.3M',span:'2022–2026'});
  for(const t of ['(Who they back: not read yet)','(No gifts to candidates found, 2022–2026)','(Too few gifts to say: $500, 2022–2026)','(Bipartisan: see the note below)'])assert.equal(leanBar(t),null,t);
});

test('a union PAC names who it represents when its name says so; a credit union filed as labor does not become a union',()=>{
  const who=n=>{const i=data.pacNames.findIndex(x=>x.startsWith(n));assert.ok(i>=0,n);return orgs.pac(i);};
  assert.match(who('Amalgamated Transit Union'),/Who: PAC of a labor union or employee association for transit and transport workers/);
  assert.match(who('American Federation of Government Employees PAC'),/for federal government employees/);
  assert.match(who('Brotherhood of Locomotive Engineers'),/for railroad workers/);
  assert.match(who('America\'s Credit Unions PAC'),/Who: Political action committee; sponsor and sector not identified/);
});

test('an employer that files with the SEC takes its SEC industry; a name list entry still wins',async()=>{
  const {setEmployerIndustries,employerIndustry}=await import('../public/employer-type.js');
  const {labelOfSic,matchSec}=await import('../scripts/employer-industries.mjs');
  setEmployerIndustries({names:{'KROGER':{label:'Retail: Grocery Stores'}}});
  assert.deepEqual(employerIndustry('Kroger Co'),{label:'Retail: Grocery Stores',source:'SEC filing code'});
  assert.equal(employerIndustry('Google').source,'name list');
  const {pacIndustry}=await import('../public/orgs.js');
  assert.equal(pacIndustry('National Rural Letter Carriers Assoc PAC','labor'),'Rural letter carriers'.replace('Rural letter carriers','Rural letter carriers'));
  assert.equal(pacIndustry('X PAC','finance'),'Finance');assert.equal(pacIndustry('X PAC','ideo'),null);assert.equal(pacIndustry('X PAC','labor'),null);
  setEmployerIndustries(null);
  assert.equal(employerIndustry('Kroger Co'),null);
  assert.equal(labelOfSic('7372','Services-Prepackaged Software'),'Technology');
  assert.equal(labelOfSic('4953','Refuse Systems'),'Waste and environmental services');
  assert.equal(labelOfSic('5411','Retail-Grocery Stores'),'Retail: Grocery Stores');
  const rows=[{name:'Apollo Inc.',cik:1},{name:'Apollo Corp',cik:2},{name:'Kroger Co',cik:3}];
  const m=matchSec(['Apollo','Kroger','Kroger Fan Club'],rows);
  assert.equal(m.has('APOLLO'),false,'two companies share the name: not matched');
  assert.equal(m.get('KROGER'),3);assert.equal(m.has('KROGER FAN CLUB'),false,'no looser match');
});
