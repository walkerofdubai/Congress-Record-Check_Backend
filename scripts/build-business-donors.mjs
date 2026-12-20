// Each sitting member's business donors this cycle, for Corporation Compromised on the profiles without reviewed donors
// (the basic profiles: every senator and House member who isn't one of the full profiles in public/research.json).
// From the FEC's bulk files for the cycle (no API key), the same two scripts/build-corporate-pacs.mjs reads:
//   pas2  every check from a committee to a candidate (direct and in-kind, memo lines left out, refunds subtracted)
//   cm    each committee's registration, for its kind (public/pac-types.js pacKind) and name
// Two things are kept for each member:
//   groups: the money from each business funder Corporation Compromised compares votes with (public/influence.js
//     BUSINESS_FUNDERS), by the FEC committee IDs on file for the group (research.json groupPos[].fecIds) or its PAC's
//     name (scripts/build-funders.mjs isGroupPac), plus the gifts the group forwarded to the campaign ("routed", from
//     public/corporate-pacs.json earmarks). [PAC dollars, checks, routed dollars].
//   top: their 20 largest business PACs (corporate, trade-association and cooperative, as on the full profiles), as
//     [committee ID, dollars]; the names are in "names". Lobbied Bills (public/lobbied.js) matches them to the lobbying
//     reports on each scored bill.
// A member who isn't listed hasn't been read, so their Corporation Compromised waits rather than counting as none. That
// includes a member with no PAC check of any kind under their candidate ID this cycle: the ID on file may be an old one
// (Kathy Castor's checks go to H6FL11126, not the H6FL11134 in public/house.json), or they aren't running.
// Writes public/business-donors.json. Run it after npm run corporate:pacs (it reuses the downloaded files and the
// forwarded gifts), then npm run lobbying:bills -- --offline so the lobbying file keeps these donors' names too.
//   npm run business:donors
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {committeeKind,committeeCheck,membersByCandidate,lines} from './build-corporate-pacs.mjs';
import {isGroupPac} from './build-funders.mjs';
import {BUSINESS_FUNDERS} from '../public/influence.js';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const BASE=process.env.FEC_BULK_BASE||'https://www.fec.gov/files/bulk-downloads';
export const BUSINESS_KINDS=new Set(['corporate','trade','cooperative']);
export const TOP_N=20;
const cents=n=>Math.round(n*100)/100;

// The committees that are a business funder's PAC: {committee ID: group key}. groups: research.json groupPos;
// committees: [[id, kind, name]] from the cm file.
export function groupCommittees(groups,committees){
  const out=new Map(),list=(groups||[]).filter(g=>BUSINESS_FUNDERS.includes(g.key));
  for(const g of list)for(const f of g.fecIds||[])if(/^C\d{8}$/.test(f.id||''))out.set(f.id,g.key);
  for(const [id,,name] of committees)if(!out.has(id)){const g=list.find(g=>isGroupPac(name,g));if(g)out.set(id,g.key);}
  return out;
}
// checks: [{cand, cmte, amount}]; byCand: candidate ID -> member; kinds: committee ID -> kind; groupOf: committee ID ->
// group key; earmarks: corporate-pacs.json earmarks ({id: {group: [dollars, gifts, committee]}}).
export function businessDonors(checks,byCand,kinds,groupOf,earmarks={},n=TOP_N){
  const by=new Map();
  for(const x of checks){
    const id=byCand.get(x.cand);if(!id)continue;
    const p=by.get(id)||by.set(id,{groups:new Map(),pacs:new Map()}).get(id);
    const g=groupOf.get(x.cmte);
    if(g){const o=p.groups.get(g)||p.groups.set(g,{dollars:0,checks:new Map()}).get(g);o.dollars+=x.amount;o.checks.set(x.cmte,(o.checks.get(x.cmte)||0)+1);}
    if(BUSINESS_KINDS.has(kinds.get(x.cmte)))p.pacs.set(x.cmte,(p.pacs.get(x.cmte)||0)+x.amount);
  }
  const people={};
  for(const id of new Set(byCand.values())){
    const p=by.get(id),groups={};if(!p)continue;
    for(const [g,o] of p.groups){const d=cents(o.dollars);if(d>0)groups[g]=[d,[...o.checks.values()].reduce((t,v)=>t+v,0),0];}
    for(const [g,v] of Object.entries(earmarks[id]||{}))if(BUSINESS_FUNDERS.includes(g)&&v?.[0]>0){const o=groups[g]||(groups[g]=[0,0,0]);o[2]=cents(v[0]);}
    const top=[...p.pacs].map(([c,d])=>[c,cents(d)]).filter(([,d])=>d>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,n);
    people[id]={groups,top};
  }
  return people;
}

