// Trustworthy: every promise a profiled politician made to voters, and whether they kept it.
//
// The promises are the statements tagged to the alignment questions (data/question-statements.json: campaign websites,
// campaign posts, speeches, press releases) whose words commit them to something: "I will…", "I'll vote to…", "Jon will
// defend…", "I support a ban on…". A short quote cut from a longer list ("…legalize cannabis…") is read in its full
// sentence from their campaign text (data/campaign-text/<id>.json), which has to make the commitment. Descriptions of
// their record ("has fought for…"), calls on others ("the President should…") and the like are not promises.
// What they did afterward is their record on the same questions (public/question-evidence/<bioguide>.json: each bill
// they sponsored or cosponsored and each deciding vote, with the side it takes), dated after the promise. Earlier
// actions are background. A bill failing doesn't count against them; only their own vote or (co)sponsorship does.
//   kept         every action after the promise went its way, on at least 2 bills; or a clear majority: at least 5 bills
//                its way and at least 80% of the bills (rule clear-majority)
//   broken       their own votes went against it: every action after the promise did (on at least 2 bills), or a reversal (after acting its
//                way, at least 2 later bills went against it and none its way since)
//   alleged      allegedly broken: no bill introduced, (co)sponsored or voted on in the GRACE_MONTHS they held office
//                after the promise (or after taking office, for a promise made as a candidate), while others in their
//                chamber acted on the question (activityIndex: every member's question evidence). It counts the same as
//                broken; the reason says whether they have said anything on it since.
//   unclear      some actions each way (often a bill that mixed several things): a reviewer decides
//   (kept also: rule joined-this-congress, rule B; not-tested also: rule no-record, rule A, when nobody else in their chamber acted either)
//   no-action    in office, nothing on it yet, and the grace months haven't run out (the date they do is shown)
//   not-tested   not in Congress (a candidate, a member-elect, or out of office) while the promise could be acted on
//                or only one bill on it since the promise, every action on it the same way (rule one-bill)
// A reviewer can settle any promise in data/promise-reviews.json, keyed "<first question>@<date>":
//   kept, partly (partially kept, ½: they acted on part of it, like a bill for $12 when they promised $15, or a
//   compromised version; "step" and "compromise" from before are read as partly), broken, alleged, unclear, no-action, not-tested, not-a-promise (left out), promise (a statement the wording test missed);
//   each with "why", shown on the profile, and the date it was reviewed.
// Writes public/promises.json. Run after npm run statements:record and npm run bills:record.
// Since Nov. 26, 2026 every sitting senator and House member is judged too, from their tagged floor speeches. Their
// promises are in public/promises.json only as what the grade needs (compactPromise), and in full in
// public/promises/<id>.json, which their profile reads when Trustworthy opens, so the home page stays quick.
//   npm run promises:build
//   npm run promises:build -- --today 2026-11-13   judge as of a given day
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sentences,commitmentIn} from '../src/promise-finder.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const GRACE_MONTHS=6;
export const CLEAR_SHARE=0.8;
export const JOINED_MIN=2;
// The day this Congress began: the Jan. 3 of the latest odd year on or before today.
export const congressStart=today=>{const y=+String(today||'').slice(0,4);if(!y)return '9999-12-31';const odd=y%2?y:y-1;return `${odd}-01-03`;};
export const STATUSES=['kept','partly','broken','alleged','unclear','no-action','not-tested'];
const MERGED={step:'partly',compromise:'partly'};
const REVIEWABLE=new Set([...STATUSES,...Object.keys(MERGED),'not-a-promise','promise']);
const norm=s=>String(s||'').toLowerCase().replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
const fmt=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).replace(/^(\w{3}) /,(m,a)=>a==='May'?'May ':`${a}. `).replace(/^Jun\. /,'June ').replace(/^Jul\. /,'July ').replace(/^Sep\. /,'Sept. ');
export const addMonths=(d,n)=>{const t=new Date(d+'T12:00:00Z');const day=t.getUTCDate();t.setUTCDate(1);t.setUTCMonth(t.getUTCMonth()+n);
  const last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();t.setUTCDate(Math.min(day,last));return t.toISOString().slice(0,10);};
