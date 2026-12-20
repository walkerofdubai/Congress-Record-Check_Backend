// Who served in a state (or territorial) legislature before Congress, for every member in office (since Dec. 6, 2026),
// so their profile shows a "Before Congress" state legislative record, and the monthly state job (npm run state:export)
// and the Cicada refresh know whose bills to read.
//   npm run state:service                rebuild public/state-service.json and the stateLeg / stateLegYears of the
//                                        members in data/config.json from the saved rows in data/state-service.json
//   npm run state:service -- --wikidata  first read the rows again from Wikidata ("position held", matched to each
//                                        member by Bioguide ID, never by name), then rebuild (the monthly state job)
// data/state-service.json: {about, read, rows: [{bioguide, state, chambers: "H" | "S" | "HS", from, to}]}. A member
// Wikidata lists no state post for is left out, which means "not known", never "never served". A member whose stateLeg
// came from the research or the members-elect build keeps it; one set here is marked stateLegFrom: "state-service" so
// scripts/build-ids.mjs keeps it across rebuilds.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
export const STATES={Alabama:'AL',Alaska:'AK',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE',Florida:'FL',Georgia:'GA',
  Hawaii:'HI',Idaho:'ID',Illinois:'IL',Indiana:'IN',Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',
  Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY',
  'North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',
  Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY',Guam:'GU','Puerto Rico':'PR',
  'Virgin Islands':'VI','American Samoa':'AS','Northern Mariana Islands':'MP'};
const NAME=Object.fromEntries(Object.entries(STATES).map(([n,c])=>[c,n]));
// Longest names first, so "West Virginia" is never read as "Virginia".
const BY_LENGTH=Object.entries(STATES).sort((a,b)=>b[0].length-a[0].length);
// A post's state from its Wikidata label ("member of the Alabama House of Representatives" -> AL), or null.
export function stateOfPost(label){
  const l=String(label||'');
  for(const [n,c] of BY_LENGTH)if(new RegExp(`\\b${n}\\b`).test(l)&&!(n==='Virginia'&&/West Virginia/.test(l)))return c;
  return null;
}
// Is a Wikidata post a seat in a state or territorial legislature? Not Congress, not a city council or a state office.
export function isStatePost(label){
  const l=String(label||'');
  if(/United States|U\.S\.|Congress|City Council|County|Mayor|Governor|Attorney General|Secretary of State/i.test(l))return false;
  return /House of Representatives|Senate|Senator|Assembly|House of Delegates|Legislature|General Court|state representative/i.test(l)&&!!stateOfPost(l);
}
export const chamberOfPost=label=>/Senate|Senator/i.test(label)?'S':'H';
// The rows from Wikidata's answer: one per member, every state post they held merged (state, chambers, first and last year).
// Posts in two states keep the state with the most posts (a tie: the latest).
export function rowsFromBindings(bindings){
  const by=new Map();
  for(const b of bindings||[]){
    const label=b.posLabel?.value;if(!isStatePost(label))continue;
    const bg=b.bg?.value;if(!/^[A-Z]\d{6}$/.test(bg||''))continue;
    const year=v=>Number(String(v||'').slice(0,4))||null;
    (by.get(bg)||by.set(bg,[]).get(bg)).push({state:stateOfPost(label),chamber:chamberOfPost(label),from:year(b.start?.value),to:year(b.end?.value)});
  }
  return [...by].map(([bioguide,posts])=>{
    const n={};for(const p of posts)n[p.state]=(n[p.state]||0)+1;
    const state=Object.keys(n).sort((a,b)=>n[b]-n[a]||Math.max(...posts.filter(p=>p.state===b).map(p=>p.to||p.from||0))-Math.max(...posts.filter(p=>p.state===a).map(p=>p.to||p.from||0)))[0];
    const mine=posts.filter(p=>p.state===state),years=mine.flatMap(p=>[p.from,p.to]).filter(Boolean);
    return {bioguide,state,chambers:[...new Set(mine.map(p=>p.chamber))].sort().join(''),from:years.length?Math.min(...years):null,to:years.length?Math.max(...years):null};
  }).sort((a,b)=>a.bioguide.localeCompare(b.bioguide));
}
// A legislature's chamber names. Nebraska has one chamber; several states call the lower one an Assembly or House of Delegates.
const LOWER={CA:'California State Assembly',NY:'New York State Assembly',WI:'Wisconsin State Assembly',NV:'Nevada Assembly',NJ:'New Jersey General Assembly',
  MD:'Maryland House of Delegates',VA:'Virginia House of Delegates',WV:'West Virginia House of Delegates'};
