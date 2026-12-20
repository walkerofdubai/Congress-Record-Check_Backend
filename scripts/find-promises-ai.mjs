// The promise finder on autopilot (since Dec. 6, 2026). Two ways to have Claude read the new statements:
//   with no API key (the owner's plan): the weekly job only counts what is waiting and leaves a note ("ready for a Claude
//   batch", shown in the morning report); the owner asks Claude in a session to run a batch (plugins/promise-finder):
//     npm run promises:ai -- --batch 5   print the next 5 people's unread statements for Claude to read, and remember them
//     npm run promises:ai -- --finish    check what Claude saved (.local/promise-extractions.json), queue it, mark the batch read
//   with ANTHROPIC_API_KEY in .dev.vars: the weekly job calls the API itself, below.
// Claude reads the statements the weekly job collected (floor
// speeches in the person's own words, press releases, posts; data/collected-statements) that it hasn't read yet and
// picks out specific pledges. Every quote then goes through the same checks as the plugin (scripts/promise-extractions.mjs:
// word for word on the saved page, at that link, the person's own words, one per question per campaign) and waits in
// data/promise-extractions-queue.json. Nothing counts until a person runs npm run promises:extract -- --approve.
//   npm run promises:ai                    with a key: read up to 25 people's new statements (needs ANTHROPIC_API_KEY in .dev.vars)
//   npm run promises:ai -- --dry-run       count what is waiting to be read and estimate the cost; no key, no calls, nothing saved
//   npm run promises:ai -- --people 5      read at most 5 people this run (default 25)
//   npm run promises:ai -- --only abiggs   only that person
//   npm run promises:ai -- --campaign      also read the saved campaign websites (default: speeches, releases and posts only)
// Which documents were read is kept in data/promise-finder-state.json, so each is read once. A call that fails leaves its
// documents unread for the next run; a missing key stops the run ("not checked"), never "no pledges".
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import config from '../data/config.json' with {type:'json'};
import {campaignDocs,collectedDocs} from './question-statements.mjs';
import {queueExtractions} from './promise-extractions.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const STATE='data/promise-finder-state.json',MODEL=process.env.PROMISE_FINDER_MODEL||'claude-sonnet-5-5';
export const BATCH='.local/promise-batch.json',READY='.local/promise-finder-ready.json';
export const MAX_CHARS=60_000,DEFAULT_PEOPLE=25;
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
export const docKey=d=>`${d.url}|${String(d.date).slice(0,10)}`;

