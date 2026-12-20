// Bill influence (since Dec. 6, 2026): who lobbied on each bill the site follows (Gov Relations, from lda.gov filings) and how
// the bill's sponsor was funded (Poliscope, from FEC records), checked and saved for the bill pages (public/bill-influence.js).
// Nothing here changes a score. Both are association: a report naming a bill doesn't say which side the client took, and a gift
// to the sponsor doesn't show it changed a vote.
//   npm run bill-influence -- <file>   read what Claude saved from the connectors (default .local/bill-influence.json)
//   npm run bill-influence -- --dry-run   print the report, save nothing
// The connectors only work inside a Claude session, so the plugin (plugins/bill-influence) fetches and saves JSON; this script
// checks it. Rules: a client is kept only with an https link on govrelations.ai or lda.gov; companies and donors are never merged
// by name (names that look alike are queued for a person); individual donors are dropped, never named (the site adds people up);
// a missing or unreadable file is "not checked", and a bill with no entry is "not read yet", never "no lobbying".
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
export const OUT='public/bill-influence.json',QUEUE='data/bill-influence-queue.json',INPUT='.local/bill-influence.json',REPORT='.local/bill-influence-report.md';
export const LINK_HOSTS=['govrelations.ai','www.govrelations.ai','lda.gov','www.lda.gov'];
export const BILL_ID=/^\d{3}-(hr|s|hjres|sjres|hconres|sconres|hres|sres)-\d+$/;
export const TOP_CLIENTS=15,TOP_DONORS=10;
const count=n=>Number.isInteger(n)&&n>=0?n:null;
export function goodLink(url){
  try{const u=new URL(url);return u.protocol==='https:'&&LINK_HOSTS.includes(u.hostname)?u.href:null;}catch{return null;}
}
// Names that differ only in spelling, punctuation or a company suffix ("Visa Inc", "VISA U.S.A., INC." are not equal here: only
// the suffix words and punctuation are dropped). Used to FLAG possible duplicates, never to merge them.
const SUFFIX=/\b(inc|incorporated|llc|llp|lp|corp|corporation|co|company|the|na)\b/g;
export const looseName=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,' ').replace(SUFFIX,' ').replace(/\s+/g,' ').trim();
const firstWord=s=>looseName(s).split(' ')[0];