const monthsBetween=(a,b)=>{const x=new Date(a+'T12:00:00Z'),y=new Date(b+'T12:00:00Z');return (y.getUTCFullYear()-x.getUTCFullYear())*12+y.getUTCMonth()-x.getUTCMonth()-(y.getUTCDate()<x.getUTCDate()?1:0);};
const plural=(n,w,ws=w+'s')=>`${n} ${n===1?w:ws}`;

// Does a sentence commit its speaker to something? First person ("I will", "I'll vote", "we will", "I support"), the
// campaign writing about them ("Jon will", "He will support", "Ossoff vows to") — not their record ("has fought",
// "voted", "introduced"), and not others ("the President should"). Returns null, or {reactive}: a promise to oppose,
// defend or protect against something is only tested when that something comes up, so doing nothing doesn't break it.
const APOS=`['’]`,esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const ADV=String.raw`(?:(?:also|always|still|firmly|strongly|fully|proudly|vigorously|immediately|continue to|never|not)\s+)*`;
const FUT=String.raw`(?:will|shall|(?:am|are|is) going to|plans? to|intends? to|pledges? to|promises? to|vows? to|commits? to|(?:am|are|is) committed to|(?:am|are|is) determined to|wants? to)`;
const NOW=String.raw`(?:supports?|opposes?|backs?|stands? (?:with|for|against|up for)|(?:am|are|is) fighting (?:for|to|against))`;
const subjects=names=>[String.raw`I|[Ww]e|He|She`,...names.filter(Boolean).map(esc)].join('|');
const PROMISE=new Map();
function promiseRe(names){const k=names.join('|');if(!PROMISE.has(k))PROMISE.set(k,new RegExp(String.raw`\b(?:${subjects(names)})(?:${APOS}(?:ll|m going to|m committed to|re going to)\s+${ADV}|\s+${ADV}(?:${FUT}\s+${ADV}|(?=${NOW}\b)))(\w+(?:\s+\w+)?)`));return PROMISE.get(k);}
const REACTIVE=/^(?:defend|oppose|opposes|protect|preserve|safeguard|resist|reject|block|stop|fight against|fight any|stand against|stand up to|vote against|never|not)\b/i;
// "pledge to oppose any bill…", "I'll stand up to the politicians who…": a promise to oppose, wherever in the sentence.
const REACTIVE_ANY=new RegExp(String.raw`\b(?:will|${APOS}ll|pledge to|vow to|promise to|commit(?:ted)? to)\s+(?:always\s+|never\s+|vigorously\s+|continue to\s+)?(?:oppose|defend|protect|block|stop|resist|reject|fight (?:any|against)|stand up to|stand against)\b`,'i');
export function promiseWords(text,names=[]){
  const s=String(text||''),m=promiseRe(names.filter(Boolean)).exec(s);
  if(m)return {reactive:REACTIVE.test(m[1])||REACTIVE_ANY.test(s)||/\b(?:never|not)\s+$/i.test(s.slice(0,m.index+m[0].length-m[1].length))};
  // The promise finder's own test (floor speeches and posts): "I urge my colleagues to support…", "I won't vote for…".
  for(const name of [null,...names.filter(Boolean)]){const c=commitmentIn(s,name);if(c&&c.kind==='promise')return {reactive:c.side==='against'};}
  return null;
}
// The full sentence a short quote was cut from, in their campaign text (null when the quote is a sentence itself or
// isn't found there).
export function fullSentence(quote,docs){
  const q=norm(quote);if(!q||q.split(' ').length>=12)return null;
  for(const d of docs||[])for(const line of String(d.text||'').split(/\n+/))for(const sen of sentences(line))if(norm(sen).includes(q)&&norm(sen)!==q)return sen.trim();
  return null;
}
const campaignDocs=c=>(c?.campaigns||[]).flatMap(k=>[...(k.pages||[]),...(k.posts||[])]).filter(p=>p.text);

