// The White House's formal positions on bills: Statements of Administration Policy (since Dec. 10, 2026; npm run
// exec:statements, weekly through scripts/autopilot.mjs). No key.
//
// Read from the American Presidency Project's collection (UC Santa Barbara), which keeps each statement as plain text
// with its date, newest first, 50 to a page (the address below since Dec. 10, 2026; the app-categories one answered 404):
// https://www.presidency.ucsb.edu/documents/presidential-documents-archive-guidebook/statements-administration-policy-reagan-1985
//
// Rule 1 (decides itself): the position comes from the statement's own words. "Recommend that he veto", "would veto" or
// "opposes" is oppose; "supports" (and no veto threat or "opposes") is support. A statement with both, or neither, is
// left for a reviewer (pos null).
//
// COUNTED (approved Dec. 15, 2026): a position on a bill counts as the president's statement on it for Working Families
// First and Ideology (scripts/exec-actions.mjs), and the supports count toward Effectiveness's Agenda Enacted, which
// compares the term with the three completed terms before it, so the statements of Obama's second term (from Jan. 20,
// 2013), Trump's first and Biden's are read too (saved under person "obama", "trump" and "biden").
//
//   npm run exec:statements            the first time, from the newest page back to Jan. 20, 2013 (about 5,000 statements:
//                                      it saves as it goes, and picks up where it stopped if it is stopped); after that,
//                                      only what is newer than the newest one saved
//   npm run exec:statements -- --since 2017-01-20   read back to another date
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const OUT='data/exec-statements.json';
const BASE='https://www.presidency.ucsb.edu';
const LIST=`${BASE}/documents/presidential-documents-archive-guidebook/statements-administration-policy-reagan-1985`;
// The president in office on a date, for the profile id (TERMS in scripts/exec-actions.mjs).
import {TERMS,BENCHMARKS,inTerm} from './exec-actions.mjs';
export const BACKFILL_FROM='2013-01-20';
const presidentOn=date=>Object.entries({...TERMS,...BENCHMARKS}).find(([,p])=>inTerm(date,p.terms))?.[0]||null;
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));}catch{return null;}};
const text=html=>String(html||'').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#8217;|&rsquo;/g,'\'').replace(/&#8212;|&mdash;/g,'—').replace(/\s+/g,' ').trim();

// Bills named in a title or text: "H.R. 1", "S. 1582", "H.J. Res. 18", "S.J.Res. 28" -> "hr-1" (the congress is added from the date).
const TYPES=[[/H\.\s?J\.\s?Res\.?\s?(\d+)/gi,'hjres'],[/S\.\s?J\.\s?Res\.?\s?(\d+)/gi,'sjres'],[/H\.\s?Con\.\s?Res\.?\s?(\d+)/gi,'hconres'],[/S\.\s?Con\.\s?Res\.?\s?(\d+)/gi,'sconres'],[/H\.\s?Res\.?\s?(\d+)/gi,'hres'],[/S\.\s?Res\.?\s?(\d+)/gi,'sres'],[/H\.\s?R\.\s?(\d+)/gi,'hr'],[/\bS\.\s?(\d+)/g,'s']];
export function billsIn(s){
  let rest=String(s||'');const out=[];
  for(const [re,t] of TYPES){rest=rest.replace(re,(_,n)=>{out.push(`${t}-${Number(n)}`);return ' ';});}
  return [...new Set(out)];
}
export const congressOn=date=>{const y=Number(String(date).slice(0,4)),d=String(date).slice(5);const c=Math.floor((y-1789)/2)+1;return y%2===1&&d<'01-03'?c-1:c;};
// Rule 1: the position from the statement's words.
export function positionOf(body){
  const t=String(body||'').toLowerCase();
  const against=/recommend (that )?(he|the president) veto|would veto|strongly opposes|\bopposes\b/.test(t),forIt=/\b(strongly )?supports\b/.test(t);
  return against&&!forIt?'oppose':forIt&&!against?'support':null;
}
// The collection's list page: [{url, title, date}], one for each row of its table (Bill, President, Date, Title). The
// date reads "Jun 03, 2026"; a row without a document link and a date (the header, the pager) is skipped.
export function listRows(html){
  const out=[];
  for(const row of String(html).split(/<tr\b/i).slice(1)){
    const a=/<a href="((?:https:\/\/www\.presidency\.ucsb\.edu)?\/documents\/(?!app-categories|presidential-documents-archive-guidebook)[^"?#]+)"[^>]*>([\s\S]*?)<\/a>/.exec(row);
    const d=/content="(\d{4}-\d{2}-\d{2})/.exec(row)||/\b([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4})\b/.exec(text(row));
    if(!a||!d)continue;
    const t=Date.parse(`${d[1].replace('.','')} UTC`),date=/^\d{4}/.test(d[1])?d[1]:Number.isFinite(t)?new Date(t).toISOString().slice(0,10):null;
    if(!date)continue;
    out.push({url:a[1].startsWith('http')?a[1]:BASE+a[1],title:text(a[2]),date});
  }
  return out;
}
// One statement page: its text, as plain words.
export const bodyOf=html=>{const m=/<div class="field-docs-content">([\s\S]*?)<\/div>/.exec(String(html));return text(m?m[1]:html);};

