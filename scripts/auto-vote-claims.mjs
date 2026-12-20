// Vote claims decided with no one reviewing (since Dec. 3, 2026, the owner's call): each sentence npm run truth:votes
// looked up (.local/vote-claim-checks/<id>.json) is decided by these rules, in place of a reviewer, and the sure ones go
// into data/record-claims.json, where npm run truth:build counts them for Trustworthy's Truthful Statements:
//   how they voted   the sentence says it plainly, one way: "voted for", "voted yes on", "voted in favor of", "voted to
//                    pass", "voted to cap / lower / expand / fund …" (a yes) or "voted against", "voted no on" (a no)
//   which bill       the sentence names the bill by its federal number (H.R. 6833, S. 5, H.J.Res. 7 …), only one, or
//                    else by a well-known name linked to exactly one bill ("the American Rescue Plan"), and they cast
//                    final votes (passage, agreeing to it, concurring, a conference report, a veto override) on it in
//                    only one Congress
//   the record       every final vote of theirs on that bill went the same way, before the date they said it
//   nothing else     no "first", "only", "always", "every", "both", "twice", "never", "didn't", "would", "will", "if" …
//                    around the vote itself: a claim with more in it than how they voted waits, and so does one that
//                    reports someone else's words ("She claims I voted…", "my opponent says…")
// The claim matches when that way is how they said they voted, and doesn't when it's the other way. Everything else stays
// in .local/vote-claim-queue.json, not counted, until the record makes it sure. A claim already in data/record-claims.json
// or held in a batch (data/statement-batches/*-votes-*-approval.json, "held") is left as it is.
//   npm run truth:auto                 decide and add the sure ones
//   npm run truth:auto -- --dry-run    only print what would be added
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
// One sentence, the same everywhere it's kept (data/record-claims.json, the claim checker's queue): who, where, what.
export const sentenceKey=(pid,x)=>`${pid}|${x.url}|${String(x.text??x.claim).trim()}`;
const YES=/\bvot(?:ed|es|ing) (?:for|yes on|yea on|in favor of|to (?:pass|approve|cap|lower|raise|expand|extend|fund|protect|create|strengthen|reauthorize|invest|deliver))\b|\bcast (?:my|his|her|their|a) (?:vote|ballot) for\b/i;
const NO=/\bvot(?:ed|es|ing) (?:against|no on|nay on|to oppose)\b|\bcast (?:my|his|her|their|a) (?:vote|ballot) against\b/i;
const MORE=/\b(?:first|only|always|every|each|both|twice|never|didn'?t|did not|wouldn'?t|would|will|if|unless|almost|nearly|most|bipartisan|unanimous(?:ly)?|again|also opposed|but|and against|or against|and for|or for)\b/i;
const OTHERS=/\b(?:claims?|claimed|says|said|saying|accus\w*|alleg\w*|falsely|lies?|lying|attack\w*|ads?|opponents?|smear\w*|critics?|wrongly|reports?)\b/i;
// The bill numbers a sentence names: "H.R. 6833", "HR 1", "S. 5", "H.J.Res. 7", "S. Con. Res. 3" (not a state's "HB 40").
const NUM=/\b(H\.?\s?R\.?|S\.?|H\.?\s?J\.?\s?Res\.?|S\.?\s?J\.?\s?Res\.?|H\.?\s?Con\.?\s?Res\.?|S\.?\s?Con\.?\s?Res\.?|H\.?\s?Res\.?|S\.?\s?Res\.?)\s?(\d{1,5})\b/g;
const TYPE={hr:'hr',s:'s',hjres:'hjres',sjres:'sjres',hconres:'hconres',sconres:'sconres',hres:'hres',sres:'sres'};
export function namedBills(text){
  const out=new Set();for(const m of String(text||'').matchAll(NUM)){const t=TYPE[m[1].replace(/[\s.]/g,'').toLowerCase()];if(t)out.add(`${t}-${Number(m[2])}`);}
  return [...out];
}
// Which way the sentence says they voted: 'Yea', 'Nay', or null (neither, both, or more in it than that). The words that
// would add to the claim are looked for up to a few words past the vote itself, so what the sentence says the bill did
// ("…which will lower costs") doesn't hold it back.
export function claimDirection(text){
  const t=String(text||''),yes=YES.exec(t),no=NO.exec(t);
  if(!!yes===!!no)return null;
  const m=yes||no;if(MORE.test(t.slice(0,m.index+m[0].length+45)))return null;
  // Someone else's words about how they voted ("She claims I voted…", "my opponent says…"): not their claim.
  if(OTHERS.test(t.slice(0,m.index)))return null;
  return yes?'Yea':'Nay';
}
const fmt=d=>{const x=new Date(`${d}T12:00:00Z`);return isNaN(x)?d:x.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});};
const LABEL={hr:'H.R.',s:'S.',hjres:'H.J.Res.',sjres:'S.J.Res.',hconres:'H.Con.Res.',sconres:'S.Con.Res.',hres:'H.Res.',sres:'S.Res.'};
const ord=n=>`${n}${n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th'}`;
// One checked sentence: {decision: 'match'|'mismatch'|null, why, record?}.
export function decideClaim(item){
  const dir=claimDirection(item.text);if(!dir)return {decision:null,why:'It doesn\'t say plainly, one way, how they voted, or says more than that.'};
  // The bill: named by number, or else by a well-known name the finder linked to exactly one bill ("the American Rescue
  // Plan": 117-hr-1319).
  const named=namedBills(item.text),linked=!named.length&&(item.bills||[]).length===1?item.bills[0]:null;
  if(named.length>1)return {decision:null,why:'It names more than one bill.'};
  if(!named.length&&!linked)return {decision:null,why:'It doesn\'t name one bill by number or by a well-known name.'};
  const [,t,n]=linked?String(linked).split('-'):['',...named[0].split('-')];
  const isBill=v=>linked?v.bill===linked:String(v.bill).endsWith(`-${t}-${n}`);
  return recordCheck(item,dir,isBill,t,n);
}
// The record's side of a claim, once the way they said they voted (dir) and the bill are known: their final votes on
// it before they said it, in one Congress, all one way. The claim checker (scripts/claim-check.mjs) uses the same rules
// for the bills Claude links. {decision: 'match'|'mismatch'|null, why, record?}
export function recordCheck(item,dir,isBill,t,n){
  const finals=(item.votes||[]).filter(v=>v.final&&(v.cast==='Yea'||v.cast==='Nay')&&isBill(v)&&(!item.date||String(v.date)<=item.date));
  const congresses=new Set(finals.map(v=>v.congress));
  if(!finals.length)return {decision:null,why:'No final vote of theirs on that bill before they said it.'};
  if(congresses.size>1)return {decision:null,why:'That number was a bill they voted on in more than one Congress.'};
  const casts=new Set(finals.map(v=>v.cast));if(casts.size>1)return {decision:null,why:'Their final votes on it went both ways.'};
  const cast=[...casts][0],first=finals.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0];
  const label=`${LABEL[t]} ${n} (${ord(first.congress)} Congress; ${first.chamber==='S'?'Senate':'House'}, ${fmt(first.date)})`;
  const q=String(first.question||'').replace(/^On\s+/i,'').replace(/^Motion to\s+/i,'').toLowerCase()||'final passage';
  const more=finals.length>1?`, and ${finals.length-1} more final vote${finals.length>2?'s':''} on it the same way`:'';
  const record={text:`Voted ${cast==='Yea'?'yes':'no'} on ${q} of ${label}${more}.`,url:first.url,votes:finals.map(v=>({bill:v.bill,chamber:v.chamber,roll:v.roll,date:v.date,cast:v.cast,url:v.url}))};
  return {decision:cast===dir?'match':'mismatch',why:cast===dir?'Their final votes match what they said.':`They said they voted ${dir==='Yea'?'for':'against'} it; their final votes were ${cast==='Yea'?'yes':'no'}.`,record};
}
// Every checked sentence not already decided: the entries to add ({person: [entry]}) and the ones that wait.
export function autoClaims(checks,{decided,held,today}){
  const key=(p,x)=>`${p}|${x.url}|${String(x.text||x.claim).trim()}`,add={},wait=[];
  for(const [pid,items] of Object.entries(checks)){
    for(const item of items||[]){const k=key(pid,item);if(decided.has(k)||held.has(k))continue;
      const d=decideClaim(item);
      if(!d.decision){wait.push({person:pid,text:item.text,url:item.url,why:d.why});continue;}
      (add[pid]||=[]).push({type:'vote',claim:item.text,date:item.date,url:item.url,where:item.where,bill:null,record:d.record,matches:d.decision==='match',note:`Checked automatically: ${d.why}`,reviewed:today,auto:true});
    }
  }
  return {add,wait};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir=path.join(root,'.local','vote-claim-checks');
  if(!fs.existsSync(dir)){console.log('No vote-claim checks yet: run npm run truth:find and npm run truth:votes first.');process.exit(0);}
  const checks=Object.fromEntries(fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),readIf(`.local/vote-claim-checks/${f}`)||[]]));
  const claims=readIf('data/record-claims.json')||{about:'',people:{}},decided=new Set(),held=new Set();
  for(const [p,list] of Object.entries(claims.people||{}))for(const x of list)decided.add(`${p}|${x.url}|${String(x.claim).trim()}`);
  for(const f of fs.readdirSync(path.join(root,'data','statement-batches')).filter(f=>/-votes-.*-approval\.json$/.test(f)))
    for(const x of readIf(`data/statement-batches/${f}`)?.held||[])held.add(`${x.person}|${x.url}|${String(x.claim).trim()}`);
  // the claim checker's (scripts/claim-check.mjs): queued for a person, or turned down by one
  const cq=readIf('data/claim-check-queue.json');for(const x of cq?.items||[])held.add(`${x.person}|${x.url}|${String(x.claim).trim()}`);
  for(const [k,v] of Object.entries(cq?.read||{}))if(v.rejected)held.add(k);
  const today=new Date().toISOString().slice(0,10),{add,wait}=autoClaims(checks,{decided,held,today});
  const n=Object.values(add).flat().length,m=Object.values(add).flat().filter(x=>!x.matches).length;
  for(const [p,list] of Object.entries(add))for(const x of list)console.log(`  ${p}: ${x.matches?'matches':'DOESN\'T MATCH'} · ${x.claim.slice(0,110)}`);
  if(!process.argv.includes('--dry-run')){
    for(const [p,list] of Object.entries(add))(claims.people[p]||=[]).push(...list);
    if(n)fs.writeFileSync(path.join(root,'data','record-claims.json'),JSON.stringify(claims,null,1)+'\n');
    fs.mkdirSync(path.join(root,'.local'),{recursive:true});fs.writeFileSync(path.join(root,'.local','vote-claim-queue.json'),JSON.stringify({built:today,wait},null,1)+'\n');
  }
  console.log(`Decided automatically: ${n} vote claim${n===1?'':'s'}${m?` (${m} don't match the record)`:''}${process.argv.includes('--dry-run')?' (dry run, nothing written)':' added to data/record-claims.json'}; ${wait.length} not sure enough, waiting (.local/vote-claim-queue.json).`);
}
