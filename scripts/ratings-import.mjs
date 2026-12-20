// Ratings pulled by a Claude session through the built-in browser on the owner's Mac (plugins/ratings-finder), checked and
// added to public/group-ratings.json beside the ones scripts/collect-ratings.mjs reads itself.
//   node scripts/ratings-import.mjs .local/ratings-pulled/ntu.json [more files]
// A pulled file: {group, year, source:'page'|'pdf'|'image', confirmed?, url, rows:[{name, state, chamber:'S'|'H', district?, party?,
//   score? (0-100) | grade? (A+ to F), lifetime?, year?, url?}]}.
// Nothing is typed in by hand: a group on the "waiting on their permission" list is refused, a page that was a bot check is
// refused, and ratings read from a picture are kept only once the owner has checked them (confirmed:true).
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {PROBED,READERS,matchPerson,stateCode,districtOf,dirInfo} from './collect-ratings.mjs';
const INFO=dirInfo(),PARTY=new Map([...INFO].map(([k,v])=>[k,v.party]));
// When a scorecard's term ended: Dec. 31 of a plain year, or the day the next Congress was sworn in (the last Congress number named).
export function endsBefore(year){
  const n=[...String(year).matchAll(/(\d{2,3})(?:st|nd|rd|th)/g)].map(m=>Number(m[1])).sort((a,b)=>b-a)[0];
  if(n)return `${1789+2*n}-01-03`;
  const y=/\d{4}/.exec(String(year))?.[0];return y?`${y}-12-31`:null;
}