// One bill's lobbying: the clients kept (most reports first) and the ones left out, with why. Possible duplicates are flagged.
export function lobbyingFor(l){
  const left=[],clients=[];
  if(!l||count(l.reports)==null||count(l.clients)==null||count(l.firms)==null)return {lobbying:null,left,flags:[]};
  for(const c of l.top||[]){
    const url=goodLink(c.url);
    if(!c.name||!url){left.push({name:c.name||'?',why:c.url?'its link is not a govrelations.ai or lda.gov address':'no link to the filings'});continue;}
    if(count(c.reports)==null){left.push({name:c.name,why:'no report count'});continue;}
    clients.push({name:String(c.name),url,reports:c.reports,through:(c.through||[]).map(String).filter(Boolean),...(c.partial?{partial:true}:{})});
  }
  clients.sort((a,b)=>b.reports-a.reports||a.name.localeCompare(b.name));
  const kept=clients.slice(0,TOP_CLIENTS),flags=[];
  // Possible duplicates: the same name once suffixes are dropped, or the same first word and one name starting with the other.
  for(let i=0;i<kept.length;i++)for(let j=i+1;j<kept.length;j++){
    const a=looseName(kept[i].name),b=looseName(kept[j].name);
    if(a&&b&&(a===b||(firstWord(a)===firstWord(b)&&(a.startsWith(b)||b.startsWith(a))))){(kept[i].similar||=[]).push(kept[j].name);(kept[j].similar||=[]).push(kept[i].name);flags.push([kept[i].name,kept[j].name]);}
  }
  const x=l.xcheck&&count(l.xcheck.filings)!=null?{filings:l.xcheck.filings,source:String(l.xcheck.source||'Poliscope')}:null;
  return {lobbying:{reports:l.reports,clients:l.clients,firms:l.firms,url:goodLink(l.url),xcheck:x,top:kept},left,flags};
}
// The sponsor's funding: PACs and committees named, individuals only counted (never named).
export function sponsorFor(s,people=[]){
  const f=s?.funding;
  if(!s||!s.name||!f||!(f.raised>=0))return null;
  const person=s.bioguide?people.find(p=>p.bioguide===s.bioguide):null;
  const donors=(f.top||[]),top=donors.filter(d=>d.name&&d.type!=='individual'&&d.total>0).slice(0,TOP_DONORS)
    .map(d=>({name:String(d.name),type:'PAC or committee',total:Math.round(d.total),gifts:count(d.gifts),entityId:d.entityId||null}));
  return {name:String(s.name),bioguide:s.bioguide||null,party:s.party||null,state:s.state||null,person:person?.id||null,
    fec:person?.fecCand?`https://www.fec.gov/data/candidate/${person.fecCand}/`:null,
    cycles:(f.cycles||[]).filter(Number.isInteger),donors:count(f.donors),raised:Math.round(f.raised),smallPct:typeof f.smallPct==='number'?Math.round(f.smallPct*10)/10:null,
    top,individualsDropped:donors.filter(d=>d.type==='individual').length};
}
export function build(input,existing={bills:{}},{people=[],today=new Date().toISOString().slice(0,10)}={}){
  const list=Array.isArray(input?.bills)?input.bills:null;
  if(!list)return {checked:false,out:existing,added:[],left:[],queue:[]};
  const bills={...(existing.bills||{})},added=[],left=[],queue=[];
  for(const b of list){
    if(!BILL_ID.test(b?.bill||'')){left.push({bill:b?.bill||'?',why:'not a bill id like 119-s-1582'});continue;}
    const l=lobbyingFor(b.lobbying),s=sponsorFor(b.sponsor,people);
    if(!l.lobbying&&!s){left.push({bill:b.bill,why:'neither the lobbying nor the sponsor funding was readable'});continue;}
    for(const x of l.left)left.push({bill:b.bill,client:x.name,why:x.why});
    for(const [a,c] of l.flags)queue.push({id:`${b.bill}|${looseName(a)}|${looseName(c)}`,status:'new',bill:b.bill,kind:'possible same client',names:[a,c],found:today,
      note:'Listed apart because the filings give them separate IDs. Combining them is a person\'s call, never done by name.'});
    bills[b.bill]={pulled:input.pulled||today,lobbying:l.lobbying,sponsor:s,...(typeof b.lobbyingNote==='string'&&!l.lobbying?{lobbyingNote:b.lobbyingNote.slice(0,200)}:{}),notRead:[l.lobbying?null:'lobbying',s?null:'sponsor funding'].filter(Boolean)};
    added.push(b.bill);
  }
  return {checked:true,out:{...existing,built:today,bills},added,left,queue};
}
export function report(r){
  const out=['# Bill influence',''];
  if(!r.checked){out.push('**Not checked.** The saved connector results were missing or unreadable, so this says nothing about who lobbied on any bill.');return out.join('\n')+'\n';}
  out.push(`${r.added.length} bill${r.added.length===1?'':'s'} saved (${r.added.join(', ')||'none'}); ${r.left.length} item${r.left.length===1?'':'s'} left out; ${r.queue.length} possible duplicate${r.queue.length===1?'':'s'} queued for review.`,'',
    'Lobbying reports and gifts to a sponsor are shown side by side. Neither shows a bill was bought or that a vote changed. lda.gov and the FEC are the record.','');
  for(const l of r.left)out.push(`- Left out${l.bill?` (${l.bill})`:''}: ${l.client||''} ${l.why}`.replace(/\s+/g,' '));
  for(const q of r.queue)out.push(`- Review: ${q.names.join(' / ')} on ${q.bill}`);
  for(const [id,e] of Object.entries(r.out.bills||{}))if(e.notRead?.length)out.push(`- ${id}: ${e.notRead.join(' and ')} not read yet (shown as "not read yet", not as none)`);
  return out.join('\n')+'\n';
}
export function main(argv=process.argv.slice(2)){
  const dry=argv.includes('--dry-run'),file=argv.find(a=>!a.startsWith('--'))||INPUT,path=p=>new URL(p,'file://'+root).pathname;
  const read=(p,d)=>{try{return JSON.parse(fs.readFileSync(path(p),'utf8'));}catch{return d;}};
  const people=read('data/config.json',{people:[]}).people,existing=read(OUT,{about:'Who lobbied on each bill (lda.gov via Gov Relations) and how its sponsor was funded (FEC via Poliscope). Association, not cause. See scripts/bill-influence.mjs.',bills:{}});
  const queue=read(QUEUE,{about:'Possible duplicate clients on bill lobbying lists, waiting for a person. Nothing here is merged by name.',items:[]});
  const r=build(read(file,null),existing,{people}),text=report(r);
  console.log(text);
  if(!dry){
    fs.mkdirSync(path('.local'),{recursive:true});fs.writeFileSync(path(REPORT),text);
    if(r.checked&&r.added.length){
      fs.writeFileSync(path(OUT),JSON.stringify(r.out,null,1)+'\n');
      const have=new Set(queue.items.map(i=>i.id));
      fs.writeFileSync(path(QUEUE),JSON.stringify({...queue,built:r.out.built,items:[...queue.items,...r.queue.filter(i=>!have.has(i.id))]},null,1)+'\n');
    }
  }
  return r;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
