// The promise finder's checker (since Dec. 5, 2026): pledges that Claude read out of a person's saved campaign
// websites, posts, press releases and speeches (plugins/promise-finder), checked word for word against the saved text
// and queued for a person to approve. Nothing here changes a score until you run --approve.
//   npm run promises:extract -- --text <id>        print that person's saved documents (what the skill reads)
//   npm run promises:extract -- <file>             check Claude's extractions (default .local/promise-extractions.json)
//   npm run promises:extract -- <file> --dry-run   print the report, save nothing
//   npm run promises:extract -- --approve [ids]    move the queued pledges (all, or only those people) into
//                                                  data/question-statements.json; then npm run statements:record
// Input: {"extractions":[{"person":"abiggs","question":"<id in public/questions.json>","side":0|1,"quote":"...","url":"..."}]}.
// The checks, in place of trust: the person and question exist; the quote is word for word (curly quotes and spaces
// aside; "..." joins pieces in order) in a saved document of that person at that exact link; the date and the source
// title come from the saved document, never from the extraction; the quote isn't inside someone else's quoted words (an opponent quoted on their page); the quote commits them (build-promises promiseWords);
// the quote is 30 to 700 characters; one pledge per question per campaign (also against what is already tagged).
// Anything that fails is left out and listed with why.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {promiseWords} from './build-promises.mjs';
import {campaignDocs,collectedDocs,campaignOf} from './question-statements.mjs';
import {plain,merge,CODED} from './accept-statements.mjs';
import {inQuote} from './auto-statements.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const QUEUE='data/promise-extractions-queue.json',INPUT='.local/promise-extractions.json',REPORT='.local/promise-extractions-report.md';
import config from '../data/config.json' with {type:'json'};
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};

// Every saved document of one person: [{text,date,url,where}]. Campaign text and collected statements are the two
// places the refresh saves what they said.
export const docsOf=id=>[...campaignDocs(readIf(`data/campaign-text/${id}.json`)),...collectedDocs(readIf(`data/collected-statements/${id}.json`))].filter(d=>d.url&&/^\d{4}-\d{2}-\d{2}/.test(String(d.date||'')));

