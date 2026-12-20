import {withRemovedResearch} from './fixtures/with-removed.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {topDonors,topDonorsCard} from '../public/top-donors.js';
import {pacTypeOf} from '../public/pac-types.js';

const research=withRemovedResearch(JSON.parse(fs.readFileSync(new URL('../public/research.json',import.meta.url),'utf8')));
const people=[...research.members,...research.cands];
const opts=s=>({bundled:research.bundled?.people?.[s.id],groups:{...Object.fromEntries((research.groupPos||[]).map(g=>[g.key,g.org])),...(research.bundled?.names||{})},conduits:research.bundled?.conduits||{},categories:research.categories||{},pacNames:research.pacNames,pacType:i=>pacTypeOf(research,i)});
const by=id=>people.find(p=>p.id===id);

test('Hickenlooper: AIPAC counts once, its passed-on gifts plus its own PAC check, and ranks first',()=>{
  const r=topDonors(by('hickenlooper'),opts(by('hickenlooper')));
  const first=r.tiers[0].list[0];
  assert.match(first.name,/AIPAC/);
  assert.ok(Math.abs(first.a-319743.52)<0.01,String(first.a));
  assert.match(first.parts,/233 gifts/);assert.match(first.parts,/\$10,000 PAC check/);
  // its own PAC line is not listed again as a second donor
  assert.equal(r.tiers.flatMap(t=>t.list).filter(d=>/AIPAC/i.test(d.name)).length,1);
});

test('a tie takes one place and lists its names; places are in order of amount',()=>{
  const s=by('ossoff'),r=topDonors(s,opts(s));
  assert.equal(r.tiers.length,3);
  assert.ok(r.tiers.every((t,i,a)=>!i||a[i-1].a>t.a),'strictly falling');
  const tie=r.tiers.find(t=>t.list.length>1);assert.ok(tie,'Ossoff has PACs tied at the limit');
  assert.ok(tie.list.every(d=>Math.abs(d.a-tie.a)<0.5));
  const html=topDonorsCard(s,opts(s));
  assert.match(html,new RegExp(`${tie.list.length} PACs tied`));assert.match(html,/each:/);
});

test('every profile: no NaN, at most three places, leadership committees left out, nothing listed twice',()=>{
  let n=0;
  for(const s of people){
    const r=topDonors(s,opts(s));if(!r)continue;n++;
    assert.ok(r.tiers.length<=3,s.id);
    const html=topDonorsCard(s,opts(s));
    assert.doesNotMatch(html,/NaN|undefined|Infinity/,s.id);
    const all=r.tiers.flatMap(t=>t.list);
    assert.ok(all.every(d=>d.kind!=='Leadership PACs & politician-affiliated committees'),s.id);
    assert.equal(new Set(all.map(d=>d.name)).size,all.length,`${s.id} lists a name twice`);
  }
  assert.ok(n>=30,`${n} cards`);
});

test('no campaign report: no card; no PAC lines read: says so and ranks only the groups; employers say not read yet',()=>{
  assert.equal(topDonorsCard({camp:{missing:true}},{}),'');
  const s={camp:{receipts:1000000,pac:50000},pac:{rows:[]}};
  const html=topDonorsCard(s,{bundled:{aipac:{routed:5000,n:12}},groups:{aipac:'AIPAC'},conduits:{aipac:['C1']}});
  assert.match(html,/PAC checks not read yet/);assert.match(html,/AIPAC/);assert.match(html,/by employer\): not read yet/);
  const none=topDonorsCard({camp:{receipts:1000000,pac:0},pac:{rows:[]}},{});
  assert.match(none,/No gifts from groups or PACs read yet/);
});

test('where donors work: the top 3 employers as people who work there, no-employer money apart, a partly read campaign says so',()=>{
  const s={camp:{receipts:1000000,pac:0,itemized:100000},pac:{rows:[]}};
  const e={total:60000,gifts:300,none:30000,top:[['Google',9000,40],['Emory University',5000,12],['Apple',4000,9],['Delta Air Lines',1000,5]]};
  const html=topDonorsCard(s,{employers:e,employerAsOf:'2026-12-03'});
  assert.match(html,/Where individual donors work/);
  assert.match(html,/Google[\s\S]*Emory University[\s\S]*Apple/);assert.doesNotMatch(html,/Delta Air Lines/,'only three');
  assert.match(html,/People who list it as their employer/);assert.match(html,/\$30,000 of the \$60,000 in itemized gifts named no employer/);
  assert.match(html,/Partly read.*60%/,'60% of the FEC\'s itemized total: partly read');
  const full=topDonorsCard({...s,camp:{...s.camp,itemized:65000}},{employers:e});assert.doesNotMatch(full,/Partly read/);
  assert.match(topDonorsCard(s,{}),/by employer\): not read yet/,'a campaign not in the file is not read yet, not none');
  assert.match(topDonorsCard(s,{employers:{total:0,gifts:0,none:0,top:[]}}),/no employer named/);
});

