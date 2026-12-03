// Working Across the Aisle (Nov. 29, 2026), the part of Effectiveness about working with the other party. For each
// member of the current Congress, from the bill index (npm run bills:index, GovInfo's BILLSTATUS files, no key):
//   bills     of the bills and joint resolutions they sponsored, how many drew a cosponsor from the other party
//   crossing  of the bills and joint resolutions they cosponsored, how many the other party sponsored
// Independents count with the party they caucus with (the Democrats, this Congress). A withdrawn cosponsorship doesn't
// count. Each is compared with the typical (median) member of their chamber who has enough of them: MIN_BILLS sponsored
// bills, MIN_COSPONSORED cosponsorships. Party leaders (LEADERS: the Speaker, the floor leaders and the whips) rarely
// sponsor or cosponsor bills by custom, so they're marked and left out of the medians, and the part drops out for them.
//   npm run across:build                       the current Congress (its bill index has to be read first)
//   npm run across:build -- --congress 119     another Congress
// Writes public/across.json: {congress, built, min, medians: {H: {bills, crossing}, S: {...}}, counted: {...},
//   people: {site id (or Bioguide ID for someone not on the site): {chamber, party, sponsored, bipartisan, cosponsored,
//   crossing, bioguide, leader?}}}
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
export const COUNTED=['hr','s','hjres','sjres'],MIN_BILLS=5,MIN_COSPONSORED=10;
// The party leaders of each Congress, by Bioguide ID. Update when a new Congress elects its leaders.
export const LEADERS={119:{J000299:'Speaker of the House',S001176:'House Majority Leader',E000294:'House Majority Whip',J000294:'House Minority Leader',
  C001101:'House Minority Whip',T000250:'Senate Majority Leader',B001261:'Senate Majority Whip',S000148:'Senate Minority Leader',D000563:'Senate Minority Whip'}};
// The Congress sitting on a date: each starts January 3 of an odd year (the 119th in 2025).
export const congressOn=(d=new Date())=>{const y=d.getUTCFullYear(),early=d.getUTCMonth()===0&&d.getUTCDate()<3;return Math.floor((y-(early?1:0)-1789)/2)+1;};
export const side=p=>({D:'D',R:'R',I:'D',ID:'D'})[String(p||'').toUpperCase()]||null;
const median=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):null;};
const chamberOf=t=>/^h/.test(t)?'H':'S';

// bills: the index's lines (other types are skipped); partyOf: Bioguide ID → D/R (independents as D); leaders: Bioguide
// ID → their post. Keyed by Bioguide ID.
export function across(bills,partyOf,leaders={}){
  const P={},get=(id,ch)=>P[id]||={chamber:ch,party:partyOf(id),sponsored:0,bipartisan:0,cosponsored:0,crossing:0,...(leaders[id]?{leader:leaders[id]}:{})};
  for(const b of bills){
    if(!COUNTED.includes(b.t)||!b.sponsor?.id)continue;
    const ch=chamberOf(b.t),sp=side(b.sponsor.party)||partyOf(b.sponsor.id),co=(b.cosponsors||[]).filter(c=>c.id&&!c.out);
    const me=get(b.sponsor.id,ch);me.sponsored++;
    if(sp&&co.some(c=>{const q=partyOf(c.id);return q&&q!==sp;}))me.bipartisan++;
    for(const c of co){const x=get(c.id,ch);x.cosponsored++;if(sp&&x.party&&x.party!==sp)x.crossing++;}
  }
  const medians={},counted={};
  for(const ch of ['H','S']){
    const ppl=Object.values(P).filter(p=>p.chamber===ch&&p.party&&!p.leader);
    const bills=ppl.filter(p=>p.sponsored>=MIN_BILLS).map(p=>p.bipartisan/p.sponsored),cross=ppl.filter(p=>p.cosponsored>=MIN_COSPONSORED).map(p=>p.crossing/p.cosponsored);
    medians[ch]={bills:median(bills),crossing:median(cross)};counted[ch]={bills:bills.length,crossing:cross.length};
  }
  return {medians,counted,people:P};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const ci=process.argv.indexOf('--congress'),congress=ci>0?Number(process.argv[ci+1]):congressOn();
  const lines=t=>{const f=path.join(root,'.local/bills',`${congress}-${t}.jsonl`);return fs.existsSync(f)?fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)):[];};
  const all=['hr','s','hjres','sjres','hres','sres','hconres','sconres'].flatMap(lines);
  if(!all.length){console.log(`No bill index for the ${congress}th Congress: run npm run bills:index -- --from ${congress} --to ${congress}`);process.exit(1);}
  const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
  const R=readIf('public/research.json')||{},members=[...(readIf('public/senate.json')?.senators||[]),...(readIf('public/house.json')?.members||[])];
  // Parties: each sponsor's party on their bills (resolutions too), then the site's member lists for anyone who only cosponsored.
  const party=new Map();
  for(const b of all)if(b.sponsor?.id&&side(b.sponsor.party))party.set(b.sponsor.id,side(b.sponsor.party));
  for(const p of members)if(p.bioguide&&!party.has(p.bioguide)&&side(p.party))party.set(p.bioguide,side(p.party));
  if(!LEADERS[congress])console.log(`No party leaders listed for the ${congress}th Congress (LEADERS in scripts/build-across.mjs): nobody is left out.`);
  const r=across(all,id=>party.get(id)||null,LEADERS[congress]||{});
  // Keyed by the site's own ids (research.json, senate.json and house.json all carry each person's Bioguide ID).
  const site=new Map();
  for(const p of [...(R.members||[]),...(R.cands||[]),...(R.featured||[]),...members])if(p.id&&p.bioguide&&!site.has(p.bioguide))site.set(p.bioguide,p.id);
  r.people=Object.fromEntries(Object.entries(r.people).map(([b,p])=>[site.get(b)||b,{...p,bioguide:b}]));
  const out={congress,built:new Date().toISOString().slice(0,10),min:{bills:MIN_BILLS,cosponsored:MIN_COSPONSORED},...r};
  fs.writeFileSync(path.join(root,'public/across.json'),JSON.stringify(out)+'\n');
  const pct=v=>v==null?'—':`${(v*100).toFixed(1)}%`;
  console.log(`${Object.keys(r.people).length} members of the ${congress}th Congress. Typical share of their bills with an other-party cosponsor: House ${pct(r.medians.H.bills)}, Senate ${pct(r.medians.S.bills)}; of their cosponsorships on the other party's bills: House ${pct(r.medians.H.crossing)}, Senate ${pct(r.medians.S.crossing)}. Wrote public/across.json.`);
}
