// The 2028 announcements scan (since Dec. 9, 2026): npm run race:2028:scan, daily through scripts/autopilot.mjs (weekly until Dec. 10).
// Claude searches the news (the API's web search tool; needs ANTHROPIC_API_KEY in .dev.vars) for what was announced since
// the last scan: presidential launches, exploratory committees, people saying they're weighing a run, people saying they
// won't run, news outlets naming possible candidates, members of Congress retiring or running again in 2028, and announced
// 2028 challengers for the Senate and the House. Every item needs a dated news link.
// Nothing goes on the site by itself. Each item is checked here first, then waits in data/race-2028-queue.json:
//   - its link is read: a page that doesn't exist (404, 410) or doesn't name the person is dropped as unsupported;
//     a page that refuses to be read (a paywall's 403) is kept and marked "link not read" for the reviewer.
//   - its date must fall in the window and not be in the future; Wikipedia never counts as the source (docs/RACE_2028.md).
//   - a profile id is set only when first name, last name and state all match one sitting member or member-elect, and a
//     House item's district matches too; the same last name with a different first name is flagged as a namesake.
//   - anything already on the page, already queued or already decided is skipped. Someone already in Considering isn't
//     queued again as Media speculated; someone in Media speculated who now speaks for themselves is (it moves them up).
// Decisions (data/race-2028-reviews.json keeps every one, so a decided item never comes back):
//   npm run race:2028:scan -- --list              what's waiting
//   npm run race:2028:scan -- --approve 1,3       onto the page: presidential items into data/race-2028.json (then the page
//                                                 is rebuilt from the saved FEC copy), congressional ones into the seats list
//                                                 of public/race-2028-congress.json (the Congressional map's file)
//   npm run race:2028:scan -- --reject 2          never shown, never asked again
//   npm run race:2028:scan -- --reply saved.json  check and queue a reply saved by hand (no API call)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {buildRace} from './build-race-2028.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const QUEUE='data/race-2028-queue.json',REVIEWS='data/race-2028-reviews.json',PEOPLE='data/race-2028.json',
  CONGRESS='public/race-2028-congress.json',MODEL=process.env.RACE_SCAN_MODEL||'claude-opus-5-5';
export const PRESIDENT_KINDS=['launch','exploratory','considering','media','off'],CONGRESS_KINDS=['challenger','retiring','running'];
const KINDS=new Set([...PRESIDENT_KINDS,...CONGRESS_KINDS]);
const DAY=864e5;

export const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
const SUFFIX=/^(jr|sr|ii|iii|iv)$/;
export function nameParts(name){
  const w=norm(name).split(' ').filter(x=>x&&!SUFFIX.test(x));
  return {first:w[0]||'',last:w.at(-1)||''};
}
// The key that says two items are the same news: who, what kind, and where.
export function itemKey(it){
  const where=PRESIDENT_KINDS.includes(it.kind)?'president':`${it.chamber}-${it.state||''}-${it.chamber==='house'?(it.district??''):''}`;
  return `${norm(it.name)}|${it.kind}|${where}`;
}

// --- What we ask Claude, in three searches: the presidency, the Senate, the House.
const RULES=`You find 2028 U.S. election announcements in the news for a nonpartisan site. Search the web, then answer with ONLY a JSON array (no prose), each element:
{"kind": one of "launch" (announced a run for president), "exploratory" (formed a presidential exploratory committee), "considering" (their OWN quoted words that they are weighing a presidential run), "media" (a news outlet names them as a possible presidential candidate; not their own words), "off" (said they won't run for president), "retiring" (a sitting member of Congress said they won't seek re-election in 2028), "running" (a sitting member of Congress said they will run for re-election in 2028), "challenger" (someone announced a 2028 run for a U.S. Senate or House seat they don't hold),
 "name": full name, "party": "D", "R" or "O", "role": their current job,
 "chamber": "senate" or "house" (congressional kinds only), "state": two-letter code (congressional kinds only), "district": House district number, 0 for at-large (House only),
 "quote": their exact words, copied from the article (required for considering, off, retiring, running, launch when quoted), "date": "YYYY-MM-DD" the announcement was published, "source": outlet name, "url": the article's link}
Rules: only announcements published in the date window given. Every item needs the article's own URL, never Wikipedia, never a search page. Never invent a quote: copy it exactly or leave it out. "I never rule anything out" or "we'll see" is not considering. Leave out anything you aren't sure of. If nothing qualifies, answer [].`;
export function prompts(from,to){
  const w=`Date window: ${from} to ${to}.`;
  return [
    `${w} Find: 2028 presidential campaign launches, exploratory committees, people saying in their own words they are considering a 2028 presidential run, people saying they won't run for president in 2028, and people news outlets newly name as possible 2028 presidential candidates.`,
    `${w} Find: U.S. senators up in 2028 who announced they will retire or won't seek re-election, senators who said they will run again in 2028, and candidates who announced a run for a U.S. Senate seat in 2028 (kinds retiring, running, challenger).`,
    `${w} Find: U.S. House members who announced they won't seek re-election in 2028 (retiring, or leaving to run for another office), and candidates who announced a 2028 run for a U.S. House seat (kinds retiring, challenger). Give the state and district.`,
  ];
}