// Which chamber an action was in: a Senate bill, resolution or amendment, or a Senate roll call ("…#S117-74"), or else
// the House.
export const chamberOfRef=ref=>/#S|^\d+-s(?:j?res|conres|amdt)?-/.test(String(ref))?'S':'H';
// When they could act, and where: the time they've held a seat in Congress, from the House and Senate directories
// (sitting members) or their record (a former member: their first to last action on file, in the chamber most of them
// were in). dirs: Map bioguide -> {since, chamber}. elect: true for a 2026 winner who hasn't taken office yet (a former
// member keeps their old window too, for promises made while they served).
// State legislators (since Dec. 2, 2026): someone with no record in Congress has their promises checked against their
// state legislature record: their tagged state bills (public/question-state.json, {question: [[side, kind, date, bill,
// link, what they did]]}) as actions [ref "state:<bill>", s|c|y|n, date, side, {t: bill, u: link}], one count per bill as
// in Congress. Nothing on file shows what the rest of their legislature did, so a promise with no action of theirs waits
// for a reviewer (allegedly broken counts only once one confirms it).
export function stateEvidence(items){
  const out={};
  for(const [q,list] of Object.entries(items||{}))for(const [side,kind,date,bill,link,why] of list||[]){
    if(!date||![0,1].includes(side))continue;
    (out[q]||=[]).push([`state:${bill}`,kind==='s'||kind==='c'?kind:/^Voted no/i.test(why||'')?'n':'y',date,side,{t:bill,u:link||null}]);}
  return out;
}
// A new Congress starts on Jan. 3: the next Jan. 3 on or after today.
export const takesOfficeOn=today=>{const y=+String(today).slice(0,4),d=`${y}-01-03`;return today<=d?d:`${y+1}-01-03`;};
// How many possible promises wait for a first review, by person: commitments found in their statements
// (data/promise-queue.json) and pledges read out of their campaign text (data/promise-extractions-queue.json). None of
// them is listed or counted yet, so the profile says the list isn't complete.
export function waitingReview(...queues){
  const n={};for(const q of queues)for(const it of q?.items||[])if(it?.person)n[it.person]=(n[it.person]||0)+1;return n;
}
export function officeWindow(person,{dirs,evidence,elect,today}){
  const acts=Object.values(evidence||{}).flat(),dates=acts.map(a=>a[2]).filter(Boolean).sort();
  const dir=person?.bioguide&&dirs?.get(person.bioguide),takes=elect?{takes:true}:{};
  if(dir)return {from:[dir.since,dates[0]].filter(Boolean).sort()[0],to:today,current:true,chamber:dir.chamber||person.chamber||null};
  if(dates.length){const s=acts.filter(a=>chamberOfRef(a[0])==='S').length;return {from:dates[0],to:dates.at(-1),current:false,chamber:s>acts.length/2?'S':'H',...takes};}
  return {from:null,to:null,current:false,chamber:null,...takes};
}

