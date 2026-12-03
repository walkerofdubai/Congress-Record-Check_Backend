// The six scores on each profile (Scores/, one file a score): Ideology (a position from liberal to conservative,
// not a grade) and five letter grades, Trustworthy, Effectiveness, Big Money Independence, Ethics Record and Working Families First. Each returns
// {pct or lean, parts, why, needs}: `parts` is the breakdown shown on the score card (one row per part, with its points or
// value and how it was figured), `why` says why a score isn't graded yet, and `needs` lists what grading requires and
// whether each is in hand. Missing data stays unknown: a score without its evidence is "Not graded", never a zero.
// Shared by the profile tabs (public/app.js) and the tests; nothing here fetches.
import {ownSponsorship,promiseScore,legalTrouble,tradeChecks,amountMid,ownTrades,disclosureDodger,oneCreditPerBill,ACTION_TYPES,MIN_CHECKS,MIN_PVP_ACTIONS,LATE_DAYS,HOLDINGS,letter,ix1} from './grades.js';
import {ideologyLeans,IDEOLOGY_MIN_CATEGORIES,QFORMULA,ratingScore} from './question-scores.js';
import {hill,showingUpComponent,getItDoneComponent,showingUpPart,conflictsComponent} from './integrity.js';
import {assetKind} from './holdings.js';
import {SIZE_BRACKETS} from './donor-sizes.js';

const clamp=(x,min=0,max=100)=>Math.max(min,Math.min(max,x));
const round1=x=>Math.round(x*10)/10;
const graded=pct=>pct==null?null:{pct:round1(pct),letter:letter(round1(pct))};
const isDay=d=>/^\d{4}-\d{2}-\d{2}/.test(String(d||''));
const DAY=86400000;

// ---------- 1. Ideology (a position, not a grade) ----------
// The scale, from −100 (most liberal) to +100 (most conservative), and its five bands.
export const LEAN_BANDS=[[-60,'Very liberal'],[-20,'Liberal'],[20,'Moderate'],[60,'Conservative'],[100,'Very conservative']];
export function leanLabel(v){
  if(v==null||!Number.isFinite(v))return null;
  return v<-60?'Very liberal':v<-20?'Liberal':v<=20?'Moderate':v<=60?'Conservative':'Very conservative';
}
export const IDEOLOGY={minIssues:3,statementWeight:0.5};
// Lean on each issue, from the reviewed record on it (the same evidence Your Match uses): votes, bills, cosponsorships
// and official acts, one credit per bill; statements only on an issue with no action. Each item took side A or B of the
// issue, and the issue says which side is the liberal one ("liberalSide"). An issue whose sides don't map onto liberal
// and conservative (liberalSide null: tariffs, Ukraine aid, war powers, Jan. 6, infrastructure, ethics) is shown with
// its counts but has no lean and isn't averaged.
//   lean = 100 × (conservative items − liberal items) ÷ (all items)
export function issueLeans(person,issues){
  const ev=person?.evidence||{};
  return (issues||[]).map(i=>{
    const all=ev[i.id]||[],rec=oneCreditPerBill(all.filter(e=>ACTION_TYPES.has(e.type))),st=all.filter(e=>e.type==='stated');
    const basis=rec.length?rec:st,by={A:basis.filter(e=>e.side==='A').length,B:basis.filter(e=>e.side==='B').length};
    const n=by.A+by.B,cross=!i.liberalSide,lib=i.liberalSide,con=lib==='A'?'B':'A';
    const lean=!cross&&n?100*(by[con]-by[lib])/n:null;
    return {id:i.id,label:i.label,cross,note:i.leanNote||null,n,basis:rec.length?'record':st.length?'statements':'none',
      liberal:cross?null:by[lib],conservative:cross?null:by[con],sides:by,lean:lean==null?null:Math.round(lean),items:basis};
  });
}
// Group ratings, as one number: a conservative group's score s (0–100) counts 2s − 100, a liberal group's −(2s − 100).
// Letter grades convert A 100, B 75, C 50, D 25, F 0. ratings: [{org, lean: 'conservative'|'liberal', score}].
// (ratingScore lives in public/question-scores.js, which the questions' group ratings share.)
export {ratingScore};
export function ratingsLean(ratings){
  const rows=(ratings||[]).map(r=>{const s=ratingScore(r);return s==null||!['conservative','liberal'].includes(r.lean)?null:{...r,points:(r.lean==='conservative'?1:-1)*(2*s-100)};}).filter(Boolean);
  return rows.length?{lean:Math.round(rows.reduce((t,r)=>t+r.points,0)/rows.length),rows}:{lean:null,rows:[]};
}
// DW-NOMINATE's first dimension (about −1 to +1, Voteview) on the same scale.
export const dwLean=ideo=>Number.isFinite(ideo?.dim1)?Math.round(100*ideo.dim1):null;
// With the alignment questions (questions: {list, categories}, public/questions.json, and person.qst, their stances from
// public/question-scores.js personStances), the lean comes from the questions: each question's lean (its stance, with
// the conservative side as plus), each category's lean (the average of its questions'), and the overall lean (the
// average of the categories', at least IDEOLOGY_MIN_CATEGORIES). "issues" then lists the categories.
export function ideology(person,issues,{ratings=null,questions=null}={}){
  if(questions){
    const L=ideologyLeans(person?.qst||{},questions.list,questions.categories),r=ratingsLean(ratings),dw=dwLean(person?.ideo);
    const cats=L.categories.map(c=>({...c,cross:false,basis:c.n?'record':'none'}));
    return {lean:L.lean,label:leanLabel(L.lean),issues:cats,categories:cats,scored:L.scored,ratings:r,dw,formula:QFORMULA,
      why:L.lean==null?`Needs a lean in at least ${IDEOLOGY_MIN_CATEGORIES} categories of questions (${L.scored} so far)`:null,
      needs:[['Their record by question',L.scored>=IDEOLOGY_MIN_CATEGORIES],['DW-NOMINATE (Voteview)',dw!=null],['Group scorecards',r.rows.length>0]]};
  }
  const leans=issueLeans(person,issues),scored=leans.filter(x=>x.lean!=null);
  const overall=scored.length>=IDEOLOGY.minIssues?Math.round(scored.reduce((t,x)=>t+x.lean,0)/scored.length):null;
  const r=ratingsLean(ratings),dw=dwLean(person?.ideo);
  return {lean:overall,label:leanLabel(overall),issues:leans,scored:scored.length,ratings:r,dw,
    why:overall==null?`Needs a lean on at least ${IDEOLOGY.minIssues} left–right issues (${scored.length} so far)`:null,
    needs:[['Their record by issue',scored.length>=IDEOLOGY.minIssues],['DW-NOMINATE (Voteview)',dw!=null],['Group scorecards',r.rows.length>0]]};
}

