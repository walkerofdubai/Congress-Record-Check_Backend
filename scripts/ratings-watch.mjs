// Weekly look at the rating groups: which are out of date, which pages changed since last time, and what is most worth adding.
//   node scripts/ratings-watch.mjs [--no-fetch]
// Writes data/ratings-watch.md (the report) and .local/ratings-watch.json (what each page looked like last time).
// Nothing is read into the site from here; it only says what to fetch or ask for next.
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {PROBED} from './collect-ratings.mjs';
const root=new URL('../',import.meta.url);
const CURRENT=119;
// The newest Congress or year a scorecard names: "119th Congress" -> 119, "2025-2026 ... (119th)" -> 119, "2023" -> 118 (Congress of that year).
export function congressOf(year){
  const n=[...String(year||'').matchAll(/(\d{2,3})(?:st|nd|rd|th)/g)].map(m=>Number(m[1])).sort((a,b)=>b-a)[0];
  if(n)return n;
  const ys=[...String(year||'').matchAll(/\b(20\d\d)\b/g)].map(m=>Number(m[1]));
  return ys.length?Math.floor((Math.max(...ys)-1789)/2)+(Math.max(...ys)%2===0?0:1)-(Math.max(...ys)%2===0?0:0):null;
}
// The Congress a calendar year belongs to: 2025 and 2026 are the 119th; 2023 and 2024 the 118th.
export const congressOfYear=y=>Math.floor((y-1789)/2);
const congressFor=year=>{
  const n=[...String(year||'').matchAll(/(\d{2,3})(?:st|nd|rd|th)/g)].map(m=>Number(m[1])).sort((a,b)=>b-a)[0];
  if(n)return n;
  const ys=[...String(year||'').matchAll(/\b(20\d\d)\b/g)].map(m=>Number(m[1]));
  return ys.length?congressOfYear(Math.max(...ys)):null;
};
const CHAMBER=m=>m.chamber||(m.district!==undefined?'H':null);
export function buildReport({groups,people,members,prior={},pages={}}){
  const sit={S:members.filter(m=>m.chamber==='S'),H:members.filter(m=>m.chamber==='H')};
  const byGroup={};
  for(const m of members)for(const r of people[m.id]||[]){const g=byGroup[r.group]||(byGroup[r.group]={S:new Set(),H:new Set()});g[m.chamber].add(m.id);}
  const loaded=Object.entries(groups).filter(([,g])=>g.matched);
  const stale=loaded.map(([k,g])=>({key:k,org:g.org,year:g.year,congress:congressFor(g.year)})).filter(x=>x.congress&&x.congress<CURRENT).sort((a,b)=>a.congress-b.congress);
  const cells={};for(const [,g] of loaded)if(g.lean!=='none'){const c=`${g.issue}|${g.lean}`;cells[c]=(cells[c]||0)+1;}
  const issues=[...new Set(Object.values(groups).map(g=>g.issue))];
  const emptyCells=[];for(const i of issues)for(const l of ['liberal','conservative'])if(!cells[`${i}|${l}`])emptyCells.push({issue:i,lean:l});
  const chamberGaps=loaded.map(([k,g])=>({key:k,org:g.org,senators:(byGroup[k]?.S.size)||0,reps:(byGroup[k]?.H.size)||0})).filter(x=>x.reps>=sit.H.length*.5&&x.senators<sit.S.length*.5);
  const waiting=Object.entries(groups).filter(([,g])=>!g.matched&&g.status&&!['none','not-found'].includes(g.status)).map(([k,g])=>({key:k,org:g.org,issue:g.issue,lean:g.lean,status:g.status,fills:g.lean!=='none'&&!cells[`${g.issue}|${g.lean}`]}));
  const unread=members.filter(m=>!(people[m.id]||[]).length).length;
  const few=members.filter(m=>(people[m.id]||[]).length<3).length;
  const changed=Object.entries(pages).filter(([k,h])=>prior[k]&&prior[k]!==h).map(([k])=>k);
  return {stale,emptyCells,chamberGaps,waiting,unread,few,total:members.length,sitting:{S:sit.S.length,H:sit.H.length},changed,
    loaded:loaded.length,groupsTotal:Object.keys(groups).length};
}
const NEXT={permission:'needs their permission',blocked:'their site refuses automatic reading; save the file by hand into .local/ratings-inbox/',image:'a picture only; save it into .local/ratings-inbox/',
  'to-build':'a reader still has to be written',old:'newest edition is out of date',states:'state-level only',unreadable:'file could not be read','no-list':'no member list published'};
