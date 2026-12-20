// Statements tagged to the alignment questions with no one reviewing (since Dec. 3, 2026, the owner's call): the
// sentences on a person's campaign websites and in their press releases (data/campaign-text, data/collected-statements)
// that the rules make sure go into data/question-statements.json, where npm run statements:record turns them into
// stances and promises. Floor speeches and social posts wait for a person: in a dry run half the floor-speech matches
// were debate, quoting or sarcasm ("We will just arbitrarily impose tariffs."). The rules, in place of a reviewer:
//   a commitment    the sentence commits them or states their stance: "I will…", "Josh will fight to…", "I support…"
//                   (build-promises.mjs promiseWords), not a procedural line from a floor speech
//   one question    it names one question's topic only (data/question-search.json)
//   one side        that question's wording cues (data/question-side-cues.json) point to one side and not the other,
//                   with no word that could turn it around (not, never, oppose, stop, repeal, end, exempt, attempts
//                   to …) earlier in its clause
//   trusted cues    a question's cues are used only while they agree with every statement a person tagged on it, at
//                   least three of them, checked each run (statements added by this script don't count toward that)
//   their words     not inside a quotation that opened earlier in the paragraph (an opponent's words quoted on their page),
//                   nor inside an aside set off by dashes ("—House Democrats routinely introduce an amendment to…—")
//   once            at most one statement per question per campaign, as for the ones a person tags
// Everything else waits for a person. What's added is listed in a batch file (data/statement-batches/<date>-auto-
// approval.json) and in data/auto-statements.json, so it can be told apart and undone.
//   npm run statements:auto                 tag and add (then npm run statements:record)
//   npm run statements:auto -- --dry-run    only print what would be added
//   npm run statements:auto -- --check      only print how each question's cues agree with the tagged statements
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {promiseWords} from './build-promises.mjs';
import {campaignDocs,collectedDocs,statementCandidates,campaignOf} from './question-statements.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
// Words that could turn a cue around when they come just before it.
const FLIP=/\b(?:not|never|no|oppose[sd]?|opposing|against|stop|stopping|block|blocking|reject|rejecting|repeal|repealing|end|ending|eliminate|eliminating|abolish|abolishing|cut|cuts|cutting|slash|slashing|reverse|reversing|undo|instead of|rather than|so-called|exempt(?:s|ed|ing|ion)?|attempts?|(?:any|every|all) (?:efforts?|plans?|moves?|schemes?)|fight(?:ing)? (?:against|off))\b|n['’]t\b/i;
// The words before a cue that could turn it around: back to the start of its clause, at most 200 characters.
const before=(t,i)=>{const from=Math.max(0,i-200),seg=t.slice(from,i),cut=Math.max(seg.lastIndexOf('. '),seg.lastIndexOf('; '),seg.lastIndexOf(': '),seg.lastIndexOf(' – '),seg.lastIndexOf(' — '));return cut>=0?seg.slice(cut+2):seg;};
// Floor-speech lines that only look like commitments: the Record's procedure, thanks, and quoting others.
const JUNK=/^#+[^:“"]{0,80}:|\bLearn more\b|\blol\b|include in the Record|\bI (?:will |)yield|unanimous consent|reserve the balance|\bI (?:want to |would like to )?thank|``|''|I rise (?:today )?(?:in|to)|we (?:will|are going to) (?:vote|hear|consider)|\bHe (?:wants|will)\b|\bThey (?:want|will)\b|\b(?:said|says|saying|asked|told us): /i;
export const MIN_AGREE=3;
// The sources read: campaign websites and press releases.
export const SOURCES=/^(?:Campaign website|Press release)\b/;
export function compileCues(file){
  const out={};for(const [q,s] of Object.entries(file?.cues||{}))out[q]={0:(s['0']||[]).map(r=>new RegExp(r,'i')),1:(s['1']||[]).map(r=>new RegExp(r,'i'))};
  return out;
}
// A cue inside an aside set off by dashes: context, not what they commit to (since Dec. 3, 2026).
export const inAside=(t,i)=>(t.slice(0,i).match(/—|–|--/g)||[]).length%2===1&&/—|–|--/.test(t.slice(i));
// The side a sentence takes on a question by its wording: 0, 1, or null (neither, both, or a cue turned around).
export function sideOf(text,q,cues){
  const c=cues[q];if(!c)return null;const t=String(text||''),hit=[];
  for(const side of [0,1])for(const re of c[side]){const m=re.exec(t);if(m){hit.push({side,flipped:FLIP.test(before(t,m.index))||inAside(t,m.index)});break;}}
  if(hit.length!==1||hit[0].flipped)return null;
  return hit[0].side;
}
// How each question's cues agree with the statements people tagged: {question: {decided, agree, disagree, wrong: []}}.
export function checkCues(coded,cues,{skip=new Set()}={}){
  const out={};for(const q of Object.keys(cues))out[q]={decided:0,agree:0,disagree:0,wrong:[]};
  for(const [pid,byQ] of Object.entries(coded||{})){if(pid==='about')continue;
    for(const [q,list] of Object.entries(byQ||{})){if(!out[q])continue;
      for(const t of list||[]){if(skip.has(`${pid}|${q}|${t[2]}|${t[3]}`))continue;const s=sideOf(t[1],q,cues);if(s==null)continue;
        const r=out[q];r.decided++;if(s===t[0])r.agree++;else{r.disagree++;r.wrong.push({person:pid,side:t[0],quote:t[1]});}}}}
  return out;
}
export const trusted=check=>new Set(Object.entries(check).filter(([,r])=>r.disagree===0&&r.agree>=MIN_AGREE).map(([q])=>q));
// A sentence inside a quotation that opened earlier in its paragraph: someone else's words, quoted on their page.
export function inQuote(docs,text,url){
  for(const d of docs){if(url&&d.url!==url)continue;const t=String(d.text||''),i=t.indexOf(text);if(i<0)continue;
    const seg=t.slice(t.lastIndexOf('\n',i)+1,i),n=c=>seg.split(c).length-1;
    return n('“')>n('”')||n('"')%2===1;}
  return false;
}
// One person's new tags from their documents: {question: [[side, quote, date, url, where]]}.
export function autoTags({docs,names,mine,cues,use,searches}){
  const add={};
  for(const c of statementCandidates(docs,searches)){
    const s=c.seen[0];if(!s?.date||c.questions.length!==1||!SOURCES.test(s.where||''))continue;const q=c.questions[0];if(!use.has(q))continue;
    const text=String(c.text||'').trim();if(text.length<25||text.length>400||JUNK.test(text)||/\?\s*$/.test(text))continue;
    if(!promiseWords(text,names)||inQuote(docs,text,s.url))continue;
    const side=sideOf(text,q,cues);if(side==null)continue;
    const have=[...(mine[q]||[]),...(add[q]||[])];if(have.some(t=>campaignOf(t[4],t[2])===campaignOf(s.where,s.date)))continue;
    (add[q]||=[]).push([side,text,s.date,s.url,s.where]);
  }
  return add;
}

// Incremental (since Dec. 6, 2026): a person is read again only when something that decides their tags changed: their
// campaign text, collected statements or tagged statements, or the shared rules (cues trusted, question searches). A
// weekly run then reads the few people with new text instead of everyone (227 s with nothing new, before).
export const fingerprint=(...parts)=>crypto.createHash('sha1').update(parts.map(x=>typeof x==='string'?x:JSON.stringify(x??null)).join('\u0001')).digest('hex');
export const rulesPrint=(cues,use,searches)=>fingerprint(Object.fromEntries(Object.entries(cues).map(([q,c])=>[q,[c[0].map(String),c[1].map(String)]])),[...use].sort(),searches,FLIP.source,JUNK.source);

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const coded=readIf('data/question-statements.json')||{},cues=compileCues(readIf('data/question-side-cues.json')),log=readIf('data/auto-statements.json')||{about:'',tags:[]};
  const skip=new Set(log.tags||[]),check=checkCues(coded,cues,{skip}),use=trusted(check);
  if(process.argv.includes('--check')){
    for(const [q,r] of Object.entries(check).sort((a,b)=>b[1].decided-a[1].decided)){console.log(`${use.has(q)?'used   ':'waiting'} ${q}: ${r.agree} of ${r.decided} tagged statements agree${r.disagree?`; ${r.disagree} don't`:''}${!r.disagree&&r.agree<MIN_AGREE?` (needs ${MIN_AGREE})`:''}`);
      for(const w of r.wrong.slice(0,3))console.log(`          ${w.person} tagged ${w.side}: ${w.quote.slice(0,120)}`);}
    process.exit(0);
  }
  const searches=readIf('data/question-search.json')||{};delete searches.about;
  const R=readIf('public/research.json')||{},E=readIf('public/members-elect.json')?.members||[],S=readIf('public/senate.json')?.senators||[],H=readIf('public/house.json')?.members||[];
  const people=new Map([...S,...H,...E,...(R.members||[]),...(R.cands||[]),...(R.featured||[])].map(p=>[p.id,p]));
  const docsOf=id=>{const f=d=>readIf(`data/${d}/${id}.json`);return [...campaignDocs(f('campaign-text')),...collectedDocs(f('collected-statements'))].filter(d=>SOURCES.test(d.where||''));};
  const ids=new Set(['campaign-text','collected-statements'].flatMap(d=>{try{return fs.readdirSync(path.join(root,'data',d)).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5));}catch{return [];}}));
  const today=new Date().toISOString().slice(0,10),batch={};let n=0,skipped=0;
  const SEEN='.local/auto-statements-seen.json',rules=rulesPrint(cues,use,searches),all=process.argv.includes('--all');
  const seen0=readIf(SEEN),seen=seen0&&seen0.rules===rules&&!all?seen0.people||{}:{},nextSeen={};
  const bytes=(d,id)=>{try{return fs.readFileSync(path.join(root,'data',d,`${id}.json`),'utf8');}catch{return '';}};
  for(const id of [...ids].sort()){const p=people.get(id);if(!p)continue;
    const fp=fingerprint(bytes('campaign-text',id),bytes('collected-statements',id),coded[id]||{},p.short,p.name);
    nextSeen[id]=fp;if(seen[id]===fp){skipped++;continue;}
    const names=[p.short,String(p.name||'').split(/\s+/)[0]].filter((x,i,a)=>x&&a.indexOf(x)===i);
    const add=autoTags({docs:docsOf(id),names,mine:coded[id]||{},cues,use,searches});
    for(const [q,list] of Object.entries(add))for(const t of list){((batch[id]||={})[q]||=[]).push(t);n++;console.log(`  ${id} · ${q} ${t[0]} · ${t[4]||""} · ${t[1].slice(0,160)}`);}
  }
  if(!process.argv.includes('--dry-run')&&n){
    for(const [id,byQ] of Object.entries(batch))for(const [q,list] of Object.entries(byQ)){((coded[id]||={})[q]||=[]).push(...list);for(const t of list)skip.add(`${id}|${q}|${t[2]}|${t[3]}`);}
    fs.writeFileSync(path.join(root,'data','question-statements.json'),JSON.stringify(coded,null,1)+'\n');
    fs.writeFileSync(path.join(root,'data','auto-statements.json'),JSON.stringify({about:'Statements npm run statements:auto added with no one reviewing (since Dec. 3, 2026), as person|question|date|link, so they are told apart from the ones a person tagged (they don\'t count toward trusting a question\'s cues) and can be undone.',tags:[...skip].sort()},null,1)+'\n');
    let f=`data/statement-batches/${today}-auto-approval.json`;for(let i=2;fs.existsSync(path.join(root,f));i++)f=`data/statement-batches/${today}-auto-${i}-approval.json`;
    fs.writeFileSync(path.join(root,f),JSON.stringify({about:'Statements tagged with no one reviewing, by npm run statements:auto (scripts/auto-statements.mjs): {person: {question: [[side, quote, date, link, where]]}}.',status:`added automatically ${today}: ${n} tags moved into data/question-statements.json`,people:batch},null,1)+'\n');
  }
  // Remembered only after a real run, and a person who just got tags is read once more next time (their tags now count).
  if(!process.argv.includes('--dry-run')){for(const id of Object.keys(batch))delete nextSeen[id];fs.mkdirSync(path.join(root,'.local'),{recursive:true});fs.writeFileSync(path.join(root,SEEN),JSON.stringify({rules,people:nextSeen}));}
  console.log(`Read ${Object.keys(nextSeen).length-skipped} people, skipped ${skipped} with nothing new.`);
  console.log(`Tagged automatically: ${n} statement${n===1?'':'s'}${process.argv.includes('--dry-run')?' (dry run, nothing written)':n?' added (now npm run statements:record)':''}; cues trusted for ${use.size} of ${Object.keys(cues).length} questions.`);
}