// ---------- 2. Trustworthy (called Keeps Their Word until Dec. 2, 2026; the key stays "word") ----------
//   0.70 × Campaign Promises Kept + 0.30 × Truthful Statements (approved Dec. 2, 2026).
//   Campaign Promises Kept: 100 × (kept + ½ × partially kept) ÷ (kept + partially kept + broken + allegedly broken), at
//   least 3. Stated promises (their own words) and implied ones (a position they ran on and were backed for, approved by a
//   reviewer: public/promises.json kind "implied") count the same.
//   Truthful Statements: 100 × the average of their checked claims (public/truth.json): a fact-checker's rating (true 1,
//   mostly true ¾, half true ½, mostly false ¼, false 0) or a claim about how they voted, checked against the roll calls (matches 1, doesn't 0), at
//   least 5, and at least 1 of them a published fact-check (the owner's call, Dec. 2, 2026: what they say about their own
//   votes alone can't grade them). A part without enough drops out and the other counts in full.
export const TRUSTWORTHY={promises:0.70,truth:0.30,minClaims:5,minFactChecks:1};
// What Truthful Statements needs, in words.
export const TRUTH_RULE=`at least ${TRUSTWORTHY.minClaims} checked claims, at least ${TRUSTWORTHY.minFactChecks===1?'one':TRUSTWORTHY.minFactChecks} of them a published fact-check`;
export const TRUTH_POINTS={'true':1,'mostly-true':0.75,'half-true':0.5,'mostly-false':0.25,'false':0};
export const TRUTH_LABEL={'true':'True','mostly-true':'Mostly true','half-true':'Half true','mostly-false':'Mostly false','false':'False'};
// One checked claim's points, or null when it can't count (an unknown rating, an unsettled record check).
export const claimPoints=c=>c?.kind==='record'?(c.matches===true?1:c.matches===false?0:null):(TRUTH_POINTS[c?.rating]??null);
// entry: the person's entry in public/truth.json ({claims: [...]}).
export function truthfulStatements(entry){
  const claims=(entry?.claims||[]).filter(c=>claimPoints(c)!=null),fact=claims.filter(c=>c.kind!=='record'),own=claims.filter(c=>c.kind==='record');
  const points=claims.reduce((t,c)=>t+claimPoints(c),0),n=claims.length;
  return {pct:n>=TRUSTWORTHY.minClaims&&fact.length>=TRUSTWORTHY.minFactChecks?round1(points/n*100):null,n,points,factChecked:fact.length,own:own.length,ownMatch:own.filter(c=>c.matches===true).length,
    by:Object.fromEntries(Object.keys(TRUTH_POINTS).map(k=>[k,fact.filter(c=>c.rating===k).length]))};
}
// promises: the person's entries in public/promises.json; today: the day "no action yet" deadlines are checked against;
// truth: their entry in public/truth.json.
export function trustworthy(person,{promises=null,today=null,truth=null}={}){
  const p=promiseScore(person?.statements,person?.promiseTrackers,promises??person?.promises??[],today),t=truthfulStatements(truth);
  const on=[['promises',p.pct],['truth',t.pct]].filter(([,v])=>v!=null),w=on.reduce((s,[k])=>s+TRUSTWORTHY[k],0);
  const g=graded(on.length?on.reduce((s,[k,v])=>s+TRUSTWORTHY[k]*v,0)/w:null);
  const weight=k=>p.pct==null&&t.pct==null?TRUSTWORTHY[k]:on.some(([x])=>x===k)?TRUSTWORTHY[k]/w:0;
  return {...g,pct:g?.pct??null,score:p,truth:t,weights:{promises:weight('promises'),truth:weight('truth')},
    parts:[{key:'promises',label:'Campaign Promises Kept',value:p.pct,weight:weight('promises'),note:`${p.clear} decided`},
      {key:'truth',label:'Truthful Statements',value:t.pct,weight:weight('truth'),note:`${t.n} checked claim${t.n===1?'':'s'}`},
      {key:'kept',label:'Kept',value:p.kept},{key:'partly',label:'Partially kept (½)',value:p.partly},{key:'broken',label:'Broken',value:p.broken},{key:'alleged',label:'Allegedly broken',value:p.alleged},{key:'clear',label:'Counted',value:p.clear}],
    why:g?null:`Needs at least ${MIN_CHECKS} counted promises (${p.clear} so far) or ${TRUTH_RULE} (${t.n} so far, ${t.factChecked} fact-checked)`,
    needs:[[`At least ${MIN_CHECKS} promises the record can decide`,p.clear>=MIN_CHECKS],[`At least ${TRUSTWORTHY.minClaims} checked claims (fact-checks, or what they say about how they voted), at least ${TRUSTWORTHY.minFactChecks===1?'one':TRUSTWORTHY.minFactChecks} of them a published fact-check`,t.pct!=null]]};
}
// The name it had before Dec. 2, 2026.
export const keepsTheirWord=trustworthy;

// ---------- 3. Effectiveness (since Nov. 29, 2026; called Shows Up before, 0.75 × Attendance + 0.25 × Get It Done) ----------
//   0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the Aisle. Attendance is required; a part with no
//   record yet drops out and the others count for more. Lawmaking is Get It Done until the Center for Effective
//   Lawmaking allows its scores (then half its score ÷ benchmark for their last finished Congress, half Get It Done).
//   basis: 'attendance' when Attendance is the only part (ranked apart, as before), else 'both'.
export const EFFECTIVENESS={attendance:.30,lawmaking:.45,across:.25},ACROSS_MIN={bills:5,cosponsored:10};
// Working Across the Aisle (public/across.json, scripts/build-across.mjs): their bills with a cosponsor from the other
// party, and their cosponsorships on the other party's bills, each 100 × min(1, theirs ÷ the typical member of their
// chamber), averaged; either one alone when the other has too few. Party leaders (marked leader in the file) are left
// out: by custom they rarely sponsor or cosponsor bills, so the part drops out for them rather than counting as 0.
export function acrossComponent(person,across){
  const r=across?.people?.[person?.id],none=why=>({complete:false,value:null,why,bills:null,cross:null});
  if(!r)return none(`No bills sponsored or cosponsored in the ${across?.congress||119}th Congress on record`);
  if(r.leader)return {...none(`Left out: as ${r.leader}, they rarely sponsor or cosponsor bills, by custom`),leader:r.leader};
  const m=across.medians?.[r.chamber]||{};
  const one=(k,n,t,min)=>n>=min&&t?{k,n,rate:k/n,typical:t,value:100*Math.min(1,k/n/t)}:null;
  const bills=one(r.bipartisan,r.sponsored,m.bills,ACROSS_MIN.bills),cross=one(r.crossing,r.cosponsored,m.crossing,ACROSS_MIN.cosponsored);
  const have=[bills,cross].filter(Boolean);
  if(!have.length)return {...none(`Fewer than ${ACROSS_MIN.bills} sponsored bills and ${ACROSS_MIN.cosponsored} cosponsorships this Congress`),bills,cross};
  return {complete:true,value:have.reduce((t,x)=>t+x.value,0)/have.length,bills,cross,congress:across.congress,chamber:r.chamber,why:null};
}
export function showsUp(person,{attendance=null,getItDone=null,across=null,asOfYear=null}={}){
  const a=showingUpComponent(person,attendance,{asOfYear}),d=getItDoneComponent(person,getItDone),x=acrossComponent(person,across);
  const law={complete:!!d.complete,value:d.complete?d.value:null,getItDone:d,cel:null,why:d.why};
  const list=[['attendance','Attendance',a],['lawmaking','Lawmaking',law],['across','Working Across the Aisle',x]];
  const on=list.filter(([,,c])=>c.complete),W=on.reduce((t,[k])=>t+EFFECTIVENESS[k],0);
  const value=a.complete?on.reduce((t,[k,,c])=>t+EFFECTIVENESS[k]/W*c.value,0):null,g=a.complete?graded(value):null;
  const pc=v=>`${(v*100).toFixed(1)}%`;
  const notes={attendance:a.complete?`${a.missed.toLocaleString('en-US')} of ${a.votes.toLocaleString('en-US')} votes missed (${a.rate.toFixed(1)}%)`:a.why,
    lawmaking:d.complete?`Get It Done: ${pc(d.rate)} of their bills advanced; their party's typical rate ${pc(d.typical)}. The Center for Effective Lawmaking's score: waiting for permission`:d.why,
    across:x.complete?[x.bills&&`${x.bills.k} of ${x.bills.n} of their bills drew a cosponsor from the other party (typical ${pc(x.bills.typical)})`,x.cross&&`${x.cross.k} of ${x.cross.n} of their cosponsorships were on the other party's bills (typical ${pc(x.cross.typical)})`].filter(Boolean).join('; '):x.why};
  return {...g,pct:g?.pct??null,detail:showingUpPart(a,d),law,across:x,basis:g?(on.length>1?'both':'attendance'):null,
    parts:list.map(([key,label,c])=>({key,label,value:c.complete?round1(c.value):null,weight:c.complete&&W?Math.round(EFFECTIVENESS[key]/W*100)/100:0,base:EFFECTIVENESS[key],note:notes[key]})),
    why:g?null:a.why||'No roll-call record',
    needs:[['Roll-call record from 2018 on (Voteview)',!!a.complete],['Sponsored bills and how far they got (Congress.gov)',!!d.complete],['This Congress\'s bills and cosponsors (GovInfo)',!!(x.complete||x.leader)],['The Center for Effective Lawmaking\'s scores (waiting for its permission)',false]]};
}