export function chamberNames(state,chambers){
  if(state==='NE')return ['Nebraska Legislature'];
  if(state==='GU')return ['Legislature of Guam'];
  const n=NAME[state]||state,out=[];
  if(String(chambers).includes('H'))out.push(LOWER[state]||`${n} House of Representatives`);
  if(String(chambers).includes('S'))out.push(`${n} Senate`);
  return out;
}
export const sourceUrl=bioguide=>`https://www.wikidata.org/w/index.php?search=${encodeURIComponent(`haswbstatement:P1157=${bioguide}`)}`;
// The site's file: one entry per member in office the rows name, keyed by profile id.
export function buildService(rows,people,read){
  const byBg=new Map(people.filter(p=>p.inOffice&&p.bioguide).map(p=>[p.bioguide,p])),out={};
  for(const r of rows){const p=byBg.get(r.bioguide);if(!p)continue;
    out[p.id]={bioguide:r.bioguide,state:r.state,chambers:chamberNames(r.state,r.chambers),from:r.from||null,to:r.to||null,src:{t:'Wikidata (position held)',u:sourceUrl(r.bioguide)}};}
  return {about:'State or territorial legislature service of the members in office, from Wikidata\'s "position held" matched by Bioguide ID (scripts/state-service.mjs). A member not listed is not known to have served, not known not to have.',
    read,people:Object.fromEntries(Object.entries(out).sort(([a],[b])=>a.localeCompare(b)))};
}
// data/config.json's stateLeg (the legislature's state) and stateLegYears for the members the rows name, unless the
// research or the members-elect build already gave them. Returns how many changed.
export function applyToConfig(config,service){
  let n=0;
  for(const p of config.people){const s=service.people[p.id];
    if(p.stateLegFrom==='state-service'&&!s){delete p.stateLegFrom;p.stateLeg=null;p.stateLegYears=null;n++;continue;}
    if(!s||(p.stateLeg&&p.stateLegFrom!=='state-service'))continue;
    const years=s.from&&s.to?[s.from,s.to]:null;
    if(p.stateLeg!==s.state||JSON.stringify(p.stateLegYears)!==JSON.stringify(years)||p.stateLegFrom!=='state-service'){p.stateLeg=s.state;p.stateLegYears=years;p.stateLegFrom='state-service';n++;}
  }
  return n;
}
// The members whose state record is shown on the profile only (stateLegFrom: "state-service"): counting a sitting
// member's state bills in Ideology or Working Families First would change those scores' rules, which needs the owner's
// approval first, so npm run state:acts and npm run state:pvp leave them out.
export const profileOnly=config=>new Set((config?.people||[]).filter(p=>p.stateLegFrom==='state-service').map(p=>p.id));
// Years Wikidata gives no dates for, from the member's own Wikipedia infobox or Bioguide entry, kept in
// data/state-service-years.json: {about, years: {bioguide: {from, to, source}}}. They fill only a row with no years, so a
// date Wikidata later gives wins, and a re-read of Wikidata never loses them (since Dec. 16, 2026).
export function fillYears(rows,years){
  return rows.map(r=>{const y=years?.[r.bioguide];return y&&!r.from&&!r.to?{...r,from:y.from,to:y.to}:r;});
}
const QUERY=bgs=>`SELECT ?bg ?posLabel ?start ?end WHERE { VALUES ?bg { ${bgs.map(b=>`"${b}"`).join(' ')} } ?p wdt:P1157 ?bg. ?p p:P39 ?st. ?st ps:P39 ?pos. OPTIONAL{?st pq:P580 ?start} OPTIONAL{?st pq:P582 ?end} SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`;
async function readWikidata(bioguides){
  const bindings=[];
  for(let i=0;i<bioguides.length;i+=100){
    const r=await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(QUERY(bioguides.slice(i,i+100)))}`,{headers:{'User-Agent':'PublicLedger/1.0 (state legislature service)','Accept':'application/sparql-results+json'}});
    if(!r.ok)throw new Error(`Wikidata answered ${r.status}`);
    bindings.push(...(await r.json()).results.bindings);
  }
  return bindings;
}
async function main(){
  const args=process.argv.slice(2),read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8')),write=(f,j)=>fs.writeFileSync(path.join(root,f),JSON.stringify(j,null,1)+'\n');
  const config=read('data/config.json');
  let saved=read('data/state-service.json');
  if(args.includes('--wikidata')){
    try{
      const rows=rowsFromBindings(await readWikidata(config.people.filter(p=>p.inOffice&&p.bioguide).map(p=>p.bioguide)));
      // A short answer is a failed read, not members who stopped having served: the saved rows stay.
      if(rows.length<saved.rows.length*0.8)throw new Error(`only ${rows.length} members found (${saved.rows.length} before)`);
      saved={...saved,read:new Date().toISOString().slice(0,10),rows};write('data/state-service.json',saved);
    }catch(e){console.warn(`Wikidata not read (${e.message}); the saved rows are used.`);}
  }
  const service=buildService(fillYears(saved.rows,(()=>{try{return read('data/state-service-years.json').years;}catch{return {};}})()),config.people,saved.read);
  write('public/state-service.json',service);
  const changed=applyToConfig(config,service);fs.writeFileSync(path.join(root,'data/config.json'),JSON.stringify(config,null,2));
  const P=Object.values(service.people);
  console.log(`State legislature service: ${P.length} members in office (${P.filter(p=>p.to>=2010).length} into 2010 or later, ${P.filter(p=>p.to&&p.to<2010).length} only before, ${P.filter(p=>!p.to).length} with no years). ${changed} config entries changed.`);
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)await main();
