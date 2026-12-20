// The industry of each donor employer that files with the SEC (Dec. 19, 2026): an employer's name must equal an SEC-registered
// company's name once capitals, punctuation and INC/CORP endings are ignored (nothing looser), and the industry is that
// company's own SEC industry code (SIC). Writes public/employer-industries.json. Names already read are kept, so a run only asks
// the SEC about new ones. Shown on the employer hover cards only; no score uses it.
import fs from 'node:fs';
import {normEmployer} from '../public/industries.js';
// The SEC refuses requests that don't name a contact: set SEC_CONTACT (an email) in .dev.vars. Never written into a file.
const CONTACT=process.env.SEC_CONTACT;
const UA={'User-Agent':`CivicTrace research tool ${CONTACT||''}`.trim()};
const OUT='public/employer-industries.json';

// SEC code ranges the site already has a label for; any other code shows the SEC's own wording, tidied.
const RANGES=[[7370,7379,'Technology'],[3570,3579,'Technology: chips and hardware'],[3670,3679,'Technology: chips and hardware'],
  [6020,6029,'Finance: banking'],[6140,6169,'Finance: lending'],[6200,6289,'Finance: investment firm'],[6300,6399,'Insurance'],[6500,6553,'Real estate'],[6798,6798,'Real estate'],
  [2830,2836,'Drugs and biotech'],[3841,3845,'Medical devices'],[8000,8099,'Health care'],
  [4911,4939,'Energy: utilities'],[4950,4959,'Waste and environmental services'],[1311,1389,'Energy'],[2911,2911,'Energy'],
  [3720,3729,'Defense and aerospace'],[3760,3769,'Defense and aerospace'],[3480,3489,'Defense and aerospace'],[3812,3812,'Defense and aerospace'],[3730,3731,'Defense and aerospace'],
  [4512,4581,'Airlines and travel'],[4813,4899,'Media, telecom and entertainment'],[7011,7011,'Airlines and travel']];
export const labelOfSic=(sic,desc)=>{const n=+sic;const r=RANGES.find(([a,b])=>n>=a&&n<=b);if(r)return r[2];
  return String(desc||'').replace(/^Services-\s*/,'').replace(/^Retail-\s*/,'Retail: ').replace(/,?\s*(NEC|No Diagnostic Substances)\)?$/i,'').replace(/\s+/g,' ').trim()||null;};

export const secKey=normEmployer;
export function matchSec(names,rows){
  const by=new Map();for(const r of rows){const k=secKey(r.name);if(!by.has(k))by.set(k,new Set());by.get(k).add(r.cik);}
  const out=new Map();for(const n of names){const c=by.get(secKey(n));if(c&&c.size===1)out.set(secKey(n),[...c][0]);} // two companies with the name: not matched
  return out;
}
if(process.argv[1]?.endsWith('employer-industries.mjs')){
  if(!CONTACT){console.error('Set SEC_CONTACT (your email) in .dev.vars: the SEC refuses requests that name no contact.');process.exit(1);}
  const emp=JSON.parse(fs.readFileSync('public/employer-donors.json','utf8'));
  const names=new Set();for(const v of Object.values(emp.people))for(const t of v.top||[])names.add(t[0]);
  const tx=await (await fetch('https://www.sec.gov/files/company_tickers_exchange.json',{headers:UA})).json();
  const rows=tx.data.map(r=>Object.fromEntries(r.map((v,i)=>[tx.fields[i],v])));
  const matched=matchSec(names,rows);
  const old=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')).names||{}:{};
  const next={};let fetched=0;
  for(const [k,cik] of matched){
    if(old[k]){next[k]=old[k];continue;}
    const r=await fetch(`https://data.sec.gov/submissions/CIK${String(cik).padStart(10,'0')}.json`,{headers:UA});
    if(r.ok){const j=await r.json(),label=labelOfSic(j.sic,j.sicDescription);if(label)next[k]={label,sic:j.sic,sec:j.name,cik};}
    fetched++;await new Promise(s=>setTimeout(s,150));
  }
  fs.writeFileSync(OUT,JSON.stringify({about:'Industry of donor employers that file with the SEC: exact name match, then the SEC\'s own industry code (scripts/employer-industries.mjs). Shown only; no score uses it.',built:new Date().toISOString().slice(0,10),names:next},null,1)+'\n');
  console.log(`${Object.keys(next).length} employers matched to an SEC filer (${fetched} newly read), of ${names.size} named on the top lists.`);
}