// One promise's verdict. promise: {date, qs: [[question, side]]}; acts: [[question, bill, kind, date, side]] on its
// questions; office: officeWindow().
// activity(questions, chamber, from, to): how many actions others in that chamber took on those questions in that time
// (all members' question evidence); with none, a promise with no action of theirs goes to a reviewer instead of counting
// as broken, since the records read may simply have no bill on it for that time.
// spoke: the latest date they said anything on these questions after the promise (their tagged statements), or null.
export function judge(promise,acts,office,{today,grace=GRACE_MONTHS,review=null,activity=null,spoke=null}={}){
  const sideOf=new Map(promise.qs.map(([q,s])=>[q,s]));
  const after=acts.filter(a=>a[3]>promise.date).sort((a,b)=>a[3].localeCompare(b[3])),before=acts.filter(a=>a[3]<=promise.date);
  // One count per bill (its key without the roll call) and side: a cosponsorship and the vote on the same bill are one.
  const seen=new Map();for(const a of after){const k=`${a[1].split('#')[0]}|${a[4]===sideOf.get(a[0])?1:0}`;if(!seen.has(k))seen.set(k,a);}
  const counted=[...seen.values()],yes=counted.filter(a=>a[4]===sideOf.get(a[0])),no=counted.filter(a=>a[4]!==sideOf.get(a[0]));
  const base={acts:after,before,forN:yes.length,againstN:no.length};
  const reviewed=MERGED[review?.status]||review?.status;
  if(review&&STATUSES.includes(reviewed))return {...base,status:reviewed,rule:'reviewed',why:review.why||'',reviewed:review.date||null};
  if(counted.length){
    // "All 12 actions after the promise, on 9 bills, went its way": a bill's roll calls and (co)sponsorship count once.
    const all=w=>`${after.length===1?'The one action':`All ${after.length} actions`} after the promise${counted.length<after.length?`, on ${plural(counted.length,'bill')},`:''} went ${w}.`;
    // One bill isn't enough to call it either way (from the Nov. 18, 2026 audit: 13 promises were "kept" on a single
    // vote): with every action on one bill going the same way, it waits for a second bill. A reviewer can still settle it.
    const bills=new Set(counted.map(a=>a[1].split('#')[0]));
    if(bills.size<2&&(!no.length||!yes.length)){const one=counted[0];
      return {...base,status:'not-tested',rule:'one-bill',why:`Only one bill since the promise, and ${after.length===1?'their action on it':`all ${after.length} of their actions on it`} went ${no.length?'against it':'its way'} (${fmt(one[3])}). One bill isn't enough to call it ${no.length?'broken':'kept'}: it's decided once a second bill on it comes up.`};}
    if(!no.length)return {...base,status:'kept',rule:'all-for',why:all('its way')};
    if(!yes.length)return {...base,status:'broken',rule:'all-against',why:all('against it')};
    const lastYes=yes.at(-1)[3],later=no.filter(a=>a[3]>lastYes);
    if(later.length>=2&&later.length===no.length)return {...base,status:'broken',rule:'reversal',why:`Their actions on ${plural(yes.length,'bill')} went its way until ${fmt(lastYes)}; then ${plural(later.length,'bill')} went against it and none its way since: a reversal.`};
    // Clear majority (since Dec. 6, 2026, the owner's call): at least 5 bills its way and at least 80% of the bills, so the
    // few the other way (usually an amendment or a bill that bundled other things) don't hold it for a reviewer.
    if(yes.length>=5&&yes.length/counted.length>=CLEAR_SHARE)return {...base,status:'kept',rule:'clear-majority',why:`${yes.length} of ${counted.length} bills after the promise went its way (${Math.round(yes.length/counted.length*100)}%), and ${plural(no.length,'bill')} went the other way, often an amendment or a bill that bundled other things.`};
    return {...base,status:'unclear',rule:'mixed',why:`Their actions on ${plural(yes.length,'bill')} went its way and on ${no.length} against it. A reviewer decides, often because a bill mixed it with other things.`};
  }
  const won='Won in 2026; checked once they take office.';
  // Someone who won and hasn't taken office yet (since Dec. 6, 2026): the day they do, when the record starts, so the
  // profile can show the promise as not yet due rather than untested.
  const elect=office.takes&&today?{starts:takesOfficeOn(today)}:{};
  if(!office.from)return {...base,...elect,status:'not-tested',rule:'not-in-office',why:office.takes?won:'Not in Congress, so there is no vote or bill of theirs to check yet.'};
  const start=promise.date>office.from?promise.date:office.from,end=office.current?today:office.to;
  if(start>end)return {...base,...elect,status:'not-tested',rule:'not-in-office',why:office.takes?won:office.state?`Made after their last action on file in the state legislature (${fmt(office.to)}), so nothing of theirs after it can be checked yet.`:`Made after they left Congress (their last action on file is from ${fmt(office.to)}).`};
  if(promise.reactive)return {...base,status:'not-tested',rule:'nothing-to-oppose',why:'A promise to oppose or defend against something, and nothing on it has come up for them to act on.'};
  // Rule B (since Dec. 16, 2026, the owner's call): no action after the promise, but this Congress they already sponsored or
  // cosponsored at least 2 bills coded to the question on the promise's side, and none coded the other way: kept. A vote
  // doesn't count here, only putting their name on a bill. Adds kept promises only, never broken ones.
  const since=congressStart(today),inCongress=acts.filter(a=>a[3]>=since),joined=new Set(inCongress.filter(a=>a[4]===sideOf.get(a[0])&&(a[2]==='s'||a[2]==='c')).map(a=>a[1].split('#')[0]));
  if(today&&joined.size>=JOINED_MIN&&!inCongress.some(a=>a[4]!==sideOf.get(a[0])))
    return {...base,status:'kept',rule:'joined-this-congress',why:`They sponsored or cosponsored ${joined.size} bills on its side since ${fmt(since)}, the start of this Congress, and none went against it.`};
  const deadline=addMonths(start,grace),house=office.chamber==='S'?'Senate':'House';
  if(deadline<=end){const m=monthsBetween(start,end),span=m>=24?`${Math.floor(m/12)} years`:plural(m,'month');
    const others=activity?activity(promise.qs.map(([q])=>q),office.chamber,start,end):null;
    // Rule A (since Dec. 16, 2026, the owner's call): nobody in their chamber acted on it either, so there was nothing to join or vote on.
    if(others===0)return {...base,status:'not-tested',rule:'no-record',why:`No bill or vote on it from them in ${span} in office after the promise, and none from anyone else in the ${house} either in the records read, so nothing on it has come up to act on yet.`};
    const said=spoke?` They last spoke on it on ${fmt(spoke)}.`:' Nothing they said on it since is on file.';
    return {...base,status:'alleged',rule:'no-action',why:`No bill on it introduced, sponsored or cosponsored, and no vote on it, in ${span} in ${office.state?'the state legislature':'office'} after the promise${others?`, while other members of the ${house} acted on it ${others===1?'once':`${others.toLocaleString('en-US')} times`}`:''}.${said}`};}
  if(office.current)return {...base,status:'no-action',rule:'grace',deadline,why:`Nothing on it yet. Counted as allegedly broken if there's still no bill or vote on it by ${fmt(deadline)}.`};
  return {...base,...elect,status:'not-tested',rule:'left-office',why:office.takes?won:`They left ${office.state?'the state legislature':'Congress'} within ${grace} months of the promise.`};
}