// A page that times out or errors is tried again (6 tries, 2s, 4s, 8s, 16s, 32s apart, each given 60 seconds to answer; the site answered 504 four times in a row on Dec. 17, 2026).
export async function fetchRetry(fetchImpl,url,{tries=6,wait=2000,timeout=60000}={}){
  let last;
  for(let i=0;i<tries;i++){
    try{
      const r=await fetchImpl(url,{signal:AbortSignal.timeout(timeout)});
      if(r.status<500&&r.status!==429)return r;
      last=new Error(`answered ${r.status}`);
    }catch(e){last=e;}
    if(i<tries-1)await new Promise(z=>setTimeout(z,wait*2**i));
  }
  throw last;
}

export async function run({since=null,fetchImpl:rawFetch=fetch,wait=2000,log=console.log,today=new Date().toISOString().slice(0,10),maxPages=200,delay=150,save=true}={}){
  const old=readIf(OUT)||{statements:[]},seen=new Set(old.statements.map(s=>s.url)),found=[];
  // How far back: a date given; else, until it has read back to the start of Obama's second term, to there; after that only
  // what's newer than the newest statement saved.
  const backfilling=!since&&!(old.readFrom&&old.readFrom<=BACKFILL_FROM);
  const stop=since||(backfilling?BACKFILL_FROM:old.statements[0]?.date||BACKFILL_FROM);
  const write=()=>{
    const statements=[...found,...old.statements].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const readFrom=finished?(since&&since>BACKFILL_FROM?old.readFrom||null:BACKFILL_FROM):old.readFrom||null;
    const out={about:'Statements of Administration Policy (the White House\'s formal positions on bills), from the American Presidency Project, with the position read from each statement\'s words (Rule 1: veto threat or "opposes" is oppose, "supports" is support, both or neither waits for a reviewer). Counted for Working Families First, Ideology and Effectiveness (scripts/exec-statements.mjs). readFrom: how far back they have all been read.',built:today,readFrom,statements};
    if(save){fs.mkdirSync(path.join(ROOT,'data'),{recursive:true});fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify(out,null,1)+'\n');}
    return out;
  };
  let finished=false;
  const fetchImpl=url=>fetchRetry(rawFetch,url,{wait});
  try{
  for(let p=0;p<maxPages;p++){
    const r=await fetchImpl(`${LIST}${p?`?page=${p}`:''}`);if(!r.ok)throw new Error(`American Presidency Project answered ${r.status} for page ${p}`);
    const rows=listRows(await r.text());if(!rows.length){if(p===0)throw new Error('No statements found on the collection page: its layout may have changed');finished=true;break;}
    for(const row of rows){
      if(seen.has(row.url)||row.date<stop)continue;
      const who=presidentOn(row.date);if(!who)continue;
      if(delay)await new Promise(z=>setTimeout(z,delay));
      const d=await fetchImpl(row.url);if(!d.ok)continue;
      const body=bodyOf(await d.text()),c=congressOn(row.date);
      const bills=billsIn(row.title).concat(billsIn(body.slice(0,400))).filter((b,i,a)=>a.indexOf(b)===i).map(b=>`${c}-${b}`);
      found.push({person:who,date:row.date,title:row.title,bills,pos:positionOf(body),url:row.url,excerpt:body.slice(0,300)});seen.add(row.url);
      if(found.length%100===0)write();
    }
    if(rows.every(r=>r.date<stop)){finished=true;break;}
  }
  }catch(e){
    // Whatever was read stays saved, so the next run picks up from there (statements already saved are skipped).
    write();log(`Stopped early (${e.message}); ${found.length} statements saved so far. Run it again to continue.`);
    throw e;
  }
  const out=write();
  log(`Statements of Administration Policy: ${found.length} new (${found.filter(s=>s.pos).length} with a position from their words), ${out.statements.length} saved, read back to ${out.readFrom||'(not all the way back yet; it picks up next run)'}`);
  return out;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const i=process.argv.indexOf('--since');await run({since:i>0?process.argv[i+1]:null});
}
