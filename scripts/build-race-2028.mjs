// The 2028 presidential race page (#race-2028): npm run race:2028 (daily since Dec. 10, 2026, through scripts/autopilot.mjs).
// Reads the FEC's candidate totals for President, 2028 (needs FEC_API_KEY in .dev.vars, or FEC_API_KEY=header
// where the network adds the key; DEMO_KEY works for a test but allows 40 calls an hour), saves them to
// data/race-2028-fec.json, and writes public/race-2028.json with the three columns:
//   Filed (Rule 1, decided by the FEC numbers alone): a 2028 Form 2 for President, a campaign committee the
//     candidate authorized (the FEC's totals only count those), and MIN_RAISED or more raised on its latest report.
//     A curated person who is a current or former governor, member of Congress, cabinet member or major-party
//     nominee (major: true in data/race-2028.json) is listed at any amount once their Form 2 is on file.
//   Considering (Rule 2) and Media speculated (Rule 3): data/race-2028.json, each entry with a date and a link.
// Someone in data/race-2028.json's "off" list (said they won't run) never shows, in any column.
// --offline builds from the saved data/race-2028-fec.json without reading the FEC.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const MIN_RAISED=50000;
export const PARTIES=['D','R','O'];
const FEC_FILE='data/race-2028-fec.json',PEOPLE_FILE='data/race-2028.json',OUT='public/race-2028.json';

