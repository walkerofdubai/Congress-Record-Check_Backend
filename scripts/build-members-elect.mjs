// The House members-elect of the November 3, 2026 election who have no profile on the site yet: one basic profile each,
// and the race they won, for the House page, the Races page and their own profile (public/members-elect.json).
//   npm run house:elect                build the file from Wikipedia and the FEC's bulk files
//   npm run house:elect -- --cached    use the pages and bulk files saved by the last run (.local/wiki, .local/fec-bulk)
// Who: Wikipedia's "List of new members of the 120th United States Congress" (its House table: district, member, the
// seat's change, prior background, birth year, and the news report of the win it cites). A district is left out when
// the site already profiles it (a race in public/research.json, or a profile whose district it is; a profiled winner's
// race is kept so their profile can find it) or when data/members-elect-skip.json lists it (a race not called yet, or
// a result no source confirms yet). Edit that file as races are called and run this again.
// The count: each district's general-election box on Wikipedia's state page (the nominees, their votes and shares, and
// how much was counted when it was last updated), or none when the page has no numbers yet.
// The money, from the FEC's bulk files for 2026 (each person found by state, district and name):
//   campaign: the principal campaign committee's own totals (committee_summary_2026.csv), as npm run money:update
//   keeps the profiles' figures;
//   outside spending: general-election independent expenditures (independent_expenditure_2026.csv), each spender's
//   latest version of each item (an item is its report and transaction ID), from Jan. 1, 2025 through the file's latest
//   filing like every other profile (npm run outside:update), "for" being spent supporting them or opposing their
//   opponent and "against" the reverse.
// Their basic profile is a directory entry like public/house.json's, marked "elect", and becomes a regular member's
// once the new Congress is sworn in and npm run house:build reads the new House.
// Their state legislative service (since Nov. 19, 2026): a member-elect whose prior background names a chamber of their
// state's legislature gets the chambers and years from the infobox of their own Wikipedia article (stateLeg, in the
// research's form: "Michigan Senate, 2019–present"), and an entry in data/config.json (elect: true) so the refresh
// reads their state record from Open States and LegiScan, as it does for the full profiles who served in one.
//   npm run house:elect -- --state-only   only this step, on the current public/members-elect.json
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const BULK='https://www.fec.gov/files/bulk-downloads/2026';
const LIST='List_of_new_members_of_the_120th_United_States_Congress';
// A generic client name: requests to other sites don't name the project or its owner.
export const UA='house-results-reader/1.0 (non-commercial public-records research)';
export const STATES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',
  HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',
  MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',
  NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',
  SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
