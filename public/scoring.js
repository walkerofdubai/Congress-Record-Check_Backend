// Each person's grades from the reviewed research (the six scores, and the retired Promises delivered, Ethics and Working Families First), the
// committee lists, the committee sectors and the roll calls' party totals. The page and the monthly recalculation (scripts/scores-monthly.mjs) both
// use this, so they always agree. Your match is not here: it depends on each visitor's own choices.
import {applyLegalCheck} from './legal-checks.js';
import {billKey,billKeyFromText,promiseScore,tradeChecks,ethicsScore,pvpScore,pvpActions,billScore,ownTrades,corporationCompromised,workersOverProfit} from './grades.js';
import {tradesInDonors,markDonorTrades,businessLoyalty,bulkFunders,BUSINESS_FUNDERS} from './influence.js';
import {topBusinessDonors,bulkBusinessDonors,lobbiedBills} from './lobbied.js';
import {pacTypeOf} from './pac-types.js';
import {ideology,trustworthy,showsUp,aboveBoard,peopleFirst,behaviorCci} from './six-scores.js';

export const voteBill=v=>billKeyFromText((v.bill||{}).measure);
// A president's record entries on bills and orders ({bill: "119-hr-1" or "eo-14251", position: "Signed" or "Vetoed"}).
// A president's signatures, vetoes and orders: the reviewed record, then the scored bills the weekly job found them
// signing or vetoing (public/exec-actions.json "scored", put on the person as execActions; since Dec. 10, 2026), each
// bill once.
export function executiveActions(s){
  const out=(s.record||[]).map((r,i)=>r.bill&&/^(Signed|Vetoed)/.test(r.position||'')?{bill:r.bill,kind:r.position==='Vetoed'?'vetoed':/^eo-/.test(r.bill)?'order':'signed',ref:`${s.id}:rec:${i}`}:null).filter(Boolean);
  const have=new Set(out.map(a=>a.bill));
  for(const a of s.execActions||[])if(a?.bill&&(a.kind==='signed'||a.kind==='vetoed')&&!have.has(a.bill)){have.add(a.bill);out.push({bill:a.bill,kind:a.kind,ref:`${s.id}:exec:${a.bill}`});}
  return out;
}
// Puts each president's daily-found actions (public/exec-actions.json) on their profile: execActions (the scored bills
// signed or vetoed), execStatements (the White House's positions on scored bills, for Working Families First, counted as
// statements) and execIdeology (items on the bills coded to questions, for Ideology). The reviewed record's official acts
// in their evidence are tied to their bill, so an act and the same bill's signature count once.
// A president's dated trades and the late ones, from the OGE reports' summary (public/exec-trades.json), for Ethics Record.
export function attachExecTrades(people,file){
  for(const p of people||[]){const t=file?.people?.[p.id];if(t?.late?.of>0)p.execTradeCounts={n:t.late.of,late:t.late.n};}
}
export function attachExecActions(people,file){
  for(const p of people||[]){
    const x=file?.people?.[p.id];if(!x)continue;
    p.execActions=x.scored||[];
    p.execStatements=(x.statements||[]).map(r=>({bill:r.bill,pos:r.pos,ref:`${p.id}:wh:${r.bill}`}));
    p.execIdeology=x.ideology||[];
    p.execEffectiveness=file.effectiveness||null;
    for(const list of Object.values(p.evidence||{}))for(const e of list||[]){
      const m=e?.type==='official_act'&&/:rec:(\d+)$/.exec(e.ref||'');if(m&&p.record?.[Number(m[1])]?.bill)e.bill=p.record[Number(m[1])].bill;
    }
  }
}
// Everything a president's page scores with, attached the way the page does (public/boot.js): trades, the daily-found
// actions, and the money, stock-holding and gift files (all null-safe: a missing file leaves that part unread).
export function attachPresidentFiles(people,{trades=null,actions=null,money=null,holdings=null,gifts=null}={}){
  attachExecTrades(people,trades);
  for(const p of people||[])if(p.office){if(gifts)p.execGifts=gifts;if(money)p.execMoney=money;if(holdings)p.execHoldings=holdings;}
  if(actions)attachExecActions(people,actions);
}
// A copy of research.json with the president's files on the featured profiles, for scripts that score without a browser.
export function withPresident(research,files={}){
  const out={...research,featured:(research.featured||[]).map(p=>({...p}))};
  attachPresidentFiles(out.featured,{trades:files.execTrades,actions:files.execActions,money:files.execMoney,holdings:files.execHoldings,gifts:files.execGifts});
  return out;
}
// Business PACs for the Corporation Compromised Index: the FEC's sponsor type when matched, otherwise this app's sector.
const BUSINESS_KINDS=new Set(['corporate','trade','cooperative']),NOT_BUSINESS_SECTOR=new Set(['lead','labor','ideo','tribal','other']);
// tallies: each saved roll call's party totals (public/vote-party.json "votes"), for the business-funder votes part.
// statePvp (since Dec. 2, 2026): public/state-pvp.json, the scored state bills and each state legislator's actions on them,
// counted for someone with no actions on scored bills in Congress.
export function makeScorer(data,committees={committees:{},people:{}},sectors={},tallies=null,{statePvp=null}={}){
  const votes=data.votes.concat(data.hvotes);
  // Working Families First: every bill on file (research.json "bills") with its score, and the scored ones (marks), which each
  // person's votes and sponsorships count on.
  const bills=(data.bills||[]).map(b=>Object.assign({},b,billScore(b)));
  // Each scored bill under its own key and every version's (the same bill in other Congresses, or its Senate companion).
  const marks=new Map(bills.filter(b=>b.status==='scored').flatMap(b=>[b.id,...(b.versions||[])].map(k=>[k,b])));
  // Cosponsorships recorded on each bill (scripts/fill-bill-cosponsors.mjs) and cited public statements, by person.
  const onBills=(field,f)=>{const m=new Map();for(const b of bills)for(const r of b[field]||[])(m.get(r.person)||m.set(r.person,[]).get(r.person)).push(f(r,b));return m;};
  const billSpons=onBills('cosponsors',(r,b)=>({bill:b.id,via:r.bill,kind:r.sponsor?'sponsored':'cosponsored'}));
  const billStated=onBills('stated',(r,b)=>({bill:b.id,pos:r.pos,ref:r.src?.u}));
  // A subcommittee seat counts under its full committee.
  const committeesOf=s=>committees.people[s.id]||[];
  const fullCommittee=id=>(committees.committees[id]||{}).parent||id;
  const overseen=s=>[...new Set(committeesOf(s).flatMap(c=>(sectors[fullCommittee(c.id)]||{}).sectors||[]))];
  // The disclosures scored cover members of Congress (Periodic Transaction Reports). A president's OGE 278-T trades are
  // listed on the Ethics tab (public/exec-trades.json) but not scored: how to score them is still an open decision.
  // Anyone else has no trading data.
  const coveredBy=s=>!!s.bioguide&&!s.office;
  const uncovered=s=>s.office?'Not scored for a president':undefined;
  // Donors: the PACs that gave to the campaign and the groups whose positions are compared, matched to traded companies.
  const donorsOf=s=>[...(s.pac?.rows||[]).map(r=>({org:(data.pacNames||[])[r[0]]})),...(s.funderPos||[]).map(g=>({org:g.org}))].filter(d=>d.org);
  const trading=s=>{const t=tradeChecks(s.trades,overseen(s));
    const own=ownTrades(t.rows,s.holdings);
    return Object.assign(t,{covered:coveredBy(s),why:uncovered(s),annual:s.annualDisclosures||[],holdings:s.holdings||null,inDonors:new Set(tradesInDonors(own,donorsOf(s)).map(x=>x.trade)).size});};
  // Cases are aged against the date of the reviewed research ("asof"), so the page and the monthly log agree.
  const asOfYear=Number(String(data.asof||'').match(/\b(19|20)\d{2}\b/)?.[0])||null;
  // The PACs on file (itemized, in the reports listed on the Funding tab) give the business share of PAC money; it is
  // applied to the cycle's PAC total (the FEC summary), so PAC money and campaign funds cover the same dates.
  const isBusinessPac=(i,cat)=>{const t=pacTypeOf(data,i);return t?BUSINESS_KINDS.has(t.kind):!NOT_BUSINESS_SECTOR.has(cat);};
  // Their top business donors, for Lobbied Bills (public/lobbied.js): business PACs and the business groups compared.
  // Corporation Compromised's inputs: the reviewed donors on a full profile; for a basic profile, the FEC's bulk files
  // (public/business-donors.json, ctx.businessDonors). A basic profile that file doesn't list hasn't been read, so it waits
  // ("unread") instead of counting as no business money. {funders, donors, unread}.
  const ccInputs=(s,bulk)=>{
    if(s.office)return {funders:null,donors:null,unread:null};
    if(!s.basic)return {funders:s.funderPos||[],donors:businessDonors(s),unread:null};
    const e=bulk?.people?.[s.id];
    if(!e)return {funders:null,donors:null,unread:bulk?'Their business donors aren\'t in the FEC files read yet':'Their business donors haven\'t been read yet'};
    const funders=bulkFunders(s.id,e,data.groupPos,votes);
    return {funders,donors:bulkBusinessDonors(e,bulk.names,funders),unread:null};
  };
  const businessDonors=s=>s.office?[]:topBusinessDonors(s.pac?.rows,data.pacNames||[],isBusinessPac,(s.funderPos||[]).filter(f=>BUSINESS_FUNDERS.includes(f.key)));
  const businessMoney=s=>{
    const rows=s.pac?.rows||[],c=s.camp;if(!c||!(c.receipts>0))return null;
    if(!(c.pac>0))return {businessPac:0,receipts:c.receipts,pacTotal:0,rowsTotal:0,rowsBusiness:0,typed:0};
    let total=0,business=0,typed=0;
    for(const [i,amt,cat] of rows){const t=pacTypeOf(data,i);total+=amt||0;if(t)typed+=amt||0;if(isBusinessPac(i,cat))business+=amt||0;}
    if(!(total>0))return null;
    return {businessPac:business/total*c.pac,receipts:c.receipts,pacTotal:c.pac,rowsTotal:total,rowsBusiness:business,typed,start:c.start,end:c.end};
  };
  const cci=s=>{
    if(s.office)return {index:null,why:'Not scored for a president',parts:null,used:[]};
    const m=businessMoney(s),votes=s.funderPos?.length?businessLoyalty(s.funderPos,s.party,tallies):null;
    return Object.assign(corporationCompromised({businessPac:m?.businessPac??null,receipts:m?.receipts??null,businessVotes:votes}),{money:m,votes});
  };
  // Their actions on scored bills: votes (newest first, so when two versions of a bill were voted on, the latest vote is
  // the one counted), sponsorships, cosponsorships, a president's signatures, vetoes and orders, and cited statements.
  const stateMarks=new Map(Object.entries(statePvp?.bills||{}).filter(([,b])=>b.side).map(([k,b])=>[`state:${k}`,{id:`state:${k}`,side:b.side,weight:b.weight,score:b.score}]));
  const stateActionsOf=s=>{const v=[],sp=[];for(const [k,kind,pos] of statePvp?.people?.[s.id]||[]){if(kind==='vote')v.push({bill:`state:${k}`,pos});else sp.push({bill:`state:${k}`,kind});}
    return pvpActions(stateMarks,v,sp,[]);};
  const actionsOf=s=>{
    const fed=federalActionsOf(s);
    // Someone with nothing on scored bills in Congress: their state legislature's scored bills instead.
    return fed.length?fed:stateActionsOf(s);
  };
  const federalActionsOf=s=>{
    const v=votes.filter(v=>v.pos&&s.id in v.pos).sort((x,y)=>String(y.date).localeCompare(String(x.date))).map(v=>({bill:voteBill(v),pos:v.pos[s.id],ref:v.id}));
    const spons=(s.bills||[]).map((b,i)=>({bill:billKey(b.congress,b.num),kind:'sponsored',ref:`${s.id}:bill:${i}`}))
      .concat((s.cosponsored||[]).map(b=>({bill:b.bill||billKey(b.congress,b.num),kind:'cosponsored'})))
      .concat(executiveActions(s)).concat(billSpons.get(s.id)||[]);
    return pvpActions(marks,v,spons,(billStated.get(s.id)||[]).concat(s.execStatements||[]));
  };
  // The reviewed trades in the research (with their sectors and near-vote flags), when someone reviewed them.
  const reviewedTrades=s=>{
    if(!coveredBy(s))return {rows:[],covered:false,why:s.office?'Not scored for a president':'These reports cover members of Congress only'};
    if(!s.trades?.length)return {rows:[],covered:false,why:'Their stock trade reports haven\'t been read yet'};
    // Each trade in a donor's company is marked (inDonor), for the breakdown's "In donor companies" row.
    return {rows:markDonorTrades(s.trades,donorsOf(s)).rows,covered:true,overseen:overseen(s),inDonors:trading(s).inDonors};
  };
  return {
    bills,marks,committeesOf,fullCommittee,overseen,trading,asOfYear,cci,actionsOf,businessDonors,ccInputs,
    promises:(s,today=null)=>promiseScore(s.statements,s.promiseTrackers,s.promises||[],today),
    ethics:s=>ethicsScore(s.ethics,trading(s),{asOfYear}),
    pvp(s){
      // The grade: 75% these actions on scored bills + 25% (100 − the Corporation Compromised Index), once both exist.
      return workersOverProfit(pvpScore(actionsOf(s)),cci(s));
    },
    // The six scores (public/six-scores.js) that need no refreshed records. Big Money Independence, and Ethics Record's trading indexes,
    // also use the official reports read by the refresh, so the page adds those (ctx.trades, ctx.snapshot …).
    // ctx: {attendance, getItDone, conflicts, trades, promises, lobbying, today}.
    six(s,ctx={}){
      const v=pvpScore(actionsOf(s)),cc=ccInputs(s,ctx.businessDonors);
      const votes=cc.funders?.length?businessLoyalty(cc.funders,s.party,tallies):null;
      const lobbied=cc.donors?lobbiedBills(v.scored,cc.donors,ctx.lobbying):null;
      return {
        ideology:ideology(s,data.issues,{ratings:ctx.ratings?.[s.id]||null,questions:ctx.questions||null}),
        word:trustworthy(s,{promises:ctx.promises?.[s.id]||null,today:ctx.today||null,truth:ctx.truth?.[s.id]||null}),
        showsup:showsUp(s,{attendance:ctx.attendance,getItDone:ctx.getItDone,across:ctx.across,asOfYear}),
        aboveboard:aboveBoard(s,{trades:ctx.trades||reviewedTrades(s),conflicts:ctx.conflicts,asOfYear}),
        peoplefirst:peopleFirst(v,cc.unread?{index:null,parts:{businessVotes:null,lobbiedBills:null},used:[],lobbied:null,unread:true,why:cc.unread}:behaviorCci({businessVotes:votes,lobbied})),
      };
    },
    reviewedTrades:s=>reviewedTrades(s),
  };
}

