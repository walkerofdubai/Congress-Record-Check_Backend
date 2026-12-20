// The review desk (since Dec. 6, 2026): everything that waits for a person, a few at a time, in one place
// (plugins/review-desk). Each item shows what was found, its link and date, and what answering does; the answers go
// through the same files and checks as each queue's own command, so nothing here decides anything by itself.
//   npm run review:desk                          how many wait in each queue
//   npm run review:desk -- --next 10             the next 10 (kept in .local/review-batch.json)
//   npm run review:desk -- --decide "1y 2n 3-5y"  apply the answers to that batch (s or a missing number: skip)
// The queues, in this order:
//   claim    vote claims the claim checker queued (data/claim-check-queue.json)        y counts it · n turns it down
//   pledge   pledges the promise finder read (data/promise-extractions-queue.json)     y approves it · n turns it down
//   trade    trades the stock-trade watch found (data/trade-watch-queue.json)          y the filing shows it · n it doesn't
//   legal    records naming someone (data/legal-review-queue.json)                     n not about them · y about them: a case to write
//   promise  commitments the promise finder linked to a bill (data/promise-queue.json) y the draft verdict · k p b c w u · n not a promise
//   lead     High and Medium leads from the research scan (data/research-log.json)    c checked (its record was looked at) · d dismiss
// A "y" on a claim adds it to data/record-claims.json; on a pledge, to data/question-statements.json (checked word for
// word again); a verdict on a promise, to public/research.json (data/promise-decisions.json keeps every decision, so an
// item never comes back). Turned-down claims and pledges are remembered, so they aren't queued again.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {sentenceKey} from './auto-vote-claims.mjs';
import {checkExtractions,docsOf,extractionKey,peopleSet} from './promise-extractions.mjs';
import {CODED,merge} from './accept-statements.mjs';
import {KEYS,reviewedStatement,addCheck,profiledIds,didText} from './review-promises.mjs';
import {verdictLabel,FLAGS} from '../src/promise-finder.mjs';
import {openLeads,leadKey,SCORE_NAMES} from './research-scan.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const BATCH='.local/review-batch.json';
export const FILES={claim:'data/claim-check-queue.json',pledge:'data/promise-extractions-queue.json',trade:'data/trade-watch-queue.json',legal:'data/legal-review-queue.json',
  legalReviews:'data/legal-reviews.json',promise:'data/promise-queue.json',decisions:'data/promise-decisions.json',research:'public/research.json',claims:'data/record-claims.json',coded:CODED,lead:'data/research-log.json'};
export const KINDS=['claim','pledge','trade','legal','promise','lead'];
export const LETTERS={claim:'yn',pledge:'yn',trade:'yn',legal:'yn',promise:'ykpbcwun',lead:'cd'};
const VERDICTS=['consistent','partial','contradiction','changed'];
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};

// Each queue's open items as {kind, ref, item}: the ref finds the item again when the answers come back.
export function openItems(s){
  const out=[];
  for(const x of s.claim?.items||[])out.push({kind:'claim',ref:sentenceKey(x.person,x),item:x});
  for(const x of s.pledge?.items||[])out.push({kind:'pledge',ref:extractionKey(x),item:x});
  for(const x of s.trade?.trades||[])if(x.status==='new')out.push({kind:'trade',ref:x.id,item:x});
  for(const [pid,p] of Object.entries(s.legal?.people||{}))for(const h of p.found||[])if(!h.about)out.push({kind:'legal',ref:`${pid}|${h.url}`,item:{...h,person:pid,name:p.name}});
  if(s.promise){
    const ids=s.profiled||new Set(),rank={high:0,medium:1,low:2};
    const open=(s.promise.items||[]).filter(x=>!s.decisions?.[x.id]&&ids.has(x.person));
    // what counts first: said outside debate, the surest links first
    open.sort((a,b)=>(a.debate?1:0)-(b.debate?1:0)||(rank[a.confidence]??3)-(rank[b.confidence]??3));
    for(const x of open)out.push({kind:'promise',ref:x.id,item:x});
  }
  // research leads: High first, then the newest
  const leads=openLeads(s.lead).sort((a,b)=>(a.significance==='high'?0:1)-(b.significance==='high'?0:1)||String(b.published).localeCompare(String(a.published)));
  for(const x of leads)out.push({kind:'lead',ref:leadKey(x),item:x});
  return out;
}
export function counts(s){const c=Object.fromEntries(KINDS.map(k=>[k,0]));for(const o of openItems(s))c[o.kind]++;
  c.caseToWrite=Object.values(s.legal?.people||{}).reduce((n,p)=>n+(p.found||[]).filter(h=>h.about).length,0);return c;}

