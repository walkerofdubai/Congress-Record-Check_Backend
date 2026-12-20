// The research scan (since Dec. 6, 2026; plugins/research-scan): a Claude session searches the news and the public
// record each week for things that bear on the six scores (ethics probes, FEC cases, fact-checks, scorecard releases,
// promises kept or broken, indictments and settlements, major votes) and hands what it found to this script, which
// checks each finding and logs it in data/research-log.json.
// A finding is a lead, never evidence: nothing here sets or changes a score. It only points at a record to check, so a
// record nobody has read stays unknown. What this script does with a finding:
//   - refuses it when a field is missing, it was logged in the last 60 days (same link, same record or same headline),
//     its summary quotes more than one short phrase, or a person it names can't be confirmed (below)
//   - confirms each person by the same name rules as the legal check (scripts/legal-check.mjs: their last name with their
//     first name, a form of it or a title; a different first name or middle initial is someone else), plus their state
//     as the article gives it, and no one else on the site with that name in that state
//   - rates it High only when it touches a grade (someone graded or provisional on the score it bears on) or an open
//     item; a High that does neither is logged as Medium
//   - an official ethics or FEC enforcement record about someone whose legal record is checked automatically goes into
//     data/legal-review-queue.json, to be read like any other record the legal check finds; every other High or Medium
//     lead waits in the review desk (npm run review:desk), where c marks it checked and d dismisses it
//   npm run research:scan -- --context            the last scan, what's logged in the last 60 days, the score keys
//   npm run research:scan -- --dry-run <file>     check a scan's findings, write nothing
//   npm run research:scan -- <file>               log them (data/research-log.json) and queue the legal records
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {names,namesOf,otherNamed} from './legal-check.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
export const LOG='data/research-log.json',LEGAL_QUEUE='data/legal-review-queue.json',LEGAL_REVIEWS='data/legal-reviews.json';
export const WINDOW_DAYS=60;
// the six scores, by the names a scan uses, and their keys in data/score-coverage.json
export const SCORES={ideology:'ideology',trustworthy:'word',effectiveness:'showsup',bmi:'unbought',ethics:'aboveboard',wff:'peoplefirst'};
export const SCORE_NAMES={ideology:'Ideology',trustworthy:'Trustworthy',effectiveness:'Effectiveness',bmi:'Big Money Independence',ethics:'Ethics Record',wff:'Working Families First'};
export const TOPICS=['ethics','fec','fact-check','scorecard','promise','legal','vote','money','other'];
export const SOURCE_TYPES=['news','government record','court record','report','press release','scorecard','fact-check','dataset','other'];
export const ACCESS=['open','paywalled','registration'];
export const LEVELS=['high','medium','low'];
// official records the legal check reads (the same four sources); a lead whose record is one of these is a legal record
const LEGAL_HOSTS=[[/(^|\.)ethics\.house\.gov$/,'house-ethics'],[/(^|\.)(conduct|oce)\.house\.gov$/,'conduct'],[/(^|\.)ethics\.senate\.gov$/,'senate-ethics'],[/(^|\.)fec\.gov$/,'fec',/\/legal\//]];

// A link without tracking: no utm_*, fbclid, gclid or #part, no trailing slash, https.
export function canonicalUrl(u){
  let x;try{x=new URL(String(u||'').trim());}catch{return null;}
  if(!/^https?:$/.test(x.protocol))return null;
  x.protocol='https:';x.hash='';x.hostname=x.hostname.toLowerCase().replace(/^www\./,'');
  for(const k of [...x.searchParams.keys()])if(/^(utm_|fbclid$|gclid$|mc_|cmpid$|smid$|ref$|ocid$|taid$|_ga$|ito$)/i.test(k))x.searchParams.delete(k);
  return x.toString().replace(/\/(?=$|\?)/,'');
}
export const titleKey=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const daysBetween=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);

// Quoted phrases in a summary: at most one, under 15 words (summaries are in our own words).
export function quotes(text){return [...String(text||'').matchAll(/["“]([^"”]{2,})["”]/g)].map(m=>m[1]);}

// Everyone the site grades: senators, House members, members-elect and candidates.
export function roster(files={}){
  const r=k=>files[k]!==undefined?files[k]:readIf(k);
  const all=[...(r('public/senate.json')?.senators||[]).map(x=>({...x,chamber:'S'})),...(r('public/house.json')?.members||[]).map(x=>({...x,chamber:'H'})),
    ...(r('public/members-elect.json')?.members||[]).map(x=>({...x,chamber:x.chamber||'H',elect:true})),...(r('public/research.json')?.cands||[]).map(x=>({...x,cand:true}))];
  const seen=new Map();for(const p of all)if(p.id&&!seen.has(p.id))seen.set(p.id,p);
  return seen;
}

// Whether "as written" (the name as the article gives it, "Rep. Cory Mills (R-Fla.)") is this person, by the legal
// check's rules, and in their state. Returns null when it is, else why not.
export function confirmPerson(ref,people){
  const p=people.get(ref?.id);
  if(!p)return `no one on the site has the id "${ref?.id}" (leave id out and give the name in "unmatched" if they aren't on the site)`;
  const as=String(ref.as_written||'').trim();if(!as)return `${p.name}: give the name as the article writes it (as_written)`;
  const ns=namesOf(p);
  if(!names(as,p,ns))return otherNamed(as,ns)?`"${as}" has a different first name or middle initial than ${p.name}: someone else`:`"${as}" doesn't name ${p.name} by their first name or a title (Rep., Sen.)`;
  if(!ref.state)return `${p.name}: give their state as the article gives it ("R-Fla." is FL), so a namesake elsewhere isn't taken for them`;
  if(String(ref.state).toUpperCase()!==p.state)return `"${as}" is from ${String(ref.state).toUpperCase()} in the article, ${p.name} is from ${p.state}: someone else`;
  const twins=[...people.values()].filter(q=>q.id!==p.id&&q.state===p.state&&names(as,q));
  if(twins.length)return `"${as}" in ${p.state} could also be ${twins.map(q=>`${q.name} (${q.id})`).join(', ')}: name them more fully`;
  return null;
}

// Where a lead's record is an official ethics or FEC enforcement record, its source key.
export function legalSource(u){
  let x;try{x=new URL(u);}catch{return null;}
  for(const [host,key,pathRe] of LEGAL_HOSTS)if(host.test(x.hostname)&&(!pathRe||pathRe.test(x.pathname)))return key;
  return null;
}

// Whether a person is graded (or provisional) on a score: from data/score-coverage.json.
export function gradeState(coverage,id,score){
  const s=(coverage?.people||[]).find?.(p=>p.id===id)?.scores?.[SCORES[score]];
  if(!s)return 'not on the coverage list';
  return s.graded?(s.provisional?'provisional':'graded'):s.provisional?'provisional':'not graded';
}

// Check a scan's findings against the log. Returns {kept, refused, notes}; kept are ready to log.
export function check(scan,{log={findings:[]},people=roster(),coverage=readIf('data/score-coverage.json'),today=new Date().toISOString().slice(0,10)}={}){
  const kept=[],refused=[],notes=[];
  const recent=(log.findings||[]).filter(f=>f.found&&daysBetween(f.found,today)<=WINDOW_DAYS);
  const urls=new Map(),titles=new Map();
  for(const f of recent){for(const u of [f.url,f.primary_url].filter(Boolean))urls.set(u,f);if(f.title)titles.set(titleKey(f.title),f);}
  const run=String(scan?.run||'').trim();
  if(!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(run))return {kept,refused:[{title:'(the whole scan)',why:'give the scan a run id like 2026-12-06-weekly'}],notes};
  for(const [i,raw] of (scan.findings||[]).entries()){
    const f={...raw},why=[];const label=f.title||f.url||`finding ${i+1}`;
    f.url=canonicalUrl(raw.url);if(!f.url)why.push('no usable link (url)');
    if(raw.primary_url){f.primary_url=canonicalUrl(raw.primary_url);if(!f.primary_url)why.push('primary_url isn\'t a link');}
    for(const k of ['title','publisher','summary','rationale','query'])if(!String(f[k]||'').trim())why.push(`no ${k}`);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(f.published||''))why.push('published must be YYYY-MM-DD');else if(f.published>today)why.push('published is after today');
    if(!SOURCE_TYPES.includes(f.source_type))why.push(`source_type must be one of: ${SOURCE_TYPES.join(', ')}`);
    if(!ACCESS.includes(f.access))why.push(`access must be one of: ${ACCESS.join(', ')}`);
    if(!LEVELS.includes(f.significance))why.push(`significance must be high, medium or low`);
    f.topics=[].concat(f.topics||[]);if(!f.topics.length||f.topics.some(t=>!TOPICS.includes(t)))why.push(`topics must be some of: ${TOPICS.join(', ')}`);
    f.scores=[].concat(f.scores||[]);if(f.scores.some(s=>!SCORES[s]))why.push(`scores must be some of: ${Object.keys(SCORES).join(', ')}`);
    const s=String(f.summary||'');if(s.length>700)why.push('summary is over 700 characters: 2 or 3 sentences');
    const q=quotes(s);if(q.length>1)why.push('summary quotes more than one phrase: put it in our own words');
    else if(q.length&&q[0].split(/\s+/).length>=15)why.push('summary quotes 15 words or more: quote under 15 words');
    // people
    const conf=[];for(const ref of [].concat(f.people||[])){const no=confirmPerson(ref,people);if(no)why.push(no);else{const p=people.get(ref.id);conf.push({id:p.id,name:p.name,as_written:ref.as_written,state:p.state});}}
    f.people=conf;f.unmatched=[].concat(f.unmatched||[]).map(String).filter(Boolean);
    // already logged
    const dup=[f.url,f.primary_url].filter(Boolean).map(u=>urls.get(u)).find(Boolean)||titles.get(titleKey(f.title));
    if(dup&&!why.length){const rel=f.related&&canonicalUrl(f.related);
      if(!(rel===dup.url&&dup.url!==f.url&&titleKey(dup.title)!==titleKey(f.title)))why.push(`already logged on ${dup.found} (${dup.url})`);}
    if(why.length){refused.push({title:label,why:why.join('; ')});continue;}
    // what it touches: each person's grade on each score it bears on
    f.touches=[];for(const p of f.people)for(const sc of f.scores)f.touches.push({id:p.id,score:sc,grade:gradeState(coverage,p.id,sc)});
    f.open_item=String(f.open_item||'').trim()||undefined;
    if(f.significance==='high'&&!f.open_item&&!f.touches.some(t=>t.grade==='graded'||t.grade==='provisional')){
      f.significance='medium';notes.push(`"${label}": rated High but touches no one's grade or open item, so logged as Medium`);}
    if(f.related)f.related=canonicalUrl(f.related)||undefined;
    const legal=f.primary_url&&legalSource(f.primary_url);if(legal)f.legal_source=legal;
    const row={run,found:today,url:f.url,primary_url:f.primary_url||undefined,title:String(f.title).trim(),publisher:String(f.publisher).trim(),author:f.author||undefined,
      published:f.published,source_type:f.source_type,access:f.access,license:f.license||(f.source_type==='government record'?'public domain':'all rights reserved'),
      summary:s.trim(),people:f.people,unmatched:f.unmatched.length?f.unmatched:undefined,topics:f.topics,scores:f.scores,touches:f.touches,open_item:f.open_item,
      significance:f.significance,rationale:String(f.rationale).trim(),action:f.action||undefined,legal_source:f.legal_source,related:f.related,query:String(f.query).trim(),status:'new'};
    for(const k of Object.keys(row))if(row[k]===undefined)delete row[k];
    kept.push(row);
    for(const u of [row.url,row.primary_url].filter(Boolean))urls.set(u,row);titles.set(titleKey(row.title),row);
  }
  return {kept,refused,notes};
}

// The legal records among the kept leads, added to the legal check's queue for people it checks automatically. A
// record already queued, already read (data/legal-reviews.json) or already a source of a case on their page
// (public/legal-checks.json) isn't added again. Someone with a full profile has
// their legal record reviewed by hand, so their lead stays in the review desk.
export function queueLegal(kept,{queue={people:{}},reviews={people:{}},checks=readIf('public/legal-checks.json'),research=readIf('public/research.json'),today}={}){
  const full=new Set([...(research?.members||[]),...(research?.cands||[]),...(research?.featured||[])].filter(p=>p.ethicsSearched).map(p=>p.id));
  const key=u=>String(u||'').replace('://fec.gov/data/legal/','://fec.gov/legal/').replace('://www.','://').replace(/[\/]+$/,'');
  const added=[];
  for(const f of kept)if(f.legal_source)for(const p of f.people){
    if(full.has(p.id))continue;
    // a record already on their page (a case's source) or read before isn't new
    const q=queue.people[p.id],rec=[...(reviews.people?.[p.id]?.records||[]),...(reviews.people?.[p.id]?.cases||[]).flatMap(c=>(c.sources||[]).map(x=>x.u)),...(checks?.people?.[p.id]?.cases||[]).flatMap(c=>(c.sources||[]).map(x=>x.u))];
    if((q?.found||[]).some(h=>key(h.url)===key(f.primary_url))||rec.some(u=>key(u)===key(f.primary_url)))continue;
    (queue.people[p.id]||={name:p.name,checked:today,found:[]}).found.push({source:f.legal_source,title:f.title,url:f.primary_url,date:f.published,via:'research-scan',lead:f.url});
    f.queued='legal';added.push({id:p.id,url:f.primary_url});
  }
  return added;
}

// Open leads for the review desk: High and Medium, not yet checked or dismissed, not sent to the legal queue.
export function openLeads(log){return (log?.findings||[]).filter(f=>f.status==='new'&&(f.significance==='high'||f.significance==='medium')&&f.queued!=='legal');}
export const leadKey=f=>`${f.found}|${f.url}`;

export function context(log,today=new Date().toISOString().slice(0,10)){
  const runs=[...new Set((log?.findings||[]).map(f=>f.run))].sort(),last=(log?.findings||[]).map(f=>f.found).sort().pop()||null;
  const recent=(log?.findings||[]).filter(f=>daysBetween(f.found,today)<=WINDOW_DAYS);
  return [`Last scan: ${last||'none yet'} (${runs.length} runs logged). Scan from ${last||isoDaysAgo(today,14)} to ${today}.`,
    `Logged in the last ${WINDOW_DAYS} days (${recent.length}); don't log these again, but a new development in one is logged with "related" set to its url:`,
    ...recent.map(f=>`  ${f.found} ${f.significance.toUpperCase()} ${f.title} | ${f.url}${f.primary_url?` | ${f.primary_url}`:''}`),
    `Scores: ${Object.entries(SCORE_NAMES).map(([k,v])=>`${k} (${v})`).join(', ')}.`,`Topics: ${TOPICS.join(', ')}.`].join('\n');
}
const isoDaysAgo=(d,n)=>new Date(Date.parse(d)-n*864e5).toISOString().slice(0,10);

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),dry=args.includes('--dry-run'),file=args.find(a=>!a.startsWith('--'));
  const log=readIf(LOG)||{about:'',findings:[]};
  if(args.includes('--context')||!file){console.log(context(log));process.exit(0);}
  const scan=JSON.parse(fs.readFileSync(path.resolve(file),'utf8')),today=new Date().toISOString().slice(0,10);
  const {kept,refused,notes}=check(scan,{log,today});
  const queue=readIf(LEGAL_QUEUE)||{about:'',people:{}},reviews=readIf(LEGAL_REVIEWS)||{people:{}};
  const added=queueLegal(kept,{queue,reviews,today});
  const n=l=>kept.filter(f=>f.significance===l).length;
  console.log(`${(scan.findings||[]).length} findings: ${kept.length} to log (${n('high')} High, ${n('medium')} Medium, ${n('low')} Low), ${refused.length} refused.`);
  for(const r of refused)console.log(`  refused: ${r.title}: ${r.why}`);
  for(const x of notes)console.log(`  note: ${x}`);
  for(const f of kept)console.log(`  ${f.significance.toUpperCase().padEnd(6)} ${f.title}${f.people.length?` (${f.people.map(p=>p.id).join(', ')})`:''}${f.touches.length?` · ${f.touches.map(t=>`${t.id} ${t.score}: ${t.grade}`).join(', ')}`:''}`);
  for(const a of added)console.log(`  → legal review queue: ${a.id}, ${a.url}`);
  if(dry){console.log('Dry run: nothing written.');process.exit(0);}
  if(!kept.length){console.log('Nothing to log.');process.exit(0);}
  log.about='The research scan\'s log (scripts/research-scan.mjs, plugins/research-scan; since Dec. 6, 2026): news and records that bear on the six scores, one row per finding. A finding is a lead, never evidence: it changes no score, and only points at a record to check. status is new until a person marks it checked or dismissed in the review desk; a legal record (queued: legal) is decided in the legal review queue instead.';
  log.findings=[...(log.findings||[]),...kept];log.updated=today;
  fs.writeFileSync(path.join(root,LOG),JSON.stringify(log,null,1)+'\n');
  if(added.length){queue.built=queue.built||today;fs.writeFileSync(path.join(root,LEGAL_QUEUE),JSON.stringify(queue,null,1)+'\n');}
  console.log(`Wrote ${LOG}${added.length?` and ${LEGAL_QUEUE}`:''}.`);
}
