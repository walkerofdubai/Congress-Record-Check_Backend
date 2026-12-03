// Which groups took a side on each state bill on our legislators' records, from the state's own public records (since
// Dec. 2, 2026), for Working Families First's state bills (scripts/build-state-pvp.mjs). No group's own scorecard is
// used: those need the group's permission. Only states that publish who was for and against a bill can be read:
//   Iowa: every registered lobbyist declares For, Against or Undecided on each bill, with their client
//         (legis.iowa.gov, Lobbyist Declarations), read the way the page's own "Click to load all declarations" asks
//         for them (the page itself shows only the first 50), one request a bill.
//   Maryland: everyone who signed up to testify on a bill at its committee hearings, with their organization and
//         position (FAV for, UNF against; FWA, for it with amendments, and INFO are left out), from the General
//         Assembly's Committee Testimony and Witness Signup page (mgaleg.maryland.gov), one page a bill and session.
//   npm run state:positions -- --state IA    (or MD; about a second a bill; pages read before are kept in .local/state-positions/)
// Writes data/state-positions/<ST>.json: {about, built, source, bills: {bill key: [[group, 'for'|'against', date]]}}, each
// group once a bill (its latest declaration), Undecided left out.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {plainNumber} from './export-state-records.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const ENT={'&amp;':'&','&#39;':"'",'&rsquo;':"'",'&#8217;':"'",'&quot;':'"','&nbsp;':' '};
const text=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/&[#a-z0-9]+;/gi,m=>ENT[m]??' ').replace(/\s+/g,' ').trim();
// Iowa's General Assembly for a session year: the 91st sat in 2025–26, the 90th in 2023–24, and so on.
export const iowaGA=year=>91+Math.floor((Number(year)-2025)/2);
// One Iowa declarations page as [[group, 'for'|'against', date]], each group once (its latest declaration).
export function iowaDeclarations(html){
  const by=new Map();
  for(const row of String(html||'').split(/<tr class="decRow">/).slice(1)){
    const td=[...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m=>text(m[1]));if(td.length<6)continue;
    const [,,,decl,client,when]=td,side=/^for$/i.test(decl)?'for':/^against$/i.test(decl)?'against':null;if(!side||!client)continue;
    const m=/(\d{2})\/(\d{2})\/(\d{4})/.exec(when),date=m?`${m[3]}-${m[1]}-${m[2]}`:null;
    const was=by.get(client);if(!was||String(date)>String(was[2]))by.set(client,[client,side,date]);
  }
  return [...by.values()].sort((a,b)=>a[0].localeCompare(b[0]));
}
// One Maryland witness page as [[group, 'for'|'against', null]]: organizations only (a person signing up for themselves
// isn't a group), each once; an organization that was for it at one hearing and against it at another is left out.
export function mdWitnesses(html){
  const t=/<table id="legislationTestimony"[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/.exec(String(html||''));if(!t)return [];
  const by=new Map();
  for(const row of t[1].split(/<tr>/).slice(1)){
    const td=[...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m=>text(m[1]));if(td.length<3)continue;
    const org=td[1],side=td[2]==='FAV'?'for':td[2]==='UNF'?'against':null;if(!org||!side)continue;
    const was=by.get(org);by.set(org,was&&was!==side?'mixed':side);
  }
  return [...by].filter(([,v])=>v!=='mixed').map(([g,v])=>[g,v,null]).sort((a,b)=>a[0].localeCompare(b[0]));
}
const mdBill=id=>{const m=/^([A-Z]+)\s*0*(\d+)$/.exec(String(id||'').toUpperCase().replace(/\s+/g,' ').trim());return m?`${m[1]}${m[2].padStart(4,'0')}`:null;};
const READERS={MD:{
  url:b=>`https://mgaleg.maryland.gov/mgawebsite/Legislation/WitnessSignup/${mdBill(b.identifier)}?ys=${b.year}RS`,
  parse:mdWitnesses,source:'Maryland General Assembly, Committee Testimony and Witness Signup (mgaleg.maryland.gov)'},
IA:{
  url:()=>'https://www.legis.iowa.gov/lobbyist/reports/declarations?action=search',
  body:b=>new URLSearchParams({ga:String(iowaGA(b.year)),date:'',personID:'',clientID:'',ba:plainNumber(b.identifier),index:'1',loadAll:'true'}),
  parse:iowaDeclarations,source:'Iowa Legislature, Lobbyist Declarations (legis.iowa.gov)'}};

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:null;},state=String(arg('--state')||'').toUpperCase(),R=READERS[state];
  if(!R){console.log(`Which state? --state ${Object.keys(READERS).join('|')} (only states that publish who was for and against each bill).`);process.exit(1);}
  const dir=path.join(root,'data','state-records'),bills=new Map();
  for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')))for(const b of JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')).bills||[])
    if(b.state===state&&b.year&&!bills.has(b.key))bills.set(b.key,b);
  const cache=path.join(root,'.local','state-positions',state),out=path.join(root,'data','state-positions',`${state}.json`);fs.mkdirSync(cache,{recursive:true});
  const before=fs.existsSync(out)?JSON.parse(fs.readFileSync(out,'utf8')).bills||{}:{},result={};let read=0,kept=0,failed=0;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  for(const [key,b] of [...bills].sort()){
    const file=path.join(cache,`${key}.html`);let html=fs.existsSync(file)?fs.readFileSync(file,'utf8'):null;
    if(!html){try{const r=await fetch(R.url(b),{method:R.body?'POST':'GET',body:R.body?R.body(b):undefined,headers:{'user-agent':'public-ledger-research',...(R.body?{'content-type':'application/x-www-form-urlencoded; charset=UTF-8','x-requested-with':'XMLHttpRequest'}:{})},signal:AbortSignal.timeout(30000)});
        if(!r.ok)throw new Error(`HTTP ${r.status}`);html=await r.text();fs.writeFileSync(file,html);read++;await sleep(1000);}
      catch(e){failed++;if(before[key])result[key]=before[key];continue;}}
    else kept++;
    const list=R.parse(html);if(list.length)result[key]=list;
  }
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,JSON.stringify({about:`Which groups were for and against each ${state} bill on the records of the legislators profiled here, from the state's own public records; each group once a bill (its latest), Undecided left out. Written by npm run state:positions (scripts/collect-state-positions.mjs); scored by npm run state:pvp.`,
    built:new Date().toISOString().slice(0,10),source:R.source,bills:result},null,1)+'\n');
  console.log(`Wrote data/state-positions/${state}.json: ${Object.keys(result).length} of ${bills.size} bills with groups on record (${read} pages read, ${kept} kept from before${failed?`, ${failed} failed`:''}).`);
}
