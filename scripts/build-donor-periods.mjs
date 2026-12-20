// Top 3 donors, "The last 5 years" and "Career total" (since Dec. 18, 2026). Every PAC's checks to each member's campaigns,
// by cycle, from the FEC's bulk files (no API key): cm<yy>.zip (who each committee is) and pas2<yy>.zip (each check).
// The last 5 years = the 2022, 2024 and 2026 cycles (since Jan. 1, 2021, as the trackers count it); the career = every cycle
// since 1980. A check counts as in the trackers (direct or in-kind, refunds subtracted, memo lines left out). Left out:
// leadership PACs, party and politicians' committees, joint fundraising committees, ActBlue and WinRed, a candidate's own
// "nominee fund" (the same as the card's This election cycle). A member's other candidate IDs come from
// public/tracker-history.json "linked", so a House member now in the Senate counts once.
// Writes public/donor-periods.json: people: {member id: {five: [[committee id, name, dollars], ...], career: [...]}}, each
// list the top places by amount with every committee tied into them, plus the committees that pass gifts on (research.json
// bundled conduits) so the card can add their passed-on gifts to their own checks. A member not listed hasn't been read.
// Also writes kinds: {member id: {five|career: {lead, cats: {sector: [dollars, PACs, [[committee id, name, dollars], ...top 25]]}}}} for the
// "PACs by kind" tree map's time switch, for the members with a campaign on file (research.json members and candidates). A PAC's
// sector is the one it has on the reviewed profiles by name, else from its FEC type and name (fill-pac-lines.mjs sectorOf).
// lead: leadership PACs and politicians' committees, left out of the tree map as there.
//   npm run donors:periods
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {normName} from './build-funders.mjs';
import {sectorOf} from './fill-pac-lines.mjs';
import {committeeKind,committeeCheck,membersByCandidate,careerIds,careerCycles,lines,download} from './build-corporate-pacs.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const SKIP=new Set(['leadership','candidate','party','joint']),SITES=new Set(['C00401224','C00694323']);
const PLACES=3;
export const FIVE=[2022,2024,2026];
const iso=dt=>/^\d{8}$/.test(dt||'')?`${dt.slice(4)}-${dt.slice(0,2)}-${dt.slice(2,4)}`:'';

// totals: {committee id: dollars} -> the committees in the top PLACES places by amount (ties kept whole) plus the keep set.
// byCycle: {committee id: {cycle: dollars}}; a kept committee carries its dollars by cycle as a fourth item, so the card can tell a
// check it also read as a forwarded gift (the same amount in the same cycle) from a separate one.
export function topPlaces(totals,names,keep=new Set(),places=PLACES,byCycle=null){
  const rows=Object.entries(totals).map(([k,a])=>[k,Math.round(a*100)/100]).filter(([,a])=>a>0)
    .sort((a,b)=>b[1]-a[1]||(names[a[0]]||'').localeCompare(names[b[0]]||''));
  const out=[],seen=[];
  for(const r of rows){if(!seen.includes(r[1])){if(seen.length>=places&&!keep.has(r[0]))continue;if(seen.length<places)seen.push(r[1]);}
    if(seen.includes(r[1])||keep.has(r[0])){const row=[r[0],names[r[0]]||r[0],r[1]];if(keep.has(r[0])&&byCycle?.[r[0]])row.push(byCycle[r[0]]);out.push(row);}}
  return out;
}