// One call to the Anthropic Messages API with the web search tool, continued while the server pauses a long turn.
export async function askClaude(prompt,{key=process.env.ANTHROPIC_API_KEY,model=MODEL,fetchFn=fetch}={}){
  const messages=[{role:'user',content:prompt}];
  for(let turn=0;turn<5;turn++){
    const r=await fetchFn('https://api.anthropic.com/v1/messages',{method:'POST',
      headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},
      body:JSON.stringify({model,max_tokens:16000,system:RULES,output_config:{effort:'medium'},
        tools:[{type:'web_search_20260318',name:'web_search',max_uses:10}],messages})});
    if(!r.ok)throw new Error(`Anthropic API ${r.status}: ${(await r.text()).slice(0,200)}`);
    const m=await r.json();
    if(m.stop_reason==='pause_turn'){messages.push({role:'assistant',content:m.content});continue;}
    if(m.stop_reason==='refusal')return {items:[],note:'declined'};
    const text=(m.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n');
    return {items:parseReply(text),searches:m.usage?.server_tool_use?.web_search_requests||0};
  }
  throw new Error('the search kept pausing (5 turns)');
}
// The reply as items: the JSON array in it, or [] when there's none to read (said so by the caller).
export function parseReply(text){
  const s=String(text||''),a=s.indexOf('['),b=s.lastIndexOf(']');
  if(a<0||b<a)return [];
  try{const v=JSON.parse(s.slice(a,b+1));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];}catch{return [];}
}

