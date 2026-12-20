// Career Totals (the Trackers page's second tab, approved 2026-11-13, in place of the Tiers): every sitting member of
// each chamber ranked by what their campaigns have taken from one tracker over their whole career, in dollar clubs:
//   club    the Million Dollar Club: $1,000,000 or more
//   half    the Half-Million Club: $500,000 to $999,999
//   six     the Six-Figure Club: $100,000 to $499,999
//   mid     $25,000 to $99,999
//   low     $5,000 to $24,999
//   under   under $5,000 (Dec. 18, 2026, the owner's call: the old "under $100,000" split in three, so the bands match the six dollar
//           steps on the home page's How much maps; the top three keep their names and lines)
//   none    none in their career
// A member's career total is every check the tracker's PACs gave their campaigns in every cycle since 1980 (the first in
// the FEC's bulk files), under every candidate ID they've had, plus, for AIPAC, the gifts it collected from donors and
// passed on since its PAC began giving (2022), and, for the Pro-Israel Lobby, the named donors' own checks to their
// campaigns ("donors"), from public/tracker-history.json (scripts/build-corporate-pacs.mjs). Super
// PAC spending isn't in it: the campaign never takes it. Shown only; no grade uses it.
export const CLUB_KEYS=['club','half','six','mid','low','under','none'];
export const CLUB_LABEL={club:'Million Dollar Club',half:'Half-Million Club',six:'Six-Figure Club',mid:'$25K to $100K',low:'$5K to $25K',under:'Under $5K',none:'None, ever'};
export const CLUB_RANGE={club:'$1,000,000 or more',half:'$500,000 – $999,999',six:'$100,000 – $499,999',mid:'$25,000 – $99,999',low:'$5,000 – $24,999',under:'$1 – $4,999',none:'$0 in their career'};
export const CLUB_MIN={club:1e6,half:5e5,six:1e5,mid:25e3,low:5e3};
const cents=n=>Math.round(n*100)/100;

// The club for a career total (null: not read).
export function clubOf(total){
  if(total==null)return null;
  return total>=CLUB_MIN.club?'club':total>=CLUB_MIN.half?'half':total>=CLUB_MIN.six?'six':total>=CLUB_MIN.mid?'mid':total>=CLUB_MIN.low?'low':total>0?'under':'none';
}
// A member's career money from a tracker: {pac, pacs (how many of its PACs gave), routed, donors (the named donors' own
// checks), ie (independent expenditures FOR them by the group's committees: ads and mail, not money to the campaign,
// so not in the total), total, first, last (the first and last cycles with some)}, or null when the file hasn't read them.
export function careerAmount(h,key,id){
  if(!h?.people?.[id])return null;
  const v=h.trackers?.[key]?.[id],pac=v?Math.max(0,Number(v[0])||0):0;
  const cycles=key==='aipac'?Object.entries(h.routed?.aipac||{}).filter(([,m])=>Number(m?.[id])>0):[];
  const routed=cents(cycles.reduce((a,[,m])=>a+Number(m[id]),0));
  const given=Object.entries(h.donors?.[key]?.[id]||{}).map(([c,m])=>[Number(c),Object.values(m||{}).reduce((a,x)=>a+(Number(x)||0),0)]).filter(([,a])=>a>0);
  const donors=cents(given.reduce((a,[,x])=>a+x,0));
  const years=[...(v&&pac>0?[v[2],v[3]]:[]),...cycles.map(([c])=>Number(c)),...given.map(([c])=>c)].filter(Number.isFinite);
  const ie=h.ie?.[key]?.[id],spent=ie?Math.max(0,Number(ie[0])||0):0,ag=h.ieAgainst?.[key]?.[id],against=ag?Math.max(0,Number(ag[0])||0):0;
  return {pac,pacs:v?Number(v[1])||0:0,routed,donors,ie:spent,against,total:cents(pac+routed+donors),first:years.length?Math.min(...years):null,last:years.length?Math.max(...years):null};
}
// AIPAC's passed-on gifts: the cycles the file has, and those since 2022 it doesn't have yet.
export const routedStatus=h=>({read:h?.routedCycles||[],missing:h?.routedMissing||[]});
// One chamber's ranking for one tracker. members: [{id, name, ...}]. Returns {rows (largest first, then by name, each
// {m, ...careerAmount, rank, club}: members with the same total share a rank), clubs: {club: [rows], ...}, byId: {id:
// row}, read, took, notRead: [members]}.
export function chamberCareer(h,key,members){
  const all=(members||[]).map(m=>({m,a:careerAmount(h,key,m.id)}));
  const rows=all.filter(r=>r.a).map(({m,a})=>({m,...a,club:clubOf(a.total)}))
    .sort((x,y)=>y.total-x.total||String(x.m.name).localeCompare(String(y.m.name)));
  rows.forEach((r,i)=>{r.rank=i&&rows[i-1].total===r.total?rows[i-1].rank:i+1;});
  const clubs=Object.fromEntries(CLUB_KEYS.map(k=>[k,rows.filter(r=>r.club===k)]));
  return {rows,clubs,byId:Object.fromEntries(rows.map(r=>[r.m.id,r])),read:rows.length,took:rows.filter(r=>r.total>0).length,notRead:all.filter(r=>!r.a).map(r=>r.m)};
}

