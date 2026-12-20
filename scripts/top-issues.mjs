// The three issues each person talks about most (since Dec. 8, 2026), for the card on the Trustworthy tab. Shown only:
// not part of any grade. Reads what they said this Congress: their floor speeches (data/record-statements, from npm run
// record:collect), press releases and posts (data/collected-statements, from scripts/export-statements.mjs) and their
// campaign-site pages and posts (data/campaign-text), and since Dec. 8, 2026 their press releases and newsletters in America's
// Political Pulse (data/pulse-statements, from npm run pulse:congress, saved as issue counts). Each speech, release, post or page counts once, for the issue most
// of its sentences name (two at most when tied; one spread evenly across three or more counts for none). The issues are
// the alignment questions' 17 categories (public/questions.json), found from the words below. Top 3: the issues with the
// most, a tie going to the one with more sentences about it. Below the minimum it says "not enough yet", never a guess.
// The rules are in Scores/02_TRUSTWORTHY.md.
// Writes public/top-issues.json.
//   npm run top-issues
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const OUT='public/top-issues.json';
// This Congress.
export const SINCE='2025-01-03';
// At least 15 statements with a main issue before a top 3 shows, and an issue needs at least 3 of them to be listed.
export const MIN_STATEMENTS=15,MIN_ISSUE=3;

// Words that name the subject itself (not bill nicknames). A word can start mid-word only where it's a stem ("immigra").
const WORDS={
  healthcare:"health ?care|health insurance|medicaid|medicare\\b|affordable care act|obamacare|\\baca\\b|prescription drug|drug prices|insulin|hospital|patients?\\b|mental health|opioid|fentanyl overdose|nursing home|premiums",
  immigration:"immigra|border security|southern border|the border\\b|border wall|deport|asylum|migrants?\\b|illegal aliens?|undocumented|daca|dreamers|visas?\\b|citizenship test",
  economic:"inflation|tax cuts?|taxes\\b|tax code|tariffs?|trade deals?|minimum wage|wages\\b|paychecks?|jobs\\b|unemploy|small business|economy|economic growth|federal deficit|national debt|social security|labor unions?|collective bargaining|cost of living|grocer|price gouging|farmers|agricultur|farm bill|retirement",
  guns:"\\bguns?\\b|firearms?|second amendment|2nd amendment|gun violence|assault weapons|background checks?|concealed carry|mass shooting",
  social:"abortion|reproductive|roe v|pro-life|\\bivf\\b|transgender|lgbtq|same-sex|marriage equality|religious liberty|religious freedom|\\bdei\\b|diversity, equity|civil rights|racial|free speech",
  criminal:"\\bcrime\\b|criminals|police|policing|law enforcement|prisons?\\b|incarcerat|sentencing|death penalty|marijuana|cannabis|violent crime|cartels?\\b|drug traffick|epstein",
  foreign:"ukraine|russia|putin|israel|gaza|hamas|iran\\b|china\\b|chinese communist|\\bccp\\b|taiwan|nato|foreign aid|venezuela|north korea|middle east",
  'national-security':"national security|military|troops|service ?members|pentagon|armed forces|defense budget|national defense|veterans?\\b|\\bva\\b|terroris|missile|navy|army|air force",
  environmental:"climate|clean energy|renewable|fossil fuel|oil and gas|emissions|carbon|pollution|clean air|clean water|wildlife|conservation|public lands|\\bepa\\b|energy prices|electricity|power grid|drilling|solar|wind energy|nuclear energy",
  education:"educat|schools?\\b|students?\\b|teachers?\\b|student loans?|college|universit|school choice|classrooms?",
  electoral:"elections?\\b|voting rights|voter id|ballots?\\b|redistricting|gerrymander|campaign finance|citizens united|dark money|super pacs?",
  governance:"corruption|stock trading|trading stocks|term limits|government shutdown|shutdown|supreme court|ethics|lobbyists?|transparency|executive order|separation of powers|federal workforce|doge\\b|impeach",
  housing:"housing|homeless|\\brent\\b|renters|mortgage|home ?ownership|homebuyers|affordable homes",
  technology:"artificial intelligence|\\bai\\b|social media|big tech|broadband|internet|data privacy|cybersecurity|online safety|crypto|data centers?|tiktok",
  transportation:"highways?|transit\\b|railroads?|amtrak|airports?|aviation|air traffic|faa\\b|roads and bridges",
  infrastructure:"infrastructure|disaster|fema\\b|hurricane|wildfire|flood|drinking water|water infrastructure|permitting",
  science:"scientific research|\\bnih\\b|\\bnasa\\b|space exploration|vaccines?\\b|cancer research|\\bnsf\\b",
};
const RULES=[...Object.entries(WORDS).map(([cat,w])=>[cat,new RegExp(`(?<![a-z])(?:${w})`,'i')]),
  // Immigration and Customs Enforcement only in capitals, so an ice storm isn't immigration.
  ['immigration',/\bICE\b/]];
