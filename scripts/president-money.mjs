// The president's campaign money for Big Money Independence (approved Dec. 15, 2026: his 2016, 2020 and 2024 campaigns),
// read from the FEC (FEC_API_KEY in .dev.vars) and saved raw in data/president-money.json, one block per cycle:
//   totals    the principal committee's totals for the cycle (receipts, individuals, PACs, itemized, unitemized)
//   sizes     the FEC's gift-size groups for that committee (donorSizes, the members' own reader)
//   pacLines  every processed contribution from a political committee (pacLine, with its type), memo lines left out
//   transfers the lines that moved money in from other committees (joint fundraising and party committees), memo lines kept
//             and marked, so a later step can credit the donors behind a joint fundraising committee
// An ended cycle (2016, 2020) is read once and kept. Nothing here is scored: the scoring is built from the real output.
//   npm run president:money                 all three campaigns (2024 re-read each run)
//   npm run president:money -- --cycle 2020 just that one, even if it was read before
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {requestSource,fecNext,withRetry} from '../src/sources.mjs';
import {donorSizes} from '../public/donor-sizes.js';
import {pacLine} from '../public/fec-money.js';
import {pacKind} from '../public/pac-types.js';

const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),OUT='data/president-money.json';
export const CANDIDATE='P80001571',CYCLES=[2016,2020,2024];
// His principal campaign committees (FEC): the 2016 and 2020 campaigns ran through one committee, 2024 through a new one. The
// FEC's own list for the candidate is tried first; these are used when it names none for the cycle.
export const KNOWN={2016:'C00580100',2020:'C00580100',2024:'C00828541'};
const FEC='https://api.open.fec.gov/v1/';
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));}catch{return null;}};
const isMemo=r=>String(r?.memo_code||'').toUpperCase()==='X'||r?.memoed_subtotal===true||r?.memoed_subtotal==='true';

// The joint fundraising committees that passed money on: the committee-sourced lines grouped by name, keeping the names that
// look like joint fundraisers and gave $100,000 or more. Each one's own totals and gift-size groups are read next, so a transfer
// can be credited back to the people who gave it by the committee's own mix of gift sizes.
export const JFC_NAME=/victory|joint|jfc|make america great again committee|national committee|save america|47 committee/i;
export function jfcSources(pacLines,min=100000){
  const by=new Map();
  for(const l of pacLines||[]){if(!JFC_NAME.test(l.name||'')||/^republican national committee$/i.test(l.name))continue;
    const k=l.name.toUpperCase().replace(/[.,]/g,'').replace(/\bJOING\b/,'JOINT');by.set(k,{name:l.name,amount:Math.round(((by.get(k)?.amount||0)+l.amount)*100)/100,...((by.get(k)?.cid||l.cid)?{cid:by.get(k)?.cid||l.cid}:{})});}
  return [...by.values()].filter(x=>x.amount>=min).sort((a,b)=>b.amount-a.amount);
}

// One cycle's saved block from the FEC's answers (pure, so it can be tested without the network).
export function cycleBlock({cycle,committee,totals,bySize,pacRows,transferRows,today}){
  const t=totals||{};
  return {cycle,committee,read:today,
    totals:{receipts:num(t.receipts),individuals:num(t.individual_contributions),itemized:num(t.individual_itemized_contributions),unitemized:num(t.individual_unitemized_contributions),
      pacs:num(t.other_political_committee_contributions),
      start:t.coverage_start_date?String(t.coverage_start_date).slice(0,10):null,end:t.coverage_end_date?String(t.coverage_end_date).slice(0,10):null},
    sizes:donorSizes(bySize,t),
    pacLines:(pacRows||[]).filter(r=>!isMemo(r)).map(pacLine).filter(r=>r.id&&r.amount!=null),
    transfers:(transferRows||[]).map(r=>({id:String(r.sub_id??''),from:r.contributor_id||null,name:String(r.contributor_name||'').trim(),
      amount:num(r.contribution_receipt_amount),date:r.contribution_receipt_date?String(r.contribution_receipt_date).slice(0,10):null,memo:isMemo(r),line:r.line_number||null}))
      .filter(r=>r.id&&r.amount!=null)};
}

