// The stock-trade watcher (since Dec. 5, 2026): new congressional stock trades found through the Disclosed connector,
// matched to people in data/config.json and queued for a person to review. Nothing here changes a score or any other file.
//   npm run trades:watch -- <file>   read the trades Claude saved from the connector (default .local/disclosed-trades.json)
//   npm run trades:watch -- --dry-run   print the report, save nothing
// The connector only works inside a Claude session, so the plugin (plugins/stock-trade-watch) fetches the trades and saves
// them as JSON; this script does the matching and checking. The input is the connector's reply (or its "trades" list).
// Rules: a trade is queued only with a link to an official filing (House Clerk, Senate eFD or OGE); the name must match
// exactly one person (same last name, first name, chamber and state); the member's own trades and a spouse's, joint or
// dependent's stay apart; a file that is missing or holds no "trades" list is "not checked", never "no new trades".
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import config from '../data/config.json' with {type:'json'};
import {sameName} from '../src/feeds.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const PUBLIC='public/new-trades.json',QUEUE='data/trade-watch-queue.json',INPUT='.local/disclosed-trades.json',REPORT='.local/trade-watch-report.md';
export const OFFICIAL_HOSTS=['disclosures-clerk.house.gov','efdsearch.senate.gov','extapps2.oge.gov','www.oge.gov','oge.gov'];
export const LATE_DAYS=45;
const fold=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z]/g,'');
const SUFFIX=/,?\s+(Jr\.?|Sr\.?|III|II|IV)\.?$/i;

// The filing link, only when it is on an official site.
export function officialLink(url){
  try{const u=new URL(url);return u.protocol==='https:'&&OFFICIAL_HOSTS.includes(u.hostname)?u.href:null;}catch{return null;}
}
const CHAMBER={house:'H',senate:'S'};
// The one person a trade names, or why not. House and Senate: same chamber and state and a name sameName accepts.
// Executive branch: an exact first and last name among everyone in the data.
export function whoIs(politician,people=config.people){
  const name=String(politician?.name||'').replace(SUFFIX,'').trim(),words=name.split(/\s+/).filter(Boolean);
  if(words.length<2)return {why:'no usable name'};
  const last=words.at(-1),first=words.slice(0,-1).join(' '),chamber=CHAMBER[fold(politician.chamber)];
  let hits;
  if(chamber){
    hits=people.filter(p=>p.chamber===chamber&&(!politician.state||!p.state||p.state===politician.state)&&sameName(first,last,p));
  }else{
    const f=fold(words[0]);
    hits=people.filter(p=>{const w=p.name.replace(SUFFIX,'').trim().split(/\s+/);return fold(w.at(-1))===fold(last)&&fold(w[0])===f;});
  }
  if(hits.length===1)return {person:hits[0]};
  return {why:hits.length?`more than one person fits (${hits.map(p=>p.id).join(', ')})`:'no one in the data fits'};
}
export const OWNER={self:'member',spouse:'spouse',joint:'joint',dependent:'dependent',child:'dependent'};
export const ownerOf=o=>OWNER[fold(o)]||'unknown';
// What the asset looks like, from the name alone (the filing is the record): a stock has a ticker.
export function assetKind(t){
  const a=String(t.asset||'').toLowerCase();
  if(/\b(treasur|bonds?|notes?|bills?|municipal|certificate of deposit)\b/.test(a))return 'bond';
  if(/\b(fund|etf|index|trust units?)\b/.test(a))return 'fund';
  if(t.ticker)return 'stock';
  if(/\b(llc|l\.p\.|lp|co-investors|partners|holdings? company)\b/.test(a))return 'private holding';
  return 'other';
}
export const sideOf=s=>{const v=String(s||'').toLowerCase();return v.includes('partial')?'partial sell':v.includes('sell')||v.includes('sale')?'sell':v.includes('buy')||v.includes('purchase')?'buy':v.includes('exchange')?'exchange':'unknown';};
const daysBetween=(a,b)=>/^\d{4}-\d{2}-\d{2}$/.test(a||'')&&/^\d{4}-\d{2}-\d{2}$/.test(b||'')?Math.round((Date.parse(b)-Date.parse(a))/864e5):null;
export const tradeId=(t,link)=>[link,t.traded,fold(t.ticker||t.asset).slice(0,40),sideOf(t.side),t.amount,ownerOf(t.owner)].join('|');