test('employers with the same total share one place, their names listed (not picked from)',()=>{
  const s={camp:{receipts:1000000,pac:0},pac:{rows:[]}};
  const e={total:100000,gifts:50,none:0,top:[['A Co',14000,2],['B Co',14000,2],['C Co',14000,2],['D Co',9000,3],['E Co',5000,1]]};
  const html=topDonorsCard(s,{employers:e});
  assert.match(html,/3 employers tied/);assert.match(html,/\$14,000 each: A Co; B Co; C Co/);assert.match(html,/D Co/);assert.match(html,/E Co/);
});

test('top donors: names carry a hover description when one is known, plain text otherwise', async()=>{
  const s={id:'x',camp:{receipts:1e6,pac:1e5,itemized:5e5},pac:{window:'2025–2026',retrieved:1,rows:[]}};
  const opts={bundled:{emily:{routed:5000,n:3,direct:0}},groups:{emily:"EMILY's List"},about:(n)=>n==="EMILY's List"?'Group that funds Democratic women.':null};
  const html=topDonorsCard(s,opts);
  assert.match(html,/class="org" data-tip-name="EMILY(&#39;|')s List" data-tip="EMILY(&#39;|')s List: Group that funds Democratic women\./);
});

// The time switch (Dec. 18, 2026): The last 5 years and Career total, from public/donor-periods.json.
const periods=JSON.parse(fs.readFileSync(new URL('../public/donor-periods.json',import.meta.url),'utf8'));
const pOpts=(s,period)=>({...opts(s),periods,period,bundledFrom:2016});

test('Booker, last 5 years: AIPAC (gifts it passed on + its check) still ranks first, NORPAC second with its passed-on gifts counted',()=>{
  const s=by('booker'),r=topDonors(s,pOpts(s,'five'));
  assert.match(r.tiers[0].list[0].name,/AIPAC/);
  assert.ok(r.tiers[0].a>697000);
  assert.equal(r.tiers[0].list.length,1);
  assert.ok(r.tiers.every((t,i,a)=>!i||a[i-1].a>t.a));
});

test('Kaptur, career: a group counts its passed-on gifts from every cycle read, not just this one',()=>{
  const s=by('kaptur'),five=topDonors(s,pOpts(s,'five')),career=topDonors(s,pOpts(s,'career'));
  const j=r=>r.tiers.flatMap(t=>t.list).find(d=>/J Street/i.test(d.name));
  // 2022 + 2024 + 2026 passed-on gifts: $45,755.87 + $73,508 + $116,118.33 (plus checks)
  assert.ok(j(five).a>235000,String(j(five)?.a));
  assert.ok(j(career).a>=j(five).a);
  assert.equal(five.tiers.flatMap(t=>t.list).filter(d=>/J Street|JSTREET/i.test(d.name)).length,1,'its own PAC line is not listed again');
});

test('a member not in the period file is unread, never an empty list',()=>{
  const s=by('booker'),r=topDonors(s,{...pOpts(s,'career'),periods:{people:{}}});
  assert.equal(r.unread,true);
  const html=topDonorsCard(s,{...pOpts(s,'career'),periods:{people:{}}});
  assert.match(html,/Not read yet/);
});

test('the card shows the switch with the periods file, and the notes are collapsed',()=>{
  const s=by('ossoff');
  const cyc=topDonorsCard(s,pOpts(s,'cycle')),five=topDonorsCard(s,pOpts(s,'five'));
  assert.match(cyc,/data-td-period="five"/);assert.match(five,/aria-pressed="true">The last 5 years/);
  assert.match(five,/<details class="st2-acc td-acc"><summary>What's counted/);
  assert.match(five,/Not read yet for the last 5 years/);
  assert.doesNotMatch(topDonorsCard(s,opts(s)),/data-td-period/,'no switch without the file');
});

test('Booker: NORPAC\'s check that was also read as a forwarded gift in the same cycle counts once',()=>{
  const s=by('booker'),five=topDonors(s,pOpts(s,'five')),career=topDonors(s,pOpts(s,'career'));
  const n=r=>r.tiers.flatMap(t=>t.list).find(d=>/NORPAC/i.test(d.name));
  assert.equal(Math.round(n(five).a),13200);
  assert.equal(Math.round(n(career).a),57227+0+0-0,'2014 check $4,827 + 2018 $39,200 + 2024 $13,200, each once, with the 2018 and 2024 forwarded readings the same payments');
});