async function download(name,cycle,dir){
  const file=path.join(dir,name);
  if(fs.existsSync(file)&&Date.now()-fs.statSync(file).mtimeMs<7*86400000)return file;
  console.log(`Downloading ${BASE}/${cycle}/${name}…`);
  const r=await fetch(`${BASE}/${cycle}/${name}`);
  if(!r.ok)throw new Error(`Download failed (HTTP ${r.status}) for ${name}`);
  fs.writeFileSync(file,Buffer.from(await r.arrayBuffer()));
  return file;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,'public',f),'utf8'));
  const research=read('research.json'),corp=read('corporate-pacs.json');
  const cycle=Number(corp.cycle)||2026,yy=String(cycle).slice(2),dir=path.join(ROOT,'.local','fec-bulk');
  fs.mkdirSync(dir,{recursive:true});
  const cmZip=await download(`cm${yy}.zip`,cycle,dir),pasZip=await download(`pas2${yy}.zip`,cycle,dir);
  const committees=[],kinds=new Map(),names=new Map(),cmteCand=new Map();
  for await(const line of lines(cmZip,'cm.txt')){const c=committeeKind(line);if(!c)continue;committees.push(c);kinds.set(c[0],c[1]);names.set(c[0],c[2]);if(c[3])cmteCand.set(c[0],c[3]);}
  // Sitting members only: the members-elect have no votes yet, and the full profiles have reviewed donors.
  const byCand=membersByCandidate(read('senate.json'),read('house.json'));
  const groupOf=groupCommittees(research.groupPos,committees),checks=[];
  let through='';
  for await(const line of lines(pasZip,'itpas2.txt')){const x=committeeCheck(line,cmteCand);if(!x)continue;checks.push(x);
    const d=/^\d{8}$/.test(x.date||'')?`${x.date.slice(4)}-${x.date.slice(0,2)}-${x.date.slice(2,4)}`:'';if(d>through&&d<=new Date().toISOString().slice(0,10))through=d;}
  const people=businessDonors(checks,byCand,kinds,groupOf,corp.earmarks||{});
  const used=new Set(Object.values(people).flatMap(p=>p.top.map(([c])=>c)));
  const out={about:'Each sitting member\'s business donors this cycle (FEC bulk files): the business funders Corporation Compromised compares votes with, and their 20 largest business PACs. See scripts/build-business-donors.mjs.',
    built:new Date().toISOString().slice(0,10),cycle,through,groupCommittees:Object.fromEntries([...groupOf].sort()),
    names:Object.fromEntries([...used].sort().map(c=>[c,names.get(c)||c])),people};
  fs.writeFileSync(path.join(ROOT,'public','business-donors.json'),JSON.stringify(out)+'\n');
  const ps=Object.values(people);
  console.log(`Wrote public/business-donors.json: ${ps.length} members, ${ps.filter(p=>Object.keys(p.groups).length).length} with money from a business funder, ${ps.filter(p=>p.top.length).length} with business PACs; ${groupOf.size} business funders' committees; checks through ${through}.`);
}