// One pledge, the same however it was found: who, which question, the page and the quote.
export const extractionKey=x=>`${x.person}|${x.question}|${x.url}|${String(x.quote||'').trim()}`;
// Is the quote in the document, word for word? Pieces joined by "..." must all be there, in order.
export function quoteIn(text,quote){
  const pieces=plain(quote).split(/\s*(?:\.\.\.|…)\s*/).map(x=>x.replace(/^[\s,.;:-]+|[\s,;:-]+$/g,'')).filter(Boolean);
  if(pieces.join(' ').length<15)return false;
  const t=plain(text);let at=0;
  for(const p of pieces){const i=t.indexOf(p,at);if(i<0)return false;at=i+p.length;}
  return true;
}
// Extractions checked: {queue:[{person,question,side,quote,date,url,where}], left:[{person,question,quote,why}]}.
// The names a pledge may use for the person ("Josh will fight to…"): as auto-statements does.
export const namesOf=(id,people=config.people)=>{const p=people.find(x=>x.id===id);return p?[p.short,String(p.name||'').split(/\s+/)[0]].filter((x,i,a)=>x&&a.indexOf(x)===i):[];};
export function checkExtractions(list,{people,questions,docsOf:docs=docsOf,coded={},queued=[],namesOf:names=namesOf}){
  const queue=[],left=[];
  const taken=(pid,qid,camp)=>[...(coded[pid]?.[qid]||[]).map(x=>campaignOf(x[4],x[2])),...queued.concat(queue).filter(x=>x.person===pid&&x.question===qid).map(x=>campaignOf(x.where,x.date))].includes(camp);
  for(const e of list||[]){
    const quote=String(e?.quote||'').trim(),pid=e?.person,qid=e?.question;
    const no=why=>left.push({person:pid,question:qid,quote:quote.slice(0,80),why});
    if(!people.has(pid))no('not a person on the site');
    else if(!questions.has(qid))no('not a question');
    else if(![0,1].includes(e.side))no('no side');
    else if(quote.length<30||quote.length>700)no('the quote is under 30 or over 700 characters');
    else{
      const doc=docs(pid).find(d=>d.url===e.url&&quoteIn(d.text,quote));
      if(!doc)no(docs(pid).some(d=>d.url===e.url)?'the quote isn\'t word for word in the saved page':'no saved document at that link');
      else if(inQuote([doc],quote,doc.url))no('the quote sits inside someone else\'s quoted words')
      else if(!promiseWords(quote,names(pid)))no('the quote doesn\'t commit them (no "I will…" or stated stance)');
      else if(taken(pid,qid,campaignOf(doc.where,doc.date)))no(`already tagged for the ${campaignOf(doc.where,doc.date)} campaign`);
      else queue.push({person:pid,question:qid,side:e.side,quote,date:String(doc.date).slice(0,10),url:doc.url,where:doc.where});
    }
  }
  return {queue,left};
}
export const peopleSet=()=>{const R=readIf('public/research.json');return new Set([...R.members,...(R.cands||[]),...(R.featured||[]),...(readIf('public/senate.json')?.senators||[]),...(readIf('public/house.json')?.members||[]),...(readIf('public/members-elect.json')?.members||[])].map(p=>p.id));};

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),flag=f=>args.includes(f),pos=args.filter(a=>!a.startsWith('--'));
  const Q=readIf('public/questions.json').questions;
  if(flag('--text')){
    const id=pos[0];if(!id){console.log('Name the person: npm run promises:extract -- --text <id>');process.exit(1);}
    const ds=docsOf(id);if(!ds.length){console.log(`No saved documents for ${id}. Nothing was read.`);process.exit(0);}
    console.log(`Questions:\n${Q.map(q=>`${q.id} | ${q.label} | side 0 = ${q.sides[0]}, side 1 = ${q.sides[1]}`).join('\n')}\n`);
    for(const d of ds)console.log(`=== ${d.where} | ${String(d.date).slice(0,10)} | ${d.url}\n${d.text}\n`);
    process.exit(0);
  }
  const queued=readIf(QUEUE)?.items||[];
  if(flag('--approve')){
    if(!queued.length){console.log('The queue is empty.');process.exit(0);}
    const coded=readIf(CODED)||{},take=queued.filter(x=>!pos.length||pos.includes(x.person)),add={};
    const {queue,left}=checkExtractions(take.map(x=>({...x})),{people:peopleSet(),questions:new Set(Q.map(q=>q.id)),coded});
    for(const x of queue)((add[x.person]||={})[x.question]||=[]).push([x.side,x.quote,x.date,x.url,x.where]);
    if(!flag('--dry-run')){
      fs.writeFileSync(path.join(root,CODED),JSON.stringify(merge(coded,add),null,1));
      const done=new Set(queue.map(x=>x.person+'|'+x.question+'|'+x.url)),rest=queued.filter(x=>!done.has(x.person+'|'+x.question+'|'+x.url));
      const q=readIf(QUEUE);q.items=rest;fs.writeFileSync(path.join(root,QUEUE),JSON.stringify(q,null,1));
    }
    console.log(`${flag('--dry-run')?'Would move':'Moved'} ${queue.length} pledges into ${CODED}; ${left.length} no longer pass.${queue.length?' Next: npm run statements:record':''}`);
    for(const l of left)console.log(`  left out: ${l.person} ${l.question}: ${l.why}`);
    process.exit(0);
  }
  const file=pos[0]||INPUT,input=readIf(file);
  if(!input||!Array.isArray(input.extractions)){console.log(`Not checked: ${file} is missing or has no "extractions" list.`);process.exit(1);}
  const r=queueExtractions(input.extractions,{dry:flag('--dry-run')});console.log(r.report);
}
// Check extractions and add what passes to the queue (and the report), unless dry. Returns {queue,left,report}.
export function queueExtractions(extractions,{dry=false}={}){
  const Q=readIf('public/questions.json').questions,queued=readIf(QUEUE)?.items||[];
  // turned down before in the review desk (npm run review:desk): left out, so a re-run doesn't queue them again
  const prev=readIf(QUEUE)||{},no=new Set(prev.rejected||[]),fresh=[],gone=[];
  for(const e of extractions||[])(no.has(extractionKey(e))?gone:fresh).push(e);
  const r=checkExtractions(fresh,{people:peopleSet(),questions:new Set(Q.map(q=>q.id)),coded:readIf(CODED)||{},queued});
  const queue=r.queue,left=[...r.left,...gone.map(e=>({person:e.person,question:e.question,quote:String(e.quote||'').slice(0,80),why:'turned down before in the review desk'}))];
  const out=[...queued,...queue],label=Object.fromEntries(Q.map(x=>[x.id,x.label]));
  const lines=[`# Promise finder report`,``,`${extractions.length} extracted; ${queue.length} word-for-word and queued (${queued.length} already waiting); ${left.length} left out.`,``,
    ...queue.map(x=>`- **${x.person}**, ${label[x.question]} (${Q.find(z=>z.id===x.question).sides[x.side]}): "${x.quote}" (${x.where}, ${x.date}) ${x.url}`),``,
    ...(left.length?[`Left out:`,...left.map(l=>`- ${l.person} ${l.question}: "${l.quote}": ${l.why}`)]:[])];
  if(!dry){
    fs.writeFileSync(path.join(root,QUEUE),JSON.stringify({about:'Pledges Claude read out of saved campaign text, checked word for word, waiting for a person to approve them (npm run promises:extract -- --approve, or one at a time in npm run review:desk). Nothing here counts on the site yet. From scripts/promise-extractions.mjs.',built:new Date().toISOString().slice(0,10),items:out,...(prev.rejected?.length?{rejected:prev.rejected}:{})},null,1));
    fs.mkdirSync(path.join(root,'.local'),{recursive:true});fs.writeFileSync(path.join(root,REPORT),lines.join('\n'));
  }
  return {queue,left,report:lines.join('\n')};
}