// ---------- 4. Big Money Independence (IntegrityIndex.us's published formula) ----------
//   75 + Small-Donor Support − PAC Money by Type − Share from PACs − Bundled Donations − Stocks Owned − Stock Trading + Independence Bonuses + Reform Pledges, never below 0.
// (The parts' names since Dec. 2, 2026; before: Donor, PAC Penalty, PAC Reliance, Bundled Gifts Penalty, Stock Penalty,
// Trade Penalty, Bonuses, Pledges and bills. The keys are unchanged.)
// (The Bundled Gifts Penalty is the formula's Earmark Penalty, renamed Nov. 28, 2026: gifts a group collected and passed on.)
// House and Senate weights differ. Numbers their page leaves out are filled in here and labeled on the page.
export const UNBOUGHT={
  base:75,
  H:{donor:[16,12,6,3,2],unitemized:16,unsorted:4.04,self:1,joint:1,donorCap:16,
     pac:{corporate:0.000015,lobbyist:0.000008,trade:0.000002,political:0.000001,ideological:0.000001,union:0.00000075,other:0.00000075}},
  S:{donor:[14,10,6,3,2],unitemized:14,unsorted:5.2,self:1,joint:1,donorCap:14,
     pac:{corporate:0.00001,lobbyist:0.000005,trade:0.000001,political:0.0000005,ideological:0.0000005,union:0.00000025,other:0.00000025}},
  earmark:0.00002,
  earmarkMax:30,                          // their page gives no cap; ours, the same as the PAC penalty's (Nov. 18, 2026 audit)
  ceiling:100,                            // their final score has "no upper cap"; a grade here is a percentage, so it shows at most 100%
  reliance:{max:10,midpoint:0.20},        // their page gives the maximum; the 20% midpoint is ours
  pacFloor:30,                            // their page says the PAC penalty is floored but gives no number; ours
  pacCoverage:0.8,                        // reviewed PAC lines must cover 80% of the cycle's PAC money (Nov. 20, 2026 audit)
  stocks:{max:20,midpoint:400000},
  trades:{countMax:20,countMidpoint:50,valueMax:0.00001,valueMidpoint:8000},   // the value maximum is copied as published
  bonus:{noCorporatePac:5,noLobby:5,corporatePacPledge:1,noStocks:1},   // noLobby since Nov. 26, 2026
  pledge:1,
};
// Each part in plain words, and why it's good or bad (Nov. 29, 2026; shown when the part's name is hovered), by part key.
export const UNBOUGHT_MEANING={
  donor:['Points for how much of their money comes from regular people giving small amounts, like $200 or less. Checks of $2,000 or more count for little.',
    'When most of the money comes from lots of everyday voters, those voters are who they answer to, not a few wealthy donors.'],
  pac:['Points off for money from PACs (political action committees), groups that pool money to back candidates. Corporate and lobbyist PACs cost the most, union and issue PACs the least.',
    'PACs give to win access and influence, so their money can pull a politician toward what those groups want.'],
  reliance:['Points off for how much of their money comes from PACs of any kind. The bigger the share, the more off.',
    'A politician whose campaign depends on PAC money has a harder time voting against those PACs.'],
  earmarks:['Points off for donations a group collected from its members and handed over together, like checks gathered by AIPAC or Club for Growth. Donation sites like ActBlue and WinRed don\'t count.',
    'Each gift may be small, but the group gets credit for the whole pile, and it can expect a say in return.'],
  stocks:['Points off for owning stock in individual companies, based on what it\'s worth. Mutual funds and blind trusts don\'t count.',
    'When they own part of a company, their votes on laws that affect it can help their own wallet, which may not be what\'s best for the public.'],
  trades:['Points off for how often, and for how much, they bought or sold stocks while in office. It isn\'t proof of insider trading: a formal accusation would show under Ethics Record.',
    'Lawmakers get inside information, like closed-door briefings, before the public. Trading in office lets them profit from it, which would be insider trading, even when no one has shown they did.'],
  bonuses:['Extra points for three things: no corporate PAC money (+5); no money from tracked lobbies like Big Pharma or Big Oil (+5); owning no individual stocks (+1).',
    'With no money ties to those interests, there\'s less pulling on their votes.'],
  pledges:['One extra point for each of four reforms they back by signing a pledge or (co)sponsoring a bill: no corporate PAC money, a ban on former members lobbying, a ban on stock trading in Congress, and overturning Citizens United. Broken pledges don\'t count.',
    'It shows they\'re willing to limit money\'s influence on everyone, themselves included.'],
};
// The other graded scores' parts in plain words, and why each is good or bad (Nov. 29, 2026; shown when a part's name is
// hovered), by score and part key. Big Money Independence's are UNBOUGHT_MEANING; Ideology, a position, has none yet.
export const PART_MEANING={
  // Trustworthy's two parts (Dec. 2, 2026); the promise verdicts are under word.
  trust:{
    promises:['Their promises to voters, in their own words or implied by the backing they ran on, checked against what they did afterward.','Voters choose people on what they say they will do.'],
    truth:['Their claims as rated by independent fact-checkers, and what they say about how they voted checked against the roll calls.','You can only judge someone by what they say if what they say is true.']},
  word:{
    kept:['Promises they followed through on with their votes or bills.','Doing what you told voters is the whole point of a promise.'],
    partly:['Promises they acted on only in part; each counts half.','Getting part of the way still means something, but less than keeping it.'],
    broken:['Promises their own votes went against.','Voters were told one thing and got the opposite.'],
    alleged:['Promises to act where they did nothing for a long time while others acted; counted the same as broken.','Doing nothing on a promise can break it as surely as voting against it.'],
    waiting:['Promises a reviewer still has to decide, ones with no action or test yet, and vague ones.','A promise only counts once the record settles it.']},
  showsup:{
    attendance:['How many of their roll-call votes they actually cast.','You can\'t represent anyone on a vote you skip.'],
    lawmaking:['How far the bills they sponsor get, compared with others in their party.','Writing a bill is easy; getting it through committee and passed is the job.'],
    across:['How often their bills win cosponsors from the other party, and how often they back the other party\'s bills.','Most laws need votes from both parties to pass.']},
  aboveboard:{
    outside:['Points off for outside pay, board seats or job deals from groups with business before their committees.','Money from those groups can pull their votes away from the public.'],
    gifts:['Points off for gifts and paid trips from groups with business before them.','Gifts buy goodwill, which is why the rules limit them.'],
    tradeConflicts:['Points off for stock trades in industries their committees oversee, near related votes, or in donors\' companies.','Those are the trades where inside knowledge could pay off.'],
    dodger:['Points off for filing their stock trade and annual reports late or not at all.','Late reports keep trades hidden until it\'s too late to ask about them.'],
    legal:['Points off for cases against them: findings, open investigations and allegations, with old closed cases counting less.','Lawmakers should follow the laws they write.']},
  peoplefirst:{
    action:['How often their votes and bills favor working people over the wealthy and corporations.','It shows whose side they take when the two want different things.'],
    cci:['How closely their votes follow their business funders\' positions and the bills those funders lobbied on.','Siding with your funders over your voters is the warning sign this looks for.']},
};
// The FEC's PAC types (public/pac-types.js) in their formula's groups.
export const UNBOUGHT_PAC_GROUP={corporate:'corporate',lobbyist:'lobbyist',trade:'trade',membership:'trade',cooperative:'trade',
  leadership:'political',party:'political',candidate:'political',unconnected:'ideological',labor:'union',joint:'other',other:'other'};
