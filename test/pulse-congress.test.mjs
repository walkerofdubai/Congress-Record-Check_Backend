import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {compactRow,mergeEntries,otherPerson,pickOfficial,pulseGet,why,oneLine} from '../scripts/pulse-congress.mjs';
import {statementsOf,topIssues,hashWords,linkKey} from '../scripts/top-issues.mjs';
import {wordsKey,rowsOf,nextOf,totalOf,officialOf,sameName} from '../scripts/pulse.mjs';

const TAX='We must cut taxes for working families. The tax code punishes small business owners. Tax relief helps every family budget.';
test('a Pulse row is saved as issue counts with no words: press releases and newsletters only, nothing dated after today',()=>{
  const e=compactRow({source:'statements',date:'2026-03-01',url:'https://x.house.gov/a',text:TAX},{today:'2026-12-08'});
  assert.equal(e[0],'2026-03-01');assert.equal(e[2],'press');assert.equal(e[3],hashWords(wordsKey(TAX)));
  assert.equal(e[4][0][0],'economic');assert.ok(e[5].includes('Taxes'));assert.ok(!JSON.stringify(e).includes('punishes'),'no words saved');
  assert.equal(compactRow({source:'newsletters',date:'2026-03-01',text:TAX},{today:'2026-12-08'})[2],'newsletter');
  for(const source of ['floor','tweets','posts'])assert.equal(compactRow({source,date:'2026-03-01',text:TAX},{today:'2026-12-08'}),null,source);
  assert.equal(compactRow({source:'statements',date:'2027-07-30',text:TAX},{today:'2026-12-08'}),null,'future-dated');
  assert.equal(compactRow({source:'statements',date:'2024-12-01',text:TAX},{today:'2026-12-08'}),null,'before the start');
  assert.equal(compactRow({source:'statements',date:'2026-03-01',text:'Happy holidays to everyone in our district this year from our office.'},{today:'2026-12-08'}),null,'no main issue');
});
test('merging runs: each link once (http/www/slash ignored), newest first',()=>{
  const m=mergeEntries([['2026-01-01','https://www.x.gov/a/','press','h1',[],[]]],[['2026-02-01','http://x.gov/a','press','h1',[],[]],['2026-03-01','https://x.gov/b','press','h2',[],[]]]);
  assert.deepEqual(m.map(e=>e[0]),['2026-03-01','2026-02-01']);
  assert.equal(linkKey('HTTPS://www.X.gov/a/#top'),'x.gov/a');
});
test('finding the person: bioguide first; by name only when exactly one passes the guards',()=>{
  const by=new Map([['S001195',{id:'S001195',name:'Jason Smith',state:'MO'}]]);
  assert.equal(pickOfficial({id:'jsmith',name:'Jason Smith',state:'MO',bioguide:'S001195'},by).match,'bioguide');
  const hits=[{id:'S001172',name:'Adrian Smith',state:'NE',level:'federal'}];
  assert.equal(pickOfficial({id:'x',name:'Jason Smith',state:'NE',kind:'member-elect'},new Map(),hits).o,null,'another first name');
  const two=[{id:'a',name:'Mike Collins',state:'GA',level:'federal'},{id:'b',name:'Michael Collins',state:'GA',level:'state'}];
  assert.equal(pickOfficial({id:'c',name:'Mike Collins',state:'GA',kind:'member-elect'},new Map(),two).match,'ambiguous');
  assert.equal(pickOfficial({id:'c',name:'Mike Collins',state:'GA',kind:'senator'},new Map(),two).match,'name (federal)');
  assert.equal(otherPerson({person:'A000370'},{id:'A000370'},{name:'Alma Adams'}),false);
  assert.equal(otherPerson({person:'B000490'},{id:'A000370'},{name:'Alma Adams'}),true);
});
test('the Top 3 counts Pulse statements beside the site\'s own, once each (same link or same words)',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'ti-'));
  for(const d of ['data/collected-statements','data/pulse-statements'])fs.mkdirSync(path.join(root,d),{recursive:true});
  fs.writeFileSync(path.join(root,'data/collected-statements/rep.json'),JSON.stringify({statements:[{source:'press',date:'2026-02-01',url:'https://rep.house.gov/news/1',sentences:[TAX]}]}));
  const pulse=[compactRow({source:'statements',date:'2026-02-01',url:'http://www.rep.house.gov/news/1/',text:TAX+' Extra.'},{today:'2026-12-08'}),
    compactRow({source:'statements',date:'2026-02-02',url:'https://rep.house.gov/news/2',text:TAX},{today:'2026-12-08'}),
    ...Array.from({length:14},(_,i)=>compactRow({source:'newsletters',date:'2026-03-01',url:`https://rep.house.gov/nl/${i}`,text:`Medicaid keeps rural hospitals open, letter ${i}. Medicaid cuts would close clinics.`},{today:'2026-12-08'}))];
  fs.writeFileSync(path.join(root,'data/pulse-statements/rep.json'),JSON.stringify({statements:pulse}));
  const st=statementsOf('rep',{root});
  assert.equal(st.length,15,'the same link and the same words count once');
  const r=topIssues(st);assert.equal(r.n,15);assert.ok(r.enough);
  assert.deepEqual(r.top,[['healthcare',14]]);assert.deepEqual(r.src,{press:1,newsletter:14});
  assert.deepEqual(r.subs.healthcare.find(x=>x[0]==='Medicaid'),['Medicaid',14],'subtopics from the saved names');
});
test('reads Pulse responses and officials',()=>{
  assert.equal(rowsOf({data:[1,2]}).length,2);assert.deepEqual(rowsOf({}),[]);
  assert.equal(nextOf({next_cursor:'abc'}),'abc');assert.equal(nextOf({data:[]}),null);
  assert.equal(totalOf({meta:{total:12}}),12);
  assert.equal(officialOf({id:'A000370',name:'Alma Adams',level:'federal'}).bioguide,'A000370');
  assert.equal(officialOf({id:'x-1',first_name:'Pat',last_name:'Doe',state:'md'}).name,'Pat Doe');
});
test('a namesake is not them: same last name and a first name or a form of it, same state',()=>{
  const p={name:'Jason Smith',state:'MO'};
  assert.equal(sameName(p,{name:'Jason Smith',state:'MO'}),true);
  assert.equal(sameName(p,{name:'Adrian Smith',state:'NE'}),false);
  assert.equal(sameName(p,{name:'Jason Smith',state:'NE'}),false);
  assert.equal(sameName({name:'Mike Collins',state:'GA'},{name:'Michael Collins',state:'GA'}),true);
  assert.equal(sameName({name:'Mike Collins',state:'GA'},{name:'Susan Collins',state:'GA'}),false);
});
test('a dropped connection or an error page is one readable line, not a crash or a lone "}"',async()=>{
  const err=Object.assign(new TypeError('fetch failed'),{cause:Object.assign(new Error('getaddrinfo ENOTFOUND api.americaspoliticalpulse.com'),{code:'ENOTFOUND'})});
  assert.equal(why(err),'fetch failed (getaddrinfo ENOTFOUND api.americaspoliticalpulse.com)');
  assert.equal(why('x'),'x');
  assert.equal(oneLine('{\n  "error": "boom"\n}'),'{ "error": "boom" }');
  assert.equal(oneLine('<html><body><h1>502 Bad Gateway</h1></body></html>'),'502 Bad Gateway');
  let calls=0;const quiet=console.log;console.log=()=>{};
  try{
    const r=await pulseGet('/usage','k',{fetchFn:async()=>{calls++;throw err;},wait:async()=>{}});
    assert.equal(calls,4,'tried 4 times');assert.equal(r.json,null);assert.match(r.error,/no answer after 4 tries: fetch failed \(getaddrinfo ENOTFOUND/);
    calls=0;const ok=await pulseGet('/usage','k',{fetchFn:async()=>{calls++;if(calls<2)throw err;return new Response('{"data":[1]}',{status:200});},wait:async()=>{}});
    assert.deepEqual(ok.json,{data:[1]});assert.equal(ok.error,null,'a second try that works is fine');
    const bad=await pulseGet('/x','k',{fetchFn:async()=>new Response('{\n  "error": "boom"\n}',{status:500}),wait:async()=>{}});
    assert.equal(bad.status,500);assert.equal(bad.error,'{ "error": "boom" }');
  }finally{console.log=quiet;}
});