const cut=(t,n)=>{t=String(t||'');return t.length>n?t.slice(0,n-1)+'…':t;};
export function card(o,n,label=x=>x){
  const x=o.item;
  if(o.kind==='claim')return `[${n}] VOTE CLAIM · ${x.person} · ${x.date} · ${x.where}\n    "${x.claim}"\n    ${x.url}\n    Bill (linked by Claude): ${x.bill}, ${String(x.titles?.[0]||'').replace(/\.$/,'')}. They said they voted ${x.said==='Yea'?'for':'against'} it.\n    Record: ${x.record.text} ${x.record.url}\n    → ${x.matches?'MATCHES what they said':'DOESN\'T MATCH what they said'}. y counts it · n turns it down (the wrong bill, or not their claim)`;
  if(o.kind==='pledge')return `[${n}] PLEDGE · ${x.person} · ${x.date} · ${x.where}\n    "${x.quote}"\n    ${x.url}\n    Question: ${label(x.question)}, side ${x.side} (${x.sideText||''})\n    y approves it (counts once its bills and votes are matched) · n turns it down`;
  if(o.kind==='trade')return `[${n}] STOCK TRADE · ${x.name} (${x.chamber==='S'?'Senate':'House'}) · ${x.owner==='member'?'their own account':x.owner+'\'s account'}\n    ${x.side} ${x.ticker||x.asset} (${x.kind}), ${x.amount||'amount not read'}; traded ${x.traded||'?'}, disclosed ${x.disclosed||'?'}\n    Filing: ${x.filing}\n    y the filing shows this trade · n it doesn't (wrong person or details). A disclosure isn't wrongdoing.`;
  if(o.kind==='legal')return `[${n}] LEGAL RECORD · ${x.name} (${x.person}) · ${x.source||''} ${x.date||''}\n    ${x.title||''}\n    ${x.url}\n    n not about them (someone else with the name, or only a mention) · y about them (a case to write in data/legal-reviews.json)`;
  if(o.kind==='lead')return `[${n}] RESEARCH LEAD (${x.significance}) · ${x.people?.length?x.people.map(p=>p.name).join(', '):(x.unmatched||[]).join(', ')||'no one on the site'} · ${x.publisher} ${x.published}${x.access!=='open'?` (${x.access})`:''}\n    ${x.title}\n    ${cut(x.summary,420)}\n    ${x.url}${x.primary_url?`\n    Record: ${x.primary_url}`:''}\n    Bears on: ${(x.scores||[]).map(k=>SCORE_NAMES[k]||k).join(', ')||'no score named'}${(x.touches||[]).length?` (${x.touches.map(t=>`${t.id}: ${t.grade}`).join(', ')})`:''}${x.open_item?` · open item: ${x.open_item}`:''}\n    To do: ${x.action||'check the record it points to'}\n    A lead, not evidence: it changes no score. c checked (the record was looked at and handled through its score's own steps) · d dismiss (not relevant, or not about them)`;
  const flags=(x.flags||[]).map(f=>FLAGS[f]||f);
  return `[${n}] PROMISE vs RECORD · ${x.name||x.person} · ${x.kind==='promise'?'promise':'stance'}, ${x.side==='oppose'?'against':'for'}${x.debate?' · said in debate: shown, not scored':''}\n    Said ${x.said.date} (${x.said.src.t}): "${cut(x.said.text,420)}"\n    ${x.said.src.u}\n    Bill: ${[x.measure||x.bill,x.title].filter(Boolean).join(' ')} (${x.link?.how==='named'?'named in it':'linked by subject'})\n    Record: ${didText(x)}\n    Draft verdict: ${x.draft?.label||'none'}: ${x.draft?.why||''}${flags.length?`\n    Check: ${flags.join(' · ')}`:''}\n    y the draft${VERDICTS.includes(x.draft?.assessment)?` (${verdictLabel(x.draft.assessment)})`:' (none: answer k p b c w u or n)'} · k kept · p partly · b broken · c changed · w waiting · u unclear · n not a promise or the wrong bill`;
}

// "1y 2n 3-5 y, 6=k": {number: letter}
export function parseAnswers(text){
  const out={};for(const m of String(text||'').matchAll(/(\d+)(?:\s*-\s*(\d+))?\s*[=:]?\s*([a-z])/gi)){const a=Number(m[1]),b=Number(m[2]||m[1]);for(let i=Math.min(a,b);i<=Math.max(a,b);i++)out[i]=m[3].toLowerCase();}return out;
}