export const UNBOUGHT_PAC_LABEL={corporate:'Corporate',lobbyist:'Lobbyist',trade:'Trade, membership and cooperative',political:'Political (leadership, party, candidate)',ideological:'Ideological',union:'Union and labor',other:'Other and unclassified'};
const PLEDGE_KINDS=[['corporate-pac','Take no corporate PAC money'],['lobbying','Ban lobbying by former members'],['stock-trading','Ban congressional stock trading'],['citizens-united','Overturn Citizens United']];
// Their pledge and bill points: per category, a pledge counts (one reviewed as broken doesn't; it counts as broken in
// Trustworthy), otherwise a bill on it they sponsored or cosponsored, otherwise nothing. The corporate-PAC pledge
// (UNBOUGHT.bonus.corporatePacPledge) has no bill; it was listed under Bonuses until Nov. 26, 2026, for the same +1.
export function unboughtPledges(person,billIndex=[]){
  return PLEDGE_KINDS.map(([kind,label])=>{
    const items=(person?.statements||[]).filter(s=>s.pledge?.kind===kind),broken=items.some(s=>s.assessment==='contradiction'),took=items.some(s=>s.assessment!=='contradiction');
    const onBill=b=>(b.cosponsors||[]).find(c=>c.person===person?.id)||(ownSponsorship(person,[b.id,...(b.versions||[])])?{sponsor:true}:null);
    const bill=kind==='corporate-pac'?null:(billIndex||[]).find(b=>(b.reform||[]).includes(kind)&&onBill(b));
    const points=took?(kind==='corporate-pac'?UNBOUGHT.bonus.corporatePacPledge:UNBOUGHT.pledge):bill?UNBOUGHT.pledge:0;
    return {kind,label,points,via:took?'pledge':bill?'bill':broken?'broken':null,bill:bill?.id||null,title:bill?.title||null,how:bill?(onBill(bill).sponsor?'sponsored':'cosponsored'):null};
  });
}
// Stocks held: the total of the value-range midpoints of the individual stocks and options on their latest annual
// report (funds, bonds, property and cash left out). null with the reason when the report can't be read for this.
export function stockHoldings(snapshot,holdings){
  if(holdings?.status==='blind-trust')return {value:0,blindTrust:true,count:0,why:null};
  if(!snapshot||snapshot.unreadable||!Array.isArray(snapshot.assets))return {value:null,why:'Their latest annual financial disclosure hasn\'t been read yet'};
  const stocks=snapshot.assets.filter(a=>assetKind(a)==='stock');
  const values=stocks.map(a=>/over|or more/i.test(String(a.value||''))?null:amountMid(a.value));
  if(values.some(v=>v==null))return {value:null,count:stocks.length,why:'A stock on their annual report has an open-ended or unreadable value'};
  return {value:values.reduce((t,v)=>t+v,0),count:stocks.length,year:snapshot.year||null,url:snapshot.url||null,why:null};
}
// Whether someone's official trade reports count as read, and why not. sec: their chamber's trade-report record (null
// when never read; more: older reports still to read); job: its check's status (status, stale, last_success, error);
// unread: reports filed on paper. A complete read counts for TRADES_FRESH_DAYS after it finished, while the daily
// re-read waits its turn, runs or fails (asOf: the day it was read); after that it waits for a new one. (Until
// Nov. 19, 2026 a read counted only for the 36 hours its check stays current, so a refresh that fell a day behind, or a
// local server stopped overnight, put most members' Trade Penalty back to waiting.) Reports are due 45 days after a
// trade, so a read under two weeks old misses little.
export const TRADES_FRESH_DAYS=14;
export function tradeCoverage(sec,job,unread=0,now=Date.now()){
  if(!sec)return {covered:false,why:'Their stock trade reports haven\'t been read yet',asOf:null};
  if(sec.more)return {covered:false,why:'Their older trade reports are still being read',asOf:null};
  if(unread)return {covered:false,why:`${unread} trade report${unread===1?' was':'s were'} filed on paper and can't be read automatically`,asOf:null};
  if(job&&job.status==='ready'&&!job.stale)return {covered:true,why:null,asOf:null};
  const last=Date.parse(job?.last_success||'');
  if(Number.isFinite(last)&&now-last<=TRADES_FRESH_DAYS*864e5)return {covered:true,why:null,asOf:new Date(last).toISOString().slice(0,10)};
  return {covered:false,why:job?.error||(Number.isFinite(last)?`Their trade reports were last read in full on ${shortDay(new Date(last).toISOString().slice(0,10))}, over ${TRADES_FRESH_DAYS} days ago; they're waiting to be read again`:'The latest read of their trade reports hasn\'t finished'),asOf:null};
}
const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const shortDay=d=>{const [y,m,dd]=String(d).split('-').map(Number);return `${MONTHS[m-1]} ${dd}, ${y}`;};
// Their trades over the campaign's reporting period, from the official trade reports read so far.
// trades: {rows, covered, why, asOf}; a trade's value is the midpoint of its disclosed range.
export function tradesIn(trades,start,end){
  if(!trades?.covered)return {count:null,value:null,why:trades?.why||'Their stock trade reports haven\'t been read yet'};
  const rows=(trades.rows||[]).filter(t=>isDay(t.traded)&&(!start||t.traded>=start)&&(!end||t.traded<=end));
  const mid=t=>Number.isFinite(t.low)?(t.low+(Number.isFinite(t.high)?t.high:t.low))/2:amountMid(t.amount);
  return {count:rows.length,value:rows.reduce((n,t)=>n+(mid(t)||0),0),rows,why:null,asOf:trades.asOf||null};
}
// sizes: the FEC's gift sizes for the cycle (public/donor-sizes.js); pacRows: [{kind, amount}] from the itemized PAC lines
// with their FEC types; earmarks: [{group, amount}] gifts routed through conduit groups; snapshot: the latest annual
// report; trades: {rows, covered, why}; pledges: unboughtPledges(). inCongress: false for someone not sitting in Congress
// (a candidate, a member-elect), who files no stock trade reports: the Trade Penalty is 0 for them, not waiting, and the
// grade needs only their candidate financial report (from the Nov. 18, 2026 audit: candidates could never be graded).
// pacSampled: {read, window} when pacRows are the reviewed PAC lines of only some of the cycle's reports and cover less
// than UNBOUGHT.pacCoverage of the PAC money, with no whole-cycle total by type to use instead: the PAC part waits rather
// than spread a few reports' mix over the whole cycle (from the Nov. 20, 2026 audit: a candidate with $15,000 of
// $245,500 read got the no-corporate-PAC bonus).
// lobby: the tracked lobbies' money to them this cycle, as Tracking Lobby Money shows it ({status: 'took', 'none' or
// 'waiting', total, took: [{name, total}]}, lobbySummary), for the No lobby money bonus (Nov. 26, 2026).
// The bonuses as the pages show them (Nov. 28, 2026): No corporate PAC money and No lobby money as one badge, "No corporate
// PAC or lobby money", worth what its halves are (+5 each, as before: the points don't change). Its status: yes (both
// halves), partly (one), waiting (neither yet, with one not read) or no; parts: the two halves, each with its own status.
const BONUS_GROUP={money:'No corporate PAC or lobby money'};
export function bonusBadges(items){
  const out=[];
  for(const b of items||[]){
    if(!b.group||!BONUS_GROUP[b.group]){out.push(b);continue;}
    let g=out.find(x=>x.group===b.group&&x.parts);
    if(!g){g={group:b.group,label:BONUS_GROUP[b.group],max:0,points:0,parts:[]};out.push(g);}
    g.parts.push(b);g.max+=b.max||0;g.points+=b.points||0;
  }
  for(const g of out.filter(x=>x.parts)){
    const st=g.parts.map(p=>p.status),n=st.filter(s=>s==='yes').length;
    g.status=n===st.length?'yes':n?'partly':st.includes('waiting')?'waiting':'no';
    g.why=g.parts.map(p=>`${p.label}: ${p.status==='yes'?'yes':p.status==='waiting'?'not read yet':'no'}`).join(' · ');
  }
  return out;
}
export function lobbySummary(list){
  if(!Array.isArray(list)||!list.length)return null;
  const took=list.filter(x=>x.status==='took').map(x=>({name:x.name,total:Number(x.total)||0})).sort((a,b)=>b.total-a.total);
  return {status:took.length?'took':list.some(x=>x.status==='waiting')?'waiting':'none',total:took.reduce((t,x)=>t+x.total,0),took};
}
export function unbought(person,{sizes=null,pacRows=null,earmarks=[],snapshot=null,trades=null,pledges=[],jfc=null,earmarksComplete=false,inCongress=true,pacSampled=null,lobby=null}={}){
  const c=person?.camp||{},R=c.receipts,W=UNBOUGHT[person?.chamber==='S'?'S':'H'];
  const needs=[['The cycle\'s FEC report',R>0&&!c.missing],[inCongress?'Their financial disclosure read (holdings and trades)':'Their candidate financial report read (holdings)',false]];
  if(person?.office)return {pct:null,why:'Not graded for a president: there is no 2026 campaign to compare',parts:[],needs};
  if(!(R>0)||c.missing)return {pct:null,why:'No FEC report for this cycle yet',parts:[],needs};
  const share=n=>Number.isFinite(n)?n/R:0;
  // Small-Donor Support: each gift-size band's share of receipts × its weight, when the FEC's gift sizes reconcile to what
  // individuals gave; otherwise the small gifts reported only as a total at the small weight and the itemized gifts at
  // the not-yet-sorted weight, as their formula scores gifts the FEC hasn't sorted.
  const bandsOk=sizes&&Array.isArray(sizes.brackets)&&sizes.brackets.length===SIZE_BRACKETS.length&&Number.isFinite(c.indiv)&&c.indiv>0&&
    Math.abs(sizes.brackets.reduce((t,b)=>t+(Number(b.total)||0),0)+(Number(sizes.notSorted)||0)-c.indiv)<=Math.max(1,c.indiv*0.02);
  let donorRaw,donorNote;
  if(bandsOk){
    donorRaw=sizes.brackets.reduce((t,b,i)=>t+share(Number(b.total))*W.donor[i],0)+share(Number(sizes.notSorted)||0)*W.unsorted;
    donorNote=`gift sizes from the FEC, ${sizes.start||'?'} – ${sizes.end||'?'}`;
  }else{
    donorRaw=share(c.unitemized)*W.unitemized+share(c.itemized)*W.unsorted;
    donorNote='the FEC\'s gift-size split isn\'t read for this period, so itemized gifts count at the not-yet-sorted rate';
  }
  // Joint fundraising: the money a joint fundraising committee passed on is credited back to the people who gave it, by
  // the size of each one's share (public/fec-money.js, jfcCycleSummary); committees' shares, and transfers from other
  // committees, stay at the joint fundraising weight. Without that read, every transfer counts at that weight.
  const transfers=Number(c.transfers)||0,jt=jfc&&jfc.transferred>0&&transfers>0?Math.min(1,transfers/jfc.transferred):0;
  if(jt){
    donorRaw+=jfc.bands.reduce((t,b,i)=>t+share(b*jt)*W.donor[i],0)+share(transfers-jfc.people*jt)*W.joint;
    donorNote+=`; $${Math.round(jfc.people*jt).toLocaleString('en-US')} through joint fundraising credited to the people who gave it`;
  }else donorRaw+=share(transfers)*W.joint;
  donorRaw+=share(c.self)*W.self;
  const donor=clamp(donorRaw,0,W.donorCap);
  // PAC: each type's dollars × its rate. The itemized PAC lines read so far give each type's share of PAC money, which
  // is applied to the FEC's PAC total for the period, so every PAC dollar counts.
  const pacTotal=Number(c.pac)||0,rows=(pacRows||[]).filter(r=>Number.isFinite(r.amount)&&r.amount>0),read=rows.reduce((t,r)=>t+r.amount,0);
  // PAC money not yet sorted by type leaves the PAC part (and the no-corporate-PAC bonus) waiting; the rest still shows.
  const thin=!!pacSampled&&pacTotal>0&&read<UNBOUGHT.pacCoverage*pacTotal;
  const pacKnown=!(pacTotal>0&&!read)&&!thin;
  const thinWhy=thin?`Their PAC lines read so far (${pacSampled.window||'some reports'}) cover ${Math.round(read/pacTotal*100)}% of their PAC money; the PAC part waits until ${Math.round(UNBOUGHT.pacCoverage*100)}% is read`:null;
  let pac=null,pacBy={};
  for(const r of rows){const g=UNBOUGHT_PAC_GROUP[r.kind]||'other';pacBy[g]=(pacBy[g]||0)+r.amount/read*pacTotal;}
  if(pacKnown)pac=Math.min(UNBOUGHT.pacFloor,Object.entries(pacBy).reduce((t,[g,amt])=>t+amt*W.pac[g],0));
  const reliance=UNBOUGHT.reliance.max*(hill(pacTotal/R,UNBOUGHT.reliance.midpoint)||0);
  const earmarked=(earmarks||[]).filter(r=>Number.isFinite(r.amount)&&!/^(actblue|winred)$/i.test(String(r.group||''))).reduce((t,r)=>t+r.amount,0);
  const earmarkRaw=earmarked*UNBOUGHT.earmark,earmark=Math.min(UNBOUGHT.earmarkMax,earmarkRaw);
  // The disclosure: holdings and trades. Without them the grade waits; the stock terms are never dropped.
  const held=stockHoldings(snapshot,person?.holdings),traded=inCongress?tradesIn(trades,c.start,c.end):{count:0,value:0,rows:[],notRequired:true,why:null};
  const disclosed=held.value!=null&&traded.count!=null;
  needs[1][1]=disclosed;
  const stocks=held.value==null?null:held.blindTrust?0:UNBOUGHT.stocks.max*(hill(held.value,UNBOUGHT.stocks.midpoint)||0);
  const tradePts=traded.count==null?null:UNBOUGHT.trades.countMax*(hill(traded.count,UNBOUGHT.trades.countMidpoint)||0)+UNBOUGHT.trades.valueMax*(hill(traded.value,UNBOUGHT.trades.valueMidpoint)||0);
  const corporate=pacBy.corporate||0;
  const pl=pledges||[];
  // Every bonus is listed, earned or not, with why: status 'yes', 'no' or 'waiting' (on a record not read yet).
  const bonusItems=[
    {label:'No corporate PAC money',group:'money',max:UNBOUGHT.bonus.noCorporatePac,status:!pacKnown?'waiting':corporate===0?'yes':'no',
      why:thin?'not enough of their PAC money read yet':!pacKnown?'their PAC money isn\'t sorted by type yet':corporate===0?(pacTotal?'none of their PAC money is from corporate PACs':'no PAC money at all'):`about $${Math.round(corporate).toLocaleString('en-US')} from corporate PACs`},
    // No lobby money (Nov. 26, 2026): none from any tracked lobby this cycle, neither a PAC check nor a gift routed through
    // one; the corporate PAC pledge moved to Pledges and bills.
    {label:'No lobby money',group:'money',max:UNBOUGHT.bonus.noLobby,status:!lobby||lobby.status==='waiting'?'waiting':lobby.status==='took'?'no':'yes',
      why:!lobby||lobby.status==='waiting'?'not every lobby tracker read yet':lobby.status==='took'?`$${Math.round(lobby.total).toLocaleString('en-US')} from ${lobby.took.map(x=>`the ${x.name}`).join(', ')} this cycle`:'none from any tracked lobby this cycle'},
    {label:'Holds no individual stocks',max:UNBOUGHT.bonus.noStocks,status:held.value==null?'waiting':!held.blindTrust&&held.count===0?'yes':'no',
      why:held.value==null?'their annual disclosure isn\'t read yet':held.blindTrust?'holdings are in a blind trust':held.count===0?'none on their latest report':`${held.count} on their latest report`}];
  for(const b of bonusItems)b.points=b.status==='yes'?b.max:0;
  const bonus=bonusItems.reduce((t,b)=>t+b.points,0);
  const pledgeItems=pl.map(p=>({...p,status:p.points?'yes':'no',why:p.via==='pledge'?'signed the pledge':p.via==='bill'?`${p.how||'cosponsored'} ${p.title||p.bill}`:p.via==='broken'?'pledge reviewed as broken, and no bill':'no pledge or (co)sponsored bill on file'}));
  const pledgePts=pledgeItems.reduce((t,p)=>t+p.points,0);
  const list=items=>items.map(b=>`${b.status==='yes'?'✓':b.status==='waiting'?'…':'✕'} ${b.label}${b.status==='yes'?` +${b.points}`:''} (${b.why})`).join(' · ');
  const parts=[
    {key:'donor',label:'Small-Donor Support',points:round1(donor),note:donorNote},
    {key:'pac',label:'PAC Money by Type',points:pac==null?null:-round1(pac),note:thin?thinWhy:!pacKnown?'Their PAC money isn\'t sorted by type yet':`${pacTotal?`$${Math.round(pacTotal).toLocaleString('en-US')} from PACs, by type`:'No PAC money'}`,by:pacBy},
    {key:'reliance',label:'Share from PACs',points:-round1(reliance),note:`${(share(pacTotal)*100).toFixed(1)}% of receipts from PACs`},
    {key:'earmarks',label:'Bundled Donations',points:-round1(earmark),floor:!earmarksComplete,note:`${earmarksComplete?'':'At least '}$${Math.round(earmarked).toLocaleString('en-US')} in gifts routed through groups${earmarksComplete?' (every group the FEC shows forwarding gifts to them)':' found so far: not every group has been searched, so the penalty can only grow'}${earmarkRaw>earmark?`; capped at ${UNBOUGHT.earmarkMax} points (it would be ${round1(earmarkRaw)})`:''}`},
    {key:'stocks',label:'Stocks Owned',points:stocks==null?null:-round1(stocks),note:held.blindTrust?'In a qualified blind trust: no penalty':held.value==null?held.why:`$${Math.round(held.value).toLocaleString('en-US')} in ${held.count} individual stock${held.count===1?'':'s'}`},
    {key:'trades',label:'Stock Trading',points:tradePts==null?null:tradePts?-round1(tradePts):0,note:traded.notRequired?'Not in Congress, so no stock trade reports are filed: none counted':traded.count==null?traded.why:`${traded.count} trade${traded.count===1?'':'s'} in this period${traded.asOf?` (their trade reports as read on ${shortDay(traded.asOf)})`:''}`},
    {key:'bonuses',label:'Independence Bonuses',points:bonus,note:list(bonusItems),items:bonusItems},
    {key:'pledges',label:'Reform Pledges',points:pledgePts,note:list(pledgeItems),items:pledgeItems},
  ];
  const raw=UNBOUGHT.base+donor-(pac||0)-reliance-earmark-(stocks||0)-(tradePts||0)+bonus+pledgePts;
  const base={parts,needs,pacBy,held,traded,bonusItems,pledgeItems};
  if(!pacKnown)return {...base,pct:null,raw:null,why:thinWhy||'Their PAC money hasn\'t been sorted by type yet'};
  if(!disclosed)return {...base,pct:null,raw:null,why:held.value==null?held.why:traded.why};
  const pct=Math.min(UNBOUGHT.ceiling,Math.max(0,round1(raw)));
  return {...base,pct,letter:letter(pct),raw,capped:raw>UNBOUGHT.ceiling,why:null};
}