// Every member's actions on each question by chamber, sorted by date: activity(questions, chamber, from, to, except)
// counts those after `from` and up to `to`, leaving out the person themself. all: {bioguide: question evidence}.
export function activityIndex(all){
  const by={};for(const [bg,E] of Object.entries(all))for(const [q,list] of Object.entries(E||{}))for(const [ref,,date] of list)((by[q]||={})[chamberOfRef(ref)]||=[]).push([date,bg]);
  for(const q of Object.values(by))for(const l of Object.values(q))l.sort((a,b)=>a[0].localeCompare(b[0]));
  return (qs,chamber,from,to,except)=>qs.reduce((t,q)=>t+(by[q]?.[chamber]||[]).filter(([d,bg])=>d>from&&d<=to&&bg!==except).length,0);
}
const kindOf=where=>/campaign|candidate questionnaire/i.test(where||'')?'campaign':'office';
// Implied promises (since Dec. 2, 2026): a position they ran on and were backed for, without an "I will…" sentence,
// approved by a reviewer in data/implied-promises.json ({people: {id: [entry]}}). An entry needs all three parts, each
// with its text and at least one source ({t, u}): the signal (the backing they had on one issue, and their own words
// lining up with it), the break (the deciding action against it) and the reaction (the backers treating it as a broken
// commitment); the question and side it's filed under, the day of the break, the verdict (status, why) and the day it
// was reviewed. It counts the same as a stated promise. Returns the promise, or {error} saying what's missing.
export const IMPLIED_PARTS=['signal','break','reaction'];
export function impliedPromise(e){
  const day=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d||'')),bad=[];
  if(!e?.question)bad.push('no question');if(![0,1].includes(e?.side))bad.push('no side');if(!day(e?.date))bad.push('no date');
  for(const k of IMPLIED_PARTS)if(!e?.[k]?.text||!(e[k].sources||[]).some(s=>/^https?:\/\//.test(s?.u||'')))bad.push(`the ${k} needs its text and a source`);
  if(!STATUSES.includes(e?.status))bad.push('no verdict');if(!e?.why)bad.push('no reason');if(!day(e?.reviewed))bad.push('not reviewed');
  if(bad.length)return {error:bad.join('; ')};
  return {key:`implied:${e.question}@${e.date}`,qs:[[e.question,e.side]],quote:e.signal.text,date:e.date,url:e.break.sources[0].u,where:'Implied promise',kind:'implied',
    status:e.status,rule:'reviewed',why:e.why,reviewed:e.reviewed,signal:e.signal,break:e.break,reaction:e.reaction,forN:0,againstN:0,acts:[],before:[],beforeN:0};
}
// Every profiled person's promises. statements: data/question-statements.json; people: the profiles; evidence(bioguide)
// -> their question evidence; campaign(id) -> their campaign text; activity(questions, chamber, from, to, except bioguide)
// -> how many actions other members took on them (activityIndex).
// What a grade needs from a promise (public/grades.js promiseScore): its key, questions, status, date and kind, and the
// deadline and review that can change its status.
export const compactPromise=p=>({key:p.key,qs:p.qs,status:p.status,date:p.date,kind:p.kind,...(p.deadline?{deadline:p.deadline}:{}),...(p.reviewed?{reviewed:p.reviewed}:{})});
const FINDER_STATUS={consistent:'kept',partial:'partly',changed:'partly',contradiction:'broken'};
const validDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d||'')),validUrl=u=>/^https?:\/\//.test(String(u||''));
const cleanQuote=s=>String(s||'').replace(/^\s*["“]+|["”]+\s*$/g,'').trim();
// A decision made for a basic profile is already reviewed, but cannot be attached to public/research.json. Preserve it
// as a scored promise/check with both source links in that person's full promise file.
export function reviewedFinderCheck(id,decision){
  const s=decision?.statement,status=FINDER_STATUS[s?.assessment],said=s?.said,did=s?.did;
  if(!s?.promise||s.debate||!status||!validDay(said?.date)||!validUrl(said?.src?.u)||!did?.text||!validUrl(did?.src?.u))return null;
  return {key:`finder:${id}`,qs:[],quote:cleanQuote(said.text),date:said.date,url:said.src.u,where:said.src.t||'Reviewed public statement',kind:'check',
    status,rule:'reviewed',why:s.note||`Reviewed as ${status}.`,reviewed:validDay(decision.at)?decision.at:null,acts:[],before:[],beforeN:0,
    record:{text:did.text,url:did.src.u},found:s.found||{by:'promise finder'}};
}
// Apply only saved decisions for basic profiles. Rebuilding from the decision file is repeatable; identical quote/date
// pairs are counted once even when the finder linked the same statement to more than one bill.
export function addReviewedFinderChecks(people,decisions,basicIds){
  const order=Object.fromEntries(STATUSES.map((s,i)=>[s,i])),stats={added:0,duplicates:0,notCountable:0},addedPeople=new Set();
  for(const [id,decision] of Object.entries(decisions||{})){
    const person=decision?.person;if(!person||!basicIds?.has(person)||!decision.waiting)continue;
    const check=reviewedFinderCheck(id,decision);if(!check){stats.notCountable++;continue;}
    const list=people[person]||[],quote=norm(check.quote);
    if(list.some(p=>p.date===check.date&&[p.quote,p.sentence].some(s=>norm(s)===quote))||list.some(p=>p.key===check.key)){stats.duplicates++;continue;}
    list.push(check);list.sort((a,b)=>order[a.status]-order[b.status]||b.date.localeCompare(a.date));people[person]=list;
    stats.added++;addedPeople.add(person);
  }
  stats.people=addedPeople.size;return stats;
}
export const PROMISE_DIR='public/promises';
export function buildPromises({statements,people,evidence,campaign,dirs,elect,reviews={},activity=null,today,implied={},state=null}){
  const out={},queue=[],skipped=[];
  for(const person of people){
    const tags=statements[person.id]||{},theirs=implied?.[person.id]||[];if(!Object.keys(tags).length&&!theirs.length)continue;
    const names=[person.short,String(person.name||'').split(/\s+/)[0]].filter((n,i,a)=>n&&a.indexOf(n)===i);
    const docs=campaignDocs(campaign(person.id));let ev=person.bioguide?evidence(person.bioguide)||{}:{};
    const inState=!Object.keys(ev).length&&state?.(person.id);if(inState)ev=stateEvidence(inState);
    const office={...officeWindow(person,{dirs,evidence:ev,elect:elect(person),today}),...(inState?{state:true}:{})};
    const groups=new Map();
    for(const [q,list] of Object.entries(tags))for(const [side,quote,date,url,where] of list){
      const k=`${norm(quote)}|${date}`;const g=groups.get(k)||{quote,date,url,where,qs:[]};g.qs.push([q,side]);groups.set(k,g);}
    const mine=[];
    for(const g of groups.values()){
      const key=`${g.qs[0][0]}@${g.date}`,review=reviews[person.id]?.[key]||null;
      if(review?.status==='not-a-promise')continue;
      const sentence=fullSentence(g.quote,docs),words=promiseWords(sentence||g.quote,names);
      if(!words&&review?.status!=='promise')continue;
      const acts=g.qs.flatMap(([q])=>(ev[q]||[]).map(a=>[q,...a]));
      const others=activity&&!inState&&((qs,chamber,from,to)=>activity(qs,chamber,from,to,person.bioguide));
      const spoke=g.qs.flatMap(([q])=>(tags[q]||[]).map(t=>t[2])).filter(d=>d>g.date).sort().at(-1)||null;
      const v=judge({...g,reactive:!!words?.reactive},acts,office,{today,review:review?.status==='promise'?null:review,activity:others,spoke});
      const p={key,qs:g.qs,quote:g.quote,...(sentence?{sentence}:{}),date:g.date,url:g.url,where:g.where,kind:kindOf(g.where),
        status:v.status,rule:v.rule,why:v.why,...(v.deadline?{deadline:v.deadline}:{}),...(v.starts?{starts:v.starts}:{}),...(v.reviewed?{reviewed:v.reviewed}:{}),
        forN:v.forN,againstN:v.againstN,acts:v.acts,before:v.before.sort((a,b)=>b[3].localeCompare(a[3])).slice(0,3),beforeN:v.before.length};
      mine.push(p);if(v.status==='unclear'&&v.rule!=='reviewed')queue.push(`${person.id} ${key}`);
    }
    for(const e of theirs){const p=impliedPromise(e);if(p.error)skipped.push(`${person.id} ${e?.question||'?'}@${e?.date||'?'}: ${p.error}`);else mine.push(p);}
    const order=Object.fromEntries(STATUSES.map((s,i)=>[s,i]));
    if(mine.length)out[person.id]=mine.sort((a,b)=>order[a.status]-order[b.status]||b.date.localeCompare(a.date));
  }
  return {people:out,queue,skipped};
}