export function formatReport(r,{date}){
  const L=[`# Ratings watch, ${date}`,'',`${r.loaded} of ${r.groupsTotal} groups have members loaded. ${r.total-r.unread} of ${r.total} sitting members have at least one rating; ${r.few} have fewer than 3.`,''];
  L.push('## Out of date');
  L.push(...(r.stale.length?r.stale.map(s=>`- ${s.org}: ${s.year} (the ${s.congress}th Congress). Look for a ${CURRENT}th edition.`):['- none']),'');
  if(r.changed.length)L.push('## Page changed since last week (a new edition may be out)',...r.changed.map(k=>`- ${k}`),'');
  L.push('## Gaps worth filling first');
  const gaps=[];
  for(const g of r.chamberGaps)gaps.push(`- ${g.org}: ${g.reps} House members rated but only ${g.senators} of ${r.sitting.S} senators. Send the Senate scorecard.`);
  for(const w of r.waiting.filter(w=>w.fills))gaps.push(`- ${w.org} would fill an empty slot (${w.issue}, ${w.lean}); ${NEXT[w.status]||w.status}.`);
  for(const c of r.emptyCells.filter(c=>!r.waiting.some(w=>w.fills&&w.issue===c.issue&&w.lean===c.lean)))gaps.push(`- No ${c.lean} group for ${c.issue} is loaded, and none is on our list yet.`);
  L.push(...(gaps.length?gaps:['- none']),'');
  L.push('## Waiting on a file or permission');
  L.push(...(r.waiting.length?r.waiting.map(w=>`- ${w.org} (${w.issue}): ${NEXT[w.status]||w.status}`):['- none']),'');
  return L.join('\n');
}
async function hashPage(url){
  try{const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);const res=await fetch(url,{signal:c.signal,headers:{'user-agent':'Mozilla/5.0 (compatible; CivicTraceWatch)'}});clearTimeout(t);
    if(!res.ok)return null;return crypto.createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex').slice(0,16);}catch{return null;}
}
const readJSON=async(p,d)=>{try{return JSON.parse(await fs.readFile(new URL(p,root),'utf8'));}catch{return d;}};
export async function loadMembers(){
  const out=[];
  const s=await readJSON('public/senate.json',{}),h=await readJSON('public/house.json',{});
  for(const m of s.senators||s.members||[])out.push({id:m.id,chamber:'S'});
  for(const m of h.members||[])out.push({id:m.id,chamber:'H'});
  return out;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const gr=await readJSON('public/group-ratings.json',{groups:{},people:{}});
  const groups={...Object.fromEntries(Object.entries(PROBED).map(([k,[org,lean,issue,status,url]])=>[k,{org,lean,issue,url,status}])),...gr.groups};
  const state=await readJSON('.local/ratings-watch.json',{pages:{}});
  const pages={};
  if(!process.argv.includes('--no-fetch'))
    for(const [k,g] of Object.entries(groups)){
      const stale=g.matched&&(congressFor(g.year)||CURRENT)<CURRENT,waiting=!g.matched&&g.status&&!['none','not-found'].includes(g.status);
      if((stale||waiting)&&/^https:/.test(g.url||'')){const h=await hashPage(g.url);if(h)pages[k]=h;}
    }
  const r=buildReport({groups,people:gr.people,members:await loadMembers(),prior:state.pages,pages});
  const date=new Date().toISOString().slice(0,10),text=formatReport(r,{date});
  await fs.writeFile(new URL('data/ratings-watch.md',root),text+'\n');
  await fs.mkdir(new URL('.local/',root),{recursive:true});
  await fs.writeFile(new URL('.local/ratings-watch.json',root),JSON.stringify({date,pages:{...state.pages,...pages}},null,1)+'\n');
  console.log(text);
}