// ---------- 5. Ethics Record ----------
//   100 − (0.35 × Outside Income & Conflicts + 0.20 × Gifts & Travel + 0.25 × Trade Conflicts
//          + 0.20 × Stock Disclosure Dodger) − Legal Trouble, with missing indexes left out and the rest rescaled.
// minParts: a grade needs at least two of the four parts (since Nov. 20, 2026: one part, or no trades at all, gave 100%).
export const ABOVE_BOARD={weights:{outside:0.35,gifts:0.20,tradeConflicts:0.25,dodger:0.20},minParts:2};
export const TRADE_CONFLICTS={weights:{committees:0.45,nearVotes:0.30,donors:0.25},minTrades:5};
const pctOf=(n,d)=>d?n/d*100:0;
// A trade's kind: a reviewed trade's `asset` ('stock', 'fund' …), or an official report's `assetType`.
const KINDS=new Set(['stock','option','fund','bond','other']);
export const tradeKind=r=>r?.assetType||(KINDS.has(r?.asset)?r.asset:'stock');
// Trade Conflicts (the Insider Trading Index without its single-stock activity part, since Big Money Independence counts how much they
// trade): the share of their individual-stock dollars in sectors their committees oversee, of trades within 30 days of
// a related vote, and of trades in donors' companies. rows: tradeChecks() rows. A part the records can't tell yet is left
// out and the others rescaled: trades read automatically from the official reports carry no near-vote review
// (known.nearVotes false), and a stock whose company isn't matched to an industry is left out of the committee part.
export function tradeConflicts(rows,{covered=true,inDonors=0,why='Their stock trade reports haven\'t been read yet',known={nearVotes:true,donors:true}}={}){
  rows=rows||[];
  if(!covered)return {index:null,why,n:0,parts:null};
  // No trades isn't a clean score: Trade Conflicts needs TRADE_CONFLICTS.minTrades of them, like any other count under it.
  if(!rows.length)return {index:null,why:`No trades in the reports read (it takes ${TRADE_CONFLICTS.minTrades})`,n:0,parts:null,none:true};
  const single=rows.filter(r=>['stock','option'].includes(tradeKind(r))&&(r.sector||r.conflict)),dollars=single.map(r=>amountMid(r.amount)),byDollar=dollars.length&&dollars.every(v=>v!=null);
  const parts={committees:!single.length?null:byDollar?pctOf(single.reduce((t,r,i)=>t+(r.conflict?dollars[i]:0),0),dollars.reduce((t,v)=>t+v,0)):pctOf(single.filter(r=>r.conflict).length,single.length),
    nearVotes:known.nearVotes===false?null:pctOf(rows.filter(r=>r.flag||r.nearVote).length,rows.length),donors:known.donors===false?null:pctOf(Math.min(inDonors,rows.length),rows.length)};
  if(rows.length<TRADE_CONFLICTS.minTrades)return {index:null,why:`Fewer than ${TRADE_CONFLICTS.minTrades} trades`,n:rows.length,parts};
  const W=TRADE_CONFLICTS.weights,used=Object.keys(W).filter(k=>parts[k]!=null),w=used.reduce((t,k)=>t+W[k],0);
  if(!used.length)return {index:null,why:'Their trades aren\'t matched to industries yet',n:rows.length,parts};
  return {index:round1(used.reduce((t,k)=>t+W[k]*parts[k],0)/w),why:null,n:rows.length,parts,used,byDollar,unmatched:rows.filter(r=>['stock','option'].includes(tradeKind(r))&&!r.sector&&!r.conflict).length};
}
// person: the profile; ethics review: person.ethicsSearched (the dated note of what was searched) and person.ethics.
// trades: {rows, covered, why, overseen, inDonors}; conflicts: public/conflicts.json.
export function aboveBoard(person,{trades=null,conflicts=null,asOfYear=null}={}){
  const reviewed=typeof person?.ethicsSearched==='string'&&person.ethicsSearched.trim().length>0;
  // Trades from the official reports name the company in `asset` and its kind in `assetType`; reviewed ones use `asset` for
  // the kind. Both become {company, asset: kind} for the checks.
  const norm=(trades?.rows||[]).map(r=>({...r,company:r.company||(KINDS.has(r.asset)?null:r.asset),asset:tradeKind(r)}));
  const checked=tradeChecks(ownTrades(norm,person?.holdings),trades?.overseen||[]);
  const covered=!!trades?.covered;
  const legal=legalTrouble(person?.ethics,{asOfYear,stockActCovered:covered&&checked.rows.length>0});
  const tc=tradeConflicts(checked.rows,{covered,inDonors:trades?.inDonors||0,why:trades?.why,known:trades?.known});
  const dodger=disclosureDodger(checked.rows,person?.annualDisclosures||[],{covered,why:trades?.why});
  if(covered&&!checked.rows.length){dodger.index=null;dodger.why='No trades to report';}
  const coi=conflictsComponent(person,conflicts);
  const idx={outside:coi.complete?coi.outside:null,gifts:coi.complete?coi.gifts:null,tradeConflicts:tc.index,dodger:dodger.index};
  const W=ABOVE_BOARD.weights,used=Object.keys(W).filter(k=>Number.isFinite(idx[k])),wsum=used.reduce((t,k)=>t+W[k],0);
  const deduction=used.length?used.reduce((t,k)=>t+W[k]*idx[k],0)/wsum:null;
  const parts=[
    {key:'outside',label:'Outside Income & Conflicts',index:idx.outside,points:idx.outside==null?null:-round1(W.outside/wsum*idx.outside),note:coi.complete?null:coi.why},
    {key:'gifts',label:'Gifts & Travel',index:idx.gifts,points:idx.gifts==null?null:-round1(W.gifts/wsum*idx.gifts),note:coi.complete?null:coi.why},
    {key:'tradeConflicts',label:'Trade Conflicts',index:tc.index,points:tc.index==null?null:-round1(W.tradeConflicts/wsum*tc.index),note:tc.why||(tc.none?'No trades in the reports read':`${tc.n} trades`)},
    {key:'dodger',label:'Stock Disclosure Dodger',index:dodger.index,points:dodger.index==null?null:-round1(W.dodger/wsum*dodger.index),note:dodger.why||`${dodger.late||0} late or missing of ${checked.rows.length} trade reports (due within ${LATE_DAYS} days)`},
    {key:'legal',label:'Legal Trouble',index:reviewed?legal.index:null,points:reviewed?-round1(legal.index):null,note:reviewed?`${legal.finding} confirmed, ${legal.open} open, ${legal.allegation} unresolved allegation${legal.allegation===1?'':'s'}, ${legal.closed} closed without a finding`:'Not reviewed yet'},
  ];
  const needs=[['Financial disclosures read (income, gifts, trips, trades and filing dates)',covered||coi.complete],['Connections checked (lobbying, contracts, foreign-agent filings, committees, votes)',coi.complete],['Legal records reviewed (court, ethics and enforcement cases)',reviewed]];
  const base={parts,needs,legal,tradeConflicts:tc,dodger,conflicts:coi,checked,used};
  if(!reviewed)return {...base,pct:null,why:'The legal record hasn\'t been reviewed yet'};
  if(used.length<ABOVE_BOARD.minParts)return {...base,pct:null,why:`Needs at least ${ABOVE_BOARD.minParts} of the four parts with their records read (${used.length} so far); legal records alone aren't enough`};
  const raw=clamp(100-deduction-legal.index);
  return {...base,...graded(raw),raw,why:null};
}