function main(){
  const args=process.argv.slice(2),at=args.indexOf('--today'),today=at>=0?args[at+1]:new Date().toISOString().slice(0,10);
  const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8')),has=f=>fs.existsSync(path.join(ROOT,f));
  const R=read('public/research.json'),statements=read('data/question-statements.json');delete statements.about;
  const full=[...R.members,...(R.cands||[]),...(R.featured||[])],fullIds=new Set(full.map(p=>p.id));
  const S=read('public/senate.json').senators,H=read('public/house.json').members;
  // and since Nov. 26, 2026 every member-elect: their campaign promises wait, not tested, until they take office.
  const E=fs.existsSync(path.join(ROOT,'public/members-elect.json'))?read('public/members-elect.json').members||[]:[],electIds=new Set(E.map(p=>p.id));
  const basic=[...S,...H,...E].filter((p,i,a)=>!fullIds.has(p.id)&&a.findIndex(x=>x.id===p.id)===i),people=[...full,...basic],basicIds=new Set(basic.map(p=>p.id));
  const dirs=new Map([...read('public/senate.json').senators.map(m=>({...m,chamber:'S'})),...read('public/house.json').members.map(m=>({...m,chamber:'H'}))].filter(m=>m.bioguide&&m.since).map(m=>[m.bioguide,{since:m.since,chamber:m.chamber}]));
  // Who won a 2026 race and takes office in January: the race's winner, by profile.
  const winners=new Set();
  for(const r of [...R.races,...(R.liteRaces||[])]){const w=r.result?.winner;if(!w)continue;winners.add(w);for(const n of r.nominees||[])if((n.id||n.fecCand)===w&&n.profile)winners.add(n.profile);}
  const reviews=has('data/promise-reviews.json')?read('data/promise-reviews.json').people||{}:{};
  const decisions=has('data/promise-decisions.json')?read('data/promise-decisions.json'):{};
  const evDir=path.join(ROOT,'public','question-evidence'),everyone=Object.fromEntries(fs.readdirSync(evDir).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),JSON.parse(fs.readFileSync(path.join(evDir,f),'utf8'))]));
  const implied=has('data/implied-promises.json')?read('data/implied-promises.json').people||{}:{};
  const QSTATE=has('public/question-state.json')?read('public/question-state.json').people||{}:{};
  const {people:out,queue,skipped}=buildPromises({statements,people,dirs,reviews,today,implied,activity:activityIndex(everyone),state:id=>QSTATE[id]||null,
    evidence:bg=>has(`public/question-evidence/${bg}.json`)?read(`public/question-evidence/${bg}.json`):null,
    campaign:id=>has(`data/campaign-text/${id}.json`)?read(`data/campaign-text/${id}.json`):null,
    elect:p=>electIds.has(p.id)||(!dirs.has(p.bioguide)&&winners.has(p.id))});
  const finder=addReviewedFinderChecks(out,decisions,basicIds);
  // The basic profiles' promises in full, one file each (old files cleared), and in public/promises.json what the grade needs.
  const dir=path.join(ROOT,PROMISE_DIR);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  for(const id of Object.keys(out))if(basicIds.has(id)){
    fs.writeFileSync(path.join(dir,`${id}.json`),JSON.stringify({person:id,built:today,promises:out[id]}));out[id]=out[id].map(compactPromise);}
  const waitingQueues=['data/promise-queue.json','data/promise-extractions-queue.json'].filter(has).map(f=>{const q=read(f);return f==='data/promise-queue.json'?{...q,items:(q.items||[]).filter(item=>!decisions[item.id])}:q;});
  fs.writeFileSync(path.join(ROOT,'public','promises.json'),JSON.stringify({about:'Each profiled politician\'s promises to voters and whether they kept them: {person id: [{key, qs: [[question, side]], quote, sentence (the full sentence a short quote was cut from), date, url, where, kind (campaign, office, check, or implied: a position they ran on and were backed for, approved by a reviewer, with its signal, break and reaction), status (kept, partly (partially kept), broken, alleged (allegedly broken: no action while others acted), unclear, no-action, not-tested), rule (all-for, all-against, reversal, mixed, one-bill, no-action, grace, not-in-office, left-office, reviewed), why, deadline, starts (the day someone who won takes office), forN, againstN, acts: [[question, bill, kind, date, side]] after the promise, before: the latest 3 earlier ones, beforeN, record: {text, url} (reviewed promise-finder check)}]. waitingReview: {person id: possible promises waiting for a first review, not listed or counted}. Written by scripts/build-promises.mjs from data/question-statements.json, public/question-evidence/, data/promise-reviews.json and reviewed basic-profile checks in data/promise-decisions.json.',
    built:today,graceMonths:GRACE_MONTHS,people:out,waitingReview:waitingReview(...waitingQueues)}));
  const all=Object.values(out).flat(),n={};for(const p of all)n[p.status]=(n[p.status]||0)+1;
  console.log(`${all.length} promises for ${Object.keys(out).length} people: ${STATUSES.filter(s=>n[s]).map(s=>`${n[s]} ${s}`).join(', ')}.`);
  if(finder.added||finder.duplicates||finder.notCountable)console.log(`Reviewed promise-finder checks for basic profiles: ${finder.added} added across ${finder.people} people, ${finder.duplicates} duplicate${finder.duplicates===1?'':'s'} skipped, ${finder.notCountable} unscored decision${finder.notCountable===1?'':'s'} skipped.`);
  if(skipped.length)console.log(`${skipped.length} implied promise${skipped.length===1?'':'s'} left out (data/implied-promises.json):\n  ${skipped.join('\n  ')}`);
  if(queue.length)console.log(`${queue.length} unclear, for a reviewer (data/promise-reviews.json):\n  ${queue.join('\n  ')}`);
}
// The ticker's news (grade changes and reviewed verdicts follow from the promises), after the promises are written.
async function withNews(){main();try{const {writeNews}=await import('./build-news.mjs');await writeNews();}catch(e){console.warn(`Couldn't update public/news.json (${e.message}); run npm run news:build.`);}}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))withNews();