// One answer applied to the loaded files (s). Returns {done: what happened, dirty: [file keys]} or {skip: why}.
export function apply(s,o,letter,{today=new Date().toISOString().slice(0,10),pledgeCheck}={}){
  const x=o.item;
  if(letter==='s')return {skip:'skipped'};
  if(!LETTERS[o.kind].includes(letter))return {skip:`"${letter}" isn't an answer for a ${o.kind} (${LETTERS[o.kind].split('').join(', ')})`};
  if(o.kind==='claim'){
    s.claim.items=s.claim.items.filter(y=>sentenceKey(y.person,y)!==o.ref);
    if(letter==='n'){(s.claim.read||={})[o.ref]={at:today,why:'turned down in the review desk',rejected:true};return {done:`turned down ${x.person}'s claim`,dirty:['claim']};}
    s.claims||={about:'',people:{}};
    (s.claims.people[x.person]||=[]).push({type:'vote',claim:x.claim,date:x.date,url:x.url,where:x.where,bill:x.named,record:x.record,matches:x.matches,
      note:`Checked against the record: ${x.why} The bill (${x.bill}${x.titles?.[0]?`, ${x.titles[0]}`:''}) was linked by Claude and approved by a person.`,reviewed:today,linked:'claude'});
    (s.claim.read||={})[o.ref]={at:today,why:'approved in the review desk'};
    return {done:`counted ${x.person}'s claim (${x.matches?'matches':'doesn\'t match'})`,dirty:['claim','claims'],next:'truth'};
  }
  if(o.kind==='pledge'){
    const rest=s.pledge.items.filter(y=>extractionKey(y)!==o.ref);
    if(letter==='n'){s.pledge.items=rest;s.pledge.rejected=[...new Set([...(s.pledge.rejected||[]),o.ref])];return {done:`turned down ${x.person}'s pledge`,dirty:['pledge']};}
    const {queue,left}=pledgeCheck([{...x}],s.coded||{});
    if(!queue.length)return {skip:`${x.person}'s pledge no longer passes the checks: ${left[0]?.why||'unknown'}`};
    const q=queue[0];s.coded=merge(s.coded||{},{[q.person]:{[q.question]:[[q.side,q.quote,q.date,q.url,q.where]]}});s.pledge.items=rest;
    return {done:`approved ${x.person}'s pledge`,dirty:['pledge','coded'],next:'statements'};
  }
  if(o.kind==='trade'){
    const t=s.trade.trades.find(y=>y.id===o.ref);t.status=letter==='y'?'checked':'wrong';t.reviewed=today;
    return {done:`${x.name}'s trade: ${letter==='y'?'the filing shows it':'the filing doesn\'t show it'}`,dirty:['trade']};
  }
  if(o.kind==='legal'){
    const p=s.legal.people[x.person],h=(p.found||[]).find(y=>y.url===x.url);
    if(letter==='y'){h.about=true;return {done:`${x.name}: about them, a case to write`,dirty:['legal'],next:'case'};}
    s.legalReviews||={about:'',people:{}};const r=(s.legalReviews.people[x.person]||={name:x.name,reviewed:today,cases:[],records:[]});
    if(!(r.records||=[]).includes(x.url))r.records.push(x.url);r.reviewed=today;s.legalReviews.reviewed=today;
    p.found=p.found.filter(y=>y.url!==x.url);if(!p.found.length)delete s.legal.people[x.person];
    return {done:`${x.name}: not about them`,dirty:['legal','legalReviews'],next:'legal'};
  }
  if(o.kind==='lead'){
    const f=(s.lead.findings||[]).find(y=>leadKey(y)===o.ref);f.status=letter==='c'?'checked':'dismissed';f.reviewed=today;
    return {done:`research lead "${cut(x.title,60)}": ${f.status}`,dirty:['lead']};
  }
  // promise
  if(letter==='n'){s.decisions[o.ref]={decision:'left out',why:'not a promise or the wrong bill (review desk)',at:today};return {done:`left out ${x.person}'s item`,dirty:['decisions']};}
  const assessment=letter==='y'?(VERDICTS.includes(x.draft?.assessment)?x.draft.assessment:null):KEYS[letter];
  if(!assessment)return {skip:'no draft verdict to take: answer k, p, b, c, w, u or n'};
  const note=assessment===x.draft?.assessment?x.draft.why:`Reviewed: ${verdictLabel(assessment)}. ${x.draft?.why||''}`.trim();
  const st=reviewedStatement(x,assessment,note,today);
  if(!addCheck(s.research,x.person,st)){s.decisions[o.ref]={decision:assessment,at:today,waiting:'no profile',person:x.person,statement:st};return {done:`kept ${x.person}'s verdict until they have a profile`,dirty:['decisions']};}
  s.decisions[o.ref]={decision:assessment,at:today};
  return {done:`${x.person}: ${verdictLabel(assessment)}`,dirty:['decisions','research']};
}