// ---------- 6. Working Families First ----------
//   0.75 × Legislative Action + 0.25 × (100 − CCI); the CCI keeps only its behavior parts:
//   0.65 × business-funder voting + 0.35 × donor-lobbied bills (rescaled over what's available).
// firm: a Working Families First grade needs this many scored actions on this many different bills. Under it, the number is shown
// as provisional, with no letter, and is left out of the rankings and lists (option A, Nov. 20, 2026: with 10 bills
// scored, everyone had 3 to 9 actions and 95% were at exactly 0% or 100%).
export const PEOPLE_FIRST={action:0.75,cci:0.25,cciWeights:{businessVotes:0.65,lobbiedBills:0.35},minLobbied:3,firm:{actions:10,bills:5}};
export function behaviorCci({businessVotes=null,lobbied=null}={}){
  const parts={businessVotes:Number.isFinite(businessVotes?.index)?businessVotes.index:null,lobbiedBills:lobbied&&lobbied.n>=PEOPLE_FIRST.minLobbied?pctOf(lobbied.profit,lobbied.n):null};
  const W=PEOPLE_FIRST.cciWeights,used=Object.keys(W).filter(k=>parts[k]!=null);
  if(!used.length)return {index:null,parts,used,lobbied,why:'Not enough votes compared with business funders yet'};
  const w=used.reduce((t,k)=>t+W[k],0);
  return {index:round1(used.reduce((t,k)=>t+W[k]*parts[k],0)/w),parts,used,lobbied,why:null};
}
// v: pvpScore() of their actions on scored bills ({pct, nPeople, nProfit, n, people, profit}); cci: behaviorCci().
export function peopleFirst(v,cci){
  const bills=v?.pct??null,on=bills!=null&&cci?.index!=null;
  const raw=bills==null?null:on?PEOPLE_FIRST.action*bills+PEOPLE_FIRST.cci*(100-cci.index):bills;
  const nBills=new Set((v?.scored||[]).map(x=>x.credit||x.bill)).size,F=PEOPLE_FIRST.firm;
  const firm=(v?.n||0)>=F.actions&&nBills>=F.bills,provisional=raw!=null&&!firm?{pct:round1(raw),n:v.n,bills:nBills}:null;
  const shown=provisional?null:raw;
  return {...graded(shown),pct:shown==null?null:round1(shown),raw,bills,cci,blended:on,v,provisional,
    parts:[{key:'action',label:'Legislative Action',value:bills,weight:on?PEOPLE_FIRST.action:1,note:v?.n?`${v.nPeople} for working people, ${v.nProfit} for profit, of ${v.n} scored actions`:'No scored actions yet'},
      {key:'cci',label:'Corporation Compromised',value:cci?.index??null,weight:on?PEOPLE_FIRST.cci:0,note:cci?.why||`100 − ${ix1(cci.index)} = ${ix1(100-cci.index)} counts`}],
    why:raw==null?`Needs at least ${MIN_PVP_ACTIONS} scored actions (${v?.n||0} so far)`:provisional?`Provisional: based on only ${provisional.n} scored action${provisional.n===1?'':'s'} on ${provisional.bills} bill${provisional.bills===1?'':'s'}; a grade needs ${F.actions} actions on at least ${F.bills} bills`:null,
    needs:[['Votes and bills, each scored by who gains and which groups took sides',!!v?.n],[`At least ${F.actions} scored actions on ${F.bills} different bills`,firm],['Business funders\' positions and the bills they lobbied on',cci?.index!=null],['How they voted against their own party on those votes (counted when available)',cci?.parts?.businessVotes!=null]]};
}

