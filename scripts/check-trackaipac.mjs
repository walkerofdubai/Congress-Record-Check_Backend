// A monthly cross-check against TrackAIPAC (trackaipac.com), the advocacy site that totals each member's career money from
// "the Israel lobby" (Dec. 15, 2026). It never feeds a score or a number on the site: it only writes a list of members where
// their total and ours are far apart, so someone can look at why first. Their total is the FEC's career PAC checks plus
// independent expenditures from 50+ PACs (their public list: docs.google.com/spreadsheets/d/1h3JASnY_LJ3sOOvBeXkDExfiL5a8Mx_5Oy2hZrCn6TU),
// so a gap is a lead (a PAC we don't count, or super PAC spending we keep apart), not proof either side is wrong.
// Reads their public sitemap and member pages (their robots.txt allows it), three at a time, a quarter second apart,
// about 530 pages. No key needed. Writes data/trackaipac-check.json. A run where more than one page in five fails keeps
// the last file (unknown is not none).
//   npm run trackaipac:check
import fs from 'node:fs';
import {careerAmount} from '../public/career.js';

export const SITE='https://www.trackaipac.com',OUT='data/trackaipac-check.json';
// Gaps that count as a lead: they show at least $100,000 more than we do and we show under 80% of theirs; or we show
// more than 5% (and $1,000) above them.
export const BIG_GAP=100000;

const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z ]/g,' ').replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/\s+/g,' ').trim();
// /tracker/people/member-ted-cruz-tx-sen-r → {name:'ted cruz', state:'TX', seat:'sen', party:'R'}; null for a candidate page.
export function slugParts(slug){
  const m=String(slug).match(/member-(.+)-([a-z]{2})-(sen|at-large|\d+)-([a-z])$/);
  return m?{name:m[1].replace(/-/g,' '),state:m[2].toUpperCase(),seat:m[3],party:m[4].toUpperCase()}:null;
}
// The one member with that state, first name and last name (a middle initial or a Jr. doesn't matter); null when none or
// more than one match (a namesake is never guessed).
export function matchMember(parts,members){
  if(!parts)return null;
  const [f,...rest]=parts.name.split(' '),l=rest[rest.length-1];
  const inSeat=x=>x.state===parts.state&&(parts.seat==='sen'?x.chamber==='S':x.chamber==='H');
  const last=x=>{const n=norm(x.name).split(' ');return n[n.length-1];};
  const c=members.filter(x=>inSeat(x)&&norm(x.name).split(' ')[0]===f&&last(x)===l);
  if(c.length===1)return c[0];
  if(c.length>1)return null;
  // A nickname (Bill for William, Bernie for Bernard): the same last name, party and seat (the House district, or the Senate
  // seat's state), and only one such member.
  const d=members.filter(x=>inSeat(x)&&last(x)===l&&x.party===parts.party&&(parts.seat==='sen'||Number(x.district)===(parts.seat==='at-large'?0:Number(parts.seat))));
  return d.length===1?d[0]:null;
}
export const parseTotal=html=>{
  const t=String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  const m=t.match(/Israel Lobby Total \$([\d,]+)/);return m?Number(m[1].replace(/,/g,'')):null;
};
export function compare(theirs,ours){
  const gap=theirs-ours;
  if(gap>=BIG_GAP&&ours<theirs*0.8)return 'they-show-more';
  if(ours>theirs*1.05&&ours-theirs>1000)return 'we-show-more';
  return 'close';
}

async function get(url,tries=3){
  for(let i=0;i<tries;i++){try{const r=await fetch(url,{headers:{'user-agent':'CivicTrace-crosscheck'}});if(r.ok)return await r.text();}catch{}await new Promise(r=>setTimeout(r,1500*(i+1)));}
  return null;
}
export async function main(){
  const R=f=>JSON.parse(fs.readFileSync(f,'utf8'));
  const members=[...R('public/senate.json').senators.map(m=>({...m,chamber:'S'})),...R('public/house.json').members.map(m=>({...m,chamber:'H'}))].filter(m=>m.id);
  const h=R('public/tracker-history.json');
  const sitemap=await get(SITE+'/sitemap.xml');if(!sitemap){console.error('TrackAIPAC sitemap not reachable; kept the last file.');process.exit(1);}
  const slugs=[...sitemap.matchAll(/<loc>[^<]*(\/tracker\/people\/member-[^<]+)<\/loc>/g)].map(m=>m[1]);
  const theirs={};let i=0,failed=0;
  await Promise.all([0,1,2].map(async()=>{while(i<slugs.length){const s=slugs[i++],html=await get(SITE+s);const v=html==null?null:parseTotal(html);if(v==null)failed++;else theirs[s]=v;await new Promise(r=>setTimeout(r,250));}}));
  if(failed>slugs.length*0.2){console.error(`${failed} of ${slugs.length} pages failed; kept the last file.`);process.exit(1);}
  const rows=[],unmatched=[];
  for(const [s,v] of Object.entries(theirs)){
    const m=matchMember(slugParts(s),members);if(!m){unmatched.push(s.replace('/tracker/people/member-',''));continue;}
    const c=careerAmount(h,'aipac',m.id);if(!c){unmatched.push(m.id+' (our career not read)');continue;}
    c.total=c.pac+c.routed+c.ie+c.against;
    rows.push({id:m.id,name:m.name,theirs:v,ours:Math.round(c.total),ourPac:Math.round(c.pac),ourPassedOn:Math.round(c.routed),ourAdsFor:Math.round(c.ie),ourAdsAgainstPrimaryOpponents:Math.round(c.against),status:compare(v,c.total)});
  }
  const count=k=>rows.filter(r=>r.status===k).length;
  const out={about:'Cross-check against trackaipac.com career totals (scripts/check-trackaipac.mjs). Never used in a score. Their total adds independent expenditures and a wider PAC list, so a gap is a lead, not an error.',
    checked:new Date().toISOString().slice(0,10),pages:slugs.length,read:Object.keys(theirs).length,matched:rows.length,
    counts:{close:count('close'),theyShowMore:count('they-show-more'),weShowMore:count('we-show-more')},
    theirTotal:rows.reduce((a,r)=>a+r.theirs,0),ourTotal:rows.reduce((a,r)=>a+r.ours,0),
    theyShowMore:rows.filter(r=>r.status==='they-show-more').sort((a,b)=>(b.theirs-b.ours)-(a.theirs-a.ours)),
    weShowMore:rows.filter(r=>r.status==='we-show-more'),unmatched:unmatched.sort()};
  fs.writeFileSync(OUT,JSON.stringify(out,null,1)+'\n');
  console.log(`${out.matched} members compared: ${out.counts.close} close, ${out.counts.theyShowMore} where they show much more, ${out.counts.weShowMore} where we show more; ${unmatched.length} not matched.`);
}
if(import.meta.url===`file://${process.argv[1]}`)await main();
