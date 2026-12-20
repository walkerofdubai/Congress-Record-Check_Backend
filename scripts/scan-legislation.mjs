// The new-legislation scan (since Dec. 9, 2026; daily since Dec. 10, weekly on Mondays before): npm run bills:scan, through scripts/autopilot.mjs.
// It finds the bills that moved in Congress since the last scan and aren't on the Legislation tab yet, and the new roll
// calls and laws on the bills that are. It reads the bill index (scripts/build-bill-index.mjs: GovInfo's BILLSTATUS files,
// no key), which the job reads again first, so nothing here needs an API key.
//
// Why: the permitting law (BAAJA) became law as H.R. 2347, a bill introduced as the Survivor Justice Tax Prevention Act
// whose text the Senate replaced. A search for the new name found nothing. So each bill here carries every name it has
// had (short titles as introduced, as passed, as enacted, and popular titles), says when its name changed, which other
// bill's text it now carries (another bill with the same short title, like S. 5653 for H.R. 2347), and the amendment
// that replaced its text. Its acronym (BAAJA) is offered as a suggestion only, since records never give one.
//
// What gets queued, from the steps the index keeps (passing or failing a chamber, agreeing to the other chamber's
// version, a veto, becoming law) and the roll calls:
//   - a bill not on the tab that became law, or had a roll call, in the window
//   - for a bill already on the tab: a roll call not on the key-vote list, or becoming law when the tab doesn't say so
// Rule 1 (decides itself): rules for debate ("Providing for consideration of…"), en bloc nominations, adjourning,
//   electing committee members, naming a post office or building, commemorative coins, gold medals and days or weeks of
//   recognition are left out, and listed by name in the queue file's "ruleOne" so the rule can be checked.
// Rule 2 (decides itself): a bill that only passed by voice vote or unanimous consent isn't queued yet. It's counted, and
//   it's queued once it gets a roll call or becomes law.
// Nothing goes on the site by itself. Items wait in data/legislation-queue.json; every decision is kept in
// data/legislation-reviews.json, so a decided item never comes back (a rejected bill comes back once, if it becomes law).
//   npm run bills:scan                                  scan since the last scan (10 days the first time, at most 21)
//   npm run bills:scan -- --since 2026-11-16 --until 2026-12-06 --dry   any window, printed and not saved
//   npm run bills:scan -- --list                        what's waiting
//   npm run bills:scan -- --approve 1,3                 a new bill onto the Legislation tab (public/research.json billIndex)
//                                                       with its names, status, CRS summary and links; an update marks a
//                                                       listed bill as law. A roll call is only noted: putting it on the
//                                                       key-vote list changes scores, so that stays a separate step.
//   npm run bills:scan -- --approve 1 --aka "BAAJA"     also add other names (such as the suggested acronym, once checked)
//   npm run bills:scan -- --reject 2                    never shown, never asked again
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const QUEUE='data/legislation-queue.json',REVIEWS='data/legislation-reviews.json',RESEARCH='public/research.json';
const DAY=864e5;
const TYPE={hr:'H.R.',s:'S.',hjres:'H.J.Res.',sjres:'S.J.Res.',hres:'H.Res.',sres:'S.Res.',hconres:'H.Con.Res.',sconres:'S.Con.Res.'};
const CG_TYPE={hr:'house-bill',s:'senate-bill',hjres:'house-joint-resolution',sjres:'senate-joint-resolution',hres:'house-resolution',
  sres:'senate-resolution',hconres:'house-concurrent-resolution',sconres:'senate-concurrent-resolution'};
const ordinal=n=>`${n}${n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th'}`;
export const billNum=b=>`${TYPE[b.t]||b.t.toUpperCase()} ${b.n}`;
export const congressUrl=b=>`https://www.congress.gov/bill/${ordinal(b.c)}-congress/${CG_TYPE[b.t]}/${b.n}`;
export const statusUrl=b=>`https://www.govinfo.gov/bulkdata/BILLSTATUS/${b.c}/${b.t}/BILLSTATUS-${b.c}${b.t}${b.n}.xml`;
// A roll call's official page. v: {ch, roll, date, session, c}.
export function rollUrl(v){
  if(v.ch==='H')return `https://clerk.house.gov/Votes/${String(v.date).slice(0,4)}${String(v.roll).padStart(3,'0')}`;
  const c=v.c,s=v.session||(Number(String(v.date).slice(0,4))%2===0?2:1);
  return `https://www.senate.gov/legislative/LIS/roll_call_votes/vote${c}${s}/vote_${c}_${s}_${String(v.roll).padStart(5,'0')}.htm`;
}