// q: the question each score answers, in everyday words (Dec. 2, 2026); q2: what it's built from, in plain fact.
export const SIX=[
  {key:'ideology',name:'Ideology',tag:'POLITICAL POSITION',q:'Left, right, or somewhere in between? Where do they actually stand, not just where their campaign ads say they do?',q2:'Overall and issue by issue, from how they vote, what they sponsor and what they say.',grade:false},
  {key:'word',name:'Trustworthy',tag:'TRUST',q:'Do they really plan to do what they say, and do they speak the truth? Can you trust their takes?',q2:'Every promise checked against how they voted afterward, plus their claims rated by independent fact-checkers.',grade:true},
  {key:'showsup',name:'Effectiveness',tag:'JOB PERFORMANCE',q:'All talk, no action? Do they actually do their job, or are they too busy campaigning, fundraising and going on TV to show up?',q2:'Do they show up to vote, move their bills forward and work across the aisle?',grade:true},
  {key:'unbought',name:'Big Money Independence',tag:'MONEY & INDEPENDENCE',q:'Are they bought and paid for by special interests, or funded by everyday people like you?',q2:'Follow the money: small donors vs. PACs and bundled checks, plus the stocks they own and trade. It\'s about the money, not how they vote.',grade:true},
  {key:'aboveboard',name:'Ethics Record',tag:'CONFLICTS & DISCLOSURE',q:'Part of the swamp? Do they play it straight, or is there a conflict of interest hiding in plain sight?',q2:'Outside income and gifts from groups with business before their committees, stock trades tied to their work, late disclosures and legal trouble. Red flags, not proof of wrongdoing.',grade:true},
  {key:'peoplefirst',name:'Working Families First',tag:'VOTES & WORKERS',q:'Main Street or Wall Street? When it counts, whose side are they really on?',q2:'Based on how they vote and what they sponsor, not on what they say in speeches.',grade:true},
];
export {HOLDINGS};