async function main(){
  const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,'public',f),'utf8'));
  const research=read('research.json'),elect=read('members-elect.json'),hist=read('tracker-history.json');
  const byCand=membersByCandidate(read('senate.json'),read('house.json'),[...(elect.members||[]),...(research.cands||[])]);
  const {both}=careerIds(byCand,hist.linked);
  const keep=new Set(Object.values(research.bundled?.conduits||{}).flat().concat(Object.keys(research.bundled?.names||{}).filter(k=>k.startsWith('fec:')).map(k=>k.slice(4))));
  const cycle=Math.max(...(hist.cycles||[2026])),cycles=careerCycles(cycle),dir=path.join(ROOT,'.local','fec-bulk');fs.mkdirSync(dir,{recursive:true});
  const per={},names={},tuple={},kindOf={},all={},lead={};let through='';
  const withCamp=new Set([...(research.members||[]),...(research.cands||[])].filter(p=>Number(p.camp?.receipts)>0).map(p=>p.id));const today=new Date().toISOString().slice(0,10);
  for(const cy of cycles){
    const yy=String(cy).slice(2),age=cy>=cycle-2?7*86400000:Infinity;
    const cm=await download(`cm${yy}.zip`,cy,dir,false,age),pas2=await download(`pas2${yy}.zip`,cy,dir,false,age);
    const kinds=new Map(),cmteCand=new Map();
    for await(const l of lines(cm.file,'cm.txt')){const k=committeeKind(l);if(!k)continue;kinds.set(k[0],k[1]);names[k[0]]=k[2];kindOf[k[0]]=k[1];{const c=l.split('|');tuple[k[0]]=[c[1],c[9],c[8],c[12]];}if(k[3])cmteCand.set(k[0],k[3]);}
    for await(const l of lines(pas2.file,'itpas2.txt')){
      const x=committeeCheck(l,cmteCand);if(!x)continue;const m=both.get(x.cand);if(!m)continue;
      const kd=kinds.get(x.cmte);
      if(withCamp.has(m)&&kd&&!['party','joint'].includes(kd)&&!SITES.has(x.cmte)&&!/\bnominee\b/i.test(names[x.cmte]||'')){
        if(kd==='leadership'||kd==='candidate')((lead[m]??={})[cy]??=0,lead[m][cy]+=x.amount);else{const o=((all[m]??={})[cy]??={});o[x.cmte]=(o[x.cmte]||0)+x.amount;}}
      if(!kd||SKIP.has(kd)||SITES.has(x.cmte)||/\bnominee\b/i.test(names[x.cmte]||''))continue;
      const o=((per[m]??={})[cy]??={});o[x.cmte]=(o[x.cmte]||0)+x.amount;
      const d=iso(x.date);if(d>through&&d<=today)through=d;
    }
    console.log(`${cy} read`);
  }
  const people={};
  for(const [m,byc] of Object.entries(per)){
    const sum=cys=>{const t={};for(const c of cys)for(const [k,a] of Object.entries(byc[c]||{}))t[k]=(t[k]||0)+a;return t;};
    const split=cys=>{const t={};for(const c of cys)for(const [k,a] of Object.entries(byc[c]||{}))if(keep.has(k)&&Math.abs(a)>=0.005)(t[k]??={})[c]=Math.round(a*100)/100;return t;};
    people[m]={five:topPlaces(sum(FIVE),names,keep,PLACES,split(FIVE)),career:topPlaces(sum(cycles),names,keep,PLACES,split(cycles))};
  }
  // Sectors: the one a PAC has on the reviewed profiles, else from its FEC type and name.
  const known=new Map();for(const p of [...(research.members||[]),...(research.cands||[]),...(research.featured||[])])for(const r of p.pac?.rows||[])if(r[2])known.set(normName(research.pacNames[r[0]]),r[2]);
  const sectorFor=id=>sectorOf(names[id],tuple[id],known);
  const kinds={};
  for(const m of withCamp){
    if(!all[m]&&!lead[m])continue;kinds[m]={};
    for(const [period,cys] of [['five',FIVE],['career',cycles]]){
      const t={};for(const c of cys)for(const [k,a] of Object.entries(all[m]?.[c]||{}))t[k]=(t[k]||0)+a;
      const cats={};for(const [k,a] of Object.entries(t)){if(!(a>0))continue;const sec=sectorFor(k);if(sec==='lead')continue;(cats[sec]??=[0,0,[]]);cats[sec][0]+=a;cats[sec][1]++;cats[sec][2].push([k,names[k]||k,Math.round(a*100)/100]);}
      for(const v of Object.values(cats)){v[0]=Math.round(v[0]*100)/100;v[2]=v[2].sort((a,b)=>b[2]-a[2]||a[1].localeCompare(b[1])).slice(0,25);}
      kinds[m][period]={lead:Math.round(cys.reduce((n,c)=>n+(lead[m]?.[c]||0),0)*100)/100,cats};
    }
  }
  const out={about:"Each member's top PAC donors for the last 5 years (2022, 2024 and 2026 cycles) and their career (every cycle since 1980), from the FEC's bulk files. See scripts/build-donor-periods.mjs. A member not listed hasn't been read.",
    built:today,through,cycles:{five:FIVE,career:[cycles[0],cycle]},people,kinds};
  fs.writeFileSync(path.join(ROOT,'public','donor-periods.json'),JSON.stringify(out)+'\n');
  console.log(`Wrote public/donor-periods.json: ${Object.keys(people).length} members, checks through ${through}.`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exit(1);});