// A person's documents not read yet: collected statements (and campaign pages with --campaign).
export function pendingDocs(id,state,{campaign=false}={}){
  const done=new Set(state?.people?.[id]?.done||[]);
  const all=[...collectedDocs(readIf(`data/collected-statements/${id}.json`)),...(campaign?campaignDocs(readIf(`data/campaign-text/${id}.json`)):[])]
    .filter(d=>d.url&&/^\d{4}-\d{2}-\d{2}/.test(String(d.date||''))&&d.text);
  const seen=new Set();return all.filter(d=>{const k=docKey(d);if(done.has(k)||seen.has(k))return false;seen.add(k);return true;});
}
// How many people and documents wait for a read (for the morning report).
export function waiting(){const st=readIf(STATE);const t=config.people.map(p=>pendingDocs(p.id,st).length).filter(Boolean);return {people:t.length,documents:t.reduce((a,b)=>a+b,0)};}
// Documents in batches of at most MAX_CHARS (a long one is cut to fit; its quote check still runs on the saved page).
export function batches(docs,max=MAX_CHARS){
  const out=[];let cur=[],n=0;
  for(const d of docs){const t=d.text.length>max?d.text.slice(0,max):d.text;if(n+t.length>max&&cur.length){out.push(cur);cur=[];n=0;}cur.push({...d,text:t});n+=t.length;}
  if(cur.length)out.push(cur);return out;
}
export const RULES=`You find campaign pledges in what a member of Congress or a candidate said. Count a pledge only when ALL of these are true:
- It commits them in their own voice ("I will…", "I'll vote against…", "I support…", "<Name> will fight to…") about something they could do in office.
- It is specific and checkable (a vote, a bill, a clear policy). Skip slogans ("fighting for working families") and goals anyone could claim ("lower costs").
- It fits exactly one question in the list and takes one side by that question's wording. If it only gestures at the topic, skip it.
- It is NOT someone else's words quoted, sarcasm, debate, a description of a past vote ("I voted for…"), or a question.
- At most one per question per campaign year: the clearest.
Copy each quote character for character from the document, one or more whole sentences, never edited or merged. If nothing qualifies, return an empty list.
Reply with only JSON: {"pledges":[{"doc":<document number>,"question":"<question id>","side":0 or 1,"quote":"<exact text>"}]}`;
export function prompt(questions,docs){
  return `Questions (id | label | side 0 | side 1):\n${questions.map(q=>`${q.id} | ${q.label} | ${q.sides[0]} | ${q.sides[1]}`).join('\n')}\n\nDocuments:\n${docs.map((d,i)=>`=== Document ${i+1} | ${d.where} | ${String(d.date).slice(0,10)}\n${d.text}`).join('\n\n')}`;
}
// The model's reply as pledges: [{doc,question,side,quote}] (anything unreadable is "no pledges" for this call, said).
export function parseReply(text){
  const s=String(text||''),a=s.indexOf('{'),b=s.lastIndexOf('}');
  try{const j=JSON.parse(s.slice(a,b+1));return Array.isArray(j.pledges)?j.pledges:null;}catch{return null;}
}
// One call to the Anthropic Messages API.
export async function callClaude(userText,{key=process.env.ANTHROPIC_API_KEY,model=MODEL}={}){
  const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},
    body:JSON.stringify({model,max_tokens:4000,system:RULES,messages:[{role:'user',content:userText}]})});
  if(!r.ok)throw new Error(`Anthropic API ${r.status}: ${(await r.text()).slice(0,200)}`);
  const j=await r.json();return (j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('');
}
// Read one person's pending documents: returns {extractions, read:[docKey], failed}. `call` is injectable for tests.
export async function readPerson(id,docs,questions,call){
  const extractions=[],read=[];let unreadable=0;
  for(const batch of batches(docs)){
    const reply=await call(prompt(questions,batch)),pledges=parseReply(reply);
    if(!pledges){unreadable++;continue;}   // unreadable reply: these documents stay unread
    for(const p of pledges){const d=batch[Number(p?.doc)-1];if(d)extractions.push({person:id,question:p.question,side:p.side,quote:p.quote,url:d.url});}
    read.push(...batch.map(docKey));
  }
  return {extractions,read,unreadable};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),flag=f=>args.includes(f),val=f=>{const i=args.indexOf(f);return i>=0?args[i+1]:null;};
  const dry=flag('--dry-run'),max=Number(val('--people'))||DEFAULT_PEOPLE,only=val('--only'),campaign=flag('--campaign');
  const state=readIf(STATE)||{about:'Which saved documents the promise finder (npm run promises:ai) has read, so each is read once.',people:{}};
  const questions=readIf('public/questions.json').questions;
  const todo=config.people.map(p=>({id:p.id,docs:pendingDocs(p.id,state,{campaign})})).filter(x=>x.docs.length&&(!only||x.id===only)).sort((a,b)=>b.docs.length-a.docs.length);
  const chars=todo.reduce((n,x)=>n+x.docs.reduce((k,d)=>k+Math.min(d.text.length,MAX_CHARS),0),0);
  const thisRun=todo.slice(0,max),runChars=thisRun.reduce((n,x)=>n+x.docs.reduce((k,d)=>k+Math.min(d.text.length,MAX_CHARS),0),0);
  const est=c=>`about ${Math.round(c/4/1000)}k input tokens`;
  console.log(`${todo.length} people have unread statements (${todo.reduce((n,x)=>n+x.docs.length,0)} documents, ${est(chars)}). This run reads ${thisRun.length} people: ${est(runChars)}.`);
  if(dry)process.exit(0);
  if(flag('--batch')){
    const n=Number(val('--batch'))||5,pick=todo.slice(0,n);
    if(!pick.length){console.log('Nothing new to read.');process.exit(0);}
    fs.mkdirSync(path.join(root,'.local'),{recursive:true});
    fs.writeFileSync(path.join(root,BATCH),JSON.stringify({made:new Date().toISOString(),people:Object.fromEntries(pick.map(x=>[x.id,x.docs.map(docKey)]))},null,1));
    console.log(`Questions (id | label | side 0 | side 1):\n${questions.map(q=>`${q.id} | ${q.label} | ${q.sides[0]} | ${q.sides[1]}`).join('\n')}\n`);
    for(const x of pick){console.log(`##### PERSON ${x.id}`);for(const d of x.docs)console.log(`=== ${d.where} | ${String(d.date).slice(0,10)} | ${d.url}\n${d.text.length>MAX_CHARS?d.text.slice(0,MAX_CHARS):d.text}\n`);}
    process.exit(0);
  }
  if(flag('--finish')){
    const b=readIf(BATCH),input=readIf('.local/promise-extractions.json');
    if(!b?.people){console.log('Not checked: no batch is waiting (run npm run promises:ai -- --batch 5 first).');process.exit(1);}
    if(!input||!Array.isArray(input.extractions)){console.log('Not checked: .local/promise-extractions.json is missing or has no "extractions" list. The batch stays unread.');process.exit(1);}
    const r=queueExtractions(input.extractions);
    for(const [id,keys] of Object.entries(b.people)){const st=(state.people[id]||={done:[]});st.done=[...new Set([...(st.done||[]),...keys])];}
    fs.writeFileSync(path.join(root,STATE),JSON.stringify(state,null,1));fs.rmSync(path.join(root,BATCH),{force:true});
    console.log(r.report);console.log(`\nRead ${Object.keys(b.people).length} people. ${input.extractions.length} pledges proposed, ${r.queue.length} kept and queued for review, ${r.left.length} left out.`);
    process.exit(0);
  }
  if(!process.env.ANTHROPIC_API_KEY){
    // No key (the owner's plan): not a failure. Leave a note for the morning report and wait for a Claude batch.
    fs.mkdirSync(path.join(root,'.local'),{recursive:true});
    fs.writeFileSync(path.join(root,READY),JSON.stringify({at:new Date().toISOString(),people:todo.length,documents:todo.reduce((n,x)=>n+x.docs.length,0)}));
    console.log(`Ready for a Claude batch: ${todo.length} people have unread statements (${todo.reduce((n,x)=>n+x.docs.length,0)} documents). No API key is set, so nothing was read.`);process.exit(0);}
  if(!thisRun.length){console.log('Nothing new to read.');process.exit(0);}
  const all=[];let failed=0,unreadable=0,docsRead=0;
  for(const {id,docs} of thisRun){
    try{
      const r=await readPerson(id,docs,questions,callClaude);
      all.push(...r.extractions);unreadable+=r.unreadable;docsRead+=r.read.length;
      const st=(state.people[id]||={done:[]});st.done=[...new Set([...(st.done||[]),...r.read])];
    }catch(e){failed++;console.log(`${id}: ${e.message}`);if(/Anthropic API (401|403|429)/.test(e.message))break;}
  }
  fs.writeFileSync(path.join(root,STATE),JSON.stringify(state,null,1));
  const r=queueExtractions(all);
  console.log(`Read ${docsRead} documents. ${all.length} pledges proposed, ${r.queue.length} kept and queued for review, ${r.left.length} left out.${unreadable?` ${unreadable} replies could not be read (those documents stay unread).`:''}${failed?` ${failed} people failed (tried again next run).`:''}`);
  process.exit(failed&&!docsRead?1:0);
}