// The issues one sentence names.
export function sentenceIssues(text){
  const out=new Set();for(const [cat,re] of RULES)if(re.test(text))out.add(cat);return out;
}
export const sentences=text=>String(text||'').split(/(?<=[.!?])\s+|\n+/).map(x=>x.trim()).filter(x=>x.length>20);
// One statement's main issue(s): the issue(s) most of its sentences name, with how many name each. None when nothing
// names an issue, or when three or more tie.
export function mainIssues(text){
  const n={};for(const s of sentences(text))for(const c of sentenceIssues(s))n[c]=(n[c]||0)+1;
  const best=Math.max(0,...Object.values(n));if(!best)return [];
  const main=Object.keys(n).filter(c=>n[c]===best);
  return main.length>2?[]:main.map(c=>[c,n[c]]);
}
// The subtopics shown in small type under three broad issues, Economic, Foreign Policy and Healthcare (since Dec. 8, 2026): among their statements mainly about the
// issue, each subtopic counts once for every statement that names it; up to 3 shown, each named in at least MIN_SUBTOPIC.
export const MIN_SUBTOPIC=3;
const W=w=>new RegExp(`(?<![a-z])(?:${w})`,'i');
export const SUBTOPICS={
  economic:[['Taxes',W('tax cuts?|taxes\\b|tax code|tax credits?|\\birs\\b|tax breaks?|tax hikes?|income tax')],['Tariffs',W('tariffs?|trade deals?|trade war|free trade')],
    ['Jobs and wages',W('minimum wage|wages\\b|paychecks?|jobs\\b|unemploy|labor unions?|collective bargaining|workers\\b|manufacturing')],
    ['Cost of living',W('inflation|cost of living|grocer|price gouging|lower costs|high prices|rising prices|afford\\b|affordability')],
    ['Social Security',W('social security|retirement|pensions?\\b')],['Farming',W('farmers|agricultur|farm bill|ranchers')],['Small business',W('small business')],
    ['Budget and debt',W('federal deficit|national debt|deficits?\\b|government spending|wasteful spending|balanced budget')]],
  foreign:[['Israel and Gaza',W('israel|gaza|hamas|palestin')],['Ukraine',W('ukrain')],['Russia',W('russia|putin|kremlin')],['China',W('china\\b|chinese|\\bccp\\b|beijing|xi jinping')],
    ['Taiwan',W('taiwan')],['Iran',W('iran\\b|iranian|tehran')],['Venezuela',W('venezuela|maduro')],['North Korea',W('north korea')],['NATO',W('nato\\b')],
    ['Foreign aid',W('foreign aid|usaid')],['Cuba',W('\\bcuba')],['Mexico',W('mexic')]],
  healthcare:[['Medicaid',W('medicaid')],['Medicare',W('medicare\\b')],['ACA and premiums',W('affordable care act|obamacare|\\baca\\b|premiums|health insurance')],
    ['Drug prices',W('prescription drug|drug prices|insulin')],['Mental health',W('mental health')],['Opioids',W('opioid|fentanyl overdose')],['Hospitals',W('hospital')]],
};
// Paperwork a member only submits for the Record, not their words: the Foreign Relations chair's arms-sale notices.
export const PAPERWORK=/^ARMS SALES NOTIFICATIONS?\b/i;

// The words hash and the link as compared with America's Political Pulse's statements (data/pulse-statements, from
// npm run pulse:congress, since Dec. 8, 2026): the hash of the first 400 characters of words, and the link without its
// http(s), www., trailing slash or #part.
export const hashWords=w=>crypto.createHash('sha1').update(w).digest('hex').slice(0,12);
export const linkKey=u=>u?String(u).trim().toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/#.*$/,'').replace(/\/+$/,''):null;
// Everything one person said since SINCE, from the three folders: [{source, date, text, url}], each URL once.
export function statementsOf(id,{root=ROOT,since=SINCE}={}){
  const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
  // Each URL once, and the same words once (since Dec. 8, 2026: a bill statement the Record prints under two headings).
  const out=[],seen=new Set(),words=new Set(),add=(source,date,text,url,body=text)=>{
    if(!date||date<since)return;const k=url||`${source}|${date}|${text.slice(0,80)}`;if(seen.has(k))return;seen.add(k);
    const w=String(body).replace(/\s+/g,' ').trim().toLowerCase().slice(0,400);if(w.length>40){if(words.has(w))return;words.add(w);}
    out.push({source,date,text,url:url||null,w});};
  for(const s of readIf(`data/record-statements/${id}.json`)?.statements||[]){
    if(PAPERWORK.test(String(s.title||'').trim()))continue;
    add('floor',s.date,`${s.title||''}. ${(s.sentences||[]).join(' ')}`,s.url,(s.sentences||[]).join(' '));
  }
  for(const s of readIf(`data/collected-statements/${id}.json`)?.statements||[]){
    if(s.source==='floor')continue;
    add(s.source==='press'?'press':'post',s.date,(s.sentences||[]).join(' '),s.url);
  }
  for(const c of readIf(`data/campaign-text/${id}.json`)?.campaigns||[]){
    for(const p of c.posts||[])add('post',p.date,p.text||'',p.url);
    for(const p of c.pages||[])add('site',p.date,`${p.title||''}\n${p.text||''}`,p.url);
  }
  // Their press releases and newsletters in America's Political Pulse, saved as issue counts (no words): each counts
  // unless the site already read the same link or the same words.
  const links=new Set(out.map(s=>linkKey(s.url)).filter(Boolean)),hashes=new Set(out.filter(s=>s.w.length>40).map(s=>hashWords(s.w)));
  for(const [date,url,source,h,main,subs] of readIf(`data/pulse-statements/${id}.json`)?.statements||[]){
    if(!date||date<since)continue;const k=linkKey(url);if((k&&links.has(k))||hashes.has(h))continue;if(k)links.add(k);hashes.add(h);
    out.push({source,date,text:'',url:url||null,main,subs});
  }
  return out.map(({w,...s})=>s);
}