// The connector's reply, or its trades list, as a list; null when the file isn't one.
export function tradesIn(input){
  if(Array.isArray(input))return input;
  return input&&Array.isArray(input.trades)?input.trades:null;
}
// Sort one fetch into queued, already queued, and left out (with the reason for each).
export function watch(input,queue,{people=config.people,today=new Date().toISOString().slice(0,10)}={}){
  const list=tradesIn(input);
  if(!list)return {checked:false,added:[],already:0,left:[],queue};
  const have=new Map((queue.trades||[]).map(t=>[t.id,t])),seen={},added=[],left=[];let already=0;
  for(const t of list){
    const link=officialLink(t.filing);
    if(!link){left.push({trade:t,why:t.filing?'its filing link is not a House Clerk, Senate eFD or OGE address':'no link to an official filing'});continue;}
    const w=whoIs(t.politician,people);
    if(!w.person){left.push({trade:t,why:w.why,name:t.politician?.name});continue;}
    const base=tradeId(t,link);seen[base]=(seen[base]||0)+1;const id=`${base}#${seen[base]}`;
    // Disclosed sometimes adds a ticker to a trade it first sent without one; the older, name-based id is the same trade.
    const alt=t.ticker&&t.asset?tradeId({...t,ticker:null},link):null;if(alt){seen['~'+alt]=(seen['~'+alt]||0)+1;}
    if(have.has(id)||(alt&&have.has(`${alt}#${seen['~'+alt]}`))){already++;continue;}
    const row={id,status:'new',found:today,person:w.person.id,name:w.person.name,chamber:w.person.chamber,
      owner:ownerOf(t.owner),ownerAsFiled:t.owner||null,asset:t.asset||null,ticker:t.ticker?String(t.ticker).replace(/^\$/,''):null,kind:assetKind(t),
      side:sideOf(t.side),traded:t.traded||null,disclosed:t.disclosed||null,daysToDisclose:daysBetween(t.traded,t.disclosed),
      amount:t.amount||null,filing:link,foundBy:'Disclosed'};
    have.set(id,row);added.push(row);
  }
  return {checked:true,added,already,left,queue:{...queue,trades:[...(queue.trades||[]),...added]}};
}
const money=t=>t.amount||'amount not read';
export function report(r,{days}={}){
  const out=['# Stock-trade watch',''];
  if(!r.checked){out.push('**Not checked.** The connector\'s trades were missing or unreadable, so this says nothing about whether there are new trades.');return out.join('\n')+'\n';}
  const open=r.queue.trades.filter(t=>t.status==='new');
  out.push(`${r.added.length} new trade${r.added.length===1?'':'s'} queued${days?` from the last ${days} days`:''}; ${r.already} already in the queue; ${r.left.length} left out. ${open.length} waiting for review in all.`,'',
    'These are trades the officials reported, as listed by Disclosed. A disclosure does not imply wrongdoing, nothing here changes any score, and the official filing (linked) is the record.','');
  const by={};for(const t of r.added)(by[`${t.name} (${t.chamber==='S'?'Senate':'House'})`]||=[]).push(t);
  for(const [who,rows] of Object.entries(by)){
    out.push(`## ${who}`);
    for(const owner of ['member','spouse','joint','dependent','unknown']){
      const rs=rows.filter(t=>t.owner===owner);if(!rs.length)continue;
      out.push(`**${owner==='member'?'Their own account':owner==='unknown'?'Owner not stated':`${owner[0].toUpperCase()+owner.slice(1)}'s account`}**`);
      for(const t of rs)out.push(`- ${t.traded||'date unknown'}: ${t.side} ${t.ticker||t.asset} (${t.kind}), ${money(t)}; disclosed ${t.disclosed||'?'}${t.daysToDisclose!=null?` (${t.daysToDisclose} days later${t.daysToDisclose>LATE_DAYS?`, over ${LATE_DAYS} days; the limit can run from when they learned of the trade`:''})`:''}. [Filing](${t.filing})`);
    }
    out.push('');
  }
  if(r.left.length){out.push('## Left out');for(const l of r.left)out.push(`- ${l.name||l.trade.politician?.name||'?'}, ${l.trade.asset||'?'}: ${l.why}`);out.push('');}
  out.push('Not checked here: whether a trade is already in the official trade data. That data is in the local database that `npm start` builds, so a trade it already has may still show up in this queue.');
  return out.join('\n')+'\n';
}
// What a profile shows (public/new-trades.js): the queue's trades by person, newest first, without the ones a reviewer found
// the filing doesn't show. Same rows and same filing links as the queue; nothing is scored from it.
export function publicView(queue){
  const people={};
  for(const t of queue.trades||[]){
    if(t.status==='wrong'||!t.person||!t.filing)continue;
    (people[t.person]||(people[t.person]=[])).push({traded:t.traded||null,disclosed:t.disclosed||null,days:t.daysToDisclose??null,owner:t.owner||'unknown',asset:t.asset||'',ticker:t.ticker||null,kind:t.kind||'other',side:t.side||'',amount:t.amount||null,filing:t.filing,checked:t.status==='checked'});
  }
  for(const k of Object.keys(people))people[k].sort((a,b)=>(b.disclosed||'').localeCompare(a.disclosed||'')||(b.traded||'').localeCompare(a.traded||''));
  return {about:'Stock trades members reported that are waiting for the official trade data. The filing is the record; nothing here is scored. Written by npm run trades:watch from data/trade-watch-queue.json.',built:queue.built||null,people};
}
export function main(argv=process.argv.slice(2)){
  const dry=argv.includes('--dry-run'),file=argv.find(a=>!a.startsWith('--'))||INPUT;
  const path=p=>new URL(p,'file://'+root).pathname;
  let input=null;try{input=JSON.parse(fs.readFileSync(path(file),'utf8'));}catch{}
  let queue={about:'Trades found through Disclosed and waiting for review. Official filings are the record; nothing here is scored.',trades:[]};
  try{queue=JSON.parse(fs.readFileSync(path(QUEUE),'utf8'));}catch{}
  const r=watch(input,queue),text=report(r,{days:input?.days});
  console.log(text);
  if(!dry){fs.mkdirSync(path('.local'),{recursive:true});fs.writeFileSync(path(REPORT),text);if(r.checked&&r.added.length)fs.writeFileSync(path(QUEUE),JSON.stringify({...r.queue,built:new Date().toISOString().slice(0,10)},null,1)+'\n');
    if(r.checked||!fs.existsSync(path(PUBLIC)))fs.writeFileSync(path(PUBLIC),JSON.stringify(publicView(JSON.parse(fs.readFileSync(path(QUEUE),'utf8'))))+'\n');}
  return r;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