const CODE=Object.fromEntries(Object.entries(STATES).map(([k,v])=>[v,k]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const c2=v=>v==null?null:Math.round(v*100)/100;

// ---------- Wikipedia text ----------
// Wiki markup as plain text: links as their words, templates, references and bold marks out.
export const plain=s=>String(s||'').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g,'').replace(/\{\{efn[\s\S]*?\}\}/g,'').replace(/\{\{small\|([\s\S]*?)\}\}/g,'$1')
  .replace(/\{\{sortname\|([^|}]*)\|([^|}]*)(?:\|[^}]*)?\}\}/g,'$1 $2').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/<br\s*\/?>/gi,'; ')
  .replace(/\{\{[^{}]*\}\}/g,'').replace(/'''?/g,'').replace(/\s*;\s*;\s*/g,'; ').replace(/\s+/g,' ').replace(/^[;\s]+|[;\s]+$/g,'').trim();
// "AZ-06" from a row's district cell ({{ushr|AZ|6|X}} or [[Arizona's 6th congressional district|Arizona 6]]); "SD-AL" at large.
export function districtOf(cell){
  let st,d;const u=/\{\{ushr\|([A-Z]{2})\|([^|}]+)/.exec(cell);
  if(u){st=u[1];d=u[2];}else{const l=/\[\[[^\]|]*\|([^\]]+)\]\]/.exec(cell)?.[1]||plain(cell);const m=/^(.*?) (\d+|at-large)$/i.exec(l.trim());if(!m)return null;st=CODE[m[1]]||m[1];d=m[2];}
  d=/^(at-large|AL|0)$/i.test(String(d).trim())?'AL':String(Number(d)).padStart(2,'0');
  return STATES[st]?`${st}-${d}`:null;
}
// The House table of the new-members list: [{district, first, last, page, party, switched, how, background, born, ref}].
export function newMembers(wikitext){
  const a=wikitext.indexOf('== House of Representatives =='),b=wikitext.indexOf('====Non-voting delegates====',a);
  const out=[];
  for(const chunk of wikitext.slice(a,b<0?undefined:b).split(/\n\|-\s*\n/)){
    const lines=chunk.split('\n').filter(l=>/^\s*[|!]/.test(l)),head=lines.find(l=>/^\s*!/.test(l)&&!/^\s*!\s*(District|Image|Representative|Switched|Prior|Birth|Ref)\b/.test(l));
    const district=head&&districtOf(head);if(!district)continue;
    const repLine=lines.find(l=>/\{\{sortname/.test(l));if(!repLine)continue;
    const sn=/\{\{sortname\|([^|}]*)\|([^|}]*)(?:\|([^}]*))?\}\}\s*\((DFL|[A-Z])\)/.exec(repLine);if(!sn)continue;
    // The article the name links to: the sortname's third field, or else the name itself.
    const page=(sn[3]||'').split('|')[0].trim()||null;
    const cells=lines.slice(lines.indexOf(repLine)+1).map(l=>l.replace(/^\s*\|\s*/,''));
    const sw=cells[0]||'',ref=cells.slice(3).join(' '),field=k=>new RegExp(`\\|\\s*${k}\\s*=\\s*([^|}]+)`).exec(ref)?.[1]?.trim()||null;
    const url=/url\s*=\s*(https?:[^|\s}]+)/.exec(ref)?.[1]||null;
    out.push({district,first:sn[1].trim(),last:sn[2].trim(),page,party:sn[4]==='DFL'?'D':sn[4],switched:/\|\s*Yes\s*\]\]/.test(sw),how:plain(sw).replace(/^(Yes|No)\b\s*;?\s*/,''),
      background:plain(cells[1]),born:plain(cells[2])||null,
      ref:url?{u:url,t:plain(field('title')),site:plain(field('website')||field('work')||field('publisher')).replace(/^\[\[/,'')||null,date:plain(field('date'))||null}:null});
  }
  return out;
}
// One district's section of a state's House elections page (the whole page for a single at-large seat).
export function districtSection(text,d){
  if(d==='AL'){const m=/==\s*At-large(?: congressional)? district\s*==/i.exec(text);if(m){const r=text.slice(m.index+m[0].length);const n=r.search(/\n==[^=]/);return r.slice(0,n<0?undefined:n);}
    return /\{\{Infobox election/.test(text)?text:null;}
  const m=new RegExp(`==\\s*District ${Number(d)}\\s*==`).exec(text);if(!m)return null;
  const r=text.slice(m.index+m[0].length),n=r.search(/\n==[^=]/);return r.slice(0,n<0?undefined:n);
}
const PARTY={'Democratic Party (United States)':'D','Republican Party (United States)':'R','Minnesota Democratic–Farmer–Labor Party':'D','Libertarian Party (United States)':'L',
  'Green Party of the United States':'G','Independent politician':'I','Nonpartisan politician':'I'};
// The district's election box: [{name, party, votes, pct}] (votes and pct null until the page has them), with how much
// was counted and when the page last updated it.
export function electionBox(sec){
  const ib=/\{\{Infobox election([\s\S]*?)\n\}\}/.exec(sec||'')?.[1]||'';
  const field=k=>new RegExp(`\\|[ \\t]*${k}[ \\t]*=[ \\t]*([^\\n]*)`).exec(ib)?.[1]?.trim()||'';
  const num=s=>{const t=plain(s);return /\d/.test(t)?Number(t.replace(/[^\d.]/g,'')):null;};
  const nominees=[];
  for(let i=1;i<=8;i++){const name=plain(field('nominee'+i)||field('candidate'+i));if(!name)continue;const p=plain(field('party'+i));
    nominees.push({name,party:PARTY[p]||(/Democratic/.test(p)?'D':/Republican/.test(p)?'R':/Libertarian/.test(p)?'L':/Green/.test(p)?'G':p?'I':null),votes:num(field('popular_vote'+i)),pct:num(field('percentage'+i))});}
  return {nominees,reporting:num(field('reporting')),updated:plain(field('last_update'))||null};
}

// ---------- the FEC's bulk files ----------
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z ]/g,' ').replace(/\s+/g,' ').trim();
// A name as "LAST, FIRST" (the FEC's way) fits a name written "First Last" when the last names agree: the last word,
// leaving out Jr. and III, or a two-word last name ("TRONE GARRIOTT").
const SUFFIX=/ (JR|SR|II|III|IV)$/;
export function nameFits(fecName,name){
  const last=norm(String(fecName).split(',')[0]).replace(SUFFIX,''),words=norm(name).replace(SUFFIX,'');
  return !!last&&(words===last||words.endsWith(' '+last)||last.split(' ').includes(words.split(' ').at(-1)));
}
const fitsName=(a,b)=>nameFits(`${String(a).split(' ').slice(-1)[0]}, x`,b)||nameFits(`${String(b).split(' ').slice(-1)[0]}, x`,a);
function parseCSV(line){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(q){if(c==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}else if(c==='"')q=true;else if(c===','){out.push(cur);cur='';}else cur+=c;}out.push(cur);return out;}
const MON={JAN:'01',FEB:'02',MAR:'03',APR:'04',MAY:'05',JUN:'06',JUL:'07',AUG:'08',SEP:'09',OCT:'10',NOV:'11',DEC:'12'};
const dmy=d=>{const m=/^(\d{2})-([A-Z]{3})-(\d{2})$/.exec(d||'');return m?`20${m[3]}-${MON[m[2]]}-${m[1]}`:'';};
const ymd=d=>/^\d{8}$/.test(d||'')?`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}`:null;
const mdy=d=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d||'');return m?`${m[3]}-${m[1]}-${m[2]}`:null;};
const titleCase=s=>String(s||'').toLowerCase().replace(/\b([a-z])/g,c=>c.toUpperCase()).replace(/\b(Nc|Pa|Ny|Ca|Tx|Fl|Ga|Az|Nj|Va|Wi|Mi|Oh|Mn|Ia|Il|In|Ky|Md|Ma|Mo|Mt|Ne|Nv|Nh|Ok|Sc|Sd|Tn|Ut|Wa|Wy|Co|Ct|Al|Ii|Iii|Iv)\b/g,x=>x.toUpperCase());
// The bulk files as lookups: candidates by office, principal committees, committees' names and kinds, committee totals,
// and the independent expenditures by candidate.
export function fecTables({weball,ccl,cm,summary,ie}){
  const cands=weball.split('\n').filter(Boolean).map(l=>l.split('|')).filter(v=>v[0].startsWith('H')).map(v=>({id:v[0],name:v[1],party:v[4],receipts:Number(v[5])||0,st:v[18],dist:v[19],end:mdy(v[27])}));
  const principal=new Map();for(const v of ccl.split('\n').filter(Boolean).map(l=>l.split('|')))if(v[5]==='P'&&(!principal.has(v[0])||v[1]==='2026'))principal.set(v[0],v[3]);
  const committees=new Map(cm.split('\n').filter(Boolean).map(l=>{const v=l.split('|');return [v[0],{name:v[1],type:v[9]}];}));
  const sl=summary.split(/\r?\n/).filter(Boolean),sh=parseCSV(sl[0]);const totals=new Map(sl.slice(1).map(l=>{const v=parseCSV(l);return [v[1],Object.fromEntries(sh.map((h,i)=>[h,v[i]]))];}));
  const il=ie.split(/\r?\n/).filter(Boolean),ih=parseCSV(il[0]);const byCand=new Map();
  const prev=new Map();let through='';
  for(const l of il.slice(1)){const v=parseCSV(l),r=Object.fromEntries(ih.map((h,i)=>[h,v[i]]));if(r.prev_file_num)prev.set(String(r.file_num),String(r.prev_file_num));{const d=dmy(r.receipt_dat);if(d>through)through=d;}if(r.ele_type!=='G'||!r.cand_id?.startsWith('H'))continue;(byCand.get(r.cand_id)||byCand.set(r.cand_id,[]).get(r.cand_id)).push(r);}
  const rootFile=f=>{let x=String(f);for(let i=0;i<20&&prev.has(x);i++)x=prev.get(x);return x;};
  return {cands,principal,committees,totals,byCand,rootFile,through:through||null};
}
// A nominee's FEC candidate: same state and district, the name fits; the one that raised the most when two do.
// Two candidates of one last name in a district (Trever Nehls ran for his twin brother Troy's TX-22 in 2026): the one
// whose first name fits comes first, then the party, then the most raised. (Before Nov. 19, 2026 the one who raised more
// was taken, so Trever's profile had Troy's FEC ID and money.)
export const firstFits=(fecName,name)=>{const f=norm(String(fecName).split(',')[1]||'').split(' ')[0],g=norm(name).split(' ')[0];return !!f&&!!g&&(f===g||f.startsWith(g)||g.startsWith(f));};
export function findCandidate(T,district,name,party){
  const [st,d]=district.split('-'),dist=d==='AL'?'00':d;
  let fits=T.cands.filter(c=>c.st===st&&c.dist===dist&&nameFits(c.name,name));
  if(fits.length>1&&fits.some(c=>firstFits(c.name,name)))fits=fits.filter(c=>firstFits(c.name,name));
  const best=fits.filter(c=>!party||(party==='D'?c.party==='DEM':party==='R'?c.party==='REP':true));
  return (best.length?best:fits).sort((a,b)=>b.receipts-a.receipts)[0]||null;
}
// The principal committee's totals in the profiles' "camp" shape.
export function campOf(T,cand){
  const id=T.principal.get(cand),r=id&&T.totals.get(id);if(!r)return null;
  const x=k=>Number(r[k])||0,receipts=x('TTL_RECEIPTS'),itemized=x('INDV_ITEM_CONTB'),unitemized=x('INDV_UNITEM_CONTB'),pac=x('OTH_CMTE_CONTB'),party=x('PTY_CMTE_CONTB'),transfers=x('TRANF_FROM_OTHER_AUTH_CMTE'),candidate=x('CAND_CNTB'),loans=x('CAND_LOAN');
  const self=c2(candidate+loans),end=ymd(r.CVG_END_DT);
  return {receipts:c2(receipts),indiv:c2(x('INDV_CONTB')),itemized:c2(itemized),unitemized:c2(unitemized),party:c2(party),pac:c2(pac),transfers:c2(transfers),candidate:c2(candidate),loans:c2(loans),
    disbursements:c2(x('TTL_DISB')),cash:c2(x('COH_COP')),debts:c2(x('DEBTS_OWED_BY_CMTE')),cmte:titleCase(r.CMTE_NM),cmteId:id,start:ymd(r.CVG_START_DT),end,missing:false,
    src:`https://www.fec.gov/data/committee/${id}/?cycle=2026`,note:`Figures from the FEC's committee summary file (committee_summary_2026) through ${end}.`,
    other:c2(Math.max(0,receipts-itemized-unitemized-pac-party-transfers-self)),loansKnown:true,self,selfShare:receipts?Math.round(self/receipts*1000)/10:0};
}
const kindOf=t=>['O','U','V','W'].includes(t)?'super_pac':['X','Y','Z'].includes(t)?'party':'other';
// Outside spending for and against one candidate, against their rivals, in the profiles' "out" shape (no committee table).
export function outOf(T,me,rivals,{from='2025-01-01',to=T.through||'2026-09-30'}={}){
  const by=()=>({super_pac:0,other:0,party:0}),parts={S:by(),O:by(),OO:by(),SO:by(),X:by()},pre={n:0,amount:0};let n=0;
  for(const cand of [me,...rivals].filter(Boolean)){
    // A transaction ID is unique only within one report and its amendments (each amendment names the filing it amends,
    // prev_file_num): many committees start every 24/48-hour report again at SE.1.
    const latest=new Map();for(const r of T.byCand.get(cand)||[]){const k=r.spe_id+'|'+(T.rootFile?T.rootFile(r.file_num):r.file_num)+'|'+r.tran_id,o=latest.get(k);if(!o||Number(r.file_num)>Number(o.file_num))latest.set(k,r);}
    for(const r of latest.values()){const date=dmy(r.dissem_dt)||dmy(r.exp_date),amt=Number(r.exp_amo)||0;if(!date||!['S','O'].includes(r.sup_opp))continue;
      if(date<from){if(cand===me){pre.n++;pre.amount+=amt;}continue;}if(date>to)continue;
      const k=cand===me?r.sup_opp:(r.sup_opp==='O'?'OO':'SO');parts[k][kindOf(T.committees.get(r.spe_id)?.type)]+=amt;n++;}
  }
  for(const p of Object.values(parts))for(const k of Object.keys(p))p[k]=c2(p[k]);
  const side=(a,b)=>{const o={};for(const k of ['super_pac','other','party'])o[k]=c2(parts[a][k]+parts[b][k]);o.total=c2(o.super_pac+o.other+o.party);return o;};
  return {start:from,end:to,multi:false,incomplete:[],for:side('S','OO'),against:side('O','SO'),parts,rivals:[],others:[],excludedPre:{n:pre.n,amount:c2(pre.amount)},n,uncertain:0,cms:[],same:null,dupRemoved:{n:0,amount:0},possibleRepeat:0,pinned:0};
}

// ---------- the members-elect ----------
const slug=s=>norm(s).toLowerCase().replace(/[^a-z]/g,'');
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const periodLabel=(a,b)=>{const m=d=>`${MONTHS[Number(d.slice(5,7))-1]} ${d.slice(0,4)}`;return a&&b?`${m(a)} – ${m(b)}`:'2025–26';};
const dayOf=s=>{const t=Date.parse(`${s} 12:00 UTC`);return s&&Number.isFinite(t)?new Date(t).toISOString().slice(0,10):null;};
// Each new member without a profile, and their race. taken: IDs already in use; profiled: district -> {id, fecCand} of a
// full profile whose race this is; house: the sitting members (to link a defeated or departing one); skip: district ->
// reason. Returns {members, races, left}.
// previous: the last file's members, whose IDs are kept (a profile's link doesn't change when another ID frees up).
export function buildMembersElect({rows,pages,T,taken,profiled,house,skip,listUrl,previous=[]}){
  const members=[],races=[],left=[];const used=new Set(taken);
  const kept=new Map(previous.map(m=>[`${m.seat}|${m.name}`,m.id]));for(const id of kept.values())used.add(id);
  for(const r of rows){
    if(skip[r.district]){left.push(`${r.district} ${r.first} ${r.last}: ${skip[r.district]}`);continue;}
    const [st,d]=r.district.split('-'),page=pages[st]?.[d];
    const box=page?electionBox(page.section):{nominees:[]};
    const name=`${r.first} ${r.last}`.replace(/\s+/g,' ');
    const win=findCandidate(T,r.district,name,r.party);
    const pro=profiled.get(r.district);
    if(pro&&!(pro.race))continue;            // a race the site already shows
    // The defeated or departing member, and the general-election opponent(s).
    // Who held the seat: the member being replaced, or the one defeated (in a primary only when they're a sitting member;
    // otherwise just the party).
    const held=/(?:Defeated|replacing)\s+([^;(]+?)\s*\((D|R|I|DFL)\)/.exec(r.how),heldParty=held?(held[2]==='DFL'?'D':held[2]):null;
    const named=held?.[1]?.trim()||null,inPrimary=/in a primary/i.test(r.how);
    const heldBy=named&&(!inPrimary||house.some(m=>m.state===st&&fitsName(m.name,named)))?named:null;
        const wbox=box.nominees.find(n=>nameFits(`${r.last}, ${r.first}`,n.name)),others=box.nominees.filter(n=>n!==wbox);
    const seatName=`${st}-${d==='AL'?'AL':Number(d)}|${name}`;
    const id=pro?.id||kept.get(seatName)||(()=>{let b=slug(r.last)||slug(name),x=b;if(used.has(x))x=b+st.toLowerCase();let i=2;while(used.has(x))x=b+st.toLowerCase()+(i++);used.add(x);return x;})();
    const rivals=others.slice(0,1).map(n=>{const f=findCandidate(T,r.district,n.name,n.party);const h=heldBy&&fitsName(n.name,heldBy)?house.find(m=>m.state===st&&fitsName(m.name,n.name)):null;
      return {...(h?{id:h.id,bioguide:h.bioguide,incumbent:true}:{}),name:n.name,party:n.party,fecCand:f?.id||null,box:n};});
    const keyOf=n=>n.id||n.fecCand||`${st.toLowerCase()}${d}-${slug(n.name.split(' ').slice(-1)[0])}`;
    const winner={id:pro?undefined:id,profile:pro?.id,name,party:r.party,fecCand:win?.id||pro?.fecCand||null};
    if(pro)delete winner.id;
    const wkey=winner.id||winner.fecCand;
    const shown=[{...winner,key:wkey,box:wbox},...rivals.map(n=>({...n,key:keyOf(n)}))];
    const counted=box.nominees.some(n=>n.pct!=null);
    const label=`${STATES[st]} ${d==='AL'?'at-large':r.district}`;
    const call=r.ref?{t:[r.ref.t,r.ref.site,r.ref.date].filter(Boolean).join(', '),u:r.ref.u}:page?{t:`Wikipedia: ${page.title.replace(/_/g,' ')}`,u:page.url}:{t:'Wikipedia: List of new members of the 120th United States Congress',u:listUrl};
    const race={id:`H-${r.district}`,chamber:'H',state:STATES[st],district:r.district,label,elect:true,
      nominees:shown.map(({key,box,...n})=>({...n,...(n.id||n.fecCand?{}:{id:key})})),
      result:{winner:wkey,date:dayOf(r.ref?.date),how:r.how||'',src:call,
        tally:counted?{shares:Object.fromEntries(shown.filter(n=>n.box?.pct!=null).map(n=>[n.key,n.box.pct])),
          votes:Object.fromEntries(shown.filter(n=>n.box?.votes!=null).map(n=>[n.key,n.box.votes])),
          others:box.nominees.filter(b=>!shown.some(n=>n.box===b)).map(b=>({name:b.name,...(b.party?{party:b.party}:{}),pct:b.pct,...(b.votes!=null?{votes:b.votes}:{})})),
          counted:box.reporting!=null?`${box.reporting}% of the expected vote counted${box.updated?` (as of ${box.updated})`:''}`:'',
          src:{t:`Wikipedia: ${page.title.replace(/_/g,' ')}, ${label}`,u:page.url},asof:null}:null},
      held:heldParty?{party:heldParty,by:heldBy}:null};
    races.push(race);
    if(pro)continue;
    const camp=win?campOf(T,win.id):null,out=win?outOf(T,win.id,rivals.map(n=>n.fecCand).filter(Boolean)):null;
    members.push({id,name,short:r.last,party:r.party,state:st,stateName:STATES[st],district:d==='AL'?0:Number(d),seat:`${st}-${d==='AL'?'AL':Number(d)}`,elect:true,
      takesOffice:'2027-01-03',how:r.how,switched:r.switched,background:r.background,born:r.born,
      fecCand:win?.id||null,fecCmte:camp?.cmteId||null,cmteName:camp?.cmte||null,...(camp?{camp,cycleLabel:periodLabel(camp.start,camp.end)}:{}),...(out?{out}:{}),
      call,list:{t:'Wikipedia: List of new members of the 120th United States Congress',u:listUrl},race:race.id});
  }
  return {members,races,left};
}

// A member-elect from the last run whose district has dropped off Wikipedia's list is kept as the last run had them,
// with their race, unless the district is now skipped or profiled: a row leaving the list is not news that they lost.
// (On Dec. 10, 2026 the list lost its Oklahoma row, and Mark Tedford, the OK-1 winner on the state's page, dropped
// off the site, leaving the seat empty in the House count.) Returns the members and races kept.
export function keepUnlisted({previous=[],previousRaces=[],rows,skip={},profiled=new Map()}){
  const listed=new Set(rows.map(r=>r.district)),members=[],races=[];
  for(const m of previous){
    const race=previousRaces.find(r=>r.id===m.race),district=race?.district;
    if(!district||listed.has(district)||skip[district]||profiled.get(district)?.covered)continue;
    members.push(m);races.push(race);
  }
  return {members,races};
}
// A district whose state page couldn't be read (unread: its districts, "WY-AL") keeps its race, and its member-elect, as
// the last run had them: the count and the opponents come from that page, and a page not read is not news that the
// count is gone. (On Dec. 20, 2026 Wyoming's page timed out, and the race lost its count and Lisa Kinney.) Changes members
// and races in place; returns the districts kept.
export function keepUnread({members,races,previous=[],previousRaces=[],unread=new Set()}){
  const kept=[];
  for(const district of unread){
    const old=previousRaces.find(r=>r.district===district),i=old?races.findIndex(r=>r.id===old.id):-1;if(i<0)continue;
    races[i]=old;kept.push(district);
    const was=previous.find(m=>m.race===old.id),j=members.findIndex(m=>m.race===old.id);if(was&&j>=0)members[j]=was;
  }
  return kept;
}

// ---------- state legislative service ----------
const BODY='(?:State\\s+)?(?:Senate|House of Representatives|House of Delegates|General Assembly|Assembly|Legislature)';
const named=name=>new RegExp(`(?<!West )\\b${name}\\b`);
// The state whose legislature some text names (the longest name, so West Virginia is not Virginia), as a code; or null.
export function legislatureState(text){
  const t=[].concat(text||[]).join(' ; ');
  const hit=Object.entries(STATES).filter(([,name])=>new RegExp(`(?<!West )\\b${name}\\s+${BODY}`).test(t)).sort((a,b)=>b[1].length-a[1].length)[0];
  return hit?hit[0]:null;
}
// The parts of a member-elect's prior background that name a chamber of their own state's legislature.
export const stateLegBody=(background,stateName)=>String(background||'').split(/\s*;\s*/)
  .filter(x=>named(stateName).test(x)&&new RegExp(BODY).test(x)&&!/\bU\.\s?S\.|United States/.test(x));
// The chambers they served in and when, from an article's infobox: each office (officeN, or state_senateN, state_houseN,
// state_assemblyN, state_delegateN) with its term_startN and term_endN. A term without an office of its own is another
// term of the office above it, as the infobox shows it. A term with no end (or one hidden in a comment) runs to now.
// Returns [{chamber, from, to (null: present)}], each chamber's terms joined where they meet, oldest first.
const SEAT={state_senate:v=>`${v} Senate`,state_house:v=>`${v} House of Representatives`,state_assembly:v=>/State$/.test(v)?`${v} Assembly`:`${v} State Assembly`,state_delegate:v=>`${v} House of Delegates`};
const chamberKind=chamber=>/Senate/.test(chamber)?'senate':/Delegates/.test(chamber)?'delegates':/Assembly/.test(chamber)?'assembly':/House/.test(chamber)?'house':'legislature';
export function stateLegTerms(text,stateName){
  const i=String(text||'').search(/\{\{\s*Infobox/i);if(i<0)return [];
  const field=new Map();
  for(const m of text.slice(i,i+20000).matchAll(/^\s*\|\s*([a-z_]+\d*)\s*=[ \t]*(.*)$/gm))if(!field.has(m[1]))field.set(m[1],m[2].replace(/<!--[\s\S]*?-->/g,'').trim());
  const year=v=>Number(/\b(1[89]\d\d|20\d\d)\b/.exec(v||'')?.[1])||null;
  const terms=[];let chamber=null;
  for(const n of ['',...Array.from({length:40},(_,k)=>String(k+1))]){
    const seat=Object.keys(SEAT).find(k=>field.has(k+n)),office=field.get('office'+n);
    if(seat)chamber=named(stateName).test(plain(field.get(seat+n)))?SEAT[seat](plain(field.get(seat+n))):null;
    else if(office!=null){const t=plain(office);chamber=/\bU\.\s?S\.|United States/.test(t)?null:new RegExp(`(?<!West )\\b${stateName}\\s+${BODY}`).exec(t)?.[0]||null;}
    else if(n===''&&field.has('term_start'))chamber=null;
    const from=year(field.get('term_start'+n));if(!chamber||!from)continue;
    const end=field.get('term_end'+n);
    terms.push({chamber,from,to:!end||/present|incumbent/i.test(end)?null:year(end)});
  }
  const by=new Map();
  for(const t of terms.sort((a,b)=>a.from-b.from)){
    const k=chamberKind(t.chamber),g=by.get(k)||{chamber:t.chamber,terms:[]};by.set(k,g);
    if(t.chamber.length>g.chamber.length)g.chamber=t.chamber;
    const last=g.terms.at(-1);
    if(last&&(last.to==null||t.from<=last.to))last.to=last.to==null||t.to==null?null:Math.max(last.to,t.to);else g.terms.push({from:t.from,to:t.to});
  }
  return [...by.values()].flatMap(g=>g.terms.map(t=>({chamber:g.chamber,...t}))).sort((a,b)=>a.from-b.from);
}
// The research's form: one entry per chamber, newest first ("Michigan Senate, 2019–present").
export function stateLegEntries(terms){
  const by=new Map();for(const t of terms)(by.get(t.chamber)||by.set(t.chamber,[]).get(t.chamber)).push(t);
  const last=ts=>ts.at(-1).to??Infinity;
  return [...by.entries()].sort((a,b)=>last(b[1])-last(a[1])).map(([c,ts])=>`${c}, ${ts.map(t=>`${t.from}–${t.to??'present'}`).join(', ')}`);
}
// Adds stateLeg (entries), stateLegYears ([first, last], the last being this year while they serve) and stateLegSrc to
// each member-elect whose background names their state's legislature; read: (title, cached) -> article text. A member
// whose article can't be read keeps the service the last run found (their own, or previous: the last file's members),
// rather than losing its years.
const LEG=['stateLeg','stateLegYears','stateLegSrc'];
export async function addStateLeg(members,rows,{cached=false,read=wiki,now=new Date().getUTCFullYear(),previous=[]}={}){
  const pageOf=new Map(rows.map(r=>[`${r.first} ${r.last}`.replace(/\s+/g,' '),r.page]));
  const found=[];
  for(const m of members){
    const last=m.stateLegYears?{...m}:previous.find(p=>p.id===m.id&&p.stateLegYears);
    for(const k of LEG)delete m[k];
    if(!stateLegBody(m.background,m.stateName).length)continue;
    const title=(pageOf.get(m.name)||m.name).replace(/ /g,'_');
    let text='';try{text=await read(title,cached);}catch(e){console.log(`  ${m.seat} ${m.name}: ${e.message}${last?'; their service kept from the last run':''}`);
      if(last){for(const k of LEG)m[k]=last[k];found.push(m);continue;}}
    const terms=stateLegTerms(text,m.stateName);
    m.stateLeg=terms.length?stateLegEntries(terms):stateLegBody(m.background,m.stateName);
    m.stateLegYears=terms.length?[Math.min(...terms.map(t=>t.from)),Math.max(...terms.map(t=>t.to??now))]:null;
    m.stateLegSrc={t:`Wikipedia: ${title.replace(/_/g,' ')}`,u:`https://en.wikipedia.org/wiki/${encodeURI(title)}`};
    found.push(m);
  }
  return found;
}
// Their entries in data/config.json: elect, with no FEC or congressional IDs, so the only currently eligible automatic
// checks are their state records (src/feeds.mjs state-openstates and state-legiscan); their money stays the bulk files' above. Hand-set
// Open States and LegiScan IDs and nicknames are kept; the entries of members-elect who left this file are dropped.
// Returns the IDs added and dropped.
export function electConfig(config,members){
  const want=members.filter(m=>m.stateLeg?.length),ids=new Set(want.map(m=>m.id));
  const dropped=config.people.filter(p=>p.elect&&!ids.has(p.id)).map(p=>p.id);
  config.people=config.people.filter(p=>!p.elect||ids.has(p.id));
  const added=[];
  for(const m of want){
    const i=config.people.findIndex(p=>p.id===m.id),p=config.people[i];
    if(p&&!p.elect){console.log(`  ${m.id} is already someone else's ID in data/config.json; not added`);continue;}
    const entry={id:m.id,name:m.name,short:m.short,bioguide:null,lis:null,fecCand:null,fecCmte:null,chamber:'H',state:m.state,district:m.district,race:null,
      elect:true,stateLeg:legislatureState(m.stateLeg)||m.state,stateLegYears:m.stateLegYears,openstates:p?.openstates||null,legiscan:p?.legiscan||null,
      ...(p?.nicknames?{nicknames:p.nicknames}:{})};
    if(p)config.people[i]=entry;else{config.people.push(entry);added.push(m.id);}
  }
  return {added,dropped};
}

// ---------- the run ----------
// A page's wiki text, saved in .local/wiki. A read that fails on a dropped connection or a busy server (HTTP 429 or 5xx)
// is tried twice more, waiting longer each time; a page that still can't be read is the copy saved last time, when there
// is one (said so). (On Dec. 20, 2026 the reads of four state pages and an article failed, and the run wrote files
// without Kentucky's, Missouri's and Vermont's 15 seats, Wyoming's count and Richard Pan's years in the legislature.)
// fetch, dir and wait are for the tests.
export async function wiki(title,cached,{fetch:get=fetch,dir=path.join(ROOT,'.local','wiki'),wait=sleep,tries=3}={}){
  const file=path.join(dir,`${title.replace(/[^\w–-]/g,'_')}.wiki`);
  if(cached&&fs.existsSync(file))return fs.readFileSync(file,'utf8');
  const once=async t=>{const r=await get(`https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(t)}&action=raw`,{headers:{'User-Agent':UA}});
    if(!r.ok)throw Object.assign(new Error(`Wikipedia: ${t} (HTTP ${r.status})`),{again:r.status===429||r.status>=500});await wait(600);return r.text();};
  const read=async t=>{for(let i=1;;i++){try{return await once(t);}catch(e){if(i>=tries||e.again===false)throw e;await wait(5000*i);}}};
  let s;
  try{s=await read(title);const red=/^#REDIRECT \[\[([^\]]+)\]\]/i.exec(s);if(red)s=await read(red[1].replace(/ /g,'_'));}
  catch(e){if(!fs.existsSync(file))throw e;
    console.log(`  ${e.message}: using the copy saved ${fs.statSync(file).mtime.toISOString().slice(0,10)}`);return fs.readFileSync(file,'utf8');}
  fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file,s);return s;
}
function bulk(name,cached){
  const dir=path.join(ROOT,'.local','fec-bulk'),file=path.join(dir,name);fs.mkdirSync(dir,{recursive:true});
  return (async()=>{if(!(cached&&fs.existsSync(file))){console.log(`Downloading ${BULK}/${name}…`);const r=await fetch(`${BULK}/${name}`);if(!r.ok)throw new Error(`FEC: ${name} (HTTP ${r.status})`);fs.writeFileSync(file,Buffer.from(await r.arrayBuffer()));}
    if(!name.endsWith('.zip'))return fs.readFileSync(file,'utf8');
    const u=spawnSync('unzip',['-p',file],{maxBuffer:1<<30,encoding:'utf8'});if(u.status!==0)throw new Error(`unzip ${name}: ${u.stderr}`);return u.stdout;})();
}
export const statePage=(st,d)=>st==='CA'?`2026_United_States_House_of_Representatives_elections_in_California_(districts_${Number(d)<=26?'1–26':'27–52'})`:`2026_United_States_House_of_Representatives_elections_in_${STATES[st].replace(/ /g,'_')}`;
// The state legislative step on the file just built (or the current one), and the config entries it gives.
async function stateStep(members,rows,cached,previous=[]){
  const found=await addStateLeg(members,rows,{cached,previous});
  const file=path.join(ROOT,'data','config.json'),config=JSON.parse(fs.readFileSync(file,'utf8'));
  const {added,dropped}=electConfig(config,members);
  fs.writeFileSync(file,JSON.stringify(config,null,2));
  console.log(`${found.length} members-elect served in their state's legislature; their state record is read by the refresh (data/config.json: ${added.length} added${dropped.length?`, ${dropped.length} dropped`:''}).`);
  const noYears=found.filter(m=>!m.stateLegYears).map(m=>`${m.seat} ${m.name}`);
  if(noYears.length)console.log(`No years served on Wikipedia for: ${noYears.join(', ')} (the latest sessions are searched)`);
}
async function main(){
  const cached=process.argv.includes('--cached'),read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
  if(process.argv.includes('--state-only')){
    const file=path.join(ROOT,'public','members-elect.json'),E=read('public/members-elect.json');
    await stateStep(E.members,newMembers(await wiki(LIST,cached)),cached);
    fs.writeFileSync(file,JSON.stringify(E,null,1)+'\n');console.log('Wrote public/members-elect.json and data/config.json. Run npm test, then commit and push them.');
    return;
  }
  const D=read('public/research.json'),house=read('public/house.json').members,senate=read('public/senate.json').senators,skip=read('data/members-elect-skip.json').skip||{};
  const listUrl=`https://en.wikipedia.org/wiki/${LIST}`;
  const rows=newMembers(await wiki(LIST,cached));
  // Districts the site already shows: its races, and its House profiles (a profile of a winner of a results-only race
  // keeps the race here, so their profile can find it).
  const profiled=new Map();
  for(const r of [...D.races,...D.liteRaces])if(r.chamber==='H')profiled.set(r.id.slice(2),{covered:true});
  for(const c of D.cands)if(c.chamber==='H'&&c.district){const k=c.district.replace(/^([A-Z]{2})-(\d)$/,'$1-0$2');if(!profiled.has(k))profiled.set(k,{id:c.id,fecCand:c.fecCand,race:true});}
  const wanted=rows.filter(r=>!profiled.get(r.district)?.covered);
  const pages={},unread=new Set();
  for(const r of wanted){const [st,d]=r.district.split('-');if(skip[r.district])continue;const t=statePage(st,d);
    const text=await wiki(t,cached).catch(e=>{console.log(e.message);unread.add(r.district);return '';});const section=districtSection(text,d);
    (pages[st]||={})[d]=section?{title:t,url:`https://en.wikipedia.org/wiki/${t}#${d==='AL'?'':`District_${Number(d)}`}`.replace(/#$/,''),section}:null;}
  const T=fecTables({weball:await bulk('weball26.zip',cached),ccl:await bulk('ccl26.zip',cached),cm:await bulk('cm26.zip',cached),summary:await bulk('committee_summary_2026.csv',cached),ie:await bulk('independent_expenditure_2026.csv',cached)});
  const taken=[...D.members,...D.cands,...(D.featured||[]),...house,...senate].map(x=>x.id);
  let previous=[],previousRaces=[];try{const p=read('public/members-elect.json');previous=p.members||[];previousRaces=p.races||[];}catch{}
  const {members,races,left}=buildMembersElect({rows:wanted,pages,T,taken,profiled,house,skip,listUrl,previous});
  const notRead=keepUnread({members,races,previous,previousRaces,unread});
  if(notRead.length)console.log(`Kept from the last run, their state page not read: ${notRead.join(', ')}`);
  const unlisted=keepUnlisted({previous,previousRaces,rows,skip,profiled});members.push(...unlisted.members);races.push(...unlisted.races);
  if(unlisted.members.length)console.log(`Kept from the last run, no longer on Wikipedia's list (check the list and the state page): ${unlisted.members.map(m=>`${m.seat} ${m.name}`).join(', ')}`);
  await stateStep(members,wanted,cached,previous);
  const out={about:'The House members-elect of the November 3, 2026 election with no profile on the site yet, each with a basic profile and the race they won, and the races of winners profiled after the election. From scripts/build-members-elect.mjs (npm run house:elect): who won from Wikipedia\'s list of new members of the 120th Congress and the news report of each win it cites, the count from Wikipedia\'s state pages, and the money from the FEC\'s bulk files. Unofficial until each state certifies.',
    built:new Date().toISOString().slice(0,10),source:{list:listUrl,fec:'https://www.fec.gov/data/browse-data/?tab=bulk-data'},members,races};
  fs.writeFileSync(path.join(ROOT,'public','members-elect.json'),JSON.stringify(out,null,1)+'\n');
  const noFec=members.filter(m=>!m.fecCand).map(m=>`${m.seat} ${m.name}`),noCount=races.filter(r=>!r.result.tally).map(r=>r.district);
  console.log(`${members.length} members-elect with a basic profile, ${races.length} races (${races.length-members.length} for winners already profiled). Wrote public/members-elect.json.`);
  if(left.length)console.log(`Left out (data/members-elect-skip.json):\n  ${left.join('\n  ')}`);
  if(noFec.length)console.log(`No FEC candidate found for: ${noFec.join(', ')}`);
  if(noCount.length)console.log(`No count on Wikipedia yet for: ${noCount.join(', ')}`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exit(1);});