// --- Names.
const STOP=new Set(['and','of','the','for','to','in','on','a','an','with','or','act','acts','by','at']);
export const normTitle=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/\b(of )?(19|20)\d\d\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
const words=s=>new Set(normTitle(s).split(' ').filter(w=>w&&!STOP.has(w)));
// Share of the smaller title's words found in the other (0 to 1).
export function overlap(a,b){const x=words(a),y=words(b);if(!x.size||!y.size)return 0;let n=0;for(const w of x)if(y.has(w))n++;return n/Math.min(x.size,y.size);}
const isShort=t=>/short title/i.test(t),isPopular=t=>/popular title/i.test(t);
const stageRank=t=>/enacted/i.test(t)?5:/passed senate|passed house/i.test(t)?(/senate/i.test(t)?4:3):/reported|engrossed/i.test(t)?2:/introduced/i.test(t)?1:0;
// The short titles, newest stage first.
export function shortNames(b){
  const list=(b.names||[]).filter(x=>isShort(x.type)).map((x,i)=>({...x,rank:stageRank(x.type),i}));
  if(!list.length)return (b.short||[]).map(title=>({type:'Short title',title,rank:0}));
  return list.sort((x,y)=>y.rank-x.rank||x.i-y.i);
}
// The suggested short form of a name: the first letter of each word that counts (Bipartisan American Affordability and
// Jobs Act of 2026 -> BAAJA). Only offered when it's 3 to 8 letters; records never give one, so a person checks it.
export function acronym(title){
  const w=String(title||'').replace(/\b(of )?(19|20)\d\d\b/g,' ').replace(/\(.*?\)/g,' ').split(/[^A-Za-z’']+/).filter(x=>x&&!/^(I|II|III|IV|V|VI)$/.test(x)&&(!STOP.has(x.toLowerCase())||/^act$/i.test(x)));
  const a=w.map(x=>x[0].toUpperCase()).join('');
  return a.length>=3&&a.length<=8?a:null;
}
// The bill's names: its headline (the newest short title, else its title), every other name it went by, and whether its
// name changed between introduction and passage (the sign its text was replaced).
export function namesOf(b){
  const shorts=shortNames(b),headline=shorts[0]?.title||b.title,aka=[];
  const add=t=>{t=String(t||'').trim();if(t&&normTitle(t)!==normTitle(headline)&&!aka.some(x=>normTitle(x)===normTitle(t)))aka.push(t);};
  for(const x of shorts)add(x.title);
  for(const x of b.names||[])if(isPopular(x.type))add(x.title);
  const intro=shorts.filter(x=>x.rank===1).map(x=>x.title),later=shorts.filter(x=>x.rank>=3).map(x=>x.title);
  const renamed=intro.length&&later.length&&later.every(l=>intro.every(i=>overlap(i,l)<0.5))?{from:intro[0],to:later[0]}:null;
  return {headline,aka,renamed,acronym:acronym(headline)};
}

// --- Rule 1: the measures that never belong on the tab.
const RULE_ONE=[
  [/^providing for (the )?consideration of/i,'a rule for debate'],
  [/en bloc consideration .*nominations/i,'en bloc nominations'],
  [/^(providing for|authorizing) (an? )?(conditional )?adjournment/i,'adjourning'],
  [/^(electing|appointing) (certain )?members? (to|of)|^electing .* to (certain )?standing committees/i,'electing committee members'],
  [/\bto (re)?(designate|name)\b[^.]*\b(facility|post office|building|courthouse|clinic|center|station|highway|bridge|dam|lake|refuge|wilderness)\b[^.]*\bas the\b/i,'naming a post office or building'],
  [/commemorative coins?\b/i,'commemorative coins'],
  [/congressional gold medal/i,'a gold medal'],
  // resolutions only
  [/^(designating|recognizing|expressing support for the designation of|honoring|commemorating|congratulating|supporting the designation of)\b/i,'a day, week or honor of recognition','res'],
  [/relative to the death of|^(expressing|extending) (the )?(condolences|sympathy)/i,'condolences','res'],
];
export function ruleOne(b){
  const texts=[b.title,...(b.names||[]).filter(x=>/official title/i.test(x.type)).map(x=>x.title)];
  for(const [re,why,only] of RULE_ONE)if((!only||/res$/.test(b.t))&&texts.some(t=>re.test(String(t||''))))return why;
  return null;
}

// --- What the site already has.
// research.json -> {keys: bill id -> billIndex entry, titles: [{key, id}], votes: Set of "H-119-1-332" / "S-119-2-270", law: Set}
export function siteOf(research){
  const keys=new Map(),titles=[],votes=new Set();
  for(const e of research?.billIndex||[]){
    for(const k of [e.id,...(e.versions||[])])keys.set(k,e);
    for(const t of [e.title,...(e.aka||[])])titles.push({key:normTitle(String(t).replace(/\(.*?\)/g,' ')),id:e.id});
  }
  for(const v of research?.votes||[]){const m=/^(\d+)-(\d+)-(\d+)$/.exec(v.id||'');if(m)votes.add(`S-${+m[1]}-${+m[2]}-${+m[3]}`);}
  for(const v of research?.hvotes||[]){const m=/^h-(\d+)-(\d+)-(\d+)$/.exec(v.id||'');if(m)votes.add(`H-${+m[1]}-${+m[2]}-${+m[3]}`);}
  return {keys,titles,votes};
}
const voteKey=v=>`${v.ch}-${v.c}-${v.session||(Number(String(v.date).slice(0,4))%2===0?2:1)}-${v.roll}`;
const inWindow=(d,from,to)=>d&&d>=from&&d<=to;

// One roll call as the queue shows it: the step's text when the step names it, else the chamber and number.
function rollLine(b,v){
  const step=(b.steps||[]).find(s=>s.roll===v.roll&&s.ch===v.ch&&s.date===v.date);
  return {ch:v.ch,roll:v.roll,date:v.date,session:v.session||null,c:v.c||b.c,what:step?step.text:null,url:rollUrl({...v,c:v.c||b.c})};
}

// --- The scan. bills: the index's records (current Congress, and the last one when the window crosses Jan. 3);
// amendments: the index's amendment records; research: public/research.json. Returns {items, ruleOne, voiceOnly}.
export function scanBills(bills,{from,to,research,amendments=[]}){
  const site=siteOf(research),byShort=new Map();
  for(const b of bills)for(const x of shortNames(b)){const k=normTitle(x.title);if(!k)continue;if(!byShort.has(k))byShort.set(k,[]);byShort.get(k).push(b.id);}
  const subsOf=new Map();
  for(const a of amendments)if(/nature of a substitute/i.test(a.purpose||'')&&!/not agreed|failed|withdrawn/i.test(a.latest?.text||'')&&/agreed to|adopted/i.test(a.latest?.text||'')){
    if(!subsOf.has(a.bill))subsOf.set(a.bill,[]);subsOf.get(a.bill).push(a);}
  const items=[],skipped=[],voiceOnly=[];
  for(const b of bills){
    const steps=(b.steps||[]).filter(s=>inWindow(s.date,from,to)),rolls=(b.votes||[]).filter(v=>inWindow(v.date,from,to));
    if(!steps.length&&!rolls.length)continue;
    const lawStep=(b.steps||[]).find(s=>s.what==='law');
    const onSite=site.keys.get(b.id);
    if(onSite){
      // a bill the tab already has: new roll calls, and a law it doesn't show yet
      const fresh=rolls.filter(v=>!site.votes.has(voteKey({...v,c:v.c||b.c})));
      const lawNew=lawStep&&inWindow(lawStep.date,from,to)&&onSite.status!=='law';
      if(!fresh.length&&!lawNew)continue;
      items.push({kind:'update',id:b.id,site:onSite.id,num:billNum(b),title:onSite.title,
        ...(lawNew?{law:`Public Law ${lawStep.law}`,date:lawStep.date}:{}),rolls:fresh.map(v=>rollLine(b,v)),
        links:{congress:congressUrl(b)+'/all-actions',status:statusUrl(b)}});
      continue;
    }
    const why=ruleOne(b);
    if(why){if(rolls.length||lawStep)skipped.push({id:b.id,num:billNum(b),title:shortNames(b)[0]?.title||b.title,why});continue;}
    const law=lawStep&&inWindow(lawStep.date,from,to);
    if(!law&&!rolls.length){if(steps.some(s=>s.what==='passed'||s.what==='agreed'))voiceOnly.push({id:b.id,num:billNum(b),title:shortNames(b)[0]?.title||b.title});continue;}
    const n=namesOf(b);
    const sameAs=[...new Set(shortNames(b).filter(x=>x.rank>=3).flatMap(x=>byShort.get(normTitle(x.title))||[]))].filter(id=>id!==b.id);
    const maybe=[...new Set(site.titles.filter(t=>t.key&&[n.headline,...n.aka].some(x=>normTitle(x)===t.key)).map(t=>t.id))];
    const subs=(subsOf.get(b.id)||[]).map(a=>({id:a.id,purpose:a.purpose,sponsor:a.sponsor?.id||null,date:a.intro||null}));
    const last=[...(b.steps||[])].reverse().find(s=>s.date<=to)||null;
    items.push({kind:'new',id:b.id,num:billNum(b),congress:b.c,title:n.headline,aka:n.aka,
      ...(n.renamed?{renamed:n.renamed}:{}),...(n.acronym?{acronym:n.acronym}:{}),
      // the same name on another bill means its text moved here only when this bill was renamed; otherwise it's a companion
      ...(sameAs.length?(n.renamed?{sameAs}:{companions:sameAs}):{}),...(subs.length?{substitute:subs}:{}),...(maybe.length?{maybeOnSite:maybe}:{}),
      status:lawStep&&lawStep.date<=to?'law':(b.steps||[]).some(s=>s.date<=to&&(s.what==='passed'||s.what==='agreed'))?'passed':'voted',
      ...(lawStep&&lawStep.date<=to?{law:`Public Law ${lawStep.law}`,date:lawStep.date}:{}),
      steps:(b.steps||[]).filter(s=>s.date<=to),last:last?{date:last.date,text:last.text}:b.latest||null,
      rolls:rolls.map(v=>rollLine(b,v)),area:b.area||null,
      summary:b.summary?b.summary.slice(0,600)+(b.summary.length>600?' …':''):null,
      sponsor:b.sponsor||null,links:{congress:congressUrl(b),actions:congressUrl(b)+'/all-actions',status:statusUrl(b)}});
  }
  const rank=x=>x.kind==='update'?(x.law?1:3):x.status==='law'?0:x.renamed||x.sameAs?1:2;
  items.sort((a,b)=>rank(a)-rank(b)||String(a.id).localeCompare(String(b.id),undefined,{numeric:true}));
  return {items,ruleOne:skipped,voiceOnly};
}

// The key a decision is kept under: a new bill once while it's moving and once more when it's law; an update per event.
export function itemKey(it){
  if(it.kind==='new')return `${it.id}|new|${it.status==='law'?'law':'moving'}`;
  return `${it.id}|update|${it.law?'law':''}|${(it.rolls||[]).map(r=>`${r.ch}${r.roll}`).join(',')}`;
}
// Adds the scan's items to the queue: anything already decided is left out, anything already waiting is refreshed.
export function addToQueue(queue,found,reviews){
  const decided=new Set((reviews.decisions||[]).map(d=>d.key)),items=[...(queue.items||[])];
  // roll calls already shown with a decided item (a bill approved for the tab isn't asked about its own votes again)
  const seenRolls=new Set((reviews.decisions||[]).flatMap(d=>(d.rolls||[]).map(r=>`${d.id}|${r}`)));
  let added=0;
  for(let it of found){
    if(it.kind==='update'){it={...it,rolls:(it.rolls||[]).filter(r=>!seenRolls.has(`${it.id}|${r.ch}${r.roll}`))};if(!it.rolls.length&&!it.law)continue;}
    const k=itemKey(it);if(decided.has(k))continue;
    // a rejected moving bill is asked about again only as a law
    const i=items.findIndex(x=>x.id===it.id&&x.kind===it.kind);
    if(i>=0){const old=items[i];items[i]={...it,rolls:[...(old.rolls||[]),...(it.rolls||[]).filter(r=>!(old.rolls||[]).some(o=>o.ch===r.ch&&o.roll===r.roll))],found:old.found};continue;}
    items.push({...it,found:queue.today||null});added++;
  }
  return {queue:{...queue,items:items.map((x,i)=>({...x,n:i+1}))},added};
}

// --- Decisions.
const AREA={'Environmental Protection':'Energy & environment','Energy':'Energy & environment','Labor and Employment':'Labor & workers',
  'Finance and Financial Sector':'Banking & finance','Crime and Law Enforcement':'Criminal justice & policing','Housing and Community Development':'Housing',
  'Economics and Public Finance':'Budget & fiscal policy','Taxation':'Budget & fiscal policy','Immigration':'Immigration & border',
  'International Affairs':'Foreign policy & defense','Armed Forces and National Security':'Foreign policy & defense','Health':'Health care',
  'Civil Rights and Liberties, Minority Issues':'Civil liberties','Foreign Trade and International Finance':'Trade & tariffs',
  'Transportation and Public Works':'Infrastructure & transportation','Science, Technology, Communications':'Technology & industrial policy'};
const MON=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const longDay=d=>`${MON[Number(d.slice(5,7))-1]} ${Number(d.slice(8,10))}, ${d.slice(0,4)}`;
const CH={H:'House',S:'Senate'};
// The stage line the tab reads (public/legislation-page.js billStatus: "Passed the House…").
export function stageOf(it){
  const parts=[];
  for(const s of it.steps||[]){
    if(s.what==='passed')parts.push(`Passed the ${CH[s.ch]} on ${longDay(s.date)}${s.roll?` (roll call ${s.roll})`:' by voice vote or unanimous consent'}`);
    else if(s.what==='agreed')parts.push(`The ${CH[s.ch]} agreed to the final version on ${longDay(s.date)}${s.roll?` (roll call ${s.roll})`:''}`);
    else if(s.what==='failed')parts.push(`Failed in the ${CH[s.ch]} on ${longDay(s.date)}${s.roll?` (roll call ${s.roll})`:''}`);
    else if(s.what==='vetoed')parts.push(`Vetoed on ${longDay(s.date)}`);
  }
  if(!parts.length&&(it.rolls||[]).length)return `Voted on in the ${CH[it.rolls[0].ch]} on ${longDay(it.rolls[0].date)} (roll call ${it.rolls[0].roll}); not passed.`;
  return parts.map((p,i)=>i?p[0].toLowerCase()+p.slice(1):p).join('; ')+'.';
}
// A new bill's entry for research.json billIndex, from its queue item. extraAka: other names a person checked.
export function entryOf(it,extraAka=[]){
  const aka=[...new Set([...(it.aka||[]),...extraAka].map(x=>String(x).trim()).filter(Boolean))];
  const notes=[];
  if(it.renamed)notes.push(`It was introduced as the ${it.renamed.from}; its name changed to the ${it.renamed.to} when its text was replaced${it.sameAs?.length?` (it now carries the text of ${it.sameAs.map(x=>billNum({c:+x.split('-')[0],t:x.split('-')[1],n:+x.split('-')[2]})).join(', ')})`:''}.`);
  notes.push('Its roll calls aren\'t on the key-vote list, so they don\'t count toward any score.');
  return Object.fromEntries(Object.entries({id:it.id,title:it.title,aka:aka.length?aka:undefined,
    status:it.status==='law'?'law':'not',law:it.status==='law'?it.law:undefined,date:it.status==='law'?it.date:undefined,
    stage:it.status==='law'?undefined:stageOf(it),area:AREA[it.area]||undefined,
    statusSrc:{t:`Congress.gov: ${it.num} (${ordinal(it.congress)} Congress), all actions`,u:it.links.actions},
    summary:it.summary||undefined,summarySrc:it.summary?{t:`CRS summary of ${it.num} (${ordinal(it.congress)} Congress), GovInfo bill status`,u:it.links.status}:undefined,
    note:notes.join(' ')}).filter(([,v])=>v!==undefined));
}
// Applies approved items to research.json. Returns {research, done: [lines]}.
export function applyApproved(items,research,{aka=[]}={}){
  const r=structuredClone(research);r.billIndex||=[];const done=[];
  for(const it of items){
    if(it.kind==='new'){
      if(r.billIndex.some(e=>e.id===it.id)){done.push(`${it.num}: already on the tab, left as it is`);continue;}
      r.billIndex.push(entryOf(it,aka));done.push(`${it.num} (${it.title}) added to the Legislation tab`);
    }else{
      const e=r.billIndex.find(x=>x.id===it.site);
      if(e&&it.law&&e.status!=='law'){Object.assign(e,{status:'law',law:it.law,date:it.date});delete e.stage;done.push(`${it.num}: now shows as ${it.law}`);}
      if((it.rolls||[]).length)done.push(`${it.num}: roll call${it.rolls.length>1?'s':''} ${it.rolls.map(v=>`${CH[v.ch]} ${v.roll}`).join(', ')} noted (adding to the key-vote list is a separate step, since it changes scores)`);
    }
  }
  return {research:r,done};
}
export function decide(queue,reviews,nums,decision,at){
  const pick=new Set(nums),chosen=(queue.items||[]).filter(x=>pick.has(x.n)),left=(queue.items||[]).filter(x=>!pick.has(x.n));
  return {chosen,queue:{...queue,items:left.map((x,i)=>({...x,n:i+1}))},
    reviews:{...reviews,decisions:[...(reviews.decisions||[]),...chosen.map(x=>({key:itemKey(x),decision,at,id:x.id,title:x.title,rolls:(x.rolls||[]).map(r=>`${r.ch}${r.roll}`)}))]}};
}
export function describe(it){
  const rolls=(it.rolls||[]).map(v=>`   ${CH[v.ch]} roll call ${v.roll}, ${v.date}${v.what?`: ${v.what}`:''} ${v.url}`).join('\n');
  if(it.kind==='update')return `${it.n}. ${it.num}, already on the tab as "${it.title}": ${[it.law?`became ${it.law} on ${it.date}`:null,(it.rolls||[]).length?`${it.rolls.length} new roll call${it.rolls.length>1?'s':''}`:null].filter(Boolean).join('; ')}\n${rolls}`;
  const flags=[it.renamed?`RENAMED: introduced as "${it.renamed.from}"`:null,it.sameAs?.length?`same name as ${it.sameAs.join(', ')} (its text likely moved here)`:null,it.companions?.length?`companion bill${it.companions.length>1?'s':''} with the same name: ${it.companions.join(', ')}`:null,
    it.substitute?.length?`text replaced by ${it.substitute.map(a=>a.id).join(', ')}`:null,it.aka?.length?`also called: ${it.aka.join('; ')}`:null,
    it.acronym?`suggested short form (not in records; check it's used): ${it.acronym}`:null,it.maybeOnSite?.length?`a bill on the tab has this name: ${it.maybeOnSite.join(', ')}`:null].filter(Boolean);
  return `${it.n}. ${it.num}: ${String(it.title).replace(/[.\s]+$/,'')}. ${it.status==='law'?`Became ${it.law} on ${it.date}.`:it.last?`Latest: ${it.last.text} (${it.last.date})`:''}\n${flags.map(f=>`   ${f}`).join('\n')}${flags.length?'\n':''}${rolls}${rolls?'\n':''}   ${it.links.congress}`;
}

// --- Reading the index.
function readJsonl(f){try{return fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l));}catch{return null;}}
export function readIndex(root,congresses){
  const bills=[],amendments=[],missing=[];let newest=0;
  for(const c of congresses)for(const t of Object.keys(TYPE)){
    const f=path.join(root,'.local','bills',`${c}-${t}.jsonl`),rows=readJsonl(f);
    if(!rows){missing.push(`${c}-${t}`);continue;}
    newest=Math.max(newest,fs.statSync(f).mtimeMs);bills.push(...rows);
    amendments.push(...(readJsonl(path.join(root,'.local','amendments',`${c}-${t}.jsonl`))||[]));
  }
  return {bills,amendments,missing,newest:newest?new Date(newest):null};
}
const congressOf=d=>Math.floor((d.getUTCFullYear()-1789)/2)+1;

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));}catch{return d;}};
  const write=(f,d,indent=1)=>fs.writeFileSync(path.join(ROOT,f),JSON.stringify(d,null,indent)+'\n');
  const args=process.argv.slice(2),arg=k=>{const i=args.indexOf(k);return i<0?null:args[i+1]||'';};
  const today=new Date().toISOString().slice(0,10);
  const queue=read(QUEUE,{note:'Bills that moved in Congress and aren\'t on the Legislation tab, and new roll calls on the ones that are, waiting for review (npm run bills:scan -- --list). Nothing here is on the site.',checked:null,items:[]});
  const reviews=read(REVIEWS,{note:'Every decision on the new-legislation queue, so a decided item never comes back.',decisions:[]});
  const nums=s=>String(s).split(',').map(Number).filter(Number.isInteger);
  if(args.includes('--list')){console.log(queue.items.length?queue.items.map(describe).join('\n\n'):'Nothing waiting.');process.exit(0);}
  if(arg('--approve')!==null||arg('--reject')!==null){
    const approve=arg('--approve')!==null,r=decide(queue,reviews,nums(arg(approve?'--approve':'--reject')),approve?'approved':'rejected',today);
    if(!r.chosen.length){console.log('No item with that number. npm run bills:scan -- --list shows them.');process.exit(1);}
    if(approve){
      const aka=arg('--aka')?arg('--aka').split(/\s*;\s*/).filter(Boolean):[];
      const out=applyApproved(r.chosen,read(RESEARCH),{aka});write(RESEARCH,out.research,2);
      for(const d of out.done)console.log(d);
    }
    write(QUEUE,r.queue);write(REVIEWS,r.reviews);
    console.log(`${approve?'Approved':'Rejected'}: ${r.chosen.map(x=>x.num).join(', ')}. ${r.queue.items.length} still waiting.`);process.exit(0);
  }
  const until=arg('--until')||today,dry=args.includes('--dry');
  const from=arg('--since')||new Date(queue.checked?Math.max(Date.parse(queue.checked)-DAY,Date.parse(until)-21*DAY):Date.parse(until)-10*DAY).toISOString().slice(0,10);
  const cs=[...new Set([congressOf(new Date(from)),congressOf(new Date(until))])];
  const idx=readIndex(ROOT,cs);
  if(!idx.bills.length){console.log(`The bill index for the ${cs.map(ordinal).join(' and ')} Congress isn't here yet (npm run bills:index -- --from ${cs[0]} --to ${cs.at(-1)}). Nothing was scanned; the window stays open.`);process.exit(1);}
  if(idx.missing.length)console.log(`Not in the index yet: ${idx.missing.join(', ')}. Those kinds weren't scanned.`);
  if(idx.newest&&Date.parse(until)-idx.newest>3*DAY)console.log(`The bill index was last read ${idx.newest.toISOString().slice(0,10)}; anything after that isn't in it yet.`);
  const r=scanBills(idx.bills,{from,to:until,research:read(RESEARCH),amendments:idx.amendments});
  const q=addToQueue({...queue,today},r.items,reviews);
  console.log(`New-legislation scan, ${from} to ${until}: ${r.items.length} found, ${q.added} newly queued for review. Rule 1 left out ${r.ruleOne.length}; ${r.voiceOnly.length} passed by voice vote or unanimous consent only (Rule 2, not queued yet).`);
  for(const it of q.queue.items.filter(x=>r.items.some(y=>y.id===x.id&&y.kind===x.kind)))console.log('\n'+describe(it));
  if(r.ruleOne.length)console.log(`\nLeft out by Rule 1:\n${r.ruleOne.map(x=>`  ${x.num} ${x.title}: ${x.why}`).join('\n')}`);
  if(dry){console.log('\n(--dry: nothing saved)');process.exit(0);}
  const {today:_,...saved}=q.queue;
  write(QUEUE,{...saved,checked:until,ruleOne:r.ruleOne,voiceOnly:r.voiceOnly});
  if(q.added)console.log(`\nWaiting: npm run bills:scan -- --list, then --approve N or --reject N.`);
}