// The FEC sometimes answers 5xx under load: each page is tried up to 6 times, 5 seconds apart and growing.
const gateway=e=>e?.statusCode>=500&&e?.statusCode<600;
// The slim copy the pages read (public/president-money.json): per cycle the FEC totals, the campaign's gift sizes scaled to its
// individual total (the FEC's size groups also count some joint-committee gifts), the real PACs by type, the candidate's own
// money, and each joint fundraising committee's transfer with the people behind it by gift size (its own mix, scaled).
export function publicMoney(file){
  const scale=(brs,to)=>{const t=brs.reduce((a,b)=>a+(b.total||0),0);return brs.map(b=>t>0?Math.round((b.total||0)/t*to*100)/100:0);};
  const out={about:'The president\'s 2016, 2020 and 2024 campaign money for Big Money Independence (scripts/president-money.mjs).',built:new Date().toISOString().slice(0,10),cycles:{}};
  for(const [cy,b] of Object.entries(file.cycles||{})){
    const t=b.totals,ind=t.individuals||0;
    const pac=(b.pacLines||[]).filter(l=>l.cid&&l.type).map(l=>({kind:pacKind(l.type),amount:l.amount})).filter(l=>l.kind&&l.kind!=='candidate'&&l.kind!=='joint'&&l.kind!=='party'&&l.kind!=='leadership');
    // The FEC's PAC total also covers checks whose committee type isn't on the line: that remainder is kept as "other" so every
    // PAC dollar counts (at the other rate) and none goes missing.
    const typed=pac.reduce((a,l)=>a+l.amount,0),rest=Math.round(((t.pacs||0)-typed)*100)/100;
    if(rest>0)pac.push({kind:'other',amount:rest});
    const self=Math.round((b.pacLines||[]).filter(l=>/^TRUMP, DONALD/i.test(l.name||'')).reduce((a,l)=>a+l.amount,0)*100)/100;
    out.cycles[cy]={committee:b.committee,start:t.start,end:t.end,receipts:t.receipts,individuals:ind,itemized:t.itemized,unitemized:t.unitemized,pacs:t.pacs,
      sizes:scale(b.sizes.brackets,ind),pacRows:pac,self,
      jfcs:(b.jfcs||[]).map(j=>({name:j.name,amount:j.amount,committee:j.committee||null,bands:j.sizes&&j.sizes.total>0?scale(j.sizes.brackets,j.amount):null,why:j.why||null}))};
  }
  return out;
}

async function get(url){
  for(let k=0;;k++){
    try{return await withRetry(()=>requestSource(url,process.env,{timeout:90000}));}
    catch(e){if(gateway(e)&&k<5){await new Promise(r=>setTimeout(r,5000*(k+1)));continue;}throw e;}
  }
}
async function all(url,keep=()=>true,cap=1500){
  const rows=[];
  let u=url;
  for(let n=0;u;n++){
    if(n>=cap)throw new Error(`More than ${cap*100} lines for one request; refusing to save a partial list (${url})`);
    const d=await get(u);rows.push(...d.results.filter(keep));u=fecNext(u,d);
  }
  return rows;
}