export const partyOf=p=>p==='DEM'?'D':p==='REP'?'R':'O';
// "GREANEY, DANIEL JOHN" -> "Daniel John Greaney"; titles (MR., DR., JR) dropped, suffixes kept.
export function displayName(fecName){
  const [last,rest='']=String(fecName).split(',').map(s=>s.trim());
  const cap=w=>w.toLowerCase().replace(/(^|[-'\s])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
  const words=rest.split(/\s+/).filter(w=>w&&!/^(MR|MRS|MS|DR)\.?$/i.test(w));
  const suffix=words.filter(w=>/^(JR|SR|II|III|IV)\.?$/i.test(w)).map(w=>/^I+V?$/i.test(w)?w.toUpperCase():cap(w.replace(/\.$/,''))+'.');
  const given=words.filter(w=>!/^(JR|SR|II|III|IV)\.?$/i.test(w));
  const lastSuffix=(last.match(/\s+(JR|SR)\.?$/i)||[])[1];
  const lastClean=last.replace(/\s+(JR|SR)\.?$/i,'').trim();
  if(lastSuffix)suffix.unshift(cap(lastSuffix)+'.');
  return [...given.map(cap),cap(lastClean),...suffix].join(' ').replace(/\s+/g,' ').trim();
}
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();

// Rule 1. candidates: [{id,name,party,raised,through}]; people: data/race-2028.json.
export function pickFiled(candidates,people={},min=MIN_RAISED){
  const off=new Set((people.off||[]).map(o=>norm(o.name)));
  const major=new Set([...(people.considering||[]),...(people.media||[])].filter(p=>p.major&&p.fec).map(p=>p.fec));
  const seen=new Set(),filed=[],under=[];
  for(const c of [...candidates].sort((a,b)=>(b.raised||0)-(a.raised||0))){
    if(seen.has(c.id))continue;seen.add(c.id);
    const name=people.filedNames?.[c.id]||displayName(c.name);
    if(off.has(norm(name)))continue;
    const row={fec:c.id,name,party:partyOf(c.party),fecParty:c.party,raised:Math.round(c.raised||0),through:c.through||null,role:people.filedRoles?.[c.id]||null};
    if((c.raised||0)>=min||major.has(c.id))filed.push({...row,why:(c.raised||0)>=min?'raised':'major'});
    else under.push(row);
  }
  return {filed,under};
}

export function buildRace(people,fec,{min=MIN_RAISED}={}){
  const {filed,under}=pickFiled(fec.candidates||[],people,min);
  const filedIds=new Set(filed.map(f=>f.fec));
  const off=new Set((people.off||[]).map(o=>norm(o.name)));
  // A curated person whose Form 2 meets Rule 1 moves to Filed, so they show once.
  const keep=p=>!off.has(norm(p.name))&&!(p.fec&&filedIds.has(p.fec));
  const byParty={};
  for(const k of PARTIES){
    byParty[k]={
      filed:filed.filter(f=>f.party===k),
      under:under.filter(f=>f.party===k).slice(0,3),
      considering:(people.considering||[]).filter(p=>p.party===k&&keep(p)),
      media:(people.media||[]).filter(p=>p.party===k&&keep(p)),
      checking:{considering:people.checking?.considering?.[k]||[],media:people.checking?.media?.[k]||[]},
      notMet:(people.notMet||[]).filter(p=>p.party===k),
      off:(people.off||[]).filter(p=>p.party===k),
    };
  }
  const count=key=>PARTIES.reduce((a,k)=>a+byParty[k][key].length,0);
  return {asOf:fec.read,peopleChecked:people.checked,minRaised:min,filedTotal:fec.filedTotal??null,
    counts:{filed:count('filed'),considering:count('considering'),media:count('media')},parties:byParty};
}

// Every page of the FEC's totals; a page that fails stops the run, so a half list is never saved.
export async function readFec(key,{fetchImpl=fetch,sleep=ms=>new Promise(z=>setTimeout(z,ms))}={}){
  const out=[];let pages=1,total=null;
  for(let page=1;page<=pages;page++){
    const url=`https://api.open.fec.gov/v1/candidates/totals/?office=P&election_year=2028&is_active_candidate=true&per_page=100&page=${page}&sort=-receipts${key==='header'?'':`&api_key=${encodeURIComponent(key)}`}`;
    const r=await fetchImpl(url,{headers:{'User-Agent':'public-ledger-research','Accept':'application/json'}});
    if(!r.ok)throw new Error(`FEC answered ${r.status} on page ${page}`);
    const d=await r.json();pages=d.pagination?.pages||1;total=d.pagination?.count??total;
    for(const c of d.results||[])out.push({id:c.candidate_id,name:c.name,party:c.party,raised:Math.round(Number(c.receipts)||0),through:c.coverage_end_date?String(c.coverage_end_date).slice(0,10):null});
    if(page<pages)await sleep(400);
  }
  return {filedTotal:total,candidates:out};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
  const write=(f,d)=>fs.writeFileSync(path.join(ROOT,f),JSON.stringify(d,null,1)+'\n');
  const offline=process.argv.includes('--offline');
  const people=read(PEOPLE_FILE);
  let fec=read(FEC_FILE);
  if(!offline){
    const key=process.env.FEC_API_KEY||'';
    if(!key){console.log('The FEC read needs FEC_API_KEY (in .dev.vars, as for the other FEC jobs). Built from the saved copy instead.');}
    else{
      try{const got=await readFec(key);
        fec={note:fec.note,read:new Date().toISOString().slice(0,10),filedTotal:got.filedTotal,candidates:got.candidates.filter(c=>c.raised>0)};
        write(FEC_FILE,fec);console.log(`FEC: ${got.filedTotal} Form 2 filers for President, 2028; ${fec.candidates.length} reported money.`);}
      catch(e){console.log(`The FEC couldn't be read (${e.message}). Built from the saved copy of ${fec.read}; nothing in it changed.`);}
    }
  }
  const race=buildRace(people,fec);
  write(OUT,race);
  console.log(`Wrote ${OUT}: ${race.counts.filed} filed, ${race.counts.considering} considering, ${race.counts.media} media speculated (FEC as of ${race.asOf}).`);
  for(const k of PARTIES)for(const f of race.parties[k].filed)console.log(`  Filed (${k}): ${f.name}, $${f.raised.toLocaleString('en-US')}`);
}