// ---------- Who is graded, and with what (shared with the monthly recalculation) ----------
// A basic profile: a senator or House member (public/senate.json, public/house.json) without a reviewed one. It has no
// reviewed statements, cases or bills, so those grades wait; the page also adds their issue evidence and their place on
// the Voteview scale, which only Ideology uses.
export const markBasic=x=>Object.assign(x,{basic:true,statements:[],ethics:[],bills:[]});
// Everyone the site grades, each once: the reviewed profiles, the featured ones (the president), then a basic profile for
// each senator and House member without a reviewed one. senate: senate.json "senators"; house: house.json "members";
// legal: public/legal-checks.json, the legal records checked automatically (public/legal-checks.js).
export function gradedPeople(data,{senate=[],house=[],legal=null}={}){
  const reviewed=[...(data.members||[]),...(data.cands||[]),...(data.featured||[])],have=new Set(reviewed.map(s=>s.id));
  const basic=[...senate.map(x=>({...x,chamber:'S'})),...house.map(x=>({...x,chamber:'H'}))].filter(x=>!have.has(x.id)&&have.add(x.id)).map(markBasic).map(x=>applyLegalCheck(x,legal));
  return [...reviewed,...basic];
}
// What the six scores read besides the profile, from the files the page loads (public/boot.js): attendance.json,
// get-it-done.json, conflicts.json and group-ratings.json.
// questions: {list, categories} from public/questions.json, for the Ideology lean (each person's stances are person.qst).
// promises: public/promises.json (each profile's promises and verdicts); today: the day its "no action yet" deadlines are
// checked against (default: today). lobbying: public/lobbied-bills.json, who lobbied each scored bill (Lobbied Bills).
export const sixContext=({attendance=null,getItDone=null,across=null,conflicts=null,ratings=null,questions=null,promises=null,lobbying=null,truth=null,businessDonors=null,today=null}={})=>({businessDonors:businessDonors||null,attendance:attendance||null,getItDone:getItDone||null,across:across||null,conflicts:conflicts||null,ratings:ratings?.people||null,questions:questions||null,promises:promises?.people||null,lobbying:lobbying||null,truth:truth?.people||null,today:today||new Date().toISOString().slice(0,10)});
// The grades the monthly change log records: those that come from the site's own files alone, so they're the same on
// every page that shows them. Big Money Independence, and Ethics Record once a profile has read the refresh's trade records, also use
// the refresh's saved records, so the log leaves them out for now.
export const LOGGED_GRADES=['word','showsup','peoplefirst'];