export async function readCycle(cycle,{log=console.log,today=new Date().toISOString().slice(0,10)}={}){
  const cm=await get(`${FEC}candidate/${CANDIDATE}/committees/?cycle=${cycle}&designation=P&per_page=20`).catch(()=>({results:[]}));
  const committee=cm.results?.[0]?.committee_id||KNOWN[cycle];if(!committee)throw new Error(`No principal committee for ${CANDIDATE} in ${cycle}`);
  if(!cm.results?.length)log(`${cycle}: the FEC lists no principal committee for the cycle; using ${committee}`);
  const tot=await get(`${FEC}committee/${committee}/totals/?cycle=${cycle}&per_page=20`);
  const totals=(tot.results||[]).find(r=>Number(r.cycle)===cycle)||null;
  if(!totals)throw new Error(`No FEC totals for ${committee} in ${cycle}`);
  const bySize=(await get(`${FEC}schedules/schedule_a/by_size/?committee_id=${committee}&cycle=${cycle}&per_page=100`)).results||[];
  const base=`${FEC}schedules/schedule_a/?committee_id=${committee}&two_year_transaction_period=${cycle}&per_page=100&sort=-contribution_receipt_date`;
  log(`${cycle}: reading PAC lines…`);
  const pacRows=await all(`${base}&contributor_type=committee`,r=>r.committee_id===committee);
  log(`${cycle}: reading transfers…`);
  // A wide search by line number makes the FEC time out, so the transfers are read a month at a time.
  const transferRows=[];
  for(let y=cycle-1;y<=cycle;y++)for(let m=1;m<=12;m++){
    const a=`${y}-${String(m).padStart(2,'0')}-01`,b=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
    transferRows.push(...await all(`${base}&line_number=F3P-12&min_date=${a}&max_date=${b}`,r=>r.committee_id===committee));
  }
  const block=cycleBlock({cycle,committee,totals,bySize,pacRows,transferRows,today});
  // Each joint fundraising committee's own totals and gift sizes for the cycle, found by name.
  block.jfcs=[];
  for(const src of jfcSources(block.pacLines)){
    log(`${cycle}: reading ${src.name}…`);
    const found=await get(`${FEC}names/committees/?q=${encodeURIComponent(src.name)}`).catch(()=>({results:[]}));
    const hit0=(found.results||[]).find(r=>String(r.name).toUpperCase()===src.name.toUpperCase())||found.results?.[0];
    // A transfer line carries the paying committee's own FEC ID: when the name search finds nothing, that ID names the committee.
    const hit=hit0||(src.cid?{id:src.cid}:null);
    if(!hit){block.jfcs.push({...src,committee:null,why:'no committee found by that name'});continue;}
    const t=((await get(`${FEC}committee/${hit.id}/totals/?cycle=${cycle}&per_page=20`)).results||[]).find(r=>Number(r.cycle)===cycle)||null;
    if(!t){block.jfcs.push({...src,committee:hit.id,why:'no FEC totals for the cycle'});continue;}
    const bs=(await get(`${FEC}schedules/schedule_a/by_size/?committee_id=${hit.id}&cycle=${cycle}&per_page=100`)).results||[];
    block.jfcs.push({...src,committee:hit.id,receipts:num(t.receipts),individuals:num(t.individual_contributions),transfersOut:num(t.transfers_to_affiliated_committee)??num(t.total_disbursements),sizes:donorSizes(bs,t)});
  }
  return block;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--rebuild-public')){fs.writeFileSync(path.join(ROOT,'public/president-money.json'),JSON.stringify(publicMoney(readIf(OUT)||{cycles:{}}),null,1)+'\n');console.log('Rebuilt public/president-money.json');process.exit(0);}
  if(!process.env.FEC_API_KEY){console.log('Set FEC_API_KEY in .dev.vars first.');process.exit(1);}
  const at=process.argv.indexOf('--cycle'),only=at>0?Number(process.argv[at+1]):null;
  const file=readIf(OUT)||{about:'The president\'s campaign money by cycle, read raw from the FEC for Big Money Independence (scripts/president-money.mjs). Not scored yet.',cycles:{}};
  for(const cy of CYCLES){
    if(only&&cy!==only)continue;
    // 2016 and 2020 are over: read once and kept (the FEC's report for them is final).
    if(!only&&cy<2024&&file.cycles[cy]){console.log(`${cy}: already read (${file.cycles[cy].read}); kept.`);continue;}
    const b=await readCycle(cy);file.cycles[cy]=b;
    console.log(`${cy}: ${b.committee}, raised $${Math.round(b.totals.receipts).toLocaleString('en-US')}, ${b.pacLines.length} PAC lines, ${b.transfers.length} transfer lines`);
    fs.mkdirSync(path.join(ROOT,'data'),{recursive:true});fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify(file,null,1)+'\n');
    fs.writeFileSync(path.join(ROOT,'public/president-money.json'),JSON.stringify(publicMoney(file),null,1)+'\n');
  }
}