// One person's result: {n (statements with a main issue), src (of those, by source), top: [[issue, statements], …] up to
// 3 with at least MIN_ISSUE each, enough (n meets the minimum)}.
export function topIssues(statements){
  const count={},sent={},src={},by={};let n=0;
  for(const s of statements){
    const main=s.main||mainIssues(s.text);if(!main.length)continue;
    n++;src[s.source]=(src[s.source]||0)+1;
    for(const [c,k] of main){count[c]=(count[c]||0)+1;sent[c]=(sent[c]||0)+k;(by[c]||={})[s.source]=(by[c][s.source]||0)+1;}
  }
  const order=Object.keys(count).sort((a,b)=>count[b]-count[a]||sent[b]-sent[a]||a.localeCompare(b));
  const enough=n>=MIN_STATEMENTS,top=enough?order.filter(c=>count[c]>=MIN_ISSUE).slice(0,3).map(c=>[c,count[c]]):[];
  const subs={};
  for(const [c] of top){
    if(!SUBTOPICS[c])continue;const k={};
    for(const s of statements)if((s.main||mainIssues(s.text)).some(m=>m[0]===c))for(const [name,re] of SUBTOPICS[c])if(s.subs?s.subs.includes(name):re.test(s.text))k[name]=(k[name]||0)+1;
    subs[c]=Object.entries(k).filter(x=>x[1]>=MIN_SUBTOPIC).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3);
  }
  // Each listed issue's statements by source, for the count's breakdown (since Dec. 8, 2026).
  const bySrc=Object.fromEntries(top.map(([c])=>[c,by[c]]));
  return {n,src,enough,top,...(top.length?{bySrc}:{}),...(Object.keys(subs).length?{subs}:{})};
}

export function buildAll({root=ROOT,since=SINCE,today=new Date().toISOString().slice(0,10)}={}){
  const ids=new Set();
  for(const d of ['data/record-statements','data/collected-statements','data/campaign-text','data/pulse-statements']){
    let fl=[];try{fl=fs.readdirSync(path.join(root,d));}catch{}
    for(const f of fl)if(f.endsWith('.json')&&!f.startsWith('_'))ids.add(f.slice(0,-5));
  }
  const people={};
  for(const id of [...ids].sort())people[id]=topIssues(statementsOf(id,{root,since}));
  return {about:`The three issues each person talks about most, for the card on the Trustworthy tab (shown only, not part of any grade): {person id: {n: their speeches, releases, posts and campaign pages since ${since} with a main issue, src: those by source, enough: at least ${MIN_STATEMENTS}, top: [[issue category, statements], …], bySrc: {issue: those statements by source}, subs: {economic, foreign or healthcare: [[subtopic, statements], …] up to 3, each in at least ${MIN_SUBTOPIC}}}}. Written by scripts/top-issues.mjs; the rules are in Scores/02_TRUSTWORTHY.md.`,
    built:today,since,min:MIN_STATEMENTS,minIssue:MIN_ISSUE,minSubtopic:MIN_SUBTOPIC,people};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const out=buildAll();
  fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify(out)+'\n');
  const v=Object.values(out.people),full=v.filter(x=>x.enough&&x.top.length===3).length,some=v.filter(x=>x.enough&&x.top.length<3).length;
  console.log(`Top issues: ${full} people with a top 3, ${some} with fewer than 3 issues that reach ${MIN_ISSUE}, ${v.length-full-some} not enough yet (under ${MIN_STATEMENTS}). Wrote ${OUT}.`);
}