export const NEXT={truth:'npm run truth:build (counts the approved claims)',statements:'npm run statements:record (matches the approved pledges to bills and votes)',
  legal:'the monthly npm run legal:check clears the records marked not about them (or on the Mac: npm run legal:check -- --only <ids>)',case:'ask Claude to write the case for each record marked about them (data/legal-reviews.json, as the other cases are written)'};
const SAVE={research:v=>JSON.stringify(v,null,2),decisions:v=>JSON.stringify(Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))),null,1)+'\n',pledge:v=>JSON.stringify(v,null,1)};
function load(withPromises){
  const s={};for(const k of ['claim','pledge','trade','legal','legalReviews','claims','coded','lead'])s[k]=readIf(FILES[k]);
  if(withPromises){s.promise=readIf(FILES.promise);s.decisions=readIf(FILES.decisions)||{};s.research=readIf(FILES.research);s.profiled=s.research?profiledIds(s.research):new Set();}
  return s;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),arg=f=>{const i=args.indexOf(f);return i>=0?args[i+1]:null;};
  const s=load(true),Q=readIf('public/questions.json')?.questions||[],label=id=>Q.find(q=>q.id===id)?.label||id;
  for(const x of s.pledge?.items||[]){const q=Q.find(q=>q.id===x.question);if(q)x.sideText=q.sides[x.side];}
  if(args.includes('--decide')){
    const batch=readIf(BATCH);if(!batch?.items?.length){console.log('No batch to decide: run npm run review:desk -- --next 10 first.');process.exit(1);}
    const answers=parseAnswers(arg('--decide')),now=openItems(s),dirty=new Set(),next=new Set(),lines=[];
    const questions=new Set(Q.map(q=>q.id)),people=peopleSet();
    const pledgeCheck=(list,coded)=>checkExtractions(list,{people,questions,docsOf,coded});
    for(const b of batch.items){
      const letter=answers[b.n];if(!letter){lines.push(`  [${b.n}] skipped (no answer)`);continue;}
      const o=now.find(y=>y.kind===b.kind&&y.ref===b.ref);if(!o){lines.push(`  [${b.n}] already decided elsewhere`);continue;}
      const r=apply(s,o,letter,{pledgeCheck});
      if(r.skip){lines.push(`  [${b.n}] ${r.skip}`);continue;}
      lines.push(`  [${b.n}] ${r.done}`);r.dirty.forEach(d=>dirty.add(d));if(r.next)next.add(r.next);
    }
    for(const k of dirty)fs.writeFileSync(path.join(root,FILES[k]),(SAVE[k]||(v=>JSON.stringify(v,null,1)+'\n'))(s[k]));
    fs.rmSync(path.join(root,BATCH),{force:true});
    console.log(lines.join('\n'));
    console.log(dirty.size?`\nChanged: ${[...dirty].map(k=>FILES[k]).join(', ')}.${next.size?`\nNext: ${[...next].map(k=>NEXT[k]).join('; ')}.`:''}\nThen npm test, and commit and push the changed files.`:'\nNothing changed.');
    process.exit(0);
  }
  const c=counts(s),total=KINDS.reduce((n,k)=>n+c[k],0);
  if(args.includes('--next')){
    const size=Number(arg('--next'))||10,items=openItems(s).slice(0,size);
    if(!items.length){console.log('Nothing waits for review.');process.exit(0);}
    fs.mkdirSync(path.join(root,'.local'),{recursive:true});
    fs.writeFileSync(path.join(root,BATCH),JSON.stringify({made:new Date().toISOString(),items:items.map((o,i)=>({n:i+1,kind:o.kind,ref:o.ref}))},null,1));
    console.log(`${items.length} of ${total} waiting.\n\n${items.map((o,i)=>card(o,i+1,label)).join('\n\n')}\n\nAnswer like: npm run review:desk -- --decide "1y 2n 3-5y" (s or no answer skips one).`);
    process.exit(0);
  }
  console.log(`Waiting for review: ${total} in all.\n  vote claims (claim checker)        ${c.claim}\n  pledges (promise finder)           ${c.pledge}\n  stock trades (trade watch)         ${c.trade}\n  legal records (legal check)        ${c.legal}${c.caseToWrite?` (+${c.caseToWrite} about them, a case to write)`:''}\n  promises vs record (finder queue)  ${c.promise}\n  research leads (research scan)     ${c.lead}\nnpm run review:desk -- --next 10 shows the next 10.`);
}