// --- The checks.
const ISO=/^\d{4}-\d{2}(-\d{2})?$/;
// Is the item well formed, sourced and in the window? Returns the reason it isn't, or null.
export function problem(it,{from,to}){
  if(!KINDS.has(it.kind))return `unknown kind "${it.kind}"`;
  if(!it.name||nameParts(it.name).last.length<2)return 'no name';
  if(!/^https:\/\//.test(it.url||''))return 'no link';
  if(/wikipedia\.org/i.test(it.url))return 'Wikipedia is never the source';
  if(!ISO.test(it.date||''))return 'no date';
  if(it.date.length===10&&(it.date<from||it.date>to))return `dated ${it.date}, outside ${from} to ${to}`;
  if(['considering','off','retiring','running'].includes(it.kind)&&!String(it.quote||'').trim())return 'needs their own words';
  if(CONGRESS_KINDS.includes(it.kind)){
    if(!['senate','house'].includes(it.chamber))return 'no chamber';
    if(!/^[A-Z]{2}$/.test(it.state||''))return 'no state';
    if(it.chamber==='house'&&!Number.isInteger(it.district))return 'no district';
  }
  return null;
}
// The roster: sitting senators and House members, and the members-elect (they hold the seats up in 2028).
export function rosterFrom({senate,house,elect}){
  return [...(senate?.senators||[]).map(p=>({...p,chamber:'senate'})),...(house?.members||[]).map(p=>({...p,chamber:'house'})),
    ...(elect?.members||[]).map(p=>({...p,chamber:p.district==null?'senate':'house'}))];
}
// Common short forms of first names, so "Chuck Schumer" finds Charles E. Schumer. Only these: a different first name
// is never guessed to be the same person.
export const NICKNAMES={chuck:['charles'],charlie:['charles'],bob:['robert'],bobby:['robert'],rob:['robert'],bill:['william'],billy:['william'],
  will:['william'],mike:['michael'],nick:['nicholas'],jim:['james'],jimmy:['james'],tom:['thomas'],dick:['richard'],rick:['richard'],
  dan:['daniel'],danny:['daniel'],joe:['joseph'],ted:['edward','theodore'],ed:['edward'],pat:['patrick','patricia'],liz:['elizabeth'],
  beth:['elizabeth'],kate:['katherine','kathryn','catherine'],chris:['christopher','christine'],tim:['timothy'],ben:['benjamin'],
  ron:['ronald'],don:['donald'],steve:['stephen','steven'],andy:['andrew'],greg:['gregory'],jeff:['jeffrey'],matt:['matthew'],
  sam:['samuel'],tony:['anthony'],jerry:['gerald','jerome'],larry:['lawrence'],hank:['henry'],abe:['abraham'],becky:['rebecca'],
  debbie:['deborah'],sue:['susan'],jenny:['jennifer'],val:['valerie']};
export function firstMatches(first,rosterName){
  const words=norm(rosterName).split(' ');
  return words.includes(first)||(NICKNAMES[first]||[]).some(f=>words.includes(f))||words.some(w=>(NICKNAMES[w]||[]).includes(first));
}
// Who the item is on the site: {id} when first name, last name and state match one person (and the district, for a
// sitting member's House seat); {namesake} when only the last name matches; {} otherwise.
export function matchPerson(it,roster){
  const {first,last}=nameParts(it.name);
  const sameLast=roster.filter(p=>nameParts(p.name).last===last&&(!it.state||p.state===it.state));
  const same=sameLast.filter(p=>firstMatches(first,p.name));
  const seat=same.filter(p=>!(it.kind==='retiring'||it.kind==='running')||it.chamber!=='house'||p.chamber!=='house'||p.district===it.district);
  const ids=[...new Set(seat.map(p=>p.id))];
  if(ids.length===1)return {id:ids[0]};
  if(ids.length>1)return {ambiguous:ids};
  if(sameLast.length)return {namesake:sameLast.map(p=>`${p.name} (${p.state}${p.district!=null&&p.chamber==='house'?'-'+p.district:''})`)};
  return {};
}
// Has this news already been put on the page? Presidential: by name in the curated lists (Media speculated only
// counts against someone who isn't already listed anywhere). Congressional: the same item in the seats list.
export function alreadyShown(it,people,congress){
  const n=norm(it.name),has=l=>(l||[]).some(p=>norm(p.name)===n);
  if(it.kind==='media')return has(people.considering)||has(people.media)||has(people.off);
  if(['considering','exploratory','launch'].includes(it.kind))return has(people.considering)||has(people.off);
  if(it.kind==='off')return has(people.off);
  return (congress?.seats||[]).some(s=>itemKey(s)===itemKey(it));
}
// The page's text, or why it couldn't be read.
export async function readLink(url,fetchFn=fetch){
  try{
    const r=await fetchFn(url,{redirect:'follow',signal:AbortSignal.timeout(20000),headers:{'user-agent':'Mozilla/5.0 (public-ledger 2028 scan)'}});
    if(r.status===404||r.status===410)return {gone:r.status};
    if(!r.ok)return {unread:r.status};
    return {text:norm((await r.text()).replace(/<[^>]+>/g,' '))};
  }catch(e){return {unread:e.name==='TimeoutError'?'timeout':'unreachable'};}
}

// Check every item and add the good ones to the queue. Returns {queue, kept, dropped:[{item,why}]}.
export async function screen(items,{from,to,people,congress,roster,queue,reviews,fetchFn=fetch}){
  const seen=new Set([...(queue.items||[]).map(itemKey),...(reviews.decisions||[]).map(d=>d.key)]);
  const kept=[],dropped=[];
  for(const raw of items){
    const it={...raw,party:['D','R','O'].includes(raw.party)?raw.party:'O',district:raw.district==null||raw.district===''?null:Number(raw.district)};
    if(PRESIDENT_KINDS.includes(it.kind)){delete it.chamber;delete it.state;delete it.district;}
    else if(it.chamber==='senate')it.district=null;
    const why=problem(it,{from,to});
    if(why){dropped.push({item:raw,why});continue;}
    const key=itemKey(it);
    if(seen.has(key)){dropped.push({item:raw,why:'already queued or decided'});continue;}
    if(alreadyShown(it,people,congress)){dropped.push({item:raw,why:'already on the page'});continue;}
    const page=await readLink(it.url,fetchFn);
    if(page.gone){dropped.push({item:raw,why:`link gone (${page.gone})`});continue;}
    if(page.text&&!page.text.includes(nameParts(it.name).last)){dropped.push({item:raw,why:'the linked page doesn\'t name them'});continue;}
    const m=matchPerson(it,roster);
    const row={...it,id:m.id||null,found:to,link:page.text?'read':`not read (${page.unread})`};
    if(m.namesake)row.namesake=m.namesake;
    if(m.ambiguous)row.ambiguous=m.ambiguous;
    if((it.kind==='retiring'||it.kind==='running')&&!m.id)row.warn='not matched to a sitting member';
    seen.add(key);kept.push(row);
  }
  const all=[...(queue.items||[]),...kept];
  return {queue:{...queue,checked:to,items:all.map((x,i)=>({...x,n:i+1}))},kept,dropped};
}

// --- Decisions.
const entryOf=it=>Object.fromEntries(Object.entries({party:it.party,name:it.name,id:it.id||undefined,role:it.role||undefined,
  quote:it.quote||undefined,said:it.kind==='launch'?'announced a run for president':it.kind==='exploratory'?'formed an exploratory committee':undefined,
  date:it.date,source:it.source,url:it.url}).filter(([,v])=>v!==undefined));
// Puts approved items on the page's data. Returns {people, congress}.
export function applyApproved(items,people,congress,today){
  const p=structuredClone(people),c=structuredClone(congress||{seats:[]});c.seats||=[];
  const drop=(list,n)=>(list||[]).filter(x=>norm(x.name)!==n);
  for(const it of items){
    const n=norm(it.name),e=entryOf(it);
    if(['launch','exploratory','considering'].includes(it.kind)){p.media=drop(p.media,n);p.considering=[...drop(p.considering,n),e];}
    else if(it.kind==='media')p.media=[...drop(p.media,n),e];
    else if(it.kind==='off'){p.considering=drop(p.considering,n);p.media=drop(p.media,n);const{quote,...rest}=e;p.off=[...drop(p.off,n),{...rest,said:quote||it.said||'said they won\'t run for president'}];}
    else c.seats=[...c.seats.filter(s=>itemKey(s)!==itemKey(it)),{chamber:it.chamber,state:it.state,district:it.chamber==='house'?it.district:null,
      kind:it.kind,name:it.name,id:it.id||null,party:it.party,quote:it.quote||null,date:it.date,source:it.source,url:it.url}];
    // A name that was waiting for a source leaves the waiting list once it has one.
    for(const col of ['considering','media'])for(const k of Object.keys(p.checking?.[col]||{}))p.checking[col][k]=p.checking[col][k].filter(x=>norm(x.replace(/\s*\(.*$/,''))!==n);
  }
  if(items.some(it=>PRESIDENT_KINDS.includes(it.kind)))p.checked=today;
  if(items.some(it=>CONGRESS_KINDS.includes(it.kind)))c.checked=today;
  return {people:p,congress:c};
}
export function decide(queue,reviews,nums,decision,at){
  const pick=new Set(nums),chosen=(queue.items||[]).filter(x=>pick.has(x.n)),left=(queue.items||[]).filter(x=>!pick.has(x.n));
  return {chosen,queue:{...queue,items:left.map((x,i)=>({...x,n:i+1}))},
    reviews:{...reviews,decisions:[...(reviews.decisions||[]),...chosen.map(x=>({key:itemKey(x),decision,at,name:x.name,kind:x.kind,url:x.url}))]}};
}
export function describe(it){
  const where=PRESIDENT_KINDS.includes(it.kind)?'President':it.chamber==='senate'?`Senate, ${it.state}`:`House, ${it.state}-${it.district}`;
  const flags=[it.id?`profile: ${it.id}`:'no profile (Waiting)',it.link!=='read'?`link ${it.link}`:null,it.namesake?`same last name on the site, not linked: ${it.namesake.join(', ')}`:null,
    it.ambiguous?`more than one match: ${it.ambiguous.join(', ')}`:null,it.warn||null].filter(Boolean).join('; ');
  return `${it.n}. ${it.name} (${it.party}), ${it.kind}, ${where}. ${it.quote?`"${it.quote}" `:''}${it.source}, ${it.date}: ${it.url}\n   ${flags}`;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));}catch{return d;}};
  const write=(f,d)=>fs.writeFileSync(path.join(ROOT,f),JSON.stringify(d,null,1)+'\n');
  const args=process.argv.slice(2),arg=k=>{const i=args.indexOf(k);return i<0?null:args[i+1]||'';};
  const today=new Date().toISOString().slice(0,10);
  let queue=read(QUEUE,{note:'2028 announcements waiting for review (npm run race:2028:scan -- --list). Nothing here is on the site.',checked:null,items:[]});
  const reviews=read(REVIEWS,{note:'Every decision on a 2028 announcement, so a decided one is never asked again.',decisions:[]});
  const nums=s=>String(s).split(',').map(Number).filter(Number.isInteger);
  if(args.includes('--list')){
    console.log(queue.items.length?queue.items.map(describe).join('\n'):'Nothing waiting.');process.exit(0);}
  if(arg('--approve')!==null||arg('--reject')!==null){
    const approve=arg('--approve')!==null,r=decide(queue,reviews,nums(arg(approve?'--approve':'--reject')),approve?'approved':'rejected',today);
    if(!r.chosen.length){console.log('No item with that number. npm run race:2028:scan -- --list shows them.');process.exit(1);}
    if(approve){
      const people=read(PEOPLE),congress=read(CONGRESS,{seats:[]}),out=applyApproved(r.chosen,people,congress,today);
      if(r.chosen.some(it=>PRESIDENT_KINDS.includes(it.kind))){
        write(PEOPLE,out.people);write('public/race-2028.json',buildRace(out.people,read('data/race-2028-fec.json')));}
      if(r.chosen.some(it=>CONGRESS_KINDS.includes(it.kind)))write(CONGRESS,out.congress);
    }
    write(QUEUE,r.queue);write(REVIEWS,r.reviews);
    console.log(`${approve?'Approved':'Rejected'}: ${r.chosen.map(x=>x.name).join(', ')}. ${r.queue.items.length} still waiting.`);process.exit(0);
  }
  // The window: from the last scan (a day of overlap), at most 21 days back; 10 days the first time.
  const from=new Date(queue.checked?Math.max(Date.parse(queue.checked)-DAY,Date.now()-21*DAY):Date.now()-10*DAY).toISOString().slice(0,10);
  let items=[];
  if(arg('--reply')){items=parseReply(fs.readFileSync(arg('--reply'),'utf8'));}
  else{
    if(!process.env.ANTHROPIC_API_KEY){console.log('The 2028 scan needs ANTHROPIC_API_KEY in .dev.vars (the same key as the promise finder). Nothing was searched.');process.exit(0);}
    let failed=0;
    for(const p of prompts(from,today)){
      try{const r=await askClaude(p);items.push(...r.items);console.log(`Searched (${r.searches||0} searches): ${r.items.length} items.`);}
      catch(e){failed++;console.log(`A search failed: ${e.message}`);if(/Anthropic API (401|403)/.test(e.message))break;}
    }
    if(failed===3){console.log('Every search failed; the window stays open for next time.');process.exit(1);}
  }
  const roster=rosterFrom({senate:read('public/senate.json'),house:read('public/house.json'),elect:read('public/members-elect.json')});
  const r=await screen(items,{from,to:today,people:read(PEOPLE),congress:read(CONGRESS,{seats:[]}),roster,queue,reviews});
  write(QUEUE,r.queue);
  console.log(`2028 scan, ${from} to ${today}: ${items.length} found, ${r.kept.length} queued for review, ${r.dropped.length} left out.`);
  for(const d of r.dropped)console.log(`  Left out: ${d.item?.name||'?'} (${d.item?.kind||'?'}): ${d.why}`);
  if(r.kept.length)console.log(`\nWaiting (npm run race:2028:scan -- --approve N, or --reject N):\n${r.kept.map(k=>describe(r.queue.items.find(x=>itemKey(x)===itemKey(k)))).join('\n')}`);
}