const root=new URL('../',import.meta.url);
const GRADE=/^[A-F][+-]?$/;
// What a pulled file may say, checked row by row. Returns {rows, dropped:[{name,why}]} or throws why the file is refused.
export function checkPulled(f){
  const reader=READERS.find(r=>r.key===f?.group);
  if(reader)throw new Error(`${reader.org} already has a reader that collects it`);
  const meta=PROBED[f?.group];
  if(!meta)throw new Error(`"${f?.group}" is not on the list of groups (PROBED in scripts/collect-ratings.mjs)`);
  if(meta[3]==='permission')throw new Error(`${meta[0]} is waiting on their permission, so nothing is read from it`);
  if(!/^https:\/\//.test(f.url||''))throw new Error('the file names no page link');
  if(!f.year)throw new Error('the file names no year or Congress');
  if(f.source==='image'&&f.confirmed!==true)throw new Error('read from a picture and not yet confirmed by the owner; check the names and scores beside the picture, then set confirmed:true');
  if(!['page','image','pdf'].includes(f.source))throw new Error('source must be "page", "pdf" (the text of the group\'s own PDF) or "image"');
  if(/just a moment|verify (that )?you are (a )?human|captcha/i.test(f.pageTitle||''))throw new Error('the page was a bot check');
  const rows=[],dropped=[];
  for(const r of f.rows||[]){
    const bad=why=>dropped.push({name:r?.name||'?',why});
    const chamber=r.chamber==='S'||r.chamber==='H'?r.chamber:null,state=stateCode(r.state);
    if(!r.name||!chamber)bad('no name or chamber');
    else if(!state)bad('no state');
    else if(r.year&&String(r.year)!==String(f.year))bad(`from ${r.year}, not ${f.year}`);
    else if(r.score!=null&&!(Number.isFinite(r.score)&&r.score>=0&&r.score<=100))bad('a score outside 0-100');
    else if(r.grade!=null&&!GRADE.test(r.grade))bad('a grade that is not A to F');
    else if(r.rank!=null&&!(Number.isInteger(r.rank)&&r.rank>=1&&Number.isInteger(r.of)&&r.of>=r.rank))bad('a rank that is not 1 to the number ranked');
    else if(r.score==null&&!r.grade&&r.rank==null)bad('no score or grade (or rank)');
    else rows.push({...r,chamber,state,year:f.year});
  }
  if(rows.length<20)throw new Error(`only ${rows.length} usable rows; a group's list has hundreds, so this was not read in full`);
  return {rows,dropped};
}
// Adds a checked file to the ratings data (the same matching and tie rules as scripts/collect-ratings.mjs).
export function addPulled(out,f,people,{today=new Date()}={}){
  const {rows,dropped}=checkPulled(f),[org,lean,issue,,url]=PROBED[f.group];
  const found=new Map();
  const unmatched=[],loose=[];
  // Hyphens and spaces in a surname are the same to us (a link says "hyde-smith", a profile "Hyde-Smith").
  const flat=people.map(p=>({...p,name:p.name.replace(/-/g,' '),short:p.short&&p.short.replace(/-/g,' ')}));
  const byId=new Map(people.map(p=>[p.id,p]));
  const lastOf=n=>String(n).toLowerCase().replace(/[^a-z\s]/g,' ').trim().split(/\s+/).at(-1);
  for(const r0 of rows){
    const r={...r0,name:r0.name.replace(/-/g,' ')};
    // 1. the name the page shows, else the one its link uses (a legal first name against the one a member goes by).
    let p=matchPerson(r,flat)||(r.alt&&matchPerson({...r,name:r.alt},flat));
    // 2. a group that files a senator under the House (or the reverse): the same full name and state still has to fit.
    if(!p&&!r.lastOnly){const q=matchPerson({...r,chamber:null},flat);if(q&&!q.cand){p=q;loose.push(`${r.name} (page: ${r.chamber}) -> ${q.name} (${q.chamber})`);}}
    // 3. a nickname or middle name: the only sitting member of that chamber and state with that last name.
    if(!p){const c=flat.filter(x=>!x.cand&&x.state===r.state&&x.chamber===r.chamber&&lastOf(x.name)===lastOf(r.name));const same=rows.filter(x=>x.state===r.state&&x.chamber===r.chamber&&lastOf(x.name)===lastOf(r.name)).length;
      // A first name the profile doesn't share by even its first letter is another person in the same seat (Raul Grijalva's seat is
      // Adelita Grijalva's now): only a page that gives a last name alone, or a first name that fits, is matched this way.
      const fold=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
      const toks=String(r.name).trim().split(/\s+/),firstIn=toks.length>1&&fold(toks[0]).length>1?fold(toks[0]):'';
      const fits=x=>!firstIn||String(x.name).split(/\s+/).some(t=>fold(t)[0]===firstIn[0]);
      if(c.length===1&&same===1&&fits(c[0])){p=c[0];loose.push(`${r.name} -> ${p.name} (the only ${r.state} ${r.chamber==='S'?'senator':'House member'} with that last name, in the page and in our profiles)`);}}
    // A sitting member who took office after this scorecard ended can't have been rated by it (Adelita Grijalva holds the seat Raúl Grijalva held).
    const end=endsBefore(f.year),sinceP=INFO.get(p?.id)?.since;
    if(p&&end&&sinceP&&sinceP>=end&&(/\d{2,3}(?:st|nd|rd|th)/.test(String(f.year))?sinceP>=end:sinceP>end)){unmatched.push(`${r0.name} (${p.name} took office after this scorecard)`);continue;}
    if(p){const q=byId.get(p.id);(found.get(q.id)||found.set(q.id,[]).get(q.id)).push(r0);}else unmatched.push(r0.name);
  }
  const matched=[];
  for(const [id,list] of found)if(new Set(list.map(r=>`${r.score??''}|${r.grade??''}|${r.rank??''}`)).size===1)matched.push({id,row:list[0]});
  const read=today.toISOString().slice(0,10);
  out.groups[f.group]={org,lean,issue,url:f.url||url,read,rated:rows.length,matched:matched.length,year:String(f.year),source:f.source==='image'?'picture, checked by the owner':f.source==='pdf'?'the text of the group\'s own PDF':'page, read in a browser'};
  for(const id of Object.keys(out.people))out.people[id]=out.people[id].filter(x=>x.group!==f.group);
  for(const {id,row} of matched)(out.people[id]||=[]).push({group:f.group,org,lean,issue,...(row.score!=null?{score:row.score}:{}),...(row.grade?{grade:row.grade}:{}),...(row.rank!=null?{rank:row.rank,of:row.of,rankIn:row.chamber==='S'?'Senate':'House'}:{}),...(row.lifetime!=null?{lifetime:row.lifetime}:{}),year:row.year,url:row.url||f.url,name:row.name});
  return {rated:rows.length,matched:matched.length,dropped,unmatched,loose};
}
export async function loadPeople(){
  const research=JSON.parse(await fs.readFile(new URL('public/research.json',root),'utf8'));
  const config=JSON.parse(await fs.readFile(new URL('data/config.json',root),'utf8'));
  const full=[...research.members,...research.cands],have=new Set(full.map(p=>p.id));
  return [...full,...config.people.filter(p=>p.basic&&!have.has(p.id))].map(p=>({id:p.id,name:p.name,short:p.short,state:stateCode(p.state)||stateCode(p.stateName),party:p.party||PARTY.get(p.id)||null,chamber:p.chamber,district:p.chamber==='H'?districtOf(p.district):null,bioguide:p.bioguide||null,cand:!!p.cand}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dry=process.argv.includes('--dry-run'),files=process.argv.slice(2).filter(a=>a!=='--dry-run');if(!files.length){console.log('usage: node scripts/ratings-import.mjs .local/ratings-pulled/<group>.json …');process.exit(1);}
  const people=await loadPeople(),file=new URL('public/group-ratings.json',root);
  const out=JSON.parse(await fs.readFile(file,'utf8'));
  for(const p of files){
    try{const f=JSON.parse(await fs.readFile(p,'utf8')),r=addPulled(out,f,people);
      console.log(`${f.group}: ${r.rated} rated, ${r.matched} of our profiles matched, ${r.dropped.length} rows left out${r.dropped.length?` (${[...new Set(r.dropped.map(d=>d.why))].join('; ')})`:''}.`);
      if(r.loose.length)console.log(`  matched less strictly (${r.loose.length}), check these: ${r.loose.join('; ')}`);
      if(r.unmatched.length)console.log(`  not matched to a profile (${r.unmatched.length}): ${r.unmatched.slice(0,40).join(', ')}${r.unmatched.length>40?' …':''}`);}
    catch(e){console.log(`${p}: not added: ${e.message}`);}
  }
  if(dry){console.log('Dry run: nothing written.');process.exit(0);}
  await fs.writeFile(file,JSON.stringify(out,null,1)+'\n');
  console.log('Wrote public/group-ratings.json. Commit and push it.');
}