// The time filter (Dec. 18, 2026, the owner's call): Career total, The last 5 years, This election cycle. The file keeps the
// last three cycles on their own (byCycle); "the last 5 years" is those three cycles (Jan. 1, 2021 on, since the FEC counts
// in two-year cycles) and "this election cycle" is the newest one. periodHistory gives the same shape as the career file, so
// careerAmount and chamberCareer work on it unchanged. null when the file has no cycle split yet.
export const PERIODS=[['career','Career total'],['five','The last 5 years'],['cycle','This election cycle']];
export const splitCycles=(h,period)=>{const all=Object.keys(h?.byCycle||{}).map(Number).sort((a,b)=>a-b);return period==='cycle'?all.slice(-1):period==='five'?all.slice(-3):[];};
const PERIOD_CACHE=new WeakMap();
export function periodHistory(h,period){
  if(!period||period==='career')return h;
  const cycles=splitCycles(h,period);if(!h?.trackers||!cycles.length)return null;
  const mine=PERIOD_CACHE.get(h)||{};if(mine[period])return mine[period];
  const out={...h,trackers:{},ie:{},ieAgainst:{},routed:{aipac:{}},donors:{}};
  const keys=Object.keys(h.trackers);
  for(const k of keys){
    const t=out.trackers[k]={},ie=out.ie[k]={},ag=out.ieAgainst[k]={};
    for(const c of cycles){const b=h.byCycle[c];
      for(const [id,v] of Object.entries(b.trackers?.[k]||{})){const e=t[id]||(t[id]=[0,0,c,c]);e[0]+=v[0];e[1]=Math.max(e[1],v[1]);e[3]=c;}
      for(const [id,v] of Object.entries(b.ie?.[k]||{}))ie[id]=[(ie[id]?.[0]||0)+v,1,c,c];
      for(const [id,v] of Object.entries(b.ieAgainst?.[k]||{}))ag[id]=[(ag[id]?.[0]||0)+v,1,c,c];}
    for(const m of [t,ie,ag])for(const v of Object.values(m))v[0]=cents(v[0]);
  }
  for(const c of cycles)if(h.routed?.aipac?.[c])out.routed.aipac[c]=h.routed.aipac[c];
  for(const [k,byId] of Object.entries(h.donors||{})){out.donors[k]={};for(const [id,cys] of Object.entries(byId)){const keep=Object.fromEntries(Object.entries(cys).filter(([c])=>cycles.includes(Number(c))));if(Object.keys(keep).length)out.donors[k][id]=keep;}}
  mine[period]=out;PERIOD_CACHE.set(h,mine);return out;
}
// What the period is called in a sentence ("their career", "the last 5 years", "this election cycle").
export const PERIOD_WORDS={career:'their whole career',five:'the last 5 years (since Jan. 1, 2021)',cycle:'this election cycle (2025–26)'};
