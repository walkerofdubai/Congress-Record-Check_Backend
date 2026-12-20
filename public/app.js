import {mountRankings,mountStocks,officialData} from './explore-finance.js';
import {rankingsHTML} from './rankings.js';
import {coverageRow,coverageHTML} from './coverage.js';
import {newlyGraded,showDot} from './first-graded.js';
import {mountConsistency} from './consistency.js';
import {moneyMapBlock,bundledBox,moneyMap,pacKindsInner} from './money-map.js';
import {topDonorsCard} from './top-donors.js';
import {mountLegislation} from './legislation.js';
import {floorBills,keyVotes,recordCounts,billForItem,waitingNote} from './state-record.js';
import {openScorecard,fundingParts} from './scorecard.js';
import {topIssuesCard} from './top-issues.js';
import {seatChart,corporateStatus,tookShare,TERRITORIES,SEAT_COLORS,senateMap,houseMap,METROS,STATE_NAMES,amountRange,amountColor,amountInk,amountGradientBar,amountSteps,stepOf,stepColor,amountStepsBar,AMOUNT_LOW,SEAT_LOW,SEAT_HIGH} from './seats.js';
import {compassOf,compassSvg,compassWord,signedLean} from './compass.js';
import {KV_MIN,leanOfVote,whyNotMarked,sideTaken,keyVoteRows,keyVoteScore,positionByCategory,poolIdeo} from './lean.js';
import {MIN_CHECKS,MIN_PVP_ACTIONS,ETHICS_COST,CASE_KIND,CASE_AGE,INDEX_COST,LATE_DAYS,WEIGHT,ACTION_TYPES,letter,gradeMark,gradeKey,markKey,GRADE_COLOR,GRADE_SCALE,pct1,ix1,num1,billKey,matchScore,promiseScore,promiseStatus,PROMISE_WEIGHT,moneyRatio,GAINS_STEPS,ACCESS_STEPS,BILL_GROUPS,BILL_STATUS,HOLDINGS,CORP_COMPROMISED,INSIDER,DODGER} from './grades.js';
import {makeScorer,voteBill,markBasic,sixContext} from './scoring.js';
import {applyLegalCheck} from './legal-checks.js';
import {epsteinCardHTML} from './epstein-mentions.js';
import {newTradesHTML,bindNewTrades,loadNewTrades} from './new-trades.js';
import {money,hoverTips,fillTip,tableView,legend,rankBars,stackRows,divergingRows,leanRows,categoryBars,drawScatter,drawDelay,drawTradeTimeline,drawCaseTimeline,drawTreemap,sectorSpendBars,drawNetWorthYears,drawStocksTrades,drawTradeStrip,drawScoreCycles,pieSVG,squarify} from './charts.js';
import {makeOrgs,whoOf,tipSpan,SMALL_DOLLAR_ABOUT} from './orgs.js';
import {billFamilies,groupInfo,issueEvidence} from './bills.js';
import {npOf,npLine,npDetails,npChip} from './nonprofits.js';
import BILL_QUESTIONS from './bill-questions.js';
import {MAINSTREAM_ISSUES,issueMarks,issueSources,issueTally,hasEvidence,MARK_ICON,MARK_WORD} from './mainstream-issues.js';
import {topRatedCard} from './top-rated.js';
import {billInfluenceHTML} from './bill-influence.js';
import {legislationModel,gridHTML,cardHTML as lgCardHTML,issueChips,filterBills,helpedVoted,pfText,money as lgMoney,ordinal,normVote,leanTag as groupLeanTag,leanLegendHTML} from './legislation-page.js';
import {sizeParts,sizeShare} from './donor-sizes.js';
import {pacTypeOf,pacKindTotals,pacKind} from './pac-types.js';
import {periodCycles,periodLabel,periodOptions,combinePeriod,statePie} from './fec-money.js';
import {COMPANIES,EXECUTIVES,SUPER_PACS} from './industries.js';
import {winShare,versus,electionYears,prevElection,orderTrackers,SORTS,hadMoney,SUPER_PAC_NAMES,FUNDED_CUTOFF,MIN_CANDIDATES,trendColor,trendPoints} from './midterm-trackers.js';
import {ISSUE_ICON,PLEDGE_CATEGORY,topicCategory} from './issue-icons.js';
import {CLUB_KEYS,CLUB_LABEL,CLUB_RANGE,chamberCareer,routedStatus,careerAmount,periodHistory,splitCycles,PERIODS,PERIOD_WORDS} from './career.js';
import {trackerAboutHTML,trackerPanel as aboutPanel} from './tracker-about.js';
import {TRACKERS,TRACKER,LOBBIES,CAUSES,CAUSE_COUNT,researchPacLines,mergePacLines,trackerMoney,lookouts,trackerSuperPacs,ownSuperPacSpending,helpToWin,fecName,ELECTION_LABEL,pacsOf,routedBy,donorAmounts,bulkUnread,LOBBY_COUNT,ofTracker} from './trackers.js';
import {rangeText} from './net-worth.js';
import {wealthTimeline,headerWealth} from './wealth-timeline.js';
import {pledgeCheck} from './pledges.js';
import {holdingsLead,reviewedHoldingsSummary,assetKind} from './holdings.js';
import {splitFlap} from './split-flap.js';
import {SIX,UNBOUGHT,UNBOUGHT_MEANING,PART_MEANING,TRUSTWORTHY,TRUTH_RULE,TRUTH_POINTS,TRUTH_LABEL,UNBOUGHT_PAC_LABEL,unbought,unboughtPledges,lobbySummary,bonusBadges,aboveBoard,leanLabel,PEOPLE_FIRST,tradeCoverage,PROMISE_RULE,provisionalDetail,provisionalExplain,provisionalPartExplain,provisionalCard} from './six-scores.js';
import {METHOD_TREE,BUILT_SECTIONS,topicOf,blurbOf} from './method-tree.js';
import {keyQuestions,QPOINTS,IMPORTANCE,MIN_POINTS,IDEOLOGY_MIN_CATEGORIES,QFORMULA,LEGACY_ISSUES,personStances,matchFrom,stanceWord,recordRows,stanceNet,questionLean,billLink,rollUrl} from './question-scores.js';
import {OUTCOME,raceResult,outcomeOf,seatNote,resultCounts,termAfter,tallyOf,sharePct,nomineeKey,seatChange} from './results.js';
import {integrityPreview,previewCci,workersPreview,fundraisingPledgePoints,coversPeriod,HILL_POWER} from './integrity.js';
import {ALIGN_LABEL,SECTOR_LABEL_EXTRA,categoryAlign,outsideBySector,topDonors,tradesInDonors,tradeDonors,markDonorTrades,corp,addMonths} from './influence.js';
(function(){
const $=s=>document.querySelector(s);
const app=$('#app'), tip=$('#tip');
const MEM=DATA.members, CANDS=DATA.cands||[], ALL=MEM.concat(CANDS);
const toneAttrs=(value,direction='neutral')=>{
  if(direction==='neutral'||value==null)return '';
  const n=Number(value);if(!Number.isFinite(n))return '';
  const bounded=Math.max(0,Math.min(100,n)),goodness=direction==='bad'?100-bounded:bounded;
  return ` class="score-tone" style="--score-goodness:${goodness}%" title="Higher scores are ${direction==='bad'?'less':'more'} favorable"`;
};
// Featured profiles (the president) get a card at the top of the home page and a full profile, but stay out of the
// filters, races, comparisons and score pages, which cover the 2026 ballot.
const FEATURED=DATA.featured||[];
const byId=Object.fromEntries(ALL.concat(FEATURED).map(s=>[s.id,s]));
// The alignment questions (public/questions.json) and everyone's points on them (public/question-stances.json), behind
// the Ideology lean, the compass and Your match. QISS has each question in the shape the alignment code reads: A and B
// are its two sides, group its category.
const QUESTIONS=window.QUESTIONS||{questions:[],categories:[]},QSTANCES=window.QSTANCES||{people:{},coded:{}};
// Records read as favoring or opposing a short neutral label (approved Nov. 25, 2026): everywhere a question's wording or
// its answers show beside a lawmaker's record (the Ideology tab, the evidence, promises, the Overview, the Legislation
// tab), q is its label and its sides are Favor and Oppose (Favor is sides[0]). The question as asked stays in ask and
// askSides; My alignment shows the statement, answered from strongly agree to strongly disagree.
for(const q of QUESTIONS.questions)if(!q.ask){q.ask=q.q;q.askSides=q.sides;q.q=q.label||q.q;q.sides=['Favor','Oppose'];}
const QCTX={list:QUESTIONS.questions,categories:QUESTIONS.categories};
// An issue category's emoji at the start of a sentence about it (public/issue-icons.js); hidden from screen readers.
const issIcon=cat=>ISSUE_ICON[cat]?`<span class="iss-ic" aria-hidden="true">${ISSUE_ICON[cat]}</span> `:'';
const QISS=QUESTIONS.questions.map(q=>({...q,label:q.q,A:q.sides[0],B:q.sides[1],statement:q.statement||q.ask||q.q,group:q.cat})),QISSBY=Object.fromEntries(QISS.map(i=>[i.id,i]));
const QCODED=QSTANCES.coded&&!Array.isArray(QSTANCES.coded)?QSTANCES.coded:{};
// A person's stance on every question (public/question-scores.js personStances), worked out once: their record, their
// carried-over evidence, what they said (public/question-statements.json) and the topic groups' ratings of them
// (public/group-ratings.json), the last two by profile id.
const qstOf=p=>{if(!p)return {};if(!p.qst)p.qst=personStances(QSTANCES.people?.[p.bioguide]||null,p.evidence,{ratings:window.GROUP_RATINGS?.people?.[p.id]||null,questions:QUESTIONS.questions,said:window.QSTATEMENTS?.people?.[p.id]||null,state:window.QSTATE?.people?.[p.id]||null,exec:p.execIdeology||null});return p.qst;};
const withQ=p=>{qstOf(p);return p;};
// Their items on each question and what each bill is, read when a tab shows them.
const QEV={};let QMETA=null;
const qEvidence=s=>!s?.bioguide||!QSTANCES.people?.[s.bioguide]?Promise.resolve(null):(QEV[s.bioguide]||=fetch(`/question-evidence/${s.bioguide}.json`,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null));
const qMeta=()=>QMETA||=fetch('/question-meta.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>j?.questions||{}).catch(()=>({}));
// Every sitting senator (public/senate.json, from scripts/build-senate.mjs). Those without a reviewed profile get a basic
// one: their place in the Senate, their committees and the records the daily refresh collects, without grades.
const SENATE=(window.SENATE||[]).map(x=>({...x,chamber:'S',ideo:poolIdeo(DATA.pools?.S,x.bioguide,x.party)}));
// Every member of the House (public/house.json, from scripts/build-house.mjs), the same way.
const HOUSE=(window.HOUSE||[]).map(x=>({...x,chamber:'H',ideo:poolIdeo(DATA.pools?.H,x.bioguide,x.party)}));
// The House members-elect without a profile yet (public/members-elect.json, scripts/build-members-elect.mjs): a basic
// profile each, marked "elect", and the races they won (with the races of winners profiled after the election).
const ELECT=(window.MEMBERS_ELECT||[]).map(x=>({...x,chamber:'H'})),ELECT_RACES=window.ELECT_RACES||[];
// The coded roll calls behind the full profiles' issue leans: each vote's issue, and the side a Yea takes. A basic
// profile is placed from their own positions on the same roll calls (scripts/fill-vote-positions.mjs fills them in),
// read exactly as the full profiles' are; no statements, sponsorships or reviewed notes, so it's their votes alone.
const CODED=(()=>{const m=new Map();
  for(const p of [...DATA.members,...DATA.cands,...(DATA.featured||[])])for(const [issue,items] of Object.entries(p.evidence||{}))for(const e of items)
    if(/_vote$/.test(e.type)&&e.ref&&(e.yea==='A'||e.yea==='B')&&!m.has(e.ref+'|'+issue))m.set(e.ref+'|'+issue,{issue,type:e.type,ref:e.ref,title:e.title,date:e.date,yea:e.yea,why:e.why,src:e.src});
  return [...m.values()];})();
function basicEvidence(x){
  const pos=new Map([...(DATA.votes||[]),...(DATA.hvotes||[])].map(v=>[v.id,v.pos?.[x.id]])),ev={};
  for(const c of CODED){const p=pos.get(c.ref);if(p!=='Yea'&&p!=='Nay')continue;(ev[c.issue]||=[]).push({...c,pos:p,side:p==='Yea'?c.yea:c.yea==='A'?'B':'A'});}
  return ev;
}
// A basic profile has the full profiles' fields, so every tab draws the same design: empty (and marked not read yet)
// until the refresh's official records fill them in (hydrateBasic), never a made-up zero.
function basicShape(x){
  const none={super_pac:0,other:0,party:0,total:0},by=()=>({super_pac:0,other:0,party:0});
  return Object.assign(x,{camp:x.camp||{missing:true,pending:true,note:'Their campaign totals come from the FEC through the refresh; they show here once read.'},
    out:x.out||{start:null,end:null,multi:false,incomplete:[],for:{...none},against:{...none},parts:{S:by(),O:by(),OO:by(),SO:by(),X:by()},rivals:[],others:[],excludedPre:{n:0,amount:0},
      n:0,uncertain:0,cms:[],same:null,dupRemoved:{n:0,amount:0},possibleRepeat:0,pinned:0,unread:true},
    // (no reviewed PAC lines: basic marks it, so the FEC bulk files' totals are used where those lines would be)
    pac:x.pac||{basic:true,window:'2025–26',filings:[],rows:[],subtotal:0,retrieved:null,coverage:null,periodTotal:null,byCat:[],nPacs:0},
    funderPos:x.funderPos||[],assoc:x.assoc||{},notVoted:x.notVoted||{},stateLeg:x.stateLeg||[],cycleLabel:x.cycleLabel||'2025–26',cycleNote:x.cycleNote||'two-year period (2025–26)',
    cmteName:x.cmteName||'Their campaign committee'});
}
// (with their legal record when it was checked automatically and nothing found: public/legal-checks.js)
const BASIC=Object.fromEntries([...SENATE,...HOUSE,...ELECT].filter(x=>!byId[x.id]).map(x=>[x.id,applyLegalCheck(basicShape(Object.assign(markBasic(x),{evidence:basicEvidence(x)})),window.LEGAL_CHECKS)]));
// A basic profile's campaign in the full profiles' shape, from the refresh's campaign totals for them (the FEC's committee
// totals, its "campaign" record); null when they're not usable.
function refreshedCamp(s,k){
  if(!(k&&Number(k.receipts)>=0&&k.start&&k.end))return null;
  const n=v=>Number(v)||0,self=k.self!=null?n(k.self):n(k.candidate);
  return {receipts:k.receipts,indiv:k.individual??null,itemized:k.itemized??null,unitemized:k.unitemized??null,party:k.party??null,pac:k.pac??null,transfers:k.transfers??null,
    candidate:k.candidate??null,loans:k.loans??null,loansKnown:k.loans!=null,self,selfShare:k.receipts>0?self/k.receipts:0,
    other:Math.max(0,k.receipts-n(k.individual)-n(k.pac)-n(k.party)-n(k.transfers)-self),disbursements:k.disbursements??null,cash:k.cash??null,debts:k.debts??null,
    start:k.start,end:k.end,cmteId:k.committee,cmte:s.cmteName,src:k.source,missing:false,live:true,note:'Figures from the FEC\'s committee totals, read by the refresh.'};
}
// A basic profile's campaign totals and outside spending from the refresh's records (the FEC's committee totals, and its
// independent expenditures for and against them), in the shape the full profiles' research uses; read once a visit.
// true when something was filled in.
async function hydrateBasic(s){
  const [k,o]=await Promise.all([window.RecordLive.section(s.id,'campaign').catch(()=>null),window.RecordLive.section(s.id,'outside').catch(()=>null)]);
  const n=v=>Number(v)||0;let changed=false;
  const camp=refreshedCamp(s,k);
  if(camp){s.camp=camp;s.cycleLabel=`${fmtDate(k.start)} – ${fmtDate(k.end)}`;changed=true;}
  if(o&&Number.isFinite(Number(o.total))){
    const side=v=>({super_pac:0,other:n(v),party:0,total:n(v)});
    // (the refresh doesn't tell super PACs from other spenders, so it's all under "other")
    s.out={...s.out,start:o.start,end:o.through,for:side(o.support),against:side(o.oppose),parts:{...s.out.parts,S:{super_pac:0,other:n(o.support),party:0},O:{super_pac:0,other:n(o.oppose),party:0}},n:n(o.count),unread:false,live:true};changed=true;
  }
  return changed;
}
const BASIC_LIST=Object.values(BASIC);
// One ID per bill ("117-hr-1319"), so a vote and a sponsorship on the same bill count once.
const VOTE_BY_ID=new Map(DATA.votes.concat(DATA.hvotes).map(v=>[v.id,v]));
for(const s of ALL.concat(FEATURED))for(const ev of Object.values(s.evidence||{}))for(const e of ev){
  if(e.bill)continue;
  const v=VOTE_BY_ID.get(e.ref);if(v){e.bill=voteBill(v);continue;}
  const m=/:bill:(\d+)$/.exec(e.ref||''), b=m&&(s.bills||[])[+m[1]];if(b)e.bill=billKey(b.congress,b.num);
}
// Sponsorships and cosponsorships of the bills on the Legislation tab that count in Your match (public/bills.js).
for(const [id,list] of issueEvidence(DATA))for(const {issue,entry} of list){const s=byId[id];if(!s)continue;const ev=(s.evidence||={})[issue]||=[];if(!ev.some(e=>e.bill===entry.bill))ev.push(entry);}
// The reviewed grades come from public/scoring.js, shared with the monthly recalculation. Committee assignments
// (public/committees.json) and the sectors each committee oversees (public/committee-sectors.json) feed the Ethics
// committee-conflict check.
const COMMITTEES=window.COMMITTEES||{committees:{},people:{}}, COMMITTEE_SECTORS=window.COMMITTEE_SECTORS||{};
const SCORER=makeScorer(DATA,COMMITTEES,COMMITTEE_SECTORS,window.VOTE_PARTY,{statePvp:window.STATE_PVP});
const PVP_MARKS=SCORER.marks, PVP_BILLS=SCORER.bills, committeesOf=SCORER.committeesOf, fullCommittee=SCORER.fullCommittee, overseenSectors=SCORER.overseen;
const personPvp=SCORER.pvp, personTrading=SCORER.trading, personEthics=SCORER.ethics;
const icH=s=>s.ideoKind==='house'?'H':s.chamber;
// A candidate who won is a senator- or member-elect (Nov. 19, 2026: they were still called candidates).
const electLabel=c=>c==='S'?'Senator-elect':'House member-elect';
const wonSeat=s=>s.cand&&!s.senInc&&statusOf(s).has('new')?statusOf(s).chamber:null;
// Newly elected: a candidate who won, or a House member-elect's basic profile. Their label is yellow (.chip.elect).
const electOf=s=>wonSeat(s)||(s.elect?'H':null);
const chipCls=s=>electOf(s)?'chip ch elect':'chip ch';
const chipCh=s=>s.office?CH[s.chamber].member:s.senInc?'Senate':electOf(s)?electLabel(electOf(s)):s.cand?(s.openSeat?`${CH[s.chamber].name} candidate`:(s.chamber==='S'?'Senate challenger':'House challenger')):CH[s.chamber].name;
const CH={S:{name:'Senate',noun:'senator',nouns:'senators',votes:DATA.votes,member:'Senate'},H:{name:'House',noun:'representative',nouns:'representatives',votes:DATA.hvotes,member:'House'},P:{name:'Presidency',noun:'president',nouns:'presidents',votes:[],member:'President'}};
const fmt$=n=>{if(n==null)return'—';const a=Math.abs(n);if(a>=1e6)return'$'+(n/1e6).toFixed(a>=1e7?1:2)+'M';if(a>=1e3)return'$'+(n/1e3).toFixed(a>=1e5?0:1)+'K';return'$'+n.toFixed(0)};
const fmtFull=n=>n==null?'—':'$'+Math.round(n).toLocaleString('en-US');
const pct=(a,b)=>b?Math.round(a/b*1000)/10:0;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ASSESS={pending:['neutral','No related bill yet'],consistent:['good','Consistent'],contradiction:['crit','Direct contradiction'],partial:['warn','Partly consistent'],unclear:['neutral','Ambiguous or incomplete evidence'],changed:['serious','Changed position'],outcome:['neutral','Outcome check']};
const ICON={good:'✓',crit:'✕',warn:'◐',serious:'↻',neutral:'◇'};
const FOUND_IN={floor:'a floor speech',press:'a press release',bluesky:'a Bluesky post',threads:'a Threads post',youtube:'a YouTube video'};
const AICON={pending:'…',consistent:'✓',contradiction:'✕',partial:'◐',unclear:'?',changed:'↻',outcome:'◇'};
const posClass=p=>{p=(p||'').toLowerCase();if(p==='yea'||p==='guilty')return'yea';if(p==='nay'||p==='not guilty')return'nay';return'nv'};
const voteUrl=v=>v.roll!=null?`https://clerk.house.gov/Votes/${v.year}${v.roll}`:`https://www.senate.gov/legislative/LIS/roll_call_votes/vote${v.congress}${v.session}/vote_${v.congress}_${v.session}_${String(v.number).padStart(5,'0')}.htm`;
const partyName=p=>p==='R'?'Republican':p==='D'?'Democrat':'Independent';
const seatLabel=s=>s.chamber==='H'?s.district:s.state;
const REC_SHORT={senator:'Senator',member_of_congress:'House member',former_member_of_congress:'Ex-member of Congress',state_legislator:'State legislator',executive:'Executive office',none:'No elected office'};
const REC_LABEL={senator:'Sitting U.S. senator',member_of_congress:'Sitting U.S. House member',former_member_of_congress:'Former member of Congress',state_legislator:'State legislator',executive:'Executive / appointed office',none:'No prior elected office'};
const fmtDate=d=>{if(!d)return'—';const m=d.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return d;return new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})};
const cgUrl=s=>`https://www.congress.gov/member/${s.name.toLowerCase().replace(/-/g,' ').replace(/[^a-z ]/g,'').trim().split(/\s+/).filter(w=>w.length>1).join('-')}/${s.bioguide}`;
// (no FEC candidate ID on file, such as a newly appointed senator: the FEC's candidate search)
const fecCandUrl=id=>!id?'https://www.fec.gov/data/candidates/':id[0]==='P'?`https://www.fec.gov/data/candidate/${id}/`:`https://www.fec.gov/data/candidate/${id}/?cycle=2026&election_full=true`;
const fecCmteUrl=id=>`https://www.fec.gov/data/committee/${id}/?cycle=2026`;
const fecIeUrl=id=>`https://www.fec.gov/data/independent-expenditures/?data_type=processed&cycle=2026&candidate_id=${id}`;
let resizers=[];
window.addEventListener('resize',()=>{clearTimeout(window.__rz);window.__rz=setTimeout(()=>resizers.forEach(f=>f()),120)});

// ---------- ideology helpers ----------
function ideoText(s){
  const i=s.ideo;
  if(!i){
    if(s.ideoKind==='former_text'){const m=(s.ideoNote||'').match(/more (conservative|liberal) than \d+% of the \d+\w* (House|Senate)/i);const ph=m?m[0]:'scored by Voteview';return {head:'In Congress: '+ph,within:'',short:'Voteview: '+ph}}
    if(s.ideoKind==='state'&&s.stateIdeology)return {head:s.stateIdeology.text,within:'',short:s.stateIdeology.text};
    if(s.ideoKind==='former_noscore')return {head:'Former member of Congress',within:'',short:'Ideology score not retrieved'};
    if(hasStateLeg(s))return {head:'No comparable ideology score',within:'',short:(s.recordType==='state_legislator'||(s.stateLeg||[]).some(e=>/present/i.test(e))?'State legislator':'Former state legislator')+' (no comparable score)'};
    return {head:'No legislative voting record',within:'',short:'No legislative voting record'};
  }
  const ch=CH[icH(s)].name, grp=s.party==='R'?(ch+' Republicans'):(ch+' Democrats');
  const hi=Math.round((100-i.lo)*10)/10, phi=Math.round((100-i.plo)*10)/10;
  const head=s.party==='R'?`More conservative than ${i.lo}% of the ${ch}`:`More liberal than ${hi}% of the ${ch}`;
  let within;
  if(s.party==='R') within=i.plo>=50?`more conservative than ${i.plo}% of ${grp}`:(i.plo===0?`the most moderate of ${i.np+1} ${grp} scored`:`more moderate than ${phi}% of ${grp}`);
  else within=phi>=50?`more liberal than ${phi}% of ${grp}`:(phi===0?`the most moderate of ${i.np+1} ${grp} scored`:`more moderate than ${i.plo}% of ${grp}`);
  const short=s.party==='R'?`More conservative than ${Math.round(i.lo)}% of ${ch}`:`More liberal than ${Math.round(hi)}% of ${ch}`;
  return {head,within,short};
}
const hasStateLeg=s=>s.recordType==='state_legislator'||!!(s.stateLeg&&s.stateLeg.length);
function noIdeoBlock(s,{compact=false}={}){
  const t=ideoText(s);
  let body;
  if(s.ideoKind==='former_text') body=`<p style="margin:8px 0 0">${esc(s.short)} served in Congress (see offices held above). Voteview's own summary: <b>${esc((s.ideoNote||'').replace(/^.*?It says: /,'').replace(/^Voteview: /,''))}</b> <a href="${esc((s.ideoSrc||{}).u||'#')}" target="_blank" rel="noopener">Voteview ↗</a></p><p class="small muted" style="margin:6px 0 0">That comparison is with colleagues in that Congress, not today's, so it is not placed on the current-chamber chart used for sitting members.</p>`;
  else if(s.ideoKind==='state') body=`<p style="margin:8px 0 0">${esc(s.stateIdeology.text)} <a href="${esc(s.stateIdeology.src.u)}" target="_blank" rel="noopener">${esc(s.stateIdeology.src.t)} ↗</a></p><p class="small muted" style="margin:6px 0 0">A state-legislature ranking, not comparable with congressional DW-NOMINATE scores.</p>`;
  else if(s.ideoKind==='former_noscore') body=`<p style="margin:8px 0 0">${esc(s.short)} served in Congress, but Voteview's page did not show an ideology score or comparison for ${esc(s.short)} when this release was built, so no percentile is shown. ${esc(s.short)}'s congressional votes are listed below. ${s.ideoSrc?`<a href="${esc(s.ideoSrc.u)}" target="_blank" rel="noopener">Voteview record ↗</a>`:''}</p>`;
  else if(hasStateLeg(s)) body=`<p style="margin:8px 0 0">${esc(s.short)}'s legislative votes were cast in a state legislature, which has no published score comparable with congressional DW-NOMINATE. The record below lists ${s.recordType==='state_legislator'?esc(s.short)+"'s recorded votes and bills on major issues":'major official actions'+(s.recordType==='executive'?' in executive office':'')} instead.</p>`;
  else body=`<p style="margin:8px 0 0">${esc(s.short)} has not served in a legislature, so there is no roll-call record to score. The record below lists ${esc(s.short)}'s documented official actions and public commitments instead.</p>`;
  return `<div class="chart${compact?' cmp-dw':''}"><div class="kicker">Voting ideology</div><div class="big" style="margin-top:4px">${esc(t.head)}</div>${body}</div>`;
}
// compact: under the political compass on the Ideology tab (public/compass.js): no score line (the chart labels it),
// smaller type and a shorter source note, so it fits beside the position card.
function ideoBlock(s,id,{compact=false}={}){
  if(!s.ideo)return noIdeoBlock(s,{compact});
  const t=ideoText(s), i=s.ideo, C=icH(s);
  return `<div class="chart${compact?' cmp-dw':''}">
    <div class="ideo-head"><div><div class="kicker">Voting ideology · DW-NOMINATE</div><div class="big" style="margin-top:4px">${esc(t.head)}</div></div>
    ${compact?'':`<div class="mono muted">Score ${i.dim1>0?'+':''}${i.dim1.toFixed(3)} on a −1 (liberal) to +1 (conservative) scale</div>`}</div>
    <p class="small" style="margin:8px 0 0;color:var(--ink-2)">Within the party: ${esc(t.within)}.${i.unity!=null?` Party unity: votes with the ${s.party==='R'?'Republican':'Democratic'} majority on <b class="num">${i.unity}%</b> of party-line votes${i.partyVotes?` (${i.withParty} of ${i.partyVotes} in the 119th Congress)`:''}.`:''}</p>
    <div class="ideo" id="${id}" style="margin-top:10px"></div>
    <div class="legend"><span><i style="background:var(--dem)"></i>Democrats</span><span><i style="background:var(--rep)"></i>Republicans</span>${C==='S'?'<span><i style="background:var(--muted)"></i>Independents</span>':''}<span><i style="background:var(--ink);border-radius:50%"></i>${esc(s.short)}</span></div>
    <div class="sub" style="margin:8px 0 0">${s.ideoKind==='house'?esc(s.short)+' is a sitting House member, so the comparison is with the current House. ':''}${compact?`Each dot is one current ${CH[C].noun} (${i.n+1}). Voteview DW-NOMINATE, whole career. `:`Each dot is one current ${CH[C].noun} with at least 100 scored votes (${i.n+1} in all). Hover a dot for the name. Source: Voteview DW-NOMINATE first dimension, which scores a member's whole career of roll-call votes. `}<a href="https://voteview.com/person/${esc(i.icpsr)}" target="_blank" rel="noopener">Voteview record ↗</a></div>
  </div>`;
}
function drawIdeo(el,s){
  if(!el||!s.ideo)return;
  const C=icH(s), pts=DATA.pools[C];
  const W=Math.max(280,el.clientWidth), small=W<520;
  const diam=C==='S'?(small?7:10):(small?4.4:6);
  const mL=10,mR=10,x0=-1.0,x1=1.05;
  const X=v=>mL+(Math.max(x0,Math.min(x1,v))-x0)/(x1-x0)*(W-mL-mR);
  const nb=Math.floor((W-mL-mR)/diam);
  const bins={};
  const order=pts.map((p,i)=>i).sort((a,b)=>pts[a][0]-pts[b][0]);
  const pos=new Array(pts.length);
  let maxS=0;
  order.forEach(i=>{const b=Math.min(nb-1,Math.floor((X(pts[i][0])-mL)/diam));const k=bins[b]||0;bins[b]=k+1;pos[i]=[mL+(b+.5)*diam,k];if(k+1>maxS)maxS=k+1;});
  const top=34, plotH=maxS*diam, base=top+plotH, H=base+64;
  const meIdx=pts.findIndex(p=>(s.bioguide&&p[3]===s.bioguide)||p[2]===s.name);
  const med=code=>{const v=pts.filter(p=>p[1]===code).map(p=>p[0]).sort((a,b)=>a-b);return v.length?v[Math.floor(v.length/2)]:null};
  const dM=med('D'), rM=med('R');
  let g='';
  pts.forEach((p,i)=>{if(i===meIdx)return;const [cx,k]=pos[i];g+=`<circle class="${p[1]==='R'?'r':p[1]==='D'?'d':'i'}" cx="${cx.toFixed(1)}" cy="${(base-(k+.5)*diam).toFixed(1)}" r="${(diam/2-.6).toFixed(2)}" data-i="${i}"></circle>`;});
  const mx=X(s.ideo.dim1);
  let me='';
  if(meIdx>=0){const [cx,k]=pos[meIdx];const cy=base-(k+.5)*diam;
    me=`<line class="guide" x1="${cx}" x2="${cx}" y1="${top-8}" y2="${cy-diam/2-2}"></line><circle class="me ${s.party==='R'?'r':'d'}" cx="${cx}" cy="${cy}" r="${Math.max(4.5,diam/2+1.5)}" data-i="${meIdx}"></circle>`;
    const anchor=cx<W*.18?'start':cx>W*.82?'end':'middle';
    me+=`<text class="me-lab" x="${cx}" y="${top-14}" text-anchor="${anchor}">${esc(s.short)} ${s.ideo.dim1>0?'+':''}${s.ideo.dim1.toFixed(2)}</text>`;}
  let ax=`<line class="axis" x1="${mL}" x2="${W-mR}" y1="${base+2}" y2="${base+2}"></line>`;
  [-1,-.5,0,.5,1].forEach(v=>{ax+=`<line class="axis" x1="${X(v)}" x2="${X(v)}" y1="${base+2}" y2="${base+7}"></line><text class="tick" x="${X(v)}" y="${base+19}" text-anchor="${v===-1?'start':v===1?'end':'middle'}">${v>0?'+':''}${v}</text>`;});
  const medMark=(v,lab,cls)=>v==null?'':`<path d="M${X(v)-5},${base+33} L${X(v)+5},${base+33} L${X(v)},${base+26} Z" class="${cls}" style="fill:var(${cls==='d'?'--dem':'--rep'})"></path><text class="med" x="${X(v)}" y="${base+46}" text-anchor="middle">${lab} ${v>0?'+':''}${v.toFixed(2)}</text>`;
  ax+=medMark(dM,small?'D median':'Democratic median','d')+medMark(rM,small?'R median':'Republican median','r');
  ax+=`<text class="cap" x="${mL}" y="${base+62}">← More liberal</text><text class="cap" x="${W-mR}" y="${base+62}" text-anchor="end">More conservative →</text>`;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(s.name)}'s DW-NOMINATE score ${s.ideo.dim1.toFixed(3)} among ${pts.length} ${CH[C].nouns}; ${esc(ideoText(s).head)}">${g}${ax}${me}</svg>`;
  const svg=el.querySelector('svg');
  svg.addEventListener('mousemove',e=>{const c=e.target.closest('circle[data-i]');if(!c){tip.classList.remove('show');return}const p=pts[+c.dataset.i];tip.textContent=`${p[2]} (${p[1]}) · ${p[0]>0?'+':''}${p[0].toFixed(3)}`;tip.classList.add('show');tip.style.left=Math.min(e.clientX+12,window.innerWidth-270)+'px';tip.style.top=(e.clientY+14)+'px';});
  svg.addEventListener('mouseleave',()=>tip.classList.remove('show'));
}
function mountIdeo(id,s){const f=()=>drawIdeo(document.getElementById(id),s);f();resizers.push(f);}

// ---------- funding (stage 3): campaign funds and outside spending are never added together ----------
const IE=DATA.ie, CLS=['super_pac','other','party'];
const CLSN={super_pac:'Super PACs',other:'Other outside groups',party:'Party committees'};
const CLS1={super_pac:'super PAC',other:'other outside group',party:'party committee'};
const CLSL={super_pac:'super PACs',other:'other outside groups',party:'party committees'};
const CLSV={super_pac:'--s2',other:'--s3',party:'--s4'};
const GLOSS={
  ie:'Independent expenditure: ads, mail or canvassing that support or oppose a candidate, paid for by a group that may not coordinate with the campaign. It is not money the campaign raised or controls.',
  superpac:'Super PAC: a committee that can raise unlimited sums and spend them independently. It cannot give money to a campaign directly.',
  receipts:'Campaign funds raised: everything the candidate\'s own campaign committee reported taking in (FEC "total receipts"): contributions, transfers, loans and other receipts.',
  pac:'PAC contribution: a check from a political action committee to the campaign, capped at $5,000 per election. It is part of campaign funds.',
  transfers:'Transfers: money passed on from joint fundraising committees, mostly individual contributions raised together with party committees.',
  earmarked:'Earmarked contribution: an individual\'s donation that a PAC collects and forwards. The FEC counts it as an individual contribution to the campaign.',
  party:'Party committees can make independent expenditures too. They are reported separately from the party\'s direct contributions.',
  coverage:'Coverage: the share of the PAC money a report lists that could be read row by row for this release.'
};
const term=(k,t)=>`<span class="term" tabindex="0" data-tip="${esc(GLOSS[k])}">${t}</span>`;
const period=(a,b)=>`${fmtDate(a)} – ${fmtDate(b)}`;
const shortPer=(b)=>'through '+fmtDate(b);
const cmOf=i=>IE.cm[i];
// An organization's name with its one-line description (public/orgs.js) shown on hover, tap or focus; inner replaces the
// plain name, for a name that is also a link.
const orgTip=(name,kind,inner)=>tipSpan((n,k)=>ORGS.about(n,k,true),name,kind,inner);
const ORGS=window.ORGS=makeOrgs(DATA,()=>({groupLean:window.GROUP_LEAN,pacLean:window.PAC_LEAN,ratings:window.GROUP_RATINGS}));
const mmFor=s=>({bundled:DATA.bundled?.people?.[s.id],groups:{...Object.fromEntries((DATA.groupPos||[]).map(g=>[g.key,g.org])),...(DATA.bundled?.names||{})},categories:DATA.categories||{},pacNames:DATA.pacNames||[],pacType:i=>pacTypeOf(DATA,i),about:(n,k)=>ORGS.about(n,k,true)});
const orgName=(name,about,inner,group)=>{const g=group?` data-group="${esc(group)}"`:'';return about?`<span class="org"${g} data-tip="${esc(`${name}: ${about}`)}">${inner??esc(name)}</span>`:g?`<span${g}>${inner??esc(name)}</span>`:(inner??esc(name));};
const candName=id=>IE.cands[id]||id;
// A "Provisional" label that explains itself (Dec. 9, 2026): the reason shows on hover, keyboard focus and tap (see provTips).
const provQ=(label,explain,{tag='span',cls=''}={})=>explain?`<${tag} class="prov-q${cls?' '+cls:''}" tabindex="0" role="button" aria-label="${esc(explain)}" data-prov="${esc(explain)}">${label}</${tag}>`:`<${tag}${cls?` class="${cls}"`:''}>${label}</${tag}>`;
const flag=(t,why)=>`<span class="flag" ${why?`data-tip="${esc(why)}" tabindex="0"`:''}>${t}</span>`;
// A profile's 2026 race: the profiled race they ran in, or the results-only race whose nominee names their profile.
function raceOf(s){return DATA.races.find(r=>r.keys.includes(s.id))||DATA.liteRaces.find(r=>r.nominees.some(n=>n.profile===s.id))||ELECT_RACES.find(r=>r.nominees.some(n=>n.profile===s.id))}
// Their key in that race: their profile ID in a profiled race; in a results-only race, the key the race knows them by.
const raceKey=(r,s)=>r&&!r.keys?nomineeKey(r.nominees.find(n=>n.profile===s.id)||{})||s.id:s.id;
// Who a key in a race is: their full or basic profile (a House nominee's basic profile found by their Bioguide ID), or
// the nominee as a results-only race lists them.
// A race's candidate: their profile, or for someone taken off the site (data/removed.json: they lost in 2026) the short
// record their race keeps (r.gone: name, party, FEC ID), shown in results without a profile link.
function racePerson(r,k){
  if(r?.keys)return byId[k]||(r.gone?.[k]?{id:k,...r.gone[k],gone:true}:null);
  const n=r?.nominees?.find(x=>nomineeKey(x)===k);if(!n)return byId[k]||BASIC[k]||null;
  const p=byId[n.profile]||BASIC[k]||(n.bioguide?BASIC_LIST.find(x=>x.bioguide===n.bioguide):null);
  return p?{...p,fecCand:p.fecCand||n.fecCand||null}:{id:k,name:n.name,short:String(n.name||'').split(/\s+/).pop(),party:n.party,fecCand:n.fecCand||null};
}
function rivalsOf(s){const r=raceOf(s);if(!r)return [];const me=raceKey(r,s);return (r.keys||r.nominees.map(nomineeKey)).filter(k=>k!==me).map(k=>racePerson(r,k)).filter(Boolean)}
// ---------- November 3, 2026 results (public/results.js) ----------
const resultChip=o=>o?`<span class="chip ${OUTCOME[o].cls}">${OUTCOME[o].label}</span>`:'';
const decidedChip=o=>o==='pending'?'':resultChip(o);
const resultSrc=x=>x&&x.u?`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)} ↗</a>`:'';
const RESULTS_ASOF=()=>DATA.election?`unofficial results as of ${fmtDate(DATA.election.asof)}`:'';
// Their 2026 line ("Seeking a 6th term") in the past tense once their race is decided.
const termNow=s=>{const r=raceOf(s);return termAfter(s.term,r?outcomeOf(r,raceKey(r,s)):null)};
// One profiled person's result: their outcome, and a line saying how the race was decided and what it means for the seat.
function personResult(s){
  const race=raceOf(s),r=raceResult(race);if(!r)return null;
  const key=raceKey(race,s),o=outcomeOf(race,key),w=r.winner&&racePerson(race,r.winner);
  const incumbent=race.keys?race.inc===s.id:!!race.nominees.find(n=>nomineeKey(n)===key)?.incumbent;
  const to=o==='lost'?`to ${w?w.name:'another candidate'}`:'';
  const line=parts=>parts.filter(Boolean).map(x=>x.replace(/\.$/,'')).join('. ')+'.';
  const rest=[r.how||(r.decided?'Race called':''),seatNote(race,key,{incumbent,winner:w&&w.name})];
  // text: the whole sentence ("Lost to Jon Ossoff. Called by …"); after: what follows the Won, Lost or Not called yet label.
  return {o,src:r.src,text:line([OUTCOME[o].label+(to?' '+to:''),...rest]),after:line([to,...rest])};
}
function campFlags(s){
  const c=s.camp, f=[];
  if(c.missing)return [flag('No FEC report yet',c.note)];
  if(c.selfShare>20)f.push(flag(`${c.selfShare}% self-funded`,`Candidate loans and contributions: ${fmtFull(c.self)} of ${fmtFull(c.receipts)} in receipts.`));
  return f;
}
function outFlags(s){
  const o=s.out, f=[];
  if(o.incomplete.length)f.push(flag('Incomplete data',o.incomplete.join(' ')));
  if(o.multi)f.push(flag('Three-way race','Spending against one candidate cannot be credited to a single rival, so only spending aimed at this candidate is summarized.'));
  return f;
}
// headline numbers ---------------------------------------------------------
function campLine(s){return s.camp.missing?'<span class="muted">not yet reported</span>':`${fmt$(s.camp.receipts)} <span class="small muted">${shortPer(s.camp.end)}</span>`}
const forLabel=s=>s.out.multi?'Supporting '+s.short:'For '+s.short;
const agLabel=s=>s.out.multi?'Opposing '+s.short:'Against '+s.short;
function fundingPanels(s){
  const c=s.camp,o=s.out;
  const comp=c.missing?'':`<ul class="kvl">
      <li><span>From individuals</span><b>${fmt$(c.indiv)}</b></li>
      <li><span>${term('pac','From PACs')}</span><b>${fmt$(c.pac)}</b></li>
      <li><span>${term('transfers','Transfers from joint fundraising')}</span><b>${fmt$(c.transfers)}</b></li>
      <li><span>From party committees</span><b>${fmt$(c.party)}</b></li>
      ${c.self?`<li><span>Candidate's own loans and contributions</span><b>${fmt$(c.self)}</b></li>`:''}
      <li><span>Other receipts</span><b>${fmt$(Math.max(0,c.other))}</b></li>
    </ul>`;
  const byCls=(x)=>CLS.filter(k=>x[k]).map(k=>`<li><span><i class="sw" style="background:var(${CLSV[k]})"></i>${CLSN[k]}</span><b>${fmt$(x[k])}</b></li>`).join('')||'<li><span class="muted">None reported</span></li>';
  return `<div class="fpanels">
    <section class="fpanel camp">
      <div class="kicker">${term('receipts','Campaign funds raised')}</div>
      <div class="fbig">${c.missing?'—':fmt$(c.receipts)}</div>
      <div class="fper">${c.missing?'No FEC financial report filed yet':`${period(c.start,c.end)} · FEC committee summary`}</div>
      <div class="row" style="margin-top:6px">${campFlags(s).join('')}</div>
      ${c.missing?`<p class="small" style="margin-top:8px">${esc(c.note)}</p>`:comp}
      ${c.missing?'':`<p class="small muted" style="margin:8px 0 0">Cash on hand ${fmt$(c.cash)} on ${fmtDate(c.end)}${c.debts?` · debts ${fmt$(c.debts)}`:''}${c.src?` · <a href="${esc(c.src)}" target="_blank" rel="noopener">FEC ↗</a>`:''}</p>`}
    </section>
    <section class="fpanel out">
      <div class="kicker">Outside spending · ${term('ie','independent expenditures')}</div>
      <div class="fsplit">
        <div><div class="fl">${esc(forLabel(s))}</div><div class="fbig">${fmt$(o.for.total)}</div><ul class="kvl">${byCls(o.for)}</ul></div>
        <div><div class="fl">${esc(agLabel(s))}</div><div class="fbig">${fmt$(o.against.total)}</div><ul class="kvl">${byCls(o.against)}</ul></div>
      </div>
      <div class="fper">${period(o.start,o.end)} · general election only · <b>not money raised by the campaign</b></div>
      <div class="row" style="margin-top:6px">${outFlags(s).join('')}</div>
      ${o.multi?'':`<p class="small muted" style="margin:8px 0 0"><b>"For":</b> spending supporting ${esc(s.short)} or opposing ${esc(rivalsOf(s).map(x=>x.short).join(' or ')||'the opponent')}. <b>"Against":</b> the reverse.</p>`}
    </section>
  </div>`;
}
// same-scale bars (not summed) ------------------------------------------------
function hbar(parts,max,label){
  const tot=parts.reduce((a,p)=>a+Math.max(0,p[0]),0);
  if(!(tot>0))return '<div class="trk"></div>';
  return `<div class="trk"><div class="stk" style="width:${Math.max(.4,tot/max*100)}%">${parts.filter(p=>p[0]>0).map(([v,col,t])=>`<i style="flex:${v};background:var(${col})" data-tip="${esc(label)} · ${esc(t)}: ${fmtFull(v)}"></i>`).join('')}</div></div>`;
}
function scaleChart(s,compact){
  const c=s.camp,o=s.out;
  const rows=[
    ['Campaign funds raised',c.missing?'No FEC report yet':period(c.start,c.end),c.missing?null:[[c.receipts,'--s1','Campaign funds raised']],c.missing?null:c.receipts],
    ['Outside spending '+(o.multi?'supporting ':'for ')+s.short,period(o.start,o.end),CLS.map(k=>[o.for[k],CLSV[k],CLSN[k]]),o.for.total],
    ['Outside spending '+(o.multi?'opposing ':'against ')+s.short,period(o.start,o.end),CLS.map(k=>[o.against[k],CLSV[k],CLSN[k]]),o.against.total]];
  const max=Math.max(1,...rows.map(r=>r[3]||0));
  const leg=`<div class="legend" style="margin:0 0 10px"><span><i style="background:var(--s1)"></i>Campaign funds</span>${CLS.map(k=>`<span><i style="background:var(${CLSV[k]})"></i>${CLSN[k]} (outside)</span>`).join('')}</div>`;
  const body=rows.map(([l,p,parts,v])=>`<div class="r"><div class="lab"><b>${esc(l)}</b><small>${esc(p)}</small></div>${parts?hbar(parts,max,l):'<div class="trk"><div class="nm">not yet reported</div></div>'}<div class="val">${v==null?'—':fmt$(v)}</div></div>`).join('');
  const table=`<details class="tv"><summary>Show as a table</summary><div class="tablewrap"><table><thead><tr><th>Measure</th><th>Period</th><th class="r">Amount</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r[0])}</td><td class="small">${esc(r[1])}</td><td class="r">${r[3]==null?'—':fmtFull(r[3])}</td></tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="chart"><h3>On the same scale</h3><div class="sub">Three separate amounts on one scale, so you can compare their sizes. <b>Not added together:</b> they cover different dates, and outside spending never passes through the campaign. Hover a bar for exact amounts.</div>${leg}<div class="hb ch">${body}</div>${compact?'':table}</div>`;
}
function combinedBlock(s){
  const c=s.camp,o=s.out,sm=o.same;
  if(c.missing)return `<div class="chart"><h3>Campaign funds + outside spending</h3><p class="small muted" style="margin:0"><b>Not available:</b> ${esc(s.short)}'s campaign has not filed an FEC financial report yet.</p></div>`;
  if(o.multi||!sm)return `<div class="chart"><h3>Campaign funds + outside spending</h3><p class="small muted" style="margin:0"><b>Not computed:</b> in a three-way race, spending against one candidate can't be credited to a single rival.</p></div>`;
  return `<div class="chart"><h3>Campaign funds + outside spending for ${esc(s.short)}, same period</h3>
    <div class="sub"><b>Same dates:</b> ${period(c.start,sm.end)}. A combined figure is shown only when both parts cover the same dates.</div>
    <div class="eq"><div><b>${fmtFull(sm.receipts)}</b><span>campaign funds raised</span></div><div class="op">+</div><div><b>${fmtFull(sm.for)}</b><span>outside spending for ${esc(s.short)}, same dates</span></div><div class="op">=</div><div><b>${fmtFull(sm.receipts+sm.for)}</b><span>campaign funds + outside spending</span></div></div>
    <ul class="list small" style="margin-top:10px">
      <li><b>Left out because the dates don't match yet:</b> ${fmtFull(sm.after)} in outside spending for ${esc(s.short)} after ${fmtDate(sm.end)}. Campaign reports for that period are due Oct. 15, 2026.</li>
      <li><b>Left out by design:</b> outside spending against ${esc(s.short)} (${fmtFull(o.against.total)}). Also party coordinated spending, which is reported separately.</li>
      <li><b>No double counting:</b> PAC and party contributions are already in campaign funds, so they are not added again. Outside groups pay for independent expenditures, which never pass through the campaign. The FEC counts earmarked donations routed through PACs as individual contributions, so they are already in campaign funds.</li>
    </ul></div>`;
}
function shareBlock(s){
  return `<div class="note"><b>Super PAC share: withdrawn for now.</b>${points([['Why','An earlier version divided super PAC spending through Sept. 30, 2026 by campaign receipts through mid-2026. Those are two different periods.'],['When it returns','Once the campaigns\' Q3 reports (due Oct. 15) are in, so both parts cover Jan. 1, 2025 – Sept. 30, 2026.'],['Formula','<span class="mono">super PAC spending for the candidate ÷ (campaign funds raised + all outside spending for the candidate)</span>, from FEC filings.'],['Covers','General-election spending only. Primary spending is not in the data used here.'],['Use instead','The raw figures above. They are the reliable numbers.']],'small')}</div>`;
}
// outside-spending inspector ---------------------------------------------------
function ieRole(s,r){
  const me=s.fecCand, riv=rivalsOf(s).map(x=>x.fecCand);
  if(r[2]===me)return r[3]==='S'?'for':'against';
  if(riv.includes(r[2]))return s.out.multi?'rival':(r[3]==='O'?'for':'against');
  return 'other';
}
const ROLE_N={for:'For',against:'Against',rival:'Aimed at a rival',other:'Other candidate'};
function ieCommitteeTable(s){
  const o=s.out, multi=o.multi, hasO=o.others.length;
  if(!o.cms.length)return `<p class="small muted">No general-election independent expenditures were reported in this race through ${fmtDate(o.end)}.</p>`;
  const head=`<tr><th>Committee</th><th class="r">${esc(forLabel(s))}</th><th class="r">${esc(agLabel(s))}</th>${multi?'<th class="r">Aimed at rivals</th>':''}${hasO?'<th class="r">Other candidates</th>':''}<th class="r">Items</th><th>Dates</th></tr>`;
  const body=o.cms.map(([ci,f,a,rv,ot,n,d0,d1])=>{const m=cmOf(ci);return `<tr><td>${orgName(m[1],ORGS.spender(m),`<a href="https://www.fec.gov/data/committee/${m[0]}/?cycle=2026" target="_blank" rel="noopener">${esc(m[1])}</a>`)}<div><span class="tag">${CLS1[m[2]]||m[2]}</span>${m[5]===1?'<span class="tag">only this race</span>':`<span class="tag">${m[5]} races</span>`}</div>${m[3]?`<div class="small" style="color:var(--ink-2);margin-top:4px">${esc(m[3])}${m[4]?` <a href="${esc(m[4])}" target="_blank" rel="noopener">source ↗</a>`:''}</div>`:''}</td>
    <td class="r">${f?fmtFull(f):'—'}</td><td class="r">${a?fmtFull(a):'—'}</td>${multi?`<td class="r">${rv?fmtFull(rv):'—'}</td>`:''}${hasO?`<td class="r">${ot?fmtFull(ot):'—'}</td>`:''}<td class="r">${n}</td><td class="mono small" style="white-space:nowrap">${d0===d1?fmtDate(d0):fmtDate(d0)+' –<br>'+fmtDate(d1)}</td></tr>`}).join('');
  return `<div class="tablewrap"><table>${'<thead>'+head+'</thead>'}<tbody>${body}</tbody></table></div>`;
}
function rowFlags(r){
  const f=r[7]||'', out=[];
  if(f.includes('d'))out.push(flag('Possible repeat','Same committee, candidate, amount, date and description as an item in an earlier filing, but listed as a separate transaction. It may be the same spending reported twice. It is kept because the filings list it separately.'));
  if(f.includes('p'))out.push(flag('Date capped',`Filed ${fmtDate(r[8])} with a date of Sept. 30 or later. The data set shows such dates as its Sept. 30 cut-off.`));
  if(f.includes('u'))out.push(flag('Designation uncertain','The filing does not clearly mark this as general-election spending.'));
  return out.length?`<div class="row" style="margin-top:4px;gap:4px">${out.join('')}</div>`:'';
}
function ieItems(s,host){
  const rows=(IE.rows[s.race]||[]).map(r=>({r,role:ieRole(s,r)}));
  if(!rows.length){host.innerHTML='';return}
  const roles=['for','against'].concat(s.out.multi?['rival']:[]).concat(rows.some(x=>x.role==='other')?['other']:[]);
  const cms=[...new Set(rows.map(x=>x.r[1]))].sort((a,b)=>cmOf(a)[1].localeCompare(cmOf(b)[1]));
  let st={role:'',cm:'',n:50,sort:'date'};
  host.innerHTML=`<div class="filters" id="ief"><button class="active" data-r="">All</button>${roles.map(k=>`<button data-r="${k}">${k==='for'?esc(forLabel(s)):k==='against'?esc(agLabel(s)):ROLE_N[k]}</button>`).join('')}</div>
    <div class="toolbar" style="margin:0 0 10px"><label class="small muted">Committee <select id="iec"><option value="">All committees</option>${cms.map(i=>`<option value="${i}">${esc(cmOf(i)[1])}</option>`).join('')}</select></label>
    <label class="small muted">Sort <select id="ies"><option value="date">Newest first</option><option value="amt">Largest first</option></select></label></div>
    <p class="small" id="iesum" style="margin:0 0 8px"></p>
    <div class="tablewrap"><table><thead><tr><th>Date</th><th>Committee</th><th>Aimed at</th><th>Description (as filed)</th><th class="r">Amount</th><th>Filing</th></tr></thead><tbody id="ietb"></tbody></table></div>
    <div id="iemore" style="margin-top:8px"></div>`;
  const draw=()=>{
    let L=rows.filter(x=>(!st.role||x.role===st.role)&&(st.cm===''||x.r[1]===+st.cm));
    L=L.slice().sort(st.sort==='amt'?(a,b)=>b.r[4]-a.r[4]:(a,b)=>b.r[0].localeCompare(a.r[0])||b.r[4]-a.r[4]);
    const tot=L.reduce((a,x)=>a+x.r[4],0);
    host.querySelector('#iesum').innerHTML=`<b class="num">${L.length.toLocaleString()}</b> items · <b class="num">${fmtFull(tot)}</b>${L.some(x=>x.r[4]<0)?' · negative amounts are corrections filed by the committee':''}`;
    host.querySelector('#ietb').innerHTML=L.slice(0,st.n).map(({r,role})=>{const m=cmOf(r[1]);return `<tr><td class="mono" style="white-space:nowrap">${fmtDate(r[0])}</td><td>${orgName(m[1],ORGS.spender(m))}<div class="small muted">${CLS1[m[2]]||''}</div></td><td><span class="chip ${role==='for'?'dfor':role==='against'?'dag':'ghost'}">${r[3]==='S'?'Supports':'Opposes'} ${esc(candName(r[2]))}</span>${rowFlags(r)}</td><td class="small">${esc(IE.purp[r[5]]||'—')}</td><td class="r">${fmtFull(r[4])}</td><td class="small"><a href="https://docquery.fec.gov/cgi-bin/forms/${m[0]}/${esc(r[6])}/" target="_blank" rel="noopener">${esc(r[6])} ↗</a></td></tr>`}).join('')||'<tr><td colspan="6" class="muted">No items match.</td></tr>';
    hoverTips(host.querySelector('#ietb'));
    host.querySelector('#iemore').innerHTML=L.length>st.n?`<button class="more" id="iemb">Show ${Math.min(50,L.length-st.n)} more of ${(L.length-st.n).toLocaleString()} remaining</button>`:'';
    const b=host.querySelector('#iemb');if(b)b.addEventListener('click',()=>{st.n+=50;draw();});
  };
  host.querySelector('#ief').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;host.querySelector('#ief .active').classList.remove('active');b.classList.add('active');st.role=b.dataset.r;st.n=50;draw();});
  host.querySelector('#iec').addEventListener('change',e=>{st.cm=e.target.value;st.n=50;draw();});
  host.querySelector('#ies').addEventListener('change',e=>{st.sort=e.target.value;draw();});
  draw();
}
// PAC contributions inspector -------------------------------------------------
function pacCoverage(s){
  const p=s.pac,c=s.camp;
  if(!p.filings.length)return `<div class="note">${c.missing?'No FEC reports have been filed yet, so there are no itemized PAC contributions to show.':`No PAC contribution rows were itemized for ${esc(s.short)}${c.pac?` (the FEC summary shows ${fmtFull(c.pac)} from PACs and other committees in 2025–26)`:''}.`}</div>`;
  const notIt=(c.pac||0)-p.subtotal;
  const over=p.filings.filter(f=>f.over);
  return `<div style="margin:0 0 8px">${points([['Reports read',`${p.filings.length}, covering ${esc(p.window)}.`],p.subtotal>0?['Rows add to',`<span class="num">${fmtFull(p.retrieved)}</span>, of <span class="num">${fmtFull(p.subtotal)}</span> in PAC contributions listed in those reports (${term('coverage',`${p.coverage}% coverage`)}).`]:['PAC contributions','None listed in those reports.'],!c.missing&&c.pac!=null&&['FEC summary',`<span class="num">${fmtFull(c.pac)}</span> from PACs and other committees, ${period(c.start,c.end)}.${notIt>500?` <span class="num">${fmtFull(notIt)}</span> of it is in reports not itemized here.`:''}`]],'small')}</div>
  ${p.coverage!=null&&p.coverage<95?`<div class="row" style="margin-bottom:8px">${flag('Incomplete rows',`Only ${p.coverage}% of the PAC money in these reports could be read row by row. The missing rows are not shown or guessed.`)}</div>`:''}
  ${over.length?`<div class="note" style="margin-bottom:8px"><b>Check needed:</b> ${over.map(f=>`the ${esc(f.report)} transcription adds to ${fmtFull(f.retrieved-f.subtotal)} more than the report's own subtotal`).join('; ')}, so a row may be duplicated. Compare with the linked report before relying on individual rows.</div>`:''}
  ${p.gap?`<p class="small muted" style="margin:0 0 8px">${esc(p.gap)}</p>`:''}`;
}
function pacSectors(s){
  const p=s.pac;if(!p.byCat.length)return '';
  const tiles=pacSectorTiles(s),sum=k=>tiles.filter(x=>x.align===k).reduce((n,x)=>n+x.value,0);
  return `<div class="chart"><h3>Itemized PAC contributions by sector</h3><div class="sub">${points([['Tile size',`The amount from each sector: ${fmtFull(p.retrieved)} from ${p.nPacs} committees (${esc(p.window)}).`],['Sectors','Assigned by this app from each committee\'s name and sponsor, not by the FEC. Committees that can\'t be identified are left unclassified, not guessed.']],'small')}</div>
    <div class="cx-plot" id="pac-tm"></div>${legend([['var(--s1)',`People-aligned ${fmt$(sum('people'))}`],['var(--s5)',`Profit-aligned ${fmt$(sum('profit'))}`],['var(--cx-other)',`Other ${fmt$(sum('other'))}`]])}
    ${tableView(['Sector','Amount','Share','Alignment'],tiles.map(x=>[esc(x.label),fmtFull(x.value),pct(x.value,p.retrieved)+'%',x.alignLabel]))}</div>`;
}
// The same itemized PAC money by the type the FEC records for each committee (public/pac-types.js), once
// scripts/build-pac-types.mjs has looked them up.
function pacKinds(s){
  const p=s.pac;if(!p.rows.length||!DATA.pacIds)return '';
  const k=pacKindTotals(DATA,p.rows),max=Math.max(1,...k.map(x=>x.total)),known=k.filter(x=>x.kind!=='unknown').reduce((t,x)=>t+x.total,0);
  return `<div class="chart"><h3>Itemized PAC contributions by FEC type</h3><div class="sub">${points([['Type','From each committee\'s own FEC registration: who sponsors it (a company, union, trade or membership group), or that it is a leadership, party or candidate committee. Not assigned by this app.'],
      ['Matched',`${pct(known,p.retrieved)}% of the ${fmtFull(p.retrieved)}, by each committee's FEC ID (looked up ${esc(fmtDate(DATA.pacTypesAsOf))}).`],['Not graded','Shown only; no grade uses it.']],'small')}</div>
    <div class="cx-rows">${k.map(x=>`<div class="cx-row"><div class="cx-who">${esc(x.label)}</div><div class="cx-track"><i class="cx-bar" style="width:${Math.max(1,x.total/max*100)}%;background:${x.kind==='unknown'?'var(--cx-other)':'var(--s1)'}" data-tip="${esc(`${x.label}: ${fmtFull(x.total)}, ${x.n} contribution${x.n===1?'':'s'}`)}"></i></div><div class="cx-val"><b>${pct(x.total,p.retrieved)}%</b> <span class="muted">${fmt$(x.total)}</span></div></div>`).join('')}</div>
    ${tableView(['FEC type','Amount','Share','Contributions'],k.map(x=>[esc(x.label),fmtFull(x.total),pct(x.total,p.retrieved)+'%',String(x.n)]))}</div>`;
}
const pacSectorTiles=s=>s.pac.byCat.map(([k,v])=>{const align=categoryAlign(k);return {label:DATA.categories[k]||k,value:v,align,alignLabel:ALIGN_LABEL[align],about:`${pct(v,s.pac.retrieved)}% of the itemized PAC money`};});
// "PACs by kind" (public/money-map.js): lay the boxes out to the tree map's width (squarified, as the site's other tree
// maps), show a box's name only where it fits whole, and let a tap on a box open its PACs in the tab under the tree map.
function layoutPacKinds(el){
  const tiles=[...el.querySelectorAll('.pk-tile')],W=el.clientWidth;if(!tiles.length||!W)return;
  const H=Math.round(Math.min(340,Math.max(220,W*.62)));el.style.height=H+'px';
  for(const r of squarify(tiles.map(t=>({t,value:Number(t.dataset.a)||0})).filter(x=>x.value>0),0,0,W,H)){
    Object.assign(r.t.style,{left:`${r.x+1}px`,top:`${r.y+1}px`,width:`${Math.max(0,r.w-2)}px`,height:`${Math.max(0,r.h-2)}px`});
    // A box too small for its padding gets none, so it stays inside its space.
    r.t.classList.toggle('pk-tiny',r.w<30||r.h<26);
    r.t.classList.remove('pk-bare');if(r.t.scrollWidth>r.t.clientWidth+1||r.t.scrollHeight>r.t.clientHeight+1)r.t.classList.add('pk-bare');
  }
}
function mountPacKinds(root){
  for(const el of root.querySelectorAll('.pk-tm:not([data-mounted])')){
    el.dataset.mounted='1';const panel=el.closest('.mm-pk'),list=panel?.querySelector('.pk-list');
    const pick=(k,open)=>{if(!list)return;let shown=null;
      for(const b of list.querySelectorAll('.pk-kind')){const on=b.dataset.k===k;b.hidden=!on;if(on)shown=b;}
      if(!shown)return;list.querySelector('.pk-sum-label').textContent=shown.dataset.label;list.querySelector('.pk-sum-meta').textContent=`· ${shown.dataset.meta}`;
      for(const t of el.querySelectorAll('.pk-tile')){const on=t.dataset.k===k;t.classList.toggle('sel',on);t.setAttribute('aria-pressed',String(on));}
      if(open)list.open=true;};
    el.addEventListener('click',e=>{const t=e.target.closest('.pk-tile');if(t)pick(t.dataset.k,true);});
    pick(el.querySelector('.pk-tile')?.dataset.k,false);
    const f=()=>layoutPacKinds(el);f();resizers.push(f);
  }
}
function mountPacSectors(s){if(!s.pac?.byCat?.length)return;const tiles=pacSectorTiles(s),f=()=>drawTreemap(document.getElementById('pac-tm'),tiles);f();resizers.push(f);}
function pacTable(s,host){
  const p=s.pac;if(!p.rows.length){host.innerHTML='';return}
  let st={q:'',k:'amt',dir:-1,n:50};
  host.innerHTML=`<div class="toolbar" style="margin:0 0 10px"><div class="search" style="margin:0"><input id="pq" type="search" placeholder="Filter by committee, sector or FEC type" aria-label="Filter PAC contributions"></div></div>
    <p class="small" id="psum" style="margin:0 0 8px"></p>
    <div class="tablewrap"><table id="pt"><thead><tr><th><button data-k="name">Contributor (as filed)</button></th><th><button data-k="cat">Sector (assigned)</button></th><th><button data-k="type">FEC type</button></th><th><button data-k="rep">Report and period</button></th><th class="r"><button data-k="amt">Amount</button></th></tr></thead><tbody></tbody></table></div><div id="pmore" style="margin-top:8px"></div>`;
  const R=p.rows.map(r=>{const t=pacTypeOf(DATA,r[0]);return {name:DATA.pacNames[r[0]],about:ORGS.pac(r[0]),amt:r[1],cat:DATA.categories[r[2]]||r[2],fi:r[3],rep:p.filings[r[3]].start,orient:(DATA.pacOrient||{})[r[0]],
    t,type:t?t.label:DATA.pacIds?'Not matched':'Not looked up yet'};});
  const draw=()=>{
    const q=st.q.toLowerCase();
    let L=R.filter(x=>!q||(x.name+' '+x.cat+' '+x.type).toLowerCase().includes(q));
    L.sort((a,b)=>{const x=a[st.k],y=b[st.k];return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*st.dir||b.amt-a.amt});
    host.querySelector('#psum').innerHTML=`<b class="num">${L.length.toLocaleString()}</b> contributions · <b class="num">${fmtFull(L.reduce((a,x)=>a+x.amt,0))}</b>. The FEC lists these by report, so each row shows its report period, not an exact date.`;
    host.querySelector('#pt tbody').innerHTML=L.slice(0,st.n).map(x=>{const f=p.filings[x.fi];return `<tr><td>${orgName(x.name,x.about)}${x.orient?`<div class="small muted">${esc(x.orient)}</div>`:''}</td><td class="small">${esc(x.cat)}</td><td class="small">${x.t?`<span class="org" data-tip="${esc(`${x.t.label}: ${x.t.about} FEC ID ${x.t.id}.`)}">${esc(x.t.label)}</span>${x.t.lobbyist?'<div class="muted">also a lobbyist PAC</div>':''}`:`<span class="muted">${esc(x.type)}</span>`}</td><td class="small"><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.report)}</a><div class="muted">${fmtDate(f.start)} – ${fmtDate(f.end)}</div></td><td class="r">${fmtFull(x.amt)}</td></tr>`}).join('')||'<tr><td colspan="4" class="muted">No rows match.</td></tr>';
    hoverTips(host.querySelector('#pt tbody'));
    host.querySelector('#pmore').innerHTML=L.length>st.n?`<button class="more" id="pmb">Show ${Math.min(50,L.length-st.n)} more of ${(L.length-st.n).toLocaleString()} remaining</button>`:'';
    const b=host.querySelector('#pmb');if(b)b.addEventListener('click',()=>{st.n+=50;draw();});
  };
  host.querySelector('#pq').addEventListener('input',e=>{st.q=e.target.value;st.n=50;draw();});
  host.querySelector('#pt thead').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;st=Object.assign(st,st.k===k?{dir:-st.dir}:{k,dir:k==='amt'?-1:1});draw();});
  draw();
}
function topSpenders(s,role,n){
  const idx=role==='for'?1:2;
  return s.out.cms.filter(x=>x[idx]>0).sort((a,b)=>b[idx]-a[idx]).slice(0,n).map(x=>({name:cmOf(x[0])[1],cls:cmOf(x[0])[2],about:ORGS.spender(cmOf(x[0])),amt:x[idx]}));
}

// ---------- routing ----------
let homeCh='', cmpCh='S';
// Older profile links (#id-record, #id-funding, ...) still work: each opens the tab that now holds that content, and the spot on it.
const TAB_ALIAS={effectiveness:['showsup'],record:['ideology','m-record'],legislation:['showsup','legislation-lists'],match:['ideology','i-match'],align:['ideology','i-match'],statements:['word'],promises:['word'],ethics:['aboveboard'],integrity:['overview'],accountability:['overview'],finance:['unbought'],funding:['unbought'],superpacs:['unbought','f-out'],latest:['unbought','live-records'],connections:['unbought','u-connections'],history:['unbought','u-finance'],bills:['showsup','leg-sponsored'],funders:['unbought','rec-funders'],money:['unbought','rec-money'],timeline:['unbought','u-timeline'],pvp:['peoplefirst']};
// The split-flap reveal plays once each time a profile is opened from somewhere else; the id of the profile whose Overview
// has already flipped is kept until the visitor leaves profiles, so tab switches don't replay it.
let flapSeen=null,flapOn=false;
function route(){
  resizers=[];tip.classList.remove('show');
  const h=(location.hash||'#home').slice(1);
  // A bill's page: #legislation-<bill id> (its id has digits and dashes, which the pattern below doesn't take).
  const lgm=/^legislation(?:-(\d+-[a-z]+-\d+))?$/.exec(h);
  // The 2028 presidential race page (#race-2028, since Dec. 9, 2026; public/race-2028.js) and its Congressional races map
  // (#race-2028-congress; public/race-2028-congress.js): their addresses have digits after the dash.
  const m=lgm?['',  'legislation',lgm[1]]:h==='race-2028'?['','race2028']:h==='race-2028-congress'?['','race2028congress']:h==='rating-groups'?['','ratinggroups']:/^rating-groups-grades(?:-[a-z0-9]+)?$/.test(h)?['','ratinggroups',h.replace(/^rating-groups-grades-?/,'')||null,'grades']:h.match(/^([a-zA-Z0-9]+)(?:-([a-z]+))?$/)||[];
  const current=byId[m[1]]||BASIC[m[1]];
  if(!current)flapSeen=null;
  document.body.dataset.party=current?(['D','R'].includes(current.party)?current.party:'I'):'';
  document.body.dataset.page=current?'profile':(m[1]||'home');
  document.body.dataset.tab=current?profileLocation(TAB_ALIAS[m[2]]?.[0]||m[2]||'overview').primary:'';
  document.body.dataset.view=current?(TAB_ALIAS[m[2]]?.[0]||m[2]||'overview'):'';
  document.title=current?`${current.name} · CivicTrace`:'CivicTrace · Follow the money. Follow the records.';
  document.querySelectorAll('.nav-more[open]').forEach(el=>el.open=false);
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('active',a.dataset.route===m[1]||(a.dataset.route==='ratinggroups'&&m[1]==='ratinggroups')||(a.dataset.route==='trackers'&&(m[1]==='superpacs'||m[1]==='career'||m[1]==='tiers'))||(a.dataset.route==='rankings'&&m[1]==='graded')||(a.dataset.route==='race2028'&&m[1]==='race2028congress')||(a.dataset.route==='latest'&&m[1]==='latest')||(a.dataset.route==='home'&&!!byId[m[1]])||(a.dataset.route==='senate'&&BASIC[m[1]]?.chamber==='S')||(a.dataset.route==='house'&&BASIC[m[1]]?.chamber==='H')));
  newGradeDots(m[1]);
  if(!h||m[1]==='home'){homeCh=m[2]==='senate'?'S':m[2]==='house'?'H':m[2]==='candidates'?'C':homeCh;renderHome();}
  else if(m[1]==='updates'){window.RecordLive.dashboard(app);}
  else if(m[1]==='websites'){window.RecordLive.sites(app);}
  else if(m[1]==='rankings'){renderRankings();}
  else if(m[1]==='graded'){renderGraded();}
  else if(m[1]==='stocks'){mountStocks(app,financeExplorerModel());}
  // The Races page was taken down on Nov. 19, 2026, the midterms over: its old links open the home page.
  else if(m[1]==='races'){location.replace('#home');}
  else if(m[1]==='ratinggroups'){import('./rating-groups.js').then(r=>{if(m[3]==='grades')r.renderGrades(app,window.GROUP_RATINGS,[...SENATE,...HOUSE],m[2],k=>whoOf(ORGS.rating(k)||''));else{r.renderRatingGroups(app,window.GROUP_RATINGS);paintLean(app);}});}
  else if(m[1]==='race2028congress'){document.title='The 2028 Congressional races · CivicTrace';import('./race-2028-congress.js').then(r=>r.renderCongress(app,new Set([...Object.keys(byId),...Object.keys(BASIC)])));}
  else if(m[1]==='race2028'){document.title='The 2028 presidential race · CivicTrace';import('./race-2028.js').then(r=>r.renderRace(app,new Set([...Object.keys(byId),...Object.keys(BASIC)])));}
  else if(m[1]==='legislation'){if(m[2])renderBill(m[2]);else renderLegislation();}
  // The old Bills page became Legislation: its links open it (#bills-law with Became law picked).
  else if(m[1]==='bills'){history.replaceState(null,'','#legislation');renderLegislation({status:m[2]==='law'?'law':''});}
  else if(m[1]==='senate'){renderSenate();}
  else if(m[1]==='house'){renderHouse();}
  else if(m[1]==='superpacs'){renderSuperPacs();}
  else if(m[1]==='trackers'){if(m[2]==='about')renderTrackerAbout();else renderTrackers(m[2]||'aipac');}
  else if(m[1]==='career'){renderCareer(m[2]);}
  // The Latest updates page behind the ticker (public/ticker.js).
  else if(m[1]==='latest'){import('./ticker.js').then(t=>t.renderLatest(app,{research:window.DATA,log:window.SCOREMIGRATIONS,ratings:window.GROUP_RATINGS,news:window.NEWS,people:t.pagePeople(window)}));}
  // (the Tiers tab became Career Totals: its old links open it)
  else if(m[1]==='tiers'){history.replaceState(null,'',`#career${m[2]?`-${m[2]}`:''}`);renderCareer(m[2]);}
  else if(m[1]==='compare'){if(m[2])cmpCh=m[2]==='house'?'H':'S';renderCompare();}
  else if(m[1]==='method'){renderMethod();if(m[2]){const t=document.getElementById('method-'+m[2]);if(t){openTo(t);setTimeout(()=>t.scrollIntoView({block:'start'}),0);}}}
  // The trust pages (public/trust-pages.js, since Dec. 16, 2026).
  else if(!m[2]&&['about','disclaimer','corrections','privacy','terms','contact'].includes(m[1])){import('./trust-pages.js').then(t=>t.renderTrust(app,m[1]));}
  else if(m[1]==='scores'){renderScores(m[2]||'match');}
  else if(m[1]==='align'){renderAlign();}
  else if(byId[m[1]]){const [tb,foc]=TAB_ALIAS[m[2]]||[m[2]||'overview'];renderProfile(byId[m[1]],tb,foc||null);}
  else if(BASIC[m[1]]){const [tb,foc]=TAB_ALIAS[m[2]]||[m[2]||'overview'];renderBasic(BASIC[m[1]],tb,foc||null);}
  else if(m[2]==='latest'){window.RecordLive.standalone(app,m[1]);}
  // An address that matches nothing (a mistyped or old link) says so, with a way back (since Nov. 20, 2026).
  else{document.body.dataset.page='notfound';app.innerHTML=`<section class="section"><div class="page-eyebrow">PAGE NOT FOUND</div><h1>Nothing here</h1><p>No page or profile matches <code>${esc(h)}</code>. It may be mistyped, or someone who was taken off the site.</p><p><a href="#home">Go to the home page</a> · <a href="#rankings">Rankings</a> · <a href="#method">Methodology</a></p></section>`;}
  window.scrollTo({top:0});
}
window.addEventListener('hashchange',route);
document.querySelector('.skip-link')?.addEventListener('click',e=>{e.preventDefault();app.focus();app.scrollIntoView({block:'start'});});
document.addEventListener('click',e=>{if(!e.target.closest('.nav-more'))document.querySelectorAll('.nav-more[open]').forEach(el=>el.open=false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.nav-more[open]').forEach(el=>{el.open=false;el.querySelector('summary').focus();});});

// ---------- home cards: who they are, three primary A-F grades, campaign and outside money ----------
// Descriptions are written short: a one-line question, then bullet points with a bold label before each colon.
// points([[label, text], ...]) renders them; a falsy item is skipped.
const points=(items,cls='')=>`<ul class="pts${cls?' '+cls:''}">${items.filter(Boolean).map(([l,t])=>`<li><b>${l}:</b> ${t}</li>`).join('')}</ul>`;
// The three primary grades: the question each answers and how it is figured. Shown as bullets on the pages, and joined into one
// line for the grade tiles' hover text.
const GRADE={
  match:{q:'How closely does this politician\'s record align with your views?',pts:[
    ['What it compares','Your issue positions with their documented positions and recorded actions. It is personalized to your answers.'],
    ['What counts','Their votes, bills and official acts on each issue you picked in My alignment.'],
    ['Statements','An issue backed only by speeches or statements counts half as much.'],
    ['Your choices','Saved only in this browser.'],
    ['Higher score','Closer agreement with you. It does not measure honesty, ethics, or whether their policies benefit working people.'],
    ['Not graded','Until there is evidence on at least 3 of your issues.']]},
  integ:{q:'How consistently does this politician keep commitments, manage financial conflicts, and meet accountability standards?',pts:[
    ['Honesty (20%)','The Promises Delivered Index: kept, partly kept and broken commitments, most decided automatically from their votes and bills (at least 2 bills each), the rest by a reviewer; each promise says which.'],
    ['Personal Finances (20%)','The Insider Trading Index, the Stock Disclosure Dodger Index, and the holdings and trading penalties.'],
    ['Fundraising (25%)','Donor-size contributions, PAC-type and PAC-reliance penalties, earmarked-donation penalties, and verified pledge adjustments, adapted from IntegrityIndex.us.'],
    ['Showing Up (15%)','75% Attendance (roll-call votes missed since 2018: 100 minus 5 points per percentage point missed; votes missed while campaigning count; a cited medical leave, birth or adoption, death in the family or military duty is left out) and 25% Get It Done (their share of sponsored bills that advanced, against the typical member of their party in their chamber). A missed vote says nothing about where they were.'],
    ['Conflicts of Interest (20%)','From their latest annual or candidate report: income, board seats and agreements with organizations that have business before their committees, campaign money from organizations that lobbied them, donor companies with contracts from agencies they oversee, foreign-agent filings naming them, and gifts and paid trips from interested sources. Only reviewed matches count.'],
    ['Legal Trouble Index 🚨','Subtracted at full strength after averaging the available components. The result stays between 0 and 100.'],
    ['Not graded','Until at least two components are complete and the Legal Trouble review is sourced. Honesty needs at least 3 counted promise checks. Missing evidence is never treated as a clean record.'],
    ['Provisional','The parameters still need calibration. Flip-Flop and Pants on Fire are planned additions to Honesty.']]},
  prom:{q:'Did they do what they said they would?',pts:[
    ['Kept','1 point. They voted for, introduced or (co)sponsored bills that do what they promised (at least 2: one bill alone leaves it not tested yet), and nothing they did afterward went against it.'],
    ['Partially kept','½ point. They acted on part of it (a bill that goes only partway, like $12 when they promised $15), or only part of what they said holds up.'],
    ['Allegedly broken','0 points, the same as broken: they promised to act, then introduced, (co)sponsored or voted on nothing about it for 6 months or more in office while others in their chamber acted on it.'],
    ['Broken','0 points. They voted against what they promised, or backed it at first and then voted against it.'],
    ['Left out','Unclear promises (a reviewer decides), no action yet, not tested yet (not in office, or only one bill on it so far), vague goals, and statements made in debate the day of the vote or the day before.'],
    ['For a president',"PolitiFact's ratings: Promise Kept 1, Compromise ½, Promise Broken 0."],
    ['Not graded',`Until at least ${TRUSTWORTHY.firm.promises} promises can be decided (from ${MIN_CHECKS}, the number shows as provisional, with no grade).`]]},
  eth:{q:'Have they gotten into legal or ethical trouble?',pts:[
    ['Starting score','Everyone starts at 100.'],
    ['Legal Trouble Index 🚨',`Minus all of it. Each case: ${ETHICS_COST.finding} for a confirmed finding, ${ETHICS_COST.open} for an open investigation or an unresolved allegation, ${ETHICS_COST.closed} for one closed without a finding. Criminal cases count × ${CASE_KIND.criminal}, technical ones × ${CASE_KIND.technical}, and a case decided over ${CASE_AGE.years} years ago × ${CASE_AGE.factor}.`],
    ['Insider Trading Index 📈','Minus a tenth of it. Stock trades in industries their committees oversee, near related votes, or in donors\' companies.'],
    ['Stock Disclosure Dodger Index 🙈',`Minus a tenth of it. Trade reports filed after the ${LATE_DAYS}-day deadline, or never.`],
    ['Not counted','Accusations no official body has acted on. They are listed, but cost nothing.']]},
  pvp:{q:'How consistently do this politician\'s legislative actions prioritize working people?',pts:[
    ['High grade','Their record helped working and middle-class families more.'],
    ['Low grade','Their record helped the wealthy and corporations more.'],
    ['What counts','Their votes on, and sponsorships of, scored bills.'],
    ['Bill scores','Each bill is scored from −100 (fully corporate-backed) to +100 (fully worker-backed): half from a nonpartisan study of who gains, half from which side worker and business groups took.'],
    ['How votes count',"A yes vote takes the bill's side and a no vote the other side, counted by the bill's strength: a yes on a +60 bill adds 0.6 to the working-people side."],
    ['Bills that didn\'t pass','Count too: sponsoring or cosponsoring one counts like a yes vote, and a cited public statement for or against it counts half as much. A bill counts once across its versions in different Congresses.'],
    ['How it adds up','75% their legislative-action score + 25% (100 − Corporation Compromised 🏢). A lower Corporation Compromised raises the grade. Without it, the legislative-action score stands alone.'],
    ['Corporation Compromised 🏢','Measures how much of their campaign money comes from businesses\' PACs and how much more often they vote with business funders than their party does.'],
    ['For a president','Signing a bill counts like a yes. A veto counts like a no.'],
    ['Not graded',`Until they have at least ${MIN_PVP_ACTIONS} of these.`]]},
};
const GRADE_TIP=Object.fromEntries(Object.entries(GRADE).map(([k,g])=>[k,`${g.q} ${g.pts.map(([l,t])=>`${l}: ${t}`).join(' ')}`]));
const gradeRule=k=>`<p class="gh-q">${GRADE[k].q}</p>${points(GRADE[k].pts,'small')}`;
const initials=n=>{const w=n.replace(/\b(Jr|Sr|III|II)\b\.?/g,'').split(/\s+/).filter(x=>/^[A-Z][a-z'-]/.test(x));return ((w[0]||'?')[0]+(w.length>1?w[w.length-1][0]:'')).toUpperCase()};
// Portrait: a cut-out photo standing in a party-colored circle, head rising above its top edge (public/portraits/,
// built by scripts/build-portraits.py). Without a photo, or if it fails to load, the same circle shows initials.
const PORTRAITS=window.PORTRAITS||{};
function portrait(s){
  const p=PORTRAITS[s.id], ini=initials(s.name);
  return p?`<div class="hc-pv ${s.party}" data-ini="${ini}"><img src="/${esc(p.file)}" alt="" width="88" height="104" loading="lazy" decoding="async"></div>`
    :`<div class="hc-pv ${s.party} ini" aria-hidden="true"><span>${ini}</span></div>`;
}
document.addEventListener('error',e=>{
  const pv=e.target.tagName==='IMG'&&e.target.parentNode.classList.contains('hc-pv')?e.target.parentNode:null;if(!pv)return;
  const span=document.createElement('span');span.textContent=pv.dataset.ini;pv.replaceChildren(span);pv.classList.add('ini');pv.setAttribute('aria-hidden','true');
},true);
// The grade scale as a chart on the methodology page (Nov. 29, 2026): each letter's three steps in a row, in the letter's color.
function gradeScaleHTML(){
  const rows=GRADE_SCALE.map(([min,m],i)=>{const top=i?GRADE_SCALE[i-1][0]-0.1:100;return {m,range:min?`${min.toFixed(1)}–${top.toFixed(1)}%`:`below 60.0%`};});
  return `<div class="gs-scale" role="table" aria-label="Grade scale">${rows.map(r=>`<div class="gs-cell gs-${r.m[0]}" role="row"><b class="gr-${markKey(r.m)}" role="cell">${r.m}</b><span role="cell">${r.range}</span></div>`).join('')}</div>`;
}
function gradeTile(label,pct,detail,tip,extra='',href='',emptyLabel='Not graded'){
  const g=pct==null?null:gradeKey(pct), t=href?'a':'div';
  return `<${t} class="hc-gt"${label==='Integrity'?' data-integrity-tile':''}${href?` href="${href}"`:''} title="${esc(tip)}"><div class="hc-gl">${label}</div><div class="hc-gv">${g?`<b class="gr-${g}">${gradeMark(pct)}</b><span>${pct1(pct)}</span>`:`<span class="hc-ng">${esc(emptyLabel)}</span>`}</div>${extra}<div class="hc-gd">${detail}</div></${t}>`;
}
function integritySnapshot(s){const entry=window.INTEGRITYLOG?.at(-1),record=entry?.scores?.[s.id]?.integrity;return {pct:Number.isFinite(record?.pct)?record.pct:null,entry,record};}
// With links, each tile opens that grade's tab on the profile (not on the home cards, which are links themselves).
function reportCard(s,links){return sixTiles(s,links);}
// For the retired grades' own tabs, which old links no longer open (they land on the six-score tabs): when the monthly
// log last recorded the grade (public/score-log.json), and a mark when reviewed edits have changed it since.
function monthlyNote(s,key,pct){
  const last=(window.SCORELOG||[]).filter(e=>Object.values(e.scores||{}).some(v=>v?.[key])).at(-1);if(!last)return '';
  const was=last.scores[s.id]?.[key];
  return `<p class="small muted gh-mo">Recalculated monthly; last on ${fmtDate(last.date)}.${was&&was.pct!==pct?` <b>Changed since then</b> (was ${was.pct==null?'not graded':was.pct+'%'}): the next monthly recalculation will log why.`:''} <a href="#method-log">Change log</a></p>`;
}
// The top of each grade tab: the letter and percentage, what it is based on, and the rule.
function gradeHead(title,pct,detail,rule,extra=''){
  const g=pct==null?null:gradeKey(pct);
  return `<div class="gh"><div class="gh-g">${g?`<b class="gr-${g}">${gradeMark(pct)}</b><span${toneAttrs(pct,'good')}>${pct1(pct)}</span>`:'<span class="gh-ng">Not graded</span>'}</div>
    <div class="gh-t"><h2>${title}</h2><div class="gh-d">${detail}</div>${extra}<details class="gh-r"><summary>How this grade is calculated</summary>${rule}<p class="small"><a href="#method">Full methodology ↗</a></p></details></div></div>`;
}
function homeMonths(asof=DATA.ie_asof){const end=asof.slice(0,7), out=[];let y=+end.slice(0,4), k=+end.slice(5,7);for(let i=0;i<7;i++){out.unshift(`${y}-${String(k).padStart(2,'0')}`);if(--k<1){k=12;y--;}}return out;}
// Outside money by month: for and against side by side, with the month's for-to-against ratio as a line on its own scale (right).
const RATIO_TICKS=[[1,'all for'],[.75,'3 : 1'],[.5,'1 : 1'],[.25,'1 : 3'],[0,'all against']];
// live, when given, is outside spending from the daily FEC refresh ({end, items:[{date, amount, role}]}) instead of the
// reviewed race data.
function miniOutside(s,bare,live){
  const asof=live?live.end:DATA.ie_asof, months=homeMonths(asof), M=Object.fromEntries(months.map(m=>[m,{f:0,a:0}]));
  const items=live?live.items:(IE.rows[s.race]||[]).map(r=>({date:r[0],amount:r[4],role:ieRole(s,r)}));
  for(const x of items){const mo=x.date.slice(0,7);if(!M[mo])continue;if(x.role==='for')M[mo].f+=x.amount;else if(x.role==='against')M[mo].a+=x.amount;}
  const fw=s.out.multi?'supporting':'for', aw=s.out.multi?'opposing':'against';
  const max=Math.max(0,...months.map(m=>Math.max(M[m].f,M[m].a)));
  const F=months.reduce((t,m)=>t+M[m].f,0), A=months.reduce((t,m)=>t+M[m].a,0), q=moneyRatio(F,A);
  const badge=q?`<span class="hc-ratio" title="${esc(`For-to-against ratio of outside money in the months charted: ${fmtFull(F)} ${fw} ${s.short}, ${fmtFull(A)} ${aw}.`)}">${q.oneSided?`<b class="${q.side}">${q.text[0].toUpperCase()+q.text.slice(1)}</b>`:`For-to-against <b class="${q.side}">${q.text}</b>`}</span>`:'';
  const head=`<div class="hc-mh"><span>${bare?'':'Outside money by month'}${badge}</span><span>${MON[+months[0].slice(5,7)-1]} – <b>${fmtDate(asof)}</b></span></div>`;
  if(!max)return `<div class="hc-mini">${head}<p class="small muted" style="margin:4px 0 0">No outside spending reported in these months.</p></div>`;
  const W=280,top=6,base=96,gw=W/7,bw=14,y=sh=>top+(1-sh)*(base-top);
  let svg=RATIO_TICKS.slice(1,4).map(([sh])=>`<line class="${sh===.5?'hc-g1':'hc-g'}" x1="0" x2="${W}" y1="${y(sh)}" y2="${y(sh)}"></line>`).join('');
  const pts=months.map((m,i)=>{const {f,a}=M[m], x0=i*gw+(gw-2*bw-2)/2, r=moneyRatio(f,a);
    if(f>0){const h=Math.max(1.5,f/max*(base-top));svg+=`<rect class="hc-f" x="${x0.toFixed(1)}" y="${(base-h).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}"></rect>`;}
    if(a>0){const h=Math.max(1.5,a/max*(base-top));svg+=`<rect class="hc-a" x="${(x0+bw+2).toFixed(1)}" y="${(base-h).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}"></rect>`;}
    return r&&{x:(i*gw+gw/2).toFixed(1),y:y(r.share).toFixed(1),m,r};});
  svg+=`<line class="hc-z" x1="0" x2="${W}" y1="${base}" y2="${base}"></line>`;
  // The line breaks over a month with no outside money, since it has no ratio.
  const d=pts.map((p,i)=>p?`${pts[i-1]?'L':'M'}${p.x} ${p.y}`:'').join('');
  if(d)svg+=`<path class="hc-rl-h" d="${d}"></path><path class="hc-rl" d="${d}"></path>`;
  svg+=pts.filter(Boolean).map(p=>`<path class="hc-rd" d="M${p.x} ${p.y}h0"></path>`).join('');
  svg+=months.map((m,i)=>{const {f,a}=M[m],r=pts[i];return `<rect class="hc-hit" x="${(i*gw).toFixed(1)}" y="0" width="${gw.toFixed(1)}" height="100"><title>${esc(`${monLabel(m)}: ${fmt$(f)} ${fw}, ${fmt$(a)} ${aw}${!r?'':r.r.oneSided?` · ${r.r.text}`:` · for-to-against ${r.r.text}`}`)}</title></rect>`}).join('');
  const label=months.map((m,i)=>`${monLabel(m)}: ${fmt$(M[m].f)} ${fw}, ${fmt$(M[m].a)} ${aw}${pts[i]?`, ratio ${pts[i].r.text}`:''}`).join('; ');
  const rax=RATIO_TICKS.map(([sh,t])=>`<span style="top:${y(sh)}%">${t}</span>`).join('');
  return `<div class="hc-mini">${head}<div class="hc-plot"><svg viewBox="0 0 ${W} 100" preserveAspectRatio="none" role="img" aria-label="${esc(`Outside spending by month, with the for-to-against ratio. ${label}`)}">${svg}</svg><div class="hc-rax" aria-hidden="true">${rax}</div></div>
    <div class="hc-mx" aria-hidden="true">${months.map(m=>`<span>${MON[+m.slice(5,7)-1]}</span>`).join('')}</div>
    <div class="hc-ms"><span><i class="sw" style="background:var(--s3)"></i>${fw}</span><span><i class="sw" style="background:var(--s2)"></i>${aw}</span><span><i class="hc-ln"></i>ratio, right scale</span><span>tallest bar ${fmt$(max)}</span></div></div>`;
}
// A titled section of a home card: the money scores with what their disclosures show ("Dark Money Affiliated Scores"),
// then the others ("Other Scores").
const hcHead=(icon,cls,title,sub)=>`<div class="hc-sh"><h4><i class="${cls}" aria-hidden="true">${icon}</i>${title}</h4><p>${sub}</p></div>`;
function homeCard(s){
  const c=s.camp, o=s.out, it=ideoText(s), race=raceOf(s), riv=rivalsOf(s), res=personResult(s);
  const ideo=s.cand&&!s.ideo&&s.ideoKind!=='former_text'&&s.ideoKind!=='state'?`No voting score · ${REC_LABEL[s.recordType]||it.short}`:it.short;
  const sub=s.cand?[s.openSeat?'Open seat':termNow(s),s.since].filter(Boolean).join(' · '):`In the ${CH[s.chamber].name} since ${String(s.since).split(' (')[0]} · ${termNow(s)}`;
  return `<article class="card sen-card hc" tabindex="0" data-id="${s.id}" data-party="${esc(s.party)}" role="link" aria-label="Open profile of ${esc(s.name)}">
    <div class="hc-top">${portrait(s)}<div class="hc-who">
      <div class="row" style="gap:5px"><span class="chip ${s.party}">${s.party} · ${esc(seatLabel(s))}</span><span class="${chipCls(s)}">${chipCh(s)}</span>${res?`<span title="${esc(res.text)}">${resultChip(res.o)}</span>`:''}</div>
      <div class="name">${esc(s.name)}</div><div class="hc-sub">${esc(sub)}</div></div></div>
    <div class="hc-ideo">${esc(ideo)}</div>
    ${hcHead('$','mi','Dark Money Affiliated Scores','Three A–F grades on money and influence')}
    ${sixTiles(s,false,MONEY_SCORES)}
    ${hcHead('✓','rc','Other Scores','The Ideology lean and two A–F grades from the voting record and promises')}
    ${sixTiles(s,false,OTHER_SCORES)}
    ${hcHead('◆','wl','Wealth','What their own disclosures show they own and trade')}
    <div class="hc-live" data-wealth="${s.id}">${wealthTiles(s,undefined)}</div>
    <div class="hc-ft"><span>${race?esc(race.label):''}</span><span class="hc-vs">${riv.length?'vs. '+esc(riv.map(x=>x.short).join(', ')):'No profiled opponent'}</span></div>
  </article>`;
}
// The featured card (the president): the same Dark Money Affiliated Scores, Other Scores and Wealth as the others. Not being on the
// 2026 ballot, there is no reviewed race money, so the money comes from the daily FEC refresh of the committee that
// still files (filled in by fillFeatured).
function featuredCard(s){
  return `<article class="card sen-card hc hc-feat" tabindex="0" data-id="${s.id}" data-party="${esc(s.party)}" role="link" aria-label="Open profile of ${esc(s.name)}">
    <div class="hc-top">${portrait(s)}<div class="hc-who">
      <div class="row" style="gap:5px"><span class="chip ${s.party}">${s.party} · ${esc(seatLabel(s))}</span><span class="${chipCls(s)}">${chipCh(s)}</span></div>
      <div class="name">${esc(s.name)}</div><div class="hc-sub">${esc(s.term)}</div></div></div>
    <div class="hc-ideo">${esc(REC_SHORT[s.recordType]||'')} · ${esc(s.seat)}</div>
    ${hcHead('$','mi','Dark Money Affiliated Scores','Three A–F grades on money and influence')}
    ${sixTiles(s,false,MONEY_SCORES)}
    ${hcHead('✓','rc','Other Scores','The Ideology lean and two A–F grades from the voting record and promises')}
    ${sixTiles(s,false,OTHER_SCORES)}
    ${hcHead('◆','wl','Wealth','What their own disclosures show they own and trade')}
    <div class="hc-live" data-wealth="${s.id}">${wealthTiles(s,undefined)}</div>
    <div class="hc-ft"><span>Not on the 2026 ballot</span><span class="hc-vs">Open profile →</span></div>
  </article>`;
}
// p is the person's refreshed records (/api/profile), null while loading, or false when the refresh is unreachable.
function featuredMoney(s,p){
  const c=p&&p.sections.campaign, o=p&&p.sections.outside;
  const wait=p===null?'Loading…':p===false?'Refresh unavailable':'Waiting for the FEC refresh';
  const camp=c?`<b>${fmt$(c.receipts)}</b><span>Campaign funds raised</span><small>${shortPer(c.end)}</small>`:`<b class="hc-na">${wait}</b><span>Campaign funds raised</span><small>${esc(s.fecCmte)}, 2025–26</small>`;
  const out=o?`<b class="hc-two"><i class="sw" style="background:var(--s3)"></i>${fmt$(o.support)} <em>for</em><br><i class="sw" style="background:var(--s2)"></i>${fmt$(o.oppose)} <em>against</em></b><span>Outside money</span><small>${shortPer(o.through)}</small>`:`<b class="hc-na">${wait}</b><span>Outside money</span><small>2025–26</small>`;
  const mini=o?miniOutside(s,false,{end:o.through,items:(o.rows||[]).map(r=>({date:r.date,amount:r.amount,role:r.direction==='S'?'for':'against'}))})
    :`<div class="hc-mini"><div class="hc-mh"><span>Outside money by month</span></div><p class="small muted" style="margin:4px 0 0">${p===false?'The refreshed FEC records are unavailable right now.':p===null?'Loading the refreshed FEC records…':'Fills in from the daily FEC refresh.'}</p></div>`;
  return `<div class="hc-money"><div class="hc-mt">${camp}</div><div class="hc-mt">${out}</div></div>${mini}`;
}
async function fillFeatured(){
  for(const el of document.querySelectorAll('.hc-live[data-live]')){
    const s=byId[el.dataset.live];let p=false;
    try{const r=await fetch('/api/profile?id='+encodeURIComponent(s.id),{cache:'no-store'});if(r.ok)p=await r.json();}catch{}
    if(el.isConnected)el.innerHTML=featuredMoney(s,p&&p.sections?p:false);
  }
}
// The home page's short guide to the six scores: each one's definition, then the grade scale, all percentages to one decimal.
const gradeHow=()=>`<section class="hc-how" aria-labelledby="hc-how-h"><h2 id="hc-how-h" style="font-size:1.05rem">How the six scores work</h2>
  <div class="hc-howg">
    ${SIX.map(x=>`<div><h3>${esc(x.name)}</h3><p class="small"><b>${esc(x.q)}</b> ${esc(x.q2||'')}${x.grade?'':' A position from −100 (most liberal) to +100 (most conservative), not a grade.'}</p><p class="small"><a href="#method-${x.key}">How it\'s calculated</a></p></div>`).join('')}
    <div><h3>Grade scale</h3>${points([['A','90.0% and up'],['B','80.0–89.9%'],['C','70.0–79.9%'],['D','60.0–69.9%'],['F','Below 60.0%'],['Not graded','Too little evidence yet. It never means zero.']],'small')}<p class="small">Every grade and every part of one is a percentage, worked out to one decimal. <a href="#method">Full rules</a></p></div>
  </div></section>`;
let homeSort='', homeParty='', homeStatus='';
// The home page's Political Position: the Senate and the House as they sit from Jan. 3, 2027 (since Nov. 19, 2026: the
// newly elected in, the members leaving then out, so the Senate holds 100 and the House its 435 seats and six
// delegates, less the seats not decided yet), and the people whose 2026 race isn't decided. With a Status picked,
// Current and Leaving mean the chamber they sit in now, Newly elected the one they won.
// Where someone stands after the 2026 election: current (in office now: a sitting senator or House member, including those
// who lost and serve until January), newly elected (won a 2026 race for a seat they don't hold now) or lost (lost a
// 2026 race). Someone can be both: a House member who won a Senate seat is current and newly elected.
const SITTING={S:new Set(SENATE.map(m=>m.bioguide).filter(Boolean)),H:new Set(HOUSE.map(m=>m.bioguide).filter(Boolean))};
// Their 2026 race and their key in it: a profiled race, or a results-only race or member-elect race that lists them by
// profile, ID, Bioguide ID or FEC candidate ID (raceOf finds only the first two kinds).
function raceFor(s){
  const r=raceOf(s);if(r)return [r,raceKey(r,s)];
  const me=n=>n.profile===s.id||n.id===s.id||(s.bioguide&&n.bioguide===s.bioguide)||(s.fecCand&&n.fecCand===s.fecCand);
  for(const x of [...DATA.liteRaces,...ELECT_RACES]){const n=(x.nominees||[]).find(me);if(n)return [x,nomineeKey(n)];}
  return [null,null];
}
const STATUS_CACHE=new Map();
function statusOf(s){
  if(STATUS_CACHE.has(s.id))return STATUS_CACHE.get(s.id);
  const out=new Set(),[race,key]=s.office?[null,null]:raceFor(s),o=race&&outcomeOf(race,key);
  const sits=c=>!s.elect&&(s.bioguide?SITTING[c].has(s.bioguide):(!s.cand||s.senInc)&&s.chamber===c);
  if(sits('S')||sits('H'))out.add('current');
  if(o==='won'&&!sits(race.chamber))out.add('new');
  if(o==='lost')out.add('lost');
  out.chamber=race?.chamber||null;STATUS_CACHE.set(s.id,out);
  return out;
}
// Where someone sits from Jan. 3, 2027: 'S' or 'H'; false when they won't be in Congress then (retiring, or running
// for another office); null while their 2026 race isn't decided. A senator whose term runs past 2026, or who won a 2026
// race; a House member who won a seat in public/house-seats.json (npm run house:seats: Wikipedia's results, which find
// a member who moved districts in redistricting); a delegate unless a member-elect takes their seat; everyone newly
// elected.
const BY_BIO={S:new Map(SENATE.filter(m=>m.bioguide).map(m=>[m.bioguide,m])),H:new Map(HOUSE.filter(m=>m.bioguide).map(m=>[m.bioguide,m]))};
const seatKey=(state,district)=>`${state}-${Number(district)||0}`;
const raceSeat=r=>{const m=/^H-([A-Z]{2})-(\w+)$/.exec(r?.id||'');return m?seatKey(m[1],m[2]):null;};
let TAKEN=null,WON=null;
const takenSeats=()=>TAKEN||(TAKEN=new Set(ALL.concat(BASIC_LIST).filter(s=>{const st=statusOf(s);return st.has('new')&&st.chamber==='H';}).map(s=>raceSeat(raceFor(s)[0])).filter(Boolean)));
const houseSeats=()=>window.HOUSE_SEATS?.seats||null;
const wonHouseSeat=id=>{const seats=houseSeats();if(!seats)return false;WON||=new Set(Object.values(seats).map(x=>x.id).filter(Boolean));return WON.has(id);};
// A sitting member's 2026 result for their card, once the election is over: re-elected, a new district won, leaving,
// or not called yet (null before the seats file is on hand, or when they weren't up).
const seatWonBy=id=>{const seats=houseSeats();return seats?Object.entries(seats).find(([,x])=>x.id===id)?.[0]||null:null;};
function electionNote(s){
  if(Number(s.nextElection)!==2026||s.elect)return null;
  const next=nextOf(s);
  if(next===null)return '2026 race not called yet';
  if(next===false)return 'Leaving Jan. 3, 2027';
  if(s.chamber==='H'&&!s.delegate){const won=seatWonBy(s.id),now=seatKey(s.state,s.district);
    if(won&&won!==now)return `Won ${won.replace(/-0$/,' at large')} on Nov. 3, 2026 (new district lines)`;}
  return 'Re-elected Nov. 3, 2026';
}
const NEXT_CACHE=new Map();
function nextOf(s){
  if(NEXT_CACHE.has(s.id))return NEXT_CACHE.get(s.id);
  const st=statusOf(s),[race,key]=s.office?[null,null]:raceFor(s),o=race&&outcomeOf(race,key),seats=houseSeats();
  let next=false;
  if(st.has('new'))next=st.chamber;
  else if(st.has('current')&&!s.elect&&s.bioguide){
    const sen=BY_BIO.S.get(s.bioguide),rep=BY_BIO.H.get(s.bioguide);
    if(sen)next=Number(sen.nextElection)>2026||(o==='won'&&race.chamber==='S')?'S':o==='pending'?null:false;
    else if(rep){
      if(TERRITORIES.has(rep.state))next=takenSeats().has(seatKey(rep.state,rep.district))?false:'H';
      else if(o==='pending')next=null;
      else if(seats)next=wonHouseSeat(s.id)?'H':seats[seatKey(rep.state,rep.district)]?.pending?null:false;
      else next=race?.chamber==='H'?(o==='won'?'H':false):race?.chamber==='S'?false:takenSeats().has(seatKey(rep.state,rep.district))?false:'H';
    }
  }else if(s.cand&&!s.senInc&&!st.has('lost'))next=null;
  NEXT_CACHE.set(s.id,next);return next;
}
// Sitting in that chamber now.
const sitsNow=(s,c)=>!s.elect&&!!s.bioguide&&!!SITTING[c]?.has(s.bioguide);
const inPosition=(s,c,st)=>{
  if(!c)return true;
  if(c==='C')return nextOf(s)===null;
  if(st==='current'||st==='leaving')return sitsNow(s,c);
  if(st==='new')return statusOf(s).chamber===c;
  return nextOf(s)===c;
};
const inChamber=(s,c)=>inPosition(s,c,'');
// No "Lost" choice since Nov. 19, 2026: everyone who lost was taken off the site (data/removed.json).
const STATUS_CHOICES=[['','All','Everyone on the site'],['current','Current','In office now'],['new','Newly elected','Won in 2026, not sworn in yet'],['leaving','Leaving Jan. 3','In office now, not in the next Congress']];
const inStatus=(s,k)=>!k||(k==='leaving'?statusOf(s).has('current')&&nextOf(s)===false:statusOf(s).has(k));
// Each Political Position's note, with the Status picked.
const POS_NOTES={'':{'':'Everyone on the site',S:'Senators from Jan. 3, 2027',H:'House members from Jan. 3, 2027',C:'Races still counting, in a recount or a runoff'},
  current:{S:'Senators now',H:'House members now'},new:{S:'Won a Senate seat in 2026',H:'Won a House seat in 2026'},leaving:{S:'Senators leaving Jan. 3',H:'House members leaving Jan. 3'}};
function chamberChoices(){const all=ALL.concat(BASIC_LIST);return [['','All',all.length],['S','Senate',all.filter(s=>inChamber(s,'S')).length],['H','House',all.filter(s=>inChamber(s,'H')).length],['C','Not called yet',all.filter(s=>inChamber(s,'C')).length]];}

// ---------- home ----------
// Who takes corporate PAC money, or money from one of the Trackers' groups, as seating charts of the House and the
// Senate (public/seats.js), with a filter by the title. Each member's status from public/corporate-pacs.json (npm run
// corporate:pacs: every member read from the FEC's bulk files); for a member it doesn't cover, from their profile (the
// reviewed PAC lines, and for a tracker its Tracking Lobby Money box), else not read yet.
const SEAT_BY=[['corporate','Corporate PACs'],...LOBBIES.map(t=>[t.key,t.name])];
// seatView: 'chart' (seating charts) or 'map'; seatZoom: the House map's zoom (a state, or a city in METROS); SEAT_GEO: the
// state and district shapes, fetched the first time someone picks Map (553 KB, so not on every home page load).
let seatBy='corporate',seatView='chart',seatZoom='',SEAT_GEO=null,seatShade='took';
// The time filter (Dec. 18, 2026): 'career', 'five' (the last 5 years: the three cycles since Jan. 1, 2021) or 'cycle' (this election
// cycle, 2025-26). One choice for the home maps and the Trackers page's Career Totals; it needs the cycle split in
// public/tracker-history.json (byCycle), so the switch is hidden until a run of npm run corporate:pacs has written it.
let moneyPeriod='career';
const periodReady=()=>Object.keys(window.TRACKER_HISTORY?.byCycle||{}).length>0;
const periodNow=()=>periodReady()?moneyPeriod:'career';
const histOf=(p=periodNow())=>periodHistory(window.TRACKER_HISTORY,p);
const periodShort={career:'career',five:'last 5 years',cycle:'this cycle'};
function periodSwitch(attr,cls=''){return periodReady()?`<div class="cg-seg seats-viewseg ${cls}" role="group" aria-label="Time period">${PERIODS.map(([k,l])=>`<button type="button" ${attr}="${k}" aria-pressed="${k===periodNow()}">${l==='This election cycle'?'This election cycle (2025–26)':l}</button>`).join('')}</div>`:'';}
// How much a member took (dollars), from the FEC bulk files (public/corporate-pacs.json); null when not on file there.
// A lobby's maps show the CAREER total (Dec. 15, 2026, the owner's call), counted the way TrackAIPAC counts it: the group's PAC
// checks to the member's campaigns in every cycle, the gifts it passed on, and the ads and mail its committees paid for
// them (independent expenditures), from public/tracker-history.json. null when that file hasn't worked the lobby out, and
// then the map falls back to this cycle's checks, said so on the hover card.
function careerMap(m,by){
  const h=histOf();if((by!=='corporate'&&!TRACKER[by])||!h?.people?.[m.id]||!careerDone(by))return null;
  const c=careerAmount(h,by,m.id);if(!c)return null;
  return {...c,total:c.pac+c.routed+c.ie+c.against};
}
function seatAmount(m,by){
  const cm=careerMap(m,by);if(cm)return cm.total;
  const cp=window.CORP_PACS;if(!cp?.people?.[m.id]||noChecksAtAll(cp,m.id))return null;
  if(by==='corporate')return Number(cp.people[m.id][0])||0;
  if(bulkUnread(cp,by))return null;
  const e=cp.trackers[by]?.[m.id];if(!e)return 0;
  return Number(e[0]||0)+(routedFromPayments(cp)?Number(e[2]||0):0)+Number(e[3]||0);
}
// Read, but not one PAC check of any kind under their candidate IDs this cycle (no "kinds" line): the ID on file may be
// an old one (Kathy Castor's was, until Dec. 10, 2026), so it's not read yet rather than none. Unknown is not none.
const noChecksAtAll=(cp,id)=>!!cp?.people?.[id]&&!!cp.kinds&&!cp.kinds[id];
function corporateOf(m){
  const e=window.CORP_PACS?.people?.[m.id];if(e)return noChecksAtAll(window.CORP_PACS,m.id)?'waiting':corporateStatus(e);
  const s=byId[m.id];if(!s?.pac?.rows)return 'waiting';
  return s.pac.rows.some(([i,amt])=>amt>0&&pacTypeOf(DATA,i)?.kind==='corporate')?'took':'none';
}
// The hover card's second line under the career total: what it is made of, and this cycle's own figure.
function seatCareer(m,by){
  const cm=careerMap(m,by);if(!cm)return '';
  const m$=n=>n>=1e6?`$${(n/1e6).toFixed(2)}M`:n>=1e4?`$${Math.round(n/1e3)}K`:`$${Math.round(n).toLocaleString('en-US')}`;
  const parts=[by!=='corporate'&&cm.pac>0&&`checks ${m$(cm.pac)}`,cm.routed>0&&`passed-on gifts ${m$(cm.routed)}`,cm.ie>0&&`ads for them ${m$(cm.ie)}`,cm.against>0&&`ads against their primary opponents ${m$(cm.against)}`].filter(Boolean);
  const cyc=window.CORP_PACS?.cycle;
  return parts.join(' · ')+(cm.total>0&&cyc&&periodNow()==='career'?`${parts.length?' · ':''}${cyc}: ${m$(seatThisCycle(m,by))}`:'');
}
// This cycle's checks, for the hover card (from the corporate-PAC file), 0 when none.
function seatThisCycle(m,by){
  const cp=window.CORP_PACS;if(by==='corporate')return Number(cp?.people?.[m.id]?.[0])||0;
  const e=cp?.trackers?.[by]?.[m.id];if(!e)return 0;
  return Number(e[0]||0)+(routedFromPayments(cp)?Number(e[2]||0):0)+Number(e[3]||0);
}
const seatLookouts=new Map();
function seatStatus(m,by){
  const cm=careerMap(m,by);if(cm)return cm.total>0?'took':'none';
  if(by==='corporate')return corporateOf(m);
  const cp=window.CORP_PACS;
  // (a tracker the bulk file can't answer for yet, bulkUnread, goes by the profiles until the next run)
  if(noChecksAtAll(cp,m.id))return 'waiting';
  if(cp?.people?.[m.id]&&!bulkUnread(cp,by)){const e=cp.trackers[by][m.id];return e&&(Number(e[0])>0||routedFromPayments(cp)&&Number(e[2]||0)>0||Number(e[3]||0)>0)?'took':'none';}
  const s=byId[m.id];if(!s||s.basic||s.office)return 'waiting';
  if(!seatLookouts.has(s.id))seatLookouts.set(s.id,Object.fromEntries(lookouts(lookoutInputs(s,null,'this')).map(x=>[x.key,x.status])));
  return seatLookouts.get(s.id)[by]||'waiting';
}
// The seats still held by members taken off the site (they lost in 2026), until their term ends (a seat with no end
// date, like an appointed senator's, stays until the directory is rebuilt without them).
const lostSeats=info=>{const today=new Date().toISOString().slice(0,10);return (info?.lost||[]).filter(s=>!TERRITORIES.has(s.state)&&(!s.until||s.until>today));};
// The chambers as they sit from Jan. 3, 2027 (Nov. 19, 2026): the newly elected in their seats, the members leaving then
// out, and the House seats not called yet marked as such. Without the seats file (public/house-seats.json), the
// chambers as they sit now, with the seats of members who lost.
function nextChambers(){
  const seats=houseSeats();if(!seats)return null;
  const every=ALL.concat(BASIC_LIST),of=c=>every.filter(s=>nextOf(s)===c&&!(c==='H'&&TERRITORIES.has(s.state))).map(s=>({...s,newly:statusOf(s).has('new')}));
  return {S:of('S'),H:of('H'),pending:Object.entries(seats).filter(([,x])=>x.pending).map(([seat,x])=>({seat,state:seat.split('-')[0],why:x.pending}))};
}
function seatCharts(by){
  const next=nextChambers(),t=TRACKER[by],cp=window.CORP_PACS;
  const house=next?next.H:HOUSE.filter(m=>!TERRITORIES.has(m.state)),senate=next?next.S:SENATE;
  const houseLost=next?[]:lostSeats(window.HOUSE_INFO),senateLost=next?[]:lostSeats(window.SENATE_INFO),pending=next?next.pending:[];
  const what=t?`money from ${t.name}`:'corporate PAC money';
  const careerShown=(!!t||by==='corporate')&&careerDone(by)&&!!window.TRACKER_HISTORY?.trackers,when=careerShown?{career:'in their career',five:'in the last 5 years',cycle:'this election cycle'}[periodNow()]:'this cycle';
  const says={took:`took ${what} ${when}`,none:`took no ${what} ${when}`};
  const statusOf=m=>seatStatus(m,by);
  // How much: a continuous scale from light pink for less to red for more.
  const amountOf=seatShade==='amount'?m=>seatAmount(m,by):null;
  const amts=amountOf?[...house,...senate].filter(m=>statusOf(m)==='took').map(amountOf).filter(x=>x>0):[];
  const steps=amountSteps(amts);
  const fillOf=amountOf?(m,st)=>{if(st!=='took')return null;const x=amountOf(m);return x>0&&steps?stepColor(stepOf(x,steps),steps.count):'url(#seat-unk)';}:null;
  // The hover card always shows the amount, in either view.
  // The amounts are this cycle's only: the hover card says so, and for a lobby adds the member's career total from it
  // (public/tracker-history.json), so a member not up this cycle doesn't read as "never took any" (Dec. 15, 2026).
  const shadeOpts={amountFor:m=>seatAmount(m,by),tipOpts:{cycle:cp?.cycle||'',careerFor:m=>seatCareer(m,by),whenFor:m=>careerMap(m,by)?` (${periodShort[periodNow()]})`:` in ${cp?.cycle||''}`},...(amountOf?{fillOf,amountOf}:{})};
  const scale=amountOf&&steps?amountStepsBar(steps):'';
  const charts=[house.length&&seatChart(house,{total:435,rows:12,r0:66,r1:168,dot:4.3,label:'House',statusOf,says,lost:houseLost,pending,...shadeOpts}),
    senate.length&&seatChart(senate,{total:100,rows:5,r0:44,r1:100,dot:5.6,label:'Senate',statusOf,says,lost:senateLost,...shadeOpts})].filter(Boolean);
  const dot=k=>`<i class="seats-dot" style="background:${SEAT_COLORS[k]}"></i>`,party={D:'Democrats',I:'Independents',R:'Republicans'};
  const tookDot=amountOf?`<i class="seats-dot" style="background:linear-gradient(90deg in oklab,${SEAT_LOW},${SEAT_HIGH})"></i>`:dot('took');
  const legend=c=>[c.took&&`<span>${tookDot}${c.took} took</span>`,c.none&&`<span>${dot('none')}${c.none} none</span>`,c.waiting&&`<span>${dot('waiting')}${c.waiting} not read yet</span>`,c.pending&&`<span><i class="seats-dot seats-pending"></i>${c.pending} not called yet</span>`,c.lost&&`<span><i class="seats-dot seats-lost"></i>${c.lost} lost in 2026</span>`,c.vacant&&`<span><i class="seats-dot seats-vacant"></i>${c.vacant} vacant</span>`].filter(Boolean).join('');
  const any=charts.some(x=>x.counts.waiting),anyLost=charts.some(x=>x.counts.lost),anyPending=charts.some(x=>x.counts.pending),anyVacant=charts.some(x=>x.counts.vacant),cyc=cp?`${cp.cycle-1}–${cp.cycle}`:'this cycle',thru=cp?.through?` (through ${fmtDate(cp.through)})`:'';
  const counted=!t?'PAC checks from groups a corporation sponsors'
    :t.routed.length?`Checks from ${pacsOf(t)}${cp&&!(routedFromPayments(cp)&&cp.routed?.[by])?'':`, the gifts ${routedBy(t)} collected from donors and passed on to the campaign`}${t.donors?.length?`, and the ${t.donors.length} named donors' own checks`:''}`
    :`Checks from the PACs of ${ofTracker(t)} (its Tracker's list)`;
  // A lobby's maps count the career (Dec. 15, 2026): say what the number is made of.
  const hist=window.TRACKER_HISTORY,careerOn=(!!t||by==='corporate')&&!!hist?.trackers&&careerDone(by);
  const careerSaid=careerOn&&!t?`Career totals: PAC checks from groups a corporation sponsors to the member's campaigns in every cycle since ${hist.cycles[0]-1}, from the FEC${hist.through?` (through ${fmtDate(hist.through)})`:''}. Hover a seat for this cycle's own figure`:careerOn?`Career totals, counted the way TrackAIPAC counts them: checks from ${pacsOf(t)} to the member's campaigns in every cycle since ${hist.cycles[0]-1}${t.routed.length?`, the gifts ${routedBy(t)} collected from donors and passed on (since 2022)`:''}, the ads and mail its committees paid for in their favor, and the ads and mail they paid against the member's primary opponents (independent expenditures, which never go to the campaign), from the FEC${hist.through?` (through ${fmtDate(hist.through)})`:''}. ${t.donors?.length?`The ${t.donors.length} named donors' own checks aren't in the number.`:''} Hover a seat for this cycle's own figure`:'';
  const pn=periodNow(),careerSaid2=pn==='career'?careerSaid:careerSaid.replace(/^Career totals/,PERIODS.find(x=>x[0]===pn)[1]).replace(/in every cycle since \d+/g,`in ${PERIOD_WORDS[pn]}`).replace(/\.\s+Hover a seat for this cycle's own figure/,'. The Career total button counts every cycle since '+(hist?.cycles?.[0]-1)+'. Hover a seat for the exact figure').replace(/\(since 2022\)/,'');
  const said=careerOn?careerSaid2:cp&&t&&bulkUnread(cp,by)?`${counted}, this cycle. The FEC's files on hand were read before Big Pharma and Health Insurers + PBMs became two trackers (Nov. 18, 2026), so only the full profiles are colored until the next npm run corporate:pacs`
    :cp?`${counted}, ${cyc}, from the FEC${thru}${t&&t.routed.length&&!cp.routed?.[by]?`. The gifts ${routedBy(t)} passed on aren't all counted yet (they need the FEC key in .dev.vars, and a run that reads every one of them)`:''}`
    :`${counted}, this cycle. The FEC's files haven't been read yet (npm run corporate:pacs), so only the full profiles are colored`;
  if(seatView==='map'){
    if(!SEAT_GEO){Promise.all(['/us-states.json','/us-districts.json'].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json();}))).then(([g,d])=>{SEAT_GEO={g,d};},()=>{SEAT_GEO={failed:true};}).then(()=>{const b=document.getElementById('seats-body');if(b)b.innerHTML=seatCharts(seatBy);});return '<p class="seats-note">Loading the maps…</p>';}
    if(SEAT_GEO.failed)return '<p class="seats-note">The maps didn\'t load. The seating charts (Seats) show the same seats.</p>';
    // Who holds each district: house-seats.json from Jan. 3, 2027; without it, the members sitting now.
    const distSeats=houseSeats()||Object.fromEntries(house.map(m=>[`${m.state}-${Number(m.district)||0}`,{id:m.id}]));
    const [hc,sc]=[charts.find(x=>x.label==='House'),charts.find(x=>x.label==='Senate')];
    const zoomSel=`<label class="seats-zoom"><span class="sr-only">Zoom to a state</span><select id="seats-zoom"><option value="">All states</option><optgroup label="Cities">${Object.entries(METROS).map(([k,[n]])=>`<option value="${k}"${k===seatZoom?' selected':''}>${n}</option>`).join('')}</optgroup><optgroup label="States">${Object.keys(SEAT_GEO.d.districts).map(k=>k.split('-')[0]).filter((v,i,a)=>a.indexOf(v)===i).filter(st=>Object.keys(SEAT_GEO.d.districts).filter(k=>k.startsWith(st+'-')).length>1).sort().map(st=>`<option value="${st}"${st===seatZoom?' selected':''}>${esc(STATE_NAMES[st]||st)}</option>`).join('')}</optgroup></select></label>`;
    const fig=(x,map,extra='')=>`<figure><figcaption><span>${x.label}${tookShare(x.counts)?` <span class="seats-share">(${tookShare(x.counts)})</span>`:''}</span>${extra}</figcaption>${map}<div class="seats-party">${x.parties.map(([p,n])=>`${party[p]} ${n}`).join(' · ')}</div><div class="seats-legend">${legend(x.counts).replace('seats-dot seats-pending','seats-dot seats-hatch')}</div></figure>`;
    return `<div class="seats-row"><div class="seats-maps">${hc?fig(hc,houseMap(SEAT_GEO.d,SEAT_GEO.g,house,distSeats,{statusOf,says,zoom:seatZoom,...shadeOpts}),zoomSel):''}${sc?fig(sc,senateMap(SEAT_GEO.g,senate,{statusOf,says,...shadeOpts})):''}</div>${scale}</div>
    <p class="seats-note">${tookDot}Took ${esc(what)}${amountOf?' (redder means more, in six dollar steps; striped: took some, amount not on file yet)':''} · ${dot('none')}None${any?` · ${dot('waiting')}Not read yet`:''}${anyPending?` · <i class="seats-dot seats-hatch"></i>Not called yet (a recount, a runoff or a count still going)`:''}. ${esc(said)}. Senate: each state is split down its middle into its two seats, the Democrat or independent on the left as in the seating chart; the small Northeastern states are repeated as boxes on the right. House: every district as drawn for the 2026 elections; pick a state to zoom in on small districts. Each seat opens its member's profile. Map: US Census Bureau boundaries.</p>`;
  }
  return `<div class="seats-row"><div class="seats-charts">${charts.map(x=>`<figure><figcaption>${x.label}${tookShare(x.counts)?` <span class="seats-share" title="Of the members read, the share who ${esc(says.took)}">(${tookShare(x.counts)})</span>`:''}</figcaption>${x.svg}<div class="seats-party">${x.parties.map(([p,n])=>`${party[p]} ${n}`).join(' · ')}</div><div class="seats-legend">${legend(x.counts)}</div>
      <p class="sr-only">${x.label}: ${tookShare(x.counts)?`${tookShare(x.counts)} took ${what}; `:''}${x.counts.took} took ${what}, ${x.counts.none} took none, ${x.counts.waiting} not read yet, ${x.counts.pending?`${x.counts.pending} seats not called yet, `:''}${x.counts.lost?`${x.counts.lost} still held by members who lost in 2026, `:''}${x.counts.vacant} vacant seats.</p></figure>`).join('')}</div>${scale}</div>
    <p class="seats-note">${tookDot}Took ${esc(what)}${amountOf?' (redder means more; striped: took some, amount not on file yet)':''} · ${dot('none')}None${any?` · ${dot('waiting')}Not read yet`:''}${anyVacant?` · <i class="seats-dot seats-vacant"></i>Vacant seat`:''}${anyPending?` · <i class="seats-dot seats-pending"></i>Not called yet (a recount, a runoff or a count still going)`:''}${anyLost?` · <i class="seats-dot seats-lost"></i>Still held by a member who lost in 2026, until they leave office (taken off this site, so not read)`:''}. ${esc(said)}.${next?' Each chamber as it sits from Jan. 3, 2027: the newly elected in their seats, the members leaving then left out.':''} Democrats on the left, Republicans on the right; each dot opens their profile.</p>`;
}
function seatsBlock(){
  if(!SENATE.length&&!HOUSE.length)return '';
  return `<section class="seats" aria-labelledby="seats-h"><div class="seats-head"><div class="page-eyebrow" id="seats-h">WHO TAKES MONEY FROM</div>
    <label class="seats-filter"><span class="sr-only">Whose money</span><select id="seats-by">${SEAT_BY.map(([k,n])=>`<option value="${k}"${k===seatBy?' selected':''}>${esc(n)}</option>`).join('')}</select></label><div class="cg-seg seats-viewseg" role="group" aria-label="Show as"><button type="button" data-seats-view="chart" aria-pressed="${seatView==='chart'}">Seats</button><button type="button" data-seats-view="map" aria-pressed="${seatView==='map'}">Map</button></div><div class="cg-seg seats-viewseg seats-shadeseg" role="group" aria-label="Color by"><button type="button" data-seats-shade="took" aria-pressed="${seatShade==='took'}">Took or not</button><button type="button" data-seats-shade="amount" aria-pressed="${seatShade==='amount'}">How much</button></div>${periodSwitch('data-seats-period','seats-periodseg')}</div>
    <div id="seats-body" aria-live="polite">${seatCharts(seatBy)}</div></section>`;
}
// The Seats | Map switch, the Took or not | How much switch, and the House map's zoom.
// The hover card on a seat (charts and maps): their name and party letter, the amount below. The seat's own <title> is
// set aside while the card shows, so the browser's tooltip doesn't show too; a click opens the profile as before.
(()=>{
  let tip=null,on=null,held=null;
  const hide=()=>{if(tip)tip.hidden=true;if(on&&held)on.prepend(held);on=null;held=null;};
  document.addEventListener('mouseover',e=>{
    const el=e.target.closest?.('.seats [data-tip-name]');if(!el){if(on)hide();return;}if(el===on)return;hide();
    if(!tip){tip=document.createElement('div');tip.className='seats-tip';tip.setAttribute('role','tooltip');document.body.append(tip);}
    const t=el.querySelector('title');if(t){held=t;t.parentNode.removeChild(t);}on=el;
    const p=el.dataset.tipParty;tip.innerHTML=`<b>${esc(el.dataset.tipName)}${p?` (${esc(p)})`:''}</b>${el.dataset.tipAmt?`<span${/\((career|last 5 years|this cycle)\)$/.test(el.dataset.tipAmt)?' class="seats-tip-career"':''}>${esc(el.dataset.tipAmt)}</span>`:''}${el.dataset.tipCareer?`<span>${esc(el.dataset.tipCareer)}</span>`:''}`;tip.hidden=false;
  });
  document.addEventListener('mousemove',e=>{if(!on||!tip)return;const w=tip.offsetWidth,h=tip.offsetHeight;
    tip.style.left=Math.min(e.clientX+14,window.innerWidth-w-8)+'px';tip.style.top=(e.clientY-h-12<4?e.clientY+18:e.clientY-h-12)+'px';});
  window.addEventListener('scroll',hide,{passive:true});
})();
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-seats-period]');if(!b)return;moneyPeriod=b.dataset.seatsPeriod;document.querySelectorAll('[data-seats-period]').forEach(x=>x.setAttribute('aria-pressed',x===b));const c=document.getElementById('seats-body');if(c)c.innerHTML=seatCharts(seatBy);});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-seats-shade]');if(!b)return;seatShade=b.dataset.seatsShade;document.querySelectorAll('[data-seats-shade]').forEach(x=>x.setAttribute('aria-pressed',x===b));const c=document.getElementById('seats-body');if(c)c.innerHTML=seatCharts(seatBy);});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-seats-view]');if(!b)return;seatView=b.dataset.seatsView;document.querySelectorAll('[data-seats-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));const c=document.getElementById('seats-body');if(c)c.innerHTML=seatCharts(seatBy);});
document.addEventListener('change',e=>{if(e.target?.id!=='seats-zoom')return;seatZoom=e.target.value;const b=document.getElementById('seats-body');if(b)b.innerHTML=seatCharts(seatBy);});
document.addEventListener('change',e=>{if(e.target?.id!=='seats-by')return;seatBy=e.target.value;const b=document.getElementById('seats-body');if(b)b.innerHTML=seatCharts(seatBy);});

function renderHome(){
  const nS=ALL.filter(s=>s.chamber==='S'&&(!s.cand||s.senInc)).length, nH=MEM.filter(s=>s.chamber==='H').length, nC=CANDS.filter(s=>!s.senInc).length, nComp=DATA.races.filter(r=>r.chamber==='S'&&r.competitive).length;
  app.innerHTML=`
  <section class="hero ledger-hero${FEATURED.length?' hero-feat':''}">
    <div class="hero-text">
    <div class="page-eyebrow">PUBLIC RECORDS. PERSONAL PERSPECTIVE.</div>
    <h1>Follow the money.<br><span>Check the record.</span></h1>
    <p class="lede">Find your alignment. Explore the people, promises and public records of the members of Congress and the newly elected.</p>
    <div class="hero-stats"><a href="#senate"><b>${SENATE.length}</b><span>Sitting senators</span></a><a href="#house"><b>${HOUSE.length}</b><span>House members</span></a><a href="#align"><b>${ISS.length}</b><span>Issues to explore</span></a></div>
    <div class="row hero-actions"><a class="cta" href="#align">Set my priorities <span aria-hidden="true">→</span></a><a class="hero-secondary" href="#method">How the grades work ↗</a></div>
    <details class="coverage-details"><summary>About the research <span>Snapshot: ${esc(DATA.asof)}</span></summary>
    ${points([
      ['Who is covered',`${nS} senators and ${nH} House members on the November 3, 2026 ballot, their ${CANDS.filter(c=>!c.openSeat&&!c.senInc&&!c.resultsOnly).length} opponents, and ${CANDS.filter(c=>c.openSeat&&!c.resultsOnly).length} nominees for ${DATA.races.filter(r=>r.open).length} open Senate seats.${CANDS.some(c=>c.resultsOnly)?` Since the election, ${CANDS.filter(c=>c.resultsOnly).length} winners of races shown with results only have profiles too.`:''} That includes all ${nComp} Senate races rated competitive by Cook, Inside Elections or Sabato.`],
      DATA.election&&['November 3 results',resultsLine()],
      ['Where it comes from','FEC filings, roll-call votes, state legislative records, ethics findings and court records. Every entry links to its source.'],
      ['What each profile shows',"Their record, the money their campaign raised, outside groups' spending for and against them (kept separate), and their statements checked against their actions."],
      ['Scores','Ideology (a position, not a grade) and five grades: Trustworthy, Effectiveness, Big Money Independence, Ethics Record and Working Families First. "Not graded" means required evidence is missing, never a zero.'],
      SENATE.length&&['Every senator',`<a href="#senate">The ${SENATE.length} sitting senators who didn't lose in 2026</a>, with a basic profile for each one not in these races.`],
      HOUSE.length&&['Every House member',`<a href="#house">The ${HOUSE.length} House members who didn't lose in 2026</a>, the same way.`]],'lede-pts')}</details>
    ${seatsBlock()}
    </div>
    ${FEATURED.length?`<aside class="hero-side" aria-label="Featured profile">${FEATURED.map(featuredCard).join('')}</aside>`:''}
    <div class="toolbar">
      <div class="search"><input id="q" type="search" placeholder="Search by name, state or district" aria-label="Search members"></div>
      <label class="small muted">Sort <select id="hsort" aria-label="Sort candidates"><option value="">Default</option><option value="out">Most outside money</option><option value="camp">Most campaign money</option><option value="name">Name</option></select></label>
    </div>
  </section>
  <section class="upd" id="home-updates" aria-label="Latest updates" hidden></section>
  <div class="directory-heading"><div><div class="page-eyebrow">THE PEOPLE BEHIND THE RECORD</div><h2>Explore profiles</h2></div><span id="profile-count" class="small muted" role="status"></span></div>
  <div class="directory-filters" id="hfilters">${homeDropdowns()}</div>
  <div class="grid hc-grid" id="cards"></div>
  <div class="hc-more" id="cards-more" hidden><button type="button" class="hero-secondary"></button></div>
  <details class="directory-method"><summary>How the six scores work</summary>${gradeHow()}</details>
  <section class="section">
    <div class="cols">
      <div class="card"><h3>Compare the record</h3><p class="small" style="margin-top:6px">How Senate and House members voted on major bills since 2021, with their ideology and money side by side.</p><a class="cta" href="#compare">Open the comparison</a></div>
      <div class="card"><h3>How the numbers work</h3><p class="small" style="margin-top:6px">Every rule, every source and every known gap, in one place.</p><a class="cta" href="#method">Read the methodology</a></div>
    </div>
  </section>`;
  const cards=$('#cards');
  const draw=q=>{
    q=(q||'').trim().toLowerCase();
    const list=ALL.concat(BASIC_LIST).filter(s=>inPosition(s,homeCh,homeStatus)&&(!homeParty||s.party===homeParty)&&inStatus(s,homeStatus)&&(!q||[s.name,s.state,s.stateName,s.district||'',s.cand?(s.openSeat?`${s.chamber==='S'?'senate':'house'} candidate open seat`:'challenger '+(s.chamber==='S'?'senate':'house')):s.chamber==='S'?'senate senator':'house representative',partyName(s.party)].join(' ').toLowerCase().includes(q)));
    // Basic profiles have no reviewed money, so they sort after everyone with it.
    const key={out:s=>s.basic?1:-(s.out.for.total+s.out.against.total),camp:s=>s.basic||s.camp.missing?1:-s.camp.receipts,name:s=>s.short+' '+s.name}[homeSort];
    if(key)list.sort((x,y)=>{const a=key(x),b=key(y);return typeof a==='number'?a-b:String(a).localeCompare(String(b))});
    $('#profile-count').textContent=`${list.length} profiles · reviewed and basic coverage labeled`;
    homeCards(cards,list);
  };
  draw('');
  $('#q').addEventListener('input',e=>draw(e.target.value));
  const hs=$('#hsort');hs.value=homeSort;hs.addEventListener('change',e=>{homeSort=e.target.value;draw($('#q').value);});
  bindDropdowns($('#hfilters'),(k,v)=>{if(k==='c')homeCh=v;else if(k==='p')homeParty=v;else homeStatus=v;$('#hfilters').innerHTML=homeDropdowns();draw($('#q').value);});
  fillFeatured();const side=$('.hero-side');if(side)fillWealth(side);
  // The Latest updates cards (public/ticker.js): races, grades, super PACs, promises, legal cases, PAC checks, FEC reports and net worth.
  import('./ticker.js').then(t=>t.mountCards($('#home-updates'),{research:window.DATA,log:window.SCOREMIGRATIONS,ratings:window.GROUP_RATINGS,news:window.NEWS,people:t.pagePeople(window),portraits:window.PORTRAITS})).catch(()=>{});
  for(const host of [cards,$('.hero-side')].filter(Boolean)){
    host.addEventListener('click',e=>{const c=e.target.closest('.sen-card');if(c)location.hash=c.dataset.id;});
    host.addEventListener('keydown',e=>{const c=e.target.closest('.sen-card');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();location.hash=c.dataset.id;}});
  }
}

// The home page's cards, a batch at a time (since Nov. 21, 2026): the first HOME_FIRST at once, then HOME_BATCH more each
// time the end of the list comes near, or the "Show more" button is pressed. Drawing all 600 cards at once (about 48,000
// elements, each card working out its six scores) took about 10 seconds on a phone. Each batch's money and disclosure
// tiles are filled as it's added. A new search, sort or filter starts the list over.
const HOME_FIRST=24,HOME_BATCH=48;let homeObserver=null;
function homeCards(cards,list){
  homeObserver?.disconnect();homeObserver=null;
  const more=$('#cards-more'),btn=more?.querySelector('button');let i=0;
  cards.innerHTML=list.length?'':'<p class="muted">No one matches that search.</p>';
  const next=()=>{
    const part=list.slice(i,i+(i?HOME_BATCH:HOME_FIRST));if(!part.length)return;i+=part.length;
    // display: contents, so the batch's cards sit in the grid like the others
    const wrap=document.createElement('div');wrap.className='hc-batch';wrap.innerHTML=part.map(s=>s.basic?basicCard(s):homeCard(s)).join('');
    cards.appendChild(wrap);fillBasic(wrap);fillWealth(wrap);
    const left=list.length-i;
    if(more){more.hidden=!left;if(btn)btn.textContent=`Show ${Math.min(left,HOME_BATCH)} more (${left} left)`;}
    if(!left){homeObserver?.disconnect();homeObserver=null;}
  };
  if(btn)btn.onclick=next;
  next();
  if(more&&i<list.length&&'IntersectionObserver' in window){
    // After each batch the marker is observed afresh, so it's checked again even if it never left the margin.
    homeObserver=new IntersectionObserver((es,ob)=>{if(!es.some(e=>e.isIntersecting))return;next();if(ob===homeObserver&&i<list.length){ob.unobserve(more);ob.observe(more);}},{rootMargin:'1200px 0px'});homeObserver.observe(more);
  }
}
// The home page's three filters, each a dropdown: Political Position, Party and Status, with each choice's count.
function homeDropdowns(){
  const every=ALL.concat(BASIC_LIST),pos=chamberChoices();
  const parties=[['','All parties'],['D','Democrats'],['R','Republicans'],['I','Independents']];
  // Each choice's count, with the other two filters as they are.
  const n=(c,p,st)=>every.filter(s=>inPosition(s,c,st)&&(!p||s.party===p)&&inStatus(s,st)).length;
  const menus=[
    ['c','Political Position',homeCh,pos.map(([k,l])=>[k,l,POS_NOTES[homeStatus]?.[k]||POS_NOTES[''][k],n(k,homeParty,homeStatus)])],
    ['p','Party',homeParty,parties.map(([k,l])=>[k,l,'',n(homeCh,k,homeStatus)])],
    ['s','Status',homeStatus,STATUS_CHOICES.map(([k,l,d])=>[k,l,d,n(homeCh,homeParty,k)])]];
  return ddMenus(menus);
}
// Dropdowns: [[key, label, current value, [[value, label, note, count]]]], one menu each (bindDropdowns opens them).
function ddMenus(menus){
  return menus.map(([k,label,cur,opts])=>{const pick=opts.find(o=>o[0]===cur)||opts[0];
    return `<div class="hdd" data-k="${k}"><button type="button" class="hdd-b${cur?' on':''}" aria-haspopup="listbox" aria-expanded="false"><span class="hdd-k">${esc(label)}:</span> ${esc(pick[1])}${cur?` <span class="seg-n">${pick[3]}</span>`:''} <span class="hdd-car" aria-hidden="true">▾</span></button>
      <div class="hdd-menu" role="listbox" aria-label="${esc(label)}" hidden>${opts.map(([v,l,d,n])=>`<button type="button" role="option" class="hdd-opt" data-v="${esc(v)}" aria-selected="${v===cur}"><span class="hdd-ck" aria-hidden="true">${v===cur?'✓':''}</span><span>${esc(l)}${d?`<small>${esc(d)}</small>`:''}</span><span class="hdd-n">${n}</span></button>`).join('')}</div></div>`;}).join('');
}
// Opens one dropdown at a time; a choice calls pick(key, value). Escape or a click outside closes it.
function bindDropdowns(host,pick){
  const close=()=>host.querySelectorAll('.hdd').forEach(d=>{d.querySelector('.hdd-menu').hidden=true;d.querySelector('.hdd-b').setAttribute('aria-expanded','false');});
  host.addEventListener('click',e=>{
    const opt=e.target.closest('.hdd-opt');if(opt){const d=opt.closest('.hdd');close();pick(d.dataset.k,opt.dataset.v);host.querySelector(`.hdd[data-k="${d.dataset.k}"] .hdd-b`)?.focus();return;}
    const b=e.target.closest('.hdd-b');if(!b)return;const m=b.nextElementSibling,open=m.hidden;close();
    if(open){m.hidden=false;b.setAttribute('aria-expanded','true');(m.querySelector('[aria-selected="true"]')||m.querySelector('.hdd-opt'))?.focus();}});
  host.addEventListener('keydown',e=>{
    if(e.key==='Escape'){const d=e.target.closest('.hdd');close();d?.querySelector('.hdd-b')?.focus();return;}
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&e.target.closest('.hdd-menu')){e.preventDefault();const o=[...e.target.closest('.hdd-menu').querySelectorAll('.hdd-opt')],i=o.indexOf(e.target);o[(i+(e.key==='ArrowDown'?1:-1)+o.length)%o.length]?.focus();}});
  document.addEventListener('click',e=>{if(!host.isConnected)return;if(!e.target.closest('#'+host.id))close();});
}

// ---------- profile ----------
// Overview, then one tab per home-card grade, then the money.
const TABS=[['overview','Overview'],['ideology','Ideology'],['word','Trustworthy'],['showsup','Effectiveness'],['unbought','Big Money Independence'],['aboveboard','Ethics Record'],['peoplefirst','Working Families First']];
const tabsFor=s=>TABS;
const PANES={ideology:(...a)=>paneIdeology(...a),word:(...a)=>paneWord(...a),showsup:(...a)=>paneShowsUp(...a),unbought:(...a)=>paneUnbought(...a),aboveboard:(...a)=>paneAboveBoard(...a),peoplefirst:(...a)=>panePeopleFirst(...a),overview:(...a)=>paneOverview(...a),integrity:(...a)=>paneIntegrity(...a),match:(...a)=>paneMatch(...a),promises:(...a)=>panePromises(...a),ethics:(...a)=>paneEthics(...a),pvp:(...a)=>panePvp(...a),finance:(...a)=>paneFinance(...a),legislation:(...a)=>paneLegislation(...a),sources:(...a)=>paneSources(...a)};
// A member-elect's details (a basic profile marked "elect"): when they take office, the race they won and the report of
// it, their background, and the links.
function electDetails(s){
  return `<div class="meta"><div><span>Takes office</span>${esc(fmtDate(s.takesOffice))} · ${esc(s.seat)}</div>
    <div><span>November 3, 2026 result</span>${esc(ballotLine(s))}${s.how?' · '+esc(s.how):''} ${resultSrc(s.call)}</div>
    <div class="roles"><span>Background</span>${esc(s.background||'Not listed')}${s.born?` · born ${esc(s.born)}`:''}</div>
    <div><span>Identifiers</span>${s.fecCand?'FEC '+esc(s.fecCand):'Not found in the FEC\'s files'}</div></div>
    <div class="links row">${s.fecCand?`<a href="${fecCandUrl(s.fecCand)}" target="_blank" rel="noopener">FEC candidate summary ↗</a>`:''}${s.list?`<a href="${esc(s.list.u)}" target="_blank" rel="noopener">Wikipedia's list of new members ↗</a>`:''}<a href="#house">All House members →</a></div>`;
}
// Shared profile presentation. The evidence panes and scorer remain the source of truth.
const profileAmount=n=>n==null?'Not available':Math.abs(n)>=1e6?'$'+(n/1e6).toFixed(2)+'M':fmtFull(n);
const FACT_TIPS={"Raised": "All the money the campaign took in during these dates, from individuals, PACs, the party and the candidate's own money.", "Cash on hand": "Money the campaign has in the bank as of its latest report.", "Spent": "All the money the campaign paid out during these dates, on staff, ads, travel, fundraising and gifts to other campaigns.", "Net worth": "Their assets minus their debts, from their latest annual financial disclosure.", "Stocks held": "Shares of individual companies they, their spouse or their dependent children own, from the same disclosure.", "Stock trades": "How many individual stock trades they reported buying or selling."};
const FACT_NOTES={'Cash on hand':"It's a snapshot on one date, not a total.",'Spent':'It can be more than "Raised" when the campaign spends money saved from earlier years.','Net worth':"It's a range because officials only report values in wide brackets, like $1M–$5M.",'Stocks held':"Mutual funds and index funds don't count.",'Stock trades':'Members of Congress must report each one within 45 days.'};
const factLabel=l=>FACT_TIPS[l]?`<span class="org" data-tip-fact data-tip-name="${esc(l)}"${FACT_NOTES[l]?` data-tip-note="${esc(FACT_NOTES[l])}"`:''} data-tip="${esc(`${l}: ${FACT_TIPS[l]}`)}">${l}</span>`:l;
function profileHeader(s,showFacts=false){
  const basic=!!s.basic,c=s.camp&&!s.camp.missing&&!s.office?s.camp:null;
  const photo=portrait(s), office=s.elect?'U.S. House (member-elect)':basic?(s.chamber==='H'?(s.delegate?'U.S. House (delegate)':'U.S. House'):'U.S. Senate'):s.office?'President':s.chamber==='S'?'U.S. Senate':'U.S. House', res=!basic&&!s.office&&personResult(s);
  const compareHref=s.office?'#home':s.chamber==='H'?'#compare-house':'#compare-senate';
  const details=s.elect?electDetails(s):basic?`<div class="meta"><div><span>In the ${s.chamber==='H'?'House':'Senate'} since</span>${esc(monthYear(s.since))}${s.chamber==='H'?` · ${esc(s.seat)}${s.delegate?' (non-voting delegate)':''}`:''}</div><div><span>2026 ballot</span>${esc(ballotLine(s))}${offBallot(s)?` · next election ${s.nextElection}`:''}</div><div class="roles"><span>Committees / roles</span>${esc(committeesOf(s).map(x=>fullCommittee(x.id)).filter((x,i,a)=>a.indexOf(x)===i).map(id=>COMMITTEES.committees[id]?.name||id).join('; ')||'None listed')}</div><div><span>Identifiers</span>${s.fecCand?'FEC '+esc(s.fecCand)+' · ':''}Bioguide ${esc(s.bioguide)}${s.lis?' · LIS '+esc(s.lis):''}</div></div><div class="links row">${s.fecCand?`<a href="${fecCycleUrl(s.fecCand,s.nextElection)}" target="_blank" rel="noopener">FEC candidate summary ↗</a>`:''}<a href="${cgUrl(s)}" target="_blank" rel="noopener">Congress.gov member page ↗</a>${s.site?`<a href="${esc(s.site)}" target="_blank" rel="noopener">Official site ↗</a>`:''}${s.chamber==='H'?'<a href="#house">All House members →</a>':'<a href="#senate">All senators →</a>'}</div>`:`
    <div class="meta">
      <div><span>${s.office?'In office':s.cand?'Current or most recent role':'In the '+CH[s.chamber].name+' since'}</span>${esc(s.since)}</div>
      ${s.office?`<div><span>2026 ballot</span>${esc(s.seat)}</div>`:`<div><span>2026 ${s.cand?'opponents':'opponent'}</span>${esc(s.opponent)}</div>`}
      ${res?`<div><span>November 3, 2026 result</span>${esc(res.text)} ${resultSrc(res.src)}</div>`:''}
      <div class="roles"><span>${s.cand?'Offices held':'Committees / roles'}</span>${esc(s.roles||'None')}</div>
      <div><span>Identifiers</span><span class="mono" style="display:inline;color:var(--ink-2);text-transform:none;letter-spacing:0;font-size:.82rem">FEC ${esc(s.fecCand)}${s.office&&s.fecCmte?' · committee '+esc(s.fecCmte):''}${s.bioguide?' · Bioguide '+esc(s.bioguide):''}</span></div>
    </div>
    <div class="links row">
      <a href="${fecCandUrl(s.fecCand)}" target="_blank" rel="noopener">FEC candidate summary ↗</a>
      ${s.bioguide?`<a href="${cgUrl(s)}" target="_blank" rel="noopener">Congress.gov member page ↗</a>`:''}
      ${s.site?`<a href="${esc(s.site)}" target="_blank" rel="noopener">${s.cand&&!s.office?'Campaign site':'Official site'} ↗</a>`:''}
      <a href="#${s.id}-sources">All sources for this profile →</a>
    </div>

  `;
  return `<header class="phead profile-hero" data-party="${esc(s.party)}">
    <div class="profile-main"><div class="profile-photo">${photo}</div><div class="profile-identity">
      <div class="page-eyebrow">${s.elect?'HOUSE · MEMBER-ELECT':basic?(s.chamber==='H'?'HOUSE DIRECTORY':'SENATE DIRECTORY'):'THE PUBLIC RECORD'}</div><h1>${esc(s.name)}</h1>
      <p class="profile-office">${partyName(s.party)} · ${esc(s.stateName||s.state||'United States')}${s.chamber==='H'?' · '+esc(s.basic?s.seat:s.district):''} · ${office}</p>
      <div class="row"><span class="chip ${basic?'ghost':'profile-reviewed'}">${basic?'Basic profile · not yet reviewed':'Reviewed research'}</span><span class="small muted">${esc(s.elect?'Takes office '+fmtDate(s.takesOffice):basic?'Term ends '+fmtDate(s.termEnd):termNow(s)||'')}</span></div>
      ${res?`<p class="small profile-result">${resultChip(res.o)} ${esc(res.after)} <span class="muted">(${esc(RESULTS_ASOF())})</span></p>`:''}
      ${s.cand?`<p class="small profile-background">${esc(s.status||s.background||'')}</p>`:''}
    </div><div class="profile-actions"><a class="profile-compare" href="${compareHref}">${s.office?'Explore people':'Compare'}</a><button class="profile-share" type="button">Share scorecard <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M11 3h6v6M17 3l-8 8M8 4H4v12h12v-4"/></svg></button></div></div>
    ${showFacts?`<div class="profile-facts">${c?[['Raised',c.receipts],['Cash on hand',c.cash],['Spent',c.disbursements]].map(([label,n])=>`<div class="profile-fact"><span>${factLabel(label)}</span><b title="${esc(n==null?'Not available':fmtFull(n))}">${profileAmount(n)}</b></div>`).join(''):`<div class="profile-fact profile-fact-empty"><span>${s.office?'Officeholder profile':'Campaign records'}</span><b>${s.office?'Not on the 2026 ballot':basic?'Awaiting reviewed data':'No FEC report available'}</b></div>`}</div>
    <p class="profile-period small muted">${c?`Campaign filings: ${period(c.start,c.end)}${c.src?` · <a href="${esc(c.src)}" target="_blank" rel="noopener">FEC source ↗</a>`:''}`:basic?'Official records remain available in the tabs below.':esc(s.seat||'Campaign records are on the Money & Influence tab.')}</p>
    ${s.office?'':wealthRowHTML(s,'loading')}
    `:''}
    <details class="profile-details"><summary>Biography, committees & source links</summary>${s.cand?`<p class="small">${esc(s.status||'')}${s.statusSrc?` <a href="${esc(s.statusSrc.u)}" target="_blank" rel="noopener">${esc(s.statusSrc.t)} ↗</a>`:''}</p>${s.background?`<p class="small muted">${esc(s.background)}</p>`:''}`:''}${details}</details>
  </header>`;
}
// Net worth, Stocks held and Stock trades, under Raised / Cash on hand / Spent: the same figures as the boxes over the
// Big Money Independence tab's "Net Worth & Stocks History Over Time" (public/wealth-timeline.js: wealthTimeline, then headerWealth),
// so the two always agree. st: 'loading', 'offline', or what headerWealth returned (null: nothing read yet). Shown only.
const signedMoney=n=>n<0?`−${fmt$(-n)}`:fmt$(n);
function wealthRange(low,high){
  if(low==null&&high==null)return null;
  if(high==null)return {html:`${signedMoney(low)}+`,title:`${fmtFull(low)} or more`};
  if(low==null)return {html:`Up to ${signedMoney(high)}`,title:`${fmtFull(high)} or less`};
  if(low===high)return {html:signedMoney(low),title:fmtFull(low)};
  return {html:`${signedMoney(low)}<span class="to">–</span>${signedMoney(high)}`,title:`${fmtFull(low)} to ${fmtFull(high)}`};
}
function wealthRowHTML(s,st){
  // --n: the value's length, so its text can shrink to fit a narrow box (remake.css) while the box keeps its height.
  const box=(label,v,wait)=>{const html=v?.html??esc(v),n=html.replace(/<[^>]+>/g,'').replace(/&[a-z#0-9]+;/g,'x').length;
    return `<div class="profile-fact${wait?' pw-wait':''}"><span>${factLabel(label)}</span><b${v?.title?` title="${esc(v.title)}"`:''}><span class="pw-v" style="--n:${n}">${html}</span></b></div>`;};
  const row=(boxes,note)=>`<div id="profile-wealth"><div class="profile-facts profile-wealth">${boxes.join('')}</div><p class="profile-wealth-note">${note}</p></div>`;
  const all=(text,note)=>row([box('Net worth',text,true),box('Stocks held',text,true),box('Stock trades',text,true)],note);
  if(st==='loading')return all('…','Reading their financial disclosures…');
  if(st==='offline')return all('Not available','The update service is offline, so their financial disclosures can\'t be read right now.');
  if(!st)return all('Not read yet','Waiting for their annual financial disclosure and stock trade reports.');
  const L=st.net,k=st.stocks,t=st.trades,noReport=st.reports?'Can\'t read':'Not read yet';
  const net=L?wealthRange(L.low,L.high):null;
  const stocks=!L?null:!k?{html:'Can\'t read',wait:true}:k.count===0?{html:'None',title:'No individual stocks on the report'}:{html:`~${fmt$(k.value)}${k.open?'+':''}`,title:`About ${fmtFull(k.value)}${k.open?' or more':''}: the middle of each stock's range on the form`};
  const trades=t.trades>0?{html:String(t.trades)}:t.partial?null:{html:'0'};
  const notes=[L?`${esc(st.year)} annual financial disclosure`:st.reports?'Their annual report was filed on paper or can\'t be read automatically':'No annual report read yet',
    k?.count?`${k.count} stock${k.count===1?'':'s'} or option${k.count===1?'':'s'}`:k?.count===0?'no individual stocks':'',
    t.trades?`${t.trades} trade${t.trades===1?'':'s'} since ${esc(t.since)}: ${t.buys} buy${t.buys===1?'':'s'}, ${t.sells} sell${t.sells===1?'':'s'}${t.late?`, ${t.late} reported late`:''}${t.partial?' (not every trade report read yet)':''}`:t.partial?'stock trade reports not read yet':'no stock trades reported',
    `<a href="#${esc(s.id)}-timeline">Trades →</a>`,st.url?`<a href="${esc(st.url)}" target="_blank" rel="noopener">Report ↗</a>`:''].filter(Boolean);
  return row([net?box('Net worth',net):box('Net worth',L?'Can\'t tell':noReport,true),stocks?box('Stocks held',stocks,stocks.wait):box('Stocks held',noReport,true),trades?box('Stock trades',trades):box('Stock trades','Not read yet',true)],notes.join(' · '));
}
async function fillWealthHeader(s){
  if(!document.getElementById('profile-wealth'))return;
  const d=await window.RecordLive.disclosure(s.id,s.chamber);
  const el=document.getElementById('profile-wealth');if(!el||!location.hash.startsWith('#'+s.id))return;
  el.outerHTML=wealthRowHTML(s,d?wealthOf(s,d):'offline');
  bindTips(document.getElementById('profile-wealth'));
  if(flapOn)splitFlap(document.getElementById('profile-wealth'),'wealth');
}
// Net worth, stocks held and trades from their disclosures (d: RecordLive.disclosure), for the profile's top and the
// share card. The trades carry the trade reports' gap, as the timeline's own note does, unless the reviewed trades
// cover them.
function wealthOf(s,d){
  const why=s.chamber&&d.trades?.why&&!SCORER.reviewedTrades(s).covered?d.trades.why:null;
  return headerWealth(wealthTimeline(d.netWorth,timelineTrades(s,d)),{tradesWhy:why});
}
// The same three numbers as the profile's top boxes (wealthRowHTML), as plain text for the share card, each with a
// short note under it.
function wealthCard(st){
  const all=(value,sub)=>({items:['Net worth','Stocks held','Stock trades'].map((label,i)=>({label,value,wait:true,sub:i?'':sub}))});
  if(st==='offline')return all('Not available','update service offline');
  if(!st)return all('Not read yet','no annual report read yet');
  const L=st.net,k=st.stocks,t=st.trades,noReport=st.reports?'Can\'t read':'Not read yet';
  const net=!L||L.low==null&&L.high==null?null:L.high==null?`${signedMoney(L.low)}+`:L.low==null?`Up to ${signedMoney(L.high)}`:L.low===L.high?signedMoney(L.low):`${signedMoney(L.low)}–${signedMoney(L.high)}`;
  const stocks=!L||!k?null:k.count===0?'None':`~${fmt$(k.value)}${k.open?'+':''}`;
  const trades=t.trades>0?String(t.trades):t.partial?null:'0';
  return {items:[
    {label:'Net worth',value:net||(L?'Can\'t tell':noReport),wait:!net,sub:L?`${st.year} annual report`:st.reports?'can\'t be read automatically':'no annual report read yet'},
    {label:'Stocks held',value:stocks||(L?'Can\'t read':noReport),wait:!stocks,sub:k?.count?`${k.count} stock${k.count===1?'':'s'} or option${k.count===1?'':'s'}`:k?.count===0?'no individual stocks':''},
    {label:'Stock trades',value:trades||'Not read yet',wait:!trades,sub:t.trades?`since ${t.since}`:t.partial?'trade reports not read yet':'none reported'}]};
}
function profileReport(s){
  return `<section class="profile-report" aria-label="Four measures from the public record">${s.basic?basicReport(s,true):reportCard(s,true)}<p class="profile-coverage">${s.basic?'Ideology, Effectiveness and Working Families First come from official records alone: their votes on the coded roll calls, their attendance and their bills. Big Money Independence comes from their FEC reports and financial disclosures as the refresh reads them. Ethics Record also needs their legal record reviewed, and Trustworthy their statements.':'Based on reviewed records. Coverage varies; some methodology weights remain under review.'} <a href="${s.basic?'#method':'#'+s.id+'-sources'}">Sources & coverage ↗</a></p></section>`;
}
function evidenceStrip(s){
  return `<aside class="evidence-strip"><div><div class="page-eyebrow">FOLLOW THE EVIDENCE</div><h3>Every conclusion has a paper trail.</h3><p class="small muted">Reviewed research: ${esc(DATA.asof)} · Outside spending filed through ${esc(fmtDate(DATA.ie?.asof))} · Each source keeps its own reporting period.</p></div><div class="row"><a href="${s.basic?'#method-sources':'#'+s.id+'-sources'}">${s.basic?'Source guide':'Profile sources'} ↗</a><a href="#method">Methodology ↗</a><a href="#method-log">Score history ↗</a></div></aside>`;
}
function bindProfileActions(s,pane){
  $('.profile-share')?.addEventListener('click',async()=>{
    let c=s.camp&&!s.camp.missing&&!s.office?s.camp:null;
    if(!c&&(s.basic||s.office)){try{const records=await loadCards();c=records?.[s.id]?.campaign||null;}catch{}}
    const m=scoreFor(s), i=integritySnapshot(s), v=personPvp(s);
    // Their disclosures, as the top of the profile reads them (5 seconds at most; the card says when they couldn't be
    // read), for their net worth and stocks, and Big Money Independence's bonuses and pledges, each with why.
    const d=s.office?null:await Promise.race([window.RecordLive.disclosure(s.id,s.chamber).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),5000))]);
    const u=s.office?unbought(s):unbought(s,{...unboughtInputs(s,d),sizes:d?.sizes||null,snapshot:d?.netWorth||null,trades:d?.trades||null});
    // The funding overview: where the money came from, and the eight trackers as the profile's Tracking Lobby Money box
    // shows them this cycle, with their super PACs' spending (the refresh's records, else the file's).
    const sp=s.office?null:await Promise.race([loadSuperPacs(),new Promise(r=>setTimeout(()=>r(null),3000))]);
    const inp=s.office?null:lookoutInputs(s,d,'this',sp||undefined);
    const extras={spent:c?.disbursements,wealth:s.office?null:wealthCard(d?wealthOf(s,d):'offline'),
      lists:u?[{title:'Independence Bonuses',items:bonusBadges(u.bonusItems||[])},{title:'Reform Pledges',items:(u.pledgeItems||[]).map(p=>({...p,emoji:ISSUE_ICON[PLEDGE_CATEGORY[p.kind]]||null})),empty:'No pledges or bills on file'}]:null,
      funding:c?fundingParts(c,d?.sizes):null,
      trackers:inp?lookouts(inp).map(x=>({key:x.key,name:x.name,card:TRACKER[x.key].card||null,emoji:TRACKER[x.key].emoji||null,status:x.status,total:x.total,superPac:TRACKER[x.key].superPacLine?inp.superPac?.[x.key]||null:null})):null};
    openScorecard({id:s.id,name:s.name,party:s.party,office:s.office?'President':CH[s.chamber].name,state:s.stateName||s.state||'United States',portrait:PORTRAITS[s.id]?.file?'/'+PORTRAITS[s.id].file:'',raised:c?.receipts,cash:c?.cash,...extras,period:c?.end?period(c.start,c.end):'No reviewed campaign period available',reviewedAt:s.basic?'Research not reviewed':DATA.asof,matchConfigured:true,grades:(()=>{const x=sixOf(s),tile=k=>document.querySelector(`[data-six-tile="${k}"] .hc-gv span`)?.textContent;const u=parseFloat(tile('unbought'));return [{label:'Trustworthy',value:x.word.pct,detail:x.word.why||`${x.word.score.clear} counted checks`},{label:'Effectiveness',value:x.showsup.pct,detail:x.showsup.why||x.showsup.parts[0].note},{label:'Big Money Independence',value:Number.isFinite(u)?u:null,detail:Number.isFinite(u)?'IntegrityIndex.us formula':'See the profile'},{label:'Ethics Record',value:x.aboveboard.pct,detail:x.aboveboard.why||''},{label:'Working Families First',value:x.peoplefirst.pct,detail:x.peoplefirst.why||`${x.peoplefirst.v?.n||0} scored actions`}];})()});
  });
  pane.querySelectorAll('.profile-subnav [data-section]').forEach(b=>{
    if(!pane.querySelector('#'+b.dataset.section)){b.hidden=true;return;}
    b.addEventListener('click',()=>{const target=pane.querySelector('#'+b.dataset.section);if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});target.scrollIntoView({behavior:'smooth',block:'start'});}});
  });
}
const sectionNav=items=>`<nav class="profile-subnav" aria-label="On this page">${items.map(([id,label])=>`<button type="button" data-section="${id}">${label}</button>`).join('')}</nav>`;
function financeExplorerModel(){return {people:ALL.concat(BASIC_LIST),data:DATA,portraits:PORTRAITS,recordLive:window.RecordLive};}
// ---------- Rankings (#rankings): the six scores' top and bottom 10 (public/rankings.js), then the money rankings ----------
// Each person's row: the scores their profile shows. Big Money Independence and Ethics Record also use the official
// disclosures the refresh has read, from the finance overview (one request for everyone), worked out as each profile's
// Overview tiles do; until it arrives (or with the update service offline) those two wait.
// Where someone sits now: a sitting member running for another seat is listed under the chamber they sit in.
const SEAT_S=new Set(SENATE.map(x=>x.id)),SEAT_H=new Set(HOUSE.map(x=>x.id));
const rankSeat=s=>s.office?'P':SEAT_S.has(s.id)?'S':SEAT_H.has(s.id)?'H':null;
const rankOffice=s=>{const seat=rankSeat(s);return seat==='P'?'President':seat==='S'?'Senate':seat==='H'?'House':wonSeat(s)?electLabel(wonSeat(s)):s.cand?`${s.chamber==='H'?'House':'Senate'} candidate`:s.chamber==='S'?'Senate':'House';};
function rankDisclosure(s,fin){
  const d=fin?.people?.[s.id];if(!d)return null;
  const kind=s.chamber==='S'?'trades-senate':'trades-house',job=fin.sourceCoverage?.[s.id]?.[kind];
  const {why,asOf,readable,readWhy,paperFiled}=tradeCoverage(job?.last_success?{more:!!d.tradesMore}:null,job,d.tradesUnread||[]);
  return {sizes:d.sizes||null,netWorth:d.netWorth||null,trades:{rows:(d.trades||[]).filter(t=>t.official),covered:!why,why,asOf,readable,readWhy,paperFiled}};
}
// cards: the refresh's records for every profile (/api/cards), which hold a basic profile's campaign totals: Big Money
// Independence needs the cycle's FEC report, so without them every basic profile read as having none (until Dec. 3,
// 2026, the Rankings page graded 26 people while the home cards graded every member whose records were in).
function rankRows(fin,cards=null){
  return ALL.concat(FEATURED,BASIC_LIST).map(s=>{
    const x=sixOf(s),d=fin?rankDisclosure(s,fin):null;
    const camp=s.basic&&!s.camp?.live?refreshedCamp(s,cards?.[s.id]?.campaign):null,p=camp?{...s,camp}:s;
    const u=fin||s.office?(s.office?unbought(s):unbought(p,{...unboughtInputs(p),sizes:d?.sizes||null,snapshot:d?.netWorth||null,trades:d?.trades||null})):null;
    const ab=SCORER.reviewedTrades(s).covered||!fin?x.aboveboard:aboveBoard(s,{trades:aboveBoardInputs(s,d),conflicts:SIX_CTX.conflicts,asOfYear:SCORER.asOfYear});
    const seat=rankSeat(s);
    return {id:s.id,name:s.name,party:s.party,state:s.state,chamber:seat==='S'||seat==='H'?seat:wonSeat(s)||s.chamber,cand:!!s.cand&&!seat&&!wonSeat(s),office:!!s.office,officeLabel:rankOffice(s),
      basis:{showsup:x.showsup.basis},
      scores:{ideology:x.ideology.lean,word:x.word.pct,showsup:x.showsup.pct,unbought:u?.pct??null,aboveboard:ab?.pct??null,peoplefirst:x.peoplefirst.pct},
      n:{ideology:(x.ideology.categories||[]).reduce((t,c)=>t+(c.n||0),0),word:x.word.score?.clear||0,showsup:x.showsup.detail?.attendance?.votes||0,
        aboveboard:ab?.checked?.rows?.length||0,peoplefirst:x.peoplefirst.v?.n||0},
      cover:coverageRow(x,{unbought:u,aboveboard:ab})};
  });
}
let rankState={key:'ideology',state:'',who:'',open:{}};
// The Rankings page's two views (since Dec. 3, 2026, approved from the mockup): Rankings, and Who's graded (#graded:
// public/coverage.js), worked out from the same rows, so it's as current as the grades.
// New grades (since Dec. 10, 2026, approved from the mockup; public/first-graded.js): a dot on the Rankings tab and the
// Who's graded tab when someone got a grade on a score for the first time. Each browser keeps the newest first grade it
// has seen: opening Rankings clears the menu's dot, opening Who's graded clears both.
const NEW_SEEN={rankings:'pl-new-grades-rankings',graded:'pl-new-grades-graded'};
const seenGet=k=>{try{return localStorage.getItem(NEW_SEEN[k]);}catch{return null;}},seenSet=(k,v)=>{try{if(v)localStorage.setItem(NEW_SEEN[k],v);}catch{}};
const localToday=()=>new Date().toLocaleDateString('en-CA');
let FIRST_GRADED=null;const firstGraded=()=>FIRST_GRADED||=fetch('/first-graded.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(f=>newlyGraded(f,localToday()));
let newDots={rankings:false,graded:false};
const dotHTML='<span class="nav-dot" role="img" aria-label="New grades"></span>';
const dotted=(label,on)=>on?`<span class="has-dot">${label}${dotHTML}</span>`:label;
function paintDots(){
  const set=(a,on)=>{if(!a)return;const w=a.querySelector('.has-dot');if(on&&!w)a.innerHTML=dotted(a.innerHTML,true);else if(!on&&w)w.replaceWith(...[...w.childNodes].filter(n=>!n.classList?.contains('nav-dot')));};
  set(document.querySelector('#nav a[data-route="rankings"]'),newDots.rankings);
  set(document.querySelector('.tr-views a[href="#graded"]'),newDots.graded);
}
function newGradeDots(route){
  firstGraded().then(({latest})=>{
    if(route==='rankings'||route==='graded')seenSet('rankings',latest);
    if(route==='graded')seenSet('graded',latest);
    newDots={rankings:showDot(latest,seenGet('rankings')),graded:showDot(latest,seenGet('graded'))};paintDots();
  });
}
const rankViews=v=>`<nav class="seg tr-page-tabs tr-views" aria-label="Rankings">${[['rankings','Rankings'],['graded','Who\'s graded']].map(([k,l])=>`<a href="#${k}"${k===v?' class="active" aria-current="page"':''}>${dotted(l,k==='graded'&&v!=='graded'&&newDots.graded)}</a>`).join('')}</nav>`;
let coverState={key:'word',show:'not',state:'',who:'',q:'',reason:'',all:false};
function renderGraded(){
  app.innerHTML=`<section class="rk cv" id="cv"></section>`;
  const host=$('#cv'),hash=location.hash,states=[...new Map(ALL.concat(BASIC_LIST).filter(s=>s.state&&s.state!=='US').map(s=>[s.state,s.stateName||s.state])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  let loading=true,rows=rankRows(null),fresh=null;const seenBefore=seenGet('graded');
  const draw=focus=>{host.innerHTML=coverageHTML(rows,{...coverState,views:rankViews('graded')},{states,loading,fresh});if(focus)host.querySelector(focus)?.focus();};
  // Opened with first grades this browser hasn't seen: start on the score with the newest one, showing who's new.
  firstGraded().then(({byKey,latest})=>{if(!host.isConnected||location.hash!==hash)return;fresh={byKey,seen:seenBefore};
    if(showDot(latest,seenBefore)){const key=Object.keys(byKey).find(k=>[...byKey[k].values()].includes(latest));if(key)coverState={...coverState,key,show:'new',reason:'',all:false};}
    draw();});
  host.addEventListener('click',e=>{
    const t=e.target.closest('[data-cover]');if(t){coverState={...coverState,key:t.dataset.cover,reason:'',all:false};draw(`[data-cover="${t.dataset.cover}"]`);return;}
    const nk=e.target.closest('[data-newkey]');if(nk){coverState={...coverState,key:nk.dataset.newkey,show:'new',reason:'',all:false};draw(`[data-cover="${nk.dataset.newkey}"]`);return;}
    const r=e.target.closest('[data-reason]');if(r){coverState={...coverState,reason:coverState.reason===r.dataset.reason?'':r.dataset.reason,show:'not',all:false};draw();return;}
    if(e.target.closest('[data-call]')){coverState={...coverState,all:true};draw();}
  });
  host.addEventListener('change',e=>{const f=e.target.closest('select[data-cfilter]');if(f){coverState={...coverState,[f.dataset.cfilter]:f.value,all:false};draw();}});
  host.addEventListener('input',e=>{const f=e.target.closest('input[data-cfilter]');if(f){coverState={...coverState,q:f.value,all:false};draw('input[data-cfilter="q"]');const i=host.querySelector('input[data-cfilter="q"]');if(i)i.setSelectionRange(i.value.length,i.value.length);}});
  draw();
  let fin=null,cards=null;
  Promise.all([officialData(financeExplorerModel()).catch(()=>null),loadCards()]).then(([j,c])=>{fin=j;cards=c;}).catch(()=>{}).finally(()=>{if(!host.isConnected||location.hash!==hash)return;loading=false;rows=rankRows(fin,cards);draw();});
}
function renderRankings(){
  app.innerHTML=`<section class="rk" id="rk-scores"></section><div id="rk-money"></div>`;
  const host=$('#rk-scores'),hash=location.hash,states=[...new Map(ALL.concat(BASIC_LIST).filter(s=>s.state&&s.state!=='US').map(s=>[s.state,s.stateName||s.state])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  let fin=null,loading=true,rows=rankRows(null);
  const draw=()=>{host.innerHTML=rankingsHTML(rows,rankState,{portraits:PORTRAITS,states,loading,views:rankViews('rankings')});};
  host.addEventListener('click',e=>{
    const t=e.target.closest('[data-key]');if(t){rankState={...rankState,key:t.dataset.key,open:{}};draw();host.querySelector(`[data-key="${t.dataset.key}"]`)?.focus();return;}
    const o=e.target.closest('[data-open]');if(o){const w=o.dataset.open,open={...rankState.open};if(w==='both'){const all=open.left&&open.right;open.left=open.right=!all;}else open[w]=!open[w];rankState={...rankState,open};draw();}
  });
  host.addEventListener('change',e=>{const f=e.target.closest('[data-filter]');if(f){rankState={...rankState,[f.dataset.filter]:f.value,open:{}};draw();}});
  draw();
  let cards=null;
  Promise.all([officialData(financeExplorerModel()).catch(()=>null),loadCards()]).then(([j,c])=>{fin=j;cards=c;}).catch(()=>{}).finally(()=>{if(!host.isConnected||location.hash!==hash)return;loading=false;rows=rankRows(fin,cards);draw();});
  mountRankings($('#rk-money'),{...financeExplorerModel(),embedded:true});
}
function profileLocation(view){
  if(SIX_BY[view])return {primary:view,view};
  return {primary:'overview',view:view==='sources'?'sources':'overview'};
}
function sectionSwitch(s,items,active){
  return `<nav class="profile-section-switch" aria-label="Section">${items.map(([key,label])=>`<a class="profile-section-link ${key===active?'active':''}" href="#${s.id}-${key}"${key===active?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
}
// ---------- The six score tabs (Scores/, one file a score) ----------
// Each tab: the score's tag, name and definition; the person; the score card with its breakdown; the sources and what
// grading needs; the evidence it counts; what's shown but not counted; how it's calculated; the documented assumptions.
// The same context the monthly recalculation scores with (public/scoring.js sixContext).
const SIX_CTX=sixContext({attendance:window.ATTENDANCE,getItDone:window.GET_IT_DONE,across:window.ACROSS,conflicts:window.CONFLICTS,ratings:window.GROUP_RATINGS,questions:QCTX,promises:window.PROMISES,lobbying:window.LOBBIED,businessDonors:window.BUSINESS_DONORS,truth:window.TRUTH});
const GROUP_RATINGS=window.GROUP_RATINGS||{groups:{},people:{}};
const sixCache=new Map();
const sixOf=s=>{if(!sixCache.has(s.id))sixCache.set(s.id,SCORER.six(withQ(s),SIX_CTX));return sixCache.get(s.id);};
const SIX_BY=Object.fromEntries(SIX.map(x=>[x.key,x]));
const officeLabel=s=>s.office?'PRESIDENT':s.cand?(s.chamber==='H'?'HOUSE CANDIDATE':'SENATE CANDIDATE'):s.chamber==='S'?'SENATOR':'REPRESENTATIVE';
const placeLabel=s=>s.chamber==='H'&&s.district?`${s.stateName||s.state} · ${s.district}`:(s.stateName||s.state||'United States');
const pts1=v=>v==null?'—':v===0?'0':(v>0?'+':'−')+Math.abs(Math.round(v*10)/10).toFixed(1);
const spct1=v=>v==null?'—':(v>0?'+':v<0?'−':'')+pct1(Math.abs(v));
// A breakdown table: head [labels], rows [[cells]]; a cell is text or {v, cls}.
const stTable=(head,rows,cls='',right=null)=>{const R=i=>right?right.includes(i):i>0;return `<div class="tablewrap"><table class="st-table ${cls}"><thead><tr>${head.map((h,i)=>`<th${R(i)?' class="r"':''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td${R(i)?' class="r"':''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;};
// A signed bar for a part's points: green when it adds, red when it takes away, to the scale of the largest part.
const stBar=(v,max)=>v==null?'':`<span class="st-bar ${v<0?'neg':'pos'}" style="--w:${Math.min(100,Math.abs(v)/(max||1)*100).toFixed(1)}%"></span>`;
const stF=t=>`<div class="st-formula">${t}</div>`;
// The score tabs in the card design (since Nov. 28, 2026, from a mockup): a hero with the score's name, what it measures,
// who it's about and the grade card (the percentage, its letter and a bar in the grade's color; for Ideology, their
// place from −100 to +100), the formula on one line with the whole calculation under "See calculation", the breakdown
// in its own card, and "What we need" as a checklist card with the sources, notes and assumptions under it. Everything
// in .st2-top is drawn again as a tab's records arrive (the period picked, the refresh's records).
// rows: a grid of parts that open (Big Money Independence); otherwise the tab's own breakdown HTML.
// lead: more in the main column under the breakdown (Ideology's compass and DW-NOMINATE); under: more under that
// (Big Money Independence's score over time); side: more under the checklist card.
// The money map's Map / Table switch (.mm2-card), one listener for every page.
document.addEventListener('click',e=>{const b=e.target.closest('[data-mm2]');if(!b)return;const card=b.closest('.mm2-card');if(!card)return;
  card.querySelectorAll('[data-mm2]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));card.querySelectorAll('.mm2-view').forEach(v=>{v.hidden=v.dataset.view!==b.dataset.mm2;});});
// Jump to (Nov. 29, 2026): a row of buttons for the tab's sections, built from its headings as they appear
// (some load after the page) and kept up to date; buttons scroll there, so the page's address (its route) stays put.
// The bar stays on screen for the whole tab, just under the top menu while that's showing; the section you're in is
// lit. A tab with more than 8 sections shows the main ones and puts the rest under More.
const JUMP_SHORT=[[/^Evidence:.*/,'Evidence'],[/^Big Money Independence over time$/,'Over time'],[/^What we need .*/,'What we need'],[/^Trackers · shown, not counted$/,'Trackers'],
  [/^Net Worth & Stocks History Over Time$/i,'Net worth & stocks'],[/^Lean on each category.*/,'Category leans'],[/^Every promise, and what .*/,'Every promise'],[/^Every entry, most serious first$/,'Legal record'],
  [/^Outside income, gifts and travel$/,'Outside income & gifts'],[/^Interest-group ratings$/,'Group ratings'],[/^STOCK Act, FEC enforcement.*/,'Ethics findings']];
const JUMP_MAIN=new Set(['Score breakdown','Over time','Tracking Lobby Money','What we need','Evidence','Money map','Corporate PAC donors','Net worth & stocks']),JUMP_MAX=8;
const jumpLabel=t=>{let x=String(t||'').replace(/\s+/g,' ').trim().replace(/\s*\(.*\)\s*$/,'');for(const [re,l] of JUMP_SHORT)if(re.test(x))return l;return x.length>30?x.slice(0,28)+'…':x;};
function jumpTargets(st){
  const out=[],seen=new Set(),boxes=new Set();
  for(const h of st.querySelectorAll('h2,h3,h4.st-sub,details.st-shown > summary')){
    if(h.closest('.st2-hero,.st2-formula,.st2-jump,.tr-panel,[role=tabpanel],.kw-p'))continue;
    const closed=h.closest('details:not([open])');if(closed&&!(h.tagName==='SUMMARY'&&h.parentElement===closed))continue;
    if(!h.offsetParent)continue;
    const label=h.tagName==='SUMMARY'?'Shown, not counted':jumpLabel(h.textContent);if(!label||seen.has(label))continue;seen.add(label);
    // The box the heading opens, or the heading itself when an earlier heading already opens that box.
    const box=h.tagName==='SUMMARY'?h.parentElement:(h.closest('.st2-card,.mm-panel,.cmp-card,.st-sec,.recsec,.legislation-panel')||h);
    out.push({el:boxes.has(box)?h:box,label});boxes.add(box);
  }
  return out;
}
// The main ones: those named in JUMP_MAIN, then the first others, up to 8, kept in the page's order.
function jumpSplit(list){
  if(list.length<=JUMP_MAX)return {main:list.map((x,i)=>i),more:[]};
  const pick=new Set(list.map((x,i)=>JUMP_MAIN.has(x.label)?i:-1).filter(i=>i>=0).slice(0,JUMP_MAX));
  for(let i=0;i<list.length&&pick.size<JUMP_MAX;i++)pick.add(i);
  return {main:list.map((x,i)=>i).filter(i=>pick.has(i)),more:list.map((x,i)=>i).filter(i=>!pick.has(i))};
}
function fillJump(st){
  const nav=st.querySelector('.st2-jump');if(!nav)return;
  const list=jumpTargets(st),sig=list.map(x=>x.label).join('|');if(nav.dataset.sig===sig)return;
  nav.dataset.sig=sig;nav._targets=list.map(x=>x.el);
  const {main,more}=jumpSplit(list),btn=i=>`<button type="button" data-jump="${i}">${esc(list[i].label)}</button>`;
  nav.innerHTML=list.length?`<span class="st2-jump-l">Jump to</span><div class="st2-jump-row">${main.map(btn).join('')}</div>${more.length?`<details class="st2-jump-more"><summary>More <b>${more.length}</b></summary><div class="st2-jump-menu">${more.map(btn).join('')}</div></details>`:''}`:'';
  nav._lit=null;jumpPaint();
}
// How far down the top menu reaches at a scroll position: it's pinned only for about the first screen.
function topbarBottom(at=scrollY){const t=document.querySelector('.topbar');if(!t)return 0;
  const bodyEnd=document.body.getBoundingClientRect().bottom+scrollY-at;return Math.max(0,Math.min(t.offsetHeight,bodyEnd));}
document.addEventListener('click',e=>{
  const b=e.target.closest('.st2-jump [data-jump]');
  document.querySelectorAll('.st2-jump-more[open]').forEach(d=>{if(!d.contains(e.target)||b)d.open=false;});
  if(!b)return;const nav=b.closest('.st2-jump'),el=nav._targets?.[Number(b.dataset.jump)];if(!el?.isConnected)return;nav._pick=Number(b.dataset.jump);
  if(el.tagName==='DETAILS')el.open=true;
  const top=el.getBoundingClientRect().top+scrollY,gap=nav.offsetHeight+14;let y=top-gap-topbarBottom(top-gap);y=top-gap-topbarBottom(y);
  y=Math.round(Math.min(Math.max(0,y),document.documentElement.scrollHeight-innerHeight));nav._pickY=y;
  scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.st2-jump-more[open]').forEach(d=>{d.open=false;d.querySelector('summary')?.focus();});});
// On scroll: keep the bar under the top menu, shade it once it's pinned, light the section on screen.
function jumpPaint(){
  const tb=topbarBottom();
  for(const nav of document.querySelectorAll('.st2-jump')){
    if(!nav.offsetParent)continue;
    nav.style.top=`${tb}px`;
    const r=nav.getBoundingClientRect(),stuck=r.top<=tb+1&&nav.previousElementSibling?.getBoundingClientRect().bottom<tb;nav.classList.toggle('is-stuck',stuck);
    const row=nav.querySelector('.st2-jump-row');if(row){row.classList.toggle('fade-l',row.scrollLeft>2);row.classList.toggle('fade-r',row.scrollLeft+row.clientWidth<row.scrollWidth-2);}
    // The section whose top is nearest above the bar's bottom edge (side-column cards start level with the main ones).
    // Two side by side: the one last clicked.
    let lit=-1,best=-Infinity;if(stuck)(nav._targets||[]).forEach((el,i)=>{const y=el.isConnected?el.getBoundingClientRect().top:Infinity;if(y>r.bottom+40)return;if(y>best+2||(Math.abs(y-best)<=2&&i===nav._pick)){best=y;lit=i;}});
    // Just jumped (and not scrolled since): the one picked, even when the page ends before it reaches the bar.
    if(stuck&&nav._pick!=null&&Math.abs(scrollY-nav._pickY)<=3)lit=nav._pick;
    if(nav._lit===lit)continue;nav._lit=lit;
    nav.querySelectorAll('[data-jump]').forEach(x=>x.toggleAttribute('aria-current',false));
    const on=lit>=0&&nav.querySelector(`[data-jump="${lit}"]`);if(on)on.setAttribute('aria-current','true');
    nav.querySelector('.st2-jump-more')?.classList.toggle('has-current',!!on&&!!on.closest('.st2-jump-menu'));
    if(on&&row&&row.contains(on))row.scrollTo({left:Math.max(0,on.offsetLeft-row.offsetLeft-40),behavior:'smooth'});
  }
}
let jumpFrame=0;const jumpSoon=()=>{if(!jumpFrame)jumpFrame=requestAnimationFrame(()=>{jumpFrame=0;jumpPaint();});};
document.addEventListener('scroll',jumpSoon,{passive:true,capture:true});addEventListener('resize',jumpSoon);
let jumpTimer=0;
new MutationObserver(()=>{
  // A tab drawn again (a period picked, the refresh's records) gets its bar back at once, so nothing jumps.
  document.querySelectorAll('.st2-jump:not([data-sig])').forEach(n=>fillJump(n.closest('.st2')));
  clearTimeout(jumpTimer);jumpTimer=setTimeout(()=>document.querySelectorAll('.st2').forEach(fillJump),250);
}).observe(document.documentElement,{childList:true,subtree:true});
const ptsText=v=>v==null?'waiting':`${v>0?'+':v<0?'−':''}${Math.abs(v).toFixed(1)} pts`;
function stGrade(key,res){
  if(res?.position!=null){const v=res.lean,pos=v==null?null:leanPos(v);
    return `<div class="st2-gc-h"><span>Political position</span></div>${v==null&&res.provisional?`<div class="st2-gc-pct st2-prov"><b>${signed(res.provisional.lean)}</b></div><div class="st2-gc-label">${provQ('Provisional, not placed yet',provisionalExplain('ideology',res.provisional))}</div>`:v==null?`<div class="st2-gc-ng"><b>Not placed yet</b><span>${esc(res.why||'')}</span></div>`
      :`<div class="st2-gc-pct"${leanStyle(v)}><b>${signed(v)}</b></div><div class="st2-gc-label">${esc(res.label||'')}</div><div class="st2-lean" role="img" aria-label="${esc(`${signed(v)} on a scale from −100 (liberal) to +100 (conservative)`)}"><i style="left:${pos}%"></i></div><div class="st2-lean-k"><span>−100 liberal</span><span>+100 conservative</span></div>`}`;}
  const g=res?.pct==null?null:gradeKey(res.pct),pv=!g&&res?.provisional;
  const head=`<div class="st2-gc-h"><span>Grade</span>${g?`<b class="st2-letter gr-${g}">${gradeMark(res.pct)}</b>`:'<b class="st2-letter none">—</b>'}</div>`;
  if(res?.loading)return `${head}<div class="st2-gc-ng"><b>Reading the records…</b><span>${esc(res.loading)}</span></div><div class="st2-meter"><i style="width:0"></i></div>`;
  if(g)return `${head}<div class="st2-gc-pct">${res.atMost?'<small class="st2-atmost">at most</small>':''}<b>${num1(res.pct)}</b><span>%</span></div>${res.atMost?`<div class="st2-gc-label">${esc(`At least ${pct1(res.range.low)}: a stock's value is open-ended, so the grade is a maximum. The letter is the same either way.`)}</div>`:''}<div class="st2-meter" role="img" aria-label="${pct1(res.pct)} of 100%"><i class="gr-bg-${g}" style="width:${Math.min(100,res.pct)}%"></i></div>`;
  if(pv)return `${head}<div class="st2-gc-pct st2-prov"><b>${num1(pv.pct)}</b><span>%</span></div><div class="st2-gc-label">${provQ('Provisional, no grade yet',provisionalExplain(key,pv))}</div><div class="st2-meter"><i class="prov" style="width:${Math.min(100,pv.pct)}%"></i></div>`;
  return `${head}<div class="st2-gc-ng"><b>Not graded yet</b><span>${esc(String(res?.why||'').replace(/^Not graded yet:\s*/,''))}</span></div><div class="st2-meter"><i style="width:0"></i></div>`;
}
const stCardBox=(ico,title,sub,body,extra='',cls='')=>`<section class="st2-card ${cls}"><header class="st2-ch"><span class="st2-ico" aria-hidden="true">${ico}</span><div><h3>${title}</h3>${sub?`<p>${sub}</p>`:''}</div>${extra}</header>${body}</section>`;
function stFrame(s,key,{res,breakdown='',rows=false,formula='',breakdownTitle='Score breakdown',breakdownNote='',chip='',sources,needs,notes=[],needsTitle='What we need before grading',evidenceTitle,evidence='',shown='',calc,assumptions=[],method,side='',lead='',under='',afterGrid=''}){
  const m=SIX_BY[key],tick=ok=>`<span class="st2-tick ${ok?'ok':'no'}" aria-hidden="true">${ok?'✓':''}</span>`;
  const body=rows&&res?.parts?.length?unboughtBreakdown(res):`${res?.position!=null?`<div class="st2-pos">${res.position}</div>`:''}${breakdown||(rows?'<p class="muted">The parts show once the records are read.</p>':'')}`;
  const top=`<div class="st2-top">
    <section class="st2-hero"><div class="st2-hero-l"><div class="st2-eyebrow"><i></i>${esc(m.tag)}</div><h2>${esc(m.name)}</h2><p class="st2-q">${esc(m.q)}</p>${m.q2?`<p class="st2-q2">${esc(m.q2)}</p>`:''}
      <div class="st2-who" data-party="${esc(s.party)}"><span class="st2-photo">${portrait(s)}</span><span><b>${esc(s.name)}</b><small>${officeLabel(s)} · ${esc(partyName(s.party))} · ${esc(placeLabel(s))}</small></span></div></div>
      <div class="st2-gc">${stGrade(key,res)}</div></section>
    <details class="st2-formula"><summary><span class="st2-fx" aria-hidden="true">⇅</span><b>Formula</b><code>${esc(formula)}</code><span class="st2-see">See calculation</span></summary><div class="st2-formula-b">${calc}</div></details>
    <nav class="st2-jump" aria-label="Jump to a section"></nav>
    <div class="st2-grid"><div class="st2-main">
      ${stCardBox(key==='ideology'?'↔':'▥',esc(breakdownTitle),esc(breakdownNote),body,chip?`<span class="st2-chip">${esc(chip)}</span>`:'','st2-break')}
      ${lead}${under}</div>
      <div class="st2-side">${stCardBox('⛨',esc(needsTitle),'The records this score reads',`<ul class="st2-checks">${needs.map(([t,ok])=>`<li>${tick(ok)}<span><b>${esc(t)}</b><small>${ok?'On file':'Not read yet'}</small></span></li>`).join('')}</ul>
        <details class="st2-acc"><summary>Sources</summary><ul class="st-src">${sources.map(t=>`<li>${t}</li>`).join('')}</ul></details>
        ${notes.length?`<details class="st2-acc"><summary>Notes</summary>${notes.map(([h,t])=>`<p class="st-note"><span aria-hidden="true">ⓘ</span><span><b>${h}</b> ${t}</span></p>`).join('')}</details>`:''}
        ${assumptions.length?`<details class="st2-acc"><summary>Documented assumptions</summary><ol class="st-assume">${assumptions.map(a=>`<li>${a}</li>`).join('')}</ol></details>`:''}
        <p class="st2-method"><a href="#method-${method}">CivicTrace methodology</a>${key==='unbought'?'<br><span class="muted">The formula is adapted from IntegrityIndex.us\'s published formula.</span>':''}</p>`,'','st2-needs')}
      ${side}</div></div>${afterGrid}</div>`;
  return `<div class="st st2" data-score="${key}" data-party="${esc(s.party||'')}">${top}
    <h3 class="st-evh">${evidenceTitle}</h3><div class="st-evidence">${evidence}</div>
    ${shown?`<details class="st-more st-shown"><summary>Shown, not counted in ${esc(m.name)}</summary><div class="st-more-b">${shown}</div></details>`:''}</div>`;
}

// ----- Ideology -----
// The issues the group ratings are shown under, in order; each group's side and issue come from public/group-ratings.json.
const RATING_ISSUES=['Guns','Abortion','Environment','Labor','Taxes & spending','Civil rights','Democracy','Overall','Immigration','Family & religion','Seniors',
  'Money in politics','Animal welfare','Crypto & tech','Israel, Palestine & Iran','Policing','Marijuana','Bipartisanship'];
// Groups with no current ratings of members of Congress aren't shown: no scorecard, states only, or an old one.
const RATING_HIDDEN=new Set(['none','states','old']);
// The groups under each issue, by side ('none': on no side, shown below the table), those with a rating of this person first.
function ratingGroups(s){
  const mine=new Set((GROUP_RATINGS.people?.[s.id]||[]).map(r=>r.group)),by={};
  for(const [k,g] of Object.entries(GROUP_RATINGS.groups||{})){
    if(!g?.org||RATING_HIDDEN.has(g.status))continue;
    ((by[g.issue]||={conservative:[],liberal:[],none:[]})[g.lean]||(by[g.issue].none)).push({k,g,has:mine.has(k)});
  }
  for(const v of Object.values(by))for(const side of Object.values(v))side.sort((a,b)=>b.has-a.has);
  return by;
}
const leanPos=v=>((Math.max(-100,Math.min(100,v))+100)/2).toFixed(1);
// The Ideology number in the color of its place on the bar (.st-scale-bar: the Democratic blue at −100, the Republican red
// at +100): the same share of blue or red the bar has there, blended with the light text gray instead of the bar's dark
// middle, so a moderate number stays readable. A position, not a grade: no grade colors.
const leanColor=v=>{if(v==null||!Number.isFinite(Number(v)))return '';const n=Math.max(-100,Math.min(100,Number(v)));
  return n===0?'var(--ink-2)':`color-mix(in oklab, var(${n<0?'--dem':'--rep'}) ${Math.abs(n)}%, var(--ink-2))`;};
const leanStyle=v=>{const c=leanColor(v);return c?` style="color:${c}"`:'';};
// What the probe found about a group without a reader yet (scripts/collect-ratings.mjs, PROBED).
const RATING_WHY={blocked:'its site turns scripts away',none:'no congressional scorecard found',states:'rates states, not members of Congress',
  'no-list':'grades are announced one at a time, not published as a list',permission:'waiting on their permission',
  'to-build':'reader still to be written',image:'its member list is published as a picture, not text',
  unreadable:'its scorecard\'s text can\'t be read back',  'not-found':'its scorecard page shows no ratings'};
// A group's rating as a letter: its own letter grade as given, or its percent on this site's scale (grades.js letter:
// A 90 and up, B 80, C 70, D 60, F below 60). Colored like the site's grades: how highly that group rates them.
const ratingLetter=r=>r.grade?String(r.grade):Number.isFinite(r.score)?letter(r.score):null;
const ratingGrade=(L,tip)=>`<b class="st-rg gr-${esc(String(L)[0].toUpperCase())}"${tip?` title="${esc(tip)}"`:''}>${esc(L)}</b>`;
// One group's rating of this person, as a letter (with the group's own percent beside it), the year and a link; or why
// there isn't one.
function ratingCell(s,org){
  const g=Object.entries(GROUP_RATINGS.groups||{}).find(([,x])=>x.org===org),key=g?.[0],grp=g?.[1];
  const mine=(GROUP_RATINGS.people?.[s.id]||[]).find(r=>r.group===key);
  // A group that ranks members rather than scoring them (the Lugar Center's Bipartisan Index): "7th of 98", never a letter.
  if(mine&&mine.rank!=null&&!Number.isFinite(mine.score)&&!mine.grade)return `<a href="${esc(mine.url)}" target="_blank" rel="noopener"${key?` data-rating="${esc(key)}"`:''}>${esc(org)}</a> <b>#${esc(String(mine.rank))} of ${esc(String(mine.of))}${mine.rankIn?` in the ${esc(mine.rankIn)}`:''}</b> <span class="muted small">· ${esc(String(mine.year||grp?.year||''))} · a rank, not a grade</span>`;
  if(mine){const L=ratingLetter(mine),pct=Number.isFinite(mine.score)?`${mine.score}%`:null;
    const tip=mine.grade?`${org}'s own grade`:`${org} rates them ${mine.score}%: ${L} on this site's scale`;
    const life=mine.lifetime!=null?`lifetime ${ratingGrade(letter(mine.lifetime),`${org}'s lifetime rating, ${mine.lifetime}%`)} ${mine.lifetime}%`:null;
    return `<a href="${esc(mine.url)}" target="_blank" rel="noopener"${key?` data-rating="${esc(key)}"`:''}>${esc(org)}</a> ${ratingGrade(L,tip)} <span class="muted small">${[pct&&esc(pct),esc(mine.year||grp?.year||''),life].filter(Boolean).map(x=>` · ${x}`).join('')}</span>`;}
  const why=grp?.read?'not rated by them':grp?.why?`not read: ${grp.why}`:grp?.status?RATING_WHY[grp.status]:'not read yet';
  const k=key?` data-rating="${esc(key)}"`:'';
  return `${grp?.url?`<a href="${esc(grp.url)}" target="_blank" rel="noopener"${k}>${esc(org)}</a>`:`<span${k}>${esc(org)}</span>`} <span class="muted small">· ${esc(why)}</span>`;
}
function leanScale(s,x){
  const peers=ALL.filter(p=>p.id!==s.id&&p.chamber===s.chamber&&!p.office).map(p=>({p,l:sixOf(p).ideology.lean})).filter(r=>r.l!=null);
  return `<div class="st-scale" role="img" aria-label="${x.lean==null?'Not placed yet':`${esc(s.name)}: ${signed(x.lean)}, ${x.label}`}">
    <div class="st-scale-ends"><span><b>Liberal</b> −100</span><span><b>Conservative</b> +100</span></div>
    <div class="st-scale-bar">${peers.map(r=>`<i class="st-peer ${esc(r.p.party)}" style="left:${leanPos(r.l)}%" title="${esc(r.p.name)}: ${signed(r.l)}"></i>`).join('')}${x.lean==null?'':`<span class="st-mark${x.lean<-60?' lft':x.lean>60?' rgt':''}" style="left:${leanPos(x.lean)}%"><em>${esc(s.short||s.name)}: ${signed(x.lean)} · ${esc(x.label)}</em></span>`}</div>
    <div class="st-scale-ticks">${[-100,-60,-20,20,60,100].map(t=>`<span style="left:${leanPos(t)}%">${signed(t)}</span>`).join('')}</div>
    <p class="small muted">${peers.length?`Small marks: the other ${peers.length} ${s.chamber==='S'?'Senate':'House'} profiles with a lean, by party.`:''} Bands: very liberal below −60, liberal to −20, moderate to +20, conservative to +60, very conservative above.</p></div>`;
}
// ----- The political compass (public/compass.js) -----
// Everyone in a chamber, placed once a visit: their full profile when there is one, else their basic profile.
const COMPASS_BY={};
function chamberCompass(ch){
  if(!COMPASS_BY[ch])COMPASS_BY[ch]=(ch==='H'?HOUSE:ch==='S'?SENATE:[]).map(x=>{const c=compassOf(withQ(byId[x.id]||BASIC[x.id]||x),QUESTIONS.questions);return {id:x.id,name:x.name,short:x.short,party:x.party,state:x.state,x:c.x,y:c.y};});
  return COMPASS_BY[ch];
}
function compassBlock(s){
  const c=compassOf(withQ(s),QUESTIONS.questions),placed=c.x!=null&&c.y!=null;
  const line=(label,v,n,axis)=>`<span><b class="cmp-k">${label}:</b> ${v==null?`<span class="muted">${compassWord(v,axis)}</span>`:`<b class="num"${leanStyle(v)}>${signedLean(v)}</b> ${compassWord(v,axis)}`} <span class="muted">(${n} question${n===1?'':'s'})</span></span>`;
  const chamber=s.chamber==='H'||s.chamber==='S';
  return `<section class="cmp-card" id="i-compass"><h2>Political compass</h2>
    <p class="cmp-nums">${line('ECONOMIC',c.x,c.nx,'econ')}<span class="cmp-sep"> · </span>${line('AUTHORITARIAN–LIBERTARIAN',c.y,c.ny,'auth')}</p>
    <div class="cmp-box"></div>
    ${placed?'':`<p class="small muted" style="margin:6px 0 0">Not on the compass yet: it needs a stance on at least 3 economic and 3 authoritarian–libertarian questions.</p>`}
    ${chamber?`<div class="cmp-legend small"><span><i class="cmp-dot cmp-D"></i>Democrats</span><span><i class="cmp-dot cmp-R"></i>Republicans</span><span><i class="cmp-dot cmp-I"></i>Independents</span><span class="muted">Bigger bubble = more members</span></div>`:''}</section>`;
}
// Drawn at the size it's shown. Beside the position card, it's sized so the left column (the compass and DW-NOMINATE)
// ends where the right one (the position card and its sources) does, never under 400 pixels; stacked, the column's width.
function mountCompass(pane,s){
  const card=pane.querySelector('#i-compass'),box=card?.querySelector('.cmp-box');if(!box)return;
  const place=compassOf(withQ(s),QUESTIONS.questions),list=chamberCompass(s.chamber),portrait=PORTRAITS[s.id]?.file?'/'+PORTRAITS[s.id].file:'';
  const draw=size=>{box.innerHTML=compassSvg({me:s,place,list,size,portrait});};
  const fit=()=>{
    if(!box.isConnected)return;
    const lead=card.closest('.st-lead'),w=Math.min(520,box.clientWidth);if(!(w>0))return;
    if(!lead||getComputedStyle(lead).gridTemplateColumns.split(' ').length<2){draw(w);return;}
    lead.classList.add('fitting');draw(w);
    const extra=lead.querySelector('.st-lead-l').getBoundingClientRect().height-lead.querySelector('.st-lead-r').getBoundingClientRect().height;
    draw(Math.min(w,Math.max(Math.min(400,w),w-extra)));lead.classList.remove('fitting');
  };
  fit();resizers.push(fit);document.fonts?.ready?.then(fit);
}
function qRecordHTML(s,q,ev,meta,want){
  const st=qstOf(s)[q.id]||null,rows=recordRows(ev?.[q.id]||[],meta?.[q.id]||{}),mark=side=>want==null?'·':side===want?'✓':'✕';
  const cls=side=>want==null?'':side===want?'yes':'no';
  const li=r=>`<li class="evi"><span class="mk ${cls(r.side)}">${mark(r.side)}</span><div><div><span class="chip ghost">${esc(r.what)}</span> <b>${esc(r.title)}</b> <span class="mono muted">${esc(r.date||'date not given')}</span></div>
    <div class="small">Counts toward "${esc(q.sides[r.side])}"${r.credited?`: <b>${r.pts} point${r.pts===1?'':'s'}</b>`:`: ${QREPEAT[r.repeat]||QREPEAT.bill}`}</div>
    <div class="small muted">${r.why?`<b>What it does:</b> ${esc(r.why)} `:''}${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)} ↗</a>`:''}${r.rollUrl?` · <a href="${esc(r.rollUrl)}" target="_blank" rel="noopener">roll call ↗</a>`:''}</div></div></li>`;
  const carried=(st?.carried?.items||[]).map(it=>`<li class="evi"><span class="mk ${cls(it.side)}">${mark(it.side)}</span><div><div><span class="chip ghost">${esc(TYPEL[{state:'state_vote',act:'official_act',signed:'official_act',vetoed:'official_act',wh:'official_act',vote:'vote',s:'sponsored',c:'cosponsored'}[it.kind]]||it.kind)}</span> <b>${esc(it.title||'')}</b> <span class="mono muted">${esc(it.date||'date not given')}</span></div><div class="small">Counts toward "${esc(q.sides[it.side])}": <b>${it.pts} point${it.pts===1?'':'s'}</b></div><div class="small muted">${esc(it.why||'')} ${it.src?.u?`<a href="${esc(it.src.u)}" target="_blank" rel="noopener">${esc(it.src.t||'source')} ↗</a>`:''}</div></div></li>`);
  const stmts=(st?.statements||[]).map(x=>`<li class="evi"><span class="mk ${x.status==='cancelled'?'':cls(x.side)}">${x.status==='cancelled'?'–':mark(x.side)}</span><div><div><span class="chip ghost">Statement</span> <b>${esc(x.title||'')}</b> <span class="mono muted">${esc(x.date||'date not given')}</span></div><div class="small">${x.status==='cancelled'?`<b>Not counted:</b> said "${esc(q.sides[x.side])}", then a later vote on this question went the other way.`:x.status==='changed'?`<b>Changed position:</b> an earlier vote went the other way; this statement counts toward "${esc(q.sides[x.side])}": ${st.statementPoints} point${st.statementPoints===1?'':'s'}.`:`Counts toward "${esc(q.sides[x.side])}": ${st.statementPoints} point${st.statementPoints===1?'':'s'}`}</div><div class="small muted">${esc(x.why||'')} ${x.src?.u?`<a href="${esc(x.src.u)}" target="_blank" rel="noopener">${esc(x.src.t||'source')} ↗</a>`:''}</div></div></li>`);
  const rated=(st?.ratings||[]).map(r=>{const given=r.grade?`${r.grade}${r.score!=null?` (${r.score}%)`:''}`:`${r.score}%`;
    return `<li class="evi"><span class="mk ${cls(r.side)}">${mark(r.side)}</span><div><div><span class="chip ghost">Group rating</span> <b><span data-rating="${esc(r.group||'')}">${esc(r.org)}</span>: ${esc(given)}</b> <span class="mono muted">${esc(String(r.year||'year not given'))}</span></div>
    <div class="small">Counts toward "${esc(q.sides[r.side])}": <b>${r.pts} point${r.pts===1?'':'s'}</b></div>
    <div class="small muted">${esc(r.org)}${/s$/.test(r.org)?"'":"'s"} scorecard favors "${esc(q.sides[r.favors])}". A rating above 50% counts toward that side and one below toward the other, up to 3 points the further it is from 50%. ${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">Their rating ↗</a>`:''}</div></div></li>`;});
  const all=[...stmts,...rated,...carried,...rows.map(li)];
  return all.length?`<ul class="evl">${all.join('')}</ul>`:`<p class="small muted" style="margin:4px 0 0">No vote, bill, statement or group rating on this question was found for ${esc(s.short||s.name)}.</p>`;
}
function qLine(q,st){const s=st?.s??null;return `<b>${esc(stanceWord(s,q.sides))}</b>${st?.total?` <span class="muted small">· ${st.a} point${st.a===1?'':'s'} for "${esc(q.sides[0])}", ${st.b} for "${esc(q.sides[1])}"${s==null?` (a stance needs ${MIN_POINTS})`:''}</span>`:''}`;}
// ----- The questions of a category, as a table: each question with their stance, and everything behind it -----
// The stance and its net points, e.g. "YES (+16)": the points for the side they lean to minus the other side's, rounded,
// with + when that side is the question's liberal one, − when it's the conservative one, and no sign when the question
// has no liberal side. Colored like the lean (blue liberal, red conservative, gray neither); the question stays white.
const Q_SHOWN=6;
// Why a record item adds no points of its own (public/question-scores.js recordRows "repeat").
const QREPEAT={bill:'counted once on this bill',reintroduced:'counted once: the same bill from another Congress counts',congress:'counted once: a vote on the same bill this Congress counts'};
function qStanceHead(q,st){
  const s=st?.s??null,word=stanceWord(s,q.sides);
  if(s==null)return `<div class="qt-word qt-none">${esc(word.toUpperCase())}</div>`;
  const {net,sign}=stanceNet(st,q),lean=questionLean(s,q);
  return `<div class="qt-word"${lean==null?'':leanStyle(lean)}>${esc(word.toUpperCase())} <span class="qt-net">(${sign}${net})</span></div>`;
}
// The side an item counts toward, with its points: blue for the liberal side, red for the conservative one.
const qSideVar=(q,side)=>q.liberal==null?'--ink-2':side===q.liberal?'--dem':'--rep';
const qPill=(q,side,pts)=>`<span class="qt-pill" style="--qt-c:var(${qSideVar(q,side)})">${esc(q.sides[side])}${pts==null?'':` · ${pts} pt${pts===1?'':'s'}`}</span>`;
const qOff=t=>`<span class="qt-pill qt-off">${esc(t)}</span>`;
const qYear=d=>String(d||'').slice(0,4);
// Where a statement was said, short: "Campaign website, 2020", "Bluesky post, 2026 campaign", "Press release, 2025".
function qSaidWhere(x){
  const t=x.tagged?String(x.title||''):String(x.src?.t||x.title||'');
  const m=/^Campaign website, (\d{4})/.exec(t);if(m)return `Campaign website, ${m[1]}`;
  if(/ post, \d{4} campaign$/.test(t))return t;
  const head=t.split(':')[0].trim()||'Statement';return /\b\d{4}\b/.test(head)?head:`${head}${x.date?`, ${qYear(x.date)}`:''}`;
}
// Every item behind a question, in order: statements, group ratings, carried-over acts, votes, then bills.
function qItems(s,q,ev,meta){
  const st=qstOf(s)[q.id]||{},out=[],link=(u,t)=>u?`<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`:t;
  for(const x of st.statements||[]){
    const quote=String(x.why||'').replace(/\s+/g,' ').trim(),where=link(x.src?.u,esc(qSaidWhere(x)));
    const tail=x.status==='cancelled'?qOff('not counted: a later vote went the other way'):`${qPill(q,x.side,st.statementPoints??QPOINTS.statement)}${x.status==='changed'?` ${qOff('changed position')}`:''}`;
    out.push(`<span class="qt-k">Said</span> ${quote?`<i>${esc(quote)}</i> `:''}<span class="qt-src">${where}</span> ${tail}`);
  }
  for(const r of st.ratings||[])out.push(`<span class="qt-k">Rated</span> ${esc(r.grade||`${r.score}%`)} by ${link(r.url,`<span data-rating="${esc(r.group||'')}">${esc(r.org)}</span>`)}${r.year?`, ${esc(String(r.year))}`:''} ${qPill(q,r.side,r.pts)}`);
  for(const it of st.carried?.items||[]){
    const label=TYPEL[{state:'state_vote',act:'official_act',signed:'official_act',vetoed:'official_act',wh:'official_act',vote:'vote',s:'sponsored',c:'cosponsored'}[it.kind]]||it.kind;
    out.push(`<span class="qt-k">${esc(label)}</span> ${link(it.src?.u,esc(it.title||''))}${it.date?`, ${qYear(it.date)}`:''} ${qPill(q,it.side,it.pts)}`);
  }
  const rows=recordRows(ev?.[q.id]||[],meta?.[q.id]||{}),rank=r=>r.kind==='s'||r.kind==='c'?1:0;
  for(const r of [...rows].sort((a,b)=>rank(a)-rank(b))){
    const what=r.what==='Voted Yea'?'Voted YES on':r.what==='Voted Nay'?'Voted NO on':r.what==='Voted'?'Voted on':r.what;
    const title=String(r.title||'').length>80&&r.why?r.why.replace(/\.$/,''):r.title;
    out.push(`<span class="qt-k">${esc(what)}</span> ${link(r.url,esc(title))}${r.date?`, ${qYear(r.date)}`:''}${r.rollUrl?` <a class="qt-src" href="${esc(r.rollUrl)}" target="_blank" rel="noopener">roll call</a>`:''} ${r.credited?qPill(q,r.side,r.pts):qOff(`${q.sides[r.side]} · ${QREPEAT[r.repeat]||QREPEAT.bill}`)}`);
  }
  return out;
}
function qItemsHTML(items){
  if(!items.length)return '<p class="small muted" style="margin:0">Nothing on record behind this yet.</p>';
  const more=items.length-Q_SHOWN;
  return `<ul class="qt-list">${items.map((h,i)=>`<li${i>=Q_SHOWN?' class="qt-extra" hidden':''}>${h}</li>`).join('')}</ul>${more>0?`<button type="button" class="qt-more" data-n="${items.length}">Show all ${items.length} →</button>`:''}`;
}
function qTableHTML(s,c){
  const st=qstOf(s),qs=c.questions.filter(q=>q.s!=null||st[q.id]?.total).sort((a,b)=>(st[b.id]?.total||0)-(st[a.id]?.total||0));
  return `<table class="qt"><thead><tr><th scope="col">Question and their stance</th><th scope="col">Based on: statements, ratings and votes</th></tr></thead><tbody>${qs.map(q=>{const x=st[q.id]||{a:0,b:0};
    return `<tr data-q="${esc(q.id)}"><td class="qt-q">${qStanceHead(q,x)}<div class="qt-text">${issIcon(q.cat||c.id)}${esc(q.q)}</div><div class="qt-pts">${x.a} pts for "${esc(q.sides[0])}" · ${x.b} for "${esc(q.sides[1])}"${x.s==null?` · a stance needs ${MIN_POINTS}`:''}${x.statementsOnly?' · from statements only, no votes or bills on it':''}</div></td>
      <td class="qt-items"><p class="small muted" style="margin:0">Loading the record…</p></td></tr>`;}).join('')}</tbody></table>`;
}
function mountQCats(s,host,x){
  if(!host)return;
  // One row a category (Nov. 27, 2026: the "Lean on each category" table folded in): its lean on the bar, the number,
  // and what it's based on; a category with a question on record opens to its questions and the record behind each.
  const row=c=>{const pos=c.lean==null?`<span class="q-pos muted">${c.onRecord?'No left–right question on record':'No record yet'}</span>`:`<span class="q-pos"><b>${signed(c.lean)}</b> <span class="muted">${esc(leanLabel(c.lean))}</span></span>`;
    const bar=c.lean==null?'<span class="q-bar"></span>':`<span class="q-bar st-lean${c.lean<0?' neg':''}" style="--x:${leanPos(c.lean)}%" aria-hidden="true"><i></i></span>`;
    const n=c.onRecord?`${c.n} of ${c.questions.length} question${c.questions.length===1?'':'s'} placed${c.onRecord>c.n?` (and ${c.onRecord-c.n} with no left–right side)`:''}`:'';
    return `<span class="q-ic">${issIcon(c.id)}</span><b class="q-name">${esc(c.label)}</b>${bar}${pos}<span class="q-n muted">${n}</span>`;};
  host.innerHTML=`<p class="small muted">Open a category for its questions, their stance on each, and the statements, ratings and votes behind it.</p>${(x.categories||[]).map(c=>c.onRecord?`<details class="st-more q-cat" data-cat="${esc(c.id)}"><summary class="q-cat-row">${row(c)}</summary><div class="st-more-b">${qTableHTML(s,c)}</div></details>`:`<div class="q-cat q-cat-none"><div class="q-cat-row">${row(c)}</div></div>`).join('')}`;
  const fill=async d=>{if(d.dataset.done)return;d.dataset.done='1';const [ev,meta]=await Promise.all([qEvidence(s),qMeta()]);
    d.querySelectorAll('tr[data-q]').forEach(tr=>{const q=QISSBY[tr.dataset.q];if(q)tr.querySelector('.qt-items').innerHTML=qItemsHTML(qItems(s,q,ev,meta));});
    d.querySelectorAll('.qt-more').forEach(b=>b.addEventListener('click',()=>{const cell=b.closest('.qt-items'),open=b.dataset.open!=='1';
      cell.querySelectorAll('.qt-extra').forEach(li=>{li.hidden=!open;});b.dataset.open=open?'1':'0';b.textContent=open?'Show fewer':`Show all ${b.dataset.n} →`;}));
    bindTips(d);};
  host.querySelectorAll('details.q-cat').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)fill(d);}));
}
// "Summary: Stance on Mainstream Issues" (Dec. 10, 2026): the owner's list of widely debated proposals, each read from
// the question record below (public/mainstream-issues.js). Shown, not scored. A row opens to the record behind it.
function miRowHTML(x,i,grp){
  const open=hasEvidence(x),sub=x.mark==='untracked'?'No question on the site covers this yet':x.narrow?'Only close to a question on the site (narrower or a specific level), so what they said on the question isn\'t counted':x.mark==='none'?'Nothing they have said on it in the records read':x.mark==='mixed'?`Said both: ${x.pts} for, ${x.against} against`:`${x.n} statement${x.n===1?'':'s'} of theirs`;
  const head=`<span class="mi-ic ${x.mark}" aria-hidden="true">${MARK_ICON[x.mark]}</span><span class="mi-l">${esc(x.label)}<small>${esc(sub)}</small></span><span class="mi-w ${x.mark}"><b>${MARK_WORD[x.mark]}</b></span>`;
  return open?`<details class="mi-row" data-mi="${grp}${i}"><summary>${head}</summary><div class="mi-src"></div></details>`:`<div class="mi-row mi-static"><div class="mi-h">${head}</div></div>`;
}
function miColHTML(title,list,grp){
  return `<div class="mi-col"><h5>${title}<small>${list.filter(hasEvidence).length} of ${list.length} said</small></h5>${list.map((x,i)=>miRowHTML(x,i,grp)).join('')}</div>`;
}
// "Stance on Mainstream Issues" in the Overview's Summary (Dec. 16, 2026): a check if they said they support the issue, an X
// if they said they oppose it, from their statements only (public/mainstream-issues.js). Shown, not scored.
function mountMainstream(s,host){
  if(!host)return;
  const stances=qstOf(s),marks=issueMarks({stances});
  const t=issueTally(marks),name=s.short||s.name;
  host.innerHTML=`<details class="st-more mi" id="mi-sum"><summary><span class="mi-t">Stance on Mainstream Issues</span><span class="mi-tally"><span class="y"><b>${t.supports}</b> supports</span><span class="n"><b>${t.opposes}</b> opposes</span><span><b>${t.mixed}</b> said both</span><span><b>${t.none}</b> no statement yet</span></span></summary><div class="st-more-b">
    <p class="small muted">Where ${esc(name)} says they stand on ${marks.liberal.length+marks.conservative.length} widely debated proposals. A check means they said they support it and an X that they said they oppose it, from statements tagged with a quote and link. Nothing said is never an X. Open a row for what they said. This isn't scored.</p>
    <div class="mi-legend">${['yes','no','mixed','none','untracked'].map(k=>`<span><i class="mi-ic ${k}" aria-hidden="true">${MARK_ICON[k]}</i>${MARK_WORD[k]}</span>`).join('')}</div>
    <div class="mi-cols">${miColHTML('Liberal mainstream issues',marks.liberal,'l')}${miColHTML('Conservative mainstream issues',marks.conservative,'c')}</div>
    <p class="mi-foot">Only what they said counts: a statement on the question the issue comes from, on the issue's side (a check) or the other side (an X). Their votes, bills and group ratings are not used here; they are on the Ideology tab. An issue narrower than its question or only close to it (such as an arms embargo on Israel, or a $15 minimum wage) can't be told apart from a statement on the whole question, so it reads No statement yet.</p></div></details>`;
  host.querySelectorAll('details.mi-row').forEach(d=>d.addEventListener('toggle',()=>{
    if(!d.open||d.dataset.done)return;d.dataset.done='1';
    const grp=d.dataset.mi[0]==='l'?'liberal':'conservative',it=MAINSTREAM_ISSUES[grp][+d.dataset.mi.slice(1)];
    const src=issueSources(it,{st:stances[it.q]}),shown=4,q=QUESTIONS.questions.find(x=>x.id===it.q);
    const lead=marks[grp][+d.dataset.mi.slice(1)].mark!=='no';
    const li=x=>`<li${x.forIssue===lead?'':' class="mi-ag"'}>Said: <i>“${esc(x.text)}”</i>${x.date?` · ${esc(fmtDate(String(x.date).slice(0,10)))}`:''}${x.url?` <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.link)} ↗</a>`:''}${x.forIssue===lead?'':' <span class="muted">(the other way)</span>'}</li>`;
    d.querySelector('.mi-src').innerHTML=`<ul>${src.slice(0,shown).map(li).join('')}</ul>${src.length>shown?`<p>+ ${src.length-shown} more on the Ideology tab.</p>`:''}<p>${it.approx?`${esc(it.approx)}.`:q?`From the question “${esc(q.ask||q.q)}”`:''}</p>`;
  }));
}
function paneIdeology(s,pane){
  const x=sixOf(s).ideology,max=100;
  const byIssue=ratingGroups(s),cells=list=>list.length?list.map(x=>ratingCell(s,x.g.org)).join('<br>'):'<span class="muted">None tracked</span>';
  const issues=[...RATING_ISSUES,...Object.keys(byIssue).filter(i=>!RATING_ISSUES.includes(i))].filter(i=>byIssue[i]&&(byIssue[i].conservative.length||byIssue[i].liberal.length));
  const noSide=Object.entries(byIssue).flatMap(([i,v])=>v.none.map(x=>`${ratingCell(s,x.g.org)} <span class="muted small">(${esc(i)})</span>`));
  const ratings=leanLegendHTML()+stTable(['Issue','Conservative side','Liberal side'],issues.map(i=>[esc(i),cells(byIssue[i].conservative),cells(byIssue[i].liberal)]),'st-pairs',[])
    +(noSide.length?`<p class="small muted">On neither side (shown, not counted in the Ratings lean): ${noSide.join(' · ')}</p>`:'');
  const pv=x.lean==null?x.provisional:null;
  const position=`<div class="st-ideo-pos"><div class="st-ideo-n">${x.lean!=null?`<b${leanStyle(x.lean)}>${signed(x.lean)}</b><span>${esc(x.label)}</span>`:pv?`<b class="st2-prov">${signed(pv.lean)}</b>${provQ('Provisional, not placed yet',provisionalExplain('ideology',pv))}`:'<b>Not placed yet</b>'}</div>${leanScale(s,x)}${x.lean==null?`<p class="small">${esc(x.why)}.</p>`:''}</div>`;
  const checks=`<div class="st-checks"><div class="st-check"><h4>DW-NOMINATE <span class="muted small">(Voteview)</span></h4>${x.dw==null?'<p class="small muted">No score: it covers members of Congress, from their roll-call votes.</p>':`<div class="st-check-n">${s.ideo.dim1.toFixed(3)} → <b>${signed(x.dw)}</b></div><p class="small muted">Their career score, on the same scale. It rarely passes ±80, so it reads closer to the middle than the issue leans.</p>`}</div>
    <div class="st-check"><h4>Ratings lean</h4>${x.ratings.lean==null?'<p class="small muted">Not read yet: the groups\' scorecards are read from their own sites once a year.</p>':`<div class="st-check-n"><b>${signed(x.ratings.lean)}</b></div>`}</div></div>`;
  const measures=stTable(['Measure','Lean','Based on'],[['Category leans (overall)',x.lean==null?'—':`<b>${signed(x.lean)}</b>`,`${x.scored} categor${x.scored===1?'y':'ies'} of questions`],['Ratings lean',x.ratings.lean==null?'<span class="muted">not read yet</span>':`<b>${signed(x.ratings.lean)}</b>`,`${x.ratings.rows.length} group rating${x.ratings.rows.length===1?'':'s'}`],['DW-NOMINATE',x.dw==null?'—':`<b>${signed(x.dw)}</b>`,'Voteview, career']],'st-measures');
  pane.innerHTML=stFrame(s,'ideology',{
    res:{position,badge:x.lean!=null?`${signed(x.lean)} · ${x.label}`:pv?`Provisional: ${signed(pv.lean)}`:'Not placed yet',lean:x.lean,label:x.label,why:x.why,provisional:pv},breakdown:measures,needsTitle:'What we need to place them',
    formula:'Overall lean = the average of the category leans, from −100 (liberal) to +100 (conservative)',breakdownTitle:'Where they stand',breakdownNote:'Their place on the scale and the measures behind it.',
    sources:['<b>Votes:</b> roll calls in Congress, and state votes for state legislators.','<b>Bills:</b> bills they sponsored and cosponsored.','<b>Statements:</b> what they told voters on their campaign websites and in campaign posts, and reviewed speeches, press releases and posts, each tagged by hand to a question with its quote, date and link: 1 point each beside a record of votes or bills on the question, 3 where there is none, at most one per question per campaign, cancelled when a later vote on the question went the other way.','<b>Each vote\'s side:</b> coded and cited on each question (which side of the question a Yea takes).','<b>Voteview:</b> DW-NOMINATE.','<b>Group scorecards:</b> each group\'s own published ratings.'],
    needs:x.needs,
    notes:[['A position, not a grade.','Liberal and conservative are shown neutrally. Trustworthy, Effectiveness, Big Money Independence, Ethics Record and Working Families First are the grades.'],['When the measures disagree,','the gap is shown, not averaged away.']],
    evidenceTitle:'Evidence: positions and outside ratings',
    evidence:`<h4 class="st-sub">Lean on each category <span class="muted small">(−100 liberal to +100 conservative)</span></h4><div class="q-cats" id="q-cats"><p class="small muted">Open a category for its questions and the record behind each.</p></div>${checks}<h4 class="st-sub">Interest-group ratings</h4><p class="small muted">Published ratings, shown in opposing pairs, with the year and a link. A group that scores in percent is shown as a letter on this site's scale (A 90 and up, B 80, C 70, D 60, F below 60), with its percent beside it; a group that gives letter grades is shown with its own. The color is how highly that group rates them, green high to red low, not a judgment of the group or the person.${GROUP_RATINGS.checked?` Read ${esc(fmtDate(GROUP_RATINGS.checked))}.`:''} A group without a rating says why; groups with no current ratings of members of Congress aren't listed. A group whose scorecard is about one topic also counts on that topic's question, up to 3 points; it's listed with the question's record.</p>${ratings}
      <section class="st-match" id="i-match"><h4 class="st-sub">Your Match</h4><p class="small muted">Compare your positions on each question with ${esc(s.short||s.name)}'s record. Saved only in this browser.</p><details class="st-more st-match-b"><summary>Set your positions</summary><div class="st-more-b"><div id="m-al"></div></div></details></section>`,
    lead:`${compassBlock(s)}${ideoBlock(s,'ideo2',{compact:true})}`,
    shown:`<div id="rec-ideo"><div class="chart">${kvBlock(s,'kv2',true)}</div></div>${positionBlock(s)}<p class="small">The bills ${esc(s.short||s.name)} sponsored and cosponsored are on the <a href="#${s.id}-showsup">Effectiveness</a> tab.</p><div id="legislation-record"></div>`,
    calc:`${stF('Stance on a question = (points for one side − points for the other) ÷ all points, from at least 3 points')}${stF('Question lean = 100 × the stance, with the conservative side as plus')}${stF('Category lean = average of its question leans')}${stF('Overall lean = average of the category leans (placed with stances on at least 15 questions across 5 categories, 2 or more in each; from 3 categories, provisional)')}${stF('Ratings lean = average of (2 × score − 100) for conservative groups and −(2 × score − 100) for liberal groups')}${stF('DW-NOMINATE lean = 100 × their first-dimension score')}${stF('Your Match = share of their record on your side, by issue, weighted by how much each issue matters to you')}
      <p class="small">Points: a vote 1, a cosponsorship 1, a sponsored bill or amendment or an official act 1.5, a group rating on the question's topic up to 3 (3 × |2 × score − 100| ÷ 100, toward the group's side above 50%, the other side below), and a statement 1 beside a record of votes or bills on the question, 3 where there is none. One credit per bill (the higher value, once); a bill reintroduced in a later Congress and (co)sponsored again counts once, and votes on the same bill in one two-year Congress count once. With fewer than 3 points a question reads "Not on record". Letter grades convert A 100, B 75, C 50, D 25, F 0.</p>`,
    assumptions:['Votes, bills, amendments and cosponsorships set the stance on each question.','What they did weighs most: a statement counts 1 point beside a record of votes or bills on the question, 3 only where there is none, and nothing when a later vote on the question went the other way.','Repeats count once: the same bill reintroduced and cosponsored again, and votes on the same bill in one Congress.','Each vote\'s side on its issue is reviewed and cited; the issue says which side is the liberal one.','Questions with no liberal side (they split both parties, or have no left–right side) are shown and count in Your match, but not in the lean.','Group ratings are read from each group\'s own site once a year and shown as published, with the year and a link. Groups whose sites block scripts or publish only images are left out rather than entered by hand. Vote Smart isn\'t used: its ratings cost $350 a month.','A group whose scorecard is about one topic also counts on that topic\'s question (for example LCV on tightening climate rules, NumbersUSA on border security). Groups that rate across many topics, such as Heritage Action, CPAC and ProgressivePunch, count only in the Ratings lean.','DW-NOMINATE comes from Voteview.'],
    method:'ideology'});
  alignInto(s,pane.querySelector('#m-al'));
  mountIdeo('ideo2',s);mountKV('kv2',s);mountCompass(pane,s);
  recordInto(s,pane.querySelector('#legislation-record'));
  mountQCats(s,pane.querySelector('#q-cats'),x);
  bindTips(pane);
}

// ----- Trustworthy (called Keeps Their Word until Dec. 2, 2026; the key stays "word") -----
// Each promise (public/promises.json, scripts/build-promises.mjs) and each reviewed check (research statements), with
// what they did afterward and the verdict. Status: [class, icon, label].
const PSTAT={broken:['b','✕','Broken'],alleged:['al','✕','Allegedly broken'],unclear:['u','?','Unclear · needs review'],partly:['pk','◐','Partially kept (½)'],kept:['k','✓','Kept'],'no-action':['n','◷','Not yet due'],'not-tested':['t','⧗','Not tested yet'],'due':['n','◷','Not yet due'],'second-bill':['t','⧗','Waiting for a second bill'],'nothing-yet':['t','⧗','Waiting for something to vote on'],'reviewed-wait':['t','–','Reviewed, not counted'],'out':['t','⧗','Not in office'],'not-counted':['t','–','Listed, not scored'],'alleged-review':['u','?','Allegedly broken · waiting for review']};
// The four verdicts as the tab explains them (approved 2026-11-13): [status, points, rule, example].
const VERDICTS=[
  ['kept','1 point','They acted on it in office: they voted for, introduced or (co)sponsored bills that do what they promised (at least 2 bills: one alone isn\'t enough), and nothing they did afterward went against it.','Example: they promised Medicare for All, and in office they cosponsored the Medicare for All Act each time it was reintroduced.'],
  ['partly','½ point','They acted on part of it: they introduced, (co)sponsored or voted for a bill that goes only partway, or only part of what they said holds up.','Example: they promised a $15 minimum wage, then cosponsored a bill raising it to $12.'],
  ['alleged','0 points','They promised to act, then introduced, (co)sponsored or voted on nothing about it for GRACE, while other members of their chamber were acting on it. "Alleged" because it rests on what\'s missing from the record, not on a vote against it.','Example: they campaigned on stronger antitrust laws, but years into their term they haven\'t introduced, cosponsored or voted on an antitrust bill, while colleagues acted on the issue dozens of times.'],
  ['broken','0 points','They voted against what they promised on at least 2 bills, or backed it at first and then voted against it on 2 later bills.','Example: they promised to support capping insulin prices, then voted no when the cap came to the floor.']];
const PORDER=['broken','alleged','alleged-review','unclear','partly','kept','due','second-bill','nothing-yet','reviewed-wait','out','no-action','not-tested','not-counted'];
// What an uncounted promise is waiting for (since Dec. 8, 2026), shown as its own group: a deadline that hasn't come
// ("no action yet", or someone who won and hasn't taken office), a second bill, something to vote on, a reviewer's
// decision, or a seat. Only the label changes: the grade reads the status, as before.
const nextJan3=today=>{const t=String(today||new Date().toISOString().slice(0,10)),y=+t.slice(0,4),d=`${y}-01-03`;return t<=d?d:`${y+1}-01-03`;};
const startsOf=(p,today)=>p.starts||(/^Won in \d{4}; checked once they take office/.test(p.why||'')?nextJan3(today):null);
const addMonthsISO=(d,m)=>{const [y,mo,dd]=d.split('-').map(Number),x=new Date(Date.UTC(y,mo-1+m,dd));return x.toISOString().slice(0,10);};
function waitKind(p,status,today){
  if(status==='no-action')return 'due';
  if(status!=='not-tested')return status;
  if(startsOf(p,today))return 'due';
  return {'one-bill':'second-bill','nothing-to-oppose':'nothing-yet',reviewed:'reviewed-wait','not-in-office':'out','left-office':'out'}[p.rule]||'not-tested';
}
// The strength of the evidence behind a verdict (since Dec. 8, 2026), after Plain Promise's evidence grades: official
// records (votes, bills, official actions), an independent fact-check, or none yet. Only shown, never scored.
const EVC={official:['ev-off','Official records'],independent:['ev-ind','Independent fact-check'],none:['ev-none','None yet']};
const evLine=(k,text)=>`<p class="tw-ev"><span class="ev ${EVC[k][0]}"><i aria-hidden="true"></i>${EVC[k][1]}</span><span>${esc(text)}</span></p>`;
function promiseEvidence(p){
  const acts=p.acts||[],plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
  if(p.record?.url)return `<p class="tw-ev"><span class="ev ${EVC.official[0]}"><i aria-hidden="true"></i>${EVC.official[1]}</span><span>${esc(p.record.text||'Reviewed against the public record.')} <a href="${esc(p.record.url)}" target="_blank" rel="noopener">record ↗</a></span></p>`;
  if(acts.length){
    const state=acts.filter(a=>String(a[1]).startsWith('state:')),fed=acts.filter(a=>!String(a[1]).startsWith('state:'));
    const roll=c=>fed.filter(a=>(a[2]==='y'||a[2]==='n')&&String(a[1]).includes(`#${c}`)).length;
    const parts=[[fed.filter(a=>a[2]==='s').length,'sponsorship'],[fed.filter(a=>a[2]==='c').length,'cosponsorship'],[roll('H'),'House vote'],[roll('S'),'Senate vote'],[state.length,'state legislature action']].filter(([n])=>n).map(([n,w])=>plural(n,w));
    const from=[fed.some(a=>a[2]==='s'||a[2]==='c')&&'Congress.gov',roll('H')&&'the House Clerk',roll('S')&&'the Senate',state.length&&'the state legislature\'s records'].filter(Boolean);
    const list=parts.length>1?`${parts.slice(0,-1).join(', ')} and ${parts.at(-1)}`:parts[0]||plural(acts.length,'action');
    return evLine('official',`${p.rule==='reviewed'?'Read by a reviewer: ':''}${list}${from.length?`, from ${from.length>1?`${from.slice(0,-1).join(', ')} and ${from.at(-1)}`:from[0]}`:''}.`);}
  if(p.rule==='reviewed')return evLine('official','A reviewer\'s reading of the public record: bills, votes and official actions.');
  if(p.rule==='no-action')return evLine('official','No bill or vote of theirs on it in the congressional record, while other members acted on it.');
  if(p.rule==='no-record')return evLine('official','No bill or vote on it from anyone in their chamber in the records read.');
  return evLine('none','No bill or vote of theirs on it since the promise.');
}
// A reviewed check's status: consistent is kept, partial (partly supported) and changed (a changed position) partially
// kept, contradiction (what they did went against what they said) broken.
const CHECK_STATUS={consistent:'kept',partial:'partly',compromise:'partly',changed:'partly',contradiction:'broken',unclear:'unclear',outcome:'unclear',pending:'not-tested'};
// An unacted contradiction (the term ended with no action) is allegedly broken, as in the grade.
const checkVerdict=x=>x.vague||x.debate?'not-counted':x.assessment==='contradiction'&&x.unacted?'alleged':CHECK_STATUS[x.assessment]||'unclear';
const PKIND={campaign:'Campaign',office:'In office',check:'Reviewed check',implied:'Implied promise'};
const pPill=st=>{const [c,i,l]=PSTAT[st]||PSTAT['not-tested'];return `<span class="kw-pill kw-${c}">${i} ${esc(l)}</span>`;};
const PACT={s:'Sponsored',c:'Cosponsored',y:'Voted Yes',n:'Voted No'};
// A government site's host name (congress.gov, clerk.house.gov…), or null.
const govHost=u=>{try{const h=new URL(u).hostname.replace(/^www\./,'');return /\.gov$/.test(h)?h:null;}catch{return null;}};
function wordItems(s){
  const today=SIX_CTX.today,pledged=new Set((s.statements||[]).filter(x=>x.pledge?.kind==='stock-trading').map(()=>'congress-stock-trading'));
  // A promise on a reviewed pledge's question (stock trading) is left to the reviewed check, as in the grade.
  const promises=(s.promises||[]).filter(p=>!p.qs.some(([q])=>pledged.has(q))).map(p=>({type:'promise',p,status:waitKind(p,promiseStatus(p,today),today),kind:p.kind,date:p.date}));
  const checks=(s.statements||[]).map(x=>({type:'check',x,status:checkVerdict(x),kind:'check',date:String(x.said?.date||'').slice(0,10)}));
  return [...promises,...checks].sort((a,b)=>PORDER.indexOf(a.status)-PORDER.indexOf(b.status)||String(b.date).localeCompare(String(a.date)));
}
// One action after (or before) a promise: [question, bill, kind, date, side].
function pActRow(a,side,meta){
  // A state legislature bill (since Dec. 2, 2026): its name and link come with the action.
  if(String(a[1]).startsWith('state:')){const [,ref,kind,date,aside,sm]=a,ok=aside===side,t=sm?.t||ref.slice(6);
    return `<div class="kw-a"><span class="ic ${ok?'y':'x'}" aria-label="${ok?'goes the promise\'s way':'goes against the promise'}">${ok?'✓':'✕'}</span><span class="what">${esc(PACT[kind]||kind)}</span>
    <span class="bill">${sm?.u?`<a href="${esc(sm.u)}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(t)}<small>In the state legislature</small></span><span class="d">${esc(fmtDate(date))}</span><span class="o"></span></div>`;}
  const [q,ref,kind,date,aside]=a,bill=ref.split('#')[0],roll=ref.split('#')[1],m=meta?.[q]?.[bill]||[],L=billLink(bill),ok=aside===side;
  const title=m[2]&&String(m[2]).length<=90?m[2]:(m[1]?String(m[1]).replace(/\.$/,''):L.label),sub=m[2]&&String(m[2]).length<=90&&m[1]?m[1]:'';
  const ru=roll?rollUrl(roll):null;
  return `<div class="kw-a"><span class="ic ${ok?'y':'x'}" aria-label="${ok?'goes the promise\'s way':'goes against the promise'}">${ok?'✓':'✕'}</span><span class="what">${esc(PACT[kind]||kind)}</span>
    <span class="bill">${L.url?`<a href="${esc(L.url)}" target="_blank" rel="noopener">${esc(title)}</a>`:esc(title)} <span class="muted small">${esc(L.label.replace(/ \(\d+th Congress\)/,''))}</span>${sub?`<small>${esc(sub)}</small>`:''}</span>
    <span class="d">${esc(fmtDate(date))}</span><span class="o">${ru?`<a href="${esc(ru)}" target="_blank" rel="noopener">roll call ↗</a>`:''}</span></div>`;
}
function promiseCard(s,it,meta,open){
  const p=it.p,sides=new Map(p.qs.map(([q,v])=>[q,v])),qs=p.qs.map(([q])=>QISSBY[q]).filter(Boolean);
  const cat=qs[0]?(QUESTIONS.categories.find(c=>c.id===qs[0].cat)?.name||''):'',catId=qs[0]?.cat||null;
  const quote=p.sentence?`…${esc(p.quote)}…`:esc(p.quote),from=p.sentence?`<p class="kw-from">From the sentence: “${esc(p.sentence).replace(esc(p.quote),`<mark>${esc(p.quote)}</mark>`)}”</p>`:'';
  const acts=[...p.acts].sort((a,b)=>b[3].localeCompare(a[3])),shown=4,sideOf=a=>sides.get(a[0]);
  const actsHTML=acts.length?`<details class="kw-acts kw-after"><summary><h6>What ${esc(s.short)} did after the promise (${acts.length})</h6><span class="kw-open" aria-hidden="true"></span></summary>${acts.map((a,i)=>i<shown?pActRow(a,sideOf(a),meta):`<div class="kw-extra" hidden>${pActRow(a,sideOf(a),meta)}</div>`).join('')}${acts.length>shown?`<button type="button" class="qt-more kw-more" data-n="${acts.length}">Show all ${acts.length} →</button>`:''}</details>`:'';
  const before=p.beforeN?`<details class="kw-bg"><summary>Before the promise: ${p.beforeN} action${p.beforeN===1?'':'s'} (background, not counted)</summary>${p.before.map(a=>pActRow(a,sideOf(a),meta)).join('')}${p.beforeN>p.before.length?`<p class="small muted">The latest ${p.before.length} shown.</p>`:''}</details>`:'';
  const label=PSTAT[it.status]?.[2]||it.status,starts=it.status==='due'?startsOf(p,SIX_CTX.today):null;
  const why=(it.status==='alleged'||it.status==='alleged-review')&&p.status==='no-action'?`No bill or vote on it by ${fmtDate(p.deadline)}, ${GRACE_TEXT} after the promise.`
    :starts?`Won in ${+starts.slice(0,4)-1}. Their record is checked from the day they take office, ${fmtDate(starts)}; with no bill or vote of theirs on it by ${fmtDate(addMonthsISO(starts,window.PROMISES?.graceMonths||6))}, it would count as allegedly broken.`:p.why;
  const pill=it.status==='due'?`<span class="kw-pill kw-n">◷ Not yet due · ${esc(starts?`starts ${fmtDate(starts)}`:fmtDate(p.deadline))}</span>`:pPill(it.status);
  return `<details class="kw-p ${PSTAT[it.status]?.[0]||'t'}" data-status="${it.status}" data-kind="${p.kind}"${open?' open':''}><summary>
    <div class="kw-ph">${pill}<span class="kw-topic">${esc(cat)}${PKIND[p.kind]?` · ${esc(PKIND[p.kind])}`:''}</span></div>
    ${qs.length?`<p class="kw-pos">Filed as: ${qs.map(q=>`<b>${esc(q.sides[sides.get(q.id)])}</b> <span class="muted">on “${esc(q.q)}”</span>`).join('; ')}</p>`:''}
    <p class="kw-q">${issIcon(catId)}“${quote}”</p>${from}
    <p class="kw-meta">${esc(p.where)} · ${esc(fmtDate(p.date))}${p.url?` · <a href="${esc(p.url)}" target="_blank" rel="noopener">source ↗</a>`:''}</p>
    <p class="kw-why"><b>${esc(label)}.</b> ${esc(why)}${p.reviewed?` <span class="muted small">Reviewed ${esc(fmtDate(p.reviewed))}.</span>`:''}</p>${promiseEvidence(p)}</summary>
    <p class="kw-check"><b>Checked against</b> ${qs.map(q=>`“${esc(q.q)}” <span class="muted">(the promise takes the ${esc(q.sides[sides.get(q.id)])} side)</span>`).join('; ')}</p>
    ${actsHTML}${before}</details>`;
}
function checkCard(s,it,open){
  const x=it.x,src=o=>o?.u?` · <a href="${esc(o.u)}" target="_blank" rel="noopener">${esc(o.t||'source')} ↗</a>`:o?.t?` · ${esc(o.t)}`:'';
  const note=x.vague?'A vague goal: listed, not scored.':x.debate?'Said in debate the day of the vote or the day before: listed, not scored.':x.note||'';
  return `<details class="kw-p ${PSTAT[it.status]?.[0]||'t'}" data-status="${it.status}" data-kind="check"${open?' open':''}><summary>
    <div class="kw-ph">${pPill(it.status)}<span class="kw-topic">${esc(x.topic||'')} · ${x.pledge?'Signed pledge':'Reviewed check'}</span></div>
    <p class="kw-q">${issIcon(topicCategory(x.topic))}“${esc(String(x.said?.text||'').replace(/^"|"$/g,''))}”</p>
    <p class="kw-meta">${esc(fmtDate(String(x.said?.date||'').slice(0,10)))}${src(x.said?.src)}</p>
    <p class="kw-why"><b>${esc(PSTAT[it.status]?.[2]||'')}.</b> ${esc(note)}</p>${govHost(x.did?.src?.u)?evLine('official',`A reviewer's reading of ${govHost(x.did.src.u)}.`):''}</summary>
    <div class="kw-acts"><h6>What the record shows</h6><p class="small" style="margin:0">${esc(x.did?.text||'')}</p><p class="kw-meta" style="margin:6px 0 0">${esc(String(x.did?.date||''))}${src(x.did?.src)}</p>${x.record?`<p class="small muted" style="margin:6px 0 0">Context: ${esc(x.record)}${src(x.recordSrc)}</p>`:''}${x.pledge?pledgeBlock(s,x):''}</div></details>`;
}
const GRACE_TEXT=`${window.PROMISES?.graceMonths||6} months in office`;
// A senator's or House member's promises without a full profile come in short in public/promises.json (what the grade
// needs); the quotes and the record behind them are read from public/promises/<id>.json when this tab opens.
const fullPromises=s=>s.promises?.length&&!s.promises.some(p=>p.quote)?(s.promisesLoad||=fetch(`/promises/${encodeURIComponent(s.id)}.json`,{cache:'no-cache'})
  .then(r=>r.ok?r.json():null).then(j=>{if(j?.promises)s.promises=j.promises;}).catch(()=>{})):null;
// Implied promises (since Dec. 2, 2026): a position they ran on and were backed for, approved by a reviewer, shown as its
// three parts with their sources. When someone has none, the approved example is shown instead: Susan Collins, who
// isn't on the site.
const IMPLIED_EXAMPLE={topic:'Abortion',filed:['Pro-choice','Where do you stand on abortion?'],
  steps:[['1 · The signal','Backed as pro-choice','Years of favorable ratings and support from abortion-rights groups, and her own public support for keeping Roe v. Wade.'],
    ['2 · The break','Confirmed Kavanaugh','Oct. 6, 2018: voted to confirm Brett Kavanaugh, saying she was confident he would respect Roe as precedent. June 24, 2022: he joined the majority that overturned it.'],
    ['3 · The reaction','Her backers turned away','Abortion-rights groups withdrew their support and backed her opponent.']],
  why:'The vote went against the position her backing rested on. What she did afterward still counts: a later bill to restore it could move this to partially kept.'};
const impSrc=o=>(o?.sources||[]).filter(x=>/^https?:\/\//.test(x?.u||'')).map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t||'source')} ↗</a>`).join(' · ');
function impliedCard(it,example=false){
  const p=it.p,q=p?QISSBY[p.qs[0][0]]:null,cat=example?IMPLIED_EXAMPLE.topic:q?(QUESTIONS.categories.find(c=>c.id===q.cat)?.name||''):'';
  const steps=example?IMPLIED_EXAMPLE.steps:[['1 · The signal','',p.signal?.text,p.signal],['2 · The break',fmtDate(p.date),p.break?.text,p.break],['3 · The reaction','',p.reaction?.text,p.reaction]];
  const filed=example?`<b>${esc(IMPLIED_EXAMPLE.filed[0])}</b> <span class="muted">on “${esc(IMPLIED_EXAMPLE.filed[1])}”</span>`:q?`<b>${esc(q.sides[p.qs[0][1]])}</b> <span class="muted">on “${esc(q.q)}”</span>`:'';
  return `<div class="kw-p ${PSTAT[it.status]?.[0]||'t'} tw-ex" data-status="${esc(it.status)}"><div class="kw-ph">${pPill(it.status)}<span class="kw-topic">${esc(cat)}${cat?' · ':''}Implied promise</span></div>
    ${filed?`<p class="kw-pos">Filed as: ${filed}</p>`:''}
    <div class="kw-steps tw-three">${steps.map(([n,h,t,o])=>`<div class="kw-step"><span class="n">${esc(n)}</span>${h?`<h5>${esc(h)}</h5>`:''}<p>${esc(t||'')}</p>${o&&impSrc(o)?`<p class="tw-src">${impSrc(o)}</p>`:''}</div>`).join('')}</div>
    <p class="kw-why"><b>${esc(PSTAT[it.status]?.[2]||it.status)} (implied).</b> ${esc(example?IMPLIED_EXAMPLE.why:p.why||'')}${!example&&p.reviewed?` <span class="muted small">Reviewed ${esc(fmtDate(p.reviewed))}.</span>`:''}</p>
    ${example?'<p class="kw-meta tw-exnote">An example: Susan Collins, who isn\'t on the site.</p>':''}</div>`;
}
// Truthful Statements (since Dec. 2, 2026): each checked claim (public/truth.json), its rating or whether it matches the
// record, and its source.
const TRUTH_PILL={'true':['k','✓'],'mostly-true':['k','✓'],'half-true':['pk','◐'],'mostly-false':['b','✕'],'false':['b','✕']};
function claimRow(c){
  const link=(u,t)=>u?` · <a href="${esc(u)}" target="_blank" rel="noopener">${t} ↗</a>`:'';
  if(c.kind==='record')return `<div class="tw-claim" data-k="record"><span class="kw-pill kw-${c.matches?'k':'b'}">${c.matches?'✓ Matches the record':'✕ Doesn\'t match the record'}</span><div><p class="tw-cq">“${esc(c.claim)}”</p>
    <p class="kw-meta">${[c.where,c.date?fmtDate(c.date):null].filter(Boolean).map(esc).join(' · ')}${link(c.url,'source')}</p><p class="kw-meta">Record: ${esc(c.record?.text||'')}${c.record?.url?` <a href="${esc(c.record.url)}" target="_blank" rel="noopener">↗</a>`:''}${c.note?` · ${esc(c.note)}`:''}</p>${evLine('official','Checked against the roll call.')}</div></div>`;
  const [cls,ic]=TRUTH_PILL[c.rating]||['t','–'],label=TRUTH_LABEL[c.rating]||c.label||'';
  return `<div class="tw-claim" data-k="factcheck"><span class="kw-pill kw-${cls}">${ic} ${esc(label)}</span><div><p class="tw-cq">“${esc(c.claim)}”</p>
    <p class="kw-meta"><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.publisher||'Fact-checker')} ↗</a>${c.date?` · ${esc(fmtDate(c.date))}`:''}${c.label&&String(c.label).toLowerCase().replace(/[!.]+$/,'')!==label.toLowerCase()?` · rated “${esc(c.label)}”`:''}</p>${evLine('independent',`Rated by ${c.publisher||'a fact-checker'}, independent of every campaign.`)}</div></div>`;
}
// A breakdown row's list: the first TW_SHOW items, then a "Show all N" button for the rest.
const TW_SHOW=3;
const twList=html=>`${html.map((h,i)=>i<TW_SHOW?h:`<div class="tw-extra" hidden>${h}</div>`).join('')}${html.length>TW_SHOW?`<button type="button" class="qt-more tw-more" data-n="${html.length}">Show all ${html.length} →</button>`:''}`;
function truthSection(s){
  const entry=window.TRUTH?.people?.[s.id]||{},claims=entry.claims||[],references=entry.references||[],fc=claims.filter(c=>c.kind!=='record').length,min=TRUSTWORTHY.minClaims,allowed=window.TRUTH?.publishers||[];
  const referenceList=references.length?`<details class="tw-ref"><summary>${references.length} more published fact-check link${references.length===1?'':'s'} · not scored</summary>
    <p class="small muted">Links only: CivicTrace shows the publisher and date. The claim text and rating stay out of the score when a publisher's terms are pending or its rating is outside the scoring scale. These links do not change the score.</p>
    ${twList(references.map(r=>`<div class="tw-claim" data-k="unscored-factcheck"><span class="kw-pill kw-t">Not scored</span><div><p class="tw-cq">Published fact-check</p><p class="kw-meta">${esc(r.publisher||'Fact-check publisher')}${r.date?` · ${esc(fmtDate(r.date))}`:''} · <a href="${esc(r.url)}" target="_blank" rel="noopener">open report ↗</a></p></div></div>`))}</details>`
    :'<p class="small muted tw-ref-none">No additional fact-check links are indexed in CivicTrace’s current archive. Coverage varies; this does not mean none exist.</p>';
  return `<section class="tw-truth" id="w-truth"><h4 class="st-sub">How statements are checked</h4>
    <p class="small tw-lede">Every checked claim is listed in the Score breakdown above, under Truthful Statements and its rating.</p>
    <p class="small muted">Fact-checks come from Google's Fact Check Tools, and count only from fact-checkers whose terms allow showing their ratings${allowed.length?` (${allowed.map(esc).join(', ')})`:' (none cleared yet)'}, each linked. What they say about how they voted on a bill they name is checked by a reviewer against the roll calls. This part counts once there are ${TRUTH_RULE}, so what they say about their own votes can't grade them alone${claims.length<min||fc<TRUSTWORTHY.minFactChecks?`; with ${claims.length} so far (${fc} fact-checked), it isn\'t counted yet`:''}.</p>${referenceList}</section>`;
}
function paneWord(s,pane){
  const loading=fullPromises(s);if(loading){pane.innerHTML='<p class="small muted">Loading their promises…</p>';loading.then(()=>{if(pane.isConnected)paneWord(s,pane);});return;}
  const x=sixOf(s).word,p=x.score,t=x.truth,all=wordItems(s),items=all.filter(it=>it.kind!=='implied'),implied=all.filter(it=>it.kind==='implied'),n={};for(const it of all)n[it.status]=(n[it.status]||0)+1;
  // A president's PolitiFact ratings count too (shown in their own block below): Kept, Compromise, Broken; Stalled and In
  // the Works wait.
  let rated=0;for(const tr of s.promiseTrackers||[]){const c=tr.counts||{};for(const [k,v] of [['kept',c.kept],['partly',c.compromise],['broken',c.broken],['not-tested',(c.stalled||0)+(c.inTheWorks||0)]])if(v){n[k]=(n[k]||0)+v;rated+=v;}}
  const total=all.length+rated,bar=PORDER.filter(k=>n[k]).map(k=>`<i class="kw-bar-${PSTAT[k][0]}" style="flex:${n[k]}" title="${esc(PSTAT[k][2])}: ${n[k]}"></i>`).join('');
  const WM=PART_MEANING.word,TM=PART_MEANING.trust,WAIT=['alleged-review','unclear','due','second-bill','nothing-yet','reviewed-wait','out','no-action','not-tested','not-counted'],nw=WAIT.reduce((tt,k)=>tt+(n[k]||0),0);
  const nP=k=>`${n[k]||0} <small>${(n[k]||0)===1?'promise':'promises'}</small>`;
  // Possible promises not looked at yet (since Dec. 8, 2026): found in their statements, waiting for a first review, so
  // not listed or counted. Unknown is not none: the list says it isn't complete.
  const wr=window.PROMISES?.waitingReview?.[s.id]||0,who=esc(s.short||s.name);
  const unread=wr?`<div class="tw-unread"><b>Not looked at yet: ${wr} more.</b> Possible promises found in ${who}'s statements are waiting for a first review. They aren't listed or counted until then, so this list isn't complete.</div>`:'';
  // Each verdict's row lists its own promises, as full cards (since Dec. 2, 2026; the long list under the breakdown is
  // gone): the first TW_SHOW, then "Show all N". The cards are drawn once the bills' titles load (qMeta).
  const pList=k=>`<div class="tw-plist" data-st="${k}"><p class="small muted">Loading the promises…</p></div>`;
  const vRow=(k,label,cls)=>{const v=VERDICTS.find(v=>v[0]===k);return {label,tip:WM[k],value:nP(k),cls:n[k]?cls:'muted',
    body:v?`<p class="tw-rule"><b>${esc(v[1])} each.</b> ${esc(v[2].replace('GRACE',`${window.PROMISES?.graceMonths||6} months or more in office`))}</p>${n[k]?pList(k):`<p class="small muted">${esc(v[3])}</p><p class="small muted tw-none">None for ${esc(s.short||s.name)}.</p>`}`:''};};
  const kwGrid=partRows([vRow('kept','Kept','pos'),vRow('partly','Partially kept','warnc'),vRow('broken','Broken','neg'),vRow('alleged','Allegedly broken','neg'),
    {label:'Not counted yet',tip:WM.waiting,value:`${nw} <small>${nw===1?'promise':'promises'}</small>`,cls:'muted',
      body:`<p class="small muted tw-rule">None of these count yet. Each says what it's waiting for: a deadline that hasn't come, a second bill, something to vote on, or a reviewer.</p>${unread}${WAIT.filter(k=>n[k]).map(k=>`<h6 class="tw-group">${esc(PSTAT[k][2].replace(/ · needs review/,''))} <span>${n[k]}</span></h6>${pList(k)}`).join('')||'<p class="small muted tw-none">None.</p>'}`}]);
  const promisesBody=total?`<p class="small" style="margin:0 0 6px">${items.length?`${items.length} stated promise${items.length===1?'':'s'} and reviewed check${items.length===1?'':'s'}`:''}${implied.length?`${items.length?'; ':''}${implied.length} implied promise${implied.length===1?'':'s'}`:''}${rated?`${items.length||implied.length?'; ':''}${rated} promises rated by PolitiFact`:''}${p.clear?`; ${p.clear} decided`:''}.</p><div class="kw-bar" aria-hidden="true">${bar}</div><p class="small muted tw-evkey">Each verdict shows the evidence behind it: <span class="ev ev-off"><i aria-hidden="true"></i>Official records</span> (votes, bills and official actions) or <span class="ev ev-none"><i aria-hidden="true"></i>None yet</span>.</p>${kwGrid}`
    :`<p class="small muted" style="margin:0">No promises found yet: their campaign sites, posts and statements are read for "I will…" commitments.</p>${unread}`;
  const TK=Object.keys(TRUTH_POINTS),PTS=['1 point','¾ point','½ point','¼ point','0 points'];
  // Each rating's row lists its own claims, the same way.
  const claims=window.TRUTH?.people?.[s.id]?.claims||[],cList=arr=>arr.length?twList(arr.map(claimRow)):`<p class="small muted tw-none">None for ${esc(s.short||s.name)}.</p>`;
  const truthRows=partRows([...TK.map((k,i)=>({label:TRUTH_LABEL[k],value:`${t.by[k]} <small>${t.by[k]===1?'claim':'claims'}</small>`,cls:t.by[k]?(TRUTH_POINTS[k]>=0.75?'pos':TRUTH_POINTS[k]===0.5?'warnc':'neg'):'muted',
      body:`<p class="small tw-rule">${PTS[i]} each, as rated by an independent fact-checker.</p>${cList(claims.filter(c=>c.kind!=='record'&&c.rating===k))}`})),
    {label:'Claims about how they voted',value:`${t.ownMatch} <small>of ${t.own} match</small>`,cls:t.own?(t.ownMatch===t.own?'pos':'warnc'):'muted',
      body:`<p class="small tw-rule">What they say about how they voted on a bill they name ("I voted for…", "I voted against…"), checked against the roll calls. A match is 1 point, a mismatch 0. Only vote claims count: "I introduced…" or "I cosponsored…" is nearly always true, so it would only pad the score. The same claim on several pages counts once.</p>${cList(claims.filter(c=>c.kind==='record'))}`}]);
  // a part's number with its weight; below the minimum for a grade (since Dec. 3, 2026), marked provisional
  const wt=k=>`<small>× ${Math.round(x.weights[k]*100)}%</small>`,partVal=(v,have,need,k,firm=true)=>v==null?`<span class="muted">${have} of ${need}</span> ${wt(k)}`:`${pct1(v)} ${firm?'':provQ('provisional',provisionalPartExplain(k,{clear:p.clear,n:t.n,factChecked:t.factChecked}),{tag:'small',cls:'muted'})+' '}${wt(k)}`;
  const breakdown=partRows([
    {label:'Campaign Promises Kept',tip:TM.promises,value:partVal(p.pct,p.clear,TRUSTWORTHY.firm.promises,'promises',p.firm),cls:p.pct==null?'muted':`gr-${gradeKey(p.pct)}`,body:promisesBody},
    {label:'Truthful Statements',tip:TM.truth,value:t.pct==null&&t.n>=TRUSTWORTHY.minClaims?`<span class="muted">needs a fact-check</span> ${wt('truth')}`:partVal(t.pct,t.n,TRUSTWORTHY.firm.claims,'truth',t.firm),cls:t.pct==null?'muted':`gr-${gradeKey(t.pct)}`,
      body:`<p class="small" style="margin:0 0 8px">${t.n?`${t.factChecked} fact-checked claim${t.factChecked===1?'':'s'} and ${t.own} claim${t.own===1?'':'s'} about how they voted.`:'No checked claims yet.'}${!t.firm?` It counts toward a grade once there are ${TRUTH_RULE}${t.pct!=null?'; until then its number is provisional':''}.`:''}</p>${truthRows}`}]);
  const steps=`<div class="kw-steps">
    <div class="kw-step"><span class="n">Step 1</span><h5>What they promised</h5><p>Each "I will…" to voters: campaign sites, posts, speeches, press releases and pledges, with the quote, date and link.</p></div>
    <div class="kw-step"><span class="n">Step 2</span><h5>Made checkable</h5><p>Each promise is tied to the question its votes and bills decide: "raise the minimum wage" → the minimum-wage bills.</p></div>
    <div class="kw-step"><span class="n">Step 3</span><h5>What they did afterward</h5><p>Their votes and (co)sponsorships on those bills after the promise. Earlier ones are background.</p></div>
    <div class="kw-step"><span class="n">Step 4</span><h5>The verdict</h5><p>Kept, partially kept, allegedly broken or broken. Or unclear (a reviewer decides), no action yet, or not tested yet: not counted.</p></div></div>
    <div class="kw-defs"><h5>The four verdicts</h5>${VERDICTS.map(([k,pts,rule,ex])=>`<div class="kw-def">${pPill(k)}<span class="kw-pts">${esc(pts)}</span><p>${esc(rule.replace('GRACE',`${window.PROMISES?.graceMonths||6} months or more in office`))}</p><p class="kw-ex">${esc(ex)}</p></div>`).join('')}</div>`;
  // the parts the number is built from: those with enough for a grade, or, for a provisional number, those with the earlier minimums
  const twTotal=x.pct??x.provisional?.pct,on=[['Campaign Promises Kept',p.pct,'promises'],['Truthful Statements',t.pct,'truth']].filter(([,v,k])=>v!=null&&x.weights[k]>0);
  const pvNote=x.pct==null&&x.provisional?` Provisional, with no grade: ${esc(x.why.replace(/^Provisional: /,''))}.`:'';
  const calcTop=twTotal==null?`<p class="small">Not graded yet. ${esc(x.why||'')}.</p>`
    :on.length===2?`<p class="small">70% × ${pct1(p.pct)} + 30% × ${pct1(t.pct)} = ${pct1(twTotal)}.${pvNote}</p>`
    :`<p class="small">${on[0][0]} counts in full: ${pct1(on[0][1])}.${pvNote||` ${on[0][2]==='promises'?`Truthful Statements needs ${TRUTH_RULE} (${t.n} so far, ${t.factChecked} fact-checked).`:`Campaign Promises Kept needs ${PROMISE_RULE} (${p.clear} so far).`}`}</p>`;
  const impliedSec=`<section class="tw-imp" id="w-implied"><h4 class="st-sub">Implied promises</h4><p class="small tw-lede">A position they ran on and were backed for, without an “I will…” sentence. It counts the same as a stated promise, but only when a reviewer finds all three parts, each with sources: the backing they had (the signal), the deciding action against it (the break), and their backers treating it as a broken commitment (the reaction).</p>${implied.length?implied.map(it=>impliedCard(it)).join(''):`<p class="small muted">None for ${esc(s.short||s.name)}.</p>${impliedCard({status:'broken'},true)}`}</section>`;
  pane.innerHTML=stFrame(s,'word',{
    res:x,breakdown,formula:'Trustworthy = 70% × Campaign Promises Kept + 30% × Truthful Statements',breakdownNote:'Two parts: the promises they make, and whether what they say is true.',
    sources:[s.basic?'<b>Promises:</b> their own words on the Senate or House floor (the Congressional Record) and their campaign websites (archived copies, dated), each tagged by hand to the question it\'s about.':'<b>Promises:</b> campaign websites (archived copies, dated), campaign posts, speeches, press releases and signed pledges.','<b>Checked against:</b> roll-call votes, and the bills and amendments they sponsored or cosponsored.','<b>Implied promises:</b> the backing they had on an issue (group ratings, endorsements, money from that side) and their own words, the deciding action against it, and their backers\' public reaction, each with a source and approved by a reviewer.','<b>Truthful Statements:</b> published fact-checks (Google\'s Fact Check Tools), only from fact-checkers whose terms allow showing their ratings; and what they say about how they voted, checked by a reviewer against the roll calls (Voteview).','<b>Money pledges:</b> FEC filings.',s.office?'<b>A president:</b> PolitiFact\'s promise tracker.':null].filter(Boolean),
    needs:x.needs,
    notes:[['A bill failing','doesn\'t count against them; only their own vote or (co)sponsorship does.'],['Doing nothing','on a promise to act, while others acted on it, reads "Allegedly broken" after '+GRACE_TEXT+' and counts the same as broken once a reviewer confirms it. A promise to oppose something waits until something comes up to oppose.'],['Not in Congress yet?','Their promises read "Not tested yet" until they take office.'],['One bill isn\'t enough','to call a promise kept or broken: it reads "Not tested yet" until a second bill on it comes up, unless a reviewer settles it.'],['Fact-checkers choose','which claims to check, and better-known politicians get checked more often. So Truthful Statements needs at least '+TRUSTWORTHY.minClaims+' checked claims, and the count is always shown.']],
    evidenceTitle:'How promises and statements are checked',
    evidence:`${impliedSec}<h4 class="st-sub" id="w-stated">How promises are checked</h4><p class="small tw-lede">Every promise is listed in the Score breakdown above, under Campaign Promises Kept and its verdict.</p>${steps}${trackerBlock(s)}${truthSection(s)}<section id="live-records" style="margin-top:28px"></section>`,
    calc:`${stF('Trustworthy = 70% × Campaign Promises Kept + 30% × Truthful Statements')}${calcTop}<p class="small">A part without enough drops out and the other counts in full.</p>${stF('Campaign Promises Kept = 100 × (kept + ½ × partially kept) ÷ (kept + partially kept + broken + allegedly broken)')}${p.clear?`<p class="small">(${p.kept} + ½ × ${p.partly}) ÷ ${p.clear} = ${Math.round(p.points/p.clear*1000)/10}%${p.pct==null?` (not counted yet: at least ${MIN_CHECKS} are needed)`:''}.</p>`:''}<p class="small">At least ${MIN_CHECKS} promises the record can decide are needed, stated or implied. Unclear promises, those with no action yet and those not tested yet aren't counted.</p>${stF('Truthful Statements = 100 × (true + ¾ × mostly true + ½ × half true + ¼ × mostly false + vote claims that match the roll calls) ÷ checked claims')}${t.n?`<p class="small">${Math.round(t.points*100)/100} ÷ ${t.n} = ${Math.round(t.points/t.n*1000)/10}%${t.pct==null?` (not counted yet: it needs ${TRUTH_RULE})`:''}.</p>`:''}<p class="small">It needs ${TRUTH_RULE}, so what they say about their own votes can't grade them alone.</p>`,
    assumptions:['A promise is something they told voters they would do: "I will…", "I\'ll vote to…", "I support a ban on…", or the campaign writing about them ("Jon will…"). A description of their record ("has fought for…") or a call on others isn\'t one.','Each promise is tied by hand to the question it is about; the votes and bills on that question after the promise are what they did. Earlier ones are shown as background.','Kept: every vote and (co)sponsorship after the promise went its way, on at least 2 bills. Partially kept (½): a reviewer found they acted on only part of it, such as a bill that goes partway or a compromised version. Broken: they voted against it (every action after the promise did), or a reversal (after acting its way, at least 2 later bills went against it and none its way since). Allegedly broken: a promise to act with no bill introduced, (co)sponsored or voted on within '+GRACE_TEXT+' (counted from the promise, or from taking office for a promise made as a candidate) while others in their chamber acted on it; a speech doesn\'t stop it, but the reason says whether they have said anything on it since. It counts once a reviewer confirms it. Broken and allegedly broken both count 0.','An implied promise is a position they ran on and were backed for without an "I will…" sentence. It needs three things, each with a source: the signal (sustained backing on one issue, such as group ratings, endorsements or money from that side, plus their own public words lining up with it; money or ratings alone aren\'t enough), the break (a deciding action against it: a vote on the issue, or a confirmation vote when the nominee\'s stance on it was the center of the fight and they explained their vote in those terms) and the reaction (their backers treated it as a broken commitment). A reviewer approves each one; it then counts the same as a stated promise, and what they did afterward still counts.','Reviewed checks, each statement checked by hand against the record: kept when the record backs what they said; partially kept (½) when only part of it holds up, or they changed position and nothing they did since goes against what they say now; broken when what they did went against what they said.','Unclear: actions both ways, often because a bill mixed the promise with other things; or no action from them when nobody else in their chamber acted on it either in the records read, so there may have been no bill to join. A reviewer decides, and the reason is shown.','A bill failing doesn\'t count against them.','Truthful Statements: a fact-checker\'s rating counts true 1, mostly true ¾, half true ½, mostly false ¼, false 0 (the Washington Post\'s one to four Pinocchios as mostly true to false); a rating off that scale ("misleading", "needs context") isn\'t counted. Only claims they made count, not claims about them. What they say about their own record counts 1 when it matches the votes and bills on file and 0 when it doesn\'t.','For a president, PolitiFact\'s ratings count: Promise Kept 1, Compromise ½ (as partially kept), Promise Broken 0; Stalled and In the Works wait.'],
    method:'word'});
  window.RecordLive.profile(s,pane.querySelector('#live-records'),['crec-day','hearings','statements','wayback','factcheck','news']);
  // "Show all N" / "Show fewer" in a breakdown row's list, and in a card's list of actions.
  const more=(b,box,extra)=>b.addEventListener('click',()=>{const open=b.dataset.open!=='1';
    box.querySelectorAll(extra).forEach(e=>{e.hidden=!open;});b.dataset.open=open?'1':'0';b.textContent=open?'Show fewer':`Show all ${b.dataset.n} →`;});
  const bind=root=>{root.querySelectorAll('.tw-more').forEach(b=>more(b,b.parentElement,':scope > .tw-extra'));
    root.querySelectorAll('.kw-more').forEach(b=>more(b,b.closest('.kw-acts'),'.kw-extra'));};
  bind(pane.querySelector('.st2-break')||pane);
  const lists=[...pane.querySelectorAll('.tw-plist[data-st]')];if(!lists.length)return;
  const card=(it,meta)=>it.kind==='implied'?impliedCard(it):it.type==='promise'?promiseCard(s,it,meta,false):checkCard(s,it,false);
  const draw=meta=>{for(const box of lists){box.innerHTML=twList(all.filter(it=>it.status===box.dataset.st).map(it=>card(it,meta)));bind(box);}};
  qMeta().then(draw).catch(()=>draw({}));
}

// ----- Effectiveness (since Nov. 29, 2026; called Shows Up before) -----
// A bar for one comparison: their rate (filled, in the party's color) against the typical member's (a marker).
const efBar=(label,mine,k,n,typ,who,score)=>`<div class="ef-cmp"><div class="ef-cmp-h"><b>${label}</b><span class="ef-score">${pct1(score)}</span></div>
  <div class="ef-track" role="img" aria-label="${esc(`${(mine*100).toFixed(1)}% against a typical ${(typ*100).toFixed(1)}%`)}"><i style="width:${Math.min(100,mine*100)}%"></i><span class="ef-typ" style="left:${Math.min(100,typ*100)}%"></span></div>
  <p class="small"><b>${k.toLocaleString('en-US')} of ${n.toLocaleString('en-US')}</b> (${(mine*100).toFixed(1)}%) · the typical ${who}: ${(typ*100).toFixed(1)}%</p></div>`;
function paneShowsUp(s,pane){
  const x=sixOf(s).showsup,[a,l,c]=x.parts,d=x.law?.getItDone||{},ax=x.across||{},who=s.chamber==='S'?'senator':'House member';
  const EM=PART_MEANING.showsup,wt=p=>p.weight?` <small>× ${p.weight.toFixed(2)}</small>`:'';
  const counts=p=>p.value!=null&&p.weight&&x.pct!=null?`<p class="small muted">Counts ${pct1(p.value*p.weight)} of the ${pct1(x.pct)}.</p>`:'';
  const pc=v=>`${(v*100).toFixed(1)}%`;
  const effGrid=partRows([
    {label:a.label,tip:EM.attendance,value:a.value==null?'waiting':pct1(a.value)+wt(a),cls:gradeCls(a.value),body:`<p>${esc(a.note||'')}.</p>${counts(a)}`},
    {label:l.label,tip:EM.lawmaking,value:l.value==null?'waiting':pct1(l.value)+wt(l),cls:gradeCls(l.value),
      body:`<p><b>Center for Effective Lawmaking:</b> <span class="ef-wait">waiting for permission</span></p><p>${d.complete?`<b>Get It Done:</b> ${d.advanced} of their ${d.sponsored} bills advanced (${pc(d.rate)}); the typical ${esc(partyName(s.party))} in their chamber, ${pc(d.typical)} → ${pct1(d.value)}.`:esc(d.why||'')}</p>${counts(l)}`},
    {label:c.label,tip:EM.across,value:c.value==null?(ax.leader?'left out':'waiting'):pct1(c.value)+wt(c),cls:gradeCls(c.value),
      body:ax.complete?`<ul class="st-items">${ax.bills?`<li><b>${ax.bills.k} of ${ax.bills.n}</b> of their bills drew a cosponsor from the other party (${pc(ax.bills.rate)}; typical ${pc(ax.bills.typical)}) → ${pct1(ax.bills.value)}</li>`:''}${ax.cross?`<li><b>${ax.cross.k} of ${ax.cross.n}</b> of their cosponsorships were on the other party's bills (${pc(ax.cross.rate)}; typical ${pc(ax.cross.typical)}) → ${pct1(ax.cross.value)}</li>`:''}</ul>${counts(c)}`:`<p>${esc(ax.why||'')}.</p>`}]);
  const lawCard=stCardBox('⚖','Lawmaking','How far their bills get, compared with what\'s expected of them',`
    <div class="ef-cel"><div class="ef-cmp-h"><b>Center for Effective Lawmaking</b><span class="ef-wait">Waiting for permission</span></div>
      <p class="small">Their Legislative Effectiveness Score for the 118th Congress (2023–24): how many bills they sponsored, how far each got (committee action, passing the ${s.chamber==='S'?'Senate':'House'}, becoming law) and how important each was, against the score expected for their seniority, party and committee roles. Shown here once the Center allows it; until then Lawmaking is Get It Done alone.</p></div>
    ${d.complete?efBar('Get It Done: their bills that advanced',d.rate,d.advanced,d.sponsored,d.typical,`${partyName(s.party)} in their chamber`,d.value):`<p class="small muted">${esc(d.why||'')}</p>`}`,'','ef-card');
  const acrossCard=stCardBox('⇄','Working Across the Aisle',`Bills and cosponsors in the ${ax.congress||119}th Congress`,
    ax.complete?`${ax.bills?efBar('Their bills with a cosponsor from the other party',ax.bills.rate,ax.bills.k,ax.bills.n,ax.bills.typical,who,ax.bills.value):''}
      ${ax.cross?efBar('Their cosponsorships on the other party\'s bills',ax.cross.rate,ax.cross.k,ax.cross.n,ax.cross.typical,who,ax.cross.value):''}
      <p class="small muted">The marker is the typical ${who}. At or past it scores 100%; half of it scores 50%.</p>`:`<p class="small muted">${esc(ax.why||'')}</p>`,'','ef-card');
  pane.innerHTML=stFrame(s,'showsup',{
    res:x,formula:'0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the Aisle',breakdownNote:'Each part scores 0% to 100%, then counts by its weight; a part without a record yet drops out and the others count more.',
    breakdown:effGrid+(x.basis==='attendance'?`<p class="note st-basis"><b>Attendance only.</b> Lawmaking and Working Across the Aisle aren't available for ${esc(s.short||s.name)}, so this grade is their attendance alone, and Rankings list it apart.</p>`:''),
    under:lawCard+acrossCard,
    sources:['<b>Roll-call record:</b> every recorded roll call from 2018 on, from Voteview.','<b>Sponsored bills:</b> the bills they sponsored and how far each got, from Congress.gov.','<b>Cosponsors:</b> every bill and joint resolution in this Congress with its sponsor and cosponsors, from GovInfo\'s bill status files.','<b>Legislative Effectiveness Scores:</b> the Center for Effective Lawmaking (thelawmakers.org), once it allows them; cited as Volden and Wiseman.'],
    needs:x.needs,
    notes:[['Effective isn\'t the same as good.','Passing a bill you dislike counts the same as passing one you like; Working Families First and Trustworthy cover what the bills do.'],['A fair comparison','sets each member against the typical member of their party (Get It Done) or their chamber (Working Across the Aisle), over the same years.'],['Unknown is not zero.','Without a record, a part drops out rather than scoring zero.']],
    evidenceTitle:'Evidence: votes missed and bills moved',
    evidence:`<section class="st-sec" id="legislation-lists-sec"><h4 class="st-sub">Legislative Activity</h4><div id="legislation-lists"></div></section><div id="showsup-evidence">${showingUpDetails(s,x.detail)}</div>`,
    calc:`${stF('Effectiveness = 0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the Aisle')}${stF('Attendance = 100% − 5 × the percentage of votes missed')}${stF('Lawmaking = ½ × min(1, Legislative Effectiveness Score ÷ benchmark) + ½ × Get It Done   (Get It Done alone until the Center allows its scores)')}${stF('Get It Done = 100% × min(1, their bills advanced rate ÷ their party\'s typical rate)')}${stF('Working Across the Aisle = ½ × min(1, their bipartisan-bill rate ÷ typical) + ½ × min(1, their cross-party cosponsoring rate ÷ typical)')}${x.pct!=null?`<p class="small">${x.parts.filter(p=>p.weight).map(p=>`${p.weight.toFixed(2)} × ${pct1(p.value)}`).join(' + ')} = ${pct1(x.pct)}</p>`:''}`,
    assumptions:['The same roll-call period (2018 on) counts for everyone compared.','"Not voting", paired and announced votes are missed; Present counts as there.','Bills and joint resolutions count; simple and concurrent resolutions are left out.','Independents count with the party they caucus with. A withdrawn cosponsorship doesn\'t count.','Working Across the Aisle needs at least 5 sponsored bills or 10 cosponsorships this Congress; the typical member is the median of those who have them.'],
    method:'showsup'});
  mountLegislation(pane.querySelector('#legislation-lists'),{person:s,data:DATA,recordLive:window.RecordLive});
}

// ----- Big Money Independence (async: the gift sizes and the financial disclosure come from the refreshed official records) -----
// Earmarked gifts: the automatic FEC read (research.json "bundled"), and a total researched by hand only for a conduit
// the automatic read has nothing for, so the same gifts never count twice (as scripts/build-funders.mjs does).
// Whether corporate-pacs.json's forwarded gifts were read from the groups' payments (a file made from the FEC's totals by
// recipient, which leave most forwarded gifts out, is ignored for them).
const routedFromPayments=cp=>cp?.routed?.method==='payments';
// A basic profile's: each group's forwarded gifts this cycle from the FEC bulk-file script (public/corporate-pacs.json
// "earmarks", [dollars, gifts, campaign committee]), when it read them from the groups' payments (routedFromPayments).
function bulkEarmarkRows(s){
  const cp=window.CORP_PACS;if(!routedFromPayments(cp))return [];
  const mine=cp.earmarks?.[s.id]||{},cycle=Number(cp.cycle)||2026;
  return Object.entries(mine).filter(([,v])=>v?.[0]>0).sort((a,b)=>b[1][0]-a[1][0]).map(([group,[amount,,to]])=>{
    const cid=group.startsWith('fec:')?group.slice(4):DATA.bundled?.conduits?.[group]?.[0];
    return {id:`bulk:${group}`,group,amount,period:`${cycle-1}–${String(cycle).slice(2)} cycle`,
      src:cid?`https://www.fec.gov/data/disbursements/?data_type=processed&committee_id=${cid}${to||s.camp?.cmteId?`&recipient_committee_id=${to||s.camp.cmteId}`:''}&two_year_transaction_period=${cycle}`:null};
  });
}
function earmarkRows(s){
  if(s.basic)return bulkEarmarkRows(s);
  const mine=DATA.bundled?.people?.[s.id]||{},read=new Set();
  for(const k of Object.keys(mine)){if(/^fec:/.test(k))read.add(k.slice(4));for(const c of (DATA.groupPos||[]).find(g=>g.key===k)?.conduits||[])read.add(c);}
  const bundled=Object.entries(mine).map(([group,r])=>({id:`bundled:${group}`,group,amount:r.routed,src:r.src,period:bundledCycle(s.id,group)}));
  const hand=(s.conduit?.rows||[]).filter(r=>!read.has(r.id)).map((r,i)=>({id:`conduit:${i}`,group:r.conduit,amount:r.amount,src:r.srcs?.[0],period:r.period}));
  return bundled.concat(hand).filter(r=>Number.isFinite(r.amount));
}
// d: the refresh's records for them (RecordLive.disclosure), when the page has them: the No lobby money bonus then reads
// the FEC's latest PAC checks too, as Tracking Lobby Money does beside it, so both give the same figure.
function unboughtInputs(s,d=null){
  let pacRows=[];for(const [i,amount] of (s.pac?.rows||[])){const t=pacTypeOf(DATA,i);if(t&&amount>0)pacRows.push({kind:t.kind,amount});}
  // Each kind's whole-cycle total from the FEC bulk files (public/corporate-pacs.json): a basic profile's PAC mix, and a
  // reviewed profile's when its reviewed lines cover under UNBOUGHT.pacCoverage of its PAC money (some reports not
  // itemized here). Without it, those lines are marked as a sample and the PAC part waits (since Nov. 20, 2026).
  const bulk=Object.entries(window.CORP_PACS?.kinds?.[s.id]||{}).filter(([,a])=>a>0).map(([kind,amount])=>({kind,amount}));
  const read=pacRows.reduce((t,r)=>t+r.amount,0),total=Number(s.camp?.pac)||0;let pacSampled=null;
  if(!pacRows.length&&(!s.pac||s.pac.basic))pacRows=bulk;
  else if(pacRows.length&&total>0&&read<UNBOUGHT.pacCoverage*total){
    // the bulk mix only when it is this campaign's money: 80–120% of its PAC total (a House member's Senate run can carry
    // both campaigns' totals, and a campaign whose committees aren't matched carries too little)
    const bs=bulk.reduce((t,r)=>t+r.amount,0);if(bs>=UNBOUGHT.pacCoverage*total&&bs<=1.2*total)pacRows=bulk;else pacSampled={read,window:s.pac?.window||null};}
  return {pacRows,pacSampled,earmarks:earmarkRows(s).map(r=>({group:r.group,amount:r.amount})),pledges:unboughtPledges(s,DATA.billIndex||[]),inCongress:inCongressNow(s),lobby:lobbyOf(s,d)};
}
// Sitting in Congress now (the Senate and House directories), so filing stock trade reports. A candidate, a member-elect
// or a former member isn't, and Big Money Independence doesn't wait on trade reports for them.
const inCongressNow=s=>!s.office&&!s.elect&&!!s.bioguide&&(SITTING.S.has(s.bioguide)||SITTING.H.has(s.bioguide));
// Big Money Independence's parts as a grid of rows that open (since Nov. 28, 2026): each part's points in green or red,
// and under it what it counts (the bonus and pledge lists, or its note).
// What each Big Money Independence part means and why it matters (UNBOUGHT_MEANING), in a box shown when the part's name
// is hovered or its row is focused, and, for phones, at the top of the row once it's opened (remake.css picks which).
// Every score's breakdown (Ideology aside) as rows that open, like Big Money Independence's (Nov. 29, 2026): the part's
// name, its value, and what's behind it; hovering the name shows what it is and why it matters (PART_MEANING in
// public/six-scores.js), and on a phone that shows at the top of the row once it's opened.
// The card (Dec. 18, 2026): a bold title (hover only), then What it measures, Why it matters and Example, like the PAC cards.
const tipOf=(d,label)=>d?`${label?`<span class="tc-hd"><span class="tc-nm">${esc(label)}</span></span>`:''}<span class="tc-rows">${[['What it measures',d[0]],['Why it matters',d[1]],['Example',d[2]]].filter(r=>r[1]).map(([k,v])=>`<span class="tc-row"><span class="tc-k">${k}</span><span class="tc-v">${esc(v)}</span></span>`).join('')}</span>`:'';
const gradeCls=v=>v==null?'muted':`gr-${gradeKey(v)}`;
// rows: [{label, tip: [what, why], value (HTML), cls, style, body (HTML)}]
function partRows(rows){
  return `<div class="st2-parts">${rows.map(r=>`<details class="st2-part"><summary><span class="st2-part-n">${esc(r.label)}${r.tip?`<span class="st2-tip" aria-hidden="true">${tipOf(r.tip,r.label)}</span>`:''}</span>${r.tip?`<span class="sr-only">: ${esc(r.tip.join(' '))}</span>`:''}<b class="st2-pts ${r.cls||''}"${r.style||''}>${r.value}</b><span class="st2-chev" aria-hidden="true"></span></summary><div class="st2-part-b">${r.tip?`<p class="st2-def-touch" aria-hidden="true">${tipOf(r.tip)}</p>`:''}${r.body||''}</div></details>`).join('')}</div>`;
}
const partDef=(k,label)=>tipOf(UNBOUGHT_MEANING[k],label);
function unboughtBreakdown(x){
  const mark=st=>st==='yes'?'✓':st==='partly'?'½':st==='waiting'?'…':'✕';
  const line=b=>`<li class="${b.status}"><span aria-hidden="true">${mark(b.status)}</span><span><b>${esc(b.label)}</b>${b.status==='yes'?` ${spct1(b.points)}`:''} <span class="muted">${esc(b.status==='waiting'?'waiting: ':'')}${esc(b.why)}</span></span></li>`;
  // (No corporate PAC money and No lobby money as one badge, since Nov. 28, 2026: its halves under it, +5 each as before)
  const badge=g=>`<li class="${g.status} st-badge"><span aria-hidden="true">${mark(g.status)}</span><span><b>${esc(g.label)}</b> ${g.status==='yes'?spct1(g.points):g.status==='waiting'?'<span class="muted">waiting</span>':`${g.points?spct1(g.points):'<span class="muted">+0.0%</span>'} <span class="muted">of ${spct1(g.max).replace(/^\+/,'')}</span>`}<ul class="st-items st-sub">${g.parts.map(line).join('')}</ul></span></li>`;
  const items=p=>p.items?`<ul class="st-items">${bonusBadges(p.items).map(b=>b.parts?badge(b):line(b)).join('')}</ul>`:`<div class="small muted">${esc(p.note||'')}</div>`;
  return `<div class="st2-parts">${x.parts.map(p=>`<details class="st2-part"><summary><span class="st2-part-n">${esc(p.label)}${UNBOUGHT_MEANING[p.key]?`<span class="st2-tip" aria-hidden="true">${partDef(p.key,p.label)}</span>`:''}</span>${UNBOUGHT_MEANING[p.key]?`<span class="sr-only">: ${esc(UNBOUGHT_MEANING[p.key].join(' '))}</span>`:''}<b class="st2-pts ${p.points==null?'muted':p.points<0?'neg':p.points>0?'pos':''}">${ptsText(p.points)}${p.floor?` <small>${esc(p.floorText||'so far')}</small>`:''}</b><span class="st2-chev" aria-hidden="true"></span></summary><div class="st2-part-b">${UNBOUGHT_MEANING[p.key]?`<p class="st2-def-touch" aria-hidden="true">${partDef(p.key)}</p>`:''}${items(p)}</div></details>`).join('')}</div>`;
}
// "How it's calculated" for Big Money Independence, laid out as IntegrityIndex.us lays out its method: the formula, what goes in, the
// weights for the House and the Senate, the curves, the bonuses, notes, this person's own numbers, and the sources.
// Every number comes from UNBOUGHT (public/six-scores.js), so the page can't drift from what's counted.
const rateText=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:10});
function unboughtCalc(s,x){
  const H=UNBOUGHT.H,S=UNBOUGHT.S,me=s.chamber==='S'?'S':'H',B=UNBOUGHT.bonus,T=UNBOUGHT.trades,K=UNBOUGHT.stocks,R=UNBOUGHT.reliance;
  const f=(k,v,c='')=>`<span class="k">${k}</span><span>= ${v}${c?` <span class="c">${c}</span>`:''}</span>`;
  const hill=`Hill(x, m) = x<sup>${HILL_POWER}</sup> ÷ (m<sup>${HILL_POWER}</sup> + x<sup>${HILL_POWER}</sup>)`;
  const two=(rows,head=true)=>`<div class="st-calc-rows${head?'':' two'}">${head?`<span></span><span class="h${me==='H'?' me':''}">House</span><span class="h${me==='S'?' me':''}">Senate</span>`:''}${rows.join('')}</div>`;
  const row=(label,h,sv,ours=false)=>`<span>${label}</span><span class="n${ours?' ours':''}">${h}</span><span class="n${ours?' ours':''}">${sv}</span>`;
  const one=(label,v,ours=false)=>`<span>${label}</span><span class="n${ours?' ours':''}">${v}</span>`;
  const pacRows=['corporate','lobbyist','trade','political','ideological','union','other'].map(k=>row(esc(UNBOUGHT_PAC_LABEL[k]),rateText(H.pac[k]),rateText(S.pac[k])));
  const sizes=['Small ($200 and under)','Medium ($200–$499)','Large ($500–$999)','Extra large ($1,000–$1,999)','Largest ($2,000 and over)'];
  const donorRows=[...sizes.map((l,i)=>row(l,H.donor[i],S.donor[i])),row('Reported only as a total',H.unitemized,S.unitemized),row('Not yet sorted by size',H.unsorted,S.unsorted),row('Self-funding',H.self,S.self),row('Joint fundraising (committees\' shares)',H.joint,S.joint)];
  const sign=p=>p.points==null?`− … (${esc(p.label)})`:p.points<0?`− ${pct1(Math.abs(p.points))} (${esc(p.label)})`:`+ ${pct1(p.points||0)} (${esc(p.label)})`;
  const mine=x?.parts?.length?`<div class="st-calc-mine"><b>${esc(s.name)} · ${me==='S'?'Senate':'House'}${x.period?` · ${esc(x.period)}`:''}</b>
    <div class="eq">75.0% ${x.parts.map(sign).join(' ')}${x.pct!=null?` = ${x.raw<0?`${num1(x.raw)}, shown as `:''}<b>${pct1(x.pct)}</b>`:''}</div>
    ${x.pct==null&&x.why?`<div class="key">Waiting on: ${esc(x.why.replace(/^Not graded yet:\s*/,'').replace(/^./,c=>c.toLowerCase()).replace(/\.$/,''))}.</div>`:''}</div>`:'';
  return `<div class="st-calc">
  <h4>The formula</h4>
  <div class="st-calc-f">${f('Big Money Independence','75% + components, never below 0% or above 100%')}${f('components','Small-Donor Support − PAC Money by Type − Share from PACs − Bundled Donations − Stocks Owned − Stock Trading + Independence Bonuses + Reform Pledges')}<hr>
    ${f('Small-Donor Support','Σ (share of receipts × size weight)',`up to ${H.donorCap} (House), ${S.donorCap} (Senate)`)}${f('PAC Money by Type','Σ (PAC $ × type rate)',`at most ${UNBOUGHT.pacFloor}`)}
    ${f('Share from PACs',`${R.max} × Hill(PAC share of receipts, ${R.midpoint*100}%)`)}${f('Bundled Donations',`bundled $ × ${rateText(UNBOUGHT.earmark)}`,'[not ActBlue or WinRed; IntegrityIndex.us calls it the Earmark Penalty]')}
    ${f('Stocks Owned',`${K.max} × Hill(individual-stock value, $${K.midpoint.toLocaleString('en-US')})`)}${f('Stock Trading',`${T.countMax} × Hill(trade count, ${T.countMidpoint}) + ${rateText(T.valueMax)} × Hill(trade value, $${T.valueMidpoint.toLocaleString('en-US')})`)}
    ${f('Independence Bonuses',`+${B.noCorporatePac} no corporate PAC money · +${B.noLobby} no lobby money · +${B.noStocks} no individual stocks`)}${f('Reform Pledges',`no corporate PAC money: pledge → +${B.corporatePacPledge} · each reform: pledge → +${UNBOUGHT.pledge} · (co)sponsored bill → +${UNBOUGHT.pledge} · neither → 0`)}<hr>
    <span class="k">Hill(x, m)</span><span>= x<sup>${HILL_POWER}</sup> ÷ (m<sup>${HILL_POWER}</sup> + x<sup>${HILL_POWER}</sup>) <span class="c">half the maximum at m</span></span></div>
  <h4>What goes in</h4>
  <ul><li>Individual stocks held, and the value of each</li><li>Number of stock trades, and their value</li><li>Share of receipts from PACs</li>
    <li>PAC money by type (corporate, lobbyist, trade, political, ideological, union and labor, other)</li>
    <li>Share of receipts from individuals, by gift size<ul>${sizes.map(l=>`<li>${l}</li>`).join('')}</ul></li>
    <li>Gifts reported only as a total (under $200, on the summary page)</li><li>Itemized gifts the FEC hasn't sorted by size yet (from a newly filed report)</li>
    <li>Joint fundraising, credited back to the people who gave it</li><li>Self-funding</li><li>Earmarked gifts routed through groups</li><li>Pledges signed and reform bills sponsored or cosponsored</li></ul>
  <h4>Weights</h4>
  <div class="st-calc-grid">
    <div class="st-calc-card"><b class="t">PAC score penalty per dollar</b><div class="sub">Up to ${UNBOUGHT.pacFloor} points in all</div>${two(pacRows)}</div>
    <div class="st-calc-card"><b class="t">Individual donation weight</b><div class="sub">Small-Donor Support: 0 to ${H.donorCap} (House), 0 to ${S.donorCap} (Senate)</div>${two(donorRows)}</div>
  </div>
  <div class="st-calc-card st-calc-consts">${two([one('Base score',UNBOUGHT.base),one('Bundled Donations: points per dollar',rateText(UNBOUGHT.earmark)),one('Share from PACs: most points off',R.max),one('Share from PACs: midpoint',`${R.midpoint*100}%`,true),one('PAC penalty cap',UNBOUGHT.pacFloor,true),one('Earmark penalty cap',UNBOUGHT.earmarkMax,true),one('Donor part cap (House · Senate)',`${H.donorCap} · ${S.donorCap}`,true)],false)}
    <div class="key"><i>Orange</i>: a number their page leaves out, filled in by us.</div></div>
  <h4>Curves</h4>
  <div class="st-calc-grid">
    <div class="st-calc-card"><b class="t">Stocks held</b>${two([one('Maximum penalty',`−${K.max}`),one('Hill exponent',HILL_POWER),one('Hill midpoint',`$${K.midpoint.toLocaleString('en-US')}`)],false)}</div>
    <div class="st-calc-card"><b class="t">Stock trading</b>${two([one('Maximum count penalty',`−${T.countMax}`),one('Trade count midpoint',T.countMidpoint),one('Maximum value penalty',`−${rateText(T.valueMax)}`),one('Trade value midpoint',`$${T.valueMidpoint.toLocaleString('en-US')}`),one('Hill exponent (both)',HILL_POWER)],false)}</div>
  </div>
  <h4>Independence Bonuses</h4>
  <ul><li>+${B.noCorporatePac} for taking no corporate PAC money</li><li>+${B.noLobby} for taking no lobby money: nothing this cycle from any tracked lobby, neither a PAC check nor a gift routed through one</li><li>+${B.corporatePacPledge} for pledging not to take corporate PAC money (under Pledges and bills)</li><li>+${B.noStocks} for holding no individual stocks</li>
    <li>+${UNBOUGHT.pledge} for pledging, or sponsoring or cosponsoring a bill, to ban lobbying by former members</li><li>+${UNBOUGHT.pledge} for pledging, or sponsoring or cosponsoring a bill, to ban congressional stock trading</li><li>+${UNBOUGHT.pledge} for pledging, or sponsoring or cosponsoring a bill, to overturn Citizens United</li></ul>
  <h4>Notes</h4>
  <ul><li>Selling off all individual stocks, or holding them in a qualified blind trust, removes the stock penalties.</li>
    <li>All earmarked gifts are penalized equally, whichever group routed them: AIPAC, J Street, Club for Growth, EMILY's List and every other group the FEC shows forwarding gifts to the campaign.</li>
    <li>Money a joint fundraising committee passed on is credited to the people who gave it, by the size of each person's share. Committees' shares stay at the joint fundraising weight.</li>
    <li>A pledge reviewed as broken earns no point. A bill on the same reform that they sponsored or cosponsored still can.</li>
    <li>Missing records stay unknown, and the score waits. The one exception is a report filed on paper, a scanned image that can't be read automatically: since Dec. 3, 2026, a paper trade report this cycle is left out of Stock Trading, and a paper annual report leaves Stocks Owned out, and the score says so.</li></ul>
  ${mine?`<h4>This person's score</h4>${mine}`:''}
  <h4>Where the data comes from</h4>
  <p class="lead">Fundraising: the FEC (gift sizes, PAC contributions, earmarked gifts, joint fundraising). Stocks held: members' annual financial disclosures (House Clerk, Senate eFD). Trades: their periodic transaction reports. Pledges: the pledge lists and Congress.gov cosponsors. Formula: <a href="https://integrityindex.us/methodology" target="_blank" rel="noopener">IntegrityIndex.us's published method ↗</a>, with House and Senate weights.</p>
  </div>`;
}
// The kinds of assets, as the annual report's codes and descriptions sort them (public/holdings.js, assetKind).
const ASSET_KIND={stock:'Individual stock or option',fund:'Fund or retirement account',bond:'Bond',cash:'Bank account or cash',property:'Real estate or property',private:'Private business',managed:'Managed account',trust:'Trust',blind:'Qualified blind trust',other:'Other'};
const OWNER={self:'Filer',SP:'Spouse',JT:'Joint',DC:'Dependent child',spouse:'Spouse',joint:'Joint',child:'Dependent child'};
const assetMid=a=>/over|or more/i.test(String(a.value||''))?Infinity:amountMidOf(a.value);
const amountMidOf=t=>{const n=String(t||'').replace(/,/g,'').match(/\$?\s*(\d+(?:\.\d+)?)(?:\s*[-–]\s*\$?\s*(\d+(?:\.\d+)?))?/);return n?(Number(n[1])+Number(n[2]??n[1]))/2:0;};
// Their individual stocks, largest first.
function topStocks(stocks,nw){
  if(!stocks.length)return nw?.assets?'<div class="st-check"><h4>Top individual stocks held</h4><p class="small">No individual stocks on their latest report.</p></div>':'';
  const top=stocks.slice().sort((a,b)=>assetMid(b)-assetMid(a)).slice(0,10);
  return `<div class="st-check"><h4>Top individual stocks held${nw?.year?` <span class="muted small">· ${esc(nw.year)} report</span>`:''}</h4><ul class="st-topstocks">${top.map(a=>`<li><span>${esc(a.name||'')}</span><span class="num">${esc(a.value||'')}</span></li>`).join('')}</ul>${stocks.length>10?`<p class="small muted">${stocks.length-10} more in the table below.</p>`:''}</div>`;
}
// The annual reports with an asset list: the newest, then each earlier year kept with it (one a year).
function assetYears(nw){
  if(!nw)return [];
  const seen=new Set();
  return [nw,...(nw.history||[]).filter(h=>String(h.id??'')!==String(nw.id??'')||h.year!==nw.year)]
    .filter(y=>Array.isArray(y.assets)&&y.assets.length&&y.year!=null&&!seen.has(String(y.year))&&seen.add(String(y.year)));
}
// What one year's assets add up to, by kind: the middle of each value range (an open-ended range at its floor).
function assetsByKind(assets){
  const by=new Map();
  for(const a of assets||[]){const k=assetKind(a),o=by.get(k)||{k,label:ASSET_KIND[k]||k,value:0,n:0};o.value+=amountMidOf(a.value);o.n++;by.set(k,o);}
  const total=[...by.values()].reduce((t,x)=>t+x.value,0);
  return {total,kinds:[...by.values()].map(x=>({...x,share:total?x.value/total:0})).sort((a,b)=>b.value-a.value||b.n-a.n)};
}
const shortMoney=n=>n>=1e9?`$${(n/1e9).toFixed(1)}B`:n>=1e6?`$${(n/1e6).toFixed(n>=1e7?0:1)}M`:n>=1e3?`$${Math.round(n/1e3)}K`:`$${Math.round(n)}`;
const pctText=f=>f>0&&f<0.005?'<1%':`${Math.round(f*100)}%`;
// One year: the breakdown by kind, then every asset with its kind and owner, filterable by kind.
function assetYearBody(y){
  const {total,kinds}=assetsByKind(y.assets),max=Math.max(...kinds.map(x=>x.value),1);
  const chart=`<div class="st-check"><h4>What they own, by kind <span class="muted small">· ${esc(y.year)} report</span></h4>
    <div class="mm-bars st-kinds" role="list">${kinds.map(x=>`<div class="mm-bar" role="listitem" title="${esc(x.label)}: about ${fmtFull(x.value)}, ${pctText(x.share)} of the total, ${x.n} asset${x.n===1?'':'s'}"><span>${esc(x.label)} <span class="muted">· ${x.n}</span></span><span class="mm-track"><span style="width:${(x.value/max*100).toFixed(1)}%"></span></span><span class="num">${shortMoney(x.value)} · ${pctText(x.share)}</span></div>`).join('')}</div>
    <p class="small muted">About ${shortMoney(total)} in all: the middle of each asset's value range, added up by kind (an "over" range at its floor). The number after each kind is how many assets it has. Their home isn't on the form unless it earns income.</p></div>`;
  const rows=y.assets.map(a=>({a,k:assetKind(a)})).sort((p,q)=>assetMid(q.a)-assetMid(p.a));
  return `${chart}<details class="st-more st-assets"><summary>All ${y.assets.length} assets on their ${esc(y.year)} report</summary><div class="st-more-b">
    <div class="st-assets-tools"><label>Kind <select data-asset-kind><option value="">All kinds</option>${kinds.map(x=>`<option value="${x.k}">${esc(x.label)}</option>`).join('')}</select></label>${y.url?`<a href="${esc(y.url)}" target="_blank" rel="noopener">The report ↗</a>`:''}</div>
    <div class="tablewrap"><table class="st-table"><thead><tr><th>Asset</th><th>Kind</th><th>Owner</th><th class="r">Value range</th></tr></thead><tbody>${rows.map(({a,k})=>`<tr data-kind="${k}"><td>${esc(a.name||'')}</td><td>${esc(ASSET_KIND[k]||k)}</td><td>${esc(OWNER[a.owner]||a.owner||'Filer')}</td><td class="r">${esc(a.value||'')}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">Read from the report's own asset codes and descriptions; a kind the report doesn't make clear shows as Other.</p></div></details>`;
}
// Their assets, one annual report at a time: a year picker when more than one year's list is on file.
function assetTable(nw){
  const years=assetYears(nw);if(!years.length)return '';
  return `<div class="st-assetyears">${years.length>1?`<div class="st-assets-tools"><label>Report year <select data-asset-year>${years.map((y,i)=>`<option value="${i}">${esc(y.year)}${i?'':' (latest)'}</option>`).join('')}</select></label><span class="small muted">${years.length} years of asset lists on file</span></div>`:''}<div data-asset-body>${assetYearBody(years[0])}</div></div>`;
}
// The year picker and the kind filter.
function bindAssetFilter(root,nw){
  const years=assetYears(nw);
  root.querySelectorAll('.st-assetyears').forEach(box=>box.addEventListener('change',e=>{
    const sel=e.target;
    if(sel.matches('[data-asset-year]')){const y=years[Number(sel.value)];if(y)box.querySelector('[data-asset-body]').innerHTML=assetYearBody(y);}
    else if(sel.matches('[data-asset-kind]'))sel.closest('.st-assets').querySelectorAll('tbody tr').forEach(r=>{r.hidden=!!sel.value&&r.dataset.kind!==sel.value;});
  }));
}
// ----- Big Money Independence: net worth, stocks held and trades over time (public/wealth-timeline.js) -----
// The trades it draws: the reviewed ones when someone reviewed them, otherwise those read from the official reports.
function timelineTrades(s,d){const r=SCORER.reviewedTrades(s);return r.covered?r.rows:(d?.trades?.rows||[]);}
// d: the refresh's records (undefined while loading, null when the update service is offline); tl: wealthTimeline().
function wealthTimelineHTML(s,d,tl){
  const head='<section class="st-sec" id="u-timeline"><h2 class="wt-title">Net Worth &amp; Stocks History Over Time</h2>';
  if(d===undefined)return head+'<p class="small muted">Reading their financial disclosures…</p></section>';
  if(!d)return head+'<p class="small muted">The update service is offline, so their financial disclosures can\'t be read right now.</p></section>';
  if(!tl)return head+`<p class="small muted">No annual reports or stock trade reports read for ${esc(s.short)} yet. Unknown is not none: they show here once the refresh reads them${s.chamber==='S'?' (senators\' reports come from the Senate eFD import)':''}.</p></section>`;
  const L=tl.latest,F=tl.first,st=L?.stocks,c=tl.counts,why=s.chamber&&d.trades?.why&&!SCORER.reviewedTrades(s).covered?d.trades.why:null;
  const tile=(label,value,sub)=>`<div class="wt-stat"><div class="l">${label}</div><div class="v">${value}</div><div class="d">${sub}</div></div>`;
  const stats=`<div class="wt-stats">${tile(`Net worth${L?`, ${L.year} report`:''}`,L?esc(rangeText(L,fmt$)):'Not readable',L&&F&&F.year<L.year?`${esc(rangeText(F,fmt$))} in ${F.year}`:L?'the latest annual report read':'no annual report read yet')}
    ${tile(`Individual stocks held${L?` (${L.year})`:''}`,st==null?'Not readable':st.count===0?'None':`about ${fmt$(st.value)}${st.open?'+':''}`,st?.count?`${st.count} stock${st.count===1?'':'s'} or option${st.count===1?'':'s'}`:st?.count===0?'no individual stocks on the report':'its stock values can\'t be read')}
    ${tile(c.trades?`Stock trades since ${tl.trades[0].year}`:'Stock trades',String(c.trades),`${c.buys} buys, ${c.sells} sells${c.late?` · ${c.late} reported late`:''}`)}</div>`;
  const sw=(cls,label)=>`<span><i class="${cls}"></i>${label}</span>`;
  const rows=tl.years.map(y=>{const w=y.worth,h=w?.stocks;return [String(y.year),!w?'No report':w.unreadable?'Filed on paper':esc(rangeText(w,fmt$)),!w||w.unreadable||h==null?'—':h.count===0?'None':`${fmt$(h.value)}${h.open?'+':''}`,
    y.bought.n?`${fmt$(y.bought.mid)} (${y.bought.n})`:'—',y.sold.n?`${fmt$(y.sold.mid)} (${y.sold.n})`:'—'];});
  return `${head}<p class="small">From their annual financial disclosures and stock trade reports, ${tl.from}–${tl.to}. Every value on the forms is a range.${why?` <b>Not complete:</b> ${esc(why)}.`:''}</p>${stats}
    <div class="wt-pair">
      <div class="wt-panel"><h5>Net worth</h5><p class="small muted">Each bar runs from the lowest to the highest value the report allows.</p><div class="wt-axes">${sw('wt-sw-bar','Net worth')}</div><div class="cx-plot" id="wt-worth"></div></div>
      <div class="wt-panel"><h5>Stocks held, and buys and sells</h5><p class="small muted">The line is the value of their individual stocks; the columns, how much they bought and sold that year.</p><div class="wt-axes">${sw('wt-sw-line','Stocks held · left axis')}<span><i class="wt-sw-col buy"></i>Bought <i class="wt-sw-col sell"></i>Sold · per year, right axis</span></div><div class="cx-plot" id="wt-stocks"></div></div>
    </div>
    <div class="wt-panel wt-strip"><h5>Every trade</h5><div class="wt-axes">${sw('wt-sw-dot buy','Buy')}${sw('wt-sw-dot sell','Sell')}${sw('wt-sw-ring','Reported late or never')}<span class="muted">Dot size: $1K–15K · $15K–50K · over $50K</span></div><div class="cx-plot" id="wt-strip"></div></div>
    ${tableView(['Year','Net worth','Stocks held','Bought (trades)','Sold (trades)'],rows)}
    <p class="small muted">Trade amounts are ranges too, so a year's buys and sells are added up from the middle of each range; hover a year for the lowest and highest totals. Their home and a mortgage on it aren't on the form unless the home earns income. A report filed on paper can't be read automatically and is left blank, not guessed.</p></section>`;
}
function mountWealthTimeline(sec,tl){
  const f=()=>{if(!sec.isConnected)return;drawNetWorthYears(sec.querySelector('#wt-worth'),tl);drawStocksTrades(sec.querySelector('#wt-stocks'),tl);drawTradeStrip(sec.querySelector('#wt-strip'),tl);};
  f();resizers.push(f);
}
function holdingsEvidence(s,d,x){
  const nw=d?.netWorth,held=x?.held,tr=x?.traded;
  const stocks=(nw?.assets||[]).filter(a=>assetKind(a)==='stock');
  return `<section class="st-sec" id="u-holdings"><h4 class="st-sub">Stocks held and trades</h4>
    <p class="small">${held?.blindTrust?'Their holdings are in a qualified blind trust, so there is no stock penalty.':held?.value!=null?`Their ${nw?.year||'latest'} annual report lists ${held.count} individual stock${held.count===1?'':'s'} or option${held.count===1?'':'s'} worth ${held.atLeast?'at least ':''}${fmtFull(Math.round(held.value))} (the middle of each range${held.atLeast?`; ${held.open.length===1?'one is':`${held.open.length} are`} listed only as "${esc(String(held.open[0].value).replace(/\s+and held independently.*$/i,''))}" and counted at the bottom of that range`:''}).${nw?.url?` <a href="${esc(nw.url)}" target="_blank" rel="noopener">Report ↗</a>`:''}`:esc(held?.why||'Their annual financial disclosure hasn\'t been read yet.')}</p>
    ${topStocks(stocks,nw)}${assetTable(nw)}
    <p class="small">${tr?.count!=null?`${tr.count} trade${tr.count===1?'':'s'} in the campaign's reporting period, worth ${fmtFull(Math.round(tr.value))} in all (the middle of each range).`:esc(tr?.why||'Their stock trade reports haven\'t been read yet.')} The full list of their trades, with filing dates and conflict checks, is on the <a href="#${s.id}-aboveboard">Ethics Record</a> tab.</p></section>`;
}
function pledgesEvidence(s,pl){
  return `<section class="st-sec" id="u-pledges"><h4 class="st-sub">Pledges and reform bills</h4>${stTable(['Category','Points','How'],pl.map(p=>[esc(p.label),p.points?`+${p.points}`:'0',p.via==='pledge'?'Signed the pledge':p.via==='bill'?`${p.how==='sponsored'?'Sponsored':'Cosponsored'} ${esc(p.title||p.bill||'a reform bill')}`:p.via==='broken'?'Pledge reviewed as broken: no point':'No pledge or (co)sponsored bill on file']),'',[1])}<p class="small muted">The corporate-PAC pledge has no bill, so only signing it counts. A broken pledge also counts as broken in Trustworthy.</p></section>`;
}
// The cycle the campaign's current totals are in (an election year).
const curCycle=s=>{const y=Number(String(s.camp?.end||'').slice(0,4))||new Date().getFullYear();return y%2?y+1:y;};
// ----- Big Money Independence: periods, and the FEC money read beyond the cycle's totals (public/fec-money.js) -----
// What each earlier cycle has on file, from the refreshed FEC records: the committee's totals, gift sizes, PAC lines,
// joint fundraising, and (from research.json "bundled") gifts routed through groups.
function unboughtPast(s,d){
  const m=d?.money||{},camp={};
  for(const r of m.history?.cycles||[]){
    // A cycle read before the itemized and transfer totals were kept waits for the next refresh, rather than counting 0.
    if(r.itemized===undefined)continue;
    camp[r.cycle]={receipts:r.receipts,indiv:r.individual,itemized:r.itemized,unitemized:r.unitemized,pac:r.pac,transfers:r.transfers,self:r.self,start:r.start,end:r.end};
  }
  const jfc={};for(const [cy,j] of Object.entries(m.jfc?.cycles||{}))if(!j.partial)jfc[cy]=j;
  const earmarks={};
  for(const [group,r] of Object.entries(DATA.bundled?.people?.[s.id]||{}))for(const [cy,c] of Object.entries(r.byCycle||{}))(earmarks[cy]||=[]).push({group,amount:c.routed});
  return {camp,sizes:d?.sizes?.cycles||{},pacs:m.pacs?.cycles||{},jfc,earmarks};
}
// Whether every committee forwarding gifts to their campaign was searched for (scripts/build-bundled.mjs).
// ("discovered" covers the profiles the search ran for; a basic profile's routed gifts were never searched)
const earmarksSearched=s=>!s.basic&&!!(DATA.bundled?.listed?.[s.id]||DATA.bundled?.discovered);
const pacKindOf=cid=>{const c=(DATA.pacCommittees||{})[cid];return c?pacKind(c):null;};
// The Big Money Independence result for a period: 'this' (the current cycle, as the grade is shown everywhere) or a span of cycles.
// The tracked lobbies' money in a period, as Tracking Lobby Money shows it, for the No lobby money bonus. Without the
// refresh's records (home cards, rankings), this cycle's is kept on the profile.
function lobbyOf(s,d=null,period='this'){
  if(d?.money||period!=='this')return lobbySummary(lookouts(lookoutInputs(s,d,period)));
  if(s._lobby===undefined)s._lobby=lobbySummary(lookouts(lookoutInputs(s,null,'this')));
  return s._lobby;
}
function unboughtFor(s,inputs,d,period){
  const current=curCycle(s),m=d?.money||{};
  const curPacs=inputs.pacRows.length?inputs.pacRows:(m.pacs?.cycles?.[current]?.committees||[]).map(c=>({kind:c.kind||pacKindOf(c.cid),amount:c.amount})).filter(r=>r.kind);
  const curJfc=m.jfc?.cycles?.[current]&&!m.jfc.cycles[current].partial?m.jfc.cycles[current]:null;
  const common={lobby:lobbyOf(s,d,period),pledges:inputs.pledges,snapshot:d?.netWorth||null,trades:d?.trades||null,earmarksComplete:earmarksSearched(s),inCongress:inputs.inCongress,pacSampled:inputs.pacSampled||null};
  const past=unboughtPast(s,d),cycles=periodCycles(period,current,Object.keys(past.camp));
  if(cycles.length===1&&cycles[0]===current)return unbought(s,{...common,pacRows:curPacs,earmarks:inputs.earmarks,sizes:d?.sizes||null,jfc:curJfc});
  const label=periodLabel(period,current);
  const unreadEarmarks=cycles.filter(cy=>cy!==current&&!(DATA.bundled?.cycles||[]).includes(cy));
  const c=combinePeriod(cycles,current,{camp:s.camp,sizes:d?.sizes||null,pacRows:curPacs,earmarks:inputs.earmarks,jfc:curJfc},past,{typeOf:pacKindOf});
  const wait=why=>({...unbought(s,{...common,pacRows:curPacs,earmarks:inputs.earmarks,sizes:d?.sizes||null,jfc:curJfc}),pct:null,raw:null,why,period:label});
  if(c.missing.length)return wait(c.why);
  const x={...unbought({...s,camp:c.camp},{...common,pacRows:c.pacRows,earmarks:c.earmarks,sizes:c.sizes,jfc:c.jfc}),period:label};
  // The period's own numbers, with the earmarks of a cycle not read yet marked waiting, and no score.
  if(unreadEarmarks.length){
    const span=unreadEarmarks.map(cy=>`${cy-1}–${cy}`).join(', '),e=x.parts.find(q=>q.key==='earmarks');
    if(e){e.points=null;e.note=`Not read yet for ${span} (npm run funders:bundled)`;}
    return {...x,pct:null,raw:null,why:x.why||`Gifts routed through groups in ${span} aren't read yet`};
  }
  return x;
}
// Big Money Independence over time (Nov. 27, 2026): the score for each two-year cycle on its own, as the Period menu's
// "only" choices give it, oldest first, this cycle last. [{cycle, pct, grade, provisional, why}]
function unboughtCycles(s,inputs,d){
  const current=curCycle(s),past=Object.keys(unboughtPast(s,d).camp).map(Number).filter(c=>c<current);
  return [...new Set(past)].sort((a,b)=>a-b).concat(current).map(cy=>{
    const x=unboughtFor(s,inputs,d,cy===current?'this':`cycle:${cy}`),pv=x.pct==null&&x.provisional?.pct!=null?x.provisional.pct:null,pct=x.pct??pv;
    return {cycle:cy,pct,grade:pct==null?null:gradeKey(pct),mark:pct==null?null:gradeMark(pct),provisional:pv!=null,explain:pv!=null?provisionalExplain('unbought',x.provisional):null,why:x.why||null};});
}
// The panel under the score card: the chart, the cycles in the period picked on a lighter band, and a table view.
function unboughtTrendHTML(s,d,pts,period){
  const head='<section class="st2-card sc-trend" id="u-trend"><header class="st2-ch"><span class="st2-ico" aria-hidden="true">⟋</span><div><h3>Big Money Independence over time</h3><p>Each two-year cycle on its own</p></div></header>';
  if(d===undefined)return head+'<p class="small muted">Reading their FEC records…</p></section>';
  if(!d)return head+'<p class="small muted">The update service is offline, so their earlier cycles can\'t be read right now.</p></section>';
  if(!pts||pts.length<2)return head+'<p class="small muted">Earlier cycles appear here once the FEC refresh has read them.</p></section>';
  const graded=pts.filter(p=>p.pct!=null&&!p.provisional),first=graded[0],last=graded.at(-1);
  const change=first&&last&&first!==last?` From ${pct1(first.pct)} in ${first.cycle-1}–${first.cycle} to ${pct1(last.pct)} in ${last.cycle-1}–${last.cycle}.`:'';
  return `${head}<p class="small muted">Stocks held are from the latest annual report in every cycle.${change}</p>
    <div class="cx-plot" id="u-trend-plot"></div>
    <p class="small muted sc-key"><span class="sc-ki"><span class="sc-k sc-sel-k"></span>In the period picked above</span><span class="sc-ki"><span class="sc-k sc-none-k"></span>Not graded yet</span><span class="sc-ki">Tap a cycle to show it</span></p>
    ${tableView(['Cycle','Score','Grade'],[...pts].reverse().map(p=>[`${p.cycle-1}–${p.cycle}`,p.pct==null?'—':pct1(p.pct),p.pct==null?esc(p.why?`Not graded yet: ${p.why}`:'Not graded yet'):p.provisional?provQ('Provisional',p.explain):`<b class="gr-${p.grade}">${p.mark}</b>`]))}</section>`;
}
function unboughtPeriodBar(s,d){
  const current=curCycle(s),past=Object.keys(unboughtPast(s,d).camp).map(Number);
  const opts=periodOptions(current,past);
  return `<div class="st-period" id="u-period"><label>Period <select data-unbought-period ${opts.length<2?'disabled':''}>${opts.map(o=>`<option value="${o.value}">${esc(o.label)}</option>`).join('')}</select></label>
    <span class="small muted">${opts.length<2?'Earlier cycles appear here once the FEC refresh has read them.':'The money and trades over these cycles; stocks held are from the latest annual report. Everywhere else shows this cycle.'}</span></div>`;
}

// The money's geography: itemized gifts from individuals by the donor's state, as a pie (public/fec-money.js statePie),
// in a card under the money map's numbers:
// the home state, the five largest other states, the rest of the states together, and gifts with no state given.
const PIE_COLORS=['var(--s1)','var(--s3)','var(--s4)','var(--s5)','var(--s6)','var(--pink)'];
function statesEvidence(s,x){
  const title=x?.total>0?`Where the itemized gifts come from <span class="muted small">· ${esc(x.cycle-1)}–${esc(x.cycle)}</span>`:'Where the itemized gifts come from';
  const head=`<div class="mm-panel st-states" id="u-states"><h3>${title}</h3>`;
  if(!x)return head+'<p class="small muted">Waiting for the FEC refresh to read their gifts by state.</p></div>';
  if(!(x.total>0))return head+'<p class="small">No itemized gifts from individuals this cycle.</p></div>';
  const pc=v=>`${Math.round(v/x.total*100)}%`,slices=statePie(x);let i=0;
  for(const sl of slices)sl.color=sl.home?'var(--s2)':sl.key==='other'?'var(--cx-other)':sl.key==='none'?'var(--line-2)':PIE_COLORS[i++%PIE_COLORS.length];
  const home=slices.find(sl=>sl.home);
  const lead=x.home&&s.chamber!=='P'?`<p class="small">${pc(x.inState)} from ${esc(home?.label||x.home)}, ${pc(x.outState)} from other states${x.unknown>0?`, ${pc(x.unknown)} with no state given`:''}.</p>`:'';
  const pie=pieSVG(slices,{size:196,label:`Itemized gifts by the donor's state: ${slices.map(sl=>`${sl.label} ${sl.share}%`).join(', ')}`,tip:sl=>`${sl.label}${sl.home?' (home state)':''}: ${fmtFull(sl.total)} · ${sl.share}%`});
  const key=`<ul class="st-pie-key">${slices.map(sl=>`<li><i style="background:${sl.color}"></i><span>${esc(sl.label)}${sl.home?' <span class="muted">· home</span>':''}</span><b class="num">${fmtFull(sl.total)}</b><span class="num muted">${sl.share}%</span></li>`).join('')}</ul>`;
  return `${head}${lead}<div class="st-pie"><div class="st-pie-c">${pie}</div>${key}</div>
    <p class="small muted">Itemized gifts from individuals only (a donor's gifts over $200 in the cycle), by the address on the report. The FEC has no address for smaller gifts. Shown only; no score uses it.${x.source?` <a href="${esc(x.source)}" target="_blank" rel="noopener">FEC ↗</a>`:''}</p></div>`;
}
// PAC money in reports the FEC hasn't processed yet, marked with a *.
function efileEvidence(x){
  if(!x)return '';
  const head='<h4 class="st-sub">PAC money not yet processed by the FEC</h4>';
  if(!x.count)return `<section class="st-sec" id="u-efile">${head}<p class="small">No PAC contributions in reports filed since ${esc(fmtDate(x.since))}, when the FEC's processed totals end.</p></section>`;
  return `<section class="st-sec" id="u-efile">${head}<p class="small"><b class="num">${fmtFull(x.total)}</b> from ${x.count} PAC contribution${x.count===1?'':'s'} in ${x.files} report${x.files===1?'':'s'} filed since ${esc(fmtDate(x.since))}.</p>
    ${stTable(['PAC','Date','Amount'],x.rows.slice(0,40).map(r=>[`${esc(r.name)}*${r.url?` <a class="small" href="${esc(r.url)}" target="_blank" rel="noopener">filing ↗</a>`:''}`,esc(fmtDate(r.date)),fmtFull(r.amount)]),'',[2])}
    ${x.count>40?`<p class="small muted">${x.count-40} more in the filings.</p>`:''}
    <p class="small muted">* From the reports as filed, before the FEC checks and processes them. They join the PAC totals, and the score, once the FEC processes them.${x.more?' More filings than were read this time; the rest come in the next refresh.':''}${x.source?` <a href="${esc(x.source)}" target="_blank" rel="noopener">FEC raw filings ↗</a>`:''}</p></section>`;
}
// Joint fundraising, credited back to the people who gave it.
function jfcEvidence(j,cycle){
  const head='<h4 class="st-sub">Joint fundraising, credited to donors</h4>';
  if(!j)return '';
  if(j.partial)return `<section class="st-sec" id="u-jfc">${head}<p class="small">Too many joint fundraising records this cycle to read in full, so its money counts at the joint fundraising rate in the score rather than being credited back.</p></section>`;
  if(!(j.transferred>0))return `<section class="st-sec" id="u-jfc">${head}<p class="small">No money from joint fundraising committees in ${esc(cycle-1)}–${esc(cycle)}.</p></section>`;
  const max=Math.max(...j.bands,1),labels=['$200 and under','$200.01 – $499.99','$500 – $999.99','$1,000 – $1,999.99','$2,000 and over'];
  return `<section class="st-sec" id="u-jfc">${head}<p class="small"><b class="num">${fmtFull(j.transferred)}</b> passed on by ${j.from.length} joint fundraising committee${j.from.length===1?'':'s'}${j.from.length?` (${j.from.slice(0,3).map(f=>esc(f.name)).join(', ')}${j.from.length>3?', …':''})`:''}. Credited back to the people who gave it, by the size of each one's share:</p>
    <div class="st-check"><h4>Joint fundraising money by the size of each share</h4><div class="mm-bars st-kinds" role="list">${j.bands.map((b,i)=>`<div class="mm-bar" role="listitem" title="${labels[i]}: ${fmtFull(b)}"><span>${labels[i]}</span><span class="mm-track"><span style="width:${(b/max*100).toFixed(1)}%"></span></span><span class="num">${shortMoney(b)} · ${Math.round(b/(j.people||1)*100)}%</span></div>`).join('')}</div></div>
    <p class="small muted">${j.shares.toLocaleString('en-US')} people's shares are listed on the reports; ${fmtFull(j.unlisted)} isn't, which is people whose share was $200 or less, so it counts as small gifts. ${j.committees>0?`${fmtFull(j.committees)} came from PACs and other committees and stays committee money. `:''}${j.scaled?'The listed shares add up to more than was passed on (they are listed before the committee\'s costs), so each is scaled down to fit. ':''}The Donor part of the score uses these sizes.</p></section>`;
}
// ----- Trackers: the Pro-Israel Lobby, Big Pharma, Health Insurers + PBMs, Big Oil, Big Tech + AI, Crypto, Big Defense and Wall Street (public/trackers.js) -----
// The money behind a person's lookouts over a period (the Big Money Independence tab's period picker): the PAC lines (this cycle: the
// reviewed reports merged with the refresh's whole-cycle list; other cycles: the refresh's), the gifts routed through
// groups and those groups' own PAC checks this cycle, and the employee gifts the refresh read (crypto and AI so far). A
// cycle whose PAC lines aren't read leaves everything waiting. coverage: what the PAC lines cover, in words. superPac: for
// each tracker, its own super PACs' spending for and against them this cycle (sp: the Super PACs page's data, or the
// records on file until it loads); shown, never counted.
function lookoutInputs(s,d,period='this',sp=undefined){
  const current=curCycle(s),m=d?.money||{},past=unboughtPast(s,d),cycles=periodCycles(period,current,Object.keys(past.camp));
  const lists=[],said=[],unread=[];let missing=false;
  for(const cy of cycles){
    const c=m.pacs?.cycles?.[cy],span=`${cy-1}–${cy}`,cut=c?.more>0?`the ${(c.committees||[]).length} largest PAC givers for ${span}`:`every PAC check the FEC has processed for ${span}`;
    const read=(c?.committees||[]).map(x=>({cid:x.cid||null,name:x.name||'',amount:Number(x.amount)||0}));
    // A basic profile's checks from each tracker's PACs this cycle: the FEC bulk files' totals (npm run corporate:pacs).
    const bulk=cy===current&&s.pac?.basic&&window.CORP_PACS?.people?.[s.id]?TRACKERS.map(t=>{if(bulkUnread(window.CORP_PACS,t.key))return null;const e=window.CORP_PACS.trackers[t.key][s.id];return e&&e[0]>0?{cid:t.pacIds[0]||null,name:`All of ${pacsOf(t)}`,amount:e[0],bulk:true}:null;}).filter(Boolean):null;
    if(bulk){lists.push(bulk);said.push(`every PAC check to them in the FEC's bulk files for ${span}`);for(const t of TRACKERS)if(bulkUnread(window.CORP_PACS,t.key))unread.push(t.key);continue;}
    if(cy===current&&s.pac&&!s.pac.basic){lists.push(researchPacLines(DATA,s),read);said.push(c?`${cut}, and every PAC line in the reports reviewed for ${s.pac.window||span}`:`the PAC lines in the reports reviewed for ${s.pac.window||span}`);continue;}
    if(c){lists.push(read);said.push(cut);}else missing=true;
  }
  const routed={},direct={};
  for(const [g,v] of Object.entries(DATA.bundled?.people?.[s.id]||{})){
    routed[g]=cycles.reduce((t,cy)=>t+(Number(v.byCycle?.[cy]?.routed??(cy===current?v.routed:0))||0),0);
    if(cycles.includes(current)&&v.direct>0)direct[g]=v.direct;
  }
  // A basic profile this cycle: the gifts AIPAC routed, from the FEC's totals the bulk-file script reads (when it did).
  const bulkRouted=s.pac?.basic&&window.CORP_PACS?.people?.[s.id]&&cycles.length===1&&Number(cycles[0])===Number(current);
  // (and J Street's, for Pro-Peace / Two-State + Palestine, since Nov. 28, 2026: each tracker's under its first group)
  const CP=window.CORP_PACS,fromPay=bulkRouted&&routedFromPayments(CP);
  for(const t of TRACKERS.filter(x=>x.routed.length))if(fromPay&&CP.routed?.[t.key])routed[t.routed[0]]=Number(CP.trackers?.[t.key]?.[s.id]?.[2])||0;
  const routedKnown=bulkRouted?Object.fromEntries(TRACKERS.filter(x=>x.routed.length).map(t=>[t.key,!!fromPay&&CP.routed?.[t.key]===true])):earmarksSearched(s)&&cycles.every(cy=>cy===current||(DATA.bundled?.cycles||[]).includes(cy));
  let employees=null;const ind=m.industry;
  if(ind){const per=cycles.map(cy=>Number(cy)===Number(ind.cycle)?ind:ind.cycles?.[cy]);
    if(per.every(Boolean)){employees={};for(const p of per)for(const [k,v] of Object.entries(p.industries||{}))employees[k]=(employees[k]||0)+(Number(v.total)||0);}}
  const superPac=Object.fromEntries(TRACKERS.filter(t=>t.superPacs.length).map(t=>[t.key,ownSuperPacSpending(t,{sp,cand:s.fecCand,out:s.out,cms:DATA.ie?.cm})]));
  // The named donors' own checks in the period (the Pro-Israel Lobby's), from the career file; null when not read.
  const donors=namedDonorsOf(s,cycles);
  // (each PAC line with its kind where the committee is on file, so a union's PAC counts for Pro-Union by its FEC label)
  return {pacLines:missing?null:mergePacLines(...lists).map(l=>({...l,kind:l.cid?pacKindOf(l.cid):null})),routed,routedKnown,direct,employees,donors,superPac,cycles,label:periodLabel(period,current),coverage:said.join('; '),unread};
}
// Every tracker's named donors' own checks to a sitting member's campaigns over some cycles ({donor key: dollars}), or
// null when the career file hasn't read them, or for someone it doesn't cover (it reads sitting members only).
function namedDonorsOf(s,cycles){
  const h=window.TRACKER_HISTORY,out={};
  for(const t of TRACKERS.filter(x=>x.donors?.length)){if(!h?.people?.[s.id])return null;const a=donorAmounts(h,t,s.id,cycles);if(a===null)return null;Object.assign(out,a);}
  return out;
}
// "Tracking Lobby Money" (called the Summary of Major Lookouts until Nov. 18, 2026, and Tracking Major Super PACs until Nov. 26): one line a tracker, ✕ when the campaign took PAC checks or routed gifts from it in the
// period, ✓ when it took none (with every record needed read), … while a record is waiting; the amount on the right, and
// the employees' own gifts as a smaller number under it. For AIPAC, Crypto and Big Tech + AI, which spend heavily through
// super PACs, a line under it gives their super PACs' spending for and against them this cycle; it never changes the
// mark. Each line opens its tracker below.
// What a tracker's super PACs spent to help them win this cycle (public/super-pac-races.json): their candidate IDs, their
// other campaigns' too (a House member's Senate run), and each opponent by the name the site knows them by.
const raceIds=s=>[s.fecCand,...(window.TRACKER_HISTORY?.linked?.[s.id]||[]),...(s.fecCandPast||[])].filter(Boolean);
const helpOf=(s,t)=>t.superPacs.length?helpToWin(t,window.SUPER_PAC_RACES,raceIds(s)):null;
const raceName=l=>{const id=PROFILE_BY_FEC.get(l.cand),p=id&&(byId[id]||BASIC[id]);return p?.name||fecName(l.name);};
// One line per opponent and election, largest first.
const spName=(id,name)=>{const n=String(name||'');return SUPER_PAC_NAMES[id]||SUPER_PACS.find(p=>p.id===id||p.name.toLowerCase()===n.toLowerCase())?.name||(/^UNITED DEMOCRACY PROJECT/i.test(n)?'United Democracy Project':titleCase(n));};
const helpRivals=list=>{const m=new Map();for(const l of list){const k=`${l.person}|${l.ele}`,o=m.get(k)||{name:raceName(l),ele:l.ele,party:l.party,amount:0};o.amount+=l.amount;m.set(k,o);}return [...m.values()].sort((a,b)=>b.amount-a.amount);};
function lookoutsBox(s,inp){
  const thisCycle=inp.cycles.length===1&&Number(inp.cycles[0])===Number(curCycle(s));
  const tierTag=x=>{const r=memberCareer(s,x.key);if(!r)return '';const chs=r.chamber==='S'?'senators':'House members',c=r.row;
    const text=c.club==='none'?'None in their career':`${c.club==='under'?'':`${CLUB_LABEL[c.club]} · `}#${c.rank} of ${r.of} ${chs} · career ${c.total>=1e6?`$${(c.total/1e6).toFixed(2)}M`:c.total>=1e5?`$${Math.round(c.total/1e3)}K`:fmtFull(c.total)}`;
    // Behind a small "More info" (Nov. 14, 2026), so the list stays short: the career standing, what it counts, and a link.
    const what=c.club==='none'?`No checks or passed-on gifts from ${x.name} to their campaigns in any cycle read`:`Their campaigns' career total from ${x.name}${c.first?`, ${c.first-1}–${c.last}`:''}, ranked among ${r.of} ${chs}`;
    return `<details class="lk-more"><summary>More info</summary><div class="lk-more-body"><a class="ti-tag ${c.club}" href="#career-${x.key}" data-ch="${r.chamber}">${esc(text)}</a><span>${esc(what)}, from the FEC's bulk files. <a href="#career-${x.key}">Career Totals →</a></span></div></details>`;};
  // A cause group's line (since Nov. 28, 2026) is the same with a gray ● for took some and ○ for none (never a mark against
  // them), with passed-on gifts (J Street's) shown apart from the PAC checks.
  // Two columns (Nov. 28, 2026): what the campaign took (its PAC checks and passed-on gifts, which set the mark) and what
  // the tracker's own super PACs spent this cycle, + to help them win and − against them (— when it runs none, or for an
  // earlier period: the super PAC figures are this cycle's). Spending against an opponent shows its split under the row.
  const sm=n=>n>=1e6?`$${(n/1e6).toFixed(2)}M`:n>=1e3?`$${Math.round(n/1e3)}K`:`$${Math.round(n)}`;
  const spentOf=x=>{const t=TRACKER[x.key];if(!t?.superPacs.length||!thisCycle)return null;const h=helpOf(s,t),o=inp.superPac?.[x.key];
    return h?{help:h.help||0,against:h.againstThem||0,h}:{help:o?.for||0,against:o?.against||0,h:null};};
  const spentCell=x=>{const t=TRACKER[x.key],v=spentOf(x);
    if(!v)return `<span class="lk-spent muted" title="${!t?.superPacs.length?'No super PAC of its own':'This cycle only'}">—</span>`;
    if(!(v.help>0)&&!(v.against>0))return '<span class="lk-spent"><b class="num">$0</b></span>';
    return `<span class="lk-spent">${v.help>0?`<b class="num lk-for" title="${esc(fmtFull(v.help))} spent to help them win">+${sm(v.help)}</b>`:''}${v.against>0?`<b class="num lk-against" title="${esc(fmtFull(v.against))} spent against them">−${sm(v.against)}</b>`:''}</span>`;};
  const rivalsLine=x=>{const v=spentOf(x);if(!v?.h)return '';const riv=helpRivals(v.h.rows.rivals);if(!riv.length)return '';
    const parts=[v.h.forThem>0?`${sm(v.h.forThem)} for them`:'',...riv.slice(0,2).map(r=>`${sm(r.amount)} against ${esc(r.name)} (${(ELECTION_LABEL[r.ele]||r.ele).toLowerCase()})`)].filter(Boolean);
    return `<span class="lk-sp">${parts.join(' + ')}${riv.length>2?` + ${riv.length-2} more`:''}</span>`;};
  const row=x=>{const t=TRACKER[x.key],cause=!!t?.cause,mark=x.status==='took'?(cause?'●':'✕'):x.status==='none'?(cause?'○':'✓'):'…',said=x.status==='took'?'took some':x.status==='none'?'none':'not read yet';
    const split=cause&&x.routed>0?`<span class="lk-sp">${x.pac>0?`<b class="num">${fmtFull(x.pac)}</b> in PAC checks · `:''}<b class="num">${fmtFull(x.routed)}</b> passed on by ${esc(routedBy(t))}</span>`:'';
    return `<li class="lk-${x.status}${cause?' lk-cause':''}"><span class="lk-mark" aria-hidden="true">${mark}</span><button type="button" class="lk-name" data-tracker-open="${x.key}">${esc(x.name)}${TRACKER[x.key]?.icon?`&nbsp;<span class="lk-ic" aria-hidden="true">${TRACKER[x.key].icon}</span>`:''}<span class="sr-only">: ${said}</span></button>
      <span class="lk-amt">${x.status==='waiting'?'<span class="muted">not read yet</span>':`<b class="num">${fmtFull(x.total)}</b>`}${x.employees>0?`<small>+ ${fmtFull(x.employees)} from employees</small>`:''}</span>${spentCell(x)}${split}${rivalsLine(x)}${tierTag(x)}</li>`;};
  const cols='<div class="lk-cols" aria-hidden="true"><span></span><span>Gave the campaign</span><span>Super PACs spent</span></div>';
  // On wide screens (since Nov. 28, 2026) a table: the lobbies across the top (icon, short name, mark), and down the side
  // what each gave the campaign, what its super PACs spent, and the career rank (a link to Career Totals; "None"
  // when no cycle since 1979 shows any, "Not ranked yet" where that group's career totals aren't worked out). What went
  // against an opponent and what a group passed on show as notes under it. Phones keep the rows.
  const SHORT={aipac:'Pro-Israel',pharma:'Pharma',insurers:'Insurers + PBMs',oil:'Oil',tech:'Tech + AI',crypto:'Crypto',defense:'Defense',wallstreet:'Wall Street',union:'Union',environment:'Environment',peace:'Peace / Two-State'};
  const careerCell=x=>{const r=memberCareer(s,x.key);if(!r)return `<span class="lkx-wait" title="${esc(`Career totals from ${x.name} aren't worked out yet`)}">Not ranked yet</span>`;const c=r.row;
    return c.club==='none'?`<a class="lkx-car none" href="#career-${x.key}" title="${esc(`No checks or passed-on gifts from ${x.name} in any cycle since 1979`)}">✓ None</a>`:`<a class="lkx-car" href="#career-${x.key}" title="${esc(`Career total ${fmtFull(c.total)}, ranked among ${r.of} ${r.chamber==='S'?'senators':'House members'}`)}">#${c.rank}<small>of ${r.of}</small></a>`;};
  const careerTotalCell=x=>{const r=memberCareer(s,x.key);if(!r)return `<span class="muted" title="${esc(`Career totals from ${x.name} aren't worked out yet`)}">not read yet</span>`;return `<b class="num">${fmtFull(r.row.club==='none'?0:r.row.total)}</b>`;};
  const grid=(list)=>{const notes=list.map(x=>{const t=TRACKER[x.key],r=rivalsLine(x),sp=t?.cause&&x.routed>0?`${x.pac>0?`${fmtFull(x.pac)} in PAC checks · `:''}${fmtFull(x.routed)} passed on by ${esc(routedBy(t))}`:'';
      return r||sp?`<li><b>${esc(SHORT[x.key]||x.name)}:</b> ${[sp,r.replace(/<[^>]+>/g,'')].filter(Boolean).join(' · ')}</li>`:'';}).join('');
    const head=x=>{const t=TRACKER[x.key],cause=!!t?.cause,mark=x.status==='took'?(cause?'●':'✕'):x.status==='none'?(cause?'○':'✓'):'…';
      return `<th scope="col" class="lk-${x.status}${cause?' lk-cause':''}"><button type="button" class="lkx-h" data-tracker-open="${x.key}"><span class="lkx-ic" aria-hidden="true">${t?.emoji||''}</span><span class="lkx-n">${esc(SHORT[x.key]||x.name)}</span><span class="lk-mark" aria-hidden="true">${mark}</span></button></th>`;};
    return `<div class="lkx-wrap"><table class="lkx"><thead><tr><th scope="col"><span class="sr-only">Measure</span></th>${list.map(head).join('')}</tr></thead><tbody>
      <tr><th scope="row">Career total</th>${list.map(x=>`<td>${careerTotalCell(x)}</td>`).join('')}</tr>
      <tr><th scope="row">Gave the campaign</th>${list.map(x=>`<td>${x.status==='waiting'?'<span class="muted">not read yet</span>':`<b class="num">${fmtFull(x.total)}</b>`}${x.employees>0?`<small>+ ${fmtFull(x.employees)} employees</small>`:''}</td>`).join('')}</tr>
      <tr><th scope="row">Super PACs spent</th>${list.map(x=>`<td>${spentCell(x)}</td>`).join('')}</tr>
      <tr><th scope="row">Career rank</th>${list.map(x=>`<td>${careerCell(x)}</td>`).join('')}</tr></tbody></table></div>${notes?`<ul class="lkx-notes small muted">${notes}</ul>`:''}`;};
  // The cause groups, under their own heading that opens and closes (closed at first), with how many took some.
  const C=lookouts(inp,CAUSES),cTook=C.filter(x=>x.status==='took').length,cWait=C.filter(x=>x.status==='waiting').length;
  const causes=C.length?`<details class="lk-causes-d" data-keep="causes"><summary><h4>Cause groups</h4><span class="small muted">${cTook} of ${C.length} took some${cWait?` · ${cWait} not read yet`:''}</span></summary>
      <p class="small muted">Union, environmental and peace groups, followed the same way. Shown only: not part of the No lobby money bonus, and ● means they took some, not a mark against them.</p>
      <div class="lkx-only">${grid(C)}</div><div class="lk-rows-only">${cols}<ul class="lk-list lk-causes">${C.map(row).join('')}</ul></div></details>`:'';
  return `<div class="mm-panel lookouts st2-card" id="u-lookouts"><header class="st2-ch"><span class="st2-ico" aria-hidden="true">⚑</span><div><h3>Tracking Lobby Money</h3><p>What each lobby gave the campaign, and what its own super PACs spent</p></div></header><div class="lkx-only">${grid(lookouts(inp))}</div><div class="lk-rows-only">${cols}<ul class="lk-list">${lookouts(inp).map(row).join('')}</ul></div>${causes}
    <details class="lk-key" data-keep="key"><summary><h4>How to read this</h4></summary><p class="small muted">What each lobby gave the campaign, ${esc(inp.label)}, and what the ones with super PACs spent on the race this cycle.</p>
      <ul class="list small">
        <li><b>Gave the campaign: <span class="lk-mark lk-took">✕</span> took some · <span class="lk-mark lk-none">✓</span> none · <span class="lk-mark lk-waiting">…</span> not read yet</b><br>PAC checks and gifts the group collected and passed on. For the Pro-Israel Lobby, its named donors' own checks too. Only this sets the mark.</li>
        <li><b>+ from employees</b><br>Gifts from people who work in that industry, shown apart as the smaller number. They don't change the mark.</li>
        <li><b>Super PACs spent: <span class="lk-for">+</span> to help them win · <span class="lk-against">−</span> against them · <span class="muted">—</span> none of its own</b> <span class="muted">(${esc(LOBBIES.filter(t=>t.superPacs.length).map(t=>t.name).join(', '))} and the cause groups run super PACs)</span><br>What the group's own super PACs spent this cycle: for them and against their opponents in a race they were in, or against them. It never changes the mark: the campaign doesn't take that money. With another period picked it shows — (these are this cycle's figures).</li>
        <li><b>Career total</b><br>All the checks and passed-on gifts from that lobby to their campaigns in every cycle read, since 1979 ($0 where none). It doesn't change with the period picked.</li>
        <li><b>Career rank</b><br>Where their career total from that lobby ranks among senators or House members (#1 took the most). <b>None</b>: no checks or passed-on gifts in any cycle since 1979. <b>Not ranked yet</b>: that group's career totals aren't worked out yet.</li>
      </ul><p class="small muted">More in each tracker below.</p></details></div>`;
}
// The open/close sections that stay open when their box is drawn again (details[data-keep]).
const openKept=el=>[...el.querySelectorAll('details[data-keep]')].filter(x=>x.open).map(x=>x.dataset.keep);
const reopenKept=(el,keys)=>{for(const k of keys)el.querySelector(`details[data-keep="${k}"]`)?.setAttribute('open','');};
let trackerTab='aipac';
const fecCmteLink=(id,name)=>id?`<a href="https://www.fec.gov/data/committee/${esc(id)}/" target="_blank" rel="noopener">${esc(name)}</a>`:esc(name);
const titleCase=n=>String(n||'').toLowerCase().replace(/(^|[\s(/&-])([a-z])/g,(x,a,b)=>a+b.toUpperCase()).replace(/\b(Pac|Llc|Inc|Usa|Us|Gp|Lp|Ii|Bae|Rtx|Ge|Ai|Saic|Caci|Kbr|Bwx|Drs|Ibm|Amd)\b/g,w=>w.toUpperCase()).replace(/\bL3harris\b/g,'L3Harris');
// One tracker's panel: its PAC checks, the gifts it routed, its people's gifts, and super PAC spending.
function trackerPanel(s,d,inp,x,t,sp){
  const who=esc(s.short||s.name),cy=curCycle(s);
  const pacs=x.status==='waiting'&&inp.pacLines==null?`<p class="small muted">The PAC lines for ${esc(inp.label)} haven't been read yet.</p>`
    :`${x.pacs.length?`${stTable(['PAC','Gave'],x.pacs.map(p=>[(p.bulk?orgTip(p.name,'pac')+'<div class="small muted">Added up from the FEC\'s bulk files</div>':orgTip(titleCase(p.name),'pac',fecCmteLink(p.cid,titleCase(p.name))))+(p.own?'<div class="small muted">From its own reports, this cycle</div>':'')+(p.cid||p.bulk?'':`<div class="small muted">Listed under this name on the campaign's report, with no FEC committee ID${t.routed.length?`; it may be gifts ${esc(routedBy(t))} passed on`:''}</div>`),`${fmtFull(p.amount)}${p.n>1?` <span class="muted small">· ${p.n}</span>`:''}`]),'',[1])}<p class="small"><b class="num">${fmtFull(x.pac)}</b> in PAC checks, ${esc(inp.label)}.</p>`
      :`<p class="small">No checks from ${esc(pacsOf(t))}, ${esc(inp.label)}.</p>`}${inp.coverage?`<p class="small muted">Read: ${esc(inp.coverage)}.</p>`:''}`;
  const routed=t.routed.length?(()=>{const b=DATA.bundled?.people?.[s.id]||{},rows=t.routed.map(g=>b[g]).filter(Boolean),n=rows.reduce((a,r)=>a+(Number(r.n)||0),0);
    if(x.routed>0)return `<p class="small"><b class="num">${fmtFull(x.routed)}</b> in gifts ${esc(routedBy(t))} collected from donors and passed on to the campaign, ${esc(inp.label)}${n&&inp.cycles.length===1?` (${n.toLocaleString('en-US')} gifts)`:''}.${rows.length===1&&rows[0].src?` <a href="${esc(rows[0].src)}" target="_blank" rel="noopener">FEC ↗</a>`:''} They also show under "Bundled through groups".</p>`;
    return inp.routedKnown?`<p class="small">No gifts routed through ${esc(routedBy(t))}, ${esc(inp.label)}.</p>`:'<p class="small muted">Not every record of gifts routed to this campaign has been read yet.</p>';})()
    :t.cause?'<p class="small muted">Not read for these groups yet.</p>'
    :`<p class="small muted">Not updated yet. Gifts these companies and groups collect from donors and pass on to campaigns (including their lobbyists' bundling) aren't read yet, so this is left blank for now.</p>`;
  const ind=d?.money?.industry,emp=!t.industries.length?`<p class="small muted">Gifts from these companies' employees aren't read yet; they're next for the refresh.</p>`
    :d===undefined?'<p class="small muted">Reading their gifts…</p>':!d?'<p class="small muted">The update service is offline, so the gifts can\'t be shown right now.</p>'
    :!ind?'<p class="small muted">Waiting for the FEC refresh to read gifts from these companies\' people.</p>'
    :(()=>{const parts=t.industries.map(k=>ind.industries?.[k]).filter(Boolean),cos=parts.flatMap(p=>p.companies),ex=parts.flatMap(p=>p.executives);
      if(!cos.length)return `<p class="small">No gifts from these companies' employees or executives in ${cy-1}–${cy}.</p>`;
      return `${stTable(['Company','Employees\' gifts','of which executives'],cos.sort((a,b)=>b.total-a.total).map(c=>[esc(c.name),`${fmtFull(c.total)} <span class="muted small">· ${c.n}</span>`,c.exec?fmtFull(c.exec):'—']),'',[1,2])}
        ${ex.length?`<ul class="st-ind-execs">${ex.map(e=>`<li><span><b>${esc(e.name)}</b> <span class="muted">${esc(e.role)}, ${esc(e.company)}</span></span><span class="num">${fmtFull(e.total)}</span></li>`).join('')}</ul>`:''}
        <p class="small muted">${cy-1}–${cy}, from the FEC's itemized gifts: people who give one of these companies as their employer. Executives are named only where approved.</p>`;})();
  // Super PAC spending: its own super PACs (the refresh's records, or the records on file until they load), and the super
  // PACs its companies and groups gave to (the refresh's records only).
  const money=v=>v?fmtFull(v):'—',own=t.superPacs.length?inp.superPac?.[t.key]:null,spent=own?.rows?.filter(o=>o.for||o.against)||[];
  const spWait=sp===undefined?'<p class="small muted">Loading the super PAC records…</p>':sp===null?'<p class="small muted">The update service is offline, so the super PAC records can\'t be loaded right now.</p>':'<p class="small muted">Waiting for the FEC refresh to read this cycle\'s super PACs.</p>';
  const ownHTML=!t.superPacs.length?'':!own?spWait
    :spent.length?`${stTable(['Its super PAC','For them','Against them'],spent.map(o=>[fecCmteLink(o.id,o.name),money(o.for),money(o.against)]),'',[1,2])}<p class="small muted">${own.source==='file'?`From the outside-spending records on file, ${esc(fmtDate(own.start))} to ${esc(fmtDate(own.end))}.`:'From the FEC refresh, this cycle.'}</p>`
    :`<p class="small">${esc(t.superPacs.join(', '))} ${t.superPacs.length===1?'hasn\'t':'haven\'t'} reported spending for or against ${who}${own.source==='file'?' in the outside-spending records on file':' this cycle'}.</p>`;
  // This cycle, from the races file: what its super PACs spent to help them win, and against them (in place of the table
  // above when the file has their races).
  const now=inp.cycles.length===1&&Number(inp.cycles[0])===Number(cy),h=now&&helpOf(s,t),R=window.SUPER_PAC_RACES;
  const eleOf=e=>ELECTION_LABEL[e]||e,group=(list,f)=>{const m=new Map();for(const l of list){const k=f(l),o=m.get(k)||{...l,amount:0};o.amount+=l.amount;m.set(k,o);}return [...m.values()].sort((a,b)=>b.amount-a.amount);};
  const spCell=l=>orgTip(spName(l.sp,l.spName),'spender',fecCmteLink(l.sp,spName(l.sp,l.spName)));
  const helpHTML=!h?null:(()=>{
    const help=[...group(h.rows.forThem,l=>`${l.sp}|${l.ele}`).map(l=>[spCell(l),eleOf(l.ele),'For them',fmtFull(l.amount)]),
      ...group(h.rows.rivals,l=>`${l.sp}|${l.ele}|${l.person}`).map(l=>[spCell(l),eleOf(l.ele),`Against ${esc(raceName(l))}${l.party?` <span class="muted small">(${esc(l.party)})</span>`:''}`,fmtFull(l.amount)])];
    const against=group(h.rows.againstThem,l=>`${l.sp}|${l.ele}`).map(l=>[spCell(l),eleOf(l.ele),fmtFull(l.amount)]);
    const others=group(h.rows.others,l=>`${l.sp}|${l.ele}|${l.person}|${l.so}`);
    return `<h5 class="tr-h">To help them win: <span class="num">${fmtFull(h.help)}</span></h5>${help.length?stTable(['Super PAC','Election','Spent','Amount'],help,'',[3]):`<p class="small">${esc(t.superPacs.join(', '))} didn't spend to help ${who} win this cycle.</p>`}
      <h5 class="tr-h">Against them: <span class="num">${fmtFull(h.againstThem)}</span></h5>${against.length?stTable(['Super PAC','Election','Amount'],against,'',[2]):`<p class="small">None this cycle.</p>`}
      ${others.length?`<details class="st-more"><summary>Also spent in their races, not counted (${others.length})</summary><div class="st-more-b small"><ul class="sp-others">${others.map(l=>`<li>${fmtFull(l.amount)} ${l.so==='O'?'against':'for'} ${esc(raceName(l))}${l.party?` (${esc(l.party)})`:''}, ${esc(eleOf(l.ele).toLowerCase())}, by ${esc(spName(l.sp,l.spName))}</li>`).join('')}</ul>
        <p class="muted">Spending against an opponent counts only in an election ${who} was in (in a primary, their own party's), when the same super PAC spent nothing against ${who} there and either spent for them or the race had just two candidates with outside spending.</p></div></details>`:''}
      <p class="small muted">Its super PACs' own ads, mail and canvassing, from the FEC's independent-expenditure filings (primaries and generals) through ${esc(fmtDate(R?.through))}. None of it goes to the campaign, so it isn't in the ${t.cause?'● or ○':'✕ or ✓'} above or the career totals.</p>`;})();
  const funded=!sp?.superPacs?spWait:(()=>{const r=trackerSuperPacs(t,sp,s.fecCand);
    return r.funded.length?stTable(['Super PAC','Given by these companies and groups','For them','Against them'],r.funded.slice(0,12).map(o=>[`${fecCmteLink(o.id,o.name)}<div class="small muted">${esc(o.givers.slice(0,3).map(titleCase).join(', '))}${o.givers.length>3?' …':''}</div>`,`${fmtFull(o.given)}${o.read?` <span class="muted small">· ${Math.round(o.given/o.read*100)}% of the gifts read</span>`:''}`,money(o.for),money(o.against)]),'',[1,2,3])
      :`<p class="small">None of these companies or groups is among the largest donors read for the ${sp.superPacs.length} biggest super PACs.</p>`;})();
  const spBlock=`${helpHTML??ownHTML}<h5 class="tr-h">${t.cause?'Super PACs these groups gave to':'Super PACs these companies and groups gave to'}</h5>${funded}<p class="small muted">This cycle. A super PAC's spending is its own money, never given to the campaign, and can be for or against ${who}. Largest gifts only, for the biggest super PACs.</p>`;
  const followed=`<details class="st-more"><summary>Who is followed</summary><div class="st-more-b small">
    ${t.companies.length?`<p><b>Companies:</b> ${esc(t.companies.join(', '))}.</p>`:''}${t.key==='tech'||t.key==='crypto'?`<p><b>From the crypto and AI list:</b> ${esc(COMPANIES.filter(c=>t.industries.includes(c.industry)).map(c=>c.name).join(', '))}. <b>Executives named:</b> ${esc(EXECUTIVES.filter(e=>t.industries.includes(COMPANIES.find(c=>c.key===e.company)?.industry)).map(e=>e.name).join(', '))}.</p>`:''}
    ${t.groups.length?`<p><b>Groups:</b> ${esc(t.groups.join(', '))}.</p>`:''}${t.superPacs.length?`<p><b>Its super PACs:</b> ${esc(t.superPacs.join(', '))}.</p>`:''}</div></details>`;
  return `<div class="tr-panel" data-panel="${t.key}" role="tabpanel"${t.key===trackerTab?'':' hidden'}>
    <p class="small">${esc(t.about)}</p>
    <div class="st-check"><h4>PAC checks to the campaign</h4>${pacs}</div>
    ${t.cause&&!t.routed.length?'':`<div class="st-check"><h4>Gifts routed through ${esc(routedBy(t))}</h4>${routed}</div>`}
    ${t.donors?.length?`<div class="st-check"><h4>Named donors' own checks</h4>${namedHTML(t,x,inp)}</div>`:t.cause?'':`<div class="st-check"><h4>Gifts from their employees</h4>${emp}</div>`}
    <div class="st-check"><h4>Super PAC spending</h4>${spBlock}</div>${followed}</div>`;
}
// A tracker's named donors (approved by name): their own checks to the campaign in the period, from the FEC's itemized
// receipts (npm run corporate:pacs, sitting members only).
function namedHTML(t,x,inp){
  const n=t.donors.length,list=`<details class="st-more"><summary>Who is named (${n})</summary><div class="st-more-b small">${esc(t.donors.map(d=>d.name).join(', '))}. Miriam and Sheldon Adelson, and the people who gave United Democracy Project, AIPAC's super PAC, $1 million or more in 2021–2026 (FEC).</div></details>`;
  if(x.donors>0)return `${stTable(['Donor','Gave the campaign'],x.named.map(d=>[esc(d.name),fmtFull(d.amount)]),'',[1])}<p class="small"><b class="num">${fmtFull(x.donors)}</b> in their own checks, ${esc(inp.label)}.</p><p class="small muted">From the FEC's itemized gifts to the campaign's own committees. Their super PAC money isn't here: the campaign never takes it.</p>${list}`;
  if(inp.donors==null)return `<p class="small muted">The ${n} named donors' own checks to this campaign haven't all been read yet (npm run corporate:pacs reads them, with the FEC key, for sitting members).</p>${list}`;
  return `<p class="small">No checks from any of the ${n} named donors to the campaign, ${esc(inp.label)}.</p>${list}`;
}
// The Trackers section on the Big Money Independence tab: a tab a tracker. d: the refresh's records (undefined while loading, null
// offline); sp: the Super PACs page's data (undefined while loading, null offline).
// The lobbies' tabs, then the cause groups' under their own label (since Nov. 28, 2026), with their gray marks.
function trackersHTML(s,d,inp,sp){
  const L=lookouts(inp,TRACKERS);
  const tab=(t,i)=>{const x=L[i],cause=!!t.cause,mark=x.status==='took'?(cause?'●':'✕'):x.status==='none'?(cause?'○':'✓'):'…';
    return `<button type="button" role="tab" data-tracker="${t.key}" aria-selected="${t.key===trackerTab}" class="${t.key===trackerTab?'active':''}"><span class="lk-mark ${cause?'lk-cause-mark':`lk-${x.status}`}" aria-hidden="true">${mark}</span>${esc(t.name)}</button>`;};
  const tabs=TRACKERS.map((t,i)=>(t.cause&&!TRACKERS[i-1]?.cause?'<span class="tr-group-label">Cause groups</span>':'')+tab(t,i)).join('');
  return `<section class="st-sec" id="u-trackers"><h4 class="st-sub">Trackers <span class="muted small">· shown, not counted</span></h4>
    <p class="small">Money from ${LOBBY_COUNT} lobbies${CAUSES.length?` and ${CAUSE_COUNT} cause groups`:''}, ${esc(inp.label)}. <a href="#trackers">See everyone under Trackers › Money Taken</a>.</p>
    <div class="seg tr-tabs" role="tablist" aria-label="Trackers">${tabs}</div>
    ${TRACKERS.map((t,i)=>trackerPanel(s,d,inp,L[i],t,sp)).join('')}</section>`;
}
// Tabs and the lookouts' links, for the whole pane (set once).
function bindTrackers(pane){
  pane.addEventListener('click',e=>{const b=e.target.closest('[data-tracker],[data-tracker-open]');if(!b)return;
    const k=b.dataset.tracker||b.dataset.trackerOpen;trackerTab=k;const sec=pane.querySelector('#u-trackers');if(!sec)return;
    sec.querySelectorAll('[data-tracker]').forEach(x=>{const on=x.dataset.tracker===k;x.classList.toggle('active',on);x.setAttribute('aria-selected',String(on));});
    sec.querySelectorAll('.tr-panel').forEach(p=>{p.hidden=p.dataset.panel!==k;});
    if(b.dataset.trackerOpen)sec.scrollIntoView({behavior:'smooth',block:'start'});});
}
let superPacCache=null;
const loadSuperPacs=()=>superPacCache||(superPacCache=fetch('/api/superpacs',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(!d)superPacCache=null;return d;}));
function paneUnbought(s,pane){
  const inputs=unboughtInputs(s);
  // The money map here: the pie of where the itemized gifts come from goes under its numbers (filled once the refresh's
  // records arrive), and the bundled gifts' box sits under the Sources, beside the score card.
  const mm=mmFor(s);
  // Under the Sources: the bundled gifts, then Tracking Lobby Money for the period picked.
  let period='this',live=undefined,sp=undefined,trend=null;
  // The score over time, under the score card: drawn once the records arrive, and again for each period picked (the cycles
  // in it on a lighter band); a cycle's column picks that cycle in the Period menu.
  const mountTrend=()=>{const el=pane.querySelector('#u-trend-plot');if(!el||!trend)return;const cur=curCycle(s);
    drawScoreCycles(el,trend,{selected:periodCycles(period,cur,trend.map(p=>p.cycle)),name:'Big Money Independence'});
    el.querySelectorAll('[data-cycle]').forEach(r=>{const pick=()=>{const cy=Number(r.dataset.cycle),v=cy===cur?'this':`cycle:${cy}`,sel=pane.querySelector('[data-unbought-period]');
      if(sel&&[...sel.options].some(o=>o.value===v)&&sel.value!==v){sel.value=v;sel.dispatchEvent(new Event('change'));}};
      r.addEventListener('click',pick);r.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick();}});});};
  // Beside the score: the bundled gifts. Under the score over time, in the main column (since Nov. 28, 2026): Tracking Lobby Money.
  const sideFor=d=>s.office?'':bundledBox(s,mm);
  const lobbyFor=d=>s.office?'':lookoutsBox(s,lookoutInputs(s,d,period,sp));
  const fillLookouts=()=>{const el=pane.querySelector('#u-lookouts');if(!el)return;const open=openKept(el),tmp=document.createElement('div');tmp.innerHTML=lookoutsBox(s,lookoutInputs(s,live,period,sp));const nb=tmp.firstElementChild;reopenKept(nb,open);el.replaceWith(nb);};
  // Opened from the header's "Trades" link (#id-timeline): the sections above the timeline fill in as their records
  // arrive and push it down, so it's brought back into view after each, for the first few seconds only.
  const opened=Date.now(),keepTimeline=()=>{if(Date.now()-opened<4000&&location.hash===`#${s.id}-timeline`)pane.querySelector('#u-timeline')?.scrollIntoView({block:'start'});};
  const fillTrackers=()=>{const el=pane.querySelector('#u-trackers');if(!el)return;const tmp=document.createElement('div');tmp.innerHTML=trackersHTML(s,live,lookoutInputs(s,live,period,sp),sp);el.replaceWith(tmp.firstElementChild);keepTimeline();};
  const draw=(x,d)=>stFrame(s,'unbought',{side:sideFor(d),rows:true,chip:'75 pt baseline',formula:'75 + Small-Donor Support − PAC Money by Type − Share from PACs − Bundled Donations − Stocks Owned − Stock Trading + Independence Bonuses + Reform Pledges',breakdownNote:'Every part adds or takes off percentage points from the 75-point baseline.',under:s.office?'':unboughtTrendHTML(s,live,trend,period)+lobbyFor(d),
    res:x,
    sources:['<b>FEC reports:</b> gifts by size, PAC money by type, and gifts routed through groups.','<b>Financial disclosures:</b> the stocks they hold and the trades they report.','<b>Reform Pledges:</b> pledges they signed and reform bills they sponsored or cosponsored.'],
    needs:x?.needs||[['The cycle\'s FEC report',!!(s.camp&&!s.camp.missing)],[inCongressNow(s)?'Their financial disclosure read (holdings and trades)':'Their candidate financial report read (holdings)',false]],
    notes:[['Unknown is not none.','Missing records stay unknown, except reports filed on paper: they are left out, and noted (since Dec. 3, 2026).'],earmarksSearched(s)?['Earmarks:','every committee the FEC shows forwarding gifts to their campaign.']:['Earmarks are partial.',DATA.bundled?.names?'Not every FEC record of who forwarded gifts to their campaign could be read yet, so the penalty may be too small.':'Gifts routed through 5 groups are collected so far, so the penalty may be too small.'],['Formula:','<a href="https://integrityindex.us/methodology" target="_blank" rel="noopener">IntegrityIndex.us\'s published formula ↗</a>, with House and Senate weights.']],
    evidenceTitle:'Evidence: where the money comes from',
    evidence:`${s.office?'':moneyMapBlock(s,{...mm,...pkPeriodOpts(),sharedSwitch:true,v2:true,withBundled:false,under:'<div id="u-states-slot"></div>'})}${s.office?'':'<div id="u-trackers"></div>'}<div id="u-fec"></div>${s.office?'':'<div id="u-newtrades-slot"></div>'}${s.office?'':wealthTimelineHTML(s,undefined,null)}${holdingsEvidence(s,d,x)}${pledgesEvidence(s,inputs.pledges)}`,
    shown:`<div id="u-finance"></div><div id="u-connections"></div>`,
    calc:unboughtCalc(s,x),
    assumptions:['PAC Money by Type: at most 30 points (their page says it is capped but gives no number).','Bundled Donations (the formula\'s Earmark Penalty): at most 30 points, the same as PAC Money by Type (their page gives no cap).','Not in Congress (a candidate or a member-elect): no stock trade reports are filed, so Stock Trading is 0 and the grade needs only their candidate financial report.','Shown at most 100% (their final score has no upper cap; a grade here is a percentage).','Donor score: 0 to 16 for the House, 0 to 14 for the Senate.','Share from PACs uses a 20% midpoint.','Stocks: the total of the middle of each individual stock\'s value range on their latest annual report ("avg_value" on their page is read as that total). Funds, bonds, property and cash are left out; a qualified blind trust removes the penalty.','Trade value: their published maximum (0.00001) is copied as published, so trade value barely counts. Trades are those in the campaign\'s reporting period.','The itemized PAC lines read so far give each PAC type\'s share, applied to the FEC\'s PAC total for the period.','When the FEC\'s gift-size split isn\'t read for the period, itemized gifts count at the not-yet-sorted rate, as their formula scores gifts the FEC hasn\'t sorted.','A broken pledge earns no point; a cosponsored bill still can. This is our one deliberate difference from their page.','Joint fundraising: the money a joint fundraising committee passed on is credited to the people who gave it, by the size of each one\'s share on the FEC\'s memo entries; the part no entry lists is shares of $200 or less, counted as small gifts. Committees\' shares and other transfers stay at the joint fundraising weight.','Earlier periods add up each cycle\'s totals, gift sizes, PAC lines (each cycle\'s PAC shares applied to that cycle\'s PAC total), earmarks and joint fundraising; trades count over the whole span; stocks held are from the latest annual report.','PAC money in reports the FEC hasn\'t processed yet is shown with a * and counts once it\'s processed.','Disclosures are read automatically from the official reports; paper filings are left out and noted. An open-ended stock value ("Over $1,000,000") counts at the bottom of its range; the grade is then a maximum, shown as "at most", and is given only when the full Stocks Owned penalty would leave the letter the same (otherwise it is provisional).'],
    method:'unbought'});
  const first=s.office?unbought(s):unbought(s,{...inputs});
  pane.innerHTML=draw(s.office?first:{...first,pct:null,why:null,loading:'the FEC gift sizes and their financial disclosure'},null);
  if(!s.office)pane.querySelector('.st2-top')?.insertAdjacentHTML('beforebegin',unboughtPeriodBar(s,null));
  const mountShown=()=>{
    const fin=pane.querySelector('#u-finance'),con=pane.querySelector('#u-connections');
    if(fin){(s.office?paneFinanceOffice:paneFinance)(s,fin);fin.querySelector('h2')?.remove();fin.querySelector('.intro')?.remove();fin.querySelector('.pts')?.remove();fin.querySelector('#f-map')?.remove();}
    if(con){paneConnections(s,con);const lr=con.querySelector('#live-records');if(lr)lr.id='u-connections-records';}
  };
  mountShown();
  if(s.office)return;
  hoverTips(pane);
  bindTrackers(pane);fillTrackers();
  loadSuperPacs().then(d=>{sp=d;if(pane.isConnected&&location.hash.startsWith('#'+s.id)){fillTrackers();fillLookouts();}});
  window.RecordLive.disclosure(s.id,s.chamber).then(d=>{
    if(!pane.isConnected||!location.hash.startsWith('#'+s.id))return;
    live=d;
    const offline='The update service is offline, so their financial disclosure can\'t be read right now';
    const x=unboughtFor(s,inputs,d,'this');
    if(!d)x.why=offline;
    trend=d?unboughtCycles(s,inputs,d):null;resizers.push(()=>{if(pane.isConnected)mountTrend();});
    // The score card and its calculation, for this cycle or the period picked.
    const show=y=>{
      // (the side column is drawn again with the card, so "Cause groups" and "How to read this" stay open if they were)
      const card=pane.querySelector('.st2-top');if(card){const open=openKept(card),tmp=document.createElement('div');tmp.innerHTML=draw(y,d);const nb=tmp.querySelector('.st2-top');reopenKept(nb,open);card.replaceWith(nb);}
      mountTrend();hoverTips(pane);
    };
    show(x);
    const bar=pane.querySelector('#u-period');if(bar){const tmp=document.createElement('div');tmp.innerHTML=unboughtPeriodBar(s,d);const nb=tmp.firstElementChild;bar.replaceWith(nb);
      nb.querySelector('select')?.addEventListener('change',e=>{period=e.target.value;const y=unboughtFor(s,inputs,d,period);if(!d)y.why=offline;show(y);fillTrackers();});}
    const fec=pane.querySelector('#u-fec'),m=d?.money||{},cy=curCycle(s);
    if(fec)fec.innerHTML=d?efileEvidence(m.efile)+jfcEvidence(m.jfc?.cycles?.[cy],cy):'';
    fillTrackers();
    const slot=pane.querySelector('#u-states-slot');if(slot&&d){slot.innerHTML=statesEvidence(s,m.states);hoverTips(slot);}
    const ntSlot=pane.querySelector('#u-newtrades-slot');if(ntSlot)loadNewTrades().then(nt=>{if(!ntSlot.isConnected)return;const html=newTradesHTML(nt?.people?.[s.id],nt?.built);if(!html){ntSlot.remove();return;}const tmp=document.createElement('div');tmp.innerHTML=html;const sec=tmp.firstElementChild;ntSlot.replaceWith(sec);bindNewTrades(sec);});
    const wt=pane.querySelector('#u-timeline');if(wt){const tl=d?wealthTimeline(d.netWorth,timelineTrades(s,d)):null,tmp=document.createElement('div');tmp.innerHTML=wealthTimelineHTML(s,d,tl);const sec=tmp.firstElementChild;wt.replaceWith(sec);if(tl)mountWealthTimeline(sec,tl);}
    requestAnimationFrame(keepTimeline);
    const ev=pane.querySelector('#u-holdings');if(ev){const tmp=document.createElement('div');tmp.innerHTML=holdingsEvidence(s,d,x);const sec=tmp.firstElementChild;ev.replaceWith(sec);bindAssetFilter(sec,d?.netWorth);}
    const tile=document.querySelector(`[data-six-tile="unbought"][href="#${s.id}-unbought"]`);if(tile)fillSixTile(tile,x);
  });
}

// ----- Ethics Record (async: trades from the official reports) -----
function aboveBoardInputs(s,d){
  const reviewed=SCORER.reviewedTrades(s);
  if(reviewed.covered)return {...reviewed,known:{nearVotes:true,donors:true}};
  const t=d?.trades;if(!t)return reviewed;
  // Their donors: a basic profile's from the FEC's bulk files, or unknown when not read (influence.js tradeDonors).
  const D=tradeDonors(s,{pacNames:DATA.pacNames,bulk:window.BUSINESS_DONORS,groups:DATA.groupPos});
  const m=markDonorTrades(t.rows.map(r=>({...r,company:r.asset,asset:r.assetType||'stock'})),D.donors);
  return {rows:m.rows,covered:t.covered,why:t.why,overseen:overseenSectors(s),inDonors:m.inDonors,donorSource:D.source,donorWhy:D.why||null,known:{nearVotes:false,donors:D.known}};
}
// The Ethics Record's breakdown (examples in each row, as in Trustworthy, since Dec. 4, 2026): each part's row opens to its
// own rows, each with what it counts, a card for each example (the first TW_SHOW, then "Show all N").
const abMoney=n=>Number.isFinite(n)&&n>0?fmtFull(n):null;
const abSrc=src=>src?.u?` · <a href="${esc(src.u)}" target="_blank" rel="noopener">${esc(src.t||'source')} ↗</a>`:'';
// an organization on their report (income, a position, an agreement, a gift or a trip)
function abOrgCard(it,kind){
  const who=it.source||it.org||it.sponsor||it.from||it.text||'Not named';
  const what=[kind,it.type,it.paidTo&&it.paidTo!=='Self'?`paid to ${String(it.paidTo).toLowerCase()}`:null,it.dates||it.year].filter(Boolean).join(' · ');
  const amt=abMoney(it.amount??it.value);
  return `<div class="tw-claim ab-ex"><span class="kw-pill kw-${it.interested?'b':'k'}">${it.interested?'✕ Business before them':'✓ No business before them'}</span><div><p class="tw-cq">${esc(who)}${amt?` <span class="ab-amt">${esc(amt)}</span>`:''}</p>
    <p class="kw-meta">${esc(what)}${abSrc(it.src)}</p>${it.why?`<p class="kw-meta">${esc(it.why)}</p>`:''}</div></div>`;
}
// a trade from their reports
function abTradeCard(t,why){
  const name=t.company||t.ticker||t.asset||'A trade';
  return `<div class="tw-claim ab-ex"><span class="kw-pill kw-b">${esc(why)}</span><div><p class="tw-cq">${esc(name)}${t.ticker&&t.company?` <span class="ab-amt">${esc(t.ticker)}</span>`:''}</p>
    <p class="kw-meta">${esc([t.type,t.amount,t.traded?`traded ${fmtDate(t.traded)}`:null,t.filed?`reported ${fmtDate(t.filed)}`:null,t.days!=null&&t.late?`${t.days} days later`:null].filter(Boolean).join(' · '))}</p>${t.sector?`<p class="kw-meta">${esc(t.sector)}</p>`:''}</div></div>`;
}
// a legal case, with what it takes off
function abCaseCard(e,r){
  return `<div class="tw-claim ab-ex ab-case"><div class="ab-case-h">${ethTag(e,r)}</div><div><p class="tw-cq">${esc(e.title)}</p>
    <p class="kw-meta">${esc([e.type,e.date?fmtDate(e.date):null].filter(Boolean).join(' · '))}${(e.sources||[]).slice(0,1).map(x=>abSrc(x)).join('')}</p>${e.outcome?`<p class="kw-meta"><b>Outcome:</b> ${esc(e.outcome)}</p>`:''}</div></div>`;
}
const abList=(cards,none)=>cards.length?twList(cards):`<p class="small muted tw-none">${esc(none)}</p>`;
const abRow=(label,n,[one,many],rule,cards,none,cls='neg')=>({label,value:`${n} <small>${n===1?one:many}</small>`,cls:n?cls:'muted',body:`<p class="small tw-rule">${rule}</p>${abList(cards,none)}`});
function aboveBoardBreakdown(x,s){
  const M=PART_MEANING.aboveboard,rec=SIX_CTX.conflicts?.people?.[s?.id]||null,who=esc(s?.short||s?.name||'them');
  const orgs=rec?[...(rec.income||[]).map(i=>[i,'Income']),...(rec.positions||[]).map(i=>[i,'Position']),...(rec.agreements||[]).map(i=>[i,'Agreement'])]:[];
  const gifts=rec?[...(rec.gifts||[]).map(i=>[i,'Gift']),...(rec.travel||[]).map(i=>[i,'Paid trip'])]:[];
  const rows=x.checked?.rows||[],ethics=s?.ethics||[],legalRows=x.legal?.rows||[];
  // Trade Conflicts' parts the records can't tell yet (null) read "not matched yet", not "None" (since Dec. 10, 2026).
  const tcp=x.tradeConflicts?.parts||{},tcPending=!x.tradeConflicts?.parts;
  const notMatched=label=>({label,value:'<span class="muted">not matched yet</span>',cls:'muted',body:'<p class="small muted tw-rule">Not matched against their records yet, so it drops out of the part.</p>'});
  const sub={
    outside:()=>rec?partRows([
      abRow('From interested organizations',orgs.filter(([i])=>i.interested).length,['organization','organizations'],'Pay from an organization with business before their committees counts by its amount; a board seat, or pay with no amount given, 20 points each (up to 40); a job deal, 40.',orgs.filter(([i])=>i.interested).map(([i,k])=>abOrgCard(i,k)),`None on ${who}'s report has business before their committees.`),
      abRow('No business before their committees',orgs.filter(([i])=>!i.interested).length,['organization','organizations'],'Listed on the report, with no lobbying of their committees and no contracts from an agency they oversee: these don\'t count.',orgs.filter(([i])=>!i.interested).map(([i,k])=>abOrgCard(i,k)),'None.','muted'),
      notMatched('Lobbyist Overlap'),notMatched('Contracts for Donors'),notMatched('Foreign Agent')]):'',
    gifts:()=>rec?partRows([
      abRow('From interested organizations',gifts.filter(([i])=>i.interested).length,['gift or trip','gifts or trips'],'Each one from an organization with business before their committees: 10 points (up to 40), plus their value (60 × Hill(value, $10,000)).',gifts.filter(([i])=>i.interested).map(([i,k])=>abOrgCard(i,k)),`None of ${who}'s gifts or paid trips came from an organization with business before their committees.`),
      abRow('From others',gifts.filter(([i])=>!i.interested).length,['gift or trip','gifts or trips'],'On the report, from organizations with no business before their committees: these don\'t count.',gifts.filter(([i])=>!i.interested).map(([i,k])=>abOrgCard(i,k)),'None.','muted')]):'',
    tradeConflicts:()=>rows.length?partRows([
      abRow('In their committees\' sectors',rows.filter(r=>r.conflict).length,['trade','trades'],'The share of their stock trades in an industry their committees oversee: 45% of the part.',rows.filter(r=>r.conflict).map(r=>abTradeCard(r,'Committee sector')),'None.'),
      tcp.nearVotes==null&&!tcPending?notMatched('Within 30 days of a related vote'):abRow('Within 30 days of a related vote',rows.filter(r=>r.flag||r.nearVote).length,['trade','trades'],'The share made within 30 days of a vote on their industry: 30% of the part.',rows.filter(r=>r.flag||r.nearVote).map(r=>abTradeCard(r,'Near a vote')),'None.'),
      tcp.donors==null&&!tcPending?notMatched('In donor companies'):abRow('In donor companies',rows.filter(r=>r.inDonor).length,['trade','trades'],'The share in companies whose PACs or employees gave to them: 25% of the part.',rows.filter(r=>r.inDonor).map(r=>abTradeCard(r,'Donor company')),'None.')]):'',
    dodger:()=>rows.length||(s?.annualDisclosures||[]).length?partRows([
      abRow('Trade reports late or missing',rows.filter(r=>r.late).length,['trade','trades'],`Due within ${LATE_DAYS} days of the trade: 70% of the part.`,rows.filter(r=>r.late).map(r=>abTradeCard(r,r.missing?'Never reported':`${r.days} days to report`)),'None: every trade was reported on time.'),
      abRow('Annual reports late',(s?.annualDisclosures||[]).filter(a=>!a.filed||(a.due&&a.filed>a.due)).length,['report','reports'],'30% of the part.',(s?.annualDisclosures||[]).filter(a=>!a.filed||(a.due&&a.filed>a.due)).map(a=>`<div class="tw-claim ab-ex"><span class="kw-pill kw-b">Late</span><div><p class="tw-cq">${esc(String(a.year||''))} annual report</p><p class="kw-meta">${esc([a.due?`due ${fmtDate(a.due)}`:null,a.filed?`filed ${fmtDate(a.filed)}`:'not filed'].filter(Boolean).join(' · '))}</p></div></div>`),'None.')]):'',
    legal:()=>{const by=st=>legalRows.filter(r=>r.status===st).map(r=>abCaseCard(ethics[r.i],r));
      return legalRows.length?partRows([
        abRow('Confirmed findings',by('finding').length,['case','cases'],'20 points each: a fine, settlement, reprimand or conviction. Criminal × 1.5, technical × ½, halved over 10 years old.',by('finding'),'None.'),
        abRow('Open investigations',by('open').length,['case','cases'],'15 points each, in full until it\'s decided.',by('open'),'None.'),
        abRow('Unresolved allegations',by('allegation').length,['case','cases'],'15 points each: a complaint no official body has decided yet.',by('allegation'),'None.'),
        abRow('Closed without a finding',by('closed').length,['case','cases'],'5 points each: dismissed, no reason to believe, acquitted or no further action. Technical × ½, halved over 10 years old.',by('closed'),'None.','muted')]):'';}};
  return partRows(x.parts.map(p=>({label:p.label,tip:M[p.key],value:p.points==null?'waiting':ptsText(p.points),cls:p.points==null?'muted':p.points<0?'neg':'',
    body:`<p>${p.index==null?'Not worked out yet.':`Scores <b>${ix1(p.index)}</b> of 100 (higher is worse)${p.key==='legal'?', taken off in full':''}.`}</p>${p.note?`<p class="small muted">${esc(p.note)}</p>`:''}${sub[p.key]?.()||''}`})));
}
function aboveBoardCalc(x){
  return `${stF('Ethics Record = 100% − (0.35 × Outside Income & Conflicts + 0.20 × Gifts & Travel + 0.25 × Trade Conflicts + 0.20 × Stock Disclosure Dodger) − Legal Trouble')}
    ${stF('Outside Income & Conflicts = 0.40 × outside pay, board seats and job deals from interested organizations + 0.25 × Lobbyist Overlap + 0.20 × Contracts for Donors + 0.15 × Foreign Agent')}
    ${stF('Gifts & Travel = 60 × Hill(value of gifts and paid trips from interested organizations, $10,000) + 10 per gift or trip (up to 40)')}
    ${stF('Trade Conflicts = 0.45 × share in their committees\' sectors + 0.30 × share within 30 days of a related vote + 0.25 × share in donor companies')}
    ${stF('Stock Disclosure Dodger = 0.70 × share of trade reports late (after 45 days) or missing + 0.30 × share of annual reports late')}
    ${stF('Legal Trouble = the points all cases take off; each case: status (finding 20 · open or unresolved allegation 15 · closed 5) × kind (criminal 1.5 · ethics or civil 1 · technical 0.5), halved for a closed case over 10 years old')}
    <p class="small">Every part is a number from 0 to 100, and higher is worse. A missing part drops out and the others are rescaled.${x?.pct!=null?` Here: ${x.parts.filter(p=>p.points!=null).map(p=>`${p.label} ${spct1(p.points)}`).join(', ')} → ${pct1(x.pct)}.`:''}</p>`;
}
// What their latest annual report lists besides assets and debts, read automatically by the refresh (src/schedules.mjs):
// earned income, positions held outside government, agreements, gifts and paid travel. Shown only: whether these
// organizations have business before their committees isn't checked yet, so none of it counts in the grade yet.
// d: the refresh's records (undefined while loading, null offline).
function reportPartsHTML(s,d){
  const head='<h5 class="tr-h">From their latest annual report, read automatically</h5>';
  if(d===undefined)return head+'<p class="small muted">Reading their annual report…</p>';
  if(!d)return head+'<p class="small muted">The update service is offline, so their annual report can\'t be read right now.</p>';
  const nw=d.netWorth,sc=nw?.schedules,yr=esc(nw?.year??'');
  if(!nw||nw.year==null)return head+'<p class="small muted">No annual report read yet.</p>';
  if(!sc)return head+`<p class="small muted">The income, positions, agreements, gifts and travel on their ${yr} report are read on the refresh's next pass.</p>`;
  if(!sc.read)return head+`<p class="small muted">Their ${yr} report was filed on paper or can't be read automatically.</p>`;
  const money=n=>Number.isFinite(n)?fmtFull(n):'—';
  const part=(title,rows,cols,cells,right=[])=>rows?.length?`<div class="st-check"><h4>${title} <span class="muted small">· ${rows.length}</span></h4>${stTable(cols,rows.slice(0,25).map(cells),'',right)}${rows.length>25?`<p class="small muted">And ${rows.length-25} more on the report.</p>`:''}</div>`
    :`<p class="small"><b>${title}:</b> none listed.</p>`;
  const t=v=>esc(v||'—');
  return head+part('Earned income',sc.income,['From','Type','Amount'],x=>[x.source?t(x.source):`<span class="muted">${t(x.text)}</span>`,t(x.type),x.amounts?.some(Number.isFinite)?money(x.amounts.find(Number.isFinite)):'<span class="muted">not given</span>'],[2])
    +part('Positions outside government',sc.positions,['Position','Organization'],x=>[t(x.position),t(x.org||x.text)])
    +part('Agreements',sc.agreements,['Date','What the report says'],x=>[t(x.date),t(x.terms||x.text)])
    +part('Gifts',sc.gifts,['From','Value'],x=>[t(x.source||x.text),money(x.value)],[1])
    +part('Travel paid by others',sc.travel,['Paid by','Dates','Itinerary'],x=>[t(x.source||x.text),t([x.from,x.to].filter(Boolean).join(' – ')),t(x.itinerary)])
    +`<p class="small muted">Read automatically from their ${yr} report${nw.url?` (<a href="${esc(nw.url)}" target="_blank" rel="noopener">report ↗</a>)`:''}, as the form lists it. Whether any of these organizations has business before their committees isn't checked yet, so none of this counts in the grade yet. Spouses' salaries are listed without amounts, as the rules allow.</p>`;
}
function paneAboveBoard(s,pane){
  const draw=(x)=>stFrame(s,'aboveboard',{
    res:x,breakdown:aboveBoardBreakdown(x,s),chip:'100 pt start',formula:'100 − (0.35 × Outside Income & Conflicts + 0.20 × Gifts & Travel + 0.25 × Trade Conflicts + 0.20 × Disclosure Dodger) − Legal Trouble',breakdownNote:'Each part takes points off 100%; a part whose records aren\'t read yet drops out.',
    sources:['<b>Financial disclosures:</b> outside pay, board seats, job deals, gifts, paid trips, trades and their filing dates.','<b>Connections:</b> lobbying reports, federal contracts, foreign-agent filings, their committees and their votes.','<b>Legal records:</b> court, ethics and enforcement cases.'],
    needs:x.needs,
    notes:[['Interested organization:','one that lobbies their committees, works in a sector their committees oversee, or holds contracts from an agency they oversee.'],['It shows overlap, not proof.','A confirmed case counts through Legal Trouble.'],['Unknown is not none.','Missing disclosures stay unknown, never a clean record.']],
    evidenceTitle:'Evidence: conflicts, disclosures and legal matters',
    evidence:'<div id="ab-conflicts"></div><div id="ab-ethics"></div>',
    under:epsteinCardHTML(s,window.EPSTEIN,esc),
    calc:aboveBoardCalc(x),
    assumptions:['Only an organization with business before them counts: it lobbies their committees, works in a sector their committees oversee, or holds contracts from an agency they oversee.','Trades read automatically from the official reports count; a stock whose company isn\'t matched to an industry is left out of the committee part, and the near-vote part waits for review.','Trade Conflicts needs at least 5 trades; verified reports with no trades score 0. The single-stock activity part is left out because Big Money Independence counts how much they trade.','A trade report is late after 45 days. Missing filing dates are not assumed on time.','Legal Trouble counts each case once at its current status; an unresolved allegation counts like an open investigation, and context items cost nothing.','Legal records alone aren\'t enough for a grade: at least one of the four percentages is needed.'],
    method:'aboveboard'});
  const start=aboveBoard(s,{trades:aboveBoardInputs(s,null),conflicts:SIX_CTX.conflicts,asOfYear:SCORER.asOfYear});
  // "Show all N" / "Show fewer" in a breakdown row's list
  const bindMore=root=>root.querySelectorAll('.tw-more').forEach(b=>{if(b.dataset.bound)return;b.dataset.bound='1';b.addEventListener('click',()=>{const open=b.dataset.open!=='1';
    b.parentElement.querySelectorAll(':scope > .tw-extra').forEach(e=>{e.hidden=!open;});b.dataset.open=open?'1':'0';b.textContent=open?'Show fewer':`Show all ${b.dataset.n} →`;});});
  pane.innerHTML=draw(start);bindMore(pane);
  const fill=x=>{
    const coi=pane.querySelector('#ab-conflicts');if(coi)coi.innerHTML=`<section class="st-sec"><h4 class="st-sub">Outside income, gifts and travel</h4>${conflictsDetails(s,x.conflicts)}<div id="ab-report">${s.office||!s.bioguide?'':reportPartsHTML(s,undefined)}</div></section>`;
  };
  fill(start);
  const eth=pane.querySelector('#ab-ethics');paneEthics(s,eth,{embedded:true});eth.querySelector('#eth-indexes')?.remove();
  if(s.office||!s.bioguide)return;
  window.RecordLive.disclosure(s.id,s.chamber).then(d=>{
    if(!pane.isConnected||!location.hash.startsWith('#'+s.id))return;
    const rp=pane.querySelector('#ab-report');if(rp)rp.innerHTML=reportPartsHTML(s,d);
    if(!d)return;
    const x=aboveBoard(s,{trades:aboveBoardInputs(s,d),conflicts:SIX_CTX.conflicts,asOfYear:SCORER.asOfYear});
    const top=pane.querySelector('.st2-top');if(top){const open=openKept(top),tmp=document.createElement('div');tmp.innerHTML=draw(x);const nb=tmp.querySelector('.st2-top');reopenKept(nb,open);top.replaceWith(nb);bindMore(nb);}
  });
}

// ----- Working Families First -----
// The scored bills their top business donors lobbied on (public/lobbied.js), with the side they took and who lobbied.
function lobbiedHTML(s,lob){
  if(s.office)return '';
  if(!lob)return '<p class="small muted"><b>Donor-lobbied bills:</b> the lobbying file (public/lobbied-bills.json) isn\'t built yet, so they aren\'t counted.</p>';
  if(!lob.n)return '<p class="small muted"><b>Donor-lobbied bills:</b> none of their top business donors is on the lobbying reports read for the bills they acted on.</p>';
  const title=id=>SCORER.bills.find(b=>b.id===id)?.title||billLabel(id);
  const who=b=>b.by.map(x=>`${esc(x.donor)}${x.via?` <span class="muted">(through ${esc(x.via)})</span>`:x.client.toLowerCase()!==x.donor.toLowerCase()?` <span class="muted">(reported as ${esc(x.client)})</span>`:''}`).join('; ');
  return `<h4 class="st-sub">Bills their business donors lobbied on</h4><p class="small">${lob.n} bill${lob.n===1?'':'s'}; they took the profit side on ${lob.profit}${lob.n<PEOPLE_FIRST.minLobbied?` (it takes ${PEOPLE_FIRST.minLobbied} to count)`:''}.</p>
    <div class="tablewrap"><table><thead><tr><th>Bill</th><th>${esc(s.short)}</th><th>Donors that lobbied on it</th></tr></thead><tbody>${lob.bills.map(b=>`<tr><td>${esc(title(b.bill))}<div class="small muted">${esc(billLabel(b.bill))}</div></td><td>${b.took==='profit'?'Profit side':'Worker side'}</td><td class="small">${who(b)}</td></tr>`).join('')}</tbody></table></div>`;
}
// Corporation Compromised's two parts inside its breakdown row: each one's number, or what it still needs, and where a basic
// profile's business donors come from (public/business-donors.json).
function cciPartsHTML(s,c){
  if(s.office||!c||c.unread)return '';
  const W=PEOPLE_FIRST.cciWeights,used=c.used||[],w=k=>used.length>1?` <span class="muted">(${Math.round(W[k]*100)}%)</span>`:used.includes(k)?' <span class="muted">(the only part so far)</span>':'';
  const lob=c.lobbied,bv=c.parts?.businessVotes,lb=c.parts?.lobbiedBills;
  const rows=[`<li><b>Voting with business funders beyond their party:</b> ${bv!=null?`${ix1(bv)} of 100${w('businessVotes')}`:'<span class="muted">not counted: under 5 votes where a business funder that gave to them took a side</span>'}</li>`,
    `<li><b>Donor-lobbied bills on the profit side:</b> ${lb!=null?`${pct1(lb)} of ${lob.n} bills${w('lobbiedBills')}`:`<span class="muted">not counted: ${lob?.n||0} bill${lob?.n===1?'':'s'}, under the ${PEOPLE_FIRST.minLobbied} it takes</span>`}</li>`];
  const bd=window.BUSINESS_DONORS;
  const src=s.basic&&bd?`<p class="small muted">Business donors: the FEC's ${bd.cycle-1}–${bd.cycle} PAC records through ${esc(bd.through)} (business PACs and the business groups on the list), not reviewed by hand.</p>`:'';
  return `<ul class="small">${rows.join('')}</ul>${src}`;
}
function panePeopleFirst(s,pane){
  const x=sixOf(s).peoplefirst,v=x.v,c=x.cci;
  const old=personPvp(s);
  const PM=PART_MEANING.peoplefirst,[pa,pc2]=x.parts;
  const pfGrid=partRows([
    {label:pa.label,tip:PM.action,value:pa.value==null?'waiting':`${pct1(pa.value)}${pa.weight&&pa.weight<1?` <small>× ${pa.weight}</small>`:''}`,cls:gradeCls(pa.value),body:`<p>${esc(pa.note||'')}.</p>`},
    {label:pc2.label,tip:PM.cci,value:pc2.value==null?'waiting':`${ix1(pc2.value)} <small>of 100${pc2.weight?` · × ${pc2.weight}`:''}</small>`,cls:pc2.value==null?'muted':gradeCls(100-pc2.value),
      body:`${cciPartsHTML(s,c)}<p>${esc(pc2.note||'')}.</p>${c?.index!=null?'<p class="small muted">Higher is worse, so 100 minus it counts.</p>':''}`}]);
  pane.innerHTML=stFrame(s,'peoplefirst',{
    res:x,formula:'0.75 × Legislative Action + 0.25 × (100 − Corporation Compromised)',breakdownNote:'Each part scores 0 to 100, then counts by its weight.',
    breakdown:pfGrid+((x.pct??x.provisional?.pct)!=null?`<p class="small">${x.blended?`0.75 × ${pct1(x.bills)} + 0.25 × (100 − ${ix1(c.index)}) = ${pct1(x.pct??x.provisional.pct)}`:`Legislative Action alone: ${pct1(x.bills)}`}.${x.provisional?` <b>Provisional:</b> ${x.provisional.n} scored action${x.provisional.n===1?'':'s'} on ${x.provisional.bills} bill${x.provisional.bills===1?'':'s'}, under the ${PEOPLE_FIRST.firm.actions} actions on ${PEOPLE_FIRST.firm.bills} bills a grade needs, so it has no letter and isn't ranked.`:''}</p>`:''),
    sources:['<b>Votes and bills,</b> each scored by who gains and which worker and business groups took sides.','<b>Business funders\' positions</b> and the bills they lobbied on (LDA.gov lobbying reports, and the members coalitions list on their registrations).','<b>Party comparison:</b> how they voted against their own party on the votes where business funders took a side.'],
    needs:x.needs,
    notes:[['A disputed bill','is shown but left unscored.'],['Corporation Compromised','is how far they side with their business funders, as a number from 0 to 100. It keeps only how they act, since Big Money Independence counts where the money comes from.']],
    evidenceTitle:'Evidence: votes, bills, groups and funding ties',
    evidence:`<div id="pf-bills">${pvpTable(s,old)}</div><section class="st-sec"><h4 class="st-sub">Corporation Compromised</h4><p class="small">${c.index==null?esc(c.why)+', so it isn\'t counted.':`${ix1(c.index)}: ${[c.parts.businessVotes!=null?`voting with business funders ${ix1(c.parts.businessVotes)} (weighted 65%)`:'',c.parts.lobbiedBills!=null?`donor-lobbied bills on the profit side ${pct1(c.parts.lobbiedBills)} (weighted 35%)`:''].filter(Boolean).join(', ')}${c.used.length<2?', the only part counted so far':''}.`}</p>${lobbiedHTML(s,c.lobbied)}</section>`,
    shown:'<div id="pf-funders"></div>',
    calc:`${stF('Working Families First = 0.75 × Legislative Action + 0.25 × (100 − Corporation Compromised)')}${stF('Legislative Action = 100% × worker-side points ÷ (worker-side + profit-side points)')}${stF('Corporation Compromised = 0.65 × how far above their party they vote with business funders (25 points above = 100) + 0.35 × the percentage of donor-lobbied bills where they took the profit side')}<p class="small">Without Corporation Compromised, Working Families First is Legislative Action alone. At least ${MIN_PVP_ACTIONS} scored actions.</p>`,
    assumptions:['Each scored bill counts once, at its strength (|bill score| ÷ 100), across its versions.','Worker-side and profit-side support decide which side an action favors: a nonpartisan study of who gains, and which worker and business groups took sides.','Corporation Compromised compares their votes with business funders against their own party\'s, leaving their own vote out of the party\'s count; it needs 5 compared votes.','Donor-lobbied bills need at least 3 bills. A bill counts when a lobbying report for one of their top 20 business donors names it, or one for a coalition that lists the donor as a member does; a report doesn\'t say which side the client was on.','Outside spending is left out: candidates can\'t control it.'],
    method:'peoplefirst'});
  const f=pane.querySelector('#pf-funders');if(f&&!s.office){f.innerHTML=`${fundersBlock(s)}${moneyVotesBlock(s)}`;mountFundTL(f);}
  hoverTips(pane);bindTips(pane);
}
// On a profile's Overview, Big Money Independence and Ethics Record use the official records read by the refresh.
function fillProfileTiles(s){
  if(s.office){const t=document.querySelector(`[data-six-tile="unbought"][href="#${s.id}-unbought"]`);if(t)fillSixTile(t,unbought(s));return;}
  window.RecordLive.disclosure(s.id,s.chamber).then(d=>{
    if(!location.hash.startsWith('#'+s.id))return;
    const u=document.querySelector(`[data-six-tile="unbought"][href="#${s.id}-unbought"]`);
    if(u){const x=unbought(s,{...unboughtInputs(s,d),sizes:d?.sizes||null,snapshot:d?.netWorth||null,trades:d?.trades||null});if(!d)x.why='The update service is offline';fillSixTile(u,x);}
    const a=document.querySelector(`[data-six-tile="aboveboard"][href="#${s.id}-aboveboard"]`);
    if(a&&d)fillSixTile(a,aboveBoard(s,{trades:aboveBoardInputs(s,d),conflicts:SIX_CTX.conflicts,asOfYear:SCORER.asOfYear}));
  });
}
// The score tiles on the Overview and on the cards: Ideology's lean, then the five grades.
function fillSixTile(tile,x){
  const g=x?.pct==null?null:gradeKey(x.pct);
  tile.querySelector('.hc-gv').innerHTML=g?`<b class="gr-${g}">${gradeMark(x.pct)}</b><span>${pct1(x.pct)}</span>`:'<span class="hc-ng">Not graded yet</span>';
  if(flapOn&&document.body.dataset.page==='profile')splitFlap(tile,'tile');
  tile.querySelector('.hc-gd').textContent=g?(x.atMost?`At most ${pct1(x.pct)}, at least ${pct1(x.range.low)}: a stock's value is open-ended`:''):(x?.why||'');
}
// only: which tiles, in order (the home cards split them into the money scores and the others); all six when not given.
const MONEY_SCORES=['unbought','aboveboard','peoplefirst'],OTHER_SCORES=['ideology','word','showsup'];
function sixTiles(s,links,only){
  const x=sixOf(s),h=k=>links?`#${s.id}-${k}`:'',i=x.ideology;
  const tip=k=>SIX_BY[k].q;
  const ideo=`<${links?'a':'div'} class="hc-gt hc-ideo-t"${links?` href="${h('ideology')}"`:''} title="${esc(tip('ideology'))}"><div class="hc-gl">Ideology</div><div class="hc-gv">${i.lean!=null?`<b class="lean"${leanStyle(i.lean)}>${signed(i.lean)}</b><span>${esc(i.label)}</span>`:i.provisional?`${provQ('Provisional',provisionalExplain('ideology',i.provisional),{tag:'b',cls:'hc-prov'})}<span>${signed(i.provisional.lean)}</span>`:'<span class="hc-ng">Not placed yet</span>'}</div><div class="hc-gd">${i.lean==null?esc(i.provisional?`${i.provisional.questions} questions, ${i.provisional.categories} categories with 2 or more`:i.why):`${i.questions} questions${i.dw!=null?` · DW-NOMINATE ${signed(i.dw)}`:''}`}</div></${links?'a':'div'}>`;
  const tile=(k,res,detail,empty='Not graded yet')=>{const t=links?'a':'div',g=res?.pct==null?null:gradeKey(res.pct),pv=!g&&res?.provisional;
    return `<${t} class="hc-gt" data-six-tile="${k}"${links?` href="${h(k)}"`:''} title="${esc(tip(k))}"><div class="hc-gl">${esc(SIX_BY[k].name)}</div><div class="hc-gv">${g?`<b class="gr-${g}">${gradeMark(res.pct)}</b><span>${pct1(res.pct)}</span>`:pv?`${provQ('Provisional',provisionalExplain(k,pv),{tag:'b',cls:'hc-prov'})}<span>${pct1(pv.pct)}</span>`:`<span class="hc-ng">${esc(empty)}</span>`}</div><div class="hc-gd">${g?esc(res.atMost?`At most ${pct1(res.pct)}, at least ${pct1(res.range.low)}: a stock's value is open-ended`:detail||''):pv?esc(provisionalDetail(k,pv)):esc(res?.why||detail||'')}</div></${t}>`;};
  const w=x.word.score,u=x.showsup,pf=x.peoplefirst;
  const T={ideology:()=>ideo,word:()=>tile('word',x.word,`${w.clear} promise${w.clear===1?'':'s'} decided`),showsup:()=>tile('showsup',u,`${u.parts[0].note||''}${u.basis==='attendance'?' · attendance only':''}`),
    unbought:()=>s.office?tile('unbought',unbought(s),''):tile('unbought',{pct:null,why:'Reading their disclosure…'},'','Loading'),
    aboveboard:()=>tile('aboveboard',x.aboveboard,''),peoplefirst:()=>tile('peoplefirst',pf,pf.v?.n?`${pf.v.nPeople} of ${pf.v.n} actions for working people`:'')};
  const keys=only||['ideology','word','showsup','unbought','aboveboard','peoplefirst'];
  return `<div class="hc-rc hc-six${only?' hc-three':''}">${keys.map(k=>T[k]()).join('\n    ')}</div>`;
}
// The home cards' Net worth, Stocks owned and Stock trades (src/finance.mjs cardWealth, through /api/cards): from their
// newest annual financial disclosure and their trade reports, as the profile reads them. w: undefined while loading,
// null when the refresh is unreachable, else this person's ({} when nothing has been read).
const m1=n=>{if(n==null)return '—';const a=Math.abs(n),sg=n<0?'−':'';return sg+(a>=1e9?`$${(a/1e9).toFixed(1)}B`:a>=1e6?`$${(a/1e6).toFixed(1)}M`:a>=1e3?`$${Math.round(a/1e3)}K`:`$${Math.round(a)}`);};
const worth=(lo,hi)=>hi==null?`Over ${m1(lo)}`:lo===hi?m1(lo):`${m1(lo)} – ${m1(hi)}`;
function wealthTiles(s,w){
  const wait=w===undefined?'Loading…':w===null?'Refresh unavailable':'Not read yet',president=!!s.office,member=!!s.bioguide;
  const nw=w?.netWorth,st=w?.stocks,tr=w?.trades,na=(t,label,sub)=>`<div class="hc-mt"><div class="hc-gl">${label}</div><b class="hc-na">${t}</b><small>${sub}</small></div>`;
  const netWorth=president?na('On profile','Net worth','a president files OGE reports, on the profile')
    :nw?.unreadable?na('Can\'t read','Net worth',`their ${nw.year?esc(nw.year)+' ':''}annual report was filed on paper or can't be read as text`)
    :nw?`<div class="hc-mt"><div class="hc-gl">Net worth</div><b class="hc-range">${worth(nw.low,nw.high)}</b><small>${nw.year?`${esc(nw.year)} annual report`:'latest annual report'}${nw.was?` · was ${worth(nw.was.low,nw.was.high)} in ${esc(nw.was.year)}`:''}</small></div>`
    :na(wait,'Net worth',member?'from their annual financial disclosure':'from their candidate financial report, once read');
  const stocks=president?na('On profile','Stocks owned','from OGE reports, on the profile')
    :st?.blindTrust?`<div class="hc-mt"><div class="hc-gl">Stocks owned</div><b>Blind trust</b><small>a qualified blind trust holds them${st.year?` · ${esc(st.year)} report`:''}</small></div>`
    :st&&st.value!=null?`<div class="hc-mt"><div class="hc-gl">Stocks owned</div><b>${st.atLeast?'At least ':''}${m1(st.value)}</b><small>${st.count?`in ${st.count} compan${st.count===1?'y':'ies'}`:'no individual stocks'}${st.year?` · ${esc(st.year)} annual report`:''}</small></div>`
    :st?na('Can\'t total','Stocks owned',/open-ended/.test(st.why||'')?'a stock on their report has an open-ended value':'their report can\'t be read for this'):na(wait,'Stocks owned',member?'from their annual financial disclosure':'from their candidate financial report, once read');
  const trades=president?na('On profile','Stock trades','from OGE reports, on the profile')
    :!member?na('Not covered','Stock trades','trade reports cover members of Congress')
    // Only a trade service read so far (Eulerpool, Bargo, FMP): its count is not their record, so it isn't shown as one.
    :tr&&!tr.official?na('Not read yet','Stock trades',`from their official trade reports${tr.n?` · ${tr.n.toLocaleString('en-US')} seen by trade services so far`:''}`)
    :tr?`<div class="hc-mt"><div class="hc-gl">Stock trades</div><b>${tr.n.toLocaleString('en-US')}</b><small>this cycle${tr.late?` · ${tr.late} filed late`:tr.n?' · none filed late':''}</small></div>`
    :na(wait,'Stock trades','from their trade reports');
  return `<div class="hc-money hc-wealth">${netWorth}${stocks}${trades}</div>`;
}
// Big Money Independence on a home card: worked out as the profile's Overview works it out (fillProfileTiles), from the
// records /api/cards sends (src/finance.mjs cardBmi), with a basic profile's campaign totals from the refresh as its
// profile builds them (refreshedCamp). c: this person's /api/cards entry, or null when the refresh is unreachable.
function cardUnbought(s,c){
  if(s.office)return unbought(s);
  if(!c)return {pct:null,why:'The update service is offline'};
  const camp=s.basic&&!s.camp?.live?refreshedCamp(s,c.campaign):null,p=camp?{...s,camp}:s,b=c.wealth?.bmi;
  const trades=b?{...b.trades,rows:b.trades.rows.map(([traded,low,high,amount])=>({traded,low,high,amount}))}:null;
  return unbought(p,{...unboughtInputs(p),sizes:b?.sizes||null,snapshot:b?.snapshot||null,trades});
}
async function fillWealth(root=document){
  const els=[...root.querySelectorAll('.hc-live[data-wealth]')];if(!els.length)return;
  const all=await loadCards();
  for(const el of els)if(el.isConnected){
    const s=byId[el.dataset.wealth]||BASIC[el.dataset.wealth];if(!s)continue;
    el.innerHTML=wealthTiles(s,all?(all[s.id]?.wealth||{}):null);
    const t=el.closest('article')?.querySelector('[data-six-tile="unbought"]');if(t)fillSixTile(t,cardUnbought(s,all?(all[s.id]||{}):null));
  }
}

function renderProfile(s,requested='overview',focus){
  if(s.basic&&!s.hydrated){s.hydrated='reading';hydrateBasic(s).then(changed=>{s.hydrated=true;if(changed&&location.hash.startsWith('#'+s.id))route();}).catch(()=>{s.hydrated=true;});}
  const {primary,view}=profileLocation(requested),overview=view==='overview',scoreTab=!!SIX_BY[view];
  app.innerHTML=`${scoreTab?'':profileHeader(s,overview)}${overview?profileReport(s):''}<nav class="tabs${scoreTab?' tabs-top':''}" aria-label="Profile"><div class="wrap" style="padding-inline:0" id="tabs">${TABS.map(([key,label])=>`<button type="button" data-tab="${key}" class="${key===primary?'active':''}" aria-current="${key===primary?'page':'false'}">${label}</button>`).join('')}</div></nav><section class="section" id="pane"${s.basic?' data-basic="1"':''}></section>`;
  $('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)location.hash=`${s.id}-${b.dataset.tab}`;});
  const pane=$('#pane');
  pane.innerHTML='<div id="profile-content"></div>';
  const content=pane.querySelector('#profile-content');
  if(overview)paneOverview(s,content);
  else if(s.basic&&!BASIC_FULL.has(view))paneBasicContent(s,view,content);
  else (PANES[view]||paneOverview)(s,content,focus);
  simplifyDetailSections(content,view);
  paintLean(content);
  mountPacKinds(content);
  flapOn=overview&&flapSeen!==s.id;if(overview)flapSeen=s.id;
  if(flapOn)splitFlap(document.querySelector('.hc-six'),'tile');
  if(flapOn)splitFlap(document.querySelector('.profile-facts:not(.profile-wealth)'),'money');
  if(overview)fillProfileTiles(s);
  bindTips(app.querySelector('.profile-facts')?.parentElement||app);
  if(overview&&!s.office)fillWealthHeader(s);
  if(!overview)content.insertAdjacentHTML('beforeend',evidenceStrip(s));
  bindProfileActions(s,pane);
  if(focus){const target=document.getElementById(focus);if(target){for(let p=target.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;setTimeout(()=>target.scrollIntoView({block:'start'}),50);}}
  $('#tabs .active')?.scrollIntoView({block:'nearest',inline:'center'});
}
// One visible summary per section; detailed evidence remains expandable and deep-linkable.
function simplifyDetailSections(root,view){
  const fold=(node,label)=>{
    if(!node||node.closest('details.data-disclosure'))return;
    const details=document.createElement('details');details.className='data-disclosure';
    const summary=document.createElement('summary');summary.textContent=label;
    node.before(details);details.append(summary,node);
    details.addEventListener('toggle',()=>{if(details.open)resizers.forEach(fn=>fn());});
  };
  if(view==='promises'){
    const legend=root.querySelector('.legendlist');
    if(legend){const next=legend.nextElementSibling;fold(legend,'Verdict labels & counting rules');if(next&&next.querySelector('.pts'))legend.parentElement.append(next);}
  }
  if(view==='ethics'){
    fold(root.querySelector('#eth-indexes'),'Ethics index breakdowns & calculations');
    fold(root.querySelector('#eth-timeline'),'Case timeline');
    fold(root.querySelector('#eth-trades'),'Reviewed stock trades & disclosure analysis');
    fold(root.querySelector('#live-records'),'Personal finances & latest official records');
  }
  if(view==='legislation')fold(root.querySelector('#legislation-record'),'Full voting record, committees & official actions');
  if(view==='finance')fold(root.querySelector('#live-records'),'Latest official filings & source coverage');
}
// ---------- The Senate: every sitting senator, with a full profile (reviewed research) or a basic one ----------
const monthYear=d=>{const m=/^(\d{4})-(\d{2})/.exec(d||'');return m?new Date(+m[1],+m[2]-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'}):'—';};
const fecCycleUrl=(id,cycle)=>`https://www.fec.gov/data/candidate/${id}/?cycle=${cycle}&election_full=true`;
let senQ='',senParty='',senYear='',senSort='state';
function renderSenate(){
  const full=SENATE.filter(x=>byId[x.id]).length,info=window.SENATE_INFO||{};
  const years=[...new Set(SENATE.map(x=>x.nextElection))].sort();
  app.innerHTML=`<section class="section">
    <div class="kicker">${info.congress?info.congress+'th Congress':'U.S. Senate'}</div><h1>The Senate</h1>
    <p class="intro">The ${SENATE.length} sitting senators who didn't lose in 2026. Those who lost the Nov. 3 general election were taken off the site; the winners' profiles show each result.</p>
    ${points([['Full profiles',`${full} senators on the 2026 ballot in the races this site covers: grades, campaign money, outside spending and statement checks.`],
      ['Basic profiles',`The other ${SENATE.length-full}: their place in the Senate, their committees, and the records the daily refresh collects (votes, bills, statements, stock trades and campaign money). Ideology, Effectiveness and Working Families First come from official records alone; Trustworthy, Big Money Independence and Ethics Record wait on reviewed research.`],
      ['Ideology','Voteview DW-NOMINATE, from every roll call they have cast, the same as on the full profiles.'],
      info.source&&['Source',`<a href="${esc(info.source)}" target="_blank" rel="noopener">congress-legislators</a>, checked ${fmtDate(info.checked)}.`]])}
    <div class="toolbar">
      <div class="seg" id="sen-party" role="group" aria-label="Party">${[['','All'],['D','Democrats'],['R','Republicans'],['I','Independents']].map(([k,l])=>`<button data-p="${k}" class="${senParty===k?'active':''}">${l}</button>`).join('')}</div>
      <div class="search"><input id="sen-q" type="search" placeholder="Search by name or state" aria-label="Search senators" value="${esc(senQ)}"></div>
      <label class="small muted">Next election <select id="sen-year" aria-label="Next election"><option value="">Any</option>${years.map(y=>`<option value="${y}" ${String(y)===senYear?'selected':''}>${y}</option>`).join('')}</select></label>
      <label class="small muted">Sort <select id="sen-sort" aria-label="Sort senators">${[['state','State'],['name','Name'],['lib','Most liberal first'],['con','Most conservative first']].map(([k,l])=>`<option value="${k}" ${senSort===k?'selected':''}>${l}</option>`).join('')}</select></label>
    </div>
    <p class="small" id="sen-n" style="margin:10px 0 8px"></p>
    <div class="tablewrap"><table><thead><tr><th>Senator</th><th>State</th><th>Party</th><th>Next election</th><th>Ideology</th><th>Profile</th></tr></thead><tbody id="sen-rows"></tbody></table></div>
  </section>`;
  const score=x=>x.ideo?x.ideo.dim1:null;
  const draw=()=>{
    const q=senQ.toLowerCase();
    const L=SENATE.filter(x=>(!senParty||x.party===senParty)&&(!senYear||String(x.nextElection)===senYear)&&(!q||`${x.name} ${x.stateName} ${x.state}`.toLowerCase().includes(q)));
    const by={state:(a,b)=>a.stateName.localeCompare(b.stateName)||a.short.localeCompare(b.short),name:(a,b)=>a.short.localeCompare(b.short)||a.name.localeCompare(b.name),
      lib:(a,b)=>(score(a)??9)-(score(b)??9),con:(a,b)=>(score(b)??-9)-(score(a)??-9)}[senSort];
    L.sort(by);
    $('#sen-n').innerHTML=`<b class="num">${L.length}</b> of ${SENATE.length} senators`;
    $('#sen-rows').innerHTML=L.map(x=>`<tr><td><a href="#${esc(x.id)}">${esc(x.name)}</a></td><td>${esc(x.stateName)}</td><td><span class="chip ${esc(x.party)}">${partyName(x.party)}</span></td>
      <td>${x.nextElection}${(o=>o?' '+resultChip(o):x.nextElection===2026?' <span class="chip ghost">Not running</span>':'')(senatorOutcome(x))}</td>
      <td>${x.ideo?`<span class="mono">${x.ideo.dim1>0?'+':''}${x.ideo.dim1.toFixed(2)}</span><div class="small muted">${esc(ideoText(x).short)}</div>`:'<span class="small muted">No score yet</span>'}</td>
      <td>${byId[x.id]?'<span class="chip good">Full</span>':'<span class="chip ghost">Basic</span>'}</td></tr>`).join('')||'<tr><td colspan="6">No senators match.</td></tr>';
  };
  $('#sen-party').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;senParty=b.dataset.p;$('#sen-party .active').classList.remove('active');b.classList.add('active');draw();});
  $('#sen-q').addEventListener('input',e=>{senQ=e.target.value;draw();});
  $('#sen-year').addEventListener('change',e=>{senYear=e.target.value;draw();});
  $('#sen-sort').addEventListener('change',e=>{senSort=e.target.value;draw();});
  draw();
}
// ---------- Career Totals: each sitting member's career money from one tracker, ranked in dollar clubs (public/career.js) ----------
// The Trackers page's four views (since Dec. 3, 2026; the top menu's Super PACs tab became Trackers, and every old link
// still works): About (#trackers-about, where the menu opens), Midterm results (#superpacs), Money Taken (#trackers-<key>),
// Career Totals (#career).
const trackerViews=v=>`<nav class="seg tr-page-tabs tr-views" aria-label="Trackers">${[['trackers-about','About'],['superpacs','Midterm results'],['trackers','Money Taken'],['career','Career Totals']].map(([k,l])=>`<a href="#${k}"${k===v?' class="active" aria-current="page"':''}>${l}</a>`).join('')}</nav>`;
let tierCh='H',tierParty='',tierStatus='';const tierOpen=new Set();
// No Status menu since Nov. 19, 2026: the members who lost in 2026 were taken off the site (data/removed.json).
const TIER_STATUS=[['','All','Every sitting member']];
const tierMembers=c=>c==='S'?SENATE:HOUSE.filter(x=>!x.delegate);
const CAREER_CACHE=new Map();
function careerOf(key,c,p=periodNow()){const k=`${key}:${c}:${p}`;if(!CAREER_CACHE.has(k))CAREER_CACHE.set(k,chamberCareer(histOf(p),key,tierMembers(c)));return CAREER_CACHE.get(k);}
// The Pro-Israel Lobby's career waits for AIPAC's passed-on gifts in every cycle since 2022, which are most of its money,
// and for the named donors' checks (the page says so).
const donorsDone=key=>(TRACKER[key]?.donors||[]).every(d=>(window.TRACKER_HISTORY?.donorKeys||[]).includes(d.key));
const careerStale=key=>!!window.TRACKER_HISTORY?.trackers&&bulkUnread(window.TRACKER_HISTORY,key);
const careerDone=key=>!careerStale(key)&&(key!=='aipac'||(routedStatus(window.TRACKER_HISTORY).missing.length===0&&routedStatus(window.TRACKER_HISTORY).read.length>0&&donorsDone(key)));
// A sitting member's career row for a tracker: {row, chamber, of (members ranked)}, or null.
function memberCareer(s,key){
  if(!window.TRACKER_HISTORY?.trackers||!careerDone(key))return null;
  const c=SENATE.some(x=>x.id===s.id)?'S':HOUSE.some(x=>x.id===s.id&&!x.delegate)?'H':null;if(!c)return null;
  const T=careerOf(key,c,'career'),row=T.byId[s.id];return row?{row,chamber:c,of:T.read}:null;
}
const tierWho=m=>byId[m.id]||BASIC[m.id]||m;
const CLUB_SHOWN={club:24,half:24,six:24,mid:12,low:12,under:12,none:9};
const cycleSpan=c=>`${c-1}–${String(c).slice(2)}`;
function renderCareer(key){
  const h=window.TRACKER_HISTORY,head=`<section class="section" id="career"><div class="kicker">Trackers</div>${trackerViews('career')}`;
  if(!h?.trackers||!h.cycles){app.innerHTML=`${head}<h1>Career Totals</h1><div class="note">The career totals (npm run corporate:pacs) aren't on file yet, so the ranking can't be drawn.</div></section>`;return;}
  const t=TRACKER[key]||TRACKERS.find(x=>careerDone(x.key))||TRACKERS[0],rs=routedStatus(h);
  const pick=`<div class="hdd tr-pick" data-k="t"><button type="button" class="hdd-b" aria-haspopup="listbox" aria-expanded="false"><span aria-hidden="true">${t.emoji}</span> ${esc(t.name)} <span class="hdd-car" aria-hidden="true">▾</span></button>
    <div class="hdd-menu" role="listbox" aria-label="Tracker" hidden>${TRACKERS.map((x,i)=>(x.cause&&!TRACKERS[i-1]?.cause?'<div class="hdd-group" role="presentation">Cause groups</div>':'')+`<button type="button" role="option" class="hdd-opt" data-v="${x.key}" aria-selected="${x.key===t.key}"><span class="hdd-ck" aria-hidden="true">${x.key===t.key?'✓':''}</span><span><span aria-hidden="true">${x.emoji}</span> ${esc(x.name)}</span><span class="hdd-n">${careerStale(x.key)?'not read yet':`${careerOf(x.key,tierCh).took} took some`}</span></button>`).join('')}</div></div>`;
  const waitingFor=[rs.missing.length||!rs.read.length?`AIPAC's passed-on gifts ${rs.read.length?`for ${rs.missing.map(cycleSpan).join(' and ')}`:''}`.trim():'',donorsDone(t.key)?'':`the named donors' own checks (${(t.donors||[]).filter(d=>!(h.donorKeys||[]).includes(d.key)).length} of ${(t.donors||[]).length})`].filter(Boolean);
  const aipacNote=t.key==='aipac'&&!careerDone('aipac')?`<div class="note small" style="margin:0 0 12px"><b>Not read yet: ${esc(waitingFor.join(', and '))}</b> (npm run corporate:pacs reads them, with the FEC key), so these totals ${rs.read.length?`count AIPAC's passed-on gifts for ${rs.read.map(cycleSpan).join(' and ')} only, and otherwise`:'count only'} the PACs' own checks, which the law caps at a few thousand dollars an election. Most of AIPAC's money arrives as those gifts, so the ranks and clubs will change, and the profiles' tags wait for them.</div>`:'';
  // (a cause group's heading is neutral, like its gray marks)
  app.innerHTML=`${head}<h1 class="ti-h">${t.cause?'Career totals from':'How highly bought &amp; paid for by'} ${pick}${periodNow()==='career'?'':` <span class="ti-per">${esc(PERIODS.find(x=>x[0]===periodNow())[1])}</span>`}</h1>
    <div class="ti-ctl" id="ti-ctl"></div>${aipacNote}
    <p class="ti-note" id="ti-note"></p><div id="ti-scale"></div><div id="ti-body"></div><p class="small muted" id="ti-foot"></p></section>`;
  const host=$('#career');
  if(careerStale(t.key)){
    $('#ti-body').innerHTML=`<div class="note">Career totals for ${esc(t.name)} come with the next <code>npm run corporate:pacs</code>.${['pharma','insurers'].includes(t.key)?' Big Pharma and Health Insurers + PBMs were one tracker until November 18, 2026, and the file on hand still adds the two together.':t.cause?' The cause groups were added on November 28, 2026, after the file on hand was built.':''}</div>`;
    bindDropdowns(host,(k,v)=>{if(k==='t'&&v!==t.key){tierOpen.clear();location.hash=`career-${v}`;}});return;
  }
  const draw=()=>{
    const T=careerOf(t.key,tierCh),CH=tierCh==='S'?'senator':'House member',CHS=tierCh==='S'?'senators':'House members';
    const colorRange=amountRange(T.rows.map(r=>r.total));
    const keep=r=>(!tierParty||r.m.party===tierParty)&&(!tierStatus||statusOf(tierWho(r.m)).has(tierStatus));
    const cnt=(p,st)=>T.rows.filter(r=>(!p||r.m.party===p)&&(!st||statusOf(tierWho(r.m)).has(st))).length;
    $('#ti-ctl').innerHTML=`<div class="seg ti-ch" role="group" aria-label="Chamber">${[['H','House'],['S','Senate']].map(([c,l])=>`<button type="button" data-ch="${c}" class="${c===tierCh?'active':''}" aria-pressed="${c===tierCh}">${l} <span class="seg-n">${careerOf(t.key,c).read}</span></button>`).join('')}</div>
      ${periodSwitch('data-ti-period','ti-periodseg')}
      ${ddMenus([['p','Party',tierParty,[['','All parties'],['D','Democrats'],['R','Republicans'],['I','Independents']].map(([k,l])=>[k,l,'',cnt(k,tierStatus)])]])}`;
    const aip=t.key==='aipac';
    $('#ti-note').innerHTML=`Every dollar each ${CH}'s campaigns have taken from ${esc(t.name)}, across ${PERIOD_WORDS[periodNow()]}, ranked. ${periodNow()!=='career'?`Counted the same way as the career total (checks, passed-on gifts, ads for and against), from the last ${splitCycles(h,periodNow()).length===1?'cycle':'three cycles'} the file keeps (${splitCycles(h,periodNow()).map(cycleSpan).join(', ')}). `:''}${aip?`That's the pro-Israel PACs' checks since ${h.cycles[0]-1} (AIPAC's, NORPAC, JACPAC, the RJC's and the rest of its list), under every candidate ID they've used, plus checks from the Adelsons and AIPAC's 20 biggest super PAC donors and the gifts AIPAC bundled since 2022. Not J Street.`:`${periodNow()==='career'?`The FEC's files go back to ${h.cycles[0]-1}, and every`:'Every'} candidate ID they've used counts, so a senator's House races count too.`} Super PAC money isn't counted, since campaigns never touch it. FEC data${h.through?` through ${esc(fmtDate(h.through))}`:''}; filters narrow the list, and ranks stay among all ${T.read} ${CHS}. <b>Taking money isn't proof a vote was bought.</b>`;
    const short=n=>n>=1e6?`$${(n/1e6).toFixed(2)}M`:n>=1e3?`$${Math.round(n/1e3)}K`:`$${Math.round(n)}`;
    $('#ti-scale').innerHTML=colorRange?`<div class="cc-scale" role="img" aria-label="Continuous amount scale from ${short(colorRange.max)} in dark reddish brown to ${short(colorRange.min)} in pink"><span>Dark reddish brown · ${short(colorRange.max)}</span><i aria-hidden="true"></i><span>Pink · ${short(colorRange.min)}</span></div>`:'';
    const row=(r,k)=>{const s=tierWho(r.m),years=r.first?(r.first===r.last?cycleSpan(r.first):`${r.first-1}–${r.last}`):'';
      const how=r.total>0?(aip?`PACs ${short(r.pac)}${r.routed>0?` + gifts passed on ${short(r.routed)}`:''}${r.donors>0?` + named donors ${short(r.donors)}`:''}`:`${years} · ${r.pacs} of its PAC${r.pacs===1?'':'s'}`):'';
      const colorStyle=r.total>0&&colorRange?` style="--cc-amount-color:${amountColor(r.total,colorRange)};--cc-amount-ink:${amountInk(r.total,colorRange)}"`:'';
      return `<a class="cc-row ${k}" href="#${esc(r.m.id)}-unbought"${colorStyle}>${r.total>0?`<span class="cc-rk num">${r.rank}</span>`:''}<span class="ti-ph">${portrait(s)}</span>
        <span class="cc-nm"><b>${esc(r.m.name)}</b><small>${esc(r.m.party)} · ${esc(r.m.seat||r.m.state)}${how?` · ${esc(how)}`:''}</small></span>
        <span class="cc-amt num" title="${esc(fmtFull(r.total))}">${k==='club'||k==='half'?short(r.total):fmtFull(r.total)}</span></a>`;};
    const bandLabel=k=>k==='none'&&periodNow()!=='career'?'None in this period':CLUB_LABEL[k],bandRange=k=>k==='none'&&periodNow()!=='career'?'$0':CLUB_RANGE[k];
    $('#ti-body').innerHTML=CLUB_KEYS.map(k=>{
      const list=T.clubs[k].filter(keep),open=tierOpen.has(k),show=open?list:list.slice(0,CLUB_SHOWN[k]);
      const more=list.length>CLUB_SHOWN[k]?`<button type="button" class="ti-more" data-tier="${k}" aria-expanded="${open}">${open?'Show fewer':`Show all ${list.length} →`}</button>`:'';
      return `<section class="cc-band ${k}" aria-label="${bandLabel(k)}"><header><b>${bandLabel(k)}</b><span>${bandRange(k)}</span><em>${list.length} ${list.length===1?CH:CHS}</em></header>
        <div class="cc-list${k==='club'||k==='half'?' big':''}">${show.map(r=>row(r,k)).join('')||'<p class="small muted" style="margin:4px">Nobody here.</p>'}${more}</div></section>`;}).join('');
    $('#ti-foot').textContent=`${T.notRead.length?`Not read in the FEC's bulk files yet: ${T.notRead.map(m=>m.name).join(', ')}. `:''}${periodNow()==='career'?`A career that began before ${h.cycles[0]-1} is counted from ${h.cycles[0]-1} on.`:`The Career total button counts every cycle since ${h.cycles[0]-1}.`}`;
  };
  draw();
  bindDropdowns(host,(k,v)=>{if(k==='t'){if(v!==t.key){tierOpen.clear();location.hash=`career-${v}`;}return;}if(k==='p')tierParty=v;else tierStatus=v;draw();});
  host.addEventListener('click',e=>{
    const pr=e.target.closest('[data-ti-period]');if(pr&&pr.dataset.tiPeriod!==moneyPeriod){moneyPeriod=pr.dataset.tiPeriod;tierOpen.clear();renderCareer(t.key);return;}
    const ch=e.target.closest('[data-ch]');if(ch&&ch.dataset.ch!==tierCh){tierCh=ch.dataset.ch;tierOpen.clear();draw();return;}
    const m=e.target.closest('.ti-more');if(m){const k=m.dataset.tier;tierOpen.has(k)?tierOpen.delete(k):tierOpen.add(k);draw();}});
}
// A profile's career tag opens Career Totals on its chamber.
document.addEventListener('click',e=>{const a=e.target.closest('a.ti-tag');if(a?.dataset.ch)tierCh=a.dataset.ch;});
// ---------- Trackers' About: what each tracker follows (public/tracker-about.js) ----------
// The counts beside each tracker: sitting members who took some this cycle (the seating charts' rule, from the FEC bulk
// files), and members with a check in their career (Career Totals). Either is null while the files on hand can't answer.
let aboutSel=null;
function trackerAboutCounts(){
  // (sitting members only: the bulk file also keeps others it has read)
  const sitting=new Set([...SENATE,...HOUSE.filter(x=>!x.delegate)].map(x=>x.id));
  const cp=window.CORP_PACS,ids=cp?.people?Object.keys(cp.people).filter(id=>sitting.has(id)):[],counts={};
  for(const t of TRACKERS){
    const took=cp?.trackers&&!bulkUnread(cp,t.key)?ids.filter(id=>seatStatus({id},t.key)==='took').length:null;
    const career=window.TRACKER_HISTORY?.trackers&&careerDone(t.key)?careerOf(t.key,'H').took+careerOf(t.key,'S').took:null;
    counts[t.key]={took,read:ids.length,career};
  }
  return counts;
}
function renderTrackerAbout(){
  const counts=trackerAboutCounts(),h=window.TRACKER_HISTORY;
  const meta={read:Object.values(counts)[0]?.read||0,through:window.CORP_PACS?.through?fmtDate(window.CORP_PACS.through):'',careerFrom:h?.cycles?.length?`${h.cycles[0]-1}–${String(h.cycles[0]).slice(2)}`:''};
  app.innerHTML=`<section class="section" id="trackers-about"><div class="kicker">Trackers</div>${trackerViews('trackers-about')}<h1>Who we're tracking</h1>${trackerAboutHTML(TRACKERS,counts,aboutSel,meta)}</section>`;
  const host=$('#trackers-about');
  host.addEventListener('click',e=>{
    const b=e.target.closest('[data-ab]');if(!b)return;
    aboutSel=b.dataset.ab;$('#ta-panel').innerHTML=aboutPanel(TRACKER[aboutSel],counts[aboutSel]);
    host.querySelectorAll('.ta-tab').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.ab===aboutSel)));
    if(b.classList.contains('ta-go'))$('#ta-each').scrollIntoView({behavior:'smooth',block:'start'});
  });
}
// ---------- Trackers: every reviewed profile ranked by money from each lobby (public/trackers.js) ----------
function renderTrackers(key){
  const t=TRACKER[key]||TRACKERS[0];
  const routedNow=s=>Object.fromEntries(Object.entries(DATA.bundled?.people?.[s.id]||{}).map(([g,v])=>[g,Number(v.routed)||0]));
  const directNow=s=>Object.fromEntries(Object.entries(DATA.bundled?.people?.[s.id]||{}).map(([g,v])=>[g,Number(v.direct)||0]));
  const rows=ALL.filter(s=>s.fecCand).map(s=>({s,x:trackerMoney(t,{pacLines:s.pac?researchPacLines(DATA,s):null,routed:routedNow(s),routedKnown:earmarksSearched(s),direct:directNow(s),donors:namedDonorsOf(s,[curCycle(s)])})}));
  const dCol=!!t.donors?.length;
  const took=rows.filter(r=>r.x.status==='took').sort((a,b)=>b.x.total-a.x.total||a.s.name.localeCompare(b.s.name)),none=rows.filter(r=>r.x.status==='none'),waiting=rows.filter(r=>r.x.status==='waiting');
  const sum=took.reduce((n,r)=>n+r.x.total,0),routedRead=t.routed.length>0;
  const who=s=>`<a href="#${esc(s.id)}-unbought">${esc(s.name)}</a> <span class="chip ${esc(s.party)}">${esc(s.party)} · ${esc(s.chamber==='H'?s.district||s.state:s.state)}</span>${s.pac?.window?`<div class="small muted">PAC lines read: ${esc(s.pac.window)}</div>`:''}`;
  app.innerHTML=`<section class="section"><div class="kicker">Trackers</div>${trackerViews('trackers')}<h1>Who took the money</h1>
    <p class="intro">What each campaign took this cycle from ${LOBBY_COUNT} lobbies${CAUSES.length?` and ${CAUSE_COUNT} cause groups`:''}: PAC checks, plus donor gifts the lobby bundled and passed on. Super PAC spending is on each profile instead. Shown, never graded.</p>
    <nav class="seg tr-tabs tr-page-tabs" aria-label="Trackers">${TRACKERS.map((x,i)=>(x.cause&&!TRACKERS[i-1]?.cause?'<span class="tr-group-label">Cause groups</span>':'')+`<a href="#trackers-${x.key}" class="${x.key===t.key?'active':''}"${x.key===t.key?' aria-current="page"':''}>${esc(x.name)}</a>`).join('')}</nav>
    <p class="small" style="margin:12px 0 4px">${esc(t.about)}</p>
    <p class="tr-sum"><b class="num">${took.length}</b> of ${rows.length} profiled campaigns took money from ${esc(t.name)} this cycle, <b class="num">${fmtFull(sum)}</b> in all.</p>
    ${took.length?`<div class="tablewrap"><table class="tr-rank"><thead><tr><th>#</th><th>Campaign</th><th class="r">PAC checks</th><th class="r">Gifts routed</th>${dCol?'<th class="r">Named donors</th>':''}<th class="r">Total</th></tr></thead><tbody>${took.map((r,i)=>`<tr><td class="num">${i+1}</td><td>${who(r.s)}</td><td class="r num">${r.x.pac?fmtFull(r.x.pac)+(r.x.pacs.some(p=>!p.cid)?'<sup>*</sup>':''):'—'}</td><td class="r num">${routedRead?(r.x.routed?fmtFull(r.x.routed):'—'):'<span class="muted small">Not updated yet</span>'}</td>${dCol?`<td class="r num">${r.x.donors?fmtFull(r.x.donors):'—'}</td>`:''}<td class="r num"><b>${fmtFull(r.x.total)}</b></td></tr>`).join('')}</tbody></table></div>`:''}
    ${none.length?`<details class="st-more"><summary>${t.cause?'○':'✓'} Took none: ${none.length} campaign${none.length===1?'':'s'}</summary><div class="st-more-b small">${none.sort((a,b)=>a.s.name.localeCompare(b.s.name)).map(r=>`<a href="#${esc(r.s.id)}-unbought">${esc(r.s.name)}</a>`).join(', ')}</div></details>`:''}
    ${took.some(r=>r.x.pacs.some(p=>!p.cid))?`<p class="small muted">* Includes lines the campaign's report lists under the name of one of ${esc(pacsOf(t))} with no FEC committee ID${t.routed.length?`, which may be gifts ${esc(routedBy(t))} passed on rather than a PAC's own checks`:''}.</p>`:''}
    ${routedRead?'':`<p class="small muted">Gifts routed: not updated yet. Gifts ${esc(ofTracker(t))} collect and pass on to campaigns (including their lobbyists' bundling) aren't read yet, so the column is blank for now and the totals are PAC checks only.</p>`}
    ${waiting.length?`<p class="small muted">Not read yet for ${waiting.length}: ${waiting.map(r=>esc(r.s.name)).join(', ')}.</p>`:''}
    <p class="small muted">From the FEC: the PAC lines in each reviewed profile's reports (the dates are under their name)${t.groupPacs?`, ${esc(Object.keys(t.groupPacs).map(g=>g.toUpperCase()).join(', '))}'s own PAC checks for the whole cycle from its reports,`:''}${t.routed.length?' the gifts routed to them':''}${dCol?`, and the ${t.donors.length} named donors' own checks this cycle (sitting members only, from the FEC's itemized gifts)`:''}. Each person's Big Money Independence tab adds the refresh's whole-cycle PAC list, so its amount can be larger. Senators and House members with basic profiles show theirs on their own Big Money Independence tab once the refresh has read them.</p></section>`;
}
// ---------- The trackers' super PACs in each election (approved 2026-11-26) ----------
// One card a tracker for the election picked (every House and Senate election, 2018 on; the presidential race is never counted): what its own super PACs spent for and against House and Senate candidates
// (primaries and generals), with bars of the part that went to candidates who won and who lost, on one scale for every
// card; on the right, the share of the candidates they backed who won, with an arrow against the election before; under
// Open, each of its super PACs. A tracker without a super PAC of its own says where its money shows instead.
// public/midterm-trackers.json (npm run superpacs:midterms).
let mtYear=null,mtSort='az',mtCache=null;
const loadMidterms=()=>mtCache||(mtCache=fetch('/midterm-trackers.json').then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(!d)mtCache=null;return d;}));
// The card's three lists, each behind its own button, side by side (since Dec. 3, 2026, approved from the mockup): the
// candidates its super PACs backed and those they opposed, with a check by each who won, and its super PACs.
// x.backed / x.opposed: [[name, profile, party, seat, dollars, elections, won]] (scripts/build-midterm-trackers.mjs).
const MT_SHOW=8;
function mtSeat(seat){const m=/^([HS])-([A-Z]{2})(?:-(\d+))?$/.exec(seat||'');return !m?'':m[1]==='S'?`${m[2]} Senate`:`${m[2]}-${m[3]==='00'?'AL':String(Number(m[3]))}`;}
function mtCands(list,kind,funded){
  const won=list.filter(c=>c[6]===1).length,open=list.filter(c=>c[6]==null).length,done=list.length-open;
  const stage=s=>!s?'':s.length>1?'Primary and general':s==='P'?'Primary':'General';
  const mark=c=>c[6]===1?'<span class="mt-res won" title="Won" aria-label="Won">✓</span>':c[6]==null?'<span class="mt-res open" title="Not called yet" aria-label="Not called yet">…</span>':'<span class="mt-res lost" title="Lost" aria-label="Lost"></span>';
  const row=(c,i)=>`<li class="mt-cand${i>=MT_SHOW?' mt-extra':''}"${i>=MT_SHOW?' hidden':''}>${mark(c)}<span class="mt-cn">${c[1]?`<a href="#${esc(c[1])}">${esc(c[0])}</a>`:esc(c[0])}<small>${esc([c[2],mtSeat(c[3]),stage(c[5])].filter(Boolean).join(' · '))}</small></span><span class="mt-ca ${kind==='backed'?'mt-for':'mt-against'}">${kind==='backed'?'+':'−'}${shortMoney(c[4])}</span></li>`;
  return `<p class="mt-psum"><b>${won} of ${done}</b> ${kind==='backed'?(funded?'those super PACs':'they')+' backed won':(funded?'those super PACs':'they')+' opposed won anyway'}${open?`, ${open} not called yet`:''}. <span class="muted">${funded?'Its share of the spending, l':'L'}argest first; ✓ won.</span></p>
    <ol class="mt-cands">${list.map(row).join('')}</ol>${list.length>MT_SHOW?`<button type="button" class="mt-all" data-all>Show all ${list.length}</button>`:''}`;
}
function mtOpens(x,pacs,funded){
  const b=x.backed,o=x.opposed,n=(x.pacs||[]).length,none='<p class="small muted">The list of candidates comes with the next full read of the FEC\'s files (npm run superpacs:midterms).</p>';
  const btn=(k,label,count,ico)=>`<button type="button" class="mt-open" data-panel="${k}" aria-expanded="false"><span class="mt-oi ${k}" aria-hidden="true">${ico}</span>${label}${count!=null?` <b>${count}</b>`:''}<span class="mt-chev" aria-hidden="true"></span></button>`;
  const panel=(k,list,empty)=>`<div class="mt-panel" data-panel="${k}" hidden>${!list?none:list.length?mtCands(list,k,funded):`<p class="small muted">${empty}</p>`}</div>`;
  return `<div class="mt-opens" role="group" aria-label="Open a list">${btn('backed','Backed',b?.length??null,'✓')}${btn('opposed','Opposed',o?.length??null,'✕')}${btn('pacs',funded?'Super PACs funded':'Super PACs',n,'$')}</div>
    ${panel('backed',b,'They backed no candidate.')}${panel('opposed',o,'They opposed no candidate.')}<div class="mt-panel mt-more" data-panel="pacs" hidden>${pacs}</div>`;
}
function midtermCardsHTML(d,year,list=TRACKERS){
  const y=Number(year),Y=d.years[y]?.trackers||{},prev=prevElection(d,y),P=prev?d.years[prev]?.trackers||{}:null;
  const most=Math.max(1,...Object.values(Y).flatMap(x=>[x.for||0,x.against||0]));
  const pct=(v,t)=>t?Math.round(100*v/t)+'%':'—',cut=shortMoney(FUNDED_CUTOFF);
  const pacName=p=>SUPER_PAC_NAMES[p.id]||spName(p.id,p.name);
  const bar=(side,tot,won,lost)=>{const unk=Math.max(0,tot-won-lost);
    const seg=(cls,v,what)=>v>0?`<i class="mt-seg ${cls}" style="width:${100*v/tot}%" data-tip="${esc(`${side}, ${what}: ${shortMoney(v)} (${pct(v,tot)})`)}"></i>`:'';
    return `<span class="mt-track">${tot>0?`<span class="mt-bar" style="width:${Math.max(1.5,100*tot/most)}%">${seg('won',won,'candidate won')}${seg('lost',lost,'candidate lost')}${seg('open',unk,'result not known yet')}</span>`:''}</span>`;};
  // In the order picked (A to Z unless the reader picks another): the same in every election, so a tracker's card stays
  // in its place when the year changes.
  const order=orderTrackers(list,Y,P,mtSort);
  return order.map(t=>{
    const x=Y[t.key],funded=!t.superPacs.length;
    const head=`<h3><span aria-hidden="true">${t.emoji}</span> ${esc(t.name)}</h3><span class="mt-kind">${funded?'Super PACs it funds':'Its own super PACs'}</span>`;
    if(!hadMoney(x))return `<article class="mt-card empty">${head}<p class="mt-why">${funded?`Its companies, their PACs and its trade groups gave nothing to a super PAC that spent in the ${y} elections.`:`Its super PACs didn't spend in the ${y} elections.`}</p></article>`;
    const w=winShare(x),vs=versus(w,P?winShare(P[t.key]):null,prev,hadMoney(P?.[t.key]));
    // The arrow, greener or redder the more the share moved, with the points under it (approved 2026-11-26).
    const arrow=vs?.dir==='up'||vs?.dir==='down'?`<span class="mt-trend" style="--mt-trend:${trendColor(vs.delta)}" role="img" aria-label="${vs.dir} ${Math.abs(vs.delta)} points from ${prev}"><span class="mt-arrow" aria-hidden="true">${vs.dir==='up'?'▲':'▼'}</span><small aria-hidden="true">${trendPoints(vs.delta)}</small></span>`:'';
    const backers=funded?'those super PACs':'they';
    const right=!w?`<div class="mt-pct none">—</div><div class="mt-cap">${funded?`No super PAC it gave ${cut} or more backed a candidate`:'Backed no candidate'}</div>`
      :w.few?`<div class="mt-pct none">—</div><div class="mt-cap">Too few candidates to say: ${backers} backed ${w.n}</div>`
      :`<div class="mt-pct">${w.pct}%${arrow}</div><div class="mt-cap">of the ${w.n} candidate${w.n===1?'':'s'} ${backers} backed won${w.open?` (${w.open} not called yet)`:''}</div>`;
    const who=funded?`<p class="mt-gave">Gave <b>${shortMoney(x.gave)}</b> to super PACs; ${x.funded} got ${cut} or more</p><p class="mt-sharecap">Its share of their spending</p>`
      :`<p class="mt-who">${x.pacs.length===1?orgTip(pacName(x.pacs[0]),'spender'):esc(`${x.pacs.length} super PACs`)}</p>`;
    const list=funded?`<h4>Super PACs it funded</h4><ol class="mt-funded">${x.pacs.map((p,i)=>`<li><span class="mt-rk">${i+1}</span><span class="mt-nm">${orgTip(pacName(p),'spender')}<small>${p.share}% of its money</small></span>
        <span class="mt-c">${shortMoney(p.gave)}<small>it gave</small></span><span class="mt-c mt-for">${p.for?'+'+shortMoney(p.for):'—'}<small>its share for</small></span><span class="mt-c mt-against">${p.against?'−'+shortMoney(p.against):'—'}<small>its share against</small></span>
        <span class="mt-c">${p.supported.n?`${p.supported.won} of ${p.supported.n-p.supported.open}`:'—'}<small>backed won</small></span></li>`).join('')}</ol>`
      :`<h4>Biggest spenders</h4><ol>${x.pacs.map((p,i)=>`<li><span class="mt-rk">${i+1}</span><span class="mt-nm">${orgTip(pacName(p),'spender')}</span>
        <span class="mt-c mt-for">${p.for?'+'+shortMoney(p.for):'—'}<small>supporting</small></span><span class="mt-c mt-against">${p.against?'−'+shortMoney(p.against):'—'}<small>opposing</small></span>
        <span class="mt-c">${p.supported.n?`${p.supported.won} of ${p.supported.n-p.supported.open}`:'—'}<small>backed won</small></span></li>`).join('')}</ol>`;
    return `<article class="mt-card"><div class="mt-top"><div class="mt-l">${head}${who}
        <div class="mt-money"><div class="mt-line"><span class="mt-amt"><span class="mt-for">+${shortMoney(x.for)}</span> supporting</span>${bar('Supporting',x.for,x.forWon,x.forLost)}</div>
          <div class="mt-line"><span class="mt-amt"><span class="mt-against">−${shortMoney(x.against)}</span> opposing</span>${bar('Opposing',x.against,x.againstWon,x.againstLost)}</div></div>
        ${funded&&x.employees>0?`<p class="mt-emp">People who work for its companies gave ${shortMoney(x.employees)} more on their own, not counted.</p>`:''}</div>
      <div class="mt-r">${right}${vs?.text?`<div class="mt-cmp">${vs.text}</div>`:''}</div></div>
      ${mtOpens(x,list,funded)}</article>`;}).join('');
}
async function renderMidtermTrackers(){
  const el=$('#sp-midterms');if(!el)return;
  const d=await loadMidterms();if(!el.isConnected)return;
  const years=electionYears(d);
  if(!years.length){el.innerHTML='';return;}
  if(!years.includes(mtYear))mtYear=years[0];
  const Y=d.years[mtYear],prev=prevElection(d,mtYear);
  el.innerHTML=`<section class="mt-sec" aria-labelledby="mt-h">
    <div class="mt-head"><div><h2 id="mt-h">How the trackers' super PACs did in ${mtYear}</h2><p class="small muted">What each spent, and how many of its candidates won.</p></div>
      <div class="mt-ctl">${years.length>1?`<div class="seg mt-years" role="group" aria-label="Election">${[...years].reverse().map(y=>`<button type="button" data-y="${y}" class="${y===mtYear?'active':''}" aria-pressed="${y===mtYear}">${y}</button>`).join('')}</div>`:''}
        <label class="small muted mt-sort">Sort <select id="mt-sort" aria-label="Sort the trackers">${SORTS.map(([k,l])=>`<option value="${k}" ${mtSort===k?'selected':''}>${l}</option>`).join('')}</select></label></div></div>
    <div class="mt-legend" aria-hidden="true"><span><i class="mt-sw won"></i>Candidate won</span><span><i class="mt-sw lost"></i>Candidate lost</span></div>
    <div class="mt-grid">${midtermCardsHTML(d,mtYear,LOBBIES)}</div>
    ${CAUSES.length?`<h3 class="mt-group">Cause groups</h3><p class="small muted">Union, environmental and peace groups' own super PACs, on the same scale as the lobbies' above.</p><div class="mt-grid">${midtermCardsHTML(d,mtYear,CAUSES)}</div>`:''}
    <p class="small muted mt-note"><b>Own super PACs:</b> run by the tracker itself. <b>Super PACs it funds:</b> for the five lobbies with none of their own, the super PACs their companies and trade groups gave to, counted by the lobby's share of each one's money; its win rate uses only those it gave ${shortMoney(FUNDED_CUTOFF)} or more. Employees' own gifts are shown, not counted. Money hidden behind nonprofits can't be traced, so these are floors. House and Senate races, primaries included${Y.through?`, through ${fmtDate(Y.through)}`:''}; each candidate counts once, and a primary loss is a loss. Winners from ${Y.results==='fec'?'the FEC\'s official results':Y.results==='legislators'?'who took office the next January':'the site\'s race calls'}.${prev?` Arrow compares with ${prev}.`:''}</p>
  </section>`;
  el.querySelectorAll('.mt-years button').forEach(b=>b.addEventListener('click',()=>{mtYear=Number(b.dataset.y);renderMidtermTrackers();}));
  // One list open at a time on a card; the same button closes it.
  el.querySelectorAll('.mt-card').forEach(card=>card.addEventListener('click',e=>{
    const b=e.target.closest('.mt-open');
    if(b){const k=b.dataset.panel,open=b.getAttribute('aria-expanded')!=='true';
      card.querySelectorAll('.mt-open').forEach(x=>x.setAttribute('aria-expanded',String(open&&x===b)));
      card.querySelectorAll('.mt-panel').forEach(p=>{p.hidden=!(open&&p.dataset.panel===k);});return;}
    const all=e.target.closest('[data-all]');if(all){all.closest('.mt-panel').querySelectorAll('.mt-extra').forEach(li=>{li.hidden=false;});all.remove();}
  }));
  el.querySelector('#mt-sort')?.addEventListener('change',e=>{mtSort=e.target.value;renderMidtermTrackers().then(()=>el.querySelector('#mt-sort')?.focus());});
  bindTips(el);
}
// ---------- Super PACs: every super PAC's spending this cycle (refresh "super-pacs", public/super-pacs.js) ----------
let spQ='',spSort='total';
// A candidate's profile on this site, from their FEC candidate ID.
const PROFILE_BY_FEC=(()=>{const m=new Map();for(const s of [...ALL,...BASIC_LIST])if(s.fecCand&&!m.has(s.fecCand))m.set(s.fecCand,s.id);return m;})();
const officeOfCand=id=>({H:'House',S:'Senate',P:'President'})[String(id||'')[0]]||'';
async function renderSuperPacs(){
  app.innerHTML=`<section class="section"><div class="kicker">Trackers</div>${trackerViews('superpacs')}<h1>Super PACs</h1>
    <p class="intro">Every super PAC spending for or against a federal candidate this cycle, straight from the FEC.</p><div id="sp-midterms"></div><div id="sp-body"><p class="small muted">Loading…</p></div></section>`;
  renderMidtermTrackers();
  let d=null;try{const r=await fetch('/api/superpacs',{cache:'no-store'});d=r.ok?await r.json():null;}catch{}
  if(location.hash.slice(1).split('-')[0]!=='superpacs')return;
  const body=$('#sp-body');
  if(!d){body.innerHTML='<div class="note">The update service is offline, so the super PAC records can\'t be loaded right now.</div>';return;}
  if(!d.superPacs){body.innerHTML='<div class="note"><b>Waiting for the FEC refresh.</b> The "Super PACs" check reads this cycle\'s spending; it shows on the API updates page while it runs.</div>';return;}
  const cy=Number(d.cycle)||2026;
  body.innerHTML=`${points([['This cycle',`${d.count.toLocaleString('en-US')} super PACs spent <b class="num">${fmtFull(d.total)}</b>: <b class="num">${fmtFull(d.for)}</b> for candidates, <b class="num">${fmtFull(d.against)}</b> against.`],
      ['What counts','Ads, mail and canvassing a super PAC pays for itself. None of it goes to a campaign.'],
      ['Who funds them','The largest donors to the 50 biggest. Companies and groups are named; people are added up, never named.'],
      d.others?.count&&['Other spenders',`${d.others.count.toLocaleString('en-US')} more committees (parties, regular PACs) spent ${fmtFull(d.others.total)}. Not super PACs, so not listed.`],
      ['Source',`The FEC, checked ${fmtDate(String(d.checkedAt||'').slice(0,10))}. <a href="https://www.fec.gov/data/independent-expenditures/?cycle=${cy}" target="_blank" rel="noopener">FEC independent expenditures ↗</a>`]].filter(Boolean))}
    <div class="toolbar">
      <div class="search"><input id="sp-q" type="search" placeholder="Search by super PAC or candidate" aria-label="Search super PACs" value="${esc(spQ)}"></div>
      <label class="small muted">Sort <select id="sp-sort" aria-label="Sort super PACs">${[['total','Most spent'],['for','Most supporting'],['against','Most opposing'],['name','Name']].map(([k,l])=>`<option value="${k}" ${spSort===k?'selected':''}>${l}</option>`).join('')}</select></label>
    </div>
    <p class="small" id="sp-n" style="margin:10px 0 8px"></p><div id="sp-list" class="sp-list"></div>`;
  // The FEC writes names "LAST, FIRST": shown as the profile's name when there is one, else "First Last".
  const nameOf=(c,id)=>{const p=id&&(byId[id]||BASIC[id]);if(p)return p.name;const m=String(c.name||'').match(/^([^,]+),\s*(.+)$/);
    const t=w=>w.toLowerCase().replace(/(^|[\s'-])([a-z])/g,(x,a,b)=>a+b.toUpperCase());return m?t(`${m[2]} ${m[1]}`).replace(/\b(Mr|Mrs|Ms|Dr|Hon)\.?\s+/g,''):c.name||c.cand;};
  const cand=c=>{const id=PROFILE_BY_FEC.get(c.cand),n=nameOf(c,id);return `${id?`<a href="#${esc(id)}">${esc(n)}</a>`:`<a href="https://www.fec.gov/data/candidate/${esc(c.cand)}/?cycle=${cy}" target="_blank" rel="noopener">${esc(n)}</a>`} <span class="muted small">${esc(officeOfCand(c.cand))}${String(c.cand).length>=4&&officeOfCand(c.cand)!=='President'?' · '+esc(String(c.cand).slice(2,4)):''}</span>`;};
  const row=(o,i)=>`<details class="sp-row"><summary><span class="sp-rank num">${i+1}</span><span class="sp-name"><b>${esc(o.name)}</b><span class="small muted">${esc(TYPE_LABEL_SP[o.type]||'Super PAC')} · ${o.cands.length} candidate${o.cands.length===1?'':'s'}</span></span><span class="num sp-total">${fmtFull(o.total)}</span><span class="small sp-split"><span class="st-pos">+${shortMoney(o.for)}</span> <span class="st-neg">−${shortMoney(o.against)}</span></span></summary>
    <div class="sp-body">${stTable(['Candidate','Supporting','Opposing'],o.cands.map(c=>[cand(c),c.for?`<span class="st-pos">+${fmtFull(c.for)}</span>`:'—',c.against?`<span class="st-neg">−${fmtFull(c.against)}</span>`:'—']),'',[1,2])}
      ${o.donors?`<div class="st-check"><h4>Largest gifts this cycle</h4>${o.donors.orgs.length?`<ul class="st-ind-execs">${o.donors.orgs.map(g=>`<li><span>${esc(g.name)}${npChip(npOf(window.NONPROFITS,{name:g.name}))}</span><span class="num">${fmtFull(g.amount)}</span></li>`).join('')}</ul>`:'<p class="small">No gifts from companies, unions or other groups among its largest.</p>'}
        <p class="small">${o.donors.indiv.n?`People: <b class="num">${fmtFull(o.donors.indiv.total)}</b> from ${o.donors.indiv.n} of its largest gifts, not named.`:'No gifts from people among its largest.'}</p>
        <p class="small muted">From its ${o.donors.read} largest receipts on file this cycle.</p></div>`:''}
      <p class="small"><a href="https://www.fec.gov/data/committee/${esc(o.id)}/?cycle=${cy}" target="_blank" rel="noopener">FEC committee page ↗</a></p></div></details>`;
  const draw=()=>{
    const q=spQ.trim().toLowerCase();
    const L=d.superPacs.filter(o=>!q||o.name.toLowerCase().includes(q)||o.cands.some(c=>String(c.name||'').toLowerCase().includes(q)));
    const by={total:(a,b)=>b.total-a.total,for:(a,b)=>b.for-a.for,against:(a,b)=>b.against-a.against,name:(a,b)=>a.name.localeCompare(b.name)}[spSort];
    L.sort(by);
    $('#sp-n').innerHTML=`<b class="num">${L.length}</b> of ${d.superPacs.length} super PACs${d.count>d.superPacs.length?` (the ${d.superPacs.length} that spent the most, of ${d.count})`:''}`;
    $('#sp-list').innerHTML=L.map(row).join('')||'<p class="muted">No super PAC matches that search.</p>';bindTips($('#sp-list'));
  };
  $('#sp-q').addEventListener('input',e=>{spQ=e.target.value;draw();});
  $('#sp-sort').addEventListener('change',e=>{spSort=e.target.value;draw();});
  draw();
}
const TYPE_LABEL_SP={O:'Super PAC',V:'Hybrid PAC',W:'Hybrid PAC'};
// ---------- The House: every member, with a full profile (reviewed research) or a basic one ----------
let houseQ='',houseParty='',houseSort='state';
// The House members-elect: everyone the November 3, 2026 election sent to the House who isn't a member now, by state and
// district, with a full profile (a winner of a race this site covers) or a basic one (public/members-elect.json).
function electList(){
  const full=CANDS.filter(c=>c.chamber==='H'&&personResult(c)?.o==='won').map(c=>({s:c,seat:String(c.district||'').replace(/-0(\d)$/,'-$1'),how:termNow(c),full:true}));
  const basic=ELECT.filter(x=>BASIC[x.id]).map(x=>({s:BASIC[x.id],seat:x.seat,how:x.how,full:false}));
  return [...full,...basic].sort((a,b)=>String(a.s.stateName).localeCompare(String(b.s.stateName))||String(a.seat).localeCompare(String(b.seat),undefined,{numeric:true}));
}
function electBlock(){
  const L=electList();if(!L.length)return '';
  const flips=ELECT_RACES.filter(r=>{const w=r.nominees.find(n=>nomineeKey(n)===r.result.winner);return w?.id&&BASIC[w.id]&&seatChange(r,w.party)?.flip;}).length;
  return `<details class="elect-list" open><summary><h2 style="display:inline">Members-elect (${L.length})</h2></summary>
    <p class="small muted" style="max-width:80ch">Everyone the November 3, 2026 election sent to the House who isn't a member now. They take office January 3, 2027. ${L.filter(x=>x.full).length} won races this site covers and have full profiles; the other ${L.filter(x=>!x.full).length} have basic profiles, not reviewed yet: who they are, the race and their campaign money${flips?`, ${flips} of them in seats that flipped`:''}. Races not called yet aren't listed. ${window.ELECT_INFO?`From <a href="${esc(window.ELECT_INFO.source.list)}" target="_blank" rel="noopener">Wikipedia's list of new members</a>, the news reports it cites, and the FEC's bulk files, read ${fmtDate(window.ELECT_INFO.built)}.`:''}</p>
    <div class="tablewrap"><table><thead><tr><th>Member-elect</th><th>Seat</th><th>Party</th><th>How they won</th><th>Profile</th></tr></thead><tbody>${L.map(x=>`<tr><td><a href="#${esc(x.s.id)}">${esc(x.s.name)}</a></td><td>${esc(x.seat)}<div class="small muted">${esc(x.s.stateName||'')}</div></td><td><span class="chip ${esc(x.s.party)}">${esc(x.s.party)}</span></td><td class="small">${esc(x.how||'')}</td><td>${x.full?'<span class="chip good">Full</span>':'<span class="chip ghost">Basic</span>'}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function renderHouse(){
  const full=HOUSE.filter(x=>byId[x.id]).length,info=window.HOUSE_INFO||{},dels=HOUSE.filter(x=>x.delegate).length;
  app.innerHTML=`<section class="section">
    <div class="kicker">${info.congress?info.congress+'th Congress':'U.S. House'}</div><h1>The House</h1>
    <p class="intro">The ${HOUSE.length-dels} members of the House who didn't lose in 2026${dels?`, and its ${dels} non-voting delegates`:''}. Those who lost the Nov. 3 general election were taken off the site; their races show the result, and the winners are here as members-elect.</p>
    ${points([['Full profiles',`${full} members in the races this site covers: every score, campaign money, outside spending and statement checks.`],
      ['Basic profiles',`The other ${HOUSE.length-full}: their seat, their committees, and the records the refresh collects for them (their bills, their stock trades and annual disclosures, and their campaign money). Ideology, Effectiveness and Working Families First come from official records alone; Trustworthy, Big Money Independence and Ethics Record wait on reviewed research.`],
      ['Ideology','Voteview DW-NOMINATE, from every roll call they have cast, the same as on the full profiles.'],
      ['New Congress','The list follows the House as it is now. When the new Congress is sworn in on January 3, 2027, running npm run house:build swaps the departing members for the new ones.'],
      info.source&&['Source',`<a href="${esc(info.source)}" target="_blank" rel="noopener">congress-legislators</a>, checked ${fmtDate(info.checked)}.`]])}
    ${electBlock()}
    <h2 style="margin-top:22px">Members now</h2>
    <div class="toolbar">
      <div class="seg" id="house-party" role="group" aria-label="Party">${[['','All'],['D','Democrats'],['R','Republicans'],['I','Independents']].map(([k,l])=>`<button data-p="${k}" class="${houseParty===k?'active':''}">${l}</button>`).join('')}</div>
      <div class="search"><input id="house-q" type="search" placeholder="Search by name, state or district" aria-label="Search House members" value="${esc(houseQ)}"></div>
      <label class="small muted">Sort <select id="house-sort" aria-label="Sort House members">${[['state','State and district'],['name','Name'],['lib','Most liberal first'],['con','Most conservative first']].map(([k,l])=>`<option value="${k}" ${houseSort===k?'selected':''}>${l}</option>`).join('')}</select></label>
    </div>
    <p class="small" id="house-n" style="margin:10px 0 8px"></p>
    <div class="tablewrap"><table><thead><tr><th>Member</th><th>Seat</th><th>Party</th><th>Ideology</th><th>Profile</th></tr></thead><tbody id="house-rows"></tbody></table></div>
  </section>`;
  const score=x=>x.ideo?x.ideo.dim1:null;
  const draw=()=>{
    const q=houseQ.toLowerCase();
    const L=HOUSE.filter(x=>(!houseParty||x.party===houseParty)&&(!q||`${x.name} ${x.stateName} ${x.state} ${x.seat} ${x.state}${x.district}`.toLowerCase().includes(q)));
    const by={state:(a,b)=>a.stateName.localeCompare(b.stateName)||a.district-b.district,name:(a,b)=>a.short.localeCompare(b.short)||a.name.localeCompare(b.name),
      lib:(a,b)=>(score(a)??9)-(score(b)??9),con:(a,b)=>(score(b)??-9)-(score(a)??-9)}[houseSort];
    L.sort(by);
    $('#house-n').innerHTML=`<b class="num">${L.length}</b> of ${HOUSE.length} members`;
    $('#house-rows').innerHTML=L.map(x=>`<tr><td><a href="#${esc(x.id)}">${esc(x.name)}</a></td><td>${esc(x.seat)}${x.delegate?' <span class="chip ghost">Delegate</span>':''}<div class="small muted">${esc(x.stateName)}</div></td><td><span class="chip ${esc(x.party)}">${partyName(x.party)}</span></td>
      <td>${x.ideo?`<span class="mono">${x.ideo.dim1>0?'+':''}${x.ideo.dim1.toFixed(2)}</span><div class="small muted">${esc(ideoText(x).short)}</div>`:'<span class="small muted">No score yet</span>'}</td>
      <td>${byId[x.id]?'<span class="chip good">Full</span>':'<span class="chip ghost">Basic</span>'}</td></tr>`).join('')||'<tr><td colspan="5">No members match.</td></tr>';
  };
  $('#house-party').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;houseParty=b.dataset.p;$('#house-party .active').classList.remove('active');b.classList.add('active');draw();});
  $('#house-q').addEventListener('input',e=>{houseQ=e.target.value;draw();});
  $('#house-sort').addEventListener('change',e=>{houseSort=e.target.value;draw();});
  draw();
}
// Basic profiles: senators without reviewed research. They use the same header, tabs and cards as the full profiles;
// every grade stays "Not graded" until the research is reviewed, and each tab shows the records the daily refresh
// collects. Election boxes say whether the seat is on the 2026 ballot.
// A senator's 2026 race: the results-only race they ran in, or, for a seat up in 2026, the state's Senate race.
function seatRace(s){
  // A House member with a basic profile: a covered race they ran in, if any (their seat is up every two years).
  if(s.chamber==='H')return DATA.liteRaces.find(r=>r.chamber==='H'&&r.nominees.some(n=>nomineeKey(n)===s.id))||ELECT_RACES.find(r=>r.nominees.some(n=>nomineeKey(n)===s.id))||null;
  const ran=DATA.liteRaces.find(r=>r.chamber==='S'&&r.nominees.some(n=>nomineeKey(n)===s.id));if(ran)return ran;
  if(s.nextElection!==2026)return null;
  return DATA.races.find(r=>r.chamber==='S'&&r.state===s.state)||DATA.liteRaces.find(r=>r.chamber==='S'&&r.state===s.state)||null;
}
const offBallot=s=>s.nextElection!==2026&&!seatRace(s);
// A senator's own November 3 outcome (won, lost, not called yet), or null when they weren't on the ballot.
function senatorOutcome(x){
  const r=byId[x.id]?raceOf(byId[x.id]):seatRace(x);if(!r)return null;
  return (r.keys||r.nominees.map(nomineeKey)).includes(x.id)?outcomeOf(r,x.id):null;
}
// The election box: their own result if they ran, else who won the seat they're leaving.
function ballotLine(s){
  if(s.chamber==='H'&&!seatRace(s))return s.delegate?'Delegate seat on the November 3, 2026 ballot · race not covered here':'Seat on the November 3, 2026 ballot · race not covered here';
  if(offBallot(s))return 'Not running for election in 2026';
  const r=seatRace(s);if(!r)return 'Seat up in 2026 · race not covered here';
  const res=raceResult(r),w=res&&res.winner,ran=(r.keys||r.nominees.map(nomineeKey)).includes(s.id);
  const name=w&&(byId[w]?.name||r.nominees?.find(n=>nomineeKey(n)===w)?.name);
  if(ran){const o=outcomeOf(r,s.id);
    return o==='won'?(s.elect?'Elected November 3, 2026; takes office January 3, 2027':res.special?'Won the November 3, 2026 special election':'Re-elected November 3, 2026'):o==='lost'?`Lost to ${name} on November 3, 2026`:'On the November 3, 2026 ballot · not called yet';}
  return res?.decided?`Not running in 2026 · ${name} won the seat`:'Not running in 2026 · the race for the seat is not called yet';
}
const BASIC_GRADE={match:'No reviewed record of their votes and statements on the site\'s issues yet.',prom:'No statements checked against the record yet.',
  eth:'No cases reviewed yet. Leads from official records are on the Integrity tab.',pvp:'No scored votes or sponsorships reviewed yet.'};
// A basic profile's tiles: Ideology, Effectiveness and Working Families First from official records alone (their positions on the coded
// roll calls, their attendance and bills); Trustworthy, Big Money Independence and Ethics Record wait on reviewed research.
function basicReport(s,links){return sixTiles(s,links);}
// Campaign and outside-money totals for everyone, loaded once (/api/cards) and reused by the cards and profiles.
let cardsData=null,cardsTime=0;
function loadCards(){if(!cardsData||Date.now()-cardsTime>60000){cardsTime=Date.now();cardsData=fetch('/api/cards',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>d?.people||null).catch(()=>null);}return cardsData;}
// c: this person's totals, undefined while loading, or null when the refresh is unreachable.
function basicMoney(s,c,{mini:withMini=true}={}){
  const wait=c===undefined?'Loading…':c===null?'Refresh unavailable':'Waiting for the FEC refresh',k=c?.campaign,o=c?.outside;
  const camp=k&&k.receipts!=null?`<b>${fmt$(k.receipts)}</b><span>Campaign funds raised</span><small>${shortPer(k.end)}</small>`:`<b class="hc-na">${wait}</b><span>Campaign funds raised</span><small>${s.fecCand?'from the daily FEC refresh':'no FEC candidate ID listed'}</small>`;
  const out=offBallot(s)?`<b class="hc-na">Not running for election in 2026</b><span>Outside money</span><small>no 2026 race</small>`
    :o?`<b class="hc-two"><i class="sw" style="background:var(--s3)"></i>${fmt$(o.support)} <em>for</em><br><i class="sw" style="background:var(--s2)"></i>${fmt$(o.oppose)} <em>against</em></b><span>Outside money</span><small>${shortPer(o.through)}</small>`
    :`<b class="hc-na">${wait}</b><span>Outside money</span><small>from the daily FEC refresh</small>`;
  const mini=!withMini?'':`<div class="hc-mini"><div class="hc-mh"><span>Outside money by month</span><span></span></div><p class="small muted" style="margin:4px 0 0">${offBallot(s)?`Not running for election in 2026. ${esc(s.short)}'s seat is next on the ballot in ${s.nextElection}.`:'Seat up in 2026, in a race this site doesn\'t cover in depth. Outside spending shows on the profile once refreshed.'}</p></div>`;
  return `<div class="hc-money"><div class="hc-mt">${camp}</div><div class="hc-mt">${out}</div></div>${mini}`;
}
function basicCard(s){
  return `<article class="card sen-card hc" tabindex="0" data-id="${s.id}" data-party="${esc(s.party)}" role="link" aria-label="Open profile of ${esc(s.name)}">
    <div class="hc-top">${portrait(s)}<div class="hc-who">
      <div class="row" style="gap:5px"><span class="chip ${s.party}">${s.party} · ${esc(s.chamber==='H'?s.seat:s.state)}</span>${s.elect?`<span class="chip ch elect">${electLabel('H')}</span>${(r=>r?`<span title="${esc(r.text)}">${resultChip(r.o)}</span>`:'')(personResult(s))}`:`<span class="chip ch">${s.chamber==='H'?'House':'Senate'}</span>`}</div>
      <div class="name">${esc(s.name)}</div><div class="hc-sub">${esc(s.elect?[s.how||'Elected Nov. 3, 2026',`takes office ${fmtDate(s.takesOffice||'2027-01-03')}`].join(' · '):`In the ${s.chamber==='H'?'House':'Senate'} since ${String(s.since).slice(0,4)} · ${electionNote(s)||`Next election ${s.nextElection}`}`)}</div></div></div>
    <div class="hc-ideo">${esc(s.ideo?ideoText(s).short:'No voting score yet')}</div>
    ${hcHead('$','mi','Dark Money Affiliated Scores','Three A–F grades on money and influence')}
    ${sixTiles(s,false,MONEY_SCORES)}
    ${hcHead('✓','rc','Other Scores','The Ideology lean and two A–F grades from the voting record and promises')}
    ${sixTiles(s,false,OTHER_SCORES)}
    ${hcHead('◆','wl','Wealth','What their own disclosures show they own and trade')}
    <div class="hc-live" data-wealth="${s.id}">${wealthTiles(s,undefined)}</div>
    <div class="hc-ft"><span>${esc(ballotLine(s))}</span><span class="hc-vs">Basic profile →</span></div>
  </article>`;
}
async function fillBasic(root=document){
  const els=[...root.querySelectorAll('.hc-live[data-basic]')];if(!els.length)return;
  const all=await loadCards();
  for(const el of els)if(el.isConnected){const s=BASIC[el.dataset.basic];el.innerHTML=basicMoney(s,all?(all[s.id]||{}):null,{mini:el.dataset.mini!=='0'});}
}
// The records each tab adds from the daily refresh (public/live.js), the same groups the full profiles' tabs show.
const BASIC_LIVE={promises:['crec-day','hearings','statements','factcheck','news'],
  ethics:['netWorth','trades','legal'],pvp:['donorOrgs'],finance:['campaign','campaign-history','donor-sizes','pac','outside','donorOrgs','outside-groups']};
const BASIC_INTRO='These update on their own from official sources. Nothing here has been reviewed yet, so none of it counts toward a grade.';
function renderBasic(s,tab,focus){renderProfile(s,tab,focus);}
// The score tabs a basic profile shows in the full design: all of them, filled from the official records it has.
const BASIC_FULL=new Set(Object.keys(SIX_BY));
function paneBasicContent(s,view,pane){
  // The score tabs map onto the official-record views a basic profile has.
  view=({ideology:'legislation',word:'promises',showsup:'legislation',unbought:'finance',aboveboard:'ethics',peoplefirst:'pvp'})[view]||view;
  const person={id:s.id,name:s.name,chamber:s.chamber||'S',bioguide:s.bioguide};
  const head=(title,key)=>gradeHead(title,null,BASIC_GRADE[key],gradeRule(key));
  if(view==='integrity'){
    pane.innerHTML=`<h2>Integrity <span class="integrity-pill">Provisional</span></h2><div class="note"><b>Not graded.</b> This profile has no reviewed Honesty, Personal Finances, Fundraising, Showing Up or Conflicts of Interest components, and no sourced Legal Trouble coverage review. Missing current imports are not treated as zero activity or a clean score.</div><p class="small">Official records remain available below for review. IntegrityIndex.us inspired the provisional method; this profile does not yet meet its evidence requirements.</p><section id="integrity-live-records"></section><p class="small"><a href="#method-integrity">Formula, source credit and coverage rules</a> · <a href="#${s.id}-legislation">Legislation and votes</a></p>`;
    window.RecordLive.profile(person,pane.querySelector('#integrity-live-records'),['netWorth','trades','legal','statements','votes']);
  }else if(view==='legislation'){
    pane.innerHTML=`<h2>Legislative Activity</h2><p class="intro">Bills, votes and committee records. Research has not been reviewed for this basic profile.</p><div id="legislation-lists"></div>${committeeBlock(s)}<section id="live-records"></section>`;
    mountLegislation(pane.querySelector('#legislation-lists'),{person:s,data:DATA,recordLive:window.RecordLive});
    window.RecordLive.profile(person,pane.querySelector('#live-records'),['crs','stateBills','committees','votes'],{intro:BASIC_INTRO});
  }else if(view==='match'){
    pane.innerHTML=`${head('Your match','match')}<p class="intro">No reviewed issue evidence yet. <a href="#${s.id}-legislation">Open bills and votes</a>.</p>${s.ideo?ideoBlock(s,'ideo-b'):'<p class="note">No comparable career ideology score is available.</p>'}`;
    if(s.ideo)mountIdeo('ideo-b',s);
  }else if(['promises','ethics','pvp'].includes(view)){
    const [title,key]=({promises:['Trustworthy','prom'],ethics:['Ethics Record','eth'],pvp:['Working Families First','pvp']})[view];
    pane.innerHTML=`${head(title,key)}<section id="live-records"></section>`;
    window.RecordLive.profile(person,pane.querySelector('#live-records'),BASIC_LIVE[view],{intro:BASIC_INTRO});
  }else if(view==='sources')pane.innerHTML=`<h2>Sources & coverage</h2><p>No reviewed research yet. Official records are under Legislative Activity and Accountability.</p><a href="#method-sources">Source guide</a>`;
  else{
    const parts=view==='connections'?['donorOrgs','outside-groups']:view==='history'?['campaign-history','donor-sizes']:['campaign','pac','outside'];
    pane.innerHTML=`<h2>${view==='connections'?'Funder connections':view==='history'?'History & source records':'Campaign funding'}</h2><p class="intro">${view==='finance'?esc(ballotLine(s))+'. ':''}Available official snapshots, separate from reviewed research.</p><section id="live-records"></section>`;
    window.RecordLive.profile(person,pane.querySelector('#live-records'),parts,{intro:BASIC_INTRO});
  }
  bindTips(pane);
}
function tiles(items){return `<div class="tiles">${items.map(t=>`<div class="tile"><div class="l">${t[0]}</div><div class="v">${t[1]}</div><div class="d">${t[2]||''}</div></div>`).join('')}</div>`}
const statedVotes=s=>CH[icH(s)].votes.filter(v=>s.id in v.pos&&!/not in office/i.test(v.pos[s.id])).length;

// ---------- overview: five quick visuals and a short ethics list ----------
const ovPct=(v,t)=>{const p=v/t*100;return p<0.5?'<1%':Math.round(p)+'%'};
function ovCard(kicker,title,sub,body,foot,cls){
  return `<section class="chart ov-card ${cls||''}"><div class="kicker">${kicker}</div><h3>${title}</h3><p class="sub">${sub}</p>${body}${foot?`<p class="ov-foot small muted">${foot}</p>`:''}</section>`;
}
// 1. where the campaign's money comes from: one bar, parts of FEC total receipts (none counted twice)
function ovMoney(s,here,wide=true){
  const c=s.camp, T='Where the campaign’s money comes from';
  if(c.missing)return ovCard('Campaign money',T,'Share of campaign funds raised, by source',`<div class="note"><b>No FEC financial report yet.</b> ${esc(c.note)}</div>`,`<a href="${fecCandUrl(s.fecCand)}" target="_blank" rel="noopener">FEC candidate page ↗</a>`,wide?'ov-wide':'');
  const split=c.itemized!=null&&c.unitemized!=null;
  const defs=[
    ...(split?[['Small donors','gifts of $200 or less','--s1',c.unitemized],['Larger individual donors','gifts over $200','--s2',c.itemized]]:[['Individual donors','size split not available','--s1',c.indiv]]),
    ['PACs','political action committees','--s3',c.pac],
    ['Party committees','','--s4',c.party],
    ['Candidate’s own money and loans','','--s5',c.self],
    ['Joint fundraising and other','transfers and other receipts','--muted',(c.transfers||0)+Math.max(0,c.other||0)],
  ];
  const segs=defs.map(([l,d,col,v])=>({l,d,col,v:Math.max(0,v||0)})).filter(x=>x.v>0);
  const tot=segs.reduce((a,x)=>a+x.v,0)||1;
  const top=segs.slice().sort((a,b)=>b.v-a.v)[0];
  const rows=[...(split?[['Individuals, $200 or less',c.unitemized],['Individuals, over $200',c.itemized]]:[['Individuals',c.indiv]]),['PACs and other committees',c.pac],['Joint fundraising transfers',c.transfers],['Party committees',c.party],['Candidate’s own loans and contributions',c.self],['Other receipts',c.other==null?null:Math.max(0,c.other)]].filter(r=>r[1]!=null);
  const body=`<div class="big" style="font-size:1.15rem">Largest source: ${esc(top.l.toLowerCase())}, ${ovPct(top.v,tot)}</div>
    <div class="ov-stack" role="group" aria-label="Campaign funds raised, by source">${segs.map(x=>`<i style="flex:${x.v};background:var(${x.col})" data-tip="${esc(x.l)}: ${fmtFull(x.v)} (${ovPct(x.v,tot)})"></i>`).join('')}</div>
    <ul class="ov-legend">${segs.map(x=>`<li><i style="background:var(${x.col})"></i><span>${esc(x.l)}${x.d?`<small class="muted">${esc(x.d)}</small>`:''}</span><b>${ovPct(x.v,tot)}</b><span class="v">${fmt$(x.v)}</span></li>`).join('')}</ul>
    <details class="tv"><summary>Show as a table</summary><div class="tablewrap"><table><thead><tr><th>Source</th><th class="r">Amount</th><th class="r">Share</th></tr></thead><tbody>${rows.map(([l,v])=>`<tr><td>${esc(l)}</td><td class="r">${fmtFull(v)}</td><td class="r">${v>0?ovPct(v,c.receipts):'0%'}</td></tr>`).join('')}</tbody></table></div></details>`;
  return ovCard('Campaign money',T,`Share of the ${fmtFull(c.receipts)} the campaign raised, ${period(c.start,c.end)}`,body+`<div class="ov-sizes" data-sizes="${esc(s.id)}" hidden></div>`,`FEC two-year committee summary · <a href="${esc(c.src)}" target="_blank" rel="noopener">source ↗</a>${here?'':` · <a href="#${s.id}-finance">Money &amp; Influence details →</a>`}`,wide?'ov-wide':'');
}
// The money card's second bar: individual donors' money by gift size, from the daily FEC refresh (public/donor-sizes.js).
// Left out when the update service is offline; says so while the first refresh is still to come.
async function fillSizes(root){
  for(const el of root.querySelectorAll('.ov-sizes[data-sizes]')){
    const s=byId[el.dataset.sizes];if(!s)continue;
    let x;try{x=await window.RecordLive.section(s.id,'donor-sizes');}catch{continue;}
    if(!el.isConnected)continue;el.hidden=false;
    const head=`<h4 class="ov-subhead">Individual donors, by gift size</h4>`;
    const parts=x?sizeParts(x):[];
    if(!parts.length){el.innerHTML=`${head}<p class="small muted" style="margin:4px 0 0">${x?'No gifts from individuals reported for this cycle yet.':'Appears after the FEC gift-size refresh runs.'}</p>`;continue;}
    const share=k=>sizeShare(x.brackets[k].total,x.total);
    el.innerHTML=`${head}<p class="small muted" style="margin:2px 0 0">Share of the ${fmtFull(x.total)} individuals gave${x.start?`, ${period(x.start,x.end)}`:''}. Each gift counts by its own amount, so "$200 and under" also holds smaller gifts from donors who gave more in all, and can be larger than "Small donors" above. <a href="${esc(x.source)}" target="_blank" rel="noopener">FEC ↗</a></p>
      <div class="big" style="font-size:1rem;margin-top:6px">Of individuals' money: $200 and under ${share(0)} · $2,000 and over ${share(4)}</div>
      <div class="ov-stack" role="group" aria-label="Individual donors' money by gift size">${parts.map(p=>`<i style="flex:${p.total};background:var(--${p.key})" data-tip="${esc(p.label)}: ${fmtFull(p.total)} (${sizeShare(p.total,x.total)})"></i>`).join('')}</div>
      <ul class="ov-legend">${parts.map(p=>`<li><i style="background:var(--${p.key})"></i><span>${esc(p.label)}</span><b>${sizeShare(p.total,x.total)}</b><span class="v">${fmt$(p.total)}</span></li>`).join('')}</ul>
      <details class="tv"><summary>Show gift sizes as a table</summary><div class="tablewrap"><table><thead><tr><th>Gift size</th><th class="r">Amount</th><th class="r">Share</th></tr></thead><tbody>${parts.map(p=>`<tr><td>${esc(p.label)}</td><td class="r">${fmtFull(p.total)}</td><td class="r">${sizeShare(p.total,x.total)}</td></tr>`).join('')}</tbody></table></div></details>`;
    bindTips(el);
  }
}
// 2. outside money for and against: two bars on one scale, top groups named under each
function ovOutside(s,here,wide=false){
  const o=s.out, f=o.for.total, a=o.against.total, T='Outside money for and against';
  const sub=`Spending by outside groups, ${period(o.start,o.end)}`;
  const foot=`<b>Not campaign money:</b> outside groups spend this on their own, and it is never added to the campaign's total.${o.multi?'':` <b>"For":</b> spending that supports ${esc(s.short)} or attacks their opponent.`} ${here?'Every group and filing is listed below.':`<a href="#${s.id}-finance">Every group and filing →</a>`}`;
  if(!(f>0)&&!(a>0))return ovCard('Outside money',T,sub,`<div class="note">No outside spending for or against ${esc(s.short)} was reported through ${fmtDate(o.end)}.</div>`,foot,wide?'ov-wide':'');
  const max=Math.max(f,a,1);
  const col=(label,amt,list,cls)=>`<div class="ov-col"><div class="ov-amt">${fmt$(amt)}</div>
    <div class="ov-plot">${amt>0?`<i class="${cls}" style="height:${Math.max(2,amt/max*100).toFixed(1)}%" data-tip="${esc(label)}: ${fmtFull(amt)}"></i>`:''}</div>
    <div class="ov-collab">${esc(label)}</div>
    ${list.length?`<ul class="ov-top">${list.map(x=>`<li><span>${orgName(x.name,x.about)}<small class="muted">${CLS1[x.cls]||''}</small></span><b>${fmt$(x.amt)}</b></li>`).join('')}</ul>`:'<p class="small muted" style="margin:6px 0 0">No groups reported</p>'}</div>`;
  const body=`<div class="ov-pair">${col(forLabel(s),f,topSpenders(s,'for',3),'for')}${col(agLabel(s),a,topSpenders(s,'against',3),'ag')}</div>${o.incomplete.length?`<p class="small" style="margin:10px 0 0">${flag('Incomplete data',o.incomplete.join(' '))}</p>`:''}`;
  return ovCard('Outside money',T,sub,body,foot,wide?'ov-wide':'');
}
// 3. issue by issue against the viewer's own choices; no evidence is left blank, never scored as a mismatch
function ovAlign(s){
  const r=scoreFor(s), T='How they compare with your choices';
  if(!r.nChosen)return ovCard('Your positions',T,'Question by question, never a single score',`<p class="small" style="margin:0 0 6px">Answer any of the ${QISS.length} questions in My alignment to see where ${esc(s.short)}'s record matches you.</p>${points([['On record',esc(evidenceMix(s))]],'small')}<a class="cta" href="#align" style="margin-top:10px">Choose my positions</a>`,'');
  const kind=x=>x.status==='none'?'none':x.agree>=0.8?'match':x.agree<=0.2?'differ':'mixed';
  const SYM={match:'✓',differ:'✕',mixed:'◐',none:''};
  const rows=r.rows.map(x=>({x,k:kind(x)}));
  const n=k=>rows.filter(y=>y.k===k).length;
  const txt=({x,k})=>k==='none'?'Not on record':k==='match'?`Matches you (${esc(x.word)})`:k==='differ'?`Doesn’t match (${esc(x.word)})`:`Mixed: ${esc(x.word)}`;
  const body=`<div class="row" style="margin-bottom:6px"><span class="chip good">✓ ${n('match')} match</span><span class="chip crit">✕ ${n('differ')} differ</span>${n('mixed')?`<span class="chip warn">◐ ${n('mixed')} mixed</span>`:''}<span class="chip ghost">${n('none')} not on record</span></div>
    <ul class="ov-iss">${rows.map(y=>`<li class="${y.k}"><span class="ov-mk ${y.k}" aria-hidden="true">${SYM[y.k]}</span><span>${issIcon(y.x.q.cat)}${esc(y.x.q.q)}</span><span class="r">${txt(y)}</span></li>`).join('')}</ul>`;
  return ovCard('Your positions',T,`Your ${r.nChosen} answered question${r.nChosen===1?'':'s'}. A question not on their record is left blank, not counted as a mismatch.`,body,`Not a rating of the candidate. <a href="#${s.id}-match">Evidence for every question →</a>`);
}
// ---------- key-vote ideology: bills marked liberal or conservative, scored from how each person voted ----------
const kvCache=new Map();
const kvScore=s=>{if(!kvCache.has(s.id))kvCache.set(s.id,keyVoteScore(keyVoteRows(CH[icH(s)].votes,s.id,ISSBY)));return kvCache.get(s.id)};
function kvTotals(C){
  let lib=0,con=0;
  CH[C].votes.forEach(v=>{const l=leanOfVote(v,ISSBY);if(l==='liberal')lib++;else if(l==='conservative')con++;});
  return {lib,con,n:lib+con};
}
const kvSide=side=>`<span class="chip ${side==='liberal'?'D':'R'}">Voted ${side==='liberal'?'Liberal':'Conservative'} Side</span>`;
// A Yea/Nay row's mark, for the vote lists: what a Yea means, or that the bill is not marked and why.
function leanTag(v){
  const l=leanOfVote(v,ISSBY);
  return l?`<span class="chip ${l==='liberal'?'D':'R'}" title="This bill is marked ${l}: a Yea takes the ${l} side and a Nay takes the other.">A Yea is the ${l} side</span>`:`<span class="chip ghost" title="${esc(whyNotMarked(v,ISSBY))}">Not marked liberal or conservative</span>`;
}
// A person's vote on a bill, always plain black text; the side taken is shown separately in the "Side taken" chip.
function voteText(v,pos){
  const l=v?leanOfVote(v,ISSBY):null, side=l?sideTaken(l,pos):null;
  const tip=side?`${pos}: voted the ${side} side on a bill marked ${l}`:l?`${pos}: no side taken`:`${pos}: bill not marked liberal or conservative`;
  return `<span class="vt" title="${esc(tip)}">${esc(pos)}</span>`;
}
const vtLegend=()=>points([['Reading a vote',"A yes vote takes the bill's marked side, liberal or conservative. A no vote takes the other side."],['Side taken','The column that says which side each vote was on.'],['Unmarked bills','Bills not marked liberal or conservative have no side.']],'small vtkey');
function kvBlock(s,id,full){
  const kv=kvScore(s), C=icH(s), tot=kvTotals(C), noun=CH[C].noun, T='Key votes marked liberal or conservative';
  const head=`<div class="kicker">${T}</div>`;
  if(!CH[C].votes.length)return `${head}<p class="small" style="margin:6px 0 0;color:var(--ink-2)">${esc(s.short)} casts no roll-call votes in this office, so there is no key-vote position.</p>`;
  if(!kv.n)return `${head}<p class="small" style="margin:6px 0 0;color:var(--ink-2)">${esc(s.short)} has no Yea or Nay on the ${tot.n} bills marked in the ${CH[C].name} set, so there is no key-vote position.</p>`;
  const rows=kv.rows.slice().sort((a,b)=>b.v.date.localeCompare(a.v.date));
  const table=`<details class="tv" ${full?'open':''}><summary>${full?'The marked bills':'Show the marked bills'} (${kv.n})</summary>${vtLegend()}<div class="tablewrap"><table><thead><tr><th>Date</th><th>Bill</th><th>Vote</th><th>Side taken</th><th>How it is marked</th></tr></thead><tbody>${rows.map(r=>`<tr><td class="mono" style="white-space:nowrap">${fmtDate(r.v.date)}</td><td><a href="${voteUrl(r.v)}" target="_blank" rel="noopener">${esc(r.v.short)}</a></td><td>${voteText(r.v,r.pos)}</td><td>${kvSide(r.side)}</td><td class="small">A Yea is the ${r.lean} side</td></tr>`).join('')}</tbody></table></div></details>`;
  if(!kv.ok)return `${head}<p class="small" style="margin:6px 0 0;color:var(--ink-2)">${esc(s.short)} voted on only ${kv.n} of the ${tot.n} marked ${CH[C].name} bills. At least ${KV_MIN} are needed for a position, so none is shown.</p>${table}`;
  const pool=ALL.filter(p=>icH(p)===C&&kvScore(p).ok);
  const unmarked=full?CH[C].votes.filter(v=>!leanOfVote(v,ISSBY)):[];
  const why=unmarked.length?`<details class="tv"><summary>The other ${unmarked.length} ${CH[C].name} bills, not marked, and why</summary><ul class="list small" style="margin-top:8px">${unmarked.map(v=>`<li><b>${esc(v.short)}</b> <span class="muted">${esc(whyNotMarked(v,ISSBY))}</span></li>`).join('')}</ul></details>`:'';
  return `${head}<div class="big" style="margin-top:4px">Conservative side on ${kv.con} of ${kv.n} marked bills</div>
    <p class="small muted" style="margin:4px 0 6px">Liberal side on ${kv.lib} of ${kv.n}. A missed vote is not counted.</p>
    <div class="ideo" id="${id}"></div>
    ${points([['Each dot',`One profiled ${noun} with at least ${KV_MIN} marked votes (${pool.length} in all).`],['Bills marked',`${tot.n} in the ${CH[C].name} set. A yes vote is the liberal side on ${tot.lib} and the conservative side on ${tot.con}.`],['Compare within',`The ${CH[C].name} only, since each chamber votes on different bills.`],['Not the career score','This counts selected votes only.']],'small')}
    ${table}${why}`;
}
function drawKV(el,s){
  if(!el)return;
  const me=kvScore(s);if(!me.ok)return;
  const C=icH(s), pool=ALL.filter(p=>icH(p)===C&&kvScore(p).ok).sort((a,b)=>kvScore(a).share-kvScore(b).share);
  const W=Math.max(280,el.clientWidth), small=W<520, d=small?9:11, mL=16, mR=16;
  const X=v=>mL+v*(W-mL-mR), nb=Math.floor((W-mL-mR)/d), bins={};
  let maxS=0;
  const placed=pool.map(p=>{const b=Math.min(nb-1,Math.floor((X(kvScore(p).share)-mL)/d));const k=bins[b]||0;bins[b]=k+1;if(k+1>maxS)maxS=k+1;return [p,mL+(b+.5)*d,k]});
  const top=38, base=top+maxS*d, H=base+50;
  let g='',mine='';
  placed.forEach(([p,cx,k])=>{
    const k2=kvScore(p), cy=base-(k+.5)*d, cls=p.party==='R'?'r':p.party==='D'?'d':'i';
    const tip=`${p.name} (${p.party}) · conservative side on ${k2.con} of ${k2.n}`;
    if(p.id===s.id){
      const anchor=cx<W*.18?'start':cx>W*.82?'end':'middle';
      mine=`<line class="guide" style="stroke-dasharray:none" x1="${cx}" x2="${cx}" y1="${top-8}" y2="${cy-d/2-2}"></line><circle class="me ${cls}" cx="${cx}" cy="${cy}" r="${d/2+1.5}" data-tip="${esc(tip)}"></circle><text class="me-lab" x="${cx}" y="${top-14}" text-anchor="${anchor}">${esc(s.short)} · ${k2.con} of ${k2.n}</text>`;
    } else g+=`<circle class="${cls}" cx="${cx}" cy="${cy}" r="${d/2-.6}" data-tip="${esc(tip)}"></circle>`;
  });
  let ax=`<line class="axis" x1="${mL}" x2="${W-mR}" y1="${base+2}" y2="${base+2}"></line>`;
  [[0,'0%','start'],[.5,'50%','middle'],[1,'100%','end']].forEach(([v,l,a])=>{ax+=`<line class="axis" x1="${X(v)}" x2="${X(v)}" y1="${base+2}" y2="${base+7}"></line><text class="tick" x="${X(v)}" y="${base+19}" text-anchor="${a}">${l}</text>`;});
  // On a phone the two long captions ran into each other (Nov. 18, 2026 audit): shorter ones there, same meaning.
  const [capL,capR]=small?['← Always liberal','Always conservative →']:['← Liberal side every time','Conservative side every time →'];
  ax+=`<text class="cap" x="${mL}" y="${base+40}">${capL}</text><text class="cap" x="${W-mR}" y="${base+40}" text-anchor="end">${capR}</text>`;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(s.name)} took the conservative side on ${me.con} of ${me.n} bills marked liberal or conservative, among ${pool.length} ${CH[C].nouns}">${ax}${g}${mine}</svg>`;
  bindTips(el);
}
function mountKV(id,s){const f=()=>drawKV(document.getElementById(id),s);f();resizers.push(f);}

// 4. one line from most liberal to most conservative, the candidate among faint dots for the whole chamber
function ovIdeo(s){
  const it=ideoText(s), T='Where they sit politically', kv=kvScore(s);
  if(!s.ideo&&!kv.ok){
    const few=kv.n?` ${esc(s.short)} voted on only ${kv.n} bill${kv.n===1?'':'s'} marked liberal or conservative, too few for a position.`:'';
    return ovCard('Politics',T,'Needs a congressional voting record',`<div class="big">No voting score</div><p class="small" style="margin:6px 0 0;color:var(--ink-2)">${esc(it.short)}. A position is shown only where there is a congressional voting record, and is never guessed.${few}</p>`,`<a href="#${s.id}-record">Record and votes →</a>`,'ov-wide');
  }
  const C=icH(s);
  const career=s.ideo?`<div class="kicker">Whole career, Voteview</div><div class="big" style="margin-top:4px">${esc(it.head)}</div><div class="ideo ov-strip" id="ovstrip"></div>${points([['Each faint dot',`One current ${CH[C].noun} (${DATA.pools[C].length} in all).`],['Score',`${s.ideo.dim1>0?'+':''}${s.ideo.dim1.toFixed(3)}, on a scale from −1 (most liberal) to +1 (most conservative), from Voteview's DW-NOMINATE.`]],'small')}`:'';
  const keyv=kv.ok?`<div class="${s.ideo?'ov-sep':''}">${kvBlock(s,'ovkv',false)}</div>`:'';
  return ovCard('Politics',T,kv.ok&&s.ideo?'Two views: the whole career, and the bills marked liberal or conservative':kv.ok?'From the bills marked liberal or conservative':'Whole career',career+keyv,`<a href="#${s.id}-record">Full chart with names and every vote →</a> · <a href="#method">How bills are marked</a>`,'ov-wide');
}
function drawStrip(el,s){
  if(!el||!s.ideo)return;
  const C=icH(s), pts=DATA.pools[C];
  const W=Math.max(260,el.clientWidth), mL=12, mR=12, x0=-1, x1=1.05, lineY=48, H=96;
  const X=v=>mL+(Math.max(x0,Math.min(x1,v))-x0)/(x1-x0)*(W-mL-mR);
  const meIdx=pts.findIndex(p=>(s.bioguide&&p[3]===s.bioguide)||p[2]===s.name);
  let g='';
  pts.forEach((p,i)=>{if(i===meIdx)return;g+=`<circle class="f ${p[1]==='R'?'r':p[1]==='D'?'d':'i'}" cx="${X(p[0]).toFixed(1)}" cy="${(lineY+((i*37)%9-4)*1.5).toFixed(1)}" r="3.2"></circle>`;});
  const mx=X(s.ideo.dim1), score=(s.ideo.dim1>0?'+':'')+s.ideo.dim1.toFixed(2);
  const anchor=mx<W*.18?'start':mx>W*.82?'end':'middle';
  const me=`<line class="guide" style="stroke-dasharray:none" x1="${mx}" x2="${mx}" y1="${lineY-30}" y2="${lineY-8}"></line><circle class="me ${s.party==='R'?'r':'d'}" cx="${mx}" cy="${lineY}" r="6.5" data-tip="${esc(s.name)} · ${score}"></circle><text class="me-lab" x="${mx}" y="${lineY-36}" text-anchor="${anchor}">${esc(s.short)} ${score}</text>`;
  const ax=`<line class="axis" x1="${mL}" x2="${W-mR}" y1="${lineY}" y2="${lineY}"></line><text class="cap" x="${mL}" y="${H-6}">← More liberal</text><text class="cap" x="${W-mR}" y="${H-6}" text-anchor="end">More conservative →</text>`;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(s.name)}'s DW-NOMINATE score ${s.ideo.dim1.toFixed(3)} among ${pts.length} ${CH[C].nouns}; ${esc(ideoText(s).head)}">${ax}${g}${me}</svg>`;
  bindTips(el);
}
function mountStrip(id,s){const f=()=>drawStrip(document.getElementById(id),s);f();resizers.push(f);}
// 5. do their words match their actions: a tally of checked statements that always shows how many were checked
const WORD_GROUPS=[
  ['Record supports it','good','✓',['consistent'],true],
  ['Partly supported, or changed over time','warn','◐',['partial','changed'],true],
  ['Record contradicts it','crit','✕',['contradiction'],true],
  ['Unclear, or later events matter','neutral','◇',['unclear','outcome'],false],
];
function ovWords(s){
  const T='Do their words match their actions?', N=s.statements.length;
  if(!N)return ovCard('Words and actions',T,'Checked statements',`<div class="big">No statements checked</div>`,'');
  const groups=WORD_GROUPS.map(([label,cls,icon,keys,always])=>({label,cls,icon,always,items:s.statements.filter(x=>keys.includes(x.assessment))}));
  const body=`<div class="big">${N} statement${N===1?'':'s'} checked</div>
    <div class="ov-tiles" role="group" aria-label="${N} checked statements, grouped by result">${groups.map(g=>g.items.map(x=>`<i class="${g.cls}" data-tip="${esc(x.topic)}: ${esc(g.label.toLowerCase())}">${g.icon}</i>`).join('')).join('')}</div>
    <ul class="ov-tally">${groups.filter(g=>g.always||g.items.length).map(g=>`<li><span class="chip ${g.cls}">${g.icon}</span><span>${g.label}</span><b class="num">${g.items.length}</b></li>`).join('')}</ul>
    <details class="tv"><summary>Show the statements</summary><ul class="list small" style="margin-top:8px">${groups.map(g=>g.items.map(x=>`<li>${esc(x.topic)} <span class="muted">· ${esc(g.label.toLowerCase())}</span></li>`).join('')).join('')}</ul></details>`;
  return ovCard('Words and actions',T,`Only the statements that were checked, not everything ${esc(s.short)} has said.`,body,`<a href="#${s.id}-promises">Read the checks →</a>`);
}
// ethics: a short text list, never a chart, because an allegation, an investigation and a confirmed finding are very different things
const ETH_TAG={finding:['Confirmed finding','crit'],investigation:['Investigation','warn'],allegation:['Allegation','warn'],context:['Context','ghost']};
function ovEthicsCard(s){
  const items=s.ethics.filter(e=>e.outcome!=='None found');
  const order=Object.keys(ETH_TAG), rank=e=>{const i=order.indexOf(e.status);return i<0?order.length:i};
  const list=items.map((e,i)=>[e,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);
  const body=list.length?`<ul class="ov-eths">${list.map(e=>{const [lab,cls]=ETH_TAG[e.status]||[e.type,'ghost'];return `<li class="ov-eth"><span class="chip ${cls}">${esc(lab)}</span><b>${esc(e.title)}</b> <span class="mono muted">${esc(e.date)}</span><div class="small muted ov-clamp" style="margin-top:4px">${esc(e.outcome)}</div></li>`}).join('')}</ul>
    ${points([['Allegation','A formal complaint or accusation that no official body has resolved yet. It counts like an open investigation.'],['Investigation',`A formal inquiry, lawsuit or case, still open or ended without a finding against ${esc(s.short)}.`],['Confirmed finding',`A court, agency or ethics body found a violation or issued a penalty, or ${esc(s.short)} admitted it.`],['Context','Reported, but no one has formally accused them of breaking a rule. Shown, not scored.']],'small')}`
    :`<p class="small" style="margin:8px 0 0">No documented violations, penalties or findings located in the sources checked.</p>`;
  return ovCard('Integrity','Legal & ethics records',`${list.length?`${list.length} item${list.length===1?'':'s'}, most certain first`:'Sources checked'}`,body,`<a href="#${s.id}-integrity">Details and sources in Integrity →</a>`,'ov-top-align');
}
// The ethics card, with a line for the net-worth range from the member's latest annual disclosure (filled from the refresh).
function ovEthics(s){
  const card=ovEthicsCard(s),at=card.lastIndexOf('</section>');
  const reviewed=reviewedHoldingsSummary(s.holdings);
  const citation=src=>src?.u?` · <a href="${esc(src.u)}" target="_blank" rel="noopener noreferrer">${esc(src.t||'source')} ↗</a>`:'';
  const reviewedHTML=reviewed?`<p class="small ov-holdings-note"><b>Reviewed holdings note:</b> ${esc(reviewed.note||reviewed.label)}${reviewed.since?` (since ${esc(reviewed.since)})`:''}${citation(reviewed.source)}${citation(reviewed.also)}</p>`:'';
  return at<0?card:card.slice(0,at)+`<div class="ov-networth" data-networth="${esc(s.id)}">${reviewedHTML}</div>`+card.slice(at);
}
// Each year's annual disclosure on file, newest first: its net-worth range and its individual stocks, so a change
// shows. Only with more than one year; a year whose report couldn't be read says so.
function netWorthOverTime(x){
  const years=(x?.history||[]).filter(h=>h.year!=null);
  if(years.length<2)return '';
  const one=h=>{const link=h.url?` <a href="${esc(h.url)}" target="_blank" rel="noopener">↗</a>`:'';
    if(h.unreadable)return `<li><b>${esc(h.year)}</b>: not readable (filed on paper)${link}</li>`;
    const st=h.stocks?`; ${h.stocks.count} individual stock${h.stocks.count===1?'':'s'} or option${h.stocks.count===1?'':'s'}, ${esc(rangeText(h.stocks,fmt$))}`:'';
    return `<li><b>${esc(h.year)}</b>: ${esc(rangeText(h,fmt$))}${st}${link}</li>`;};
  return `<details class="small ov-networth-years" style="margin:6px 0 0"><summary>Net worth by year (${years.length} annual disclosures)</summary><ul style="margin:6px 0 0;padding-left:18px">${years.map(one).join('')}</ul></details>`;
}
async function fillNetWorth(root){
  for(const el of root.querySelectorAll('.ov-networth[data-networth]')){
    let x=null,coverage=null;try{x=await window.RecordLive.netWorth(el.dataset.networth);}catch{}
    if(!el.isConnected)continue;
    if(!x){try{coverage=await window.RecordLive.netWorthStatus(el.dataset.networth);}catch{}}
    if(!x){
      const note=el.innerHTML;
      const why=coverage?.error?`The latest import reported: ${esc(coverage.error)}.`:
        coverage?.last_success?`Last successful import: ${esc(new Date(coverage.last_success).toLocaleDateString())}.`:
        'No completed disclosure import is available.';
      el.innerHTML=`<p class="small ov-holdings-status"><b>Current holdings and trades:</b> unknown. ${why} Missing data does not mean no holdings or no trades. <a href="#updates">Check source coverage</a>.</p>${note}`;
      continue;
    }
    const reviewed=el.innerHTML;
    const lead=holdingsLead(x),held=lead?(lead.status==='stocks'?` It lists ${lead.stocks} individual stock${lead.stocks===1?'':'s'} or option${lead.stocks===1?'':'s'}.`:lead.status==='blind-trust'?' It lists a qualified blind trust.':' It lists no individual stocks.'):'';
    el.innerHTML=`<p class="small" style="margin:10px 0 0"><b>Net worth:</b> ${x.unreadable?'the latest annual report was filed on paper or could not be read':`${esc(rangeText(x,fmt$))}, from their ${esc(x.year||'')} annual disclosure (every value on it is a range)`}.${held} <a href="#${esc(el.dataset.networth)}-ethics">Details</a> · <a href="${esc(x.url)}" target="_blank" rel="noopener">report ↗</a></p>${netWorthOverTime(x)}${reviewed}`;
  }
}

// In place of the campaign and outside-money cards for someone in office who is not on the 2026 ballot.
function ovOffice(s){
  return ovCard('Not on the ballot','No 2026 race to show',esc(s.term),`<div class="big">${esc(s.seat)}</div>${points([['Nothing to compare','No 2026 campaign totals, outside spending or opponents.'],['Left out of','The filters, races, comparisons and score pages.'],['Grades','From the official acts and the ethics record.'],['Campaign committee',`${esc(s.cmteName||'The 2024 committee')} (${esc(s.fecCmte)}) still files with the FEC. Its latest totals are on the Money &amp; Influence tab.`]],'small')}`,`<a href="${fecCmteUrl(s.fecCmte)}" target="_blank" rel="noopener">FEC committee page ↗</a> · <a href="#${s.id}-finance">Money &amp; Influence →</a>`);
}
// PACs by kind's time switch (Dec. 18, 2026): one choice for every profile, like the Top 3 donors card's.
let pkPeriod='cycle';
const pkPeriodOpts=()=>{const idn=new Map((DATA.pacIds||[]).map((id,i)=>[id,DATA.pacNames?.[i]]));return {periods:window.DONOR_PERIODS?.kinds?window.DONOR_PERIODS:null,moneyPeriods:window.MONEY_PERIODS||null,period:pkPeriod,idName:id=>idn.get(id)||null};};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-pk-period]');if(!b)return;const host=b.closest('[data-pk-id]'),s=host&&byId[host.dataset.pkId];if(!s)return;
  pkPeriod=b.dataset.pkPeriod;const o={...mmFor(s),about:(n,k)=>ORGS.about(n,k,true),...pkPeriodOpts()},m=moneyMap(s,o);if(!m)return;
  host.innerHTML=pacKindsInner(m,s,o);mountPacKinds(host);hoverTips(host);});
// The shared switch under "Evidence: where the money comes from" (Dec. 18, 2026): draws the whole money block again for the period, which
// the page's motion (public/money-map-motion.js) plays like a scroll to it. The states pie's slot (filled by the refresh) is carried over.
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-mm-period]');if(!b)return;const block=b.closest('#mm-block'),s=block&&byId[block.dataset.mmId];if(!s||b.getAttribute('aria-pressed')==='true')return;
  pkPeriod=b.dataset.mmPeriod;const slot=block.querySelector('#u-states-slot'),tmp=document.createElement('div');
  tmp.innerHTML=moneyMapBlock(s,{...mmFor(s),...pkPeriodOpts(),sharedSwitch:true,v2:true,withBundled:false,under:slot?slot.outerHTML:'<div id="u-states-slot"></div>'});
  const nb=tmp.firstElementChild;nb.dataset.replay='';block.replaceWith(nb);mountPacKinds(nb);hoverTips(nb);setTimeout(()=>nb.removeAttribute('data-replay'),800);});
// The Top 3 donors card's options. tdPeriod: the card's own time switch ('cycle', 'five' or 'career'), one choice for every profile.
let tdPeriod='cycle';
const tdOpts=s=>{const idn=new Map((DATA.pacIds||[]).map((id,i)=>[id,DATA.pacNames?.[i]]));
  return {...mmFor(s),conduits:DATA.bundled?.conduits||{},employers:window.EMPLOYER_DONORS?.people?.[s.id],employerAsOf:window.EMPLOYER_DONORS?.through||'',about:(n,k)=>ORGS.about(n,k,true),
    period:tdPeriod,periods:window.DONOR_PERIODS||null,bundledFrom:Math.min(...(DATA.bundled?.cycles||[2026])),idName:id=>idn.get(id)||null};};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-td-period]');if(!b)return;const card=b.closest('#top-donors'),s=card&&byId[card.dataset.tdId];if(!s)return;
  tdPeriod=b.dataset.tdPeriod;card.outerHTML=topDonorsCard(s,tdOpts(s));
  // The new card's names need their hover cards bound again (the old card's listeners went with it).
  const nc=document.querySelector('#top-donors');if(nc)hoverTips(nc);});
// The Overview's Summary (Dec. 16, 2026): the three cards that show what the record says without grading it, then the
// stance on mainstream issues. Offices (not people running) have none of this.
function summaryHTML(s){
  if(s.office)return '';
  const cats=Object.fromEntries((QUESTIONS.categories||[]).map(c=>[c.id,c.name]));
  const left=topDonorsCard(s,tdOpts(s));
  const right=topIssuesCard(s.id,window.TOP_ISSUES,cats)+topRatedCard(window.GROUP_RATINGS?.people?.[s.id],{about:key=>ORGS.rating(key)});
  return `<section class="overview-summary" id="summary"><div class="overview-summary-head"><h2>Their Record at a Glance</h2><p class="intro">Who funds ${esc(s.short||s.name)}, what they talk about, who rates them, and where they say they stand. Shown, not graded.</p></div><div class="sum-grid">${left}<div class="sum-col">${right}</div></div><div id="mi-host"></div></section>`;
}
function paneOverview(s,pane){
  const pr=SCORER.promises(s),v=personPvp(s),e=personEthics(s);
  const highlights=[
    ['Trustworthy',pr.clear?`${pr.clear} promises decided: ${pr.kept} kept${pr.partly?`, ${pr.partly} partially kept`:''}${pr.broken?`, ${pr.broken} broken`:''}${pr.alleged?`, ${pr.alleged} allegedly broken`:''}. ${pr.notCounted+pr.vague+(pr.debate||0)} waiting or not scored.`:'No reviewed statement checks are available yet.','word','Read the promises and checks'],
    ['Votes and bills',`${v.n} scored actions for Working Families First. ${evidenceOf(s).label}.`,'ideology','Positions, votes and bills'],
    ['Ethics Record',e.finding||e.open||e.closed||e.allegation?`${e.finding} findings, ${e.open} open and ${e.closed} closed investigations, and ${e.allegation} unresolved allegation${e.allegation===1?'':'s'}, in checked records.`:`No confirmed findings, investigations or allegations located in checked sources. This is not a clearance.`,'aboveboard','Conflicts, disclosures and legal records']
  ];
  pane.innerHTML=`<div class="overview-summary-head"><h2>Three things to know</h2><p class="intro">A quick summary. Open a finding or a grade for its evidence.</p></div><div class="overview-highlights">${highlights.map(([title,body,route,label])=>`<article class="overview-highlight"><h3>${title}</h3><p>${esc(body)}</p><a href="#${s.id}-${route}">${label} →</a></article>`).join('')}</div>${summaryHTML(s)}<div class="overview-links"><a href="#${s.id}-unbought">Campaign money and the money map</a><a href="#${s.id}-ideology">Issue positions & Your Match</a><a href="#${s.id}-showsup">Votes missed and bills moved</a>${s.basic?'':`<a href="#${s.id}-sources">Sources & coverage</a>`}<a href="#method">Methodology</a><a href="#method-log">Score history</a></div><p class="small muted overview-asof">Research snapshot: ${esc(DATA.asof)}. Financial records and source updates keep their own dates.</p>`;
  mountMainstream(s,pane.querySelector('#mi-host'));hoverTips(pane);
}

function integrityPreviewShell(s){return `<section class="integrity-preview chart" aria-labelledby="integrity-title"><div class="kicker">PROVISIONAL METHODOLOGY · CALIBRATION PENDING</div><h2 id="integrity-title">Integrity <span class="integrity-pill">Provisional</span></h2>${gradeRule('integ')}<div data-integrity-content><p class="small muted">Checking reviewed evidence and official filing coverage…</p></div><p class="small muted">The interface is consolidated; this does not mean the methodology is calibrated. <a href="#method-integrity">Formula and coverage limits</a>.</p></section>`;}
function integrityComponentRow(label,component,formula=''){
  const val=component?.value==null?'Not graded':`${Number(component.value.toFixed(2))}%`;
  const tone=label==='Legal Trouble'?'bad':'good';
  const reason=component?.why||'Complete from available reviewed inputs';
  const seen=new Set(),links=(component?.sources||[]).map(x=>{const url=typeof x==='string'?x:x?.u||x?.url;let label=typeof x==='string'?'':x?.t||x?.title||'';if(!label&&/^https?:\/\//.test(url||'')){try{label=new URL(url).hostname.replace(/^www\./,'');}catch{label='Source';}}return {url,label:label||'Source'};}).filter(x=>/^https?:\/\//.test(x.url||'')&&!seen.has(x.url)&&seen.add(x.url)).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)} ↗</a>`).join(' · ');
  return `<details><summary><b>${esc(label)}</b><span${toneAttrs(component?.value,tone)}>${val}</span></summary><p class="small">${esc(reason)}${formula?`<br>${formula}`:''}</p>${links?`<p class="small">${links}</p>`:''}</details>`;
}
async function loadIntegrityPreview(s,pane,workers){
  const host=pane.querySelector('[data-integrity-content]');
  const asOfYear=Number(String(DATA.asof||'').match(/\b(19|20)\d{2}\b/)?.[0])||null;
  const [sizes,annual]=await Promise.all([
    window.RecordLive.section(s.id,'donor-sizes').catch(()=>null),
    window.RecordLive.section(s.id,s.chamber==='S'?'net-worth-senate':'net-worth-house').catch(()=>null)
  ]);
  if(host&&!host.isConnected||!location.hash.startsWith('#'+s.id))return;
  const typed=[];for(const [i,amount] of (s.pac?.rows||[])){const t=pacTypeOf(DATA,i);if(!t)continue;
    const kind=({corporate:'corporate',lobbyist:'lobbyist',trade:'trade',membership:'membership',cooperative:'cooperative',leadership:'leadership',party:'party',candidate:'candidate',unconnected:'unconnected',labor:'labor',joint:'other',other:'other'})[t.kind]||'other';typed.push({amount,kind});}
  const typedTotal=typed.reduce((n,r)=>n+r.amount,0),campaign=s.camp||{};
  const pledge=fundraisingPledgePoints(DATA,s),ethics=personEthics(s);
  const earmarkEvidence=earmarkRows(s).filter(r=>r.src);
  const preview=integrityPreview({...s,ethicsResult:ethics},{asOfYear,attendance:window.ATTENDANCE||null,getItDone:window.GET_IT_DONE||null,conflicts:window.CONFLICTS||null,finance:{netWorth:annual},sizes,
    pacRows:typed,pacReceipts:typedTotal,pacCoverage:campaign.pac!=null&&Math.abs(typedTotal-campaign.pac)<=.02,
    pacPeriodMatches:coversPeriod(s.pac?.filings,campaign.start,campaign.end),
    earmarks:{complete:false,rows:earmarkEvidence},pledgePoints:pledge.points,pledgeSources:pledge.rows.map(r=>r.source).filter(Boolean),pledgesReviewed:true,
    trust:s.holdings?.status==='blind-trust'?{verified:false}:null});
  const cci=previewCci({businessVotes:SCORER.cci(s)?.votes?.index??null}),workerPreview=workersPreview(workers?.billsPct??null,cci);
  const o=preview.overall,grade=o.pct==null?'Not graded':`${pct1(o.pct)} · ${letter(o.pct)}`;
  const overallWhy=o.why?`${o.why}${preview.legal.value==null?`; ${preview.legal.why||'Sourced Legal Trouble review is missing'}`:''}`:`${o.used.length} components, weights normalized; Legal Trouble deducted at full strength.`;
  const hs=preview.honesty.score,formula=preview.honesty.value==null?'Promise data needs three counted checks':`(${hs.kept} + ½ × ${hs.partly||0}) ÷ ${hs.clear} counted × 100 = ${Number(preview.honesty.value.toFixed(4))}%`;
  const workText=workerPreview.pct==null?workerPreview.why:`${pct1(workerPreview.pct)}${workerPreview.blended?' · 75% legislative actions + 25% (100 − preview CCI)':' · legislative actions only; preview CCI unavailable'}`;
  const fin=preview.personalFinances,finMath=fin.complete?`S = ${fin.stockPenalty.toFixed(2)}; T = ${fin.tradeCountPenalty.toFixed(2)} + ${fin.tradeValuePenalty.toFixed(2)}; index deductions = ${fin.insiderPenalty.toFixed(2)} + ${fin.dodgerPenalty.toFixed(2)}. Holdings year ${esc(fin.holdingsYear)}; trades ${esc(fin.tradePeriod?.start)} – ${esc(fin.tradePeriod?.end)}.`:'S, T, and index deductions are shown only when the reviewed holdings and trade coverage are complete.';
  const fund=preview.fundraising,fundMath=[fund.D!=null?`D ${fund.D.toFixed(2)}`:'D unavailable',fund.P!=null?`P ${fund.P.toFixed(2)}`:'P unavailable',fund.R!=null?`R ${fund.R.toFixed(2)}`:'R unavailable',fund.E!=null?`E ${fund.E.toFixed(2)}`:'E unavailable',`pledges ${pledge.points>0?'+':''}${pledge.points}`].join(' · ');
  const summary=`<div class="integrity-score"><b${toneAttrs(o.pct,'good')}>${esc(grade)}</b><span>${esc(overallWhy)}</span></div>
    <div class="integrity-components">${integrityComponentRow('Honesty',preview.honesty,formula)}${integrityComponentRow('Personal Finances',preview.personalFinances,finMath)}${integrityComponentRow('Fundraising',preview.fundraising,`${fundMath}${sizes?` · Gift buckets: ${esc(sizes.start||'')} – ${esc(sizes.end||'')}; receipts: ${campaign.receipts==null?'unavailable':fmtFull(campaign.receipts)}`:' · Same-period gift-size data unavailable'}`)}${integrityComponentRow('Showing Up',preview.showingUp,showingUpMath(preview.showingUp))}${integrityComponentRow('Conflicts of Interest',preview.conflicts,conflictsMath(preview.conflicts))}${integrityComponentRow('Legal Trouble',preview.legal,preview.legal.reviewed?`Legal Trouble index: ${preview.legal.value}; sourced review dated ${esc(preview.legal.reviewedAt)}.`:'A dated, sourced review is required; no legal input is assumed.')}</div>
    <details class="integrity-worker"><summary><b>Working Families First comparison</b><span>${esc(workText)}</span></summary><p class="small">Preview CCI omits direct business-PAC share. Its available implemented parts are employee giving (10%), business-funder votes (35%) and lobbied bills (20%), renormalized over available evidence. Current Working Families First remains unchanged. <a href="#${s.id}-pvp">Open its actions and supporting research →</a></p></details>`;
  if(host)host.innerHTML=summary;
  const tile=app.querySelector(`[data-integrity-tile][href="#${s.id}-integrity"]`);if(tile){const pct=o.pct;tile.querySelector('.hc-gv').innerHTML=pct==null?'<span class="hc-ng">Not graded</span>':`<b class="gr-${gradeKey(pct)}">${gradeMark(pct)}</b><span>${pct1(pct)}</span>`;tile.querySelector('.hc-gd').textContent=o.why||`${o.used.length} complete components; Legal Trouble review sourced.`;}
  const fundraising=pane.querySelector('[data-integrity-fundraising-detail]');if(fundraising)fundraising.innerHTML=integrityFundraisingDetails({s,preview,sizes,typed,typedTotal,earmarkEvidence,pledge});
  const showing=pane.querySelector('[data-integrity-showing-up]');if(showing)showing.innerHTML=showingUpDetails(s,preview.showingUp);
  const conflicts=pane.querySelector('[data-integrity-conflicts]');if(conflicts)conflicts.innerHTML=conflictsDetails(s,preview.conflicts);
}
// Showing Up's arithmetic, for its row: the votes, the misses and the score.
function showingUpMath(x){
  const a=x?.attendance||x,g=x?.getItDone;
  if(!a?.complete)return a?.votes?`${a.missed.toLocaleString()} of ${a.votes.toLocaleString()} roll-call votes missed on record.`:'';
  const att=`Attendance: missed ${a.missed.toLocaleString()} of ${a.votes.toLocaleString()} roll-call votes in ${a.first}–${a.last} (${a.rate.toFixed(2)}%), 100 − 5 × ${a.rate.toFixed(2)} = ${Number(a.value.toFixed(2))}.${a.excused.length?` ${a.excused.length} excused absence${a.excused.length===1?'':'s'} left out.`:''}`;
  if(!g?.complete)return `${att} Get It Done: ${g?.why||'not available'}, so Showing Up is Attendance alone.`;
  return `${att} Get It Done: ${g.advanced} of ${g.sponsored} sponsored bills advanced (${(g.rate*100).toFixed(1)}%), against a typical ${(g.typical*100).toFixed(1)}% for their party in their chamber = ${Number(g.value.toFixed(2))}. Showing Up = 0.75 × ${Number(a.value.toFixed(2))} + 0.25 × ${Number(g.value.toFixed(2))} = ${Number(x.value.toFixed(2))}.`;
}
// Showing Up in full: each year's votes and misses, the excused absences with their sources, the bills by Congress, and
// what the record can't say.
function showingUpDetails(s,x){
  if(!x)return '';
  const a=x.attendance||x,g=x.getItDone;
  const years=a.years?.length?`<div class="tablewrap"><table><thead><tr><th>Year</th><th class="r">Roll-call votes</th><th class="r">Missed</th><th class="r">Share missed</th></tr></thead><tbody>${a.years.map(y=>`<tr><td>${esc(y.year)}</td><td class="r">${y.votes.toLocaleString()}</td><td class="r">${y.missed.toLocaleString()}</td><td class="r">${y.votes?(y.missed/y.votes*100).toFixed(1)+'%':'—'}</td></tr>`).join('')}</tbody></table></div>`:'';
  const excused=a.excused?.length?`<p class="small"><b>Excused, left out:</b> ${a.excused.map(e=>`${esc(e.label)}, ${esc(fmtDate(e.from))}${e.to!==e.from?` – ${esc(fmtDate(e.to))}`:''} (${e.votes} votes, ${e.missed} missed)${e.src?.u?` · <a href="${esc(e.src.u)}" target="_blank" rel="noopener noreferrer">${esc(e.src.t||'source')} ↗</a>`:''}`).join('; ')}</p>`:'';
  const bills=g?.congresses?.length?`<h3>Get It Done</h3><p class="small">${esc(g.complete?`${Number(g.value.toFixed(1))} of 100: ${g.advanced} of ${g.sponsored} sponsored bills and joint resolutions advanced.`:g.why)}</p><div class="tablewrap"><table><thead><tr><th>Congress</th><th>Chamber</th><th class="r">Sponsored</th><th class="r">Advanced</th><th class="r">Their rate</th><th class="r">Typical for their party</th></tr></thead><tbody>${g.congresses.map(c=>`<tr><td>${esc(c.congress)}th</td><td>${c.chamber==='S'?'Senate':'House'}</td><td class="r">${c.sponsored}</td><td class="r">${c.advanced}</td><td class="r">${c.sponsored?(c.advanced/c.sponsored*100).toFixed(1)+'%':'—'}</td><td class="r">${c.typical==null?'—':(c.typical*100).toFixed(1)+'%'}</td></tr>`).join('')}</tbody></table></div><p class="small muted">A bill advanced when it was reported by a committee, placed on a calendar, passed a chamber, sent to the other, signed or became law (Congress.gov). Compared within their party and chamber, so the minority isn't marked down for being the minority.</p>`:g?`<h3>Get It Done</h3><p class="small">${esc(g.why)}</p>`:'';
  return `<p class="small">${x.complete?`<b>${Number(x.value.toFixed(1))} of 100.</b> `:''}${esc(x.complete?showingUpMath(x):a.why)}</p>${years}${excused}
    <p class="small muted">From Voteview's record of every roll call (<a href="https://voteview.com/data" target="_blank" rel="noopener noreferrer">voteview.com ↗</a>). A missed vote is shown as missed; the record doesn't say why or where ${esc(s.name.split(' ')[0])} was. Votes missed while campaigning count. A medical leave, a birth or adoption, a death in the family, or military duty is left out when a cited source shows it.</p>${bills}`;
}
// Conflicts of Interest's arithmetic, for its row.
function conflictsMath(x){
  if(!x?.complete)return '';
  const u=x.income?.unstated?` (${x.income.unstated} interested income source${x.income.unstated===1?'':'s'} with no amount given count 20 each, like a board seat)`:'';
  const p=x.parts||{},f=v=>v==null?'not available':Number(v.toFixed(1));
  return `Outside Income & Conflicts ${f(x.outside)} (income, boards & agreements ${f(p.income)}; Lobbyist Overlap ${f(p.lobbyistOverlap)}; Contracts for Donors ${f(p.contractsForDonors)}; Foreign Agent ${f(p.foreignAgent)}) ${u} · Gifts & Travel ${f(x.gifts)} · 100 − (0.60 × outside + 0.40 × gifts & travel) = ${Number(x.value.toFixed(2))}.`;
}
// Conflicts of Interest in full: what the report shows from interested organizations, each with its source.
function conflictsDetails(s,x){
  if(!x)return '';
  if(!x.complete)return `<p class="small">${esc(x.why)}</p><p class="small muted">Read from the latest annual or candidate financial disclosure (Senate eFD Parts 1–10, House Schedules A–J): outside income, board seats, agreements, gifts and paid travel. An organization counts only after it is matched and reviewed as having business before their committees; an unreviewed name is a lead. Not graded until then — missing evidence is never a clean record.</p>`;
  const list=(title,rows,line)=>rows?.length?`<p class="small"><b>${esc(title)}:</b> ${rows.map(line).join('; ')}</p>`:'';
  const link=r=>r?.src?.u?` · <a href="${esc(r.src.u)}" target="_blank" rel="noopener noreferrer">${esc(r.src.t||'source')} ↗</a>`:'';
  const money=n=>n!=null&&n!==''&&Number.isFinite(Number(n))&&Number(n)>0?fmtFull(Number(n)):'amount not given',why=r=>r?.why?` <span class="muted">(${esc(r.why)})</span>`:'',who=r=>r?.paidTo&&!/^(self|filer)$/i.test(r.paidTo)?` (${esc(String(r.paidTo).toLowerCase())})`:'';
  const rec=(window.CONFLICTS?.people||{})[s.id]||{};const mine=r=>r?.interested===true;
  return `<p class="small"><b>${Number(x.value.toFixed(1))} of 100.</b> ${esc(conflictsMath(x))}</p>
    ${list('Income from interested organizations',(rec.income||[]).filter(mine),r=>`${esc(r.payer||r.source||'payer')}${who(r)}, ${money(r.amount)}${why(r)}${link(r)}`)}
    ${list('Board seats and positions',(rec.positions||[]).filter(mine),r=>`${esc(r.position||'position')}, ${esc(r.org||'organization')}${why(r)}${link(r)}`)}
    ${list('Agreements',(rec.agreements||[]).filter(mine),r=>`${esc(r.kind||'agreement')}, ${esc(r.org||'organization')}${why(r)}${link(r)}`)}
    ${list('Gifts',(rec.gifts||[]).filter(mine),r=>`${esc(r.source||'source')}, ${money(r.value)}${why(r)}${link(r)}`)}
    ${list('Paid travel',(rec.travel||[]).filter(mine),r=>`${esc(r.sponsor||'sponsor')}${r.dates?`, ${esc(r.dates)}`:''} ${money(r.value)}${why(r)}${link(r)}`)}
    <p class="small muted">From their ${esc(x.report?.year||'')} report${x.report?.url?` (<a href="${esc(x.report.url)}" target="_blank" rel="noopener noreferrer">open ↗</a>)`:''}, matches reviewed ${esc(fmtDate(x.reviewed?.at))}. Legal gifts, trips and income count when they come from an interested organization: this measures exposure to those with business before them, not a rule broken.</p>`;
}

function conduitBlock(s){
  const c=s.conduit||{status:'not_measured',rows:[],aipacDirect:[]};
  const direct=c.aipacDirect||[];
  const dsum=direct.reduce((a,b)=>a+b.amount,0);
  const head=`<h3 style="margin:22px 0 6px">${term('earmarked','Money routed through PACs on donors\' behalf')}</h3>
  <div style="margin-bottom:10px">${points([['PAC limit','A PAC can give a candidate at most $5,000 per election from its own account.'],['Conduits','Some groups also collect checks from their members and forward them ("earmarked" contributions).'],['Where it shows','The FEC counts that money as individual contributions. It is already in campaign funds raised, but not in the PAC table above, even though the group directed it.']],'small')}</div>`;
  // A basic profile: each group's forwarded gifts from the FEC bulk-file script (no search ran for them, so the reviewed
  // profiles' wording about it doesn't apply).
  if(s.basic){
    const cp=window.CORP_PACS,rows=bulkEarmarkRows(s),groups=routedFromPayments(cp)?[...(cp.routed.groups||[]),...(cp.routed.kept||[])]:[];
    const nameOf=k=>(GPBY[k]||{}).org||DATA.bundled?.names?.[k]||k;
    const list=groups.map(nameOf),shown=list.slice(0,6).join(', ')+(list.length>6?`, and ${list.length-6} more`:'');
    const body=rows.length?`<div class="tablewrap"><table><thead><tr><th>Group</th><th>Cycle</th><th class="r">Amount</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${orgName(nameOf(r.group),ORGS.group(r.group),undefined,r.group)}${r.src?`<div class="small"><a href="${esc(r.src)}" target="_blank" rel="noopener">FEC: what its PAC forwarded ↗</a></div>`:''}</td><td class="small">${esc(r.period)}</td><td class="r"><b class="num">${fmtFull(r.amount)}</b></td></tr>`).join('')}</tbody></table></div>`
      :groups.length?`<div class="note">None of the ${groups.length} groups read (${esc(shown)}) forwarded donors' gifts to ${esc(s.short)}'s campaign this cycle, in the FEC's processed records as of ${esc(fmtDate(cp.built))}.</div>`
      :`<div class="note"><b>Not read yet for ${esc(s.short)}.</b> Gifts that groups forward to campaigns are read from each group's own FEC reports once the FEC bulk-file read has run with an FEC key. This does not mean ${esc(s.short)} received none.</div>`;
    const about=groups.length?`<p class="small muted" style="margin:6px 0 0">From every payment each group's PAC reported to the FEC this cycle, read the same way as on the reviewed profiles (read ${esc(fmtDate(cp.built))}): the groups the reviewed profiles' search found forwarding gifts. Another group could forward gifts too, so this is the least they got. ActBlue and WinRed, which forward gifts for any campaign that uses them, aren't counted.${cp.routed?.kept?.length?` ${cp.routed.kept.length} group${cp.routed.kept.length===1?'':'s'} couldn't be read this time and keep${cp.routed.kept.length===1?'s':''} the last read's totals.`:''}${cp.routed?.failed?.length?` ${cp.routed.failed.length} group${cp.routed.failed.length===1?'':'s'} couldn't be read yet.`:''}</p>`:'';
    return head+body+about;
  }
  let body='';
  if(c.status==='measured'){
    body=`<div class="tablewrap"><table><thead><tr><th>Conduit</th><th>Period</th><th class="r">Amount</th></tr></thead><tbody>${c.rows.map(r=>`<tr><td>${orgName(r.conduit,ORGS.about(r.conduit),`<a href="${fecCmteUrl(r.id)}" target="_blank" rel="noopener">${esc(r.conduit)}</a>`)}<div class="small" style="color:var(--ink-2);margin-top:4px">${esc(r.detail)}</div><div class="small" style="margin-top:4px">${r.srcs.map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)} ↗</a>`).join(' · ')}</div></td><td class="mono" style="white-space:nowrap">${esc(r.period)}</td><td class="r"><b>${fmtFull(r.amount)}</b></td></tr>`).join('')}</tbody></table></div>`;
  } else if(c.status==='present'){
    body=`<div class="note"><b>Earmarked money found, total not yet tallied.</b> ${esc(c.note)}</div>`;
  } else if(!DATA.bundled){
    body=`<div class="note"><b>Not measured for ${esc(s.short)}.</b> Earmarked totals come from each conduit's own FEC reports, which run to tens of thousands of rows. They could not be read accurately for this release, so no partial total is shown. This does not mean ${esc(s.short)} received none.</div>`;
  }
  let note=c.status==='measured'&&c.note?`<p class="small" style="margin-top:8px;color:var(--ink-2)">${esc(c.note)} ${c.noteSrc?`<a href="${esc(c.noteSrc.u)}" target="_blank" rel="noopener">${esc(c.noteSrc.t)} ↗</a>`:''}</p>`:(c.status==='present'&&c.noteSrc?`<p class="small" style="margin-top:6px"><a href="${esc(c.noteSrc.u)}" target="_blank" rel="noopener">${esc(c.noteSrc.t)} ↗</a></p>`:'');
  // The groups whose bundled gifts are read for everyone (research.json "bundled", scripts/build-bundled.mjs), first.
  // This cycle's (a group that forwarded gifts only in earlier cycles shows on the Big Money Independence tab's wider periods).
  const B=DATA.bundled,mine=Object.entries(B?.people?.[s.id]||{}).filter(([,v])=>v.routed>0).sort((a,b)=>b[1].routed-a[1].routed);
  if(B){
    const names=Object.keys(B.conduits||{}).map(k=>(GPBY[k]||{}).org||k);
    const hand=c.status==='measured'||c.status==='present';
    const auto=mine.length?`<div class="tablewrap"><table><thead><tr><th>Group</th><th>Cycle</th><th class="r">Gifts forwarded</th><th class="r">Amount</th></tr></thead><tbody>${mine.map(([k,v])=>`<tr><td>${orgName((GPBY[k]||{}).org||B.names?.[k]||k,ORGS.group(k),undefined,k)}<div class="small"><a href="${esc(v.src)}" target="_blank" rel="noopener">FEC: what its PAC forwarded ↗</a>${v.direct?` · its PAC's own checks, ${fmtFull(v.direct)}, are in the PAC table above`:''}</div></td><td class="small">${esc(bundledCycle(s.id,k))}</td><td class="r">${v.n?v.n.toLocaleString():'—'}</td><td class="r"><b class="num">${fmtFull(v.routed)}</b></td></tr>`).join('')}</tbody></table></div>`
      :hand?'':`<div class="note">None of the groups tracked here (${esc(names.join(', '))}) forwarded donors' gifts to ${esc(s.short)}'s campaign, in the FEC's processed records as of ${esc(fmtDate(B.asOf))}.</div>`;
    const read=`From each group's PAC's own FEC reports, read ${esc(fmtDate(B.asOf))}. ActBlue and WinRed, which forward gifts for any campaign that uses them, aren't counted.`;
    if(!mine.length&&hand)body=`${body}${note}<p class="small muted" style="margin:6px 0 0">The automatic reading of every campaign's bundled gifts (from each group's PAC's own FEC reports, ${esc(fmtDate(B.asOf))}) found none for ${esc(s.short)}, so the figure researched by hand above stands.</p>`;
    else body=`${auto}<p class="small muted" style="margin:6px 0 0">${read}</p>${hand?`<details style="margin-top:8px"><summary>Researched by hand</summary>${body}${note}</details>`:''}`;
    note='';
  }
  const dl=s.pac.filings.length?(direct.length?`<p class="small" style="margin-top:8px"><b>Direct checks from AIPAC's PAC (${esc(s.pac.window)}):</b> <span class="num">${fmtFull(dsum)}</span>. ${direct.map(d=>`${esc(d.report)} ${fmtFull(d.amount)}`).join('; ')}. These are in the PAC table above.</p>`:`<p class="small muted" style="margin-top:8px">No direct check from AIPAC's PAC appears in the reports itemized here (${esc(s.pac.window)}).</p>`):'';
  return head+body+note+dl;
}

// ---------- Money & Influence tab: where the campaign's money comes from, outside money, and every filing behind them ----------
function researchedFunders(s){
  const rows=(s.funderPos||[]).filter(f=>f.pac>0||f.routed>0).slice().sort((a,b)=>(b.pac+(b.routed||0))-(a.pac+(a.routed||0)));
  if(!rows.length)return '';
  const cash=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2});
  return `<section class="chart researched-funders" id="f-groups"><div class="page-eyebrow">FOLLOW THE MONEY</div><h3>Selected researched funder groups</h3><p class="sub">Reviewed groups on file, not a complete donor ranking. Each underlying filing keeps its own period.</p><div class="tablewrap"><table><thead><tr><th>Group</th><th class="r">PAC’s own contribution</th><th class="r">Routed individual gifts</th></tr></thead><tbody>${rows.map(f=>`<tr><td><a href="#${s.id}-funders" data-group="${esc(f.key)}">${esc(f.org)}</a></td><td class="r mono">${cash(f.pac||0)}</td><td class="r mono">${f.routed?cash(f.routed):'—'}</td></tr>`).join('')}</tbody></table></div><p class="small muted">Routed gifts are already part of campaign receipts; never add them again. A dash means no routed amount is shown in these reviewed entries.</p><a href="#${s.id}-funders">Compare each group’s positions with their actions →</a></section>`;
}
function paneConnections(s,pane){
  pane.innerHTML=`${s.office?'':`<details class="data-disclosure" open><summary>Funder positions & voting evidence</summary>${donorTreemapBlock(s)}${fundersBlock(s)}${moneyVotesBlock(s)}</details>`}<section id="live-records"></section>`;
  if(!s.office){mountFundTL(pane);mountTreemap(s);}hoverTips(pane);bindTips(pane);
  window.RecordLive.profile(s,pane.querySelector('#live-records'),['donorOrgs','outside-groups','electioneering','communication-costs','lobbyist-gifts']);
}
function paneMoneyHistory(s,pane){
  pane.innerHTML=`<h2>History & source records</h2><p class="intro">Reporting periods and historical records, separate from the current campaign summary.</p>${s.office?'':`<section class="chart"><h3>Outside spending over time</h3>${miniOutside(s)}</section><details class="data-disclosure"><summary>Same-period combined view & reporting notes</summary>${combinedBlock(s)}${shareBlock(s)}</details>`}<section id="live-records"></section>`;
  window.RecordLive.profile(s,pane.querySelector('#live-records'),['campaign-history','donor-sizes','pac','outside']);bindTips(pane);
}
function paneFinance(s,pane){
  if(s.office)return paneFinanceOffice(s,pane);
  const c=s.camp, o=s.out;
  pane.innerHTML=`
  <h2>Money &amp; Influence</h2>
  <p class="intro">Where campaign receipts come from and what outside groups spend. Each keeps its own reporting period.</p>${points([['Campaign funds',`What ${esc(s.short)}'s own committee raised and reported to the FEC.`],['Outside spending','Money other groups spent on the race on their own. The campaign never receives it.']])}
  <nav class="jump small">${c.missing?'':'<a href="#f-map">Money map</a>'}<a href="#f-glance">Funding mix</a><a href="#f-pac">PAC contributions</a><a href="#f-out">Outside spending</a><a href="#f-items">Every filing</a></nav>
  ${moneyMapBlock(s,{bundled:DATA.bundled?.people?.[s.id],groups:{...Object.fromEntries((DATA.groupPos||[]).map(g=>[g.key,g.org])),...(DATA.bundled?.names||{})},categories:DATA.categories||{},pacNames:DATA.pacNames||[],pacType:i=>pacTypeOf(DATA,i),about:(n,k)=>ORGS.about(n,k,true),...pkPeriodOpts()})}
  <div id="f-glance">${ovMoney(s,true)}</div>
  <details class="data-disclosure"><summary>Selected researched funders</summary>${researchedFunders(s)}</details>
  <details class="data-disclosure"><summary>Campaign and outside-money comparison charts</summary><div id="f-sum">${fundingPanels(s)}</div>${scaleChart(s,false)}</details>
  <h2 id="f-camp" style="margin-top:28px">Campaign funds raised</h2>
  ${c.missing?`<div class="note"><b>No FEC financial report yet.</b> ${esc(c.note)} <a href="${fecCandUrl(s.fecCand)}" target="_blank" rel="noopener">FEC candidate page ↗</a></div>`:`
  <p class="small muted" style="margin:4px 0 0">${esc(c.cmte||'Campaign committee')} (${esc(c.cmteId)}) · FEC two-year summary, ${period(c.start,c.end)} · <a href="${esc(c.src)}" target="_blank" rel="noopener">source ↗</a></p>
  <details class="data-disclosure"><summary>Campaign totals & reporting details</summary>${tiles([
    ['Campaign funds raised',fmt$(c.receipts),period(c.start,c.end)],
    ['Small donors',fmt$(c.unitemized),c.unitemized==null?'not broken out':`${pct(c.unitemized,c.receipts)}% of campaign funds (gifts of $200 or less)`],
    [term('pac','From PACs'),fmt$(c.pac),`${pct(c.pac,c.receipts)}% of campaign funds`],
    ['Spent · cash on hand',c.disbursements==null?fmt$(c.cash):`${fmt$(c.disbursements)} · ${fmt$(c.cash)}`,`cash on ${fmtDate(c.end)}${c.debts?` · debts ${fmt$(c.debts)}`:''}`],
  ])}</details>
  ${c.selfShare>20?`<div class="note" style="margin-bottom:12px"><b>Mostly self-funded so far.</b> ${fmtFull(c.self)} (${c.selfShare}%) of ${esc(s.short)}'s campaign funds are the candidate's own loans or contributions${c.debts?`; the committee reports ${fmtFull(c.debts)} in debts`:''}.</div>`:''}
  ${c.itemized==null?'<p class="small muted" style="margin:8px 0 0">The itemized/unitemized split is not available for this committee.</p>':''}`}
  <h2 id="f-pac" style="margin-top:28px">${term('pac','PAC contributions to the campaign')}</h2>
  <p class="small muted" style="margin:4px 0 10px">Part of campaign funds raised. Each row is one contribution, as listed on FEC Schedule A, line 11C.</p>
  ${pacCoverage(s)}
  <details class="data-disclosure" data-chart-refresh><summary>PAC sectors and FEC types</summary>${pacSectors(s)}${pacKinds(s)}</details>
  <div id="pachost"></div>
  ${conduitBlock(s)}
  <h2 id="f-out" style="margin-top:28px">Outside spending (${term('ie','independent expenditures')})</h2>
  <p class="small" style="margin:4px 0 0;color:var(--ink-2);max-width:78ch">Spending by ${term('superpac','super PACs')}, other outside groups and party committees that support or oppose a candidate without working with the campaign.</p>
  <div style="margin:0 0 10px">${points([['Covers',`General-election spending only, ${period(o.start,o.end)}.`],['Source',`${esc(IE.source)} <a href="${fecIeUrl(s.fecCand)}" target="_blank" rel="noopener">FEC independent expenditures for ${esc(s.short)} ↗</a>`],o.excludedPre.n&&['Left out, filed late',`${fmtFull(o.excludedPre.amount)} in ${o.excludedPre.n} items dated before 2025. This is 2024-election spending.`],o.dupRemoved.n&&['Left out, filed twice',`${fmtFull(o.dupRemoved.amount)} in ${o.dupRemoved.n} items identical in every field, including the transaction ID. The latest filing is kept.`],o.uncertain&&['Marked',`${o.uncertain} items whose election type is unclear.`]],'small')}</div>
  ${o.incomplete.map(t=>`<div class="note" style="margin-bottom:10px"><b>Incomplete data:</b> ${esc(t)}</div>`).join('')}
  ${o.possibleRepeat?`<div class="note" style="margin-bottom:10px"><b>Possible repeats:</b> ${fmtFull(o.possibleRepeat)} of the totals above is in items that match another filing in every detail except the transaction ID. They may be the same spending reported twice, so the totals may be up to that much too high. They are marked "Possible repeat" in the item list.</div>`:''}
  ${o.pinned?`<p class="small muted" style="margin:0 0 10px"><b>Date capped:</b> ${o.pinned} items were filed ahead with a date of Sept. 30 or later. They are dated Sept. 30 here.</p>`:''}
  ${o.others.length?`<div class="note" style="margin-bottom:10px"><b>Spending on other candidates in this race:</b> listed separately, and not counted for or against ${esc(s.short)}. ${o.others.map(x=>`${esc(candName(x.cand))} (${x.O?fmtFull(x.O)+' opposing':''}${x.O&&x.S?', ':''}${x.S?fmtFull(x.S)+' supporting':''})`).join('; ')}.</div>`:''}
  ${o.multi&&o.rivals.length?`<div class="note" style="margin-bottom:10px"><b>Aimed at ${esc(s.short)}'s rivals (not credited to ${esc(s.short)}):</b> ${o.rivals.map(x=>`${esc(candName(x.cand))}: ${fmtFull(x.S)} supporting, ${fmtFull(x.O)} opposing`).join('; ')}.</div>`:''}
  <p class="small" style="margin:0 0 8px"><a href="#${s.id}-funders">How these groups' own published positions compare with ${esc(s.short)}'s votes →</a></p>
  ${outsideSectorBlock(s)}
  <h3 style="margin:14px 0 8px">By committee</h3>
  ${ieCommitteeTable(s)}
  <h3 id="f-items" style="margin:22px 0 8px">Every item</h3>
  <p class="small muted" style="margin:0 0 8px">Each outside-spending item as filed, with the date it went out and its FEC filing.</p>
  <div id="iehost"></div>
  <section id="live-records" style="margin-top:28px"></section>`;
  mountPacSectors(s);pacTable(s,$('#pachost'));
  ieItems(s,$('#iehost'));
  pane.querySelectorAll('[data-chart-refresh]').forEach(el=>el.addEventListener('toggle',()=>{if(el.open)mountPacSectors(s);}));hoverTips(pane);
  window.RecordLive.profile(s,$('#live-records'),['campaign','donor-sizes','pac','outside']);fillSizes(pane);
  pane.querySelectorAll('.jump a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t)t.scrollIntoView({behavior:'smooth',block:'start'});}));
  bindTips(pane);
}

// Someone in office who is not on the 2026 ballot: no 2026 campaign or outside money, so the analysis and the refreshed
// FEC, lobbying and contract records for the committee that still files.
function paneFinanceOffice(s,pane){
  pane.innerHTML=`
  <h2>Money &amp; Influence</h2>
  <p class="intro">${esc(s.short)} is not on the 2026 ballot.</p>${points([['Not shown','2025–26 campaign totals and outside spending. There is no race to compare.'],['Still filing',`${esc(s.cmteName||'The 2024 committee')} (${esc(s.fecCmte)}) still files with the FEC. Its totals, PAC contributions and donors by employer are under Latest official records, from the daily refresh.`]])}
  <p class="small" style="margin:0 0 6px"><a href="${fecCandUrl(s.fecCand)}" target="_blank" rel="noopener">FEC candidate page ↗</a> · <a href="${fecCmteUrl(s.fecCmte)}" target="_blank" rel="noopener">FEC committee page ↗</a></p>
  <p><a href="#${s.id}-connections">Open funder connections and analysis →</a></p>
  <section id="live-records" style="margin-top:28px"></section>`;
  hoverTips(pane);
  window.RecordLive.profile(s,$('#live-records'),['campaign','campaign-history','donor-sizes','pac','outside','donorOrgs','outside-groups']);
  bindTips(pane);
}

// ---------- records (stage 5): congressional, state legislative and other records kept in separate, labeled sections ----------
const realVotes=(s,V)=>V.filter(v=>s.id in v.pos&&!/not in office/i.test(v.pos[s.id]));
function evidenceOf(s){
  const sv=realVotes(s,DATA.votes).length, hv=realVotes(s,DATA.hvotes).length, st=s.stateRecord?s.stateRecord.items.length:0;
  let kind,label;
  if(!s.cand||s.recordType==='senator'||s.ideoKind==='house'){
    const ch=(!s.cand&&s.chamber==='H')||s.ideoKind==='house'?'House':'Senate', n=ch==='House'?hv:sv;
    kind='us';label=`U.S. ${ch} votes (${n} key roll calls) and a career ideology score`;
  } else if(s.recordType==='former_member_of_congress'){kind='former';label=`Former member of Congress: ${s.record.length} documented votes or bills${sv?`, plus ${sv} key Senate roll calls`:''}`;}
  else if(s.recordType==='state_legislator'){kind='state';label=`State legislature: ${s.record.length} documented votes or bills`;}
  else if(s.recordType==='executive'){kind='exec';label=`Executive office: ${s.record.length} official actions (no legislative votes in that office)`;}
  else {kind='none';label=`No voting record: ${s.record.length} documented public actions`;}
  if(st&&s.recordType!=='state_legislator')label+=`; earlier state legislative service: ${st} documented item${st===1?'':'s'}`;
  else if(s.stateRecord&&!st&&s.recordType!=='state_legislator')label+='; earlier state legislative service (no votes could be sourced)';
  return {kind,label};
}
function evidenceNote(list){
  const k=[...new Set(list.map(s=>evidenceOf(s).kind))];
  if(k.length<2)return '';
  const N={us:'U.S. congressional votes',former:'a past congressional record',state:'state legislative votes',exec:'official actions in executive office',none:'documented public actions without a voting record'};
  return `Different kinds of evidence. ${list.map(s=>`${esc(s.short)}'s record is ${N[evidenceOf(s).kind]}`).join('; ')}. These records can't be compared directly, and fewer items doesn't mean a better or worse record.`;
}
function senateVoteList(s){
  const V=DATA.votes.filter(v=>s.id in v.pos);
  const n=realVotes(s,DATA.votes).length;
  if(!n)return '';
  return `<h3 style="margin-top:26px">Key U.S. Senate votes</h3><p class="small muted" style="margin:4px 0 8px">The same ${V.length} roll calls shown for the other senators, each linked to the official tally. ${esc(s.short)} cast ${n} of them${V.length>n?`; "Not in office" marks votes cast when ${esc(s.short)} was not a senator`:''}.</p>
  <div>${V.slice().sort((x,y)=>y.date.localeCompare(x.date)).map(v=>{const p=v.pos[s.id]||'—';return `<div class="vote"><div class="d">${v.date}</div><div><div class="t"><a href="${voteUrl(v)}" target="_blank" rel="noopener">${esc(v.short)}</a></div><div class="s">${esc(v.issue)} · ${esc(v.result)}</div><div class="s muted">${esc(v.area)}</div></div><div class="pos"><span class="chip ${posClass(p)}">${esc(p)}</span></div></div>`}).join('')}</div>`;
}
// The "Before Congress" state legislative record (since Dec. 6, 2026; the saved bills since Dec. 2): where and when they
// served, the reviewed highlights with their own votes on those bills, the bills they were listed as a sponsor on that
// reached a floor vote (Rule 1, public/state-record.js), their votes on the bills that count in Ideology, and every bill,
// with filters, 10 at a time. Someone whose bills haven't been read shows "Waiting", never a clean record. Never graded.
const SB_SHOW=10;
const stateSvc=s=>window.STATE_SERVICE?.people?.[s.id]||null;
const hasStateRecord=s=>!!(s.stateRecord||(s.stateLeg||[]).length||s.recordType==='state_legislator'||stateSvc(s));
// [first, last] year of their state service, from the reviewed record, the members-elect build or Wikidata.
function stateYears(s){
  const sv=s.stateRecord?.service||[],ys=sv.flatMap(x=>[Number(x.start),Number(x.end)||null]).filter(Boolean);
  if(ys.length)return [Math.min(...ys),Math.max(...ys)];
  if(s.stateLegYears?.[1])return s.stateLegYears;
  const w=stateSvc(s);return w?.from&&w?.to?[w.from,w.to]:null;
}
function stateServiceLines(s){
  const w=stateSvc(s);
  if(s.stateRecord?.service?.length)return `<ul class="list small" style="margin:6px 0 10px">${s.stateRecord.service.map(x=>`<li><b>${esc(x.chamber)}</b>${x.district?`, District ${esc(x.district)}`:''}, ${esc(x.start)}–${esc(x.end)}${x.roles?` (${esc(x.roles)})`:''} ${x.src?`<a href="${esc(x.src.u)}" target="_blank" rel="noopener">source ↗</a>`:''}</li>`).join('')}</ul>`;
  if((s.stateLeg||[]).length&&Array.isArray(s.stateLeg))return `<ul class="list small" style="margin:6px 0 10px">${s.stateLeg.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>${s.stateLegSrc?`<p class="small muted" style="margin:-4px 0 10px"><a href="${esc(s.stateLegSrc.u)}" target="_blank" rel="noopener">${esc(s.stateLegSrc.t)} ↗</a></p>`:''}`;
  if(w)return `<ul class="list small" style="margin:6px 0 10px"><li><b>${esc(w.chambers.join(' and '))}</b>${w.from?`, ${w.from}${w.to&&w.to!==w.from?`–${w.to}`:''}`:', years not recorded'} <a href="${esc(w.src.u)}" target="_blank" rel="noopener">${esc(w.src.t)} ↗</a></li></ul>`;
  return '';
}
const SB_ROLE={sponsor:'Listed sponsor',cosponsor:'Cosponsored'};
const sbVotes=b=>(b?.v||[]).map(([d,o,m])=>`<div class="s"><span class="sb-${o==='yes'?'y':'n'}">Voted ${esc(o)}</span>${m?` on ${esc(m)}`:''}${d?` · ${esc(fmtDate(d))}`:''}</div>`).join('');
// A reviewed item, with the matching saved bill's role, link and their votes on it when the record has them.
function stateItemRow(it,bill){
  const kindN={vote:'Recorded vote',authored:'Bill authored',sponsored:'Bill sponsored',cosponsored:'Co-sponsored',leadership:'Leadership post'};
  return `<div class="vote"><div class="d">${esc(it.date||'')}</div><div><div class="t">${esc(it.title)}</div><div class="s">${esc(it.summary||'')}</div>${it.result?`<div class="s"><b>Result:</b> ${esc(it.result)}</div>`:''}<div class="s muted">${esc(kindN[it.kind]||it.kind)}${it.session?' · '+esc(it.session):''} · ${esc(it.area||'')}${it.areaWhy?` <span class="term" tabindex="0" data-tip="Why this policy area: ${esc(it.areaWhy)}">why this area?</span>`:''}${it.src?` · <a href="${esc(it.src.u)}" target="_blank" rel="noopener">${esc(it.src.t)} ↗</a>`:''}</div>
    ${bill?`<div class="s sb-from"><b>${esc(SB_ROLE[bill.r]||'Voted on')}</b> in the bill record${bill.u?` · <a href="${esc(bill.u)}" target="_blank" rel="noopener">${esc(`${bill.s} ${bill.i} (${bill.y})`)} ↗</a>`:''}${bill.v?.length?'':' · no deciding vote recorded'}</div>${sbVotes(bill)}`:''}</div><div class="pos"><span class="chip ${posClass(it.position)}">${esc(it.position||'')}</span></div></div>`;
}
function mountStateBills(s,host){
  if(!host)return;
  // Members, members-elect and former members served there before Congress; a governor or state legislator running didn't.
  const name=s.short||s.name,before=!s.cand||!!s.elect||['member_of_congress','senator','former_member_of_congress'].includes(s.recordType);
  const kicker=before?'Before Congress · state legislature · not part of any grade':'State legislature · not a congressional record';
  fetch(`/state-records/${encodeURIComponent(s.id)}.json`,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(rec=>{
    if(!host.isConnected)return;
    const sr=s.stateRecord,B=rec?.bills||[],w=stateSvc(s);
    const state=w?.state||Object.entries(B.reduce((t,b)=>(t[b.s]=(t[b.s]||0)+1,t),{})).sort((a,b)=>b[1]-a[1])[0]?.[0]||null;
    const ranking=sr?.stateIdeology?`<p class="small" style="margin:0 0 10px"><b>Published ranking:</b> ${esc(sr.stateIdeology.text)} <a href="${esc(sr.stateIdeology.src.u)}" target="_blank" rel="noopener">${esc(sr.stateIdeology.src.t)} ↗</a> <span class="muted">(state-legislature ranking; not comparable with congressional scores)</span></p>`:'';
    const reviewed=(sr?.items||[]).length?`<h4 class="st-sub" style="margin-top:16px">Reviewed highlights</h4>${B.length?`<p class="small muted" style="margin:2px 0 6px">Picked and summarized by hand${sr.items.some(it=>billForItem(it,B,state))?`, with ${esc(name)}'s own votes from the bill record where it has them`:''}.</p>`:''}${sr.items.map(it=>stateItemRow(it,B.length?billForItem(it,B,state):null)).join('')}`:'';
    // The hand review's search came before the bill record was read; with bills, it's labeled so its "not found" isn't read as the record's.
    const searched=sr?.searched?`<p class="small muted" style="margin-top:8px"><b>${B.length?'What the hand review searched, before the bill record was read':'What was searched'}:</b> ${esc(sr.searched)}</p>`:'';
    const head=`<div class="kicker">${esc(kicker)}</div><h3 style="margin-top:4px">State legislative record</h3>${stateServiceLines(s)}${ranking}`;
    if(!B.length){
      const wn=waitingNote(name,stateYears(s),{read:!!rec});
      host.innerHTML=`${head}${reviewed}<div class="note sb-wait"><b>${esc(wn.head)}</b> ${esc(wn.body)}</div>${searched}<div class="sb-live"></div>`;
      // No saved copy yet: the refresh's live state record, if it has one.
      if((s.stateLeg||[]).length||s.recordType==='state_legislator')window.RecordLive?.profile(s,host.querySelector('.sb-live'),['stateBills']);
      bindTips(host);return;
    }
    const QB=Object.fromEntries((QUESTIONS.questions||[]).map(q=>[q.id,q])),ROLE=SB_ROLE;
    const F=[['all','All',()=>true],['sponsor','Listed sponsor',b=>b.r==='sponsor'],['cosponsor','Cosponsored',b=>b.r==='cosponsor'],['voted','Voted on',b=>!!b.v],['tagged','Counts in Ideology',b=>!!b.q]];
    const c=recordCounts(B),n=Object.fromEntries(F.map(([k,,f])=>[k,B.filter(f).length])),years=stateYears(s);
    const tags=b=>(b.q||[]).map(([q,side])=>QB[q]?`<div class="s"><span class="sb-tag">Counts in Ideology: “${esc(QB[q].label||QB[q].q)}” (the bill takes the ${esc(QB[q].sides[side])} side)</span></div>`:'').join('');
    const row=b=>`<div class="vote sb-row"><div class="d">${esc(fmtDate(b.d))}</div><div>
      <div class="t">${b.u?`<a href="${esc(b.u)}" target="_blank" rel="noopener">${esc(b.t)}</a>`:esc(b.t)}</div>
      <div class="s">${esc(`${b.s} ${b.i} (${b.y})`)} · <b>${esc(ROLE[b.r]||(b.v?'Voted on':'Listed'))}</b></div>
      ${sbVotes(b)}${tags(b)}
    </div></div>`;
    const fb=floorBills(B),kv=keyVotes(B);
    const floor=fb.length?`<h4 class="st-sub" style="margin-top:18px">Bills ${esc(name)} was listed as a sponsor on that reached a floor vote</h4>
      <p class="small muted" style="margin:2px 0 6px">${fb.length} of the ${c.sponsoredBills} bills ${esc(name)} was listed on as a sponsor${c.resolutions?`, not counting ${c.resolutions} resolution${c.resolutions===1?'':'s'} (commendations and the like)`:''}. The ${Math.min(5,fb.length)} newest:</p>${fb.slice(0,5).map(row).join('')}`:'';
    const key=kv.length?`<h4 class="st-sub" style="margin-top:18px">Key votes</h4><p class="small muted" style="margin:2px 0 6px">Votes on the state bills tagged to an Ideology issue question${kv.length>5?`: the 5 newest of ${kv.length}`:''}.</p>${kv.slice(0,5).map(row).join('')}`:'';
    host.innerHTML=`${head}
      <p class="sb-stats"><b>${c.bills.toLocaleString('en-US')}</b> bills · <b>${c.sponsor.toLocaleString('en-US')}</b> listed as sponsor · <b>${c.cosponsor.toLocaleString('en-US')}</b> cosponsored · <b>${c.votes.toLocaleString('en-US')}</b> votes that decided a bill · <b>${n.tagged}</b> count in Ideology${years?` · ${years[0]}–${years[1]}`:''}</p>
      ${reviewed}${floor}${key}
      <details class="st-more sb-all-bills"${reviewed||floor||key?'':' open'}><summary><b>All ${c.bills.toLocaleString('en-US')} state bills and votes</b></summary>
      <div class="kw-filters sb-filters" role="group" aria-label="Show bills">${F.filter(([k])=>k==='all'||n[k]).map(([k,l],i)=>`<button type="button" class="kw-chip${i?'':' on'}" data-f="${k}" aria-pressed="${i?'false':'true'}">${esc(l)} ${n[k].toLocaleString('en-US')}</button>`).join('')}</div>
      <div class="sb-list"></div><div class="sb-more-row"></div></details>
      <p class="small muted">Sources: Open States and LegiScan, refreshed monthly, matched by the legislator's ID in those records and the years served. ${B.some(b=>!b.r)?`Listed: the bills ${esc(name)} sponsored or cosponsored, and the other bills on the issue questions they voted on.`:`Listed: the bills ${esc(name)} sponsored or cosponsored, with their votes on them; their votes on other bills aren't collected yet.`} "Listed sponsor" means the record lists them as a sponsor; in some states, Alabama among them, everyone who signs on is listed, so it doesn't mean they wrote the bill. Only votes that decide a bill are shown (passage, third reading, enactment, concurring with the other chamber, a veto override), not amendments or motions to table or postpone. A bill counts in Ideology once it's tagged to the issue question it decides. None of this counts toward a grade.</p>${searched}`;
    const list=host.querySelector('.sb-list'),more=host.querySelector('.sb-more-row');let f='all',shown=SB_SHOW;
    const draw=()=>{const L=B.filter(F.find(x=>x[0]===f)[2]);list.innerHTML=L.slice(0,shown).map(row).join('');
      more.innerHTML=L.length>shown?`<button type="button" class="qt-more sb-more">Show ${Math.min(20,L.length-shown)} more →</button> <button type="button" class="qt-more sb-all">Show all ${L.length.toLocaleString('en-US')}</button>`:'';
      more.querySelector('.sb-more')?.addEventListener('click',()=>{shown+=20;draw();});more.querySelector('.sb-all')?.addEventListener('click',()=>{shown=L.length;draw();});};
    host.querySelectorAll('.sb-filters .kw-chip').forEach(b=>b.addEventListener('click',()=>{host.querySelectorAll('.sb-filters .kw-chip').forEach(c=>{const o=c===b;c.classList.toggle('on',o);c.setAttribute('aria-pressed',o?'true':'false');});f=b.dataset.f;shown=SB_SHOW;draw();}));
    draw();bindTips(host);
  });
}
function recordHeading(s){
  return {state_legislator:'State legislative record',executive:'Record in executive office',member_of_congress:'Bills sponsored in Congress',senator:'Bills sponsored in the Senate',former_member_of_congress:'Record in Congress',none:'Other documented record (no voting record)'}[s.recordType]||'Documented record';
}
function recordKicker(s){
  return {state_legislator:'State legislative record · not a congressional record',executive:'Executive or appointed office · not a voting record',member_of_congress:'Congressional record',senator:'Congressional record',former_member_of_congress:'Congressional record (past service)',none:'Documented actions and commitments · no voting record'}[s.recordType]||'';
}
// ---------- voter alignment (stage 7): a comparison with the viewer's own choices, never a quality rating ----------
const ISS=DATA.issues, ISSBY=Object.fromEntries(ISS.map(i=>[i.id,i]));
const RECT=ACTION_TYPES;
const TYPEL=DATA.typeLabel;
const WLAB=Object.fromEntries(IMPORTANCE);
const ALKEY='crc-align-v2';
// Your answers, by question: {side: 'A' (sides[0]) or 'B', w: importance 1–5}; an unanswered question is left out. (A
// "Skip" saved before Nov. 25, 2026, {neutral: true}, is dropped on load: it counted as nothing, as no answer does.) Answers
// saved before the questions replaced the 16 issues carry over to the question that took each one over (importance
// Low 2, Medium 3, High 5).
let PROF=(()=>{try{const v=JSON.parse(localStorage.getItem(ALKEY)||'null');if(v&&v.issues)return v}catch(e){}
  try{const old=JSON.parse(localStorage.getItem('crc-align-v1')||'null'),out={issues:{}};
    for(const [k,p] of Object.entries(old?.issues||{})){const m=LEGACY_ISSUES[k];if(!m||!p?.side||!QISSBY[m[0]])continue;out.issues[m[0]]={side:(p.side==='A'?m[1]:1-m[1])===0?'A':'B',w:({1:2,2:3,3:5})[p.w]||3};}
    return out;}catch(e){}return {issues:{}}})();
// (a "Skip" saved before Nov. 25, 2026 is neutral: true; a Neutral answer since is neutral: 2, kept as answered)
for(const [k,p] of Object.entries(PROF.issues||{}))if(p?.neutral!==2&&!p?.side)delete PROF.issues[k];
function saveProf(){try{localStorage.setItem(ALKEY,JSON.stringify(PROF))}catch(e){}}
const chosenIssues=()=>QISS.filter(i=>PROF.issues[i.id]&&PROF.issues[i.id].side&&PROF.issues[i.id].w>0);
// Example starting points: labeled by their content only. Every choice can be changed.
const EXAMPLES=[
  {name:'Health coverage, abortion access, climate',set:{'affordable-care-act':['A',5],abortion:['B',5],'climate-regulations':['A',3],'union-rights':['A',2],tariffs:['B',2]}},
  {name:'Lower taxes, border security, gun rights',set:{'tax-the-rich':['B',5],'border-security':['A',5],'gun-purchase-limits':['B',3],'voter-id':['A',3],'school-vouchers':['A',2]}},
  {name:'Ukraine aid, war-powers limits, fewer tariffs',set:{'ukraine-aid':['A',5],'war-powers':['A',3],tariffs:['B',3],'reject-electoral-votes':['B',2],'chips-industry':['A',2]}},
];
// Your match with one record (public/question-scores.js matchFrom): agreement on each question you answered that is on
// their record, weighted by its importance. rows: [{q, i (the question), pr (your answer), s, word, agree, status}].
function scoreFor(s){
  const ch=chosenIssues();
  // (a "strongly" answer counts 1.5 times its importance)
  const r=matchFrom(Object.fromEntries(ch.map(i=>[i.id,{side:PROF.issues[i.id].side==='A'?0:1,w:PROF.issues[i.id].w*(PROF.issues[i.id].strong?1.5:1)}])),qstOf(s),QUESTIONS.questions);
  r.rows.forEach(x=>{x.i=QISSBY[x.q.id];x.pr=PROF.issues[x.q.id];});
  return r;
}
function scoreBadge(r){
  if(!r.nChosen)return '<span class="muted">Set your priorities</span>';
  if(r.score==null)return `<span class="chip ghost" data-tip="Their record covers ${r.nCov} of your ${r.nChosen} answered questions (${Math.round(r.covW/r.totW*100)||0}% of your importance). A match needs at least ${r.need} and half your importance.">Not on record</span>`;
  return `<span class="alscore"><b>${r.score}%</b> match</span>`;
}
function evidenceMix(s){
  const n=Object.values(qstOf(s)).filter(x=>x.s!=null).length;
  return n?`a stance on ${n} of the ${QISS.length} questions`:'no stance on the questions yet';
}
function sideLabel(i,side){return side==='A'?ISSBY[i].A:ISSBY[i].B}
// Your answer to a statement, as a place on the scale: 2 strongly agree … −2 strongly disagree; null when unanswered.
// It's kept as the question's side (A or B), the importance, and strong: true for "strongly"; Neutral is neutral: 2.
const LIKERT=[[2,'Strongly agree'],[1,'Agree'],[0,'Neutral'],[-1,'Disagree'],[-2,'Strongly disagree']],LIKERT_WORD=Object.fromEntries(LIKERT);
function ansOf(id){const p=PROF.issues[id],q=QISSBY[id];if(!p||!q)return null;if(p.neutral===2)return 0;if(!p.side)return null;
  const k=p.side==='A'?0:1;return (k===(q.agree??0)?1:-1)*(p.strong?2:1);}
function setAns(id,a){const q=QISSBY[id],p=PROF.issues[id];
  if(a==null)delete PROF.issues[id];else if(a===0)PROF.issues[id]={neutral:2};
  else{const k=a>0?(q.agree??0):1-(q.agree??0);PROF.issues[id]={side:k===0?'A':'B',w:p?.w||3,...(Math.abs(a)===2?{strong:true}:{})};}}
const ansWord=id=>LIKERT_WORD[ansOf(id)]||'';
function qSide(i){return ansWord(i);}
// Your positions, on the questions with coded bills and votes (the rest are in My alignment).
function builderHTML(){
  return `<div class="albuild">
    <div class="row" style="margin-bottom:10px"><span class="small muted">Start from an example (you can change every choice):</span>${EXAMPLES.map((x,k)=>`<button class="pill" data-ex="${k}">${esc(x.name)}</button>`).join('')}<button class="pill ghostb" data-ex="clear">Clear all</button></div>
    <p class="small muted" style="margin:0 0 8px">The ${QISS.filter(i=>QCODED[i.id]).length} questions with bills and votes coded so far. All ${QISS.length} are in <a href="#align">My alignment</a>. Click an answer again to clear it.</p>
    ${QISS.filter(i=>QCODED[i.id]).map(i=>{const pr=PROF.issues[i.id]||{};return `<div class="alrow" data-i="${i.id}">
      <div class="alq"><b>${issIcon(i.cat)}${esc(i.statement)}</b></div>
      <div class="seg alside" role="group" aria-label="${esc(i.statement)}: your answer">${LIKERT.map(([a,l])=>`<button data-a="${a}" class="${ansOf(i.id)===a?'active':''}">${l}</button>`).join('')}</div>
      <label class="alw small">Importance <select data-w aria-label="${esc(i.statement)}: importance">${IMPORTANCE.map(([w,l])=>`<option value="${w}" ${(pr.w||3)===w?'selected':''}>${l}</option>`).join('')}</select></label>
    </div>`}).join('')}
  </div>`;
}
function bindBuilder(root,onChange){
  root.querySelectorAll('.alrow').forEach(r=>{
    const id=r.dataset.i;
    r.querySelector('.alside').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const w=+r.querySelector('select').value;const a=+b.dataset.a,off=ansOf(id)===a;setAns(id,off?null:a);if(PROF.issues[id]?.side)PROF.issues[id].w=w;r.querySelectorAll('.alside button').forEach(x=>x.classList.toggle('active',!off&&x===b));saveProf();onChange();});
    r.querySelector('select').addEventListener('change',e=>{if(PROF.issues[id]){PROF.issues[id].w=+e.target.value;saveProf();onChange();}});
  });
  root.querySelectorAll('[data-ex]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.ex;PROF={issues:{}};if(k!=='clear')Object.entries(EXAMPLES[+k].set).forEach(([i,[s,w]])=>PROF.issues[i]={side:s,w});saveProf();onChange(true);}));
}
const ALNOTE=`<div class="note small" style="margin:10px 0">${points([['What this is','A comparison between the positions <i>you</i> pick and each candidate\'s documented record.'],['What it is not','A rating of how good a candidate is. It covers only the questions on their record.'],['Evidence used','Votes, bills, amendments and cosponsorships on each question, and statements (3 points each, not counted when a later vote went the other way), one credit per bill.'],['When a score shows','Their record has to cover at least three of the questions you answered (all of them, if you answered fewer) and at least half of your total importance; a question is on their record with at least 3 points on it. Otherwise you see "Not on record", never a zero.']])}<p style="margin:6px 0 0"><a href="#method">How it is calculated</a></p></div>`;
// ---------- My alignment: a five-point quiz over the issue list. Each answer is saved as a side and an importance:
// each statement answered from strongly agree to strongly disagree (a "strongly" answer counts 1.5 times); Neutral is
// answered but not counted. ----------
// The categories (public/questions.json), with a color from the earlier groups and an icon.
const AL_CLASS={economic:'econ',healthcare:'econ',housing:'econ',infrastructure:'econ',transportation:'econ',social:'rights',criminal:'rights',education:'rights',guns:'rights',immigration:'imm',electoral:'imm',foreign:'foreign','national-security':'foreign',environmental:'env',science:'env',technology:'gov',governance:'gov'};
const AL_ICON=ISSUE_ICON;
const AL_GROUPS=QUESTIONS.categories.map(c=>[c.id,c.name,AL_ICON[c.id]||'•']);
const AL_GBY=Object.fromEntries(AL_GROUPS.map(g=>[g[0],g]));
// Each category's key questions (question-scores.js keyQuestions); the rest are under "Other" in the category's view.
const AL_KEY=keyQuestions(QUESTIONS.questions,QCODED);
// mixed order for "All questions": one from each category in turn, the key questions first and then the others
const AL_ORDER=(()=>{const mix=list=>{const by=AL_GROUPS.map(([g])=>list.filter(i=>i.group===g)),out=[],max=Math.max(0,...by.map(l=>l.length));for(let k=0;k<max;k++)by.forEach(l=>{if(l[k])out.push(l[k])});list.forEach(i=>{if(!out.includes(i))out.push(i)});return out;};
  return [...mix(QISS.filter(i=>AL_KEY.has(i.id))),...mix(QISS.filter(i=>!AL_KEY.has(i.id)))];})();
const AL_PAGE=5;
let alView={g:'',page:0};const alOpen={};
const alPick=id=>ansOf(id)??-9;           // −9: not answered
const alAnswered=()=>QISS.filter(i=>ansOf(i.id)!=null).length;
// (how many bills, amendments and roll calls are coded to each question: public/question-stances.json "coded")
function alTied(i){
  const n=QCODED[i.id]||0;
  return n?`Compared with ${n} coded bill${n===1?'':'s'}, amendment${n===1?'':'s'} and roll call${n===1?'':'s'}, and statements where they exist.`:'No bills or votes coded to this question yet; compared with statements where they exist, so most records read "Not on record" for now.';
}
function alCard(i){
  const [g,label,icon]=AL_GBY[i.group]||['','Other','•'],cls=AL_CLASS[g]||'econ',n=AL_ORDER.indexOf(i)+1,k=alPick(i.id),p=PROF.issues[i.id]||{};
  const a=ansOf(i.id),v=p.w||3;
  return `<article class="al-q" data-i="${i.id}"><div class="al-qh"><span class="al-ic al-${cls}" aria-hidden="true">${icon}</span><span class="al-tag al-${cls}">${esc(label)}</span><span class="al-qn">Statement ${n} of ${QISS.length}</span></div>
    <h3 id="alq-${i.id}">${issIcon(i.cat)}${esc(i.statement)}</h3><p class="al-tied">${alTied(i)}</p>
    <div class="al-lk" role="radiogroup" aria-labelledby="alq-${i.id}">${LIKERT.map(([x,l])=>`<button type="button" role="radio" aria-checked="${a===x}" data-k="${x}" class="lk${x>0?'a':x<0?'d':'n'}${Math.abs(x)===2?' lks':''}"><i aria-hidden="true"></i>${l}</button>`).join('')}</div>
    ${a!=null&&a!==0?`<div class="al-imp"><span class="al-il" id="ali-${i.id}">How important? <b>${IMPORTANCE[v-1][1]}</b></span><div class="al-scale"><span class="al-track" aria-hidden="true"></span><span class="al-fill" aria-hidden="true" style="width:calc((100% - 36px) * ${(v-1)/4})"></span>
      <div class="al-dots" role="radiogroup" aria-labelledby="ali-${i.id}">${IMPORTANCE.map(([w,l])=>`<button type="button" role="radio" class="al-dot${w===v?' on':w<v?' done':''}" aria-checked="${w===v}" tabindex="${w===v?0:-1}" data-w="${w}" aria-label="${l}"><span aria-hidden="true">${l}</span></button>`).join('')}</div></div></div>
      <p class="al-hint">Click your answer again to clear it.</p>`:a===0?'<p class="al-hint">Neutral is saved but left out of your match. Click it again to clear it.</p>':''}</article>`;
}
function alList(){return alView.g?AL_ORDER.filter(i=>i.group===alView.g&&AL_KEY.has(i.id)):AL_ORDER.slice(alView.page*AL_PAGE,alView.page*AL_PAGE+AL_PAGE);}
// A category's other questions (its key ones are alList), behind a divider-style button that opens them in place.
const alOther=g=>AL_ORDER.filter(i=>i.group===g&&!AL_KEY.has(i.id));
const alOtherCount=g=>`${alOther(g).filter(i=>ansOf(i.id)!=null).length} answered`;
function alOtherHTML(g){
  const rest=alOther(g);if(!rest.length)return '';
  const name=AL_GBY[g][1],open=!!alOpen[g];
  return `<div class="al-more"><button type="button" class="al-mbtn" data-more="${g}" aria-expanded="${open}" aria-controls="al-other"><span class="al-pm" aria-hidden="true">${open?'−':'+'}</span><span>${open?`Hide the ${rest.length} other ${esc(name)} questions`:`Show ${rest.length} other ${esc(name)} questions`}</span><span class="al-mn">${alOtherCount(g)}</span></button></div>`
    +(open?`<div class="al-oin" id="al-other"><span class="al-olabel">Other ${esc(name)} questions · fewer bills and votes coded to them · they count the same if you answer them</span>${rest.map(alCard).join('')}</div>`:'');
}
// "Your matches so far": the closest records to your answers, or flipped to the furthest ("mismatches").
let alLiveMode='match', alLiveCh='';
function alLive(){
  const mis=alLiveMode==='mismatch', chName={S:'Senate',H:'House'}[alLiveCh]||'', title=`Your ${chName?chName+' ':''}${mis?'mismatches':'matches'} so far`;
  const sw=`<div class="seg al-seg" role="group" aria-label="Show matches or mismatches"><button type="button" data-m="match" class="${mis?'':'active'}" aria-pressed="${!mis}">Top matches</button><button type="button" data-m="mismatch" class="${mis?'active':''}" aria-pressed="${mis}">Top mismatches</button></div>`;
  const sw2=`<div class="seg al-seg" role="group" aria-label="Which races">${[['','All'],['S','Senate'],['H','House']].map(([c,l])=>`<button type="button" data-c="${c}" class="${alLiveCh===c?'active':''}" aria-pressed="${alLiveCh===c}">${l}</button>`).join('')}</div>`;
  const counted=chosenIssues().length;
  if(!counted)return `<h4>${title}</h4>${sw}${sw2}<p class="small muted" style="margin:0">Answer a few questions to see how every candidate compares.</p>`;
  const rows=ALL.filter(s=>!alLiveCh||s.chamber===alLiveCh).map(s=>({s,r:scoreFor(s)})), graded=rows.filter(x=>x.r.score!=null);
  // matches are records at 50% or more of your answers, mismatches below 50%, so neither list borrows from the other
  const pool=graded.filter(x=>mis?x.r.score<50:x.r.score>=50).sort((a,b)=>(mis?a.r.score-b.r.score:b.r.score-a.r.score)||a.s.name.localeCompare(b.s.name));
  const list=pool.slice(0,6).map(({s,r})=>{const L=letter(r.score);return `<a class="al-lr" href="#${s.id}-match"><span class="chip ${s.party}">${s.party}</span><span class="al-ln">${esc(s.name)}<small>${esc(seatLabel(s))} ${s.chamber==='S'?'Senate':'House'}</small></span><b class="gr-${L}">${L}</b><span class="al-lp">${r.score}%</span></a>`}).join('');
  const where=chName?` in ${chName} races`:'';
  const empty=!graded.length?`No one${where} has enough evidence on your issues yet.`:mis?`No one${where} is below 50% on your answers yet.`:`No one${where} reaches 50% on your answers yet.`;
  return `<h4>${title}</h4>${sw}${sw2}${list||`<p class="small muted" style="margin:0">${empty}</p>`}
    <p class="al-foot">${pool.length?`${mis?'Lowest':'Top'} ${Math.min(6,pool.length)} of ${pool.length} ${mis?'below 50%, furthest from your answers first':'at 50% or more'} · `:''}${graded.length} graded${where}, ${rows.length-graded.length} not graded yet.${chName?` ${chName} races include challengers${DATA.races.some(r=>r.chamber===alLiveCh&&r.open)?' and nominees for open seats':''}.`:''} Based on your ${counted} answer${counted===1?'':'s'} (skipped questions aren't counted). A match needs their record on at least 3 of your answers and half your importance. <button type="button" class="al-link" id="al-all">See every candidate ↓</button></p>`;
}
function alResults(){
  const ch=chosenIssues();
  if(!ch.length)return '<div class="note">Answer at least one question to see how every candidate compares, race by race.</div>';
  return `<p class="small muted" style="margin:0 0 6px">Results for ${ch.length} question${ch.length===1?'':'s'}. Open a candidate for the question-by-question breakdown and every piece of evidence.</p>`+DATA.races.map(r=>{const C=r.keys.map(k=>byId[k]).filter(Boolean);return `<article class="race"><div class="rh"><h3>${esc(r.label)}</h3><span class="small muted">${r.open?'Open seat':DATA.election?'Incumbent ran':'Incumbent running'}</span></div>
    <div class="tablewrap"><table><thead><tr><th>Candidate</th><th>Compared with your choices</th><th>Evidence used</th></tr></thead><tbody>${C.map(s=>{const sc=scoreFor(s);return `<tr><td><a href="#${s.id}-match"><b>${esc(s.name)}</b></a> <span class="chip ${s.party}">${s.party}</span> ${decidedChip(outcomeOf(r,s.id))}</td><td>${sc.score==null?scoreBadge(sc):`<span class="alscore"><b class="gr-${gradeKey(sc.score)}">${letter(sc.score)}</b> <b>${sc.score}%</b> match</span>`}<div class="small muted">${sc.nCov} of ${sc.nChosen} of your issues have evidence</div></td><td class="small">${esc(evidenceOf(s).label)}<div class="muted">${esc(evidenceMix(s))}</div></td></tr>`}).join('')}</tbody></table></div>
    ${evidenceNote(C)?`<p class="small" style="margin:6px 0 0;color:var(--ink-2)"><b>Comparing records:</b> ${evidenceNote(C)}</p>`:''}</article>`}).join('');
}
function renderAlign(){
  const pages=Math.ceil(QISS.length/AL_PAGE);
  app.innerHTML=`
  <section class="al-hero">
    <svg class="al-dome" width="300" height="172" viewBox="0 0 330 190" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M165 10v22M158 32h14M150 60c0-14 7-26 15-28 8 2 15 14 15 28"/><path d="M118 96c0-24 21-40 47-40s47 16 47 40"/><path d="M108 96h114v10H108zM112 106v34M124 106v34M136 106v34M148 106v34M160 106v34M172 106v34M184 106v34M196 106v34M208 106v34M218 106v34"/><path d="M30 140h270v10H30zM40 150v30M290 150v30M30 180h270"/><path d="M60 150v30M80 150v30M100 150v30M230 150v30M250 150v30M270 150v30"/><path d="M95 140V122h140v18"/></svg>
    <h1>My <em>alignment</em></h1>
    <p class="al-lede">Pick your side on each question and how important it is to you. There are no right or wrong answers. Your answers are compared with every candidate's real votes, bills and statements, question by question.</p>
    <div class="al-feats">
      <div><span class="al-fi" aria-hidden="true">▤</span><div><b>${QISS.length} questions, tied to real votes</b><small>Each says how many bills and roll calls are coded to it</small></div></div>
      <div><span class="al-fi" aria-hidden="true">🔒</span><div><b>Your answers stay with you</b><small>Saved only in this browser</small></div></div>
      <div><span class="al-fi" aria-hidden="true">⚖</span><div><b>Not a rating of candidates</b><small>Same questions and rules for everyone</small></div></div>
    </div>
  </section>
  <div class="al-wrap">
    <nav class="al-cats" id="al-cats" aria-label="Question categories"></nav>
    <div class="al-main">
      <div class="al-top"><b id="al-pos"></b><span id="al-pct"></span></div>
      <div class="al-prog" aria-hidden="true"><i id="al-bar"></i></div>
      <div id="al-qs"></div>
      <div class="al-nav"><button type="button" class="al-btn" id="al-prev">← Previous</button><span class="small muted">Answer as many as you like; results update as you go</span><button type="button" class="al-btn p" id="al-next">Next →</button></div>
      <div class="al-ex"><span class="small muted">Or start from an example (you can change every answer):</span>${EXAMPLES.map((x,k)=>`<button class="pill" data-ex="${k}">${esc(x.name)}</button>`).join('')}<button class="pill ghostb" data-ex="clear">Clear all</button></div>
    </div>
    <aside class="al-box al-live" id="al-live" aria-live="polite"></aside>
    <aside class="al-box al-keep"><h4>💡 Keep in mind</h4>${points([['Importance','From Least to Most: a question set to Most counts five times as much as one set to Least. A "strongly" answer counts 1.5 times as much again.'],['Neutral','Saved as your answer but left out of your match.'],['Unanswered','A question you leave unanswered is left out and never counts against anyone. Click your answer again to clear it.'],['A match','Compares a record with your views. It is not a rating of the candidate.']])}</aside>
  </div>
  <section class="section" id="al-results" style="padding-top:8px"><h2>Every candidate, race by race</h2>${ALNOTE}<div id="alr"></div></section>`;
  const drawCats=()=>{$('#al-cats').innerHTML=[['','All questions','☰',QISS.length]].concat(AL_GROUPS.map(([g,l,ic])=>[g,l,ic,QISS.filter(i=>i.group===g).length])).map(([g,l,ic,n])=>{const done=(g?QISS.filter(i=>i.group===g):QISS).filter(i=>ansOf(i.id)!=null).length;return `<button type="button" class="al-cat${alView.g===g?' on':''}" data-g="${g}" aria-pressed="${alView.g===g}"><span class="al-ic${g?' al-'+(AL_CLASS[g]||'econ'):''}" aria-hidden="true">${ic}</span><span class="al-cl">${l}</span><span class="al-cn" title="${done} of ${n} answered">${n}</span></button>`}).join('');};
  const drawTop=()=>{const L=alList(),a=alAnswered();
    const rest=alView.g?alOther(alView.g).length:0;
    $('#al-pos').textContent=alView.g?`${AL_GBY[alView.g][1]} · ${L.length} ${rest?'key ':''}question${L.length===1?'':'s'}${rest?` + ${rest} other`:''}`:`Questions ${alView.page*AL_PAGE+1}–${alView.page*AL_PAGE+L.length} of ${QISS.length}`;
    $('#al-pct').textContent=`${a} of ${QISS.length} answered · ${Math.round(a/QISS.length*100)}% complete`;
    $('#al-bar').style.width=(a/QISS.length*100)+'%';
    const gi=AL_GROUPS.findIndex(g=>g[0]===alView.g);
    $('#al-prev').disabled=alView.g?false:alView.page===0;
    $('#al-next').textContent=alView.g?(gi<AL_GROUPS.length-1?`Next: ${AL_GROUPS[gi+1][1]} →`:'See my results ↓'):(alView.page<pages-1?'Next →':'See my results ↓');};
  const drawQs=()=>{$('#al-qs').innerHTML=alList().map(alCard).join('')+(alView.g?alOtherHTML(alView.g):'');};
  const drawBox=focus=>{$('#al-live').innerHTML=alLive();const b=$('#al-all');if(b)b.addEventListener('click',()=>$('#al-results').scrollIntoView({behavior:'smooth'}));if(focus){const f=$(`#al-live ${focus}`);if(f)f.focus();}};
  const drawLive=()=>{drawBox();$('#alr').innerHTML=alResults();bindTips(app);};
  $('#al-live').addEventListener('click',e=>{const m=e.target.closest('button[data-m]'),c=e.target.closest('button[data-c]');
    if(m&&m.dataset.m!==alLiveMode){alLiveMode=m.dataset.m;drawBox(`[data-m="${alLiveMode}"]`);}
    else if(c&&c.dataset.c!==alLiveCh){alLiveCh=c.dataset.c;drawBox(`[data-c="${alLiveCh}"]`);}});
  const all=()=>{drawCats();drawTop();drawQs();drawLive();};
  // the importance bar's dots move with the arrow keys too
  $('#al-qs').addEventListener('keydown',e=>{const d=e.target.closest('.al-dot'),step={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!d||!step)return;
    e.preventDefault();const id=d.closest('.al-q').dataset.i,p=PROF.issues[id];if(!p?.side)return;
    const w=Math.min(5,Math.max(1,(p.w||3)+step));if(w===p.w)return;p.w=w;saveProf();d.closest('.al-q').outerHTML=alCard(QISSBY[id]);$(`.al-q[data-i="${id}"] button[data-w="${w}"]`)?.focus();drawLive();});
  $('#al-qs').addEventListener('click',e=>{
    const m=e.target.closest('button[data-more]');if(m){alOpen[m.dataset.more]=!alOpen[m.dataset.more];drawQs();$(`button[data-more="${m.dataset.more}"]`)?.focus();return;}
    const b=e.target.closest('button[data-k],button[data-w]');if(!b)return;
    const card=b.closest('.al-q'),id=card.dataset.i,p=PROF.issues[id];
    if(b.dataset.w){if(!p||!p.side)return;p.w=+b.dataset.w;}
    else{const k=+b.dataset.k;setAns(id,ansOf(id)===k?null:k);}
    saveProf();
    const key=b.dataset.w?'w':'k',val=b.dataset.w||b.dataset.k;card.outerHTML=alCard(QISSBY[id]);
    $(`.al-q[data-i="${id}"] button[data-${key}="${val}"]`)?.focus();
    drawCats();drawTop();drawLive();
    const cnt=alView.g&&$('.al-mbtn .al-mn');if(cnt)cnt.textContent=alOtherCount(alView.g);
  });
  $('#al-cats').addEventListener('click',e=>{const b=e.target.closest('button[data-g]');if(!b)return;alView={g:b.dataset.g,page:0};all();});
  const go=d=>{
    if(alView.g){const gi=AL_GROUPS.findIndex(g=>g[0]===alView.g)+d;if(gi<0){alView={g:'',page:0};}else if(gi>=AL_GROUPS.length){$('#al-results').scrollIntoView({behavior:'smooth'});return}else alView.g=AL_GROUPS[gi][0];}
    else{const p=alView.page+d;if(p>=pages){$('#al-results').scrollIntoView({behavior:'smooth'});return}alView.page=Math.max(0,p);}
    all();$('.al-main').scrollIntoView({behavior:'smooth',block:'start'});
  };
  $('#al-prev').addEventListener('click',()=>go(-1));
  $('#al-next').addEventListener('click',()=>go(1));
  app.querySelectorAll('[data-ex]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.ex;PROF={issues:{}};if(k!=='clear')Object.entries(EXAMPLES[+k].set).forEach(([i,[s,w]])=>PROF.issues[i]={side:s,w});saveProf();all();}));
  all();
}
function evRow(e,want){
  const m=want?(e.side===want):null;
  return `<li class="evi"><span class="mk ${m===null?'':m?'yes':'no'}" aria-label="${m===null?'':m?'matches your choice':'differs from your choice'}">${m===null?'·':m?'✓':'✕'}</span>
    <div><div><span class="chip ghost">${esc(TYPEL[e.type]||e.type)}</span> <b>${esc(e.title)}</b> <span class="mono muted">${esc(e.date||'date not given')}</span></div>
    <div class="small">${e.pos?`<b>Position:</b> ${esc(e.pos)} → `:''}counts toward "${esc(sideLabel(e.issue||'',e.side))}"</div>
    <div class="small muted">${e.yea?`<b>What the measure does:</b> ${esc(e.why)} A Yea counts toward "${esc(sideLabel(e.issue,e.yea))}".`:`<b>Why:</b> ${esc(e.why)}`} ${e.src&&e.src.u?`<a href="${esc(e.src.u)}" target="_blank" rel="noopener">${esc(e.src.t||'source')} ↗</a>`:''}</div></div></li>`;
}
// ---------- Your match: personalized evidence and ideology; raw records live on Legislative Activity ----------
function paneMatch(s,pane){
  pane.innerHTML=`<div id="m-al"></div><section class="recsec" id="m-context"><h2>Where the record sits</h2><p class="intro">Career ideology and issue positions provide context for your match. The complete vote and bill lists now have their own home in <a href="#${s.id}-legislation">Legislative Activity</a>.</p><div id="rec-ideo">${ideoBlock(s,'ideo2')}<div class="chart">${kvBlock(s,'kv2',true)}</div></div>${positionBlock(s)}</section>`;
  alignInto(s,pane.querySelector('#m-al'));
  mountIdeo('ideo2',s);mountKV('kv2',s);bindTips(pane);
}
function paneLegislation(s,pane){
  pane.innerHTML=`<div class="page-eyebrow">BILLS, VOTES & OFFICIAL ACTIONS</div><h2>Legislative Activity</h2><p class="intro">What ${esc(s.short)} sponsored, cosponsored and voted on. Reviewed research and newly refreshed official records are labeled separately.</p>${sectionNav([['leg-sponsored','Sponsored bills'],['leg-cosponsored','Cosponsored legislation'],['m-record','Votes & official actions'],['live-records','Latest records']])}<div id="legislation-lists"></div><div id="legislation-record"></div>`;
  mountLegislation(pane.querySelector('#legislation-lists'),{person:s,data:DATA,recordLive:window.RecordLive});
  recordInto(s,pane.querySelector('#legislation-record'));
}
function alignInto(s,host){
  const draw=()=>{
    const r=scoreFor(s);
    const md=!r.nChosen?'You have not answered any questions yet.':r.score==null?`${r.nCov} of your ${r.nChosen} questions on ${s.short||s.name}'s record, too few for a match.`:`Based on ${r.nCov} of your ${r.nChosen} answers.`;
    host.innerHTML=`${gradeHead('Your match',r.score,md,gradeRule('match'))}
    <p class="intro">How ${esc(s.short)}'s record compares with the positions you pick below. <b>On record:</b> ${esc(evidenceMix(s))}.</p>
    ${ALNOTE}
    <div class="chart"><div class="kicker">How the match is calculated</div>
      ${r.nChosen?(r.score==null?points([['On their record',`${r.nCov} of your ${r.nChosen} questions.`],['Needed for a score',`At least ${r.need} of the questions you answered on their record (${MIN_POINTS} or more points on each), and at least half of your total importance.`]],'small'):points([['How it works',`On each question, agreement = (1 + your side × their stance) ÷ 2, where their stance runs from −1 (all on the other side) to +1 (all on yours). Each question counts by the importance you set, from Least (1) to Most (5).`],['The math',`(${r.rows.filter(x=>x.agree!=null).map(x=>`${Math.round(x.agree*100)}% × ${x.pr.w}`).join(' + ')}) ÷ ${r.covW} = ${r.score}%`]],'small')):'<p class="small muted" style="margin:0">Answer questions below or in <a href="#align">My alignment</a>.</p>'}
    </div>
    ${r.nChosen?`<h3 style="margin-top:18px">Question by question</h3>${r.rows.map(x=>`<div class="alissue" data-q="${esc(x.q.id)}">
      <div class="row" style="justify-content:space-between"><div><b>${issIcon(x.q.cat)}${esc(x.q.statement)}</b> <span class="small muted">· you: ${esc(qSide(x.q.id))} · importance ${WLAB[x.pr.w]}</span></div>
      <div>${x.status==='none'?'<span class="chip ghost">Not on record</span>':`<span class="chip ${x.agree>=.5?'dfor':'dag'}">${esc(x.word)} · ${Math.round(x.agree*100)}% agreement</span>`}</div></div>
      <div class="q-ev small muted">Loading the record…</div></div>`).join('')}`:''}
    <details class="tv" ${r.nChosen?'':'open'}><summary>${r.nChosen?'Change your choices':'Choose your positions'}</summary><div id="alb2" style="margin-top:10px">${builderHTML()}</div></details>`;
    bindBuilder(host.querySelector('#alb2'),()=>{draw();});
    bindTips(host);
    if(r.nChosen)Promise.all([qEvidence(s),qMeta()]).then(([ev,meta])=>{
      host.querySelectorAll('.alissue[data-q]').forEach(el=>{const q=QISSBY[el.dataset.q],slot=el.querySelector('.q-ev');if(q&&slot)slot.outerHTML=qRecordHTML(s,q,ev,meta,PROF.issues[q.id]?.side==='A'?0:1);});bindTips(host);});
  };
  draw();
}

// ---------- legislative record tab (votes with bill details, state record, other record, money & votes, ethics) ----------
function billDetails(v){
  const b=v.bill||{};
  const codes=(v.codes||[]).map(c=>`<li><b>${esc(ISSBY[c.issue].label)}</b>: a Yea counts toward "${esc(sideLabel(c.issue,c.yea))}". ${esc(c.why)}</li>`).join('');
  return `<details class="bd"><summary>Bill details and why it is filed under this issue</summary>
    <dl class="kvd small">
      <dt>Measure</dt><dd>${esc(b.measure||'')}${b.popularTitle?` (${esc(b.popularTitle)})`:''}</dd>
      ${b.officialTitle?`<dt>Official title</dt><dd>${esc(b.officialTitle)}</dd>`:''}
      ${b.introduced?`<dt>Introduced</dt><dd>${fmtDate(b.introduced)}</dd>`:''}
      <dt>What it does</dt><dd>${esc(b.summary||'')} ${b.summarySrc?`<a href="${esc(b.summarySrc.u)}" target="_blank" rel="noopener">${esc(b.summarySrc.t)} ↗</a>`:''}</dd>
      ${(b.provisions||[]).length?`<dt>Key provisions</dt><dd><ul class="list">${b.provisions.map(p=>`<li>${esc(p.fact)} <a href="${esc(p.src.u)}" target="_blank" rel="noopener">source ↗</a></li>`).join('')}</ul></dd>`:''}
      <dt>Recorded vote</dt><dd>${fmtDate(v.date)} · ${esc(b.voteQuestion||v.question)} · ${esc(v.result)} · <a href="${voteUrl(v)}" target="_blank" rel="noopener">official tally ↗</a></dd>
      <dt>Policy area</dt><dd>${esc(v.area)}</dd>
      <dt>Alignment issue</dt><dd>${codes?`<ul class="list">${codes}</ul>`:`Not used for voter alignment: ${esc(v.excluded||'')}`}</dd>
    </dl></details>`;
}
function keyVotesBlock(s,V,label,id){
  if(!V.length)return '';
  const areas=[...new Set(V.map(v=>v.area))].sort();
  const html=`<section class="recsec" id="${id}"><div class="kicker">Congressional record</div><h3 style="margin-top:4px">${esc(label)}</h3>
    <p class="small muted" style="margin:4px 0 8px">${V.length} important roll-call votes picked by this app, newest first. Open "Bill details" to see what the bill does, the result, and why it is filed under its issue.</p>${vtLegend()}
    <div class="filters" data-vf><button class="active" data-a="">All areas</button>${areas.map(a=>`<button data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div><div data-vl></div></section>`;
  return html;
}
// ---------- funders' and spenders' own published positions vs. the candidate's votes ----------
const GP=DATA.groupPos||[], GPBY=Object.fromEntries(GP.map(g=>[g.key,g]));
// ---------- money and votes over time: one group's money to or about a candidate, month by month, on the same axis as its key votes ----------
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const monLabel=m=>`${MON[+m.slice(5,7)-1]} ${m.slice(0,4)}`;
const nextMon=m=>{let y=+m.slice(0,4),k=+m.slice(5,7)+1;if(k>12){k=1;y++;}return `${y}-${String(k).padStart(2,'0')}`};
// Months from the group: contributions from the FEC bulk file (all years); outside spending naming the candidate from the bulk
// file before 2025 and from the reviewed 2025-26 data (the same rows as the totals above) after.
function fundSeries(s,g){
  const H=window.FUNDHIST;if(!H)return null;
  const grp=(DATA.groupPos.find(x=>x.key===g.key)||{}).fecIds||[], ids=new Set(grp.map(f=>f.id));
  const M=new Map(), add=(m,k,v)=>{const o=M.get(m)||{c:0,f:0,a:0};o[k]+=v;M.set(m,o);};
  const h=(H.people[s.id]||{})[g.key]||{c:[],f:[],a:[]};
  for(const k of ['c','f','a'])h[k].forEach(([m,v])=>add(m,k,v));
  (IE.rows[s.race]||[]).forEach(r=>{if(r[0]<H.ieBefore||r[2]!==s.fecCand||!ids.has(cmOf(r[1])[0]))return;add(r[0].slice(0,7),r[3]==='S'?'f':'a',r[4]);});
  const votes=g.compared.map((c,i)=>({c,i})).sort((a,b)=>a.c.date.localeCompare(b.c.date)).map((x,k)=>Object.assign({n:k+1},x));
  let end=DATA.ie_asof.slice(0,7);
  votes.forEach(v=>{if(v.c.date.slice(0,7)>end)end=v.c.date.slice(0,7)});
  const months=[];for(let m=H.start.slice(0,7);m<=end;m=nextMon(m))months.push(m);
  const tot={c:0,f:0,a:0};M.forEach(o=>{tot.c+=o.c;tot.f+=o.f;tot.a+=o.a;});
  // A group added after the file was last built has no months yet (older files don't list their groups).
  const built=H.groups?H.groups.includes(g.key):Object.values(H.people).some(p=>p[g.key]);
  return {M,months,votes,tot,committees:grp.map(f=>f.name),H,built};
}
const voteNum=(g,i)=>1+g.compared.map((c,k)=>[c.date,k]).sort((a,b)=>a[0].localeCompare(b[0])||a[1]-b[1]).findIndex(x=>x[1]===i);
function fundTimeline(s,g,id){
  const d=fundSeries(s,g);if(!d)return '';
  if(!d.built)return `<div class="ftl-wrap"><div class="kicker" style="margin-top:14px">Money and votes over time</div><p class="small muted" style="margin:4px 0 0">The month-by-month figures for ${esc(g.org)} aren't built yet. They are added the next time the funder timelines are rebuilt from the FEC's bulk files.</p></div>`;
  const {tot,M,votes,H}=d, none=!(tot.c||tot.f||tot.a);
  const rows=d.months.filter(m=>M.has(m)||votes.some(v=>v.c.date.slice(0,7)===m));
  const vt=v=>`#${v.n} ${esc(v.c.short)}: ${v.c.match===null?'did not vote':v.c.match?'✓ same as the group':'✕ opposite of the group'}`;
  return `<div class="ftl-wrap"><div class="kicker" style="margin-top:14px">Money and votes over time</div>
    <p class="small" style="margin:4px 0 6px">${none?(g.for||g.against?`None of ${esc(g.org)}'s outside spending above names ${esc(s.short)} in a general-election FEC item (it was about an opponent, or in a primary), so only the votes are shown.`:`No money from ${esc(g.org)} to or about ${esc(s.short)} appears in the FEC data for ${fmtDate(H.start)} – ${fmtDate(DATA.ie_asof)}; only the votes are shown.`):`<b>${fmtDate(H.start)} – ${fmtDate(DATA.ie_asof)}:</b> contributions to the campaign <b class="num">${fmtFull(tot.c)}</b> · outside spending for ${esc(s.short)} <b class="num">${fmtFull(tot.f)}</b> · against ${esc(s.short)} <b class="num">${fmtFull(tot.a)}</b>.`}</p>
    <div class="legend" style="margin:0 0 6px"><span><i style="background:var(--s1)"></i>Contributions to ${esc(s.short)}'s campaign</span><span><i style="background:var(--s3)"></i>Outside spending for ${esc(s.short)}</span><span><i style="background:var(--s2)"></i>Outside spending against ${esc(s.short)} (below the line)</span><span><i class="ftl-key same"></i>Voted the way ${esc(g.org)} wanted</span><span><i class="ftl-key opp"></i>Voted the opposite way</span></div>
    <div class="ftl" id="${id}" data-person="${esc(s.id)}" data-group="${esc(g.key)}"></div>
    ${points([['Each bar','One month.'],['Above the line',`Money for ${esc(s.short)}: checks to the campaign from the group's PACs, and outside ads or mail supporting ${esc(s.short)}.`],['Below the line',`Outside spending against ${esc(s.short)}. This is money spent to defeat ${esc(s.short)}, not money ${esc(s.short)} received.`],['Numbered circles','The votes in the table above, on their dates.'],['Committees counted',esc(d.committees.join(', '))],['Sources',`FEC bulk data for contributions (through ${fmtDate(H.contribThrough)}) and for outside spending before 2025. From 2025 on, outside spending is the same data as the totals above.`],['Not shown',`Primary spending. Only general-election items that name ${esc(s.short)} count here, so this can be lower than the totals above, which also count spending on opponents.`],['Correlation, not cause','Money arriving near a vote does not show that it changed the vote.']],'small')}
    <details class="tv"><summary>Show as a table</summary><div class="tablewrap"><table><thead><tr><th>Month</th><th class="r">Contributions</th><th class="r">Outside for</th><th class="r">Outside against</th><th>Votes that month</th></tr></thead><tbody>${rows.map(m=>{const o=M.get(m)||{c:0,f:0,a:0};return `<tr><td class="mono" style="white-space:nowrap">${monLabel(m)}</td><td class="r">${o.c?fmtFull(o.c):'—'}</td><td class="r">${o.f?fmtFull(o.f):'—'}</td><td class="r">${o.a?fmtFull(o.a):'—'}</td><td class="small">${votes.filter(v=>v.c.date.slice(0,7)===m).map(vt).join('<br>')}</td></tr>`}).join('')||'<tr><td colspan="5" class="muted">No months with money or votes.</td></tr>'}</tbody></table></div></details></div>`;
}
function drawFundTL(el){
  if(!el)return;
  const s=byId[el.dataset.person], g=(s.funderPos||[]).find(x=>x.key===el.dataset.group), d=s&&g&&fundSeries(s,g);if(!d||!d.built)return;
  const {M,months,votes}=d, n=months.length;
  const W=Math.max(300,el.clientWidth), small=W<560, mL=small?42:54, mR=8, top=20;
  const mw=(W-mL-mR)/n, X=i=>mL+i*mw;
  const xDate=iso=>{const i=months.indexOf(iso.slice(0,7));const dim=new Date(+iso.slice(0,4),+iso.slice(5,7),0).getDate();return X(Math.max(0,i)+(+iso.slice(8,10)-.5)/dim)};
  let up=0,down=0;M.forEach(o=>{up=Math.max(up,o.c+o.f);down=Math.max(down,o.a)});
  const P=small?110:140, total=up+down||1, upH=up||down?P*up/total:P/2, base=top+upH, k=P/total;
  const plotBottom=top+P, axisY=plotBottom+(down?0:2);
  let svg='';
  // election days (first Tuesday after the first Monday in November, even years)
  for(let y=+months[0].slice(0,4);y<=+months[n-1].slice(0,4);y++){if(y%2)continue;const m=`${y}-11`,i=months.indexOf(m);if(i<0)continue;const x=X(i);svg+=`<rect class="ftl-elec" x="${x}" y="${top}" width="${Math.max(2,mw)}" height="${P}"></rect>${small?'':`<text class="ftl-small" x="${x+mw/2}" y="${top-6}" text-anchor="middle">${y} election</text>`}`;}
  // data end shading
  const endI=months.indexOf(DATA.ie_asof.slice(0,7));if(endI>=0&&endI<n-1)svg+=`<rect class="ftl-nodata" x="${X(endI+1)}" y="${top}" width="${X(n)-X(endI+1)}" height="${P}"></rect>`;
  svg+='@@GUIDES@@';
  // bars and hover columns
  const bw=Math.max(1,mw-(mw>4?1:0));
  months.forEach((m,i)=>{
    const o=M.get(m);if(!o)return;
    const x=X(i);
    const hc=o.c*k, hf=o.f*k, ha=o.a*k;
    if(hc>0)svg+=`<rect class="ftl-c" x="${x}" y="${base-Math.max(2,hc)}" width="${bw}" height="${Math.max(2,hc)}"></rect>`;
    if(hf>0)svg+=`<rect class="ftl-f" x="${x}" y="${base-(hc>0?Math.max(2,hc)+1:0)-Math.max(2,hf)}" width="${bw}" height="${Math.max(2,hf)}"></rect>`;
    if(ha>0)svg+=`<rect class="ftl-a" x="${x}" y="${base}" width="${bw}" height="${Math.max(2,ha)}"></rect>`;
    const tip=`${monLabel(m)} · contributions ${fmtFull(o.c)} · outside for ${fmtFull(o.f)} · outside against ${fmtFull(o.a)}`;
    svg+=`<rect class="ftl-hit" x="${x}" y="${top}" width="${Math.max(mw,1)}" height="${P}" data-tip="${esc(tip)}"></rect>`;
  });
  // value scale: the line, and the largest month in each direction
  svg+=`<line class="ftl-base" x1="${mL}" x2="${W-mR}" y1="${base}" y2="${base}"></line>`;
  svg+=`<text class="ftl-y" x="${mL-6}" y="${base+4}" text-anchor="end">$0</text>`;
  if(up)svg+=`<text class="ftl-y" x="${mL-6}" y="${top+9}" text-anchor="end">${fmt$(up)}</text><line class="ftl-grid" x1="${mL}" x2="${W-mR}" y1="${top}" y2="${top}"></line>`;
  if(down)svg+=`<text class="ftl-y" x="${mL-6}" y="${plotBottom}" text-anchor="end">−${fmt$(down)}</text><line class="ftl-grid" x1="${mL}" x2="${W-mR}" y1="${plotBottom}" y2="${plotBottom}"></line>`;
  // years
  const yAx=axisY+14;
  months.forEach((m,i)=>{if(m.endsWith('-01')){const x=X(i);svg+=`<line class="ftl-tick" x1="${x}" x2="${x}" y1="${axisY}" y2="${axisY+4}"></line>`;if(!small||(+m.slice(0,4))%2===0)svg+=`<text class="ftl-small" x="${x}" y="${yAx}" text-anchor="middle">${m.slice(0,4)}</text>`;}});
  // votes: numbered circles on their dates, stacked when they would overlap
  const r=small?8:9, laneTop=yAx+10, rows=[];
  const placed=votes.map(v=>{const x=xDate(v.c.date);let row=0;while((rows[row]||[]).some(px=>Math.abs(px-x)<r*2+2))row++;(rows[row]=rows[row]||[]).push(x);return {v,x,row};});
  const laneH=(rows.length||1)*(r*2+6);
  let guides='';placed.forEach(({v,x})=>{guides+=`<line class="ftl-guide ${v.c.match===null?'nv':v.c.match?'same':'opp'}" x1="${x}" x2="${x}" y1="${top}" y2="${laneTop}"></line>`;});
  placed.forEach(({v,x,row})=>{
    const cy=laneTop+r+row*(r*2+6), cls=v.c.match===null?'nv':v.c.match?'same':'opp';
    const tip=`#${v.n} ${fmtDate(v.c.date)} · ${v.c.short} · ${g.org} wanted ${v.c.wanted}, ${s.short} voted ${v.c.cast}${v.c.match===null?'':v.c.match?' (same)':' (opposite)'}`;
    svg+=`<g class="ftl-vote ${cls}" data-tip="${esc(tip)}"><circle cx="${x}" cy="${cy}" r="${r}"></circle><text x="${x}" y="${cy+4}" text-anchor="middle">${v.n}</text></g>`;
  });
  svg=svg.replace('@@GUIDES@@',guides);
  const H=laneTop+laneH+4;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(g.org)}'s money to or about ${esc(s.name)} by month since ${monLabel(months[0])}, with ${votes.length} key votes on the same time axis. The table below the chart lists every month.">${svg}</svg>`;
  bindTips(el);
}
function mountFundTL(root){root.querySelectorAll('.ftl').forEach(el=>{const f=()=>drawFundTL(document.getElementById(el.id));f();resizers.push(f);});}

// The cycles a group's bundled gifts to a person were read for (research.json "bundled"), as "2025–26 cycle".
const bundledCycle=(id,key)=>{const c=DATA.bundled?.people?.[id]?.[key]?.cycles||[];return c.length?`${c[0]-1}–${String(c.at(-1)).slice(2)} cycle`:'this cycle';};
function fundersBlock(s){
  const F=s.funderPos||[];
  const noVotes=!realVotes(s,DATA.votes).length&&!realVotes(s,DATA.hvotes).length;
  const head=`<section class="recsec" id="rec-funders"><div class="kicker">Funding and legislative activity, side by side</div><h3 style="margin-top:4px">What ${esc(s.short)}'s funders and spenders wanted, and how ${esc(s.short)} voted</h3>${leanLegendHTML()}
    <div class="note small" style="margin:6px 0 12px">${points([['Which groups',`Groups that gave to ${esc(s.short)}'s campaign, bundled their donors' gifts to it, or spent on the race, <i>and</i> take public positions on bills (scorecards, "key vote" letters or statements).`],['Bundled','Donors\' own gifts a group collected and forwarded through its PAC ("earmarked"). The FEC counts them as individual contributions, not the PAC\'s, so they are shown apart from its PAC checks.'],['What is shown',`Each key vote the group took a side on, next to ${esc(s.short)}'s recorded vote, with a link to the source: the group's own page, or a news report of its campaign.`],['Correlation, not cause','A match shows agreement, not that money changed the vote. Groups mostly back people who already vote their way, and spend against people who don\'t.'],['Groups covered',`Only the ${GP.length} groups whose public positions this app collects${GP.some(g=>g.status!=='done')?` (${GP.filter(g=>g.status!=='done').length} still being researched)`:''}. Other spenders, including the big party-aligned super PACs, are not compared.`]])}</div>`;
  if(!F.length)return head+`<p class="small muted">None of the ${GP.length} groups whose positions this app collects gave to ${esc(s.short)}'s campaign or spent on this race.</p></section>`;
  const money=g=>[g.pac?`gave <b class="num">${fmtFull(g.pac)}</b> to the campaign (${g.pacN} contribution${g.pacN>1?'s':''}, ${esc(s.pac.window)})`:'',
    g.routed?`${term('earmarked','bundled')} <b class="num">${fmtFull(g.routed)}</b> of its donors' own gifts to the campaign${g.routedN?` (${g.routedN.toLocaleString()} gift${g.routedN>1?'s':''})`:''}, ${g.routedBy==='hand'?`${esc(g.routedPeriod)}, researched by hand from the filings`:esc(bundledCycle(s.id,g.key))}`:'',g.for?`spent <b class="num">${fmtFull(g.for)}</b> ${s.out.multi?'supporting':'for'} ${esc(s.short)}`:'',g.against?`spent <b class="num">${fmtFull(g.against)}</b> ${s.out.multi?'opposing':'against'} ${esc(s.short)}`:''].filter(Boolean).join('; ');
  const body=F.map(g=>{
    const meta=GPBY[g.key]||{};
    let res;
    if(g.status==='pending')res=`<p class="small" style="margin:6px 0 0">${flag('Research not finished','This group\'s published positions are not collected yet. They will be added in the next update.')} Its positions on these votes are not shown yet.</p>`;
    else if(noVotes)res=`<p class="small muted" style="margin:6px 0 0">${esc(s.short)} cast none of the key votes, so there is nothing to compare.</p>`;
    else if(!g.compared.length)res=`<p class="small muted" style="margin:6px 0 0">No published position by ${esc(g.org)} was found on the key votes ${esc(s.short)} cast.</p>`;
    else res=`<p class="small" style="margin:6px 0 4px"><b>${esc(s.short)} voted the way ${esc(g.org)} wanted on ${g.agree} of ${g.n} key votes it scored or took a public position on.</b></p>
      <div class="tablewrap"><table><thead><tr><th>#</th><th>Vote</th><th>${esc(g.org)} wanted</th><th>${esc(s.short)} voted</th><th>Same?</th><th>Group's own source</th></tr></thead><tbody>${g.compared.map((c,ci)=>{const v=(DATA.votes.concat(DATA.hvotes)).find(x=>x.id===c.voteId);return `<tr><td><span class="ftl-num ${c.match===null?'nv':c.match?'same':'opp'}">${voteNum(g,ci)}</span></td><td><a href="${voteUrl(v)}" target="_blank" rel="noopener">${esc(c.short)}</a><div class="small muted">${esc(c.chamber)} · ${fmtDate(c.date)}</div></td><td><span class="chip ${posClass(c.wanted)}">${esc(c.wanted)}</span></td><td><span class="chip ${posClass(c.cast)}">${esc(c.cast)}</span></td><td>${c.match===null?'<span class="muted">did not vote</span>':c.match?'<b style="color:var(--good)">✓ Same</b>':'<b style="color:var(--crit)">✕ Opposite</b>'}</td><td class="small">${c.basis==='scorecard'?'Scored in its scorecard':c.basis==='key_vote_alert'?'Key-vote letter before the vote':'Public statement'}: <a href="${esc(c.src.u)}" target="_blank" rel="noopener">${esc(c.src.t)} ↗</a></td></tr>`}).join('')}</tbody></table></div>${fundTimeline(s,g,'ftl-'+g.key)}`;
    const np=npOf(window.NONPROFITS,{group:g.key});
    return `<div class="mv"><h4>${orgName(g.org,ORGS.group(g.key),undefined,g.key)}</h4><p class="small" style="margin:0">${money(g)}${g.spenders.length?` <span class="muted">(${esc(g.spenders.join(', '))})</span>`:''}</p>${np?`<details class="tv np-more"><summary class="small">${npLine(np).replace(/ <a [^>]*>Return ↗<\/a>/,'')}</summary>${npDetails(np)}</details>`:''}${res}</div>`;}).join('');
  return head+body+`<p class="small muted" style="margin-top:10px"><b>Groups researched:</b> ${GP.map(g=>`<span data-group="${esc(g.key)}">${esc(g.org)}</span>`+(g.status==='pending'?' (in progress)':'')).join(', ')}. <a href="#method">How positions were collected</a>.</p></section>`;
}

function moneyVotesBlock(s){
  const A=s.assoc||{}, keys=ISS.map(i=>i.id).filter(k=>A[k]);
  const head=`<section class="recsec" id="rec-money"><div class="kicker">Funding and legislative activity, by issue</div><h3 style="margin-top:4px">Money and votes by issue</h3>
    <div class="note small" style="margin:6px 0 12px">${points([['How to read this',`For each issue, ${esc(s.short)}'s recorded actions sit next to the groups tied to that issue. Look for patterns yourself.`],['Groups shown','PACs that gave to the campaign, and outside groups that spent on the race. Each is tied to the issue by its sector, documented stance or name.'],['Why a group is linked','Hover or tap the dotted label next to it.'],['Correlation, not cause','This does not show that any money changed a vote. Groups often back candidates who already agree with them, and both can follow party lines.']])}</div>`;
  if(!keys.length)return head+`<p class="small muted">No issue-linked groups or coded actions were found for ${esc(s.short)}.</p></section>`;
  const body=keys.map(k=>{const a=A[k], ev=((s.evidence||{})[k]||[]).filter(e=>RECT.has(e.type)), st=((s.evidence||{})[k]||[]).filter(e=>e.type==='stated');
    return `<div class="mv"><h4>${esc(ISSBY[k].label)}</h4><div class="mvgrid">
      <div><div class="kicker">${esc(s.short)}'s recorded actions</div>${ev.length?`<ul class="list small">${ev.map(e=>`<li><b>${esc(e.title)}</b> (${esc(e.date||'')}): ${esc(e.pos||'')} → "${esc(sideLabel(k,e.side))}" <span class="muted">${esc(TYPEL[e.type])}</span></li>`).join('')}</ul>`:`<p class="small muted">No recorded vote, bill or official action on this issue${st.length?` (${st.length} stated position${st.length>1?'s':''} on the Your match tab)`:''}.</p>`}</div>
      <div><div class="kicker">Groups with a stake in this issue</div>
        ${a.pac.length?`<p class="small" style="margin:4px 0 2px"><b>PAC contributions to the campaign</b> (${esc(s.pac.window)}): ${fmtFull(a.pacTotal)} from ${a.pac.length+a.pacMore} PAC${a.pac.length+a.pacMore>1?'s':''}</p>${(()=>{const li=g=>`<li>${esc(g.name)}: <b class="num">${fmtFull(g.amount)}</b> <span class="muted">(${g.n} × ${g.reports.map(fi=>esc(s.pac.filings[fi].report)).join(', ')})</span> <span class="term small" tabindex="0" data-tip="${esc(g.why)}">${esc(g.whyShort)}</span></li>`;return `<ul class="list small">${a.pac.slice(0,5).map(li).join('')}</ul>${a.pac.length>5?`<details class="tv"><summary>${a.pac.length-5} more</summary><ul class="list small">${a.pac.slice(5).map(li).join('')}</ul></details>`:''}`})()}${a.pacMore?`<p class="small muted">and ${a.pacMore} more in the PAC table on the Money &amp; Influence tab.</p>`:''}`:'<p class="small muted" style="margin:4px 0">No issue-linked PAC contributions in the itemized reports.</p>'}
        ${a.out.length?`<p class="small" style="margin:8px 0 2px"><b>Outside spending on the race</b> (${period(s.out.start,s.out.end)}):</p><ul class="list small">${a.out.map(o=>{const m=cmOf(o.ci);return `<li>${orgName(m[1],ORGS.spender(m))} (${CLS1[m[2]]}): ${o.for?`<b class="num">${fmtFull(o.for)}</b> ${s.out.multi?'supporting':'for'} ${esc(s.short)}`:''}${o.for&&o.against?'; ':''}${o.against?`<b class="num">${fmtFull(o.against)}</b> ${s.out.multi?'opposing':'against'}`:''}, ${fmtDate(o.first)}${o.last!==o.first?' – '+fmtDate(o.last):''} <span class="term small" tabindex="0" data-tip="${esc(o.why)}">${esc(o.whyShort)}</span></li>`}).join('')}</ul>`:''}
      </div></div></div>`}).join('');
  return head+body+'</section>';
}
// Points with up to two decimals (a case can be worth 22.5 or 3.75), and an index or deduction to one decimal.
const fmtPts=v=>String(Math.round(v*100)/100), fmt1=v=>String(Math.round(v*10)/10);
const KIND_LABEL={criminal:'criminal',ethics:'ethics or civil',technical:'technical'};
// r: the entry's row in the Legal Trouble Index (its status, kind, age and points).
function ethTag(e,r){
  if(e.outcome==='None found')return '<span class="chip good">Nothing found</span>';
  const [lab,cls]=ETH_TAG[e.status]||[e.type,'ghost'], stage=e.status==='investigation'?(e.stage==='open'?' · open':' · closed, no finding'):'';
  const chip=`<span class="chip ${cls}">${esc(lab+stage)}</span>`;
  if(!r)return chip;
  if(r.covered)return chip+'<span class="eth-cost">Counted in Stock Disclosure Dodger 🙈</span>';
  if(!r.points)return chip+'<span class="eth-cost">no points</span>';
  const how=[ETHICS_COST[r.status],r.kind!=='ethics'&&`× ${CASE_KIND[r.kind]} ${KIND_LABEL[r.kind]}`,r.old&&`× ${CASE_AGE.factor} over ${CASE_AGE.years} years old`].filter(Boolean);
  return chip+`<span class="eth-cost">−${fmtPts(r.points)} points${how.length>1?` <span class="eth-how">(${how.join(' ')})</span>`:''}</span>`;
}
// An index as a card in a row: its name, value and description, with a boxed "How it's calculated" right under the
// description, using the person's own numbers where there are any.
const ixCard=({icon='',name,value,about,how,label='How it\'s calculated',score=null,tone='neutral'})=>`<div class="cx-stat ix-card"><span>${icon?icon+' ':''}${name}</span><b${toneAttrs(score,tone)}>${value}</b><small>${about}</small>${how?`<div class="ix-how"><div class="ix-h">${label}</div>${how}</div>`:''}</div>`;
const ixN=v=>v==null?'—':String(Math.round(v));
// The grade's three parts, each with what it costs.
function ethIndexes(s,e,{integrity=false}={}){
  const cost=(x,c,whole)=>x.index==null?`${esc(x.why)}: unavailable`:!c?(x.why?`${esc(x.why)}: costs nothing`:'Costs nothing'):whole?`Costs all ${fmtPts(c)} points`:integrity?`Costs 0.20 × index = ${fmt1(c)} points`:`Costs a tenth: ${fmt1(c)} points`;
  const cases=e.legal.rows.filter(r=>r.points).length;
  // Legal Trouble: each case's status points × kind × age, added up.
  const lr=e.legal.rows.filter(r=>r.points),term=r=>`${ETHICS_COST[r.status]}${r.kind!=='ethics'?` × ${CASE_KIND[r.kind]}`:''}${r.old?` × ${CASE_AGE.factor}`:''}`;
  const legalHow=`Each case: status points (${ETHICS_COST.finding} confirmed finding, ${ETHICS_COST.open} open, ${ETHICS_COST.allegation} unresolved allegation, ${ETHICS_COST.closed} closed without a finding) × kind (criminal × ${CASE_KIND.criminal}, technical × ${CASE_KIND.technical}) × age (× ${CASE_AGE.factor} after ${CASE_AGE.years} years), added up, at most 100.`
    +(lr.length?`<div class="ix-f">${lr.slice(0,5).map(term).join(' + ')}${lr.length>5?` + ${lr.length-5} more`:''} = <b>${fmtPts(e.legal.total)}</b>${e.legal.total>100?', capped at <b>100</b>':''}</div>`:`<div class="ix-f">No case with points = <b>0</b></div>`)
    +`<div class="ix-f">${integrity?'Subtracted after the weighted component average at full strength.':'Historical published Ethics method: all of it.'}</div>`;
  // Insider Trading: four weighted shares of their reviewed trades.
  const IW=INSIDER.weights,ip=e.insider.parts;
  const insiderHow=`${IW.conflicts} × committee conflicts (dollar share of single-stock trades in sectors their committees oversee) + ${IW.nearVotes} × share near related votes + ${IW.donors} × share in donors' companies + ${IW.activity} × single-stock activity (${INSIDER.activityCeiling} trades a year scores 100). Needs ${INSIDER.minTrades} reviewed trades.`
    +(ip?`<div class="ix-f">${IW.conflicts} × ${ixN(ip.conflicts)} + ${IW.nearVotes} × ${ixN(ip.nearVotes)} + ${IW.donors} × ${ixN(ip.donors)} + ${IW.activity} × ${ixN(ip.activity)} = <b>${e.insider.index??ixN(IW.conflicts*ip.conflicts+IW.nearVotes*ip.nearVotes+IW.donors*ip.donors+IW.activity*ip.activity)}</b>${e.insider.index==null?` (${e.insider.n} of ${INSIDER.minTrades} trades, so not counted)`:''}</div>`:`<div class="ix-f">${esc(e.insider.why||'No trades')} = <b>${e.insider.index??'—'}</b></div>`)
    +`<div class="ix-f">${integrity?'Personal Finances deduction: 0.20 × the index.':'Historical published Ethics deduction: a tenth ('+INDEX_COST+' × the index).'}</div>`;
  // Stock Disclosure Dodger: late or missing trade reports, and late annual reports.
  const DW=DODGER.weights,dp=e.dodger.parts;
  const dodgerHow=`${DW.trades} × share of trades reported after ${LATE_DAYS} days or never + ${DW.annual} × share of the last 3 years' annual reports filed late. Without annual reports on file, the trade part counts alone. Needs ${DODGER.minFilings} filings.`
    +(e.dodger.index!=null?`<div class="ix-f">${dp.annual!=null?`${DW.trades} × ${ixN(dp.trades)} + ${DW.annual} × ${ixN(dp.annual)}`:`trade reports alone: ${ixN(dp.trades)}`} = <b>${e.dodger.index}</b></div>`:`<div class="ix-f">${esc(e.dodger.why||'No trades')} = <b>—</b></div>`)
    +`<div class="ix-f">${integrity?'Personal Finances deduction: 0.20 × the index.':'Historical published Ethics deduction: a tenth ('+INDEX_COST+' × the index).'}</div>`;
  const insiderCost=integrity?e.insider.index*.2:e.insiderCost,dodgerCost=integrity?e.dodger.index*.2:e.dodgerCost;
  return `<section class="recsec" id="eth-indexes"><div class="kicker">${integrity?'Integrity components':'The grade\'s three parts'}</div><h3 style="margin-top:4px">${integrity?'Legal Trouble and financial indices':'Ethics indexes'}</h3>
  <div class="cx-stats ix-row">${ixCard({icon:'🚨',name:'Legal Trouble',value:ix1(e.legal.index),score:e.legal.index,tone:'bad',about:`${cost(e.legal,e.legal.index,true)}. ${cases?`${cases} case${cases===1?'':'s'} with points.`:'No case with points.'}`,how:legalHow})}${ixCard({icon:'📈',name:'Insider Trading',value:pct1(e.insider.index),score:e.insider.index,tone:'bad',about:`${cost(e.insider,insiderCost,false)}. Trades that overlap with their committees, votes or donors.`,how:insiderHow})}${ixCard({icon:'🙈',name:'Stock Disclosure Dodger',value:pct1(e.dodger.index),score:e.dodger.index,tone:'bad',about:`${cost(e.dodger,dodgerCost,false)}. Trade reports filed late or never.`,how:dodgerHow})}</div>
  <div style="margin:8px 0 0">${points([['How a case counts',`Its status points × its kind × its age. Status: ${ETHICS_COST.finding} for a confirmed finding, ${ETHICS_COST.open} for an open investigation, ${ETHICS_COST.closed} for one closed without a finding, ${ETHICS_COST.allegation} for an allegation not yet resolved. Context items cost nothing.`],['Kind',`Criminal × ${CASE_KIND.criminal}, ethics or civil × ${CASE_KIND.ethics}, technical × ${CASE_KIND.technical} (such as an FEC fine for a late report).`],['Age',`× ${CASE_AGE.factor} when it was decided more than ${CASE_AGE.years} years ago. Open cases and unresolved allegations always count in full.`],['Trading',integrity?'Each available trading index costs 0.20 × its value in Personal Finances. The indices still have their existing evidence minimums.':`The two trading indexes cost a tenth of their value each, so trading can cost at most ${Math.round(2*100*INDEX_COST)} points.`]],'small')}</div></section>`;
}
function ethicsHTML(s){
  const rowOf=new Map(personEthics(s).legal.rows.map(r=>[s.ethics[r.i],r]));
  const rank=e=>e.outcome==='None found'?9:e.status==='finding'?0:e.status==='investigation'?(e.stage==='open'?1:2):e.status==='allegation'?3:4;
  const list=s.ethics.map((e,i)=>[e,i]).sort((x,y)=>rank(x[0])-rank(y[0])||x[1]-y[1]).map(x=>x[0]);
  return `<section class="recsec" id="rec-ethics"><div class="kicker">Ethics & legal compliance</div><h3 style="margin-top:4px">Every entry, most serious first</h3>
  <p class="small muted" style="margin:4px 0 0">Findings, penalties, investigations and disclosure checks. Each is tied to an official record or a credible report.</p>
  <div style="margin:0 0 10px">${points([['Allegation','A formal complaint or accusation that no official body has resolved yet. It counts like an open investigation.'],['Context','Reported, but no one has formally accused them of breaking a rule. Shown, not scored.'],['Investigation',`A formal inquiry, lawsuit or proceeding. It is still open, or it closed without a finding against ${esc(s.short)}.`],['Confirmed finding',`A court, agency or ethics body found a violation or set a penalty, or ${esc(s.short)} admitted it.`],['Nothing found','The sources checked turned up nothing. That does not mean nothing exists.'],['Points','The percentage points each entry takes off through Legal Trouble 🚨.']],'small')}</div>
  ${list.map(e=>`<article class="eth"><div class="head">${ethTag(e,rowOf.get(e))}<span class="chip ghost">${esc(e.type)}</span><span class="mono muted">${esc(e.date)}</span></div><h3>${esc(e.title)}</h3><p style="margin-top:8px">${esc(e.summary)}</p><div class="outcome"><b>Outcome:</b> ${esc(e.outcome)}</div><ul class="srcs">${e.sources.map(x=>`<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)} ↗</a></li>`).join('')}</ul></article>`).join('')}
  ${s.ethicsSearched&&s.ethics.some(e=>e.outcome!=='None found')?`<p class="small muted" style="margin-top:12px"><b>Also checked:</b> ${esc(s.ethicsSearched)}</p>`:''}</section>`;
}
// Stock trading: reviewed trades, each checked for a late or missing disclosure and for a committee conflict.
const TRADE_OWNER={self:'Self',spouse:'Spouse',child:'Dependent child',joint:'Joint'};
// A president's trades, from the OGE reports compiled in Disclosed Capitol's open dataset (public/exec-trades.json,
// written by scripts/build-exec-trades.mjs, CC BY 4.0, so the credit line always shows). Listed, never scored.
const EXEC=window.EXEC_TRADES||null;
const TRADE_TYPE={buy:'Buy',sell:'Sell',other:'Other'};
function presidentTradesHTML(s){
  const x=EXEC?.people?.[s.id];
  if(!x)return `<p class="small muted" style="margin:4px 0 0"><b>Not loaded:</b> a president reports trades on OGE Form 278e and 278-T reports. They couldn't be loaded right now.</p>`;
  const n=v=>Number(v||0).toLocaleString('en-US'),pct=(a,b)=>b?Math.round(a/b*100):0,ext=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`;
  const bars=(rows,label,key,color)=>stackRows(rows.map(r=>({label:r[label],parts:{[key]:r.n},value:r.n,display:n(r.n)})),[{key,label:'Trades',color}]);
  const years=x.byYear.map(y=>({label:y.year,parts:{buy:y.buy,sell:y.sell,other:y.other},value:y.buy+y.sell+y.other,display:n(y.buy+y.sell+y.other)}));
  const late=x.late.of?pct(x.late.n,x.late.of):null, shown=x.recent.slice(0,25), more=x.recent.slice(25);
  const row=t=>`<tr><td class="mono" style="white-space:nowrap">${esc(t.traded)}</td><td class="mono" style="white-space:nowrap">${t.filed?`${esc(t.filed)}${t.days!=null?`<div class="small muted">${n(t.days)} days</div>`:''}`:'<span class="muted">Not linked</span>'}</td><td>${esc(t.asset)}${t.ticker?` <span class="mono muted">${esc(t.ticker)}</span>`:''}</td><td>${TRADE_TYPE[t.type]||esc(t.type)}</td><td class="r" style="white-space:nowrap">${esc(t.amount)}</td><td>${esc(t.form||'—')}</td></tr>`;
  const table=list=>`<div class="tablewrap"><table><thead><tr><th>Traded</th><th>Reported</th><th>Asset</th><th>Type</th><th class="r">Amount</th><th>Form</th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>`;
  return `<p class="small" style="margin:4px 0 8px">From ${esc(s.short)}'s own OGE reports: a Form 278-T for trades, and the yearly Form 278e. <b>Listed, not scored.</b></p>
  <div style="margin:0 0 8px">${points([['Not scored','How to score a president\'s trades is still an open decision. The committee-conflict rule for members of Congress has no direct match for a president, so the Ethics grade above doesn\'t count them.'],
    ['Amounts','Reports give ranges, not exact amounts.'],
    ['Counted once',`${n(x.repeats)} rows repeat a trade with the same date, asset, type and amount, often because it was listed on two reports. So ${n(x.rows)} rows are ${n(x.trades)} trades. Two identical trades in separate accounts on the same day would also count once.`],
    x.misdated&&['Dates that don\'t fit',`${n(x.misdated)} trades are dated more than a year before the report that lists them, so the date was likely misread (some are bonds whose due date was taken for the trade date). They're left out of the charts and the late count.`],
    ['Deadline',`A 278-T is due within ${EXEC.deadline} days of a trade at the latest.`]],'small')}</div>
  <div class="cx-stats">
    <div class="cx-stat"><span>Trades</span><b>${n(x.trades)}</b><small>${n(x.buys)} buys and ${n(x.sells)} sells, ${fmtDate(x.first)} to ${fmtDate(x.last)}</small></div>
    <div class="cx-stat"><span>Value traded</span><b>${money(x.value.low)}–${money(x.value.high)}</b><small>Buys and sells added together, from the disclosed ranges</small></div>
    <div class="cx-stat"><span>Linked to a report</span><b>${pct(x.linked,x.trades-x.misdated)}%</b><small>${n(x.linked)} trades. The dataset has no report date for the rest, so when they were reported can't be shown</small></div>
    <div class="cx-stat"><span>Reported after ${EXEC.deadline} days</span><b>${late==null?'—':late+'%'}</b><small>${late==null?'No 278-T trades with a report date':`${n(x.late.n)} of the ${n(x.late.of)} trades on a dated 278-T. A lead, not a finding: extensions and late fees aren't in the data`}</small></div></div>
  <div class="chart"><h3>Trades by year</h3><div class="sub">${points([['Each bar','Buys and sells in the year the trade was made.'],['Left out',`Trades whose date doesn't fit their report.`]],'small')}</div>
    ${stackRows(years,[{key:'buy',label:'Buys',color:'var(--s1)'},{key:'sell',label:'Sells',color:'var(--s2)'},{key:'other',label:'Other',color:'var(--cx-other)'}])}${legend([['var(--s1)','Buys'],['var(--s2)','Sells']])}
    ${tableView(['Year','Count','Buys','Sells'],x.byYear.map(y=>[esc(y.year),n(y.buy+y.sell+y.other),n(y.buy),n(y.sell)]))}</div>
  <div class="chart"><h3>What was traded</h3><div class="sub">${points([['Kind of asset','From the ticker the dataset gives. Most trades list a company by name with no ticker, so those are grouped together.']],'small')}</div>${bars(x.byKind,'label','kind','var(--s3)')}</div>
  <div class="chart"><h3>Trades by amount</h3><div class="sub">${points([['Ranges','The value range each report gives. "Other ranges" are ranges that aren\'t one of OGE\'s, likely typed or read wrong.']],'small')}</div>${bars(x.byAmount,'label','amount','var(--s4)')}</div>
  <div class="chart"><h3>The reports</h3><div class="sub">${points([['Each row','The reports the dataset ties trades to, by date. Two filed the same day are counted together.'],['Rows listed','As listed in the dataset, so a trade listed twice counts twice here.']],'small')}</div>
    <div class="tablewrap"><table><thead><tr><th>Date</th><th>Form</th><th class="r">Reports</th><th class="r">Rows listed</th><th>Trades made</th></tr></thead><tbody>${x.reports.map(r=>`<tr><td class="mono" style="white-space:nowrap">${esc(r.filed)}</td><td>${esc(r.form||'Not given')}</td><td class="r">${r.count}</td><td class="r">${n(r.listed)}${r.misdated?`<div class="small muted">${n(r.misdated)} misdated</div>`:''}</td><td class="mono small" style="white-space:nowrap">${r.from?`${esc(r.from)} to ${esc(r.to)}`:'—'}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="chart"><h3>Latest trades</h3><div class="sub">${points([['Order','Newest trade first.'],['Reported','The date on the report, and how many days after the trade. "Not linked" when the dataset has no report for it.']],'small')}</div>
    ${table(shown)}${more.length?`<details class="tv"><summary>Show ${more.length} more</summary>${table(more)}</details>`:''}
    <p class="small muted" style="margin:8px 0 0">The full list: ${ext(x.profile||EXEC.source,`${s.short} on Disclosed Capitol`)}</p></div>
  <p class="small muted" style="margin:12px 0 0"><b>Source:</b> ${ext(EXEC.source,EXEC.credit)}, under ${ext(EXEC.licenseUrl,EXEC.license)}, from ${esc(EXEC.from)}. ${esc(EXEC.changes)} Dataset refreshed ${fmtDate(EXEC.refreshed)}.</p>`;
}
// How they hold investments (step 8), from the reviewed research: a qualified blind trust or no individual stocks.
function holdingsLine(s){
  const h=s.holdings;if(!h||!HOLDINGS[h.status])return '';
  const src=[h.src,h.also].filter(Boolean).map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)} ↗</a>`).join(' · ');
  const rule=h.status==='blind-trust'?'An independent trustee decides what to buy and sell and doesn\'t tell them, so trades made inside the trust don\'t count in Trade Conflicts or Stock Disclosure Dodger. Trades they report outside it, or made before it, count as usual.'
    :'Trades in funds don\'t count as conflicts or single-stock activity. Stock trades from before they sold count as usual.';
  return `<div class="note small" style="margin:6px 0 10px">${points([[esc(HOLDINGS[h.status]),`Since ${esc(h.since)}. ${esc(h.note||'')} ${src}`],['What it changes',rule],['What doesn\'t count','A managed or "discretionary" account, an adviser who trades without asking, or a trust that isn\'t a qualified blind trust. Those trades are still theirs to report, and count in full.'],['No bonus','The Ethics grade starts at 100 and only loses points.']],'small')}</div>`;
}
function tradingHTML(s){
  const t=personTrading(s), sec=overseenSectors(s);
  const head=`<section class="recsec" id="eth-trades"><div class="kicker">Stock trading</div><h3 style="margin-top:4px">Stock trades</h3>`;
  if(s.office)return head+presidentTradesHTML(s)+'</section>';
  if(!s.bioguide)return head+`<p class="small muted" style="margin:4px 0 0"><b>No trading data:</b> these reports cover members of Congress only. State rules vary.</p></section>`;
  if(!t.rows.length)return head+holdingsLine(s)+`<p class="small muted" style="margin:4px 0 0">No reviewed stock trades for ${esc(s.short)} yet. New trades from official reports show under Latest official records below. They count toward the grade only after review.</p></section>`;
  const e=personEthics(s),dp=e.dodger.parts,n=v=>pct1(v),ab=sixOf(s).aboveboard,tc=ab.tradeConflicts,ip=tc.parts||{};
  return head+holdingsLine(s)+`<div style="margin:0 0 8px">${e.inTrust?`<p class="small" style="margin:0 0 6px"><b>Left out:</b> ${e.inTrust} trade${e.inTrust===1?'':'s'} made inside the qualified blind trust.</p>`:''}${points([['Trade Conflicts 📈',`${ix1(tc.index)}${tc.why?` (${esc(tc.why)})`:''}. In sectors their committees oversee ${ip.committees==null?'—':n(ip.committees)} of the dollars in single stocks, near related votes ${ip.nearVotes==null?'—':n(ip.nearVotes)}, in donors' companies ${ip.donors==null?'—':n(ip.donors)}.`],['Stock Disclosure Dodger 🙈',`${pct1(ab.dodger.index)}${e.dodger.why?` (${esc(e.dodger.why)})`:''}. Trade reports late or missing: ${n(dp.trades)}${dp.annual!=null?`; annual disclosures late: ${n(dp.annual)}`:'; annual disclosures are not on file yet'}.`],['Filing deadline',`Trade reports are due within ${LATE_DAYS} days of a trade.`],['Their committees oversee',sec.length?esc(sec.join(', ')):'Not recorded yet, so no trade counts as a conflict.'],['Family trades','Spouse and dependent-child trades are included and labeled.'],['Returns','Not scored.']],'small')}</div>
  ${tradeChartsBlock(t.rows,sec,'eth-tr')}
  <div class="tablewrap"><table><thead><tr><th>Traded</th><th>Filed</th><th>Company</th><th>Type</th><th class="r">Amount</th><th>Owner</th><th>Checks</th></tr></thead><tbody>${t.rows.map(r=>`<tr><td class="mono">${esc(r.traded||'')}</td><td class="mono">${r.missing?'<b style="color:var(--crit)">not filed</b>':esc(r.filed||'')}${r.days!=null?`<div class="small muted">${r.days} days</div>`:''}</td><td>${esc(r.company||'')}${r.ticker?` <span class="mono muted">${esc(r.ticker)}</span>`:''}${r.sector?`<div class="small muted">${esc(r.sector)}</div>`:''}</td><td>${esc(r.type||'')}</td><td class="r">${esc(r.amount||'')}</td><td>${esc(TRADE_OWNER[r.owner]||r.owner||'')}</td><td>${r.late?'<span class="chip crit">Late</span> ':''}${r.conflict?'<span class="chip warn">Committee conflict</span>':''}${r.flag||r.nearVote?` <span class="chip ghost" title="${esc(r.flag||'')}">Near a related vote</span>`:''}${r.src?` <a class="small" href="${esc(r.src.u)}" target="_blank" rel="noopener">filing ↗</a>`:''}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function paneEthics(s,pane,{embedded=false}={}){
  const e=personEthics(s);
  const terms=[[e.finding,'confirmed finding','confirmed findings'],[e.open,'open investigation','open investigations'],[e.allegation,'unresolved allegation','unresolved allegations'],[e.closed,'investigation closed without a finding','investigations closed without a finding']].filter(t=>t[0]);
  const trade=[e.late&&`${e.late} late or missing disclosure${e.late>1?'s':''}`,e.conflict&&`${e.conflict} committee-conflict trade${e.conflict>1?'s':''}`].filter(Boolean);
  const detail=(terms.length||trade.length)?terms.map(([n,one,many])=>`${n} ${n>1?many:one}`).concat(trade).join(' · '):`No confirmed findings, investigations, allegations or trading problems in the sources checked.`;
  const parts=[e.legal.index&&`${fmtPts(e.legal.index)} (Legal Trouble 🚨${e.legal.total>100?', capped at 100':''})`,e.insiderCost&&`${fmt1(e.insiderCost)} (a tenth of Insider Trading 📈 ${e.insider.index})`,e.dodgerCost&&`${fmt1(e.dodgerCost)} (a tenth of Stock Disclosure Dodger 🙈 ${e.dodger.index})`].filter(Boolean);
  const total=fmtPts(e.raw);
  const math=parts.length?`<p class="small gh-m"><b>How it was calculated:</b> 100 − ${parts.join(' − ')} = ${e.raw<0?`${total}, shown as <b>0%</b>`:+total===e.pct?`<b>${pct1(e.pct)}</b>`:`${total}, rounded to <b>${pct1(e.pct)}</b>`}.</p>`:'';
  pane.innerHTML=`${embedded?'':gradeHead('Ethics',e.pct,detail,gradeRule('eth'),math+monthlyNote(s,'ethics',e.pct))}${embedded?'':sectionNav([['eth-indexes','Indexes & calculation'],['rec-ethics','Cases & findings'],['eth-timeline','Case timeline'],['eth-trades','Stock trades'],['live-records','Personal finances & latest records']])}${ethIndexes(s,e,{integrity:embedded})}${ethicsHTML(s)}${caseTimelineBlock(s)}${tradingHTML(s)}<section id="live-records" style="margin-top:28px"></section>`;
  mountCaseTimeline(s);mountTradeCharts(s,personTrading(s).rows,'eth-tr');hoverTips(pane);
  window.RecordLive.profile(s,pane.querySelector('#live-records'),['netWorth','trades','legal']);
}

function integrityFundraisingDetails({s,preview,sizes,typed,typedTotal,earmarkEvidence,pledge}){
  const f=preview.fundraising,c=s.camp||{},usd=n=>n==null?'Unknown':fmtFull(n),share=n=>c.receipts>0&&Number.isFinite(n)?`${(n/c.receipts*100).toFixed(2)}% of receipts`:'share unavailable: receipts missing',url=x=>typeof x==='string'?x:x?.u||x?.url||'';
  const donorRows=sizes?.brackets?.map(b=>`<tr><td>${esc(b.label||b.size)}</td><td class="r">${usd(b.total)}</td><td class="r">${share(b.total)}</td></tr>`).join('')||'';
  const pacRows=typed.map(r=>`<tr><td>${esc(r.kind)}</td><td class="r">${usd(r.amount)}</td><td class="r">${share(r.amount)}</td></tr>`).join('');
  const earmarkRows=earmarkEvidence.map(r=>{const href=url(r.src);return `<tr><td>${esc(r.group)}</td><td>${esc(r.period||'Period unavailable')}</td><td class="r">${usd(r.amount)}</td><td>${href?`<a href="${esc(href)}" target="_blank" rel="noopener">FEC source ↗</a>`:'Source unavailable'}</td></tr>`}).join('');
  return `<details class="chart" open><summary><b>Fundraising calculation and source coverage</b></summary><p class="small">${f.complete?`Receipts ${usd(c.receipts)}, ${fmtDate(c.start)} – ${fmtDate(c.end)}.`:`Not graded: ${esc(f.why||'required coverage unavailable')}.`} Shares use this same reporting period.</p><p class="small">M = clamp(75 + D − P − R − E + pledges, 0–100). D ${f.D==null?'unknown':f.D.toFixed(2)} · P ${f.P==null?'unknown':f.P.toFixed(2)} · R ${f.R==null?'unknown':f.R.toFixed(2)} · E ${f.E==null?'unknown':f.E.toFixed(2)} · pledge adjustment ${pledge.points>0?'+':''}${pledge.points}.</p>
  <h4>Donor buckets ${sizes?`· ${esc(sizes.start)} – ${esc(sizes.end)}`:'· not available for this period'}</h4>${donorRows?`<div class="tablewrap"><table><thead><tr><th>FEC bucket</th><th class="r">Dollars</th><th class="r">Receipt share</th></tr></thead><tbody>${donorRows}<tr><td>Itemized, not sorted</td><td class="r">${usd(sizes.notSorted)}</td><td class="r">${share(sizes.notSorted)}</td></tr><tr><td>Self funding / joint fundraising</td><td class="r">${usd(c.self)} / ${usd(c.transfers)}</td><td class="r">${share(c.self==null?null:c.self+(c.transfers||0))}</td></tr></tbody></table></div>`:'<p class="small muted">Missing donor-size fetch is unknown, not zero. Bucket boundaries: under $200 (itemized or unitemized), $200–499, $500–999, $1,000–1,999, and $2,000+.</p>'}
  <h4>PAC types</h4><p class="small">Reviewed PAC rows ${usd(typedTotal)}; campaign PAC total ${usd(c.pac)}. ${f.P==null?'Rows or filing periods do not reconcile; penalty unavailable.':'Same-period categorized PAC coverage reconciles.'}</p>${pacRows?`<div class="tablewrap"><table><thead><tr><th>Category</th><th class="r">Dollars</th><th class="r">Receipt share</th></tr></thead><tbody>${pacRows}</tbody></table></div>`:'<p class="small muted">No reviewed PAC-type rows.</p>'}
  <h4>Earmarks</h4><p class="small">${f.E==null?'Selected conduit collection is partial; total remains unknown.':'Complete reviewed earmark coverage.'} ActBlue and WinRed are excluded. Routed gifts are not added again as direct PAC checks.</p>${earmarkRows?`<div class="tablewrap"><table><thead><tr><th>Group</th><th>Period</th><th class="r">Dollars</th><th>Source</th></tr></thead><tbody>${earmarkRows}</tbody></table></div>`:'<p class="small muted">No sourced earmark total can be established.</p>'}
  <h4>Pledge adjustments</h4><div class="tablewrap"><table><thead><tr><th>Category</th><th>Points</th><th>Review/source</th></tr></thead><tbody>${pledge.rows.map(r=>`<tr><td>${esc(r.category)}</td><td>${r.score>0?'+1':r.score<0?'−1':'0'}</td><td>${r.awaiting?'Awaiting review':r.source?`<a href="${esc(r.source)}" target="_blank" rel="noopener">Evidence ↗</a>`:'No qualifying pledge, sponsorship or cosponsorship evidence recorded'}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function paneIntegrity(s,pane){
  pane.innerHTML=`${integrityPreviewShell(s)}<nav class="jump small" aria-label="Integrity sections"><a href="#integrity-honesty">Honesty</a><a href="#integrity-personal-finances">Personal Finances</a><a href="#integrity-fundraising">Fundraising</a><a href="#integrity-showing-up">Showing Up</a><a href="#integrity-conflicts">Conflicts of Interest</a><a href="#integrity-legal">Legal Trouble</a><a href="#integrity-method">Method & coverage</a><a href="#integrity-history">Historical grades</a></nav><section id="integrity-honesty"><h2>Honesty: Promises Delivered Index</h2><div data-integrity-honesty></div></section><section id="integrity-personal-finances"><h2>Personal Finances</h2><div data-integrity-finances></div></section><section id="integrity-fundraising"><h2>Fundraising</h2><div data-integrity-fundraising-detail><p class="small muted">Loading reviewed sources…</p></div></section><section id="integrity-showing-up"><h2>Showing Up</h2><div data-integrity-showing-up><p class="small muted">Loading the roll-call record…</p></div></section><section id="integrity-conflicts"><h2>Conflicts of Interest</h2><div data-integrity-conflicts><p class="small muted">Loading the disclosure record…</p></div></section><section id="integrity-legal"><h2>Legal Trouble</h2><div data-integrity-legal></div></section><section id="integrity-method"><h2>Methodology and coverage</h2><p>Integrity is provisional and uncalibrated. Component values remain visible even when the overall grade is Not graded. At least two complete components and a sourced Legal Trouble review are required. Missing data is never treated as zero misconduct.</p><p>IntegrityIndex.us inspired the adapted structure. Fundraising and campaign receipts retain reporting dates; holdings and trades retain separate dates. Selected bundler coverage is partial.</p><p><a href="#method-integrity">Full formulas, parameters and source credit</a> · <a href="#method-integrity-log">Separate monthly comparison log</a> · <a href="#method-log">Published grade history</a></p></section><section id="integrity-history"><h2>Historical grades</h2>${historicalIntegrityGrades(s)}</section><div data-integrity-staging hidden></div>`;
  const honesty=pane.querySelector('[data-integrity-honesty]'),fin=pane.querySelector('[data-integrity-finances]'),legal=pane.querySelector('[data-integrity-legal]'),staging=pane.querySelector('[data-integrity-staging]');
  panePromises(s,honesty,{embedded:true});paneEthics(s,staging,{embedded:true});
  const indexes=staging.querySelector('#eth-indexes'),cards=[...(indexes?.querySelectorAll('.ix-card')||[])];
  if(indexes){const legalCard=cards.find(x=>x.textContent.includes('Legal Trouble'));const financeCards=cards.filter(x=>x!==legalCard);indexes.querySelector('.ix-row')?.replaceChildren(...financeCards);if(financeCards.length){indexes.id='integrity-financial-indexes';fin.append(indexes);indexes.querySelector('h3').textContent='Insider Trading and Stock Disclosure Dodger';}if(legalCard){const box=document.createElement('section');box.className='recsec';box.id='eth-indexes';box.innerHTML='<h3>Legal Trouble and calculation</h3>';box.append(legalCard);legal.append(box);}}
  const cases=staging.querySelector('#rec-ethics'),timeline=staging.querySelector('#eth-timeline'),trades=staging.querySelector('#eth-trades'),live=staging.querySelector('#live-records');
  if(cases)legal.append(cases);if(timeline)legal.append(timeline);if(trades)fin.append(trades);
  if(live){live.id='integrity-live-records';fin.append(live);}
  const promiseLive=honesty.querySelector('#live-records');if(promiseLive)promiseLive.id='integrity-honesty-live';
  mountCaseTimeline(s);mountTradeCharts(s,personTrading(s).rows,'eth-tr');hoverTips(pane);
  loadIntegrityPreview(s,pane,personPvp(s));
}
function historicalIntegrityGrades(s){
  const entries=(window.SCORELOG||[]).filter(e=>e.formula!=='six'&&e.scores?.[s.id]).slice().reverse();
  if(!entries.length)return '<p class="small muted">No historical published grades recorded for this profile.</p>';
  return `<details><summary>Ethics and Promises Delivered history (${entries.length} monthly records)</summary><p class="small">Preserved published values; not recalculated or averaged into Integrity.</p><div class="tablewrap"><table><thead><tr><th>Date</th><th>Promises Delivered</th><th>Ethics</th></tr></thead><tbody>${entries.map(e=>{const v=e.scores[s.id],p=v.promises?.pct??null,eth=v.ethics?.pct??null;return `<tr><td>${fmtDate(e.date)}</td><td>${p==null?'Not graded':`${letter(p)} ${p}%`}</td><td>${eth==null?'Not graded':`${letter(eth)} ${eth}%`}</td></tr>`}).join('')}</tbody></table></div></details>`;
}

// ---------- Working Families First tab: votes on scored bills, then who funds them and how those funders wanted them to vote ----------
const PVP_SIDE={people:'Working people',profit:'The wealthy and corporations'};
// State bills on Working Families First (public/state-pvp.json, keyed "state:IA-HF2440-2022"): their title, link, score
// and the worker and business groups that took a side, shaped like a scored federal bill so the same table can show them.
const STATE_NAMES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
const stateBillParts=k=>{const m=/^state:([A-Z]{2})-([A-Z]+)(\d+)-(\d{4})$/.exec(k||'');return m?{st:m[1],type:m[2],num:m[3],year:m[4]}:null;};
function statePvpMark(k){
  const p=stateBillParts(k),b=p&&window.STATE_PVP?.bills?.[k.slice(6)];if(!b)return null;
  const sides=[...(b.worker||[]),...(b.business||[])].map(([group,pos])=>({group,pos:pos==='for'?'support':'oppose'}));
  // Iowa's titles open with "A bill for an act" and end with "(Formerly SSB 1237.) Effective date: …": dropped.
  const t=String(b.title||'').replace(/^An? (?:bill|joint resolution) for an act\s+/i,'').replace(/\s*\((?:Formerly|Effective)[^)]*\)[\s\S]*$/i,'').replace(/\s*Effective date:[\s\S]*$/i,'').replace(/^./,c=>c.toUpperCase());
  return {title:t||`${STATE_NAMES[p.st]||p.st} ${p.type} ${p.num}`,status:'scored',score:b.score,sides,sidesPart:b.score,url:b.url||null,state:p.st};
}
const billUrl=k=>{if(/^state:/.test(k||''))return statePvpMark(k)?.url||null;const eo=/^eo-(\d+)$/.exec(k||'');if(eo)return `https://www.govinfo.gov/link/cpd/executiveorder/${eo[1]}`;const m=/^(\d+)-([a-z]+)-(\d+)$/.exec(k||'');if(!m)return null;const T={hr:'house-bill',s:'senate-bill',hjres:'house-joint-resolution',sjres:'senate-joint-resolution',hconres:'house-concurrent-resolution',sconres:'senate-concurrent-resolution',hres:'house-resolution',sres:'senate-resolution'},A={samdt:'senate-amendment',hamdt:'house-amendment'};return A[m[2]]?`https://www.congress.gov/amendment/${m[1]}th-congress/${A[m[2]]}/${m[3]}`:`https://www.congress.gov/bill/${m[1]}th-congress/${T[m[2]]}/${m[3]}`;};
const billLabel=k=>{const sp=stateBillParts(k);if(sp)return `${STATE_NAMES[sp.st]||sp.st} ${sp.type} ${sp.num} (${sp.year})`;const eo=/^eo-(\d+)$/.exec(k||'');if(eo)return `Executive Order ${eo[1]}`;const m=/^(\d+)-([a-z]+)-(\d+)$/.exec(k||'');if(!m)return k;const L={hr:'H.R.',s:'S.',hjres:'H.J.Res.',sjres:'S.J.Res.',hconres:'H.Con.Res.',sconres:'S.Con.Res.',hres:'H.Res.',sres:'S.Res.',samdt:'S.Amdt.',hamdt:'H.Amdt.'};return `${L[m[2]]} ${m[3]} (${m[1]}th Congress)`;};
const PVP_DID={vote:p=>`Voted ${p}`,sponsored:()=>'Sponsored',cosponsored:()=>'Cosponsored',signed:()=>'Signed into law',vetoed:()=>'Vetoed',order:()=>'Issued the order',statement:p=>`Said they ${p==='support'?'support':'oppose'} it`};
// Working Families First bill scores (grades.js billScore): the badge, a short reason, and the full list of bills on file.
const POS_WORD={support:'supported',oppose:'opposed'};
const signed=n=>n==null?'—':`${n>0?'+':n<0?'−':''}${Math.abs(n)}`;
const srcLink=x=>x?.src?` <a href="${esc(x.src.u)}" target="_blank" rel="noopener">${esc(x.src.t)} ↗</a>`:'';
const billScoreBadge=b=>b.status==='scored'?`<b class="${b.score>0?'gr-A':'gr-F'}">${signed(b.score)}</b>`:`<span class="muted">Not scored</span>`;
const sidesText=b=>(b.sides||[]).map(p=>`${esc(BILL_GROUPS[p.group]?.org||p.group)} ${POS_WORD[p.pos]}`).join(', ');
function billWhyShort(b){
  return [(b.gains||b.access)&&`<b>Who gains (${signed(b.gainsPart)}):</b> ${[b.gains&&`${esc(b.gains.by)}: ${esc(GAINS_STEPS[b.gains.step].toLowerCase())}`,b.access&&`access (${esc(b.access.by)}): ${esc(ACCESS_STEPS[b.access.step].toLowerCase())}`].filter(Boolean).join('; ')}.`,
    b.sides?.length&&`<b>Who took a side (${signed(b.sidesPart)}):</b> ${sidesText(b)}.`].filter(Boolean).join(' ');
}
function billsBlock(bills){
  if(!bills.length)return '';
  const order=b=>b.status==='scored'?0:b.status==='disputed'?1:2;
  const rows=bills.slice().sort((a,b)=>order(a)-order(b)||Math.abs(b.score||0)-Math.abs(a.score||0)||a.title.localeCompare(b.title));
  const n=bills.filter(b=>b.status==='scored').length;
  return `<div class="chart" id="pvp-bills"><h3>Every bill on file</h3><div class="sub">${n} of ${bills.length} bills are scored, from −100 (fully corporate-backed) to +100 (fully worker-backed). Half the score is who gains, from a nonpartisan study; half is which side worker and business groups took. <a href="#method">How bills are scored</a></div>
    <div class="tablewrap"><table><thead><tr><th>Bill</th><th class="r">Score</th><th>Who gains</th><th>Who took a side</th><th>Also on record (not scored)</th></tr></thead><tbody>${rows.map(b=>{const u=billUrl(b.id);
      const who=[...new Set((b.cosponsors||[]).map(c=>c.person))].map(id=>byId[id]?`<a href="#${id}-pvp">${esc(byId[id].short||byId[id].name)}</a>`:'').filter(Boolean);
      return `<tr><td>${u?`<a href="${u}" target="_blank" rel="noopener">${esc(b.title)}</a>`:esc(b.title)}<div class="small muted">${esc(billLabel(b.id))}${b.versions?.length?`; also ${b.versions.map(k=>esc(billLabel(k))).join(', ')}`:''}</div>${who.length?`<div class="small"><b>Sponsors and cosponsors here:</b> ${who.join(', ')}</div>`:''}${b.stated?.length?`<div class="small"><b>Said so publicly</b> (half a vote each)${['support','oppose'].map(pos=>{const l=b.stated.filter(st=>st.pos===pos).map(st=>`${byId[st.person]?`<a href="#${st.person}-pvp">${esc(byId[st.person].short||byId[st.person].name)}</a>`:esc(st.person)}${st.src?` <a href="${esc(st.src.u)}" target="_blank" rel="noopener" title="${esc(st.src.t)}">↗</a>`:''}`);return l.length?` · <b>${pos==='support'?'for':'against'}:</b> ${l.join(', ')}`:'';}).join('')}</div>`:''}</td>
      <td class="r">${billScoreBadge(b)}${b.status!=='scored'?`<div class="small muted">${esc(BILL_STATUS[b.status]||'')}</div>`:''}</td>
      <td class="small">${b.gains||b.access?`<b>${signed(b.gainsPart)}</b>${b.gains?`<div><b>Money (${signed(b.moneyPart)}):</b> ${esc(GAINS_STEPS[b.gains.step])}. ${esc(b.gains.why)}${srcLink(b.gains)}</div>`:''}${b.access?`<div><b>Access (${signed(b.accessPart)}):</b> ${esc(ACCESS_STEPS[b.access.step])}. ${esc(b.access.why)}${srcLink(b.access)}</div>`:''}`:'<span class="muted">No who-gains study on file.</span>'}</td>
      <td class="small">${b.sides?.length?`<b>${signed(b.sidesPart)}</b><ul class="list">${b.sides.map(p=>`<li><b>${esc(BILL_GROUPS[p.group]?.org||p.group)} ${POS_WORD[p.pos]}</b> (${BILL_GROUPS[p.group]?.side==='worker'?'worker side':'business side'}${p.date?', '+esc(p.date):''}). ${esc(p.why)}${srcLink(p)}</li>`).join('')}</ul>`:'<span class="muted">No group positions on file.</span>'}</td>
      <td class="small"><div data-lob="${esc(b.id)}"><span class="muted">Lobbying: checking…</span></div>${b.context?.cbo?`<div><b>CBO:</b> ${esc(b.context.cbo.why)}${srcLink(b.context.cbo)}</div>`:''}${b.context?.note?`<div><b>Note:</b> ${esc(b.context.note.why)}${srcLink(b.context.note)}</div>`:''}${b.context?.whiteHouse?`<div><b>White House:</b> ${esc(POS_WORD[b.context.whiteHouse.pos]||b.context.whiteHouse.pos)}. ${esc(b.context.whiteHouse.why||'')}${srcLink(b.context.whiteHouse)}</div>`:''}</td></tr>`;}).join('')}</tbody></table></div>
    <p class="small muted"><b>Bills that didn't pass</b> count too: sponsoring or cosponsoring one counts like a yes vote, a cited public statement counts half, and a bill counts once across its versions. Cosponsors come from Congress.gov. <b>Lobbying</b> comes from LDA.gov reports that name the bill, in the two years of its Congress. A report says a client lobbied on the bill, not which side it was on, so it's shown here and never scored. Unions are counted by the client's name.</p></div>`;
}
// Fills each bill's lobbying line from the daily refresh (/api/bills), or says the update service isn't running.
async function mountBillLobbying(host){
  const els=[...host.querySelectorAll('[data-lob]')];if(!els.length)return;
  let lob=null,co=null;try{const r=await fetch('/api/bills',{cache:'no-cache'});if(r.ok){const d=await r.json();lob=d.lobbying||{};co=d.coalitions||null;}}catch{}
  const yrs=id=>{const c=Number(id.split('-')[0]),y=1787+2*c;return `${y}–${String(y+1).slice(2)}`;};
  for(const el of els){const x=lob?.[el.dataset.lob],id=el.dataset.lob;
    el.innerHTML=!lob?'<span class="muted">Lobbying counts need the update service running.</span>':!x?'<span class="muted">Lobbying: not checked yet.</span>'
      :`<b>Lobbying (${yrs(id)}):</b> ${x.atLeast?'At least ':''}${x.total.toLocaleString()} report${x.total===1?'':'s'} name it.${x.read?` Of the ${x.read} read, ${x.unions} ${x.unions===1?'was':'were'} filed for unions and ${x.others} for companies and other groups.`:''}${x.unionClients?.length?` Unions: ${esc(x.unionClients.slice(0,4).join(', '))}.`:''}${coalitionsHTML(x,co)}`;}
}
// The coalitions among a bill's lobbying clients, with the member organizations each lists on its registration (LDA.gov
// LD-1: each pays more than $5,000 a quarter toward the lobbying). Organizations, so they're named.
function coalitionsHTML(x,co){
  if(!x?.clients)return '';
  if(!co)return '<div class="small muted" style="margin-top:6px">Lobbying coalitions\' members: not read yet.</div>';
  const found=x.clients.map(c=>({...c,...co.clients?.[c.id]})).filter(c=>c.members?.length);
  if(!found.length)return `<div class="small muted" style="margin-top:6px">None of the ${x.clients.length} clients in the reports read lists member organizations on its registration.</div>`;
  return `<details class="lg-rest" style="margin-top:6px"><summary>${found.length} lobbying coalition${found.length===1?'':'s'} and ${new Set(found.flatMap(c=>c.members)).size} member organizations behind them</summary>
    <p class="small muted">From each client's lobbying registration (LDA.gov): the organizations it lists as affiliated, each paying more than $5,000 a quarter toward the lobbying. A report says a client lobbied on the bill, not which side it took.</p>
    <ul class="list small">${found.map(c=>`<li><b>${c.url?`<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.client||c.name)} ↗</a>`:esc(c.client||c.name)}</b>: ${esc(c.members.slice(0,12).join(', '))}${c.members.length>12?` and ${c.members.length-12} more`:''}</li>`).join('')}</ul></details>`;
}
// The Corporation Compromised 🏢 on the Working Families First tab: its parts, what each is built from, and what's missing.
const CCI_PART={pacShare:'Business PACs\' share of funds raised',employees:'Donor companies\' employees',businessVotes:'Votes with business funders',lobbiedBills:'Profit side on lobbied bills'};
function cciBlock(s,v){
  const c=v.cci;if(!c||s.office)return '';
  const C=CORP_COMPROMISED,m=c.money,bv=c.votes,wt=k=>c.weights?.[k]!=null?`${Math.round(c.weights[k]*100)}% of Corporation Compromised`:'Not counted yet';
  if(c.index==null)return `<div class="chart"><h3>Corporation Compromised 🏢</h3><p class="small muted">${esc(c.why)}, so it isn't counted.</p></div>`;
  const W=C.weights,pc=k=>Math.round(c.parts[k]);
  // The index itself: the parts on file, reweighted.
  const indexHow=`${Math.round(W.pacShare*100)}% PAC share + ${Math.round(W.employees*100)}% employees + ${Math.round(W.businessVotes*100)}% business-funder votes + ${Math.round(W.lobbiedBills*100)}% lobbied bills. A part without data drops out and the rest are reweighted.<div class="ix-f">${c.used.map(k=>`${(c.weights[k]).toFixed(2).replace(/0$/,'')} × ${pc(k)}`).join(' + ')} = <b>${c.index}</b></div><div class="ix-f">In this grade: 0.25 × (100 − ${c.index}) = ${fmt1(0.25*(100-c.index))} of 25 points.</div>`;
  const pacHow=m?(m.pacTotal?`Business PACs' money ÷ funds raised; ${C.pacCeiling}% or more scores 100. Business PACs: companies', trade associations' and cooperatives' (by FEC type, or by name until matched).<div class="ix-f">${fmtFull(m.rowsBusiness)} ÷ ${fmtFull(m.rowsTotal)} (business share of the itemized PAC money) × ${fmtFull(m.pacTotal)} (the cycle's PAC total) = ${fmtFull(Math.round(m.businessPac))}</div><div class="ix-f">${fmtFull(Math.round(m.businessPac))} ÷ ${fmtFull(m.receipts)} = ${fmt1(c.share)}%; ${fmt1(c.share)} ÷ ${C.pacCeiling} × 100 = <b>${pc('pacShare')}</b>${c.share>C.pacCeiling?' (capped)':''}</div>`
    :`Business PACs' money ÷ funds raised; ${C.pacCeiling}% or more scores 100.<div class="ix-f">No PAC money in ${fmtFull(m.receipts)} raised = <b>0</b></div>`):'';
  const voteHow=`Their rate of voting the way business funders that gave to the campaign wanted − their party's rate on the same votes, averaged by money given. ${C.voteCeiling} points above scores 100; at or below the party scores 0. Needs 5 compared votes.`
    +(c.parts.businessVotes!=null?`<div class="ix-f">${fmt1(bv.diff)} ÷ ${C.voteCeiling} × 100 = <b>${c.parts.businessVotes}</b>${bv.diff>C.voteCeiling?' (capped)':bv.diff<=0?' (at or below the party: 0)':''} · ${bv.n} votes</div>`:`<div class="ix-f">${bv?.rows?.length?`${bv.n} of 5 compared votes`:'No business funder took a side on their votes'}: not counted</div>`);
  return `<div class="chart"><h3>Corporation Compromised 🏢</h3><div class="sub">How much of their campaign money comes from businesses' PACs, and how much more often they vote with business funders than their party does. Higher means more. It is a quarter of this grade, as 100 minus Corporation Compromised.</div>
    <div class="cx-stats ix-row">
      ${ixCard({icon:'🏢',name:'Corporation Compromised',value:ix1(c.index),score:c.index,tone:'bad',about:`From ${c.used.length} of its 4 parts. Higher means more reliance on, and siding with, business money.`,how:indexHow})}
      ${ixCard({name:CCI_PART.pacShare,value:ix1(c.parts.pacShare),score:c.parts.pacShare,tone:'bad',about:`${c.share!=null?`${fmt1(c.share)}% of the money raised${m?.start?`, ${period(m.start,m.end)}`:''}`:'No campaign money on file'}. ${wt('pacShare')}.`,how:pacHow})}
      ${ixCard({name:CCI_PART.businessVotes,value:ix1(c.parts.businessVotes),score:c.parts.businessVotes,tone:'bad',about:`${c.parts.businessVotes!=null?`${bv.diff>=0?fmt1(bv.diff)+' points more':fmt1(-bv.diff)+' points less'} often than their party, on ${bv.n} votes`:'Not counted'}. ${wt('businessVotes')}.`,how:voteHow})}
      ${ixCard({name:CCI_PART.employees,value:'—',about:'Not counted yet: the top donor organizations\' employee giving comes from the daily refresh and isn\'t reviewed.',how:`Giving by employees of the companies among their top 20 donor organizations ÷ funds raised; ${C.employeeCeiling}% or more scores 100.`})}
      ${ixCard({name:CCI_PART.lobbiedBills,value:'—',about:'Not counted yet: lobbying on each bill comes from the refresh and isn\'t reviewed.',how:`Of the Working Families First bills a top donor organization lobbied on, the share where they took the Profit side. Needs ${C.minLobbied} such bills.`})}
    </div>
    ${points([['Business funders','The Chamber of Commerce, NFIB, Americans for Prosperity, Club for Growth, and industries\' associations (bankers, mortgage bankers, community banks, Realtors, drug makers, hospitals, credit unions, the crypto industry\'s Fairshake).'],['Left out','Outside spending, which candidates can\'t control.']],'small')}</div>`;
}
function pvpTable(s,v){
  return v.scored.length?`<div class="tablewrap"><table><thead><tr><th>Bill</th><th>${esc(s.short)}</th><th class="r">Bill score</th><th>Delivered more for</th><th class="r">Points</th><th>Why the bill scores this way</th></tr></thead><tbody>${v.scored.map(a=>{const mk=PVP_MARKS.get(a.bill)||statePvpMark(a.bill)||{},u=billUrl(a.bill);return `<tr><td>${u?`<a href="${u}" target="_blank" rel="noopener">${esc(mk.title||billLabel(a.bill))}</a>`:esc(mk.title||a.bill)}<div class="small muted">${esc(billLabel(a.bill))}</div></td><td>${esc(PVP_DID[a.kind](a.pos))}${a.kind==='statement'&&a.ref?` <a href="${esc(a.ref)}" target="_blank" rel="noopener">source ↗</a>`:''}${a.via&&a.via!==a.bill?`<div class="small muted">${esc(billLabel(a.via))}</div>`:''}</td><td class="r">${billScoreBadge(mk)}</td><td><b class="${a.took==='people'?'gr-A':'gr-F'}">${PVP_SIDE[a.took]}</b></td><td class="r">${a.points}</td><td class="small">${billWhyShort(mk)}</td></tr>`}).join('')}</tbody></table></div>${v.scored.some(a=>stateBillParts(a.bill))?`<p class="small muted"><b>State bills:</b> ${esc(s.short)} has no actions on scored bills in Congress, so their state legislature's bills count instead. A state bill is scored only when the state's own lobbyist records show both a worker group and a business group taking a side on it.</p>`:''}<p class="small muted">Every bill on file, with all its evidence and who lobbied on it: <a href="#scores-pvp">Working Families First scores</a>.</p>`
    :`<div class="note">${PVP_MARKS.size?`${esc(s.short)} has no recorded ${s.office?'signing, veto or executive order':'vote or sponsorship'} on any of the ${PVP_MARKS.size} scored bill${PVP_MARKS.size===1?'':'s'}.`:`<b>No bills are scored yet.</b>${points([['When a bill counts','Once a nonpartisan study of who gains from it is cited, or worker and business groups took opposite sides on it.'],['What will show here','Each scored vote and sponsorship, the side it took, and the evidence behind the bill.']])}`}</div>`;
}
function panePvp(s,pane){
  const v=personPvp(s);
  const detail=v.pct!=null?`${v.nPeople} of ${v.n} scored actions delivered more for working people; ${v.nProfit} more for the wealthy and corporations.`:!PVP_MARKS.size?'No bills have been scored yet, so no one has this grade.':v.n?`${v.n} of the ${MIN_PVP_ACTIONS} scored actions a grade needs.`:`None of ${esc(s.short)}'s recorded ${s.office?'bill signings, vetoes or executive orders':'votes or sponsorships'} is on a scored bill yet.`;
  const billMath=`working-people points ÷ all points = ${v.people} ÷ (${v.people} + ${v.profit}) = ${v.billsPct}%`;
  const math=v.pct==null?'':v.blended?`<p class="small gh-m"><b>How it was calculated:</b> the bills, ${billMath}, count three quarters; 100 minus Corporation Compromised 🏢 (${v.cci.index}) counts one quarter: 0.75 × ${v.billsPct} + 0.25 × ${100-v.cci.index} = ${fmt1(v.raw)}, rounded to <b>${pct1(v.pct)}</b>. Each ${s.office?'signing, veto or order':'vote or sponsorship'} counts its bill's strength (a +75 bill counts 0.75), and a bill counts once.</p>`
    :`<p class="small gh-m"><b>How it was calculated:</b> ${billMath.replace(/ = (\d+)%$/,' = <b>$1%</b>')}. Each ${s.office?'signing, veto or order':'vote or sponsorship'} counts its bill's strength (a +75 bill counts 0.75), and a bill counts once.${v.cci?.why?` The Corporation Compromised 🏢 isn't counted: ${esc(v.cci.why.toLowerCase())}.`:''}</p>`;
  const table=pvpTable(s,v);
  pane.innerHTML=`${gradeHead('Working Families First',v.pct,detail,gradeRule('pvp'),math+monthlyNote(s,'pvp',v.pct))}
  <div class="chart"><h3>Who the record delivered more for</h3><div class="sub"><b>Right of 50%:</b> leans toward working people. <b>Left:</b> leans toward the wealthy and corporations. <a href="#scores-pvp">Everyone on one chart</a></div>
    ${divergingRows([{label:s.name,sub:`${v.people} points for working people · ${v.profit} for the wealthy and corporations`,value:v.pct,cls:v.pct==null?'':'gr-'+gradeKey(v.pct),note:v.pct==null?`${v.n} of ${MIN_PVP_ACTIONS} scored actions`:`${v.n} scored actions`}])}</div>
  ${cciBlock(s,v)}
  <h3 style="margin:18px 0 8px">${s.office?'Scored bills signed or vetoed, and executive orders':'Scored votes and sponsorships'}</h3>${table}
  <p class="note"><a href="#${s.id}-connections">Explore funders, donor alignment and money/vote histories →</a></p>`;
  hoverTips(pane);
  bindTips(pane);
}

// The votes, bills and actions behind the match, kept in separate, labeled sections by kind of record.
// Committee seats, full committees first with their subcommittees beneath, and the sectors each one oversees.
function committeeBlock(s){
  const list=committeesOf(s), info=id=>COMMITTEES.committees[id]||{name:id};if(!list.length)return '';
  const full=[...new Set(list.map(c=>fullCommittee(c.id)))], seat=id=>list.find(c=>c.id===id);
  return `<section class="recsec" id="rec-cmte"><div class="kicker">Committee assignments</div><h3 style="margin-top:4px">Committees in the ${COMMITTEES.congress}th Congress</h3>
  <div style="margin:0 0 8px">${points([['Source',`The <a href="${esc(COMMITTEES.source)}" target="_blank" rel="noopener">congress-legislators</a> project, checked ${fmtDate(COMMITTEES.checked)}.`],['Colored tags','The sectors each committee oversees.'],['Why it matters','A stock trade in one of these sectors counts toward Trade Conflicts, on the Ethics Record tab. The sector list is a draft under review.']],'small')}</div>
  <ul class="list small cmte">${full.map(id=>{const c=seat(id),i=info(id),sec=(COMMITTEE_SECTORS[id]||{}).sectors||[],subs=list.filter(x=>x.id!==id&&fullCommittee(x.id)===id);
    return `<li>${i.url?`<a href="${esc(i.url)}" target="_blank" rel="noopener">${esc(i.name)} ↗</a>`:esc(i.name)}${c&&c.title?` <span class="chip ghost">${esc(c.title)}</span>`:''}${c?'':' <span class="small muted">(subcommittee seat only)</span>'}${sec.map(x=>` <span class="chip warn">${esc(x)}</span>`).join('')}${subs.length?`<div class="muted">Subcommittees: ${subs.map(x=>esc(info(x.id).name)+(x.title?` (${esc(x.title)})`:'')).join('; ')}</div>`:''}</li>`;}).join('')}</ul></section>`;
}
// Position by issue: where the record sits between liberal and conservative in each category (public/lean.js).
// Context only, never part of a grade.
function positionBlock(s){
  const cats=sixOf(s).ideology.categories||[],placed=cats.filter(c=>c.lean!=null);
  if(!placed.length)return `<section class="recsec" id="rec-pos"><div class="kicker">Category by category</div><h3 style="margin-top:4px">Position by category</h3><p class="small muted">No votes, bills or statements on the coded questions yet for ${esc(s.short)}.</p></section>`;
  // (leanRows draws a positive lean to the liberal side)
  const rows=cats.map(c=>c.lean==null?{label:c.label,sub:'',lean:null,empty:c.onRecord?'No left–right question on record':'No record yet'}:
    {label:c.label,sub:c.questions.filter(q=>q.lean!=null).map(q=>q.q).join(' · '),lean:-c.lean,value:signed(c.lean),note:leanLabel(c.lean),tip:`${c.label}: ${signed(c.lean)}, the average of ${c.n} question${c.n===1?'':'s'}`});
  return `<section class="recsec" id="rec-pos"><div class="kicker">Category by category</div><h3 style="margin-top:4px">Position by category</h3>
    ${points([['How to read it','A bar to the left means the record leans liberal in that category, and to the right conservative. The longer the bar, the stronger the lean; a short bar near the center means a mixed record.'],['Based on','The questions in each category with a liberal side: votes, bills, amendments, cosponsorships and statements, one credit per bill.']],'small')}
    ${leanRows(rows)}
    ${tableView(['Category','Lean','Questions placed'],cats.map(c=>[esc(c.label),c.lean==null?'—':signed(c.lean),`${c.n} of ${c.questions.length}`]))}</section>`;
}
function recordInto(s,host){
  const inc=!s.cand;
  const SV=inc?(s.chamber==='S'?DATA.votes:[]):(s.senateVotes?DATA.votes.filter(v=>s.id in v.pos):[]);
  const HV=inc?(s.chamber==='H'?DATA.hvotes:[]):(s.ideoKind==='house'?DATA.hvotes.filter(v=>s.id in v.pos):[]);
  const ev=evidenceOf(s);
  const jump=[SV.length&&['rec-sv','Senate votes'],HV.length&&['rec-hv','House votes'],!inc&&['rec-other',recordHeading(s)],committeesOf(s).length&&['rec-cmte','Committees'],hasStateRecord(s)&&['state-bills','State legislative record'],['live-records','Latest official records']].filter(Boolean);
  host.innerHTML=`
  <h2 id="m-record" style="margin-top:34px">Votes, committees & official actions</h2>
  <p class="intro">${inc?`${esc(s.short)}'s positions on consequential ${CH[s.chamber].name} roll calls, sponsored bills`:esc(REC_LABEL[s.recordType]||'')+'. '+esc({member_of_congress:'Positions on key House roll calls and notable sponsored bills',senator:'Positions on key Senate roll calls and notable sponsored bills',former_member_of_congress:'Votes and bills from '+s.short+"'s time in Congress",state_legislator:'Recorded votes and bills from '+s.short+"'s time in a state legislature",executive:'No legislative votes in executive office; major official actions are listed instead',none:'No legislative voting record; documented public actions and commitments are listed instead'}[s.recordType]||'')}${hasStateLeg(s)&&s.recordType!=='state_legislator'?', a separate state legislative record':''}. Each item links to its source. Your match uses the coded evidence from these records.</p>
  <div class="note" style="margin-bottom:12px"><b>Evidence available:</b> ${esc(ev.label)}.</div>
  <nav class="jump small">${jump.map(([k,l])=>`<a href="#${k}">${esc(l)}</a>`).join('')}</nav>
  ${keyVotesBlock(s,SV,'Key U.S. Senate votes','rec-sv')}
  ${keyVotesBlock(s,HV,'Key U.S. House votes','rec-hv')}
  ${inc?'':
  `<section class="recsec" id="rec-other"><div class="kicker">${esc(recordKicker(s))}</div><h3 style="margin-top:4px">${esc(recordHeading(s))}</h3>
    <div>${s.record.map(r=>`<div class="vote"><div class="d">${esc(r.date||'')}</div><div><div class="t">${esc(r.title)}</div><div class="s">${esc(r.detail)}</div><div class="s muted">${esc(r.area||'')}${r.src?` · <a href="${esc(r.src.u)}" target="_blank" rel="noopener">${esc(r.src.t)} ↗</a>`:''}${(r.more||[]).map(m=>` · <a href="${esc(m.u)}" target="_blank" rel="noopener">${esc(m.t)} ↗</a>`).join('')}</div></div><div class="pos"><span class="chip ${posClass(r.position)}">${esc(r.position||'')}</span></div></div>`).join('')}</div></section>`}
  ${committeeBlock(s)}
  ${hasStateRecord(s)?'<section class="recsec state" id="state-bills"><p class="small muted">Loading the state legislative record…</p></section>':''}
  <section id="live-records" style="margin-top:28px"></section>`;
  mountStateBills(s,host.querySelector('#state-bills'));
  host.querySelectorAll('#rec-sv,#rec-hv').forEach(sec=>{const V=sec.id==='rec-sv'?SV:HV;const f=sec.querySelector('[data-vf]'),L=sec.querySelector('[data-vl]');
    const draw=a=>{L.innerHTML=V.filter(v=>!a||v.area===a).slice().sort((x,y)=>y.date.localeCompare(x.date)).map(v=>{const p=v.pos[s.id]||'—';return `<div class="vote"><div class="d">${v.date}</div><div><div class="t"><a href="${voteUrl(v)}" target="_blank" rel="noopener">${esc(v.short)}</a></div><div class="s">${esc(v.issue)} · ${esc(v.result)}</div><div class="s muted">${esc(v.area)}</div><div class="s" style="margin:4px 0">${leanTag(v)}</div>${billDetails(v)}</div><div class="pos">${voteText(v,p)}</div></div>`}).join('');};
    draw('');f.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;f.querySelector('.active').classList.remove('active');b.classList.add('active');draw(b.dataset.a);});});
  host.querySelectorAll('.jump a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t)t.scrollIntoView({behavior:'smooth',block:'start'});}));
  bindTips(host);
  // The state record (above) takes the place of the refresh's live one, which it shows itself when nothing is saved.
  window.RecordLive.profile(s,host.querySelector('#live-records'),hasStateRecord(s)?['crs','official-acts','committees','votes']:['crs','official-acts','stateBills','committees','votes']);
}

// ---------- Promises Delivered tab: the grade, then every statement check behind it ----------
// For a president: PolitiFact's promise trackers, each tally as a bar, with sourced examples of each rating.
const PF_RATING={kept:['good','✓','Promise Kept'],compromise:['warn','◐','Compromise'],broken:['crit','✕','Promise Broken'],stalled:['neutral','…','Stalled'],inTheWorks:['neutral','…','In the Works']};
function trackerBlock(s){
  const T=s.promiseTrackers||[];if(!T.length)return '';
  const seg=(n,col)=>n?`<i style="flex:${n};background:${col}"></i>`:'';
  return `<h2 id="p-trackers" style="margin-top:6px">PolitiFact promise trackers</h2>
  <p class="intro">${esc(s.short)}'s promise grade uses PolitiFact's own ratings.</p>${points([['What PolitiFact checks',`Each campaign promise against what happened, including the executive orders and bills ${esc(s.short)} signed or vetoed.`],['How each rating counts','Promise Kept 1, Compromise ½, Promise Broken 0. The same as the checks on other profiles.'],['Not counted yet','Stalled and In the Works. They wait for a final rating.']])}
  ${T.map(t=>{const c=t.counts,rated=(c.kept||0)+(c.compromise||0)+(c.broken||0),waiting=(c.stalled||0)+(c.inTheWorks||0);
    return `<div class="chart pf-tracker"><h3>${esc(t.name)} <span class="muted" style="font-weight:600">· ${esc(t.term)}</span></h3>
    <div class="sub">${esc(t.rater)} · ratings ${t.final?'':'as of '}${esc(t.asOf)} · <a href="${esc(t.url)}" target="_blank" rel="noopener">Every promise on PolitiFact ↗</a></div>
    <div class="hc-seg pf-bar" role="img" aria-label="${esc(`${t.name}: ${c.kept||0} kept, ${c.compromise||0} compromise, ${c.broken||0} broken${waiting?`, ${waiting} stalled or in the works`:''}`)}">${seg(c.kept,'var(--good)')}${seg(c.compromise,'var(--warn)')}${seg(c.broken,'var(--crit)')}${seg(c.stalled,'var(--muted)')}${seg(c.inTheWorks,'var(--line-2)')}</div>
    <ul class="pf-tally">${['kept','compromise','broken','stalled','inTheWorks'].filter(k=>c[k]!=null).map(k=>{const [cls,ic,lab]=PF_RATING[k];return `<li><span class="chip ${cls}">${ic} ${lab}</span><b class="num">${c[k]}</b></li>`}).join('')}</ul>
    <p class="small muted" style="margin:6px 0 0">${esc(t.about)} <b>Counted here:</b> ${rated} with a final rating${waiting?`; ${waiting} not counted yet`:''}.</p>
    ${t.examples?.length?`<h4 style="margin:14px 0 6px">Examples</h4><ul class="pf-ex">${t.examples.map(x=>{const [cls,ic,lab]=PF_RATING[x.rating];return `<li><span class="chip ${cls}">${ic} ${lab}</span><div><b>${esc(x.title)}</b><div class="small" style="color:var(--ink-2);margin-top:2px">${esc(x.did)}</div><div class="small" style="margin-top:2px">${x.action?`<a href="${esc(x.action.u)}" target="_blank" rel="noopener">${esc(x.action.t)} ↗</a> · `:''}<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.urlT||'PolitiFact rating')} ↗</a></div></div></li>`}).join('')}</ul><p class="small muted" style="margin:6px 0 0">A sample of the ratings. The tally above counts all ${rated+waiting} promises.</p>`:''}
    <p class="small" style="margin:8px 0 0"><b>Source:</b> <a href="${esc(t.src.u)}" target="_blank" rel="noopener">${esc(t.src.t)} ↗</a>${t.also?` · <a href="${esc(t.also.u)}" target="_blank" rel="noopener">${esc(t.also.t)} ↗</a>`:''}</p></div>`}).join('')}`;
}
// Under a money pledge (a statement tagged "pledge"): what the records on file show now (public/pledges.js). Shown only;
// the reviewed verdict above it is the one the Promise score counts.
const PLEDGE_CHIP={kept:['good','✓'],'not-kept':['crit','✕'],mixed:['warn','◐'],against:['warn','◐'],waiting:['neutral','…'],none:['neutral','…']};
function pledgeBlock(s,x){
  const c=pledgeCheck(DATA,s,x);if(!c)return '';
  const [cls,icon]=PLEDGE_CHIP[c.outcome];
  // Only the reports on file are read, so "after the pledge" names the dates they cover.
  const when=c.span?`in the ${c.span.n} report${c.span.n===1?'':'s'} on file${c.since?' after the pledge':''} (${period(c.span.start,c.span.end)})`:c.since?`in the reports on file after ${fmtDate(c.since)}`:'in the reports on file';
  const pacList=rows=>{const top=rows.slice().sort((a,b)=>b.amount-a.amount);
    return `<ul class="list small" style="margin:4px 0 0">${top.slice(0,6).map(r=>`<li>${orgName(r.name,ORGS.about(r.name,'pac'))}: ${fmtFull(r.amount)}${r.report?` (${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.report)} ↗</a>`:esc(r.report)})`:''}</li>`).join('')}${top.length>6?`<li>${top.length-6} more, on the Money &amp; Influence tab</li>`:''}</ul>`;};
  let body;
  if(c.totals){
    const corp=c.kind==='corporate-pac',n=c.counted.after.length;
    body=points([
      [corp?'Company PACs':'Ideological PACs',`${n?`${fmtFull(c.totals.after)} from ${n} contribution${n===1?'':'s'} ${when}`:`none ${when}`}${corp?'. These are PACs the FEC records as sponsored by a corporation.':'. These are PACs in this app\'s "ideological, single-issue and advocacy" sector, assigned from their names.'}${n?pacList(c.counted.after):''}`],
      c.totals.during?['In the report covering the pledge date',`${fmtFull(c.totals.during)}. A report can't be split by day, so it is shown here and decides nothing.`]:null,
      c.totals.beside?['Trade and membership groups\' PACs',`${fmtFull(c.totals.beside)} ${when}. Listed, not counted: they are funded by a group's members, not by one company.`]:null,
      c.totals.unknown?['No FEC type on file yet',`${fmtFull(c.totals.unknown)} from ${c.unknown.after.length+c.unknown.during.length} contribution${c.unknown.after.length+c.unknown.during.length===1?'':'s'} ${when}. These PACs haven't been matched to their FEC registration yet, so a company's PAC can't be told apart from a trade group's.`]:null,
      ...c.bundled.map(b=>[`Bundled through ${esc(b.org)}`,`${fmtFull(b.amount)} ${b.when==='undated'?'(the months weren\'t saved, so it decides nothing)':b.when==='during'?'in the month of the pledge (decides nothing)':b.when}. <a href="${esc(b.src)}" target="_blank" rel="noopener">FEC ↗</a>`]),
      c.refunded.length?['Returned',c.refunded.map(r=>`${esc(r.name)} ${fmtFull(r.amount)}`).join('; ')+', not counted.']:null,
      ['How it\'s checked',`Each FEC report that starts on or after the pledge date counts${c.since?'':' (here, every report on file, because the statement covers the whole campaign)'}. ${corp?'Only PACs sponsored by a corporation count; leadership PACs, unions and trade groups don\'t.':'Gifts a group bundled from its donors through its PAC count too.'}`]],'small');
  }else{
    const a=c.actions;
    body=a.length?`<ul class="list small" style="margin:4px 0 0">${a.map(r=>`<li><b>${r.way==='for'?'Backed':'Against'}:</b> ${esc(r.what)} ${esc(r.measure)}, ${esc(r.title)}${r.date?` (${fmtDate(r.date)})`:''}. <a href="${esc(r.src.u)}" target="_blank" rel="noopener">${esc(r.src.t)} ↗</a></li>`).join('')}</ul>`
      :`<p class="small" style="margin:4px 0 0">No sponsorship, cosponsorship or vote on the ${c.bills.length} bill${c.bills.length===1?'':'s'} on file for this.</p>`;
    body+=points([['How it\'s checked',`Sponsoring, cosponsoring or voting for one of the bills on the Legislation tab that would ${c.kind==='stock-trading'?'ban or limit members\' stock trading':c.kind==='lobbying'?'ban lobbying by former members':'overturn Citizens United'} counts as backing it. A vote against one is weighed with the reason given (for example, a section the bill carried on something else), so it is reviewed rather than counted as a broken pledge.`]],'small');
  }
  return `<div class="note small" style="margin-top:12px"><div class="k" style="margin-bottom:6px"><b>Checked against the records on file · ${esc(c.label)}</b> <span class="chip ${cls}">${icon} ${esc(c.outcomeLabel)}</span></div>${body}
    ${c.conflict?`<p class="small" style="margin:8px 0 0"><b>Flagged for review:</b> the records point the other way from the reviewed verdict above. The reviewed verdict is still the one counted until it's checked again.</p>`:''}
    <p class="small muted" style="margin:6px 0 0">Shown only. The verdict above is the reviewed one, and it is the one the grade counts.</p></div>`;
}
function panePromises(s,pane,{embedded=false,bare=false}={}){
  const pr=SCORER.promises(s), out=pr.notCounted, pf=!!(s.promiseTrackers||[]).length;
  const detail=pf&&pr.pct!=null?`${pr.kept} of ${pr.clear} promises with a final PolitiFact rating kept, ${pr.half} compromises, ${pr.broken} broken.`:pr.pct!=null?`${pr.kept} of ${pr.clear} decided promises kept${pr.partly?`, ${pr.partly} partially kept`:''}${pr.broken?`, ${pr.broken} broken`:''}${pr.alleged?`, ${pr.alleged} allegedly broken`:''}.`:pr.total?`${pr.clear} clear check${pr.clear===1?'':'s'} so far; a grade needs ${MIN_CHECKS}.`:'No statements checked yet.';
  const bar=pr.pct!=null?`<div class="hc-seg gh-bar" aria-hidden="true">${pr.kept?`<i style="flex:${pr.kept};background:var(--good)"></i>`:''}${pr.half?`<i style="flex:${pr.half};background:var(--warn)"></i>`:''}${pr.broken+pr.alleged?`<i style="flex:${pr.broken+pr.alleged};background:var(--crit)"></i>`:''}</div>`:'';
  const math=pf&&pr.pct!=null?`<p class="small gh-m"><b>How it was calculated:</b> (${pr.kept} kept + ${pr.half} × ½ compromise) ÷ ${pr.clear} promises with a final rating = <b>${pct1(pr.pct)}</b>.${out?` ${out} Stalled or In the Works ${out===1?'is':'are'} not counted yet.`:''}</p>`
    :pr.pct!=null?`<p class="small gh-m"><b>How it was calculated:</b> (${pr.kept} kept${pr.partly?` + ½ × ${pr.partly} partially kept`:''}) ÷ ${pr.clear} decided = <b>${pct1(pr.pct)}</b>.${out?` ${out} ambiguous or outcome check${out===1?' is':'s are'} listed below but not counted.`:''}</p>`:'';
  pane.innerHTML=`
  ${bare?'':embedded?`<div class="chart"><h3>Promise index · Honesty</h3><p class="small">${esc(detail)} ${pr.pct==null?'Not graded until at least three checks count.':`Honesty: ${pct1(pr.pct)}.`}</p>${bar}${math}</div>`:gradeHead('Promises Delivered',pr.pct,detail,gradeRule('prom'),bar+math+monthlyNote(s,'promises',pr.pct))}<div class="page-eyebrow">WHAT WAS SAID → WHAT THE RECORD SHOWS</div>
  ${trackerBlock(s)}
  ${bare?'':`<section class="consistency-block" id="statement-consistency" aria-label="Statement–action consistency"></section>`}
  ${pf&&!s.statements.length?'':`<details class="consistency-legacy"${bare?' open':''}><summary>Every promise check (${s.statements.length})</summary><p class="intro">Each check pairs something ${esc(s.short)} said or promised with what the record shows. The label rates that match, not whether the policy is good.</p>
  <dl class="legendlist small">
    <div><dt><span class="chip good">✓ Consistent</span></dt><dd>The action matches the statement.</dd></div>
    <div><dt><span class="chip crit">✕ Direct contradiction</span></dt><dd>The record directly conflicts with what was said.</dd></div>
    <div><dt><span class="chip warn">◐ Partly consistent</span></dt><dd>Part of the record matches the statement, and part conflicts with it.</dd></div>
    <div><dt><span class="chip neutral">? Ambiguous or incomplete evidence</span></dt><dd>The statement and the action point different ways, but whether they conflict depends on how you read them. Or the evidence is incomplete.</dd></div>
    <div><dt><span class="chip serious">↻ Changed position</span></dt><dd>A clear or admitted reversal over time.</dd></div>
    <div><dt><span class="chip neutral">◇ Outcome check</span></dt><dd>The action fit the reasons given at the time, but later events bear on it.</dd></div>
    <div><dt><span class="chip neutral">… No related bill yet</span></dt><dd>Nothing has come up to act on yet. Not counted until something does.</dd></div>
  </dl>
  <div style="margin:0 0 10px">${points([['How each check counts','Consistent 1. Partly consistent or changed ½. Contradicted 0.'],['Not acted on',`A promise ${esc(s.short)} could have acted on but didn't by the end of the term is closed as contradicted.`],['Vague goals',`Such as "fight for families." Listed but never scored.${pr.vague?` ${pr.vague} ${pr.vague>1?'are':'is'} listed below.`:''}`],['Said in debate',`A statement made the day of the vote or the day before ("I rise in support of this bill") nearly always matches the vote that follows, so it is listed but not scored.${pr.debate?` ${pr.debate} ${pr.debate>1?'are':'is'} listed below.`:''}`]],'small')}</div>
  ${s.statements.map(x=>{const [cls,lab]=ASSESS[x.assessment];return `
  <article class="stmt ${x.assessment}">
    <h3>${esc(x.topic)}${x.promise?' <span class="chip ghost">Promise</span>':''}${x.vague?' <span class="chip ghost">Vague goal · not scored</span>':''}${x.debate&&!x.vague?' <span class="chip ghost">Said in debate · not scored</span>':''}</h3>
    <div class="sd">
      <div><div class="k">What was said</div><div>${esc(x.said.text)}</div><div class="src">${esc(x.said.date)} · <a href="${esc(x.said.src.u)}" target="_blank" rel="noopener">${esc(x.said.src.t)} ↗</a></div></div>
      <div><div class="k">What the record shows</div><div>${esc(x.did.text)}</div><div class="src">${esc(x.did.date)} · <a href="${esc(x.did.src.u)}" target="_blank" rel="noopener">${esc(x.did.src.t)} ↗</a></div></div>
    </div>
    ${x.record?`<div class="small" style="margin-top:10px;color:var(--ink-2)"><b>Context:</b> ${esc(x.record)} ${x.recordSrc?`<a href="${esc(x.recordSrc.u)}" target="_blank" rel="noopener">${esc(x.recordSrc.t)} ↗</a>`:''}</div>`:''}
    ${x.unacted?`<div class="small" style="margin-top:10px;color:var(--ink-2)"><b>Not acted on by the end of the term</b>${x.unacted.date?` (${esc(x.unacted.date)})`:''}: ${esc(x.unacted.reason||'')}</div>`:''}
    <div class="verdict"><span class="chip ${cls}">${AICON[x.assessment]} ${lab}</span><div class="note">${esc(x.note)}</div></div>
    ${x.found?`<div class="small" style="margin-top:6px;color:var(--ink-2)">Found by the promise finder in ${esc(FOUND_IN[x.found.source]||'a statement')}, ${x.found.link==='subject'?'linked to the bill by its subject':'which names the bill'}; reviewed ${esc(x.found.reviewed||'')}.</div>`:''}
    ${pledgeBlock(s,x)}
  </article>`}).join('')}</details>`}
  <section id="live-records" style="margin-top:28px"></section>`;
  if(!bare)void mountConsistency(pane.querySelector('#statement-consistency'),s.id);
  window.RecordLive.profile(s,pane.querySelector('#live-records'),['crec-day','hearings','statements','wayback','factcheck','news']);
}

function paneSources(s,pane){
  const list=[];
  list.push({t:'FEC candidate financial summary ('+s.fecCand+')',u:fecCandUrl(s.fecCand)});
  list.push({t:'FEC filings, '+s.cmteName+' ('+s.fecCmte+')',u:`https://docquery.fec.gov/cgi-bin/forms/${s.fecCmte}/`});
  list.push({t:'FEC independent expenditures for this candidate',u:fecIeUrl(s.fecCand)});
  if(s.ideo&&s.ideo.icpsr)list.push({t:'Voteview DW-NOMINATE record',u:`https://voteview.com/person/${s.ideo.icpsr}`});
  if(s.ideoSrc)list.push(s.ideoSrc);
  if(s.statusSrc)list.push(s.statusSrc);
  (s.record||[]).forEach(r=>{if(r.src)list.push(r.src)});
  s.out.cms.forEach(x=>{const m=cmOf(x[0]);if(m[4])list.push({t:m[1]+': affiliation source',u:m[4]})});
  s.pac.filings.forEach(f=>list.push({t:'FEC report '+f.report+' ('+f.start+' to '+f.end+'), Schedule A line 11C',u:f.url}));
  if(s.camp.src)list.push({t:'FEC committee summary, 2025–26: '+(s.camp.cmte||s.fecCmte),u:s.camp.src});
  s.statements.forEach(x=>{list.push(x.said.src);list.push(x.did.src);if(x.recordSrc)list.push(x.recordSrc)});
  s.ethics.forEach(e=>e.sources.forEach(x=>list.push(x)));
  s.bills.forEach(b=>list.push({t:b.num+' — '+b.title,u:b.url}));
  if(s.stateRecord){s.stateRecord.service.forEach(x=>{if(x.src)list.push(x.src)});s.stateRecord.items.forEach(x=>{if(x.src)list.push(x.src)});}
  {const r=raceOf(s);if(r&&r.rating&&r.rating.src)list.push(r.rating.src);}
  const seen=new Set();const uniq=list.filter(x=>x&&x.u&&!seen.has(x.u)&&seen.add(x.u));
  pane.innerHTML=`<h2>Sources for this profile</h2><p class="intro">${uniq.length} distinct records and reports. Roll-call votes link to their official tallies from the Legislative Activity tab; every independent expenditure links to its FEC filing from the Money &amp; Influence tab.</p><ul class="list">${uniq.map(x=>`<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a> <span class="small muted mono">${esc(x.u.replace(/^https?:\/\//,'').split('/')[0])}</span></li>`).join('')}</ul>`;
}

// How many covered races are called, and which are not yet.
function resultsLine(){
  const all=DATA.races.concat(DATA.liteRaces),c=resultCounts(all);
  return `${c.decided} of ${c.total} races called as of ${fmtDate(DATA.election.asof)}.${c.pending.length?` Not called yet: ${c.pending.map(r=>esc(r.label)).join(', ')}.`:''} A race counts as called once a news organization calls it or the loser concedes. Unofficial until each state certifies. <a href="#method-results">How results are shown</a>`;
}
// ---------- Legislation (public/legislation-page.js) ----------
// The tab: a card for each bill the site follows (public/bills.js billFamilies), with search, issue, status and sort; and
// a page for each bill (#legislation-<bill id>): where it stands, every roll call with each party's split and the
// lawmakers on each side, the groups that wanted it passed or opposed it with their records and the money they put into
// the races tracked here, whether the lawmakers each group helped voted its way, who gains, its sponsors here and the
// lobbying on it. It replaces the Bills page (#bills links open it).
let lgState={q:'',issue:'',status:'',sort:'money'},LG_BILLS=null;
const lgBills=()=>LG_BILLS||(LG_BILLS=legislationModel(DATA,{scored:PVP_BILLS,voteParty:window.VOTE_PARTY,orgOf:k=>groupInfo(DATA,k).org,
  billQuestions:BILL_QUESTIONS,questions:QUESTIONS.questions,categories:QUESTIONS.categories}));
const LG_DIR=new Map([...SENATE,...HOUSE].map(x=>[x.id,x]));
const lgName=id=>byId[id]?.name||BASIC[id]?.name||LG_DIR.get(id)?.name||id;
function renderLegislation(init){
  if(init)lgState={...lgState,...init};
  const bills=lgBills();
  app.innerHTML=gridHTML(bills,lgState);
  const page=app.querySelector('.lg-page');
  const redraw=()=>{const list=filterBills(bills,lgState);$('#lg-cards').innerHTML=list.length?list.map(lgCardHTML).join(''):'<p class="muted">No bill matches.</p>';
    $('#lg-count').textContent=list.length===bills.length?`${bills.length} bills · ${bills.filter(b=>b.st.key==='law').length} became law`:`${list.length} of ${bills.length} bills`;};
  $('#lg-q').addEventListener('input',e=>{lgState.q=e.target.value;redraw();});
  page.addEventListener('change',e=>{const k=e.target.dataset.lg;if(k){lgState[k]=e.target.value;redraw();}});
  const open=c=>{location.hash=`#legislation-${c.dataset.bill}`;};
  // An issue chip on a card shows the bills under that issue, in place of opening the bill.
  page.addEventListener('click',e=>{const i=e.target.closest('[data-issue]');
    if(i){lgState.issue=i.dataset.issue;const sel=page.querySelector('[data-lg="issue"]');if(sel)sel.value=lgState.issue;redraw();page.scrollIntoView({block:'start',behavior:'smooth'});return;}
    const c=e.target.closest('[data-bill]');if(c&&!e.target.closest('a'))open(c);});
  page.addEventListener('keydown',e=>{const c=e.target.closest('[data-bill]');if(c&&e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(c);}});
}
// Colors each group name marked data-group by its lean (public/group-lean.json), and adds the reason to its hover text.
let LEAN_DATA;
const groupLean=()=>LEAN_DATA??=fetch('/group-lean.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
async function paintLean(root){
  const d=await groupLean();if(!d||!root.isConnected)return;
  const years=(d.cycles||[]).map(String);
  for(const el of root.querySelectorAll('[data-group]:not([data-person]):not(button),[data-rating]')){
    const t=groupLeanTag(el.dataset.group?d.groups?.[el.dataset.group]:d.ratings?.[el.dataset.rating],years);
    if(t)el.classList.add('lean',t.cls);
    // The same hover card as everywhere else (public/orgs.js) on a group name that has none yet.
    const nm=el.textContent.trim(),key=el.dataset.rating||el.dataset.group,tip=el.getAttribute('data-tip');
    const full=!tip&&(el.dataset.rating?ORGS.rating(key):ORGS.group(key));
    if(full){el.dataset.tipName=nm;el.setAttribute('data-tip',`${nm}: ${full}`);el.setAttribute('aria-label',`${nm}: ${full}`);el.classList.add('org');bindTips({querySelectorAll:()=>[el]});continue;}
    if(!t)continue;
    const card=tip&&tip.includes('\n•'),text=card?tip:tip?`${tip} ${t.text}`:`${el.textContent}: ${t.text}`;
    if(!card){el.setAttribute('data-tip',text);el.setAttribute('aria-label',text);}
    if(!tip){el.classList.add('org');bindTips({querySelectorAll:()=>[el]});}
  }
}
function renderBill(id){
  const bills=lgBills(),b=bills.find(x=>x.id===id||(x.keys||[]).includes(id));
  if(!b){app.innerHTML=`<section class="lg-bill"><a class="small" href="#legislation">← All legislation</a><h1 class="lg-h1">Bill not found</h1><p class="muted">No bill on file has the number ${esc(id)}.</p></section>`;return;}
  document.title=`${b.title} · CivicTrace`;
  const PN={R:'Republicans',D:'Democrats',I:'Independents'};
  const voteBlock=v=>{
    const t=v.party||{},bars=['R','D','I'].filter(p=>t[p]&&((t[p].Yea||0)+(t[p].Nay||0))).map(p=>{const y=t[p].Yea||0,n=t[p].Nay||0;
      return `<div class="lg-pb"><span>${PN[p]}</span><div class="lg-track" role="img" aria-label="${PN[p]}: ${y} Yea, ${n} Nay"><i style="width:${(y/(y+n)*100).toFixed(1)}%"></i></div><b>${y} Yea · ${n} Nay</b></div>`;}).join('');
    const side=w=>Object.entries(v.pos||{}).filter(([,x])=>normVote(x)===w).map(([pid])=>pid);
    const chips=ids=>{const known=ids.filter(pid=>byId[pid]),rest=ids.filter(pid=>!byId[pid]);
      return (known.map(pid=>`<a class="lg-pc lg-p${esc(byId[pid].party)}" href="#${esc(pid)}">${esc(byId[pid].name)}</a>`).join('')||(rest.length?'':'<span class="muted small">None</span>'))
        +(rest.length?`<details class="lg-rest"><summary>${known.length?'+ ':''}${rest.length} other member${rest.length===1?'':'s'}</summary><p>${rest.map(pid=>BASIC[pid]?`<a href="#${esc(pid)}">${esc(lgName(pid))}</a>`:esc(lgName(pid))).join(', ')}</p></details>`:'');};
    const yea=side('Yea'),nay=side('Nay');
    return `<div class="lg-vote"><div class="lg-vh"><b>${esc(v.chamber)}: ${esc(v.short||v.question||'Roll call')}</b><span>${fmtDate(v.date)} · ${esc(v.result||'')} · <a href="${esc(voteUrl(v))}" target="_blank" rel="noopener">Roll call ↗</a></span></div>
      ${v.question?`<div class="small muted">${esc(v.question)}</div>`:''}${bars}
      ${yea.length||nay.length?`<div class="lg-who"><div><span class="lg-k">Yea (${yea.length})</span>${chips(yea)}</div><div><span class="lg-k">Nay (${nay.length})</span>${chips(nay)}</div></div>`:''}</div>`;};
  const groupLine=g=>{const info=groupInfo(DATA,g.group),m=g.money,hv=helpedVoted(b,g);
    const parts=m?[m.for&&`<span class="lg-for">${lgMoney(m.for)} to help</span>`,m.against&&`<span class="lg-against">${lgMoney(m.against)} against</span>`,m.routed&&`${lgMoney(m.routed)} in members' gifts it forwarded`,m.pac&&`${lgMoney(m.pac)} from its PACs`].filter(Boolean):[];
    return `<li><div class="lg-gh"><b data-group="${esc(g.group)}"${info.about?` class="org" data-tip="${esc(`${info.org}: ${info.about}`)}"`:''}>${esc(info.org)}</b>${g.src?.u?` <a class="lg-src" href="${esc(g.src.u)}" target="_blank" rel="noopener" title="${esc(g.src.t||'Source')}">record ↗</a>`:''}${m?.fewDonors?' <span class="lg-flag lg-dark">◐ lists few donors</span>':''}</div>
      ${g.why?`<div class="lg-m">${esc(g.why)}</div>`:''}
      <div class="lg-m">${parts.length?`${parts.join(' · ')} in the races tracked here`:'No money in the races tracked here'}</div>
      ${hv.n?`<div class="lg-m">Lawmakers it helped who voted on this: <b class="lg-ink">${hv.ok} of ${hv.n}</b> voted its way</div>`:''}${npOf(window.NONPROFITS,{group:g.group})?`<div class="lg-m">${npLine(npOf(window.NONPROFITS,{group:g.group}))}</div>`:''}</li>`;};
  const statusSrc=b.statusSrc?.u?` <a href="${esc(b.statusSrc.u)}" target="_blank" rel="noopener" title="${esc(b.statusSrc.t||'')}">Source ↗</a>`:'';
  const where=b.status==='law'?`<b>Became law</b>: ${esc(b.law||'')}, signed ${fmtDate(b.date)}.${statusSrc}`:`<b>${b.reintroduced?'Not passed; reintroduced':'Not passed'}</b>: ${esc(b.stage||'')}${statusSrc}`;
  const here=[...new Set([...(b.work?.cosponsors||[]),...(b.cosponsors||[])].map(c=>c.person))].filter(pid=>byId[pid]).map(pid=>`<a href="#${pid}">${esc(byId[pid].short||byId[pid].name)}</a>`);
  const gains=b.work?.gains,u=billUrl(b.id),F=b.sides.for,A=b.sides.against;
  const jump=[['lg-where','Where it stands'],['lg-votes','Votes'],['lg-sides','Who wanted what'],gains?['lg-gains','Who gains']:null,['lg-lobby','Who lobbied'],['lg-sponsor','Sponsor funding'],['lg-more','Sponsors & lobbying']].filter(Boolean);
  app.innerHTML=`<section class="lg-bill">
    <a class="small" href="#legislation">← All legislation</a>
    <header class="lg-bh"><div class="page-eyebrow">${esc(b.num)}${b.congress?` · ${ordinal(b.congress).toUpperCase()} CONGRESS`:''}${b.law?` · ${esc(String(b.law).toUpperCase())}`:''}</div>
      <h1 class="lg-h1">${esc(b.title)}</h1>
      <div class="row lg-chips"><span class="chip lg-st lg-${b.st.key}">${esc(b.st.label)}${b.status==='law'&&b.date?` · ${fmtDate(b.date)}`:''}</span>${b.area?`<span class="chip">${esc(b.area)}</span>`:''}${pfText(b.pf)?`<span class="chip">Working Families First: ${esc(pfText(b.pf))}</span>`:''}${u?`<a class="chip" href="${u}" target="_blank" rel="noopener">Congress.gov ↗</a>`:''}</div>
      ${issueChips(b)}
      ${b.summary?`<p class="lg-lede">${esc(b.summary)}${b.summarySrc?.u?` <a class="lg-src" href="${esc(b.summarySrc.u)}" target="_blank" rel="noopener" title="${esc(b.summarySrc.t||'')}">Summary source ↗</a>`:''}</p>`:''}
      ${b.note?`<p class="small muted">${esc(b.note)}</p>`:''}</header>
    <nav class="lg-tabs" aria-label="On this page">${jump.map(([k,l],n)=>`<button type="button" data-jump="${k}"${n===0?' class="active"':''}>${esc(l)}</button>`).join('')}</nav>
    <div class="lg-stats"><div class="lg-stat"><span>Roll calls</span><b>${b.votes.length}</b><small>${esc(b.votes.length?[...new Set(b.votes.map(v=>v.chamber))].join(' and '):'none on record')}</small></div>
      <div class="lg-stat"><span>Groups on record</span><b>${F.length} for · ${A.length} against</b><small>with their records linked</small></div>
      <div class="lg-stat"><span>Its backers' money</span><b class="lg-for">${lgMoney(b.moneyFor)}</b><small>in the races tracked here</small></div>
      <div class="lg-stat"><span>Its opponents' money</span><b class="lg-against">${lgMoney(b.moneyAgainst)}</b><small>in the races tracked here</small></div></div>
    <div class="chart lg-sec" id="lg-where"><h3>Where it stands</h3><p class="small" style="margin:6px 0 0">${where}</p>${(b.steps||[]).length?`<ul class="list small">${b.steps.map(x=>`<li>${esc(x.text)}${x.src?.u?` <a href="${esc(x.src.u)}" target="_blank" rel="noopener" title="${esc(x.src.t||'')}">Source ↗</a>`:''}</li>`).join('')}</ul>`:''}</div>
    <div class="chart lg-sec" id="lg-votes"><h3>The votes</h3><div class="sub">Each roll call, how each party split, and the lawmakers on each side: names are profiles on this site.</div>${b.votes.length?b.votes.map(voteBlock).join(''):'<p class="muted small">No roll call on this bill is on file.</p>'}</div>
    <div class="chart lg-sec" id="lg-sides"><h3>Who wanted what, and their money</h3><div class="sub">Groups with a documented side (their statements, key-vote letters and scorecards, linked), the money each put into the races tracked here, and how the lawmakers it helped voted on this bill. Money in a race isn't proof it changed a vote. Each name's color is the party its money mostly helps (<a href="#method-lean">how</a>).</div>${leanLegendHTML()}
      <div class="lg-sides"><div class="lg-side"><h4><i class="sw lg-sw-for"></i>Wanted it passed (${F.length})</h4>${F.length?`<ul>${F.map(groupLine).join('')}</ul>`:'<p class="small muted">No position on file.</p>'}</div>
        <div class="lg-side"><h4><i class="sw lg-sw-against"></i>Opposed it (${A.length})</h4>${A.length?`<ul>${A.map(groupLine).join('')}</ul>`:'<p class="small muted">No position on file.</p>'}</div></div></div>
    ${gains?`<div class="chart lg-sec" id="lg-gains"><h3>Who gains</h3><div class="sub">The Working Families First score${pfText(b.pf)?`: ${esc(pfText(b.pf))}`:''} (−100 to +100), half from a nonpartisan study of who gains, half from which worker and business groups took sides. <a href="#method-peoplefirst">How it's calculated</a></div>${gains.why?`<p class="lg-lede" style="margin:8px 0 0">${esc(gains.why)}${gains.src?.u?` <a class="lg-src" href="${esc(gains.src.u)}" target="_blank" rel="noopener" title="${esc(gains.src.t||'')}">${esc(gains.by||'Source')} ↗</a>`:''}</p>`:''}</div>`:''}
    ${billInfluenceHTML(window.BILL_INFLUENCE?.bills?.[b.id])}
    <div class="chart lg-sec" id="lg-more"><h3>Sponsors and lobbying</h3>
      <p class="small" style="margin:6px 0 0"><b>Sponsors and cosponsors on this site:</b> ${here.length?here.join(', '):'none'}</p>
      ${b.issue?`<p class="small muted" style="margin:6px 0 0"><b>Counts in Your match</b> under "${esc(ISSBY[b.issue]?.label||b.issue)}": sponsoring or cosponsoring it counts toward "${esc(ISSBY[b.issue]?.[b.side]||b.side)}".</p>`:''}
      <div class="small" style="margin-top:6px" data-lob="${esc(b.id)}"></div></div>
    <p class="small muted">Sources: Senate and House roll calls; the bill's summary and status sources (linked); groups' own records (linked); FEC records of the money in the races tracked here. People who give are added up, never named.</p></section>`;
  // An issue chip on a bill's page opens the tab with that issue's bills.
  app.querySelector('.lg-bh')?.addEventListener('click',e=>{const i=e.target.closest('[data-issue]');if(!i)return;lgState={...lgState,q:'',status:'',issue:i.dataset.issue};location.hash='#legislation';});
  app.querySelector('.lg-tabs').addEventListener('click',e=>{const t=e.target.closest('[data-jump]');if(!t)return;app.querySelectorAll('.lg-tabs button').forEach(x=>x.classList.toggle('active',x===t));document.getElementById(t.dataset.jump)?.scrollIntoView({block:'start',behavior:'smooth'});});
  mountBillLobbying(app);bindTips(app);hoverTips(app);paintLean(app);
}

// ---------- compare ----------
let cmpGrp='all';
function renderCompare(){
  const V=CH[cmpCh].votes, M=MEM.filter(s=>s.chamber===cmpCh).concat(cmpCh==='S'?CANDS.filter(s=>s.senateVotes):[]);
  const areas=[...new Set(V.map(v=>v.area))].sort();
  app.innerHTML=`
  <section class="hero" style="padding-bottom:10px"><div class="asof">Roll calls since 2021 · ideology · money</div><h1 style="margin-top:8px">Compare</h1>
  <p class="lede">Two views of the ${ALL.length} people profiled.</p>${points([['Votes','How the senators and representatives voted on important roll calls. Former members\' votes are included for the years they served.'],['Side by side','Ideology, campaign funds and outside spending for everyone.']],'lede-pts')}
  <div class="toolbar"><div class="seg" id="cs"><button data-c="S" class="${cmpCh==='S'?'active':''}">Senate votes</button><button data-c="H" class="${cmpCh==='H'?'active':''}">House votes</button></div></div></section>
  <div class="filters" id="cf"><button class="active" data-a="">All areas</button>${areas.map(a=>`<button data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div>
  ${vtLegend()}<div class="matrix"><table id="mx"><thead><tr><th>Vote</th>${M.map(s=>`<th class="sen"><a href="#${s.id}">${esc(s.short)}</a><br><span class="chip ${s.party}" style="margin-top:4px">${s.party}-${esc(seatLabel(s))}</span>${s.recordType==='former_member_of_congress'?'<div class="small muted" style="font-weight:400;text-transform:none;letter-spacing:0">former senator</div>':''}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
  <section class="section">
    <h2>Side by side</h2>
    <p class="intro">Click a column to sort.</p>${points([['Money','Campaign funds and outside spending are separate columns, each with its own dates, on one shared scale. They are never added together.'],['Ideology','Percentiles are within each member\'s own chamber. Candidates without a congressional record show their record type.'],['Different evidence','Some people have U.S. votes, some state votes, some no voting record. Ideology cells can\'t be compared across those types.']])}
    <div class="toolbar" style="margin:0 0 10px"><div class="seg" id="cg"><button data-g="all" class="${cmpGrp==='all'?'active':''}">All ${ALL.length}</button><button data-g="S" class="${cmpGrp==='S'?'active':''}">Senate races</button><button data-g="H" class="${cmpGrp==='H'?'active':''}">House races</button></div></div>
    <div class="tablewrap"><table id="side"><thead><tr><th><button data-k="name">Name</button></th><th><button data-k="pctl">Voting record</button></th><th class="r"><button data-k="unity">Party unity</button></th><th><button data-k="rc">Campaign funds raised</button></th><th><button data-k="of">Outside spending for</button></th><th><button data-k="oa">Outside spending against</button></th><th><button data-k="al">Compared with your choices</button></th></tr></thead><tbody></tbody></table></div>
    <div style="margin:8px 0 0">${points([['Campaign funds','FEC two-year summaries, through the date shown for each person (mostly June 30, 2026).'],['Outside spending',`General-election independent expenditures through ${fmtDate(DATA.ie_asof)}.`],['Montana','In the three-way race, the outside-spending columns show only spending aimed directly at that candidate.']],'small')}</div>
  </section>`;
  const draw=a=>{$('#mx tbody').innerHTML=V.filter(v=>!a||v.area===a).slice().sort((x,y)=>y.date.localeCompare(x.date)).map(v=>`<tr><td class="v"><a href="${voteUrl(v)}" target="_blank" rel="noopener"><b>${esc(v.short)}</b></a><div class="s">${v.date} · ${esc(v.result)} · ${esc(v.area)}</div></td>${M.map(s=>{const p=v.pos[s.id]||'—';return `<td class="c">${voteText(v,p)}</td>`}).join('')}</tr>`).join('');};
  draw('');
  $('#cf').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('#cf .active').classList.remove('active');b.classList.add('active');draw(b.dataset.a);});
  $('#cs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;location.hash='compare-'+(b.dataset.c==='H'?'house':'senate');});
  const all=ALL.map(s=>{const sc=scoreFor(s);return {s,sc,name:s.name,pctl:s.ideo?s.ideo.lo:-1,unity:s.ideo&&s.ideo.unity!=null?s.ideo.unity:-1,rc:s.camp.missing?-1:s.camp.receipts,of:s.out.for.total,oa:s.out.against.total,al:sc.score==null?-1:sc.score}});
  let sort={k:'rc',dir:-1};
  const cell=(v,max,col,sub)=>v<0?'<span class="muted">No FEC report yet</span>':`<div class="mini"><span class="num" style="min-width:4.6em"><b>${fmt$(v)}</b></span><span class="tr"><b style="width:${Math.max(.5,v/max*100)}%;background:var(${col})"></b></span></div>${sub?`<div class="small muted">${sub}</div>`:''}`;
  const drawS=()=>{
    const rows=all.filter(x=>cmpGrp==='all'||x.s.chamber===cmpGrp);
    const max=Math.max(1,...rows.map(x=>Math.max(x.rc,x.of,x.oa)));
    rows.sort((a,b)=>{const x=a[sort.k],y=b[sort.k];return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*sort.dir});
    $('#side tbody').innerHTML=rows.map(({s,rc,of,oa,sc})=>`<tr><td><a href="#${s.id}-finance">${esc(s.name)}</a><div class="row" style="margin-top:3px"><span class="chip ${s.party}">${s.party}-${esc(seatLabel(s))}</span><span class="${chipCls(s)}">${chipCh(s)}</span></div></td><td class="small">${esc(ideoText(s).short)}<div class="muted">${esc(evidenceOf(s).kind==='us'?'U.S. votes':evidenceOf(s).kind==='former'?'past congressional record':evidenceOf(s).kind==='state'?'state legislative record':evidenceOf(s).kind==='exec'?'executive record, no votes':'no voting record')}</div></td><td class="r">${s.ideo&&s.ideo.unity!=null?s.ideo.unity+'%':'—'}</td><td style="min-width:170px">${cell(rc,max,'--s1',s.camp.missing?'':'through '+fmtDate(s.camp.end))}</td><td style="min-width:170px">${cell(of,max,'--neutral',s.out.incomplete.length?'incomplete data':'')}</td><td style="min-width:170px">${cell(oa,max,'--neutral','')}</td><td style="min-width:150px">${scoreBadge(sc)}<div class="small muted">${esc(evidenceMix(s))}</div></td></tr>`).join('');bindTips(app);};
  drawS();
  $('#side thead').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;sort=sort.k===k?{k,dir:-sort.dir}:{k,dir:k==='name'?1:-1};drawS();});
  $('#cg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cmpGrp=b.dataset.g;$('#cg .active').classList.remove('active');b.classList.add('active');drawS();});
}

// ---------- methodology ----------
// ---------- profile charts: Ethics case timeline and trading, Working Families First donors, Money & Influence Analysis ----------
const CASE_COLOR={finding:'var(--s1)',open:'var(--s2)',closed:'var(--s3)',allegation:'var(--cx-other)'};
const CASE_LABEL={finding:'Confirmed finding',open:'Open investigation',closed:'Investigation closed without a finding',allegation:'Allegation'};
function caseRows(s){
  return (s.ethics||[]).filter(e=>e.outcome!=='None found'&&['finding','investigation','allegation'].includes(e.status)).map(e=>{
    const y=(String(e.date||'').match(/\b(?:19|20)\d{2}\b/g)||[]).map(Number),k=e.status==='investigation'?(e.stage==='open'?'open':'closed'):e.status;
    return {label:e.title,from:y[0]||null,to:y.length>1?y.at(-1):null,status:k,statusLabel:CASE_LABEL[k],when:e.date};
  });
}
function caseTimelineBlock(s){
  const rows=caseRows(s).filter(r=>r.from);if(!rows.length)return '';
  return `<div class="chart" id="eth-timeline"><h3>Case timeline</h3><div class="sub">Each entry across the years it covers, colored by its current status. When a case changes, its status is updated instead of adding a new entry, so each counts once.</div>
    <div class="cx-plot" id="eth-tl"></div>${legend(Object.keys(CASE_LABEL).filter(k=>rows.some(r=>r.status===k)).map(k=>[CASE_COLOR[k],CASE_LABEL[k]]))}
    ${tableView(['Entry','Status','Dates'],rows.map(r=>[esc(r.label),esc(r.statusLabel),esc(r.when)]))}</div>`;
}
// Trading charts, for reviewed trades (and, on the latest-records card, for trades not reviewed yet).
function tradeChartsBlock(rows,sectors,id){
  if(!rows.length)return '';
  const by={};for(const r of rows)if(r.sector)by[r.sector]=(by[r.sector]||0)+1;
  const cats=Object.entries(by).map(([label,value])=>({label,value,hi:sectors.includes(label)})).sort((a,b)=>b.value-a.value);
  return `<div class="chart"><h3>Days from trade to disclosure</h3><div class="sub">One dot per trade. Reports are due within ${LATE_DAYS} days. Dots past the line were late.</div><div class="cx-plot" id="${id}-delay"></div>${legend([['var(--crit)','Late or never disclosed'],['var(--cx-other)','On time']])}</div>
    ${cats.length?`<div class="chart"><h3>Trades by sector</h3><div class="sub">Sectors their committees oversee are highlighted. A trade in a single company's stock in one of them counts as a committee conflict.</div>${categoryBars(cats,{highlightLabel:'Overseen by their committees',otherLabel:'Other sectors'})}</div>`:''}
    <div class="chart"><h3>Trades and votes</h3><div class="sub"><b>Above the line:</b> buys. <b>Below:</b> sells. <b>Ticks on the line:</b> their key votes. <b>Ringed dot:</b> a trade near a related vote. Once reviewed, it counts in Trade Conflicts 📈.</div><div class="cx-plot" id="${id}-tl"></div>${legend([['var(--s3)','Buy'],['var(--s2)','Sell'],['var(--ink-2)','Recorded vote']])}</div>`;
}
function personVotes(s){return DATA.votes.concat(DATA.hvotes).filter(v=>v.pos&&/^(Yea|Nay|Aye|No)$/i.test(v.pos[s.id]||'')).map(v=>({date:v.date,label:`${v.short}: voted ${v.pos[s.id]}`}));}
function mountTradeCharts(s,rows,id){
  if(!rows.length||!document.getElementById(id+'-delay'))return;
  const tr=rows.map(r=>({...r,company:r.company||r.asset}));
  const span=tr.map(r=>r.traded).filter(Boolean).sort(),from=addMonths(span[0].slice(0,7),-3),to=addMonths(span.at(-1).slice(0,7),3);
  const ev=personVotes(s).filter(v=>v.date.slice(0,7)>=from&&v.date.slice(0,7)<=to);
  const f=()=>{drawDelay(document.getElementById(id+'-delay'),tr,LATE_DAYS);drawTradeTimeline(document.getElementById(id+'-tl'),tr,ev);};f();resizers.push(f);
}
function mountCaseTimeline(s){const el=document.getElementById('eth-tl');if(!el)return;const rows=caseRows(s).filter(r=>r.from);const f=()=>drawCaseTimeline(document.getElementById('eth-tl'),rows,CASE_COLOR);f();resizers.push(f);}

// Working Families First: the person's own diverging bar, and the tree map of their top donors.
const catLabel=c=>c==='small'?'Small-dollar donors':DATA.categories[c]||SECTOR_LABEL_EXTRA[c]||c;
function donorTreemapBlock(s){
  const p=s.pac||{},t=topDonors(p.rows,DATA.pacNames,s.camp&&!s.camp.missing?s.camp.unitemized:0);
  if(!t.tiles.length)return `<div class="chart"><h3>Top donors</h3><p class="small muted">No PAC contributions or small-dollar totals are on file for ${esc(s.short)}'s campaign.</p></div>`;
  const tiles=t.tiles.map(x=>({...x,alignLabel:ALIGN_LABEL[x.align],catLabel:catLabel(x.cat),about:x.cat==='small'?whoOf(SMALL_DOLLAR_ABOUT):whoOf(ORGS.about(x.label,'pac'))}));
  const sum=k=>tiles.filter(x=>x.align===k).reduce((n,x)=>n+x.value,0);
  return `<div class="chart" id="pvp-donors"><h3>Top ${tiles.length} donors</h3><div class="sub">${points([['Tile size',`The amount given${p.window?` (PAC contributions ${esc(p.window)}; small-dollar donors ${s.camp?period(s.camp.start,s.camp.end):''})`:''}.`],['People-aligned','Unions, plus small-dollar donors as one tile.'],['Profit-aligned','Corporate PACs and industry groups.'],['Other','Leadership, party and ideological committees.'],['Sectors','Assigned by this app from each committee\'s name.'],t.rest&&['Not shown',`${t.rest} smaller PACs (${fmtFull(t.restAmount)}).`]],'small')}</div>
    <div class="cx-plot" id="pvp-tm"></div>${legend([['var(--s1)',`People-aligned ${fmt$(sum('people'))}`],['var(--s5)',`Profit-aligned ${fmt$(sum('profit'))}`],['var(--cx-other)',`Other ${fmt$(sum('other'))}`]])}
    ${tableView(['Donor','Amount','Alignment','Sector'],tiles.map(x=>[orgName(x.label,x.about),fmtFull(x.value),x.alignLabel,esc(x.catLabel)]))}
    <p class="small" style="margin:8px 0 0"><a href="#${s.id}-finance">Outside spending by sector, for and against, on the Money &amp; Influence tab →</a></p></div>`;
}
function mountTreemap(s){const el=document.getElementById('pvp-tm');if(!el)return;const p=s.pac||{},t=topDonors(p.rows,DATA.pacNames,s.camp&&!s.camp.missing?s.camp.unitemized:0);
  const tiles=t.tiles.map(x=>({...x,alignLabel:ALIGN_LABEL[x.align],catLabel:catLabel(x.cat),about:x.cat==='small'?whoOf(SMALL_DOLLAR_ABOUT):whoOf(ORGS.about(x.label,'pac'))}));const f=()=>drawTreemap(document.getElementById('pvp-tm'),tiles);f();resizers.push(f);}

const H0=()=>window.FUNDHIST?monLabel(window.FUNDHIST.start.slice(0,7)):'2019';
// Outside spending for and against, each split by the spenders' sectors and colored People- or Profit-aligned.
function outsideSectorBlock(s){
  const o=s.out;if(!o||!o.cms?.length)return '';
  const by=outsideBySector(o.cms,cmOf),F=by.for.reduce((t,x)=>t+x.amount,0),A=by.against.reduce((t,x)=>t+x.amount,0),q=moneyRatio(F,A);
  const fw=o.multi?'Supporting':'For',aw=o.multi?'Opposing':'Against';
  const cats=[...new Set([...by.for,...by.against].map(x=>x.cat))];
  const amt=(side,c)=>side.find(x=>x.cat===c)?.amount||0;
  return `<div class="chart" id="f-out-sector"><h3>Outside spending by sector</h3><div class="sub">${points([['Each bar',`Split by the spending groups' sectors, ${period(o.start,o.end)}.`],['People-aligned','Unions.'],['Profit-aligned','Industry and corporate groups.'],['Other','Party, ideological and candidate-aligned groups.'],['Sectors','Assigned by this app from each committee\'s name. Under review.']],'small')}</div>
    ${q?`<p class="small" style="margin:0 0 6px"><span class="hc-ratio" style="margin-left:0;font-size:.8rem">${q.oneSided?`<b class="${q.side}">${esc(q.text[0].toUpperCase()+q.text.slice(1))}</b>`:`For-to-against <b class="${q.side}">${esc(q.text)}</b>`}</span></p>`:''}
    ${sectorSpendBars(by,catLabel,{fw,aw})}${legend([['var(--s1)',ALIGN_LABEL.people],['var(--s5)',ALIGN_LABEL.profit],['var(--cx-other)',ALIGN_LABEL.other]])}
    ${tableView(['Sector','Alignment',`Amount ${fw.toLowerCase()}`,`Amount ${aw.toLowerCase()}`],cats.map(c=>[esc(catLabel(c)),ALIGN_LABEL[categoryAlign(c)],fmtFull(amt(by.for,c)),fmtFull(amt(by.against,c))]))}</div>`;
}

// ---------- score pages: each grade ranks everyone; people who are "Not graded" stay as grey rows ----------
const SCORE_PAGES=[['ideology','Ideology'],['word','Trustworthy'],['showsup','Effectiveness'],['unbought','Big Money Independence'],['aboveboard','Ethics Record'],['peoplefirst','Working Families First'],['match','Your Match']];
const gradeFill=p=>GRADE_COLOR[gradeKey(p)];
const whoSub=s=>`${partyName(s.party)} · ${chipCh(s)} · ${seatLabel(s)}`;
// Points lost on the Ethics grade, by kind, in the palette's fixed order.
const ETH_SEGS=[{key:'finding',label:'Legal Trouble: confirmed findings',color:'var(--s1)'},{key:'open',label:'Legal Trouble: open investigations',color:'var(--s2)'},{key:'allegation',label:'Legal Trouble: unresolved allegations',color:'var(--cx-other)'},{key:'closed',label:'Legal Trouble: closed without a finding',color:'var(--s3)'},{key:'insider',label:'Insider Trading (a tenth)',color:'var(--s4)'},{key:'dodger',label:'Stock Disclosure Dodger (a tenth)',color:'var(--s5)'}];
const PROM_SEGS=[{key:'kept',label:'Kept',color:'var(--good)'},{key:'partly',label:'Partially kept (½)',color:'var(--warn)'},{key:'broken',label:'Broken',color:'var(--crit)'},{key:'alleged',label:'Allegedly broken',color:'var(--crit)',cls:'cx-hatch'}];
// The points each part took off. Legal Trouble is split by status, scaled down when its total is capped at 100.
function ethicsPoints(s){const e=personEthics(s),L=e.legal,k=L.total?L.index/L.total:0,by=st=>Math.round(L.rows.filter(r=>r.status===st).reduce((t,r)=>t+r.points,0)*k*10)/10;
  return {e,parts:{finding:by('finding'),open:by('open'),allegation:by('allegation'),closed:by('closed'),insider:Math.round(e.insiderCost*10)/10,dodger:Math.round(e.dodgerCost*10)/10}};}
// Their decided promises by verdict (the same count the grade uses).
function promiseCounts(s){const p=SCORER.promises(s,SIX_CTX.today);return {kept:p.kept,partly:p.partly,broken:p.broken,alleged:p.alleged};}
// One letter grade for everyone, highest first; the people not graded yet follow, with why.
function scoresGrade(host,key,note){
  const rows=ALL.map(s=>({s,x:sixOf(s)[key]})).sort((a,b)=>(b.x.pct??-1)-(a.x.pct??-1)||a.s.name.localeCompare(b.s.name));
  const graded=rows.filter(r=>r.x.pct!=null).length;
  host.innerHTML=`<div class="chart"><h3>${esc(SIX_BY[key].name)}</h3><div class="sub">${graded} of ${ALL.length} have enough evidence for a grade. <a href="#method-${key}">How it's calculated</a></div>
    ${rankBars(rows.map(({s,x})=>({label:s.name,sub:whoSub(s),href:`#${s.id}-${key}`,value:x.pct,color:x.pct==null?null:gradeFill(Math.min(100,x.pct)),cls:x.pct==null?'':'gr-'+gradeKey(Math.min(100,x.pct)),display:x.pct==null?'':`${gradeMark(x.pct)} ${pct1(x.pct)}`,note:x.pct==null?x.why:note(x),tip:x.pct==null?x.why:`${s.name}: ${pct1(x.pct)}`})))}
    ${tableView(['Name','Score','Based on'],rows.map(({s,x})=>[`<a href="#${s.id}-${key}">${esc(s.name)}</a>`,x.pct==null?'Not graded yet':`${gradeMark(x.pct)} ${pct1(x.pct)}`,esc(x.pct==null?x.why:note(x))]))}</div>`;
}
// Ideology: everyone from most liberal to most conservative, and Voteview's chamber chart.
function scoresLean(host){
  const rows=ALL.map(s=>({s,x:sixOf(s).ideology})).sort((a,b)=>(a.x.lean??999)-(b.x.lean??999)||a.s.name.localeCompare(b.s.name));
  host.innerHTML=`<div class="chart"><h3>From most liberal to most conservative</h3><div class="sub">The overall lean from each record, −100 to +100. A position, not a grade. ${rows.filter(r=>r.x.lean!=null).length} of ${ALL.length} have enough categories to place.</div>
    ${tableView(['Name','Lean','Categories','DW-NOMINATE'],rows.map(({s,x})=>[`<a href="#${s.id}-ideology">${esc(s.name)}</a>`,x.lean==null?'Not placed yet':`<b${leanStyle(x.lean)}>${signed(x.lean)}</b> · ${esc(x.label)}`,x.scored,x.dw==null?'—':signed(x.dw)]))}</div><div id="sc-dw"></div>`;
  scoresIdeology(host.querySelector('#sc-dw'));
}
// Big Money Independence reads each person's financial disclosure from the official records, so it is graded on the profile.
function scoresUnbought(host){
  host.innerHTML=`<div class="chart"><h3>Big Money Independence</h3><div class="sub">IntegrityIndex.us's published formula. Each grade is figured on the profile from the FEC reports and the financial disclosure read from the official records, so open a profile to see it. <a href="#method-unbought">How it's calculated</a></div>
    ${tableView(['Name','Raised','From PACs'],ALL.filter(s=>!s.office).map(s=>[`<a href="#${s.id}-unbought">${esc(s.name)}</a>`,s.camp?.missing?'No FEC report yet':fmt$(s.camp?.receipts),s.camp?.receipts>0?`${(100*(s.camp.pac||0)/s.camp.receipts).toFixed(1)}%`:'—']))}</div>`;
}
function renderScores(sub){
  sub=({promises:'word',ethics:'aboveboard',integrity:'word',pvp:'peoplefirst'})[sub]||sub;if(!SCORE_PAGES.some(([k])=>k===sub))sub='ideology';
  const N=ALL.length,title=SCORE_PAGES.find(([k])=>k===sub)[1];
  const head=`<section class="hero" style="padding-bottom:6px"><div class="asof">Scores · ${N} politicians and candidates</div><h1 style="margin-top:8px">${esc(title)}</h1>
    <p class="lede">${esc(SIX_BY[sub]?.q||'Each page ranks everyone on one score.')}</p>${points([['Data points','Each row says what the score is built on.'],['Not graded','People with too little evidence are still listed, not left out.']],'lede-pts')}
    <nav class="sc-tabs" aria-label="Score pages">${SCORE_PAGES.map(([k,l])=>`<a href="#scores-${k}" class="${k===sub?'active':''}">${esc(l)}</a>`).join('')}</nav></section><section class="section" id="sc-body"></section>`;
  app.innerHTML=head;
  const body=$('#sc-body');
  ({match:scoresMatch,ideology:scoresLean,word:scoresPromises,showsup:h=>scoresGrade(h,'showsup',x=>`${x.parts[0].note||''}${x.basis==='attendance'?' · attendance only':''}`),unbought:scoresUnbought,aboveboard:h=>scoresGrade(h,'aboveboard',x=>x.parts.filter(p=>p.index!=null).map(p=>p.label).join(', ')||'no part read yet'),peoplefirst:h=>{scoresGrade(h,'peoplefirst',x=>x.v?.n?`${x.v.nPeople} of ${x.v.n} actions for working people`:'');h.insertAdjacentHTML('beforeend',billsBlock(PVP_BILLS));mountBillLobbying(h);}})[sub](body);
  hoverTips(body);bindTips(body);
}
function scoresMatch(host){
  const ch=chosenIssues();
  const rows=ALL.map(s=>({s,r:scoreFor(s)})).sort((a,b)=>(b.r.score??-1)-(a.r.score??-1)||b.r.nCov-a.r.nCov||a.s.name.localeCompare(b.s.name));
  const bars=rankBars(rows.map(({s,r})=>({label:s.name,sub:whoSub(s),href:`#${s.id}-match`,value:r.score,color:r.score==null?null:gradeFill(r.score),cls:r.score==null?'':'gr-'+gradeKey(r.score),display:r.score==null?'':`${letter(r.score)} ${r.score}%`,
    note:!ch.length?'answer questions':`${r.nCov} of ${r.nChosen} questions`,tip:r.score==null?'':`${s.name}: ${r.score}% match on ${r.nCov} of your ${r.nChosen} questions`})));
  const graded=rows.filter(x=>x.r.score!=null);
  host.innerHTML=`${ch.length?'':`<div class="note" style="margin-bottom:12px"><b>Choose your positions first.</b> This ranking compares each record with the positions you pick in <a href="#align">My alignment</a>, weighted by how important you say each question is. Your choices stay in this browser.</div>`}
    <div class="chart"><h3>Match with your positions</h3><div class="sub">${ch.length?`${graded.length} of ${ALL.length} have a stance on at least one of your ${ch.length} questions. <b>Bar color:</b> the grade. <b>Note under each value:</b> how many of your questions are on their record.`:'Everyone shows as Not graded until you answer questions.'}</div>${bars}
    ${tableView(['Name','Score','Questions on record'],rows.map(({s,r})=>[`<a href="#${s.id}-match">${esc(s.name)}</a>`,r.score==null?'Not graded':`${letter(r.score)} ${r.score}%`,`${r.nCov} of ${r.nChosen}`]))}</div>
    ${ch.length?`<div class="chart"><h3>Question by question</h3><div class="sub">For one person: how close their stance is to your side on each question. Most important questions first.</div>
      <label class="small">Person <select id="sc-person">${rows.map(({s})=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><div id="sc-issues"></div></div>`:''}`;
  const sel=host.querySelector('#sc-person');
  const drawIssues=()=>{const s=byId[sel.value],r=scoreFor(s);const list=r.rows.slice().sort((a,b)=>b.pr.w-a.pr.w);
    host.querySelector('#sc-issues').innerHTML=rankBars(list.map(x=>({label:x.i.statement,sub:`you: ${qSide(x.i.id)} · importance ${WLAB[x.pr.w]}`,value:x.status==='none'?null:Math.round(x.agree*100),color:'var(--s1)',
      display:x.status==='none'?'':`${Math.round(x.agree*100)}%`,note:x.status==='none'?'not on record':`their stance: ${x.word}`,tip:x.status==='none'?'':`${x.i.label}: ${Math.round(x.agree*100)}% agreement`})));
    hoverTips(host);};
  if(sel){sel.addEventListener('change',drawIssues);drawIssues();}
}
function scoresIntegrity(host){
  const entry=(window.INTEGRITYLOG||[]).at(-1),rows=ALL.map(s=>({s,r:entry?.scores?.[s.id]?.integrity||null,c:entry?.scores?.[s.id]?.coverage||{}})).sort((a,b)=>(b.r?.pct??-1)-(a.r?.pct??-1)||a.s.name.localeCompare(b.s.name));
  const graded=rows.filter(x=>Number.isFinite(x.r?.pct)).length;
  host.innerHTML=`<div class="note"><b>Provisional and uncalibrated.</b> Latest separate monthly comparison snapshot${entry?` · ${fmtDate(entry.date)}`:''}. The published Ethics and Promises Delivered history remains preserved. At least two complete components and a sourced Legal Trouble review are required.</div><div class="chart"><h3>Integrity and evidence coverage</h3><p class="sub">${graded} of ${rows.length} have an overall score. Available component results remain visible on each profile when the overall score is Not graded; missing evidence never means a clean result.</p>${rankBars(rows.map(({s,r,c})=>({label:s.name,sub:whoSub(s),href:`#${s.id}-integrity`,value:r?.pct??null,color:r?.pct==null?null:gradeFill(r.pct),cls:r?.pct==null?'':'gr-'+gradeKey(r.pct),display:r?.pct==null?'':`${letter(r.pct)} ${pct1(r.pct)}`,note:r?.why||`${['honesty','personalFinances','fundraising'].filter(k=>c[k]).length} complete components`,empty:'Not graded',tip:r?.why||'Latest monthly comparison'})))}${tableView(['Name','Integrity','Components','Explanation'],rows.map(({s,r,c})=>[`<a href="#${s.id}-integrity">${esc(s.name)}</a>`,r?.pct==null?'Not graded':`${letter(r.pct)} ${pct1(r.pct)}`,['honesty','personalFinances','fundraising','legal'].filter(k=>c[k]).join(', ')||'None complete',esc(r?.why||'Sourced legal review and two components recorded')]))}</div><p class="small muted">Open a profile’s <a href="#${rows[0]?.s.id||''}-integrity">Integrity section</a> for formulas, sources, dates, missing-data reasons and historical published scores.</p>`;
}
function scoresPromises(host){
  const rows=ALL.map(s=>({s,p:SCORER.promises(s,SIX_CTX.today),c:promiseCounts(s)})).sort((a,b)=>(b.p.pct??-1)-(a.p.pct??-1)||b.p.clear-a.p.clear||a.s.name.localeCompare(b.s.name));
  const graded=rows.filter(x=>x.p.pct!=null).length;
  host.innerHTML=`<div class="chart"><h3>Promises checked against what they did afterward</h3><div class="sub">${points([['Raw counts','A grade built on 3 promises looks different from one built on 20.'],['Graded',`${graded} of ${ALL.length} have the ${MIN_CHECKS} decided promises a grade needs.`],['Not counted','Unclear promises waiting on a reviewer, no action yet, not tested yet (not in Congress), vague goals, and statements made in debate.']],'small')}</div>
    ${legend(PROM_SEGS.map(x=>[x.color,x.label,x.cls]))}
    ${stackRows(rows.map(({s,p,c})=>({label:s.name,sub:whoSub(s),href:`#${s.id}-word`,parts:c,grey:p.pct==null,value:p.pct==null?'Not graded':`${gradeMark(p.pct)} ${pct1(p.pct)}`,cls:p.pct==null?'':'gr-'+gradeKey(p.pct),note:`${p.clear} decided`,empty:'No decided promises'})),PROM_SEGS,{unit:''})}
    ${tableView(['Name','Score','Kept','Partially kept','Allegedly broken','Broken','Not counted'],rows.map(({s,p,c})=>[`<a href="#${s.id}-word">${esc(s.name)}</a>`,p.pct==null?'Not graded':`${letter(p.pct)} ${pct1(p.pct)}`,c.kept,c.partly,c.alleged,c.broken,p.notCounted+p.vague+(p.debate||0)]))}</div>`;
}
function scoresEthics(host){
  const rows=ALL.map(s=>({s,...ethicsPoints(s)}));
  const noCases=rows.filter(({e})=>!e.finding&&!e.open&&!e.closed&&!e.allegation).length;
  const ded=rows.filter(({e})=>e.raw<100).sort((a,b)=>a.e.pct-b.e.pct||a.s.name.localeCompare(b.s.name));
  host.innerHTML=`<div class="cx-stats"><div class="cx-stat"><span>No recorded cases</span><b>${noCases} of ${ALL.length}</b><small>No finding, investigation or allegation in the sources checked</small></div><div class="cx-stat"><span>Lost points</span><b>${ded.length} of ${ALL.length}</b><small>Have at least one deduction</small></div></div>
    <div class="chart"><h3>Points lost, by kind</h3><div class="sub">${points([['Shown','Only people with deductions. Everyone else scores 100%.'],['Legal Trouble Index 🚨',`Costs all of its value, split here by each case's status. A case: ${ETHICS_COST.finding} for a confirmed finding, ${ETHICS_COST.open} open or an unresolved allegation, ${ETHICS_COST.closed} closed without a finding; criminal × ${CASE_KIND.criminal}, technical × ${CASE_KIND.technical}; × ${CASE_AGE.factor} after ${CASE_AGE.years} years.`],['Trading indexes','The Insider Trading 📈 and Stock Disclosure Dodger 🙈 indexes cost a tenth of their value each.']],'small')}</div>
    ${legend(ETH_SEGS.map(x=>[x.color,x.label]))}
    ${ded.length?stackRows(ded.map(({s,e,parts})=>({label:s.name,sub:whoSub(s),href:`#${s.id}-ethics`,parts,value:`${letter(e.pct)} ${pct1(e.pct)}`,cls:'gr-'+gradeKey(e.pct),note:`−${100-e.pct} points`})),ETH_SEGS,{unit:' points'}):'<p class="small muted">No one has a deduction.</p>'}
    ${tableView(['Name','Score','Points lost','Legal Trouble','Insider Trading','Stock Disclosure Dodger','Findings','Open','Closed','Allegations'],rows.sort((a,b)=>a.e.pct-b.e.pct||a.s.name.localeCompare(b.s.name)).map(({s,e})=>[`<a href="#${s.id}-ethics">${esc(s.name)}</a>`,`${letter(e.pct)} ${pct1(e.pct)}`,100-e.pct,e.legal.index,e.insider.index??'—',e.dodger.index??'—',e.finding,e.open,e.closed,e.allegation]))}</div>`;
}
function scoresPvp(host){
  const rows=ALL.map(s=>({s,v:personPvp(s)})).sort((a,b)=>(b.v.pct??-1)-(a.v.pct??-1)||b.v.n-a.v.n||a.s.name.localeCompare(b.s.name));
  const graded=rows.filter(x=>x.v.pct!=null);
  const pts=graded.filter(x=>x.s.ideo).map(({s,v})=>({x:s.ideo.dim1,y:v.pct,cls:s.party,tip:`${s.name}: ${pct1(v.pct)} for working people · DW-NOMINATE ${s.ideo.dim1>0?'+':''}${s.ideo.dim1.toFixed(2)}`}));
  host.innerHTML=`${PVP_MARKS.size?'':`<div class="note" style="margin-bottom:12px"><b>No bills are scored yet, so no one has this grade.</b> A bill counts once a nonpartisan study of who gains from it is cited, or worker and business groups took opposite sides on it. Until then everyone is listed as Not graded.</div>`}
    <div class="chart"><h3>Who their record delivered more for</h3><div class="sub"><b>Right of 50%:</b> their grade leans toward working people. <b>Left:</b> toward the wealthy and corporations. <b>The grade:</b> three quarters their scored actions, one quarter 100 minus Corporation Compromised 🏢. ${graded.length} of ${ALL.length} have the ${MIN_PVP_ACTIONS} scored actions a grade needs.</div>
    ${divergingRows(rows.map(({s,v})=>({label:s.name,sub:whoSub(s),href:`#${s.id}-pvp`,value:v.pct,cls:v.pct==null?'':'gr-'+gradeKey(v.pct),note:v.pct==null?`${v.n} of ${MIN_PVP_ACTIONS} actions`:`${v.nPeople} of ${v.n} actions`,tip:v.pct==null?'':`${s.name}: ${v.people} points for working people, ${v.profit} for the wealthy and corporations`})))}
    ${tableView(['Name','Score','Bills','Corporation Compromised 🏢','Actions','People points','Profit points'],rows.map(({s,v})=>[`<a href="#${s.id}-pvp">${esc(s.name)}</a>`,v.pct==null?'Not graded':`${letter(v.pct)} ${pct1(v.pct)}`,v.billsPct==null?'—':`${v.billsPct}%`,v.cci?.index??'—',v.n,v.people,v.profit]))}</div>
    ${billsBlock(PVP_BILLS)}
    <div class="chart"><h3>Working Families First against ideology</h3><div class="sub">Each graded person with a DW-NOMINATE score. <b>Look for outliers:</b> someone far from others with a similar ideology.</div>
    ${pts.length?`<div class="cx-plot" id="sc-scatter"></div>${legend([['var(--dem)','Democrats'],['var(--rep)','Republicans'],['var(--muted)','Independents']])}`:'<p class="small muted">Nothing to plot until people are graded.</p>'}</div>`;
  if(pts.length){const f=()=>drawScatter(document.getElementById('sc-scatter'),pts,{x:{min:-1,max:1,ticks:[-1,-.5,0,.5,1],left:'More liberal',right:'More conservative',label:'DW-NOMINATE'},y:{min:0,max:100,ticks:[0,25,50,75,100],label:'Working Families First'}});f();resizers.push(f);}
  mountBillLobbying(host);
}
function scoresIdeology(host){
  const list=ALL.filter(s=>s.ideo);
  host.innerHTML=`<div class="chart"><h3>Where each sits in the chamber</h3><div class="sub">Voteview's DW-NOMINATE score for the whole chamber, with one person highlighted. ${list.length} of ${ALL.length} have a score. <b>Not graded:</b> it describes a voting pattern, not a better or worse record.</div>
    <label class="small">Person <select id="sc-ideo-p">${list.map(s=>`<option value="${s.id}">${esc(s.name)} (${CH[icH(s)].name})</option>`).join('')}</select></label><div id="sc-ideo-host"></div></div>`;
  const sel=host.querySelector('#sc-ideo-p');
  const draw=()=>{const s=byId[sel.value];resizers=resizers.filter(f=>!f.ideoPage);host.querySelector('#sc-ideo-host').innerHTML=ideoBlock(s,'sc-ideo');const f=()=>drawIdeo(document.getElementById('sc-ideo'),s);f.ideoPage=true;f();resizers.push(f);};
  sel.addEventListener('change',draw);draw();
}

// The latest entries of the monthly change log, newest first.
function methodLog(){
  const migrations=(window.SCOREMIGRATIONS||[]).map(e=>`<div class="note"><b>Presentation migration · ${fmtDate(e.date)}</b><p>${esc(e.note)}</p></div>`).join('');
  const L=(window.SCORELOG||[]).slice(-3).reverse();if(!L.length)return migrations+'<p class="small muted">No monthly recalculation has been recorded yet.</p>';
  const G={word:'Trustworthy',showsup:'Effectiveness',peoplefirst:'Working Families First',promises:'Promises delivered (retired)',ethics:'Ethics (retired)',pvp:'People First (earlier formula)',all:'All grades'},pc=v=>v==null?'Not graded':v+'%';
  return migrations+L.map(e=>`<div class="chart"><h3>${fmtDate(e.date)}</h3><div class="sub">Research reviewed ${esc(e.reviewedAt)} · ${esc(e.note||'')}${e.formula==='six'?'':' <b>Retired grades:</b> Promises delivered, Ethics and the earlier People First formula, kept as they were logged.'}</div>${e.changes.length?`<div class="tablewrap"><table><thead><tr><th>Person</th><th>Grade</th><th>From</th><th>To</th><th>Why</th></tr></thead><tbody>${e.changes.slice(0,60).map(c=>`<tr><td>${byId[c.id]?`<a href="#${c.id}">${esc(byId[c.id].name)}</a>`:esc(c.id)}</td><td>${G[c.grade]||esc(c.grade)}</td><td>${c.from===undefined?'—':pc(c.from)}</td><td>${pc(c.to)}</td><td class="small">${esc(c.why)}</td></tr>`).join('')}</tbody></table></div>${e.changes.length>60?`<p class="small muted">and ${e.changes.length-60} more in the log file.</p>`:''}`:'<p class="small muted">No grade changed.</p>'}</div>`).join('');
}
function integrityPreviewLog(){
  const entries=(window.INTEGRITYLOG||[]).slice(-3).reverse();
  if(!entries.length)return '<p class="small muted">No preview comparison has been recorded. <code>npm run integrity:monthly</code> writes to the separate preview log.</p>';
  return entries.map(e=>`<div class="chart"><h3>${fmtDate(e.date)}</h3><p class="sub">${esc(e.note||'Integrity preview only')} · Reviewed ${esc(e.reviewedAt||'date unavailable')}. Not official score history.</p>${e.changes?.length?`<div class="tablewrap"><table><thead><tr><th>Person</th><th>Preview</th><th>From</th><th>To</th><th>Reason</th></tr></thead><tbody>${e.changes.slice(0,30).map(c=>`<tr><td>${byId[c.id]?`<a href="#${c.id}">${esc(byId[c.id].name)}</a>`:esc(c.id)}</td><td>${esc(c.grade)}</td><td>${c.from==null?'Not graded':c.from+'%'}</td><td>${c.to==null?'Not graded':c.to+'%'}</td><td>${esc(c.why)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">No preview value changed.</p>'}</div>`).join('');
}
// The Methodology page's section for each of the six scores: its definition, what it uses and its formula.
function methodSix(){
  const W=UNBOUGHT;
  const f=t=>`<div class="st-formula">${t}</div>`;
  const rows=[
    ['ideology','Ideology',`${SIX_BY.ideology.q} ${SIX_BY.ideology.q2}`,'Votes, bills, amendments, cosponsorships and official acts on each question; statements tagged to each question (campaign websites and posts, reviewed speeches and press statements); each vote\'s reviewed side; topic groups\' ratings; Voteview\'s DW-NOMINATE; each interest group\'s published scorecard.',
      f('Stance on a question = (points for one side − points for the other) ÷ all points (at least 3 points)')+f('Question lean = 100 × the stance, conservative side as plus; category lean = average of its questions')+f('Overall lean = average of the category leans (at least 3 categories)')+f('Ratings lean = average of ±(2 × score − 100)')+f('DW-NOMINATE lean = 100 × first-dimension score')+'<p class="small">Scale: −100 most liberal to +100 most conservative; very liberal below −60, liberal to −20, moderate to +20, conservative to +60, very conservative above. Questions with no liberal side are shown and count in Your Match, but not in the lean. Points: a vote or cosponsorship 1, a sponsored bill or amendment or an official act 1.5, a group rating on the question\'s topic up to 3 (3 × |2 × score − 100| ÷ 100, toward the group\'s side above 50%, the other side below), a statement 1 beside a record of votes or bills on the question and 3 where there is none; one credit per bill, a reintroduced bill (co)sponsored again counts once, votes on one bill in one Congress count once; a statement is not counted when a later vote on the question went the other way. Groups that rate across many topics count only in the Ratings lean. Formula: ${QFORMULA}. Your Match, on this tab, compares your positions with their record.</p>'],
    ['word','Trustworthy',`${SIX_BY.word.q} ${SIX_BY.word.q2}`,'Promises from campaign sites and posts, speeches, press releases and signed pledges, each checked against their votes and (co)sponsorships afterward; implied promises approved by a reviewer; FEC filings for money pledges; PolitiFact\'s tracker for a president; published fact-checks from fact-checkers whose terms allow it, and what they say about how they voted checked against the roll calls. Called Keeps Their Word until December 2, 2026.',
      f('Trustworthy = 70% × Campaign Promises Kept + 30% × Truthful Statements')+f('Campaign Promises Kept = 100 × (kept + ½ × partially kept) ÷ (kept + partially kept + broken + allegedly broken)')+f('Truthful Statements = 100 × (true + ¾ × mostly true + ½ × half true + ¼ × mostly false + vote claims that match the roll calls) ÷ checked claims')+`<p class="small">Campaign Promises Kept needs at least ${MIN_CHECKS} decided promises and Truthful Statements ${TRUTH_RULE}; a part without enough drops out and the other counts in full. An implied promise (a position they ran on and were backed for, then acted against: the signal, the break and the reaction, each with a source) counts the same as a stated one once a reviewer approves it. Fact-checks count only from fact-checkers whose terms allow showing their ratings, and only claims they made.</p>`+`<p class="small">A promise is something they told voters they would do ("I will…"), tied to the question its votes and bills decide. Four verdicts. <b>Kept</b> (1): they voted for, introduced or (co)sponsored bills that do what they promised (at least 2: one bill alone leaves it not tested yet), and nothing they did afterward went against it. <b>Partially kept</b> (½): they acted on part of it (a bill that goes only partway, like $12 when they promised $15), or only part of what they said holds up. <b>Allegedly broken</b> (0): they promised to act, then introduced, (co)sponsored or voted on nothing about it for ${window.PROMISES?.graceMonths||6} months or more in office while others in their chamber acted on it. <b>Broken</b> (0): they voted against what they promised, or backed it at first and then voted against it. A bill failing doesn't count against them. Unclear promises (actions both ways, often a bill that mixed several things) wait for a reviewer. Not counted: not tested yet (not in Congress), no action yet, vague goals and statements made in debate. At least ${MIN_CHECKS} decided promises.</p>`],
    ['showsup','Effectiveness',`${SIX_BY.showsup.q} ${SIX_BY.showsup.q2}`,'Every roll call from 2018 on (Voteview); the bills they sponsored and how far each got (Congress.gov); this Congress\'s bills and their cosponsors (GovInfo); the Center for Effective Lawmaking\'s scores once it allows them. Called Shows Up until November 29, 2026.',
      f('Effectiveness = 0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the Aisle')+f('Attendance = 100 − 5 × % of votes missed')+f('Lawmaking = Get It Done = 100 × min(1, their bills advanced rate ÷ their party\'s typical rate), until the Center for Effective Lawmaking allows its scores')+f('Working Across the Aisle = ½ × min(1, their bills with an other-party cosponsor ÷ typical) + ½ × min(1, their cosponsorships on the other party\'s bills ÷ typical)')+'<p class="small">At least 50 votes. A part without a record drops out and the others count more; party leaders are left out of Working Across the Aisle. With Attendance alone the grade is marked "attendance only", and the Rankings page ranks those apart.</p>'],
    ['unbought','Big Money Independence',`${SIX_BY.unbought.q} ${SIX_BY.unbought.q2}`,'FEC reports (gift sizes, PAC money by type, gifts routed through groups); their financial disclosure (stocks held, trades); pledges and reform bills. <a href="https://integrityindex.us/methodology" target="_blank" rel="noopener">IntegrityIndex.us\'s published formula ↗</a>, credited to them.',
      f('Big Money Independence = 75% + Small-Donor Support − PAC Money by Type − Share from PACs − Bundled Donations − Stocks Owned − Stock Trading + Independence Bonuses + Reform Pledges, never below 0 or above 100')+`<p class="small">House: donor weights ${W.H.donor.join(' · ')} (≤$200 to $2,000+), unitemized ${W.H.unitemized}, not yet sorted ${W.H.unsorted}; PAC Money by Type per dollar: corporate ${W.H.pac.corporate}, lobbyist ${W.H.pac.lobbyist}, trade ${W.H.pac.trade}, political and ideological ${W.H.pac.political}, union and other ${W.H.pac.union}. Senate: donor weights ${W.S.donor.join(' · ')}, unitemized ${W.S.unitemized}, not yet sorted ${W.S.unsorted}; PAC Money by Type per dollar ${W.S.pac.corporate} · ${W.S.pac.lobbyist} · ${W.S.pac.trade} · ${W.S.pac.political} · ${W.S.pac.union}. Earmark Penalty ${W.earmark} per dollar (not ActBlue or WinRed). Share from PACs ${W.reliance.max} × Hill(PAC share, 20%). Stocks Owned ${W.stocks.max} × Hill(value, $400,000). Stock Trading ${W.trades.countMax} × Hill(count, 50) + ${W.trades.valueMax} × Hill(value, $8,000). Bonuses +5 no corporate PAC money, +1 pledged not to take it, +1 no individual stocks; +1 each for a pledge or cosponsored bill to ban lobbying by former members, ban congressional stock trading, overturn Citizens United. Filled in where their page gives no number: PAC penalty at most 30, donor score 0–16 (House) or 0–14 (Senate), Share from PACs midpoint 20%, stock value as the total of range midpoints. A broken pledge earns no point. No grade until their financial disclosure is read.</p>`],
    ['aboveboard','Ethics Record',`${SIX_BY.aboveboard.q} ${SIX_BY.aboveboard.q2}`,'Financial disclosures (outside pay, board seats, job deals, gifts, paid trips, trades and filing dates); lobbying reports, federal contracts, foreign-agent filings, committees and votes; court, ethics and enforcement cases.',
      f('Ethics Record = 100% − (0.35 × Outside Income & Conflicts + 0.20 × Gifts & Travel + 0.25 × Trade Conflicts + 0.20 × Stock Disclosure Dodger) − Legal Trouble')+f('Trade Conflicts = 0.45 × share in their committees\' sectors + 0.30 × share within 30 days of a related vote + 0.25 × share in donor companies')+f('Stock Disclosure Dodger = 0.70 × share of trade reports late or missing + 0.30 × share of annual reports late')+f('Legal Trouble = Σ status (20 · 15 · 5) × kind (1.5 · 1 · 0.5), halved when closed over 10 years ago')+'<p class="small">Every part is a number from 0 to 100, and higher is worse; Legal Trouble is the points its cases take off. A missing part drops out and the others are rescaled. It needs the legal review and at least one of the four parts. Trade Conflicts leaves out how often they trade, which Big Money Independence counts. It shows overlap, not proof of wrongdoing.</p>'],
    ['peoplefirst','Working Families First',`${SIX_BY.peoplefirst.q} ${SIX_BY.peoplefirst.q2}`,'Their votes and bills, each scored by who gains and which worker and business groups took sides; their business funders\' positions and lobbying.',
      f('Working Families First = 0.75 × Legislative Action + 0.25 × (100 − Corporation Compromised)')+f('Legislative Action = 100% × worker-side points ÷ (worker-side + profit-side points)')+f('Corporation Compromised = 0.65 × voting with business funders beyond their party + 0.35 × the share of donor-lobbied bills on the profit side')+`<p class="small">Corporation Compromised is a number from 0 to 100 that keeps only how they act; Big Money Independence counts where the money comes from. A donor-lobbied bill is a scored bill they acted on that a lobbying report (LDA.gov) names for one of their top 20 business donors, or for a coalition that lists the donor as a member; it takes ${PEOPLE_FIRST.minLobbied}. A report doesn't say which side the client was on. At least ${MIN_PVP_ACTIONS} scored actions.</p>`],
  ];
  return rows.map(([key,name,q,uses,formula])=>`<section class="method-six" id="method-${key}"><h3>${esc(name)}</h3><p><b>Definition:</b> ${esc(q)}</p><p><b>Uses:</b> ${uses}</p>${formula}</section>`).join('');
}
function renderMethod(sub){
  const sv=DATA.votes.length, hv=DATA.hvotes.length;
  const nRows=Object.values(IE.rows).reduce((a,r)=>a+r.length,0);
  app.innerHTML=`
  <section class="hero" style="padding-bottom:10px"><div class="asof">How this works</div><h1 style="margin-top:8px">Methodology</h1><p class="lede">What is covered, where every number comes from, how figures are calculated, and what is missing.</p></section>
  <section class="section prose" id="method-six">
    <h2>The six scores (November 7, 2026)</h2>
    <p>Each profile has an Overview and one tab per score. Ideology is a position from liberal to conservative, not a grade; the other five are letter grades with a plus or minus (A+ ≥ 97, A ≥ 93, A− ≥ 90, B+ ≥ 87 and so on down to D− ≥ 60, F below 60). Without its evidence a score says "Not graded yet" and why — never a zero. Integrity is retired: its parts are now separate grades. Its past values, and the older Ethics and Promises Delivered grades, stay in the score log.</p>
    ${methodSix()}
  </section>
  <section class="section prose">
    <h2>What changed in this version (November 1, 2026)</h2>
    <ul class="list">
      <li><b>Donors by gift size:</b> the Overview's money card has a second bar that splits individual gifts into the FEC's five size groups, from the daily refresh. Shown only.</li>
      <li><b>PAC types:</b> each PAC's type as the FEC records it (corporate, trade association, labor union, leadership PAC and so on) is shown beside the sector this app assigns from its name, once it has been looked up. Shown only.</li>
      <li><b>Bundled donations:</b> what AIPAC's, Club for Growth's, EMILY's List's, J Street's and the Senate Conservatives Fund's PACs forwarded from their donors to each campaign is now read from those PACs' own FEC reports, and shown beside each group's own money (see "Money routed through PACs on donors' behalf" below). It counts as that group's money in Donor Loyalty and Vote Donor Alignment, never in a grade.</li>
      <li><b>Net worth:</b> a range from each sitting member's latest annual financial disclosure, on the Ethics tab and the Overview's ethics card (see "Ethics and compliance" below). Shown only.</li>
      <li><b>Money in politics and congressional ethics:</b> a new Your match issue, the 16th: banning members' stock trading and lobbying after office, and overturning Citizens United. Sponsoring or cosponsoring one of the six bills on it counts as an action.</li>
      <li><b>Donor Loyalty 🤝 cap:</b> no single funder counts for more than all the others put together (at most half the weight), so one large funder with one position on file can't decide the number alone.</li>
      <li><b>Money pledges checked against the records:</b> 12 pledges on the Promises tabs (corporate PAC money, single-issue PAC money and stock-trading bans) now show what the FEC records, the bills' cosponsors and the votes on file say, under the reviewed verdict. Shown only.</li>
      <li><b>Blind trusts and divestment:</b> a qualified blind trust now takes its trustee's trades out of the trading indexes, and "no individual stocks" is shown on the Insider Trading Index. Managed accounts aren't excused. Two statuses are reviewed so far (Ossoff and Hinson), and no grade changed.</li>
      <li><b>Corporation Compromised Index 🏢 in Working Families First:</b> a quarter of the grade is now 100 minus the index, which measures business PACs' share of the money raised and votes with business funders beyond the party. Three letter grades changed (Kaptur, Gonzalez and Castor, from A); each Working Families First tab shows the math.</li>
      <li><b>No other grade formula changed.</b> Your match changes only for visitors who pick the new issue.</li>
    </ul>
    <details class="tv"><summary>Earlier changes (October 28, 2026)</summary>
    <ul class="list">
      <li><b>Ethics indexes:</b> the Ethics grade is now 100 − the Legal Trouble Index 🚨 − a tenth of the Insider Trading Index 📈 − a tenth of the Stock Disclosure Dodger Index 🙈. A case now counts by its kind (criminal cases more, technical ones less) and its age (half after 10 years). Thirteen grades changed. Each changed grade says so on its Ethics tab, and the next monthly recalculation logs why.</li>
    </ul></details>
    <details class="tv"><summary>Earlier changes (October 24, 2026)</summary>
    <ul class="list">
      <li><b>New scoring rules (Rule 1):</b> votes, sponsorships, cosponsorships and official acts count fully. Statements count half, and only where no action exists. A vote and a sponsorship on the same bill count once. Promises left unacted at the end of a term count as contradicted. Vague goals and promises with no related bill yet are left out. Working Families First also counts sponsorships, from a list of marked bills. Ethics adds stock-trading deductions.</li>
      <li><b>Score pages:</b> a Scores menu ranks everyone on each grade. "Not graded" people show as grey rows, with the data behind each grade.</li>
      <li><b>Money &amp; Influence Analysis:</b> on each Money &amp; Influence tab. It has Vote Donor Alignment, Donor Loyalty 🤝, monthly donations with vote markers, and timing flags. From the daily refresh, it adds the top 20 donor organizations and who lobbied on their bills. Outside spending is also split by sector and colored People- or Profit-aligned.</li>
      <li><b>New charts:</b> an Ethics case timeline, trading charts, a Working Families First diverging bar and a donor tree map.</li>
      <li><b>More official sources:</b> many now refresh automatically (listed under "What refreshes" below), each with its own free key. Every key that is set is used at once, and a record found in several sources shows once.</li>
      <li><b>Committees and IDs:</b> committee seats and each member's IDs come from congress-legislators. Senate votes now match senators by their official LIS ID, not surname and state.</li>
      <li><b>Monthly recalculation:</b> Promises, Ethics and People First were recalculated each month after review, with a change log (below). Since November 10, 2026 it logs Trustworthy (called Keeps Their Word until December 2, 2026), Effectiveness (called Shows Up until November 29, 2026) and Working Families First (called People First until December 2, 2026) instead.</li>
      <li><b>Press releases, Bluesky and Threads:</b> members' press releases now come from their official websites, Bluesky accounts are checked at each person's official and campaign website domains, and Threads posts that mention an issue can be collected once Meta approves access. See "What refreshes" below.</li>
    </ul></details>
    <details class="tv"><summary>Earlier changes (October 3, 2026)</summary>
    <ul class="list">
      <li><b>Voter alignment:</b> choose a side and an importance (Least to Most) on any of ${QISS.length} questions in ${QUESTIONS.categories.length} categories ("My alignment" in the top menu, or Your Match on any profile's Ideology tab). See how each candidate's record compares, question by question, with every piece of evidence, its date, its type and the math. Agreement on a question = (1 + your side × their stance) ÷ 2, weighted by importance. A record that covers too few of your answers shows "Not on record".</li>
      <li><b>Money and votes side by side:</b> each Legislative record tab now lists, issue by issue, the candidate's recorded actions next to the PACs and outside groups with a stake in that issue. These are shown as links only.</li>
      <li><b>Bill details:</b> every key vote now opens to the measure's official title, a cited summary, the recorded question and result, and why it is filed under its issue (or why it is not used for alignment).</li>
      <li><b>All 22 House toss-up races</b> (Cook, Sept. 25, 2026) are on the Races page: 8 with full profiles and 14 with verified nominees, campaign funds and outside spending.</li>
      <li><b>Simpler profiles:</b> five tabs (Overview, Funding, Legislative record, Statements vs. actions, Voter alignment). Ethics sits inside the Legislative record tab, and sources are one link away.</li>
      <li><b>Citations:</b> 37 Wikipedia citations were replaced with official, Ballotpedia or news sources. Claims those sources did not support were trimmed, such as unconfirmed primary percentages. Three errors were corrected: Paxton finished second, not first, in the March primary; the 2002 phone-jamming settlement was $135,000; Wess's primary share was 39.57%. One unconfirmed ethics item (Merrin) was removed.</li>
      <li><b>Ohio and Nebraska:</b> added the Ohio special election (Sen. Jon Husted vs. Sherrod Brown) and Nebraska (Sen. Pete Ricketts vs. independent Dan Osborn). Every Senate race rated Toss-up, Tilt or Lean by Cook, Inside Elections or Sabato is now covered, listed first on the Races page with its ratings.</li>
      <li><b>State legislative records:</b> candidates who served in a state legislature have a separate, labeled section with their seats and the votes and bills that could be sourced.</li>
      <li><b>Statement checks:</b> a direct contradiction is now separate from a pairing whose evidence is ambiguous or incomplete. The old "mixed" label is gone.</li>
      <li><b>Kinds of evidence:</b> race and comparison views say what kind of evidence each record rests on, and flag when candidates are compared on different kinds.</li>
      <li><b>Money kept apart:</b> campaign funds and outside spending are shown separately everywhere. The old "all PAC and super PAC money" total, which added outside spending to PAC checks the campaign received, was withdrawn.</li>
      <li><b>Super PAC percentage withdrawn:</b> it divided outside spending through Sept. 30 by campaign receipts through mid-2026. See "Super PAC share" below.</li>
      <li><b>Senators' headline figures:</b> now cover 2025–26, the same two years as everyone else, not their six-year Senate cycle.</li>
      <li><b>For or against:</b> outside spending now counts for or against a candidate only when it names that candidate or their current opponent. $6.86 million spent opposing Graham Platner, who withdrew from the Maine race, had been counted as help for Sen. Collins. It is now listed separately.</li>
      <li><b>Late and repeated filings:</b> spending dated before 2025 (2024-election ads filed late) is left out; it had added about $330,000, mostly to three House races. Seven items filed twice with the same transaction ID ($243,601, mostly in Alaska) now count once.</li>
      <li><b>Every item can be checked:</b> each independent expenditure (${nRows.toLocaleString()} items) and each itemized PAC contribution is on the Funding tab, with dates or report periods and links to the FEC filings.</li>
    </ul></details>
    <h2>The Overview page</h2>
    <p>Each profile opens on its Overview: three primary grades, five small visuals and short evidence highlights. Each grade links to its supporting section.</p>
    <ul class="list">
      <li><b>Where the campaign's money comes from:</b> one bar splitting the FEC two-year total receipts into groups. The groups are small donors (gifts of $200 or less, the FEC's "unitemized" contributions), larger donors (over $200), PACs and other committees, party committees, the candidate's own money and loans, and joint-fundraising transfers and other receipts. They add up to total receipts, so nothing is left out or counted twice. A campaign with no FEC report yet shows a note instead.
        <ul class="list">
          <li><b>Second bar, by gift size:</b> individuals' money in the FEC's five size groups ($200 and under, $200.01–$499.99, $500–$999.99, $1,000–$1,999.99, $2,000 and over), from the daily refresh. Each gift counts by its own amount, so "$200 and under" also holds small gifts from donors who gave more in all, and can be larger than "small donors" in the first bar. Shown only, never in a grade.</li>
        </ul></li>
      <li><b>Outside money for and against:</b> two bars on one scale, with the three largest spenders named under each. They use the same totals as the Money &amp; Influence tab (see Outside spending below). This is never added to campaign money.</li>
      <li><b>How they compare with your choices:</b> one row per issue you chose in My alignment. No single percentage is shown. Until you choose issues, the card just invites you to.
        <ul class="list">
          <li><b>Check mark:</b> every recorded item on the issue matches your side.</li>
          <li><b>Cross:</b> none does.</li>
          <li><b>Half mark:</b> the record is split.</li>
          <li><b>Empty dashed circle:</b> no evidence. It never counts as a mismatch.</li>
        </ul></li>
      <li><b>Where they sit politically:</b> their DW-NOMINATE score as a dot among faint dots for every current member of their chamber. People with no congressional voting record show "No voting score". Below it, a second chart shows how they voted on bills marked liberal or conservative (see below).</li>
      <li><b>Do their words match their actions?:</b> counts of the checked statements the record supports, contradicts, partly supports or shows changed, and those that are unclear. It always says how many were checked, because a few checks are not a full picture.</li>
          <li><b>Context:</b> reported, but no one has formally accused them of breaking a rule. Shown, not scored.</li>
          <li><b>Investigation:</b> a formal inquiry, lawsuit or proceeding. It may be pending, closed, or ended without a finding against the person.</li>
          <li><b>Confirmed finding:</b> a court, agency or ethics body found a violation or set a penalty, or the person admitted it.</li>
          <li><b>Net worth:</b> for a sitting member, a range from their latest annual financial disclosure, under the list (see Ethics and compliance below).</li>
        </ul></li>
    </ul>
    <h2>Profile pages</h2>
    <p>Each profile has four main tabs: Overview, Money & Influence, Legislative Activity and Integrity. Your Match and Working Families First remain in Legislative Activity. Integrity combines promise evidence, personal-finance evidence, fundraising and Legal Trouble. Old Ethics and Promises links open the corresponding Integrity evidence.</p>
    <ul class="list">
      <li><b>Overview:</b> three grades, one campaign snapshot and three short findings. Full charts, records and interpretations open in the appropriate section.</li>
      <li><b>Your match:</b> the comparison with your positions, issue by issue, with every piece of evidence. Career ideology and issue-position charts provide context; the complete vote and bill lists are on Legislative Activity.</li>
      <li><b>Integrity → Personal Finances and Legal Trouble:</b> holdings, trades, Insider Trading and Stock Disclosure Dodger indices, cases, findings, the full legal deduction and source records.</li>
      <li><b>Integrity → Fundraising:</b> donor-size and PAC breakdowns, earmark coverage and pledge adjustments, with reporting dates and missing-data explanations.</li>
      <li><b>Working Families First:</b> a diverging bar, votes and sponsorships on bills scored by who gains, a tree map of the top 20 donors, how funders wanted the candidate to vote, and money and votes by issue. These show agreement, not that money changed a vote.</li>
      <li><b>Legislative Activity:</b> sponsored bills and cosponsored legislation, searchable by title or measure and filterable by Congress. Reviewed selections and refreshed records are labeled separately; roll calls, state records, committees and official acts follow. Counts describe loaded records, not an assumed complete career total.</li>
      <li><b>Money &amp; Influence:</b> where the campaign's money comes from, outside money for and against (also by month), campaign funds raised, cash on hand, every PAC contribution, money routed through PACs, every outside-spending group and item, the combined view, and the latest official filings.</li>
    </ul>
    <h2 id="m-grades">Grades on the home page</h2>
    <ul class="list">
      <li><b>Scale:</b> A+ is 97.0% and up, A 93.0–96.9%, A− 90.0–92.9%, and so on down to D− 60.0–62.9%; F is below 60.0% (the chart below). Each step has its own color, from teal-green for A+ to red for F.${gradeScaleHTML()} Every grade and every part of one is a percentage worked out to one decimal, and the letter comes from that one-decimal percentage.</li>
      <li><b>Not graded:</b> shown when there isn't enough evidence. It is never a zero.</li>
      <li><b>Where the rules live:</b> one file, <span class="mono">public/grades.js</span>. The inputs are the same records shown on each profile.</li>
      <li><b>How each score works:</b> one file a score in the <span class="mono">Scores</span> folder (<span class="mono">Scores/README.md</span> lists them).</li>
    </ul>
    <h3>Rule 1: actions count more than words</h3>
    <ul class="list">
      <li><b>Actions:</b> sponsoring or cosponsoring a bill, voting on it, or an official act (for officials who don't vote in Congress) each weigh ${WEIGHT.action}.</li>
      <li><b>Statements:</b> a speech or statement weighs ${WEIGHT.statement}. It is used only on an issue with no recorded action.</li>
      <li><b>One bill, one count:</b> sponsoring a bill and then voting on it counts once. If the two differ, the vote counts.</li>
      <li><b>Sides:</b> a Yea or a sponsorship takes the bill's marked side, and a Nay the other. Missed votes are not counted.</li>
      <li><b>State officials:</b> someone who never held federal office but held a state office is scored on that state record.</li>
    </ul>
    <h3>The three primary grades</h3>
    <ul class="list">
      <li><b>Your match:</b> how well the record matches the positions you chose in My alignment (see Voter alignment below).
        <ul class="list">
          <li><b>Each issue:</b> the share of the record on your side, weighted by how important you said the issue is. An issue backed only by statements counts at half its importance.</li>
          <li><b>Left out:</b> issues with no evidence.</li>
          <li><b>Needed:</b> evidence on at least 3 of your issues and half of your total importance.</li>
          <li><b>Private:</b> it uses only your own choices, saved in your browser.</li>
        </ul></li>
      <li data-retired><b>Promise checks:</b> reuses reviewed Promise checks and PolitiFact tracker handling. Each item pairs a specific promise or stated position with what the record shows; this evidence is not a separate current grade.
        <ul class="list">
          <li><b>Counts:</b> 1 if the record supports it, ½ if partly supported or the position changed, 0 if contradicted.</li>
          <li><b>Not acted on:</b> a promise the person could have acted on but didn't by the end of the term is closed as contradicted.</li>
          <li><b>Left out:</b> ambiguous checks, outcome checks, promises with no related bill yet, vague goals such as "fight for families," and statements made in debate the day of the vote or the day before, which nearly always match the vote that follows.</li>
          <li><b>Needed:</b> ${TRUSTWORTHY.firm.promises} counted checks for a grade (since Dec. 3, 2026; from ${MIN_CHECKS}, a provisional number with no grade). True campaign promises are labeled "Promise".</li>
          <li><b>For a president:</b> PolitiFact's promise trackers are used instead (the Trump-O-Meter and MAGA-Meter for Donald Trump). Promise Kept counts 1, Compromise ½ and Promise Broken 0. Stalled and In the Works wait for a final rating.</li>
          <li><b>Money pledges:</b> a pledge to refuse corporate PAC money or single-issue PAC money, or to back a ban on members' stock trading, a lobbying ban for former members or overturning Citizens United, is checked again against the records on file each time the page loads. Company PACs come from the FEC's PAC types, counted from the first report that starts on or after the pledge (trade-association PACs are listed, not counted). Bans come from the bills' sponsors, cosponsors and votes. The result is shown under the reviewed verdict and never replaces it; where the records point the other way, the check is flagged for the next review.</li>
        </ul></li>
      <li><b>Historical Ethics method:</b> the preserved published score used 100 − Legal Trouble Index − a tenth of the Insider Trading Index − a tenth of the Stock Disclosure Dodger Index, rounded. This old percentage is not averaged into Integrity. Integrity subtracts Legal Trouble at full strength after averaging complete components and applies 0.20 × each trading index inside Personal Finances.
        <ul class="list">
          <li><b>Legal Trouble Index 🚨:</b> each case's status points × its kind × its age, totaled, with a ceiling of 100. Each case counts once, at its current status, and one matter is one case.</li>
          <li><b>Status points:</b> ${ETHICS_COST.finding} for a confirmed finding, ${ETHICS_COST.open} for an open investigation (including one with no public resolution), ${ETHICS_COST.closed} for one closed without a finding (an acquittal, dismissal, decision not to charge, ruling in the person's favor, or settlement without admission). An allegation that no official body has resolved yet counts like an open investigation, ${ETHICS_COST.allegation}; once it is dismissed, declined or decided in the person's favor it counts as closed, ${ETHICS_COST.closed}. Context items (reported ties with no accusation of breaking a rule) cost nothing.</li>
          <li><b>Kind:</b> criminal × ${CASE_KIND.criminal} (indictments, convictions, guilty pleas), ethics or civil × ${CASE_KIND.ethics}, technical × ${CASE_KIND.technical} (such as an FEC fine for a late report, or a late stock disclosure).</li>
          <li><b>Age:</b> × ${CASE_AGE.factor} when the case was decided more than ${CASE_AGE.years} years before the reviewed research. Open cases always count in full.</li>
          <li><b>Insider Trading Index 📈:</b> committee conflicts 40% (the dollar share of single-stock trades in sectors their committees oversee, using the middle of each disclosed range), trades near related votes 25%, trades in donors' companies 20%, and single-stock activity 15% (trades a year, with 50 counting as 100). It needs 5 reviewed trades; no trades scores 0.</li>
          <li><b>Blind trusts and divestment:</b> a qualified blind trust, certified by the House or Senate ethics committee, takes the trades its trustee makes out of both trading indexes, because the member neither chooses nor sees them. Trades they report outside it, or made before it, count as usual. Holding no individual stocks labels the index. A managed or "discretionary" account, an adviser who trades without asking, a spouse's account, or a trust that isn't a qualified blind trust is not excused: those trades count in full. Neither adds points; the grade starts at 100. Each status is reviewed and cited; the latest annual report only suggests one.</li>
          <li><b>Stock Disclosure Dodger Index 🙈:</b> trade reports filed after the ${LATE_DAYS}-day deadline or never 70%, and annual financial disclosures filed late 30%. It needs 3 required filings. A STOCK Act late-disclosure case moves here from the Legal Trouble Index once the person's trades are reviewed, so a late report never costs twice.</li>
          <li><b>Who counts:</b> spouse and dependent-child trades count and are labeled. A president's trades are listed on the Integrity tab, from OGE reports, but not scored. Other people not in Congress show "No trading data". Only reviewed trades count; new reports are listed for review first. Returns are never scored.</li>
        </ul></li>
      <li><b>Working Families First:</b> whether the record did more for working people or for the wealthy and corporations.
        <ul class="list">
          <li><b>Bill scores:</b> each bill is scored from −100 (fully corporate-backed) to +100 (fully worker-backed), from two equal parts.
            <ul class="list">
              <li><b>Who gains (50%):</b> a cited nonpartisan study (the Congressional Budget Office, the Joint Committee on Taxation, the Tax Policy Center or the Penn Wharton Budget Model), placed on one of five steps: ${Object.entries(GAINS_STEPS).sort((a,b)=>b[0]-a[0]).map(([k,t])=>`${Number(k)>0?'+':''}${k} ${esc(t.toLowerCase())}`).join('; ')}.</li>
              <li><b>Access counts as who gains too:</b> when a cited estimate shows a bill expands or cuts access to a basic need, mainly for lower- and middle-income households (health coverage, public schools, child care, food assistance, housing, or services like clean water and low-income broadband): +100 for a clear expansion, −100 for a clear cut, ±50 for a smaller or mixed change. With both money and access, their average is used. Access doesn't count for bills that fund the whole government, or for public money that mainly goes to companies.</li>
              <li><b>Who took a side (50%):</b> worker groups (${Object.values(BILL_GROUPS).filter(g=>g.side==='worker'&&!g.tax&&!g.construction&&!g.consumer).map(g=>esc(g.org)).join(', ')}) count +100 for supporting a bill and −100 for opposing it. Business groups (${Object.values(BILL_GROUPS).filter(g=>g.side==='business'&&!g.tax&&!g.construction).map(g=>esc(g.org)).join(', ')}) count the other way, so a business group opposing a bill counts toward workers. On tax bills, ITEP counts with the worker groups and the Tax Foundation with the business groups; on construction-pay measures, North America's Building Trades Unions and Associated Builders and Contractors do the same; and on consumer-finance measures (bank fees, credit), the Consumer Federation of America counts with the worker groups. Each side's groups are averaged, then the two sides. If both sides support a bill, it lands near 0.</li>
              <li><b>When they disagree:</b> if who gains and who took a side point opposite ways, the bill is Disputed: it's shown, but not scored. With only one part on file, that part decides, but a bill marked from groups' positions alone needs a worker group and a business group on opposite sides.</li>
              <li><b>Shown, not scored:</b> lobbying reports naming the bill (LDA.gov), split into unions and other clients, since a report doesn't say which side the client was on; CBO estimates that don't say who gains by income; and the White House's position, which follows the president's party.</li>
            </ul></li>
          <li><b>Bills that didn't pass:</b> count the same way. Sponsoring or cosponsoring one counts like a yes vote (cosponsors from Congress.gov). A cited public statement that names the bill counts half a vote, and a later vote or cosponsorship replaces it. Not cosponsoring counts for nothing. A bill counts once across its versions in different Congresses, with the latest vote winning.</li>
          <li><b>Counting:</b> each vote or sponsorship on a scored bill counts the bill's strength (its score ÷ 100) for the side it took, once per bill. A yes on a +75 bill adds 0.75 to the working-people side; a no adds 0.75 to the other side. The score is working-people points ÷ all points.</li>
          <li><b>For a president:</b> signing a marked bill or issuing a marked executive order counts for its side. A veto counts for the other side.</li>
          <li><b>Corporation Compromised Index 🏢 (a quarter of the grade):</b> the grade is 0.75 × the bills' score + 0.25 × (100 − the index). The index (0–100) has four parts. Business PACs' share of the money they raised: ${CORP_COMPROMISED.weights.pacShare*100}%, with ${CORP_COMPROMISED.pacCeiling}% of funds scoring 100. A business PAC is one the FEC records as sponsored by a corporation, trade association or cooperative, or by its sector when it isn't matched to its FEC record yet. Votes with business funders that gave to the campaign, compared with their party: ${CORP_COMPROMISED.weights.businessVotes*100}%, with ${CORP_COMPROMISED.voteCeiling} points above the party scoring 100, from 5 compared votes. Donor companies' employees' giving: ${CORP_COMPROMISED.weights.employees*100}%. The Profit side on bills their top donors lobbied on: ${CORP_COMPROMISED.weights.lobbiedBills*100}%. The last two aren't counted until their data is reviewed, and a part without data drops out, so the others are reweighted. Outside spending is left out. Without the index (no campaign money on file, or a president), the bills count alone.</li>
          <li><b>Needed:</b> ${MIN_PVP_ACTIONS} scored actions. ${PVP_MARKS.size?`${PVP_MARKS.size} bill${PVP_MARKS.size===1?' is':'s are'} marked so far.`:'<b>No bills are marked yet</b>, so no one is graded.'}</li>
        </ul></li>
    </ul>
    <h3>Outside money by month (on each card)</h3>
    <ul class="list">
      <li><b>What it shows:</b> outside money for the candidate (green) and against them (orange) for the last seven months, side by side. It covers general-election independent expenditures, not money given to the campaign.</li>
      <li><b>The line:</b> each month's for-to-against ratio, read on the right-hand scale. The scale runs from "all for" at the top, through 1 : 1, to "all against" at the bottom. The line is placed by the share spent for the candidate (3 : 1 is 75%, 1 : 3 is 25%). It breaks over a month with no outside money.</li>
      <li><b>Reading a ratio:</b> always for-to-against. "2.1 : 1" means $2.10 was spent for the candidate for every $1 against. "1 : 2.1" is the reverse.</li>
      <li><b>The badge:</b> the same ratio for all seven months. Green when more was spent for, orange when more was spent against, uncolored at 1 : 1. With nothing against, it reads "No opposing spending" (or "No supporting spending" for the reverse).</li>
      <li><b>Exact amounts:</b> hover over a month or the badge. Races with more than two candidates say "supporting" and "opposing".</li>
    </ul>
    <h2 id="method-scores">Score pages</h2>
    <p>The Scores menu has a page for each primary grade, plus ideological position. Each ranks all ${ALL.length} people. Integrity uses the latest separate monthly comparison snapshot and remains provisional. People with incomplete evidence remain visible as Not graded.</p>
    <ul class="list">
      <li><b>Your match:</b> ranked bars colored by grade, and an issue-by-issue breakdown for one person, most important issues first.</li>
      <li><b>Working Families First:</b> bars centered at 50%, and a chart of Working Families First against DW-NOMINATE to spot outliers.</li>
      <li><b>Ideological position:</b> the whole chamber on the DW-NOMINATE scale, with one person highlighted.</li>
    </ul>
    <h2 id="method-nonprofits">Nonprofits' tax returns</h2>
    <ul class="list">
      <li><b>Which nonprofits:</b> the tracked groups' nonprofit arms (the 501(c)(4), (5) or (6) that does a group's politics), outside spenders that are nonprofits, groups that ran ads naming a candidate near an election, and super PACs' organization donors of $100,000 or more, matched by exact name in the IRS's index of e-filed returns. Grants of $1 million or more to political nonprofits and 527 groups are followed one step further.</li>
      <li><b>What's read:</b> each one's newest Form 990, 990-EZ or 990-PF, from the IRS's own e-file downloads: totals, political spending, every super PAC and other political group it paid (Schedule C), its grants to other organizations (Schedule I) and related tax-exempt organizations (Schedule R). "Grants from" lists only grants from other nonprofits followed here.</li>
      <li><b>Where the trail stops:</b> a return's donor list (Schedule B) is blacked out of public copies, so a nonprofit that doesn't name its donors is where the money's start is lost. Shown, never graded.</li>
    </ul>
    <h2 id="method-lean">Group colors</h2>
    <ul class="list">
      <li><b>What the color shows:</b> on each bill's page and on the profiles, a group's name is colored by the party its political money mostly helps, from the FEC's files for the last three election cycles. It describes where the money goes, not the group's stated views.</li>
      <li><b>Groups that rate members but have no money on file here:</b> colored by their scorecard: red when it rates conservative votes higher, blue when it rates liberal votes higher, grey when it takes neither side. The Lugar Center's Bipartisan Index is grey by hand. A rating group that's also one of the groups with money takes that group's color.</li>
      <li><b>Helps Republicans:</b> its PACs' gifts to Republican candidates and its spending for them, plus its general-election spending against Democrats. <b>Helps Democrats:</b> the same, the other way round. Spending against a candidate in a primary is left out, since opposing a Republican in a primary doesn't help Democrats.</li>
      <li><b>Red:</b> 75% or more of its money helps Republicans. <b>Blue:</b> 75% or more helps Democrats. <b>Grey (bipartisan):</b> anything in between. <b>Yellow (libertarian):</b> only a group that calls itself libertarian; none of the groups yet.</li>
      <li><b>Set by hand:</b> Fairshake is grey: only its Republican-side super PAC is tracked here, and its network also runs one that backs Democrats. Hovering over a name gives its share and the reason.</li>
    </ul>
    <h2 id="method-influence">Money shown beside the grades</h2>
    <ul class="list">
      <li><b>Where it shows:</b> on each Big Money Independence tab, under "Shown, not counted in Big Money Independence", and on the Working Families First tab. It sits beside the grades, never inside them.</li>
      <li><b>Correlation, not cause:</b> it shows who gave and how they voted. It does not prove that money caused a decision.</li>
    </ul>
    <h3>What it shows</h3>
    <ul class="list">
      <li><b>Funder positions and votes:</b> for each group that gave to the campaign, bundled for it or spent for them and took a public side on a vote (in its scorecard or key-vote letter), what it wanted and how they voted, with a timeline of the group's money by month since ${H0()}.</li>
      <li><b>Top donor organizations:</b> from the daily refresh, each organization's PAC giving plus its employees' itemized giving, grouped by employer, with its lobbying (LDA.gov), foreign-agent registrations (FARA), comments on federal rules (Regulations.gov) and federal contracts (USAspending, matched through SAM.gov company IDs). Donors' names are never shown, as FEC rules on reusing contributor information require.</li>
      <li><b>Groups behind outside spending:</b> outside spenders looked up in ProPublica's Nonprofit Explorer, with their nonprofit type and yearly revenue.</li>
      <li><b>Outside spending by sector:</b> money spent for and against, each bar split by the groups' sectors. Outside spending is a plain number, not a grade, because the person cannot legally coordinate with these groups.
        <ul class="list">
          <li><b>People-aligned:</b> unions.</li>
          <li><b>Profit-aligned:</b> industry and corporate groups.</li>
          <li><b>Other:</b> party, ideological and candidate-aligned groups.</li>
          <li><b>Sectors:</b> outside spenders have no industry code, so this app assigns one from the committee's name, as for PACs. Under review.</li>
        </ul></li>
      <li><b>Top donors tree map (Working Families First tab):</b> tile size is the amount given. Unions and small-dollar donors (one tile) are People-aligned. Corporate PACs and industry groups are Profit-aligned. Leadership, party and ideological committees are Other.</li>
    </ul>
    <h2 id="method-integrity">Integrity (retired)</h2>
    <p>An earlier combined grade (Honesty, Personal Finances, Fundraising, Showing Up and Conflicts of Interest) was tried as a preview and replaced by the six scores above. It is not shown or counted anywhere; its preview comparisons stay in <code>public/integrity-preview-log.json</code>.</p>
    <h2 id="method-sources">What refreshes, and how sources are merged</h2>
    <ul class="list">
      <li><b>Grades:</b> based on the reviewed research.</li>
      <li><b>Latest official records:</b> official sources refresh daily (weekly for court records, LegiScan and committee meetings). They show under "Latest official records" on each tab.</li>
      <li><b>Nothing new changes a grade by itself:</b> new votes, bills, speeches, trades, filings and leads are listed for review. A grade changes only after the reviewed research is updated and the monthly recalculation runs.</li>
      <li><b>Merging:</b> where several sources cover the same thing, each record shows once.
        <ul class="list">
          <li><b>Stock trades:</b> read from the members' own reports: House members' PDFs from the House Clerk, and senators' reports from the Senate eFD site (when it turns scripts away, report pages saved from a browser are imported instead). Bargo is a cross-check, matched by member, company, date, buy or sell and amount range. The official report's date wins, a trade only a service reports goes to review, and a report filed on paper is listed to check by hand.</li>
          <li><b>Hearings:</b> a Congress.gov committee meeting and its GovInfo transcript are one hearing, matched by the transcript's number or the same title on the day it was held. The meeting gives the witnesses and documents, the transcript the text and who attended.</li>
          <li><b>Legal leads:</b> a CourtListener docket and opinion in the same case are one case, and a DOJ press release that cites its docket number joins it. FEC enforcement records are listed alongside. Nothing is joined on a name or date alone.</li>
          <li><b>Statements:</b> the same message as a press release, a Bluesky or Threads post, or a YouTube video shows once, when a post links to the release or repeats most of its words within 3 days.</li>
          <li><b>Top donor organizations:</b> for each organization whose employees gave the most, what LDA.gov (lobbying), FARA, Regulations.gov, SAM.gov and USAspending found for the same name, in one row.</li>
          <li><b>The president's trades:</b> from the president's OGE Form 278e and 278-T reports, as compiled in <a href="https://github.com/disclosedcapitol/executive-branch-trades" target="_blank" rel="noopener">Disclosed Capitol's executive-branch-trades dataset ↗</a> (CC BY 4.0) and imported by hand. A trade listed on two reports shows once. Listed on the Ethics tab, not scored.</li>
          <li><b>State bills:</b> Open States and LegiScan, by state, session year and bill number.</li>
          <li><b>News:</b> GDELT and the New York Times, by link.</li>
        </ul></li>
      <li><b>Disagreements:</b> flagged for review.</li>
      <li><b>Posts and press releases:</b> listed as statements, never as actions.
        <ul class="list">
          <li><b>Press releases:</b> from the RSS feed on each member's official website. They often carry the same message as the office's posts on X and Facebook.</li>
          <li><b>Bluesky:</b> each person's official and campaign website domains are checked as handles, since only a domain's owner can use one. Other accounts are added only when they are linked from those websites or carry Bluesky's verified badge with the person's name (<span class="mono">npm run social:bluesky</span>).</li>
          <li><b>Threads:</b> each account is searched for the site's ${ISS.length} issues, so only posts that mention one are collected. It needs Meta's approval to search other people's posts. A Threads account uses its Instagram username.</li>
          <li><b>Not collected:</b> X and Facebook, which have no free way to read other people's posts.</li>
        </ul></li>
      <li><b>Leads:</b> court records, FEC enforcement records, DOJ press releases and news. A lead becomes a scored case only after its status is confirmed from an official record. <a href="#updates">See every source and its status</a>.</li>
    </ul>
    <h2 id="method-log">Monthly recalculation and change log</h2>
    <ul class="list">
      <li><b>What is recalculated:</b> Trustworthy, Effectiveness and Working Families First, for every reviewed profile and every senator's and House member's basic profile, once a month after the month's review. The log uses the same code and files as the profiles, so a logged grade is the one the profile shows.</li>
      <li><b>Earlier entries:</b> before the six scores, the log recorded Promises delivered, Ethics and an earlier People First formula. Those entries are kept as they were and marked as retired grades.</li>
      <li><b>How:</b> <span class="mono">npm run scores:monthly</span> records every change, and why, in <span class="mono">public/score-log.json</span>.</li>
      <li><b>Not logged:</b> Big Money Independence, and Ethics Record once a profile has read the refresh's trade records, since both also use the refresh's saved records; Ideology, which is a position, not a grade; and Your match, since it depends on your own choices.</li>
    </ul>
    ${methodLog()}
    <h2>Key votes marked liberal or conservative</h2>
    <ul class="list">
      <li><b>How a side is marked:</b> each key vote is checked against the issues it is coded to. Where an issue is a clear liberal-versus-conservative question in U.S. politics today, one side is marked liberal and the other conservative (listed below).</li>
      <li><b>All issues must agree:</b> a bill is marked only if every issue it is coded to points the same way.</li>
      <li><b>Left unmarked:</b> bills on unmarked issues, bipartisan deals, nominations and stopgap funding bills. Each shows its reason on the Your match tab.</li>
      <li><b>A judgment call:</b> kept in one place (<span class="mono">liberalSide</span> on each issue in <span class="mono">research.json</span>), so it can be reviewed and changed.</li>
    </ul>
    <ul class="list">${ISS.map(i=>i.liberalSide?`<li><b>${esc(i.label)}:</b> liberal side = "${esc(i[i.liberalSide])}"; conservative side = "${esc(i[i.liberalSide==='A'?'B':'A'])}".</li>`:`<li><b>${esc(i.label)}:</b> not marked. ${esc(i.leanNote)}</li>`).join('')}</ul>
    <ul class="list">
      <li><b>Counting:</b> only marked bills the person voted on count. A Yea takes the bill's marked side, and a Nay takes the other. Missed votes, and bills from before the person took office, are not counted.</li>
      <li><b>Minimum:</b> a position shows only with at least ${KV_MIN} such votes. The chart places the person by the share of those votes on the conservative side.</li>
      <li><b>Not an ideology score:</b> this counts a small, selected set of important votes. It can be compared only within a chamber, because the House and Senate sets differ. Don't confuse it with the DW-NOMINATE career score, which uses every roll call.</li>
      <li><b>Vote text:</b> always plain black. The "Side taken" column says whether each vote was on the liberal or conservative side.</li>
    </ul>
    <h2>Position by issue</h2>
    <ul class="list">
      <li><b>What it shows:</b> on the Your match tab, a bar for each issue category, toward the liberal or the conservative side, by how much of the person's record on it is on each side. Context only, never part of a grade.</li>
      <li><b>Evidence:</b> the same as Your match: votes, sponsored and cosponsored bills and official acts, one credit per bill. Statements count at half, and only for an issue with no recorded action.</li>
      <li><b>Sides:</b> each issue's liberal side, listed above. Issues that aren't marked (trade, foreign policy, Jan. 6, infrastructure) aren't placed.</li>
      <li><b>Categories:</b> immigration, taxes and spending, civil liberties, environment, health care, abortion, guns, workers, trade, foreign policy, voting, education, criminal justice, LGBTQ rights, housing, and Social Security and Medicare. Civil liberties, criminal justice, housing, and Social Security and Medicare (since November 14, 2026) are placed from sponsorships of the bills marked for them on the Legislation tab: the facial-recognition moratorium and the flag-burning amendment; the George Floyd Justice in Policing Act, the Justice Is Not For Sale Act and the Death Penalty for Dealing Fentanyl Act; the Ending Homelessness Act and the rent-setting software ban; and the resolution against raising the retirement age and the 2016 bill raising it. Housing has no conservative-side bill yet.</li>
      <li><b>Minimum:</b> one action or statement for now. A thin record shows its count beside the bar.</li>
    </ul>
    <h2>Portraits</h2>
    <ul class="list">
      <li><b>Sources:</b> for people who served in Congress, usually their official congressional portrait, a public-domain U.S. government photo, from the <a href="https://github.com/unitedstates/images" target="_blank" rel="noopener">unitedstates/images</a> project. Photos of the other candidates, and of Sens. Cory Booker and Jon Husted, were supplied by the site's editor for use here.</li>
      <li><b>Same size for everyone:</b> the background is removed automatically, and each face is scaled and placed the same way. One person is shown about 15% smaller so a wide-brimmed hat fits the frame.</li>
      <li><b>Framing:</b> where a photo was cropped tightly, it is zoomed in a little so the real photo fills the frame, instead of painting extra clothing.</li>
      <li><b>Older photos:</b> former members' official photos date from their time in Congress, which for some was years ago.</li>
      <li><b>Missing photo:</b> every profiled person has one now. If one fails to load, the card shows their initials.</li>
    </ul>
    <h2>Who is covered</h2>
    <ul class="list">
      <li><b>Senate incumbents:</b> six senators on the November 3, 2026 ballot, three Republicans and three Democrats, as a bipartisan mix of competitive and safe seats. Two senators first picked were replaced because they won't be on the ballot: Sen. Lindsey Graham (R-SC) died in July 2026, and Sen. Markwayne Mullin (R-OK) left the Senate for an administration post.</li>
      <li><b>House:</b> the Cook Political Report rates 22 House races Toss-up (Sept. 25, 2026). Eight have full profiles of both nominees, four seats held by each party. The other 14 have results only (their nominees, verified from results or news reports, and the November 3 results), shown on the winners' profiles. Their nominees' records, statements, ethics and campaign money are not shown, except the winners who weren't already in the House: each has a full profile, added after the election (${CANDS.filter(c=>c.resultsOnly&&c.chamber==='H').length} of them).</li>
      <li><b>Challengers and open seats:</b> every opponent of those incumbents, and both major-party nominees in each open Senate race (plus independent Seth Bodnar in Montana). Nominees were confirmed from primary and runoff results.</li>
      <li><b>The rest of the 2026 Senate races:</b> the ${DATA.liteRaces.filter(r=>r.chamber==='S').length} other Senate races on the November 3 ballot, including Florida's special election, have results only: the nominees, each one's share of the vote, the reported turnout and the winner, shown on the winners' profiles. Sitting senators link to their Senate page profile. Winners who weren't already in the Senate have full profiles, added after the election (${CANDS.filter(c=>c.resultsOnly&&c.chamber==='S').map(c=>esc(c.name)).join(' and ')||'none yet'}); the other nominees don't have profiles yet.</li>
      <li><b>Every other senator and House member:</b> a basic profile for each sitting senator and member of the House not in these races (see the <a href="#senate">Senate</a> and <a href="#house">House</a> pages): their place in Congress, their committees, and the records the refresh collects. Ideology, Effectiveness and Working Families First are figured from official records alone, the same way as on the full profiles: their positions on the coded roll calls, their attendance and their bills. Trustworthy, Big Money Independence and Ethics Record wait on reviewed research. House members with a basic profile get a lighter set of refresh checks (their bills, their House disclosures and their campaign totals). The lists come from the congress-legislators project.</li>
      <li><b>Ohio and Nebraska:</b> Sen. Pete Ricketts and Sherrod Brown are profiled (Sen. Jon Husted and independent Dan Osborn lost and were taken off the site). No Democrat is on the Nebraska ballot: the nominee withdrew in July 2026 and the state party named no replacement.</li>
    </ul>
    <h2>Competitive races</h2>
    <ul class="list">
      <li><b>Senate:</b> a race is competitive when at least one forecaster rates it Toss-up, Tilt or Lean. The forecasters are the Cook Political Report (Sept. 23), Inside Elections (Sept. 17) and Sabato's Crystal Ball (Sept. 22, 2026), as compiled in Wikipedia's ratings table.</li>
      <li><b>The ten races:</b> Alaska, Georgia, Iowa, Kansas, Maine, Michigan, New Hampshire, North Carolina, Ohio and Texas. All are covered.</li>
      <li><b>Nebraska:</b> rated Likely Republican by all three, but Toss-up or Lean by some other forecasters. It is included.</li>
      <li><b>House:</b> chosen from Cook's toss-up list at the time of research. The ratings have not been re-checked.</li>
    </ul>
    <h2 id="method-results">Election results</h2>
    <ul class="list">
      <li><b>The Races page:</b> taken down on Nov. 19, 2026, once the midterms were decided, with its race cards and county maps. Each winner's profile and card keep their result, and the home page's filters count the Senate and the House as they sit from Jan. 3, 2027.</li>
      <li><b>What is shown:</b> who won each covered race on November 3, 2026, and how it was decided: a news organization's call (the AP, a TV network or Decision Desk HQ) or the losing candidate's concession. Each result links to its source.</li>
      <li><b>Shares and turnout:</b> each candidate's share of the vote, and their votes when the source gave them, from one news report or results page per race, with how much of the vote was counted at the time. Reported turnout is the votes counted in that report: the source's own total, or the sum of every candidate's votes when all were given. Where a source gave neither, the page says so. Shares that don't reach 100% leave the rest to candidates and write-ins not named.</li>
      <li><b>Not called yet:</b> a race nobody has called and no candidate has conceded shows who was leading, but nobody is marked as having won or lost.</li>
      <li><b>Unofficial:</b> ${DATA.election?`results were last checked ${fmtDate(DATA.election.asof)}. `:''}They are updated as races are called, and each state certifies its official results in the following weeks.</li>
      <li><b>Taking office:</b> winners of regular elections take office January 3, 2027, and incumbents who lost serve until then. Ohio's was a special election for the rest of the term ending in January 2029, so its winner takes the seat once the state certifies the result.</li>
      <li><b>Grades:</b> no grade uses the results. Those who lost the general election were taken off the site (data/removed.json); their races keep the result.</li>
    </ul>
    <h2>Campaign funds raised</h2>
    <ul class="list">
      <li><b>Source:</b> the FEC's two-year summary (2025–26) for each campaign's main committee, through its latest report, usually June 30, 2026.</li>
      <li><b>What it includes:</b> the FEC's total receipts. That is individual gifts, PAC and party contributions, transfers from joint fundraising committees, the candidate's own loans and contributions, and other receipts.</li>
      <li><b>Self-funding:</b> noted when the candidate's own money is more than 20% of the total.</li>
      <li><b>Cash on hand and debts:</b> as of the same date.</li>
      <li><b>Next reports:</b> third-quarter reports, through Sept. 30, are due October 15, 2026.</li>
    </ul>
    <h2>PAC contributions</h2>
    <ul class="list">
      <li><b>Part of campaign funds:</b> each row is one contribution itemized on FEC Schedule A, line 11C.</li>
      <li><b>Reports used:</b> 2025–26 reports for senators, and January–June 2026 reports for everyone else.</li>
      <li><b>Dates:</b> the FEC lists contributions by report, so each row shows its report and period, not an exact date.</li>
      <li><b>Transcription:</b> rows were copied from the FEC's report viewer. Where some couldn't be read, the profile shows the share covered and doesn't estimate the rest.</li>
      <li><b>Sectors:</b> assigned by this app from each committee's name and sponsor, not by the FEC. Committees that can't be identified are left unclassified.</li>
      <li><b>FEC type:</b> each PAC's type as the FEC records it from the committee's own registration: corporate, trade association, membership group, cooperative, labor union, lobbyist, leadership PAC, nonconnected, another candidate's committee, party or joint fundraiser. Each name on file is matched to its FEC committee ID first; a name that could be two committees is left unmatched. Shown in the PAC table, a by-type chart and each PAC's description once the lookup has been run (<code>npm run pacs:types</code>). Shown only, never in a grade.</li>
      <li><b>Orientation:</b> shown only where a group's political purpose is documented.</li>
    </ul>
    <h2>Outside spending (independent expenditures)</h2>
    <p>An independent expenditure is spending on ads, mail or canvassing that supports or opposes a candidate. A group that may not coordinate with the campaign pays for it. It is never money the campaign raised.</p>
    <ul class="list">
      <li><b>Data:</b> ${esc(IE.source)} Items run from January 1, 2025 to ${fmtDate(IE.asof)}, by the date they went out. Three filings were spot-checked against FEC images.</li>
      <li><b>For a candidate:</b> items supporting them, plus items opposing their current opponent.</li>
      <li><b>Against:</b> items opposing them, plus items supporting the opponent.</li>
      <li><b>Anyone else:</b> items naming someone else (a primary candidate, or a nominee who withdrew) are listed separately and counted for no one.</li>
      <li><b>Three-way races (Montana):</b> spending against one candidate can't be credited to a single rival. Profiles count only spending aimed directly at that candidate, and list spending aimed at rivals separately.</li>
      <li><b>Who paid:</b> super PACs, other outside groups (nonprofits and traditional PACs) and party committees. Party coordinated spending is a different category and is not included.</li>
      <li><b>Negative amounts:</b> corrections filed by the spender. They are kept so totals match the filings.</li>
      <li><b>Filed twice:</b> an item in two filings that are identical in every field, including its transaction ID, counts once, from the latest filing.</li>
      <li><b>Possible repeats:</b> items identical except for the transaction ID are kept, because the filings list them separately. They are flagged, and their total is stated on the profile.</li>
      <li><b>Date capped:</b> notices filed in advance with a date after the cut-off show as Sept. 30.</li>
      <li><b>Split costs:</b> when one ad both supports a candidate and opposes the opponent, both lines count toward "for" the same candidate, so the split doesn't change the totals. If a spender reported the full cost on both lines, the totals would be too high. This app adds lines as filed and can't check the split without the filing images.</li>
      <li><b>Not included:</b> spending on third-party and independent candidates, which is missing from the compiled data, so Montana's Senate race is marked incomplete. Primary-election spending is also not included.</li>
    </ul>
    <h2>Combined view</h2>
    <ul class="list">
      <li><b>When it shows:</b> only where both parts cover the same dates. That is campaign funds through the latest report, plus outside spending for the candidate on or before that day.</li>
      <li><b>Shown separately:</b> outside spending after that date, and spending against the candidate.</li>
      <li><b>No double counting:</b> PAC and party contributions are already in campaign funds. Independent expenditures never pass through the campaign. The FEC records earmarked donations routed through PACs as individual contributions.</li>
    </ul>
    <h2>Super PAC share</h2>
    <ul class="list">
      <li><b>Withdrawn for now:</b> the earlier figure divided super PAC spending through Sept. 30 by campaign receipts through mid-2026. Those are two different periods, and most general-election spending came after June.</li>
      <li><b>Planned replacement:</b> <b>super PAC spending for the candidate ÷ (campaign funds raised + all outside spending for the candidate)</b>, both covering January 1, 2025 to September 30, 2026. It will be computed once third-quarter reports are filed (due October 15).</li>
      <li><b>Limits:</b> labeled general-election only. Not shown for three-way races or races marked incomplete.</li>
      <li><b>Dropped:</b> the earlier Low/Moderate/High bands, which were never validated.</li>
    </ul>
    <h2>Money routed through PACs on donors' behalf</h2>
    <ul class="list">
      <li><b>How it works:</b> some groups bundle their members' donations. Members give through the group's PAC, which forwards each gift to the candidate as an "earmarked" contribution.</li>
      <li><b>Why it's hidden:</b> the FEC treats this as individual money, so it doesn't show in a PAC breakdown even when a group directed it. It is already in campaign funds raised, so it is never added to them.</li>
      <li><b>Groups read for everyone:</b> AIPAC, Club for Growth, EMILY's List, J Street and the Senate Conservatives Fund. For each profiled campaign, what each group's PAC forwarded is read from the PAC's own FEC reports (its disbursements to that campaign marked "earmark"), for the cycles its PAC reports cover. A group that reports a total line with each gift listed below it is counted from the total line, so nothing counts twice. The PAC's own checks stay in the PAC table.</li>
      <li><b>Left out:</b> ActBlue and WinRed, which forward gifts for any campaign that uses them, so the campaign, not a group, chose them.</li>
      <li><b>Researched by hand:</b> where the FEC reading misses a total found in the filings by a reporter, the hand-researched total is used and labeled. Sen. Booker: $707,803 through AIPAC's PAC from January to September 2025, as tallied from FEC filings by Sludge; $5,000 of it was the PAC's own check, so $702,803 counts as bundled.</li>
      <li><b>Where it counts:</b> beside each group's own money in the funder list, a table on the Money &amp; Influence tab and a line on each bill's page on the Legislation tab. In Working Families First's Corporation Compromised, it counts as that group's money when weighting a business group's votes; it counts in no other grade.</li>
      <li><b>Anyone else:</b> no row means none of these groups forwarded gifts to that campaign in the FEC's processed records as of the date shown. Other groups that bundle aren't read yet.</li>
    </ul>
    <h2>Voting ideology (liberal–conservative %)</h2>
    <ul class="list">
      <li><b>Score:</b> Voteview's DW-NOMINATE first-dimension score, from every roll call a member has cast. −1 is most liberal and +1 most conservative.</li>
      <li><b>Source:</b> the Open Chambers mirror of Voteview data (built September 30, 2026), spot-checked against Voteview.</li>
      <li><b>Percentile:</b> compared with the other current members of the same chamber who have at least 100 scored votes (${DATA.pools.S.length} senators, ${DATA.pools.H.length} representatives).</li>
      <li><b>Party unity:</b> the share of party-line votes cast with the party majority in the 119th Congress.</li>
      <li><b>State legislators:</b> no published state score is comparable, so they show their record instead.</li>
    </ul>
    <h2>Records for candidates who are not in Congress</h2>
    <p>Each candidate's record comes from the office they actually held, in clearly labeled sections:</p>
    <ul class="list">
      <li><b>Congressional record:</b> U.S. roll-call votes and sponsored bills.</li>
      <li><b>State legislative record:</b> seats held, recorded votes, bills authored or sponsored, and leadership posts.</li>
      <li><b>Record in executive office:</b> major official acts with their outcomes.</li>
      <li><b>Other documented record:</b> for candidates who never held office, public actions and platform commitments.</li>
      <li><b>No inferred votes:</b> a state vote is shown only where a source shows that person's own vote.</li>
      <li><b>Gaps:</b> many state journals from before about 2010 are not online, so several state records are short or empty. Each section says what was searched.</li>
      <li><b>Filing:</b> each state item notes why it is filed under its policy area.</li>
      <li><b>Comparisons:</b> flagged when candidates' records are different kinds of evidence, because those can't be compared directly.</li>
    </ul>
    <h2>Legislative record</h2>
    <ul class="list">
      <li><b>Senate:</b> ${sv} roll calls from the 117th–119th Congresses, from the Senate's official vote records.</li>
      <li><b>House:</b> ${hv} roll calls from 2021–2026, from the House Clerk's records (via the Open Chambers mirror for 2025–26, checked against the Clerk for sampled votes).</li>
      <li><b>Picked by this app:</b> to cover major issues of the period. Each opens to the measure's official title, a cited summary, the question and result, and whether it is used for voter alignment, and why.</li>
    </ul>
    <h2>Statements vs. actions</h2>
    <p>Each check pairs a dated, sourced statement with a dated, sourced action. The label rates that pairing, not whether the policy is good. Checks were picked for being important and verifiable, not as a sample of everything a candidate has said.</p>
    <ul class="list">
      <li><b>Consistent:</b> the action matches the statement.</li>
      <li><b>Direct contradiction:</b> the record directly conflicts with what was said, such as a claimed amount the official record shows was not reached.</li>
      <li><b>Partly consistent:</b> part of the record matches the statement, and part conflicts with it.</li>
      <li><b>Ambiguous or incomplete evidence:</b> the statement and action point different ways, but whether they conflict depends on how you read them (different bills, different stated reasons). Or the record is incomplete, for example because of absences.</li>
      <li><b>Changed position:</b> a clear or admitted reversal.</li>
      <li><b>Outcome check:</b> the action fit the reasons given at the time, but later events bear on it.</li>
    </ul>
    <h2>Ethics and compliance</h2>
    <ul class="list">
      <li><b>Covered:</b> findings by ethics bodies, enforcement actions, reported STOCK Act late disclosures, complaints and referrals (with their documented outcome), and investigations that ended without charges.</li>
      <li><b>Sources:</b> a partisan outlet is never the only source.</li>
      <li><b>"None found":</b> the listed searches turned up nothing. That does not mean nothing exists.</li>
      <li><b>Net worth:</b> for each sitting member, from their latest annual financial disclosure (an amendment over the original), read weekly: House reports from the House Clerk's disclosure index, senators' from Senate eFD. The forms give every value as a range, so net worth is a range too: the lowest is every asset at the bottom of its range minus every debt at the top of its, and the highest is the reverse. A range with no upper limit ("Over $50,000,000") shows as "or more". A home and its mortgage aren't on the form unless the home earns income, so neither is counted. Candidates who never served aren't covered yet. Shown only, never in a grade.</li>
    </ul>
    <h2>Voter alignment</h2>
    <ul class="list">
      <li><b>Questions:</b> ${QISS.length} questions in ${QUESTIONS.categories.length} categories, each with two sides written neutrally, modeled on the topics of iSideWith.com's quiz in our own wording. Bills, amendments and roll calls are coded to ${Object.keys(QCODED).length} of them so far; the rest read "Not on record" until they are.</li>
      <li><b>Answering:</b> on My alignment, each question is an opinion statement, half of them arguing the left side and half the right where the question has one; answer from Strongly agree to Strongly disagree (a "strongly" answer counts 1.5 times), choose Neutral (saved but not counted), or leave it unanswered (click an answer again to clear it). Lawmakers' records show a short neutral label for each question, as Favor or Oppose. Each category shows its 10 key questions first, the ones with the most bills and votes coded to them; the rest are under "Show other questions".</li>
      <li><b>Importance:</b> Least (1), Less (2), Somewhat (3), More (4) or Most (5); a question counts by its importance. An unanswered question is left out of every score.</li>
      <li><b>Same answers everywhere:</b> each question says how many bills, amendments and roll calls are coded to it. Your answers are also used on each Your match tab and in the home-page "Your match" grade.</li>
      <li><b>Evidence from votes:</b> a key vote is assigned to an issue only when the measure's content makes the direction clear, with the reason shown under "Bill details". Nominations, stopgap spending bills, bundled packages and lopsided votes are not used; each shows why. When a member voted more than once on a bill, only the final vote counts.</li>
      <li><b>Other evidence:</b> state votes, sponsored bills, official actions and statements are coded only when the item's own words make the side clear, and each shows the reason. Coding was proposed item by item, then reviewed. Two items coded from a bill title alone were removed. No vote is inferred, and absences never count.</li>
      <li><b>Score per issue:</b> the share of recorded actions (votes, bills, official actions) on your side. Stated positions are used only for an issue with no recorded action, and are labeled.</li>
      <li><b>Overall figure:</b> Σ (importance × agreement) ÷ Σ importance of covered issues. Issues without evidence are left out, not scored as zero.</li>
      <li><b>When it shows:</b> evidence must cover at least three of your issues (or all of them, if you chose fewer than three) and half of your total importance. Otherwise you see "Insufficient data".</li>
      <li><b>Keep in mind:</b> it compares a record with your choices. It is not a rating of the candidate. Candidates with more votes on record have more chances to differ from you.</li>
      <li><b>Your choices:</b> stored only in your browser. The example starting points are labeled by their content, and every choice can be changed.</li>
    </ul>
    <h2>Money and votes side by side</h2>
    <p>For each issue, the Working Families First tab lists the candidate's recorded actions next to groups linked to that issue.</p>
    <ul class="list">
      <li><b>How groups are linked:</b> by their documented stance or description (for example, a gun-rights or environmental group), by their name, or by the sector this app assigned to a PAC (for example, oil and gas for climate and energy). The reason is shown.</li>
      <li><b>Amounts:</b> PAC contributions to the campaign in the itemized reports, and outside spending for or against the candidate, with dates.</li>
      <li><b>Correlation, not cause:</b> this is a link to explore, not evidence that money changed a vote. Groups often back candidates who already agree with them.</li>
    </ul>
    <h2>Funders' own positions vs. votes</h2>
    <ul class="list">
      <li><b>Which groups:</b> those that gave to a campaign or spent on a race, and publish congressional scorecards or "key vote" letters.</li>
      <li><b>What is recorded:</b> which way the group wanted each key vote to go, from its own scorecard or letter (or, as a second choice, a news report quoting it). The candidate's recorded vote is shown beside it.</li>
      <li><b>Exact match only:</b> a position is recorded only for the same roll call (or, for a public letter, the same bill at the same stage). Nothing is inferred from a group's general mission.</li>
      <li><b>Left out:</b> two positions whose exact roll call couldn't be confirmed from a page that was read (AFL-CIO on the March 2025 stopgap bill; NFIB on the Senate's 2025 budget-bill vote).</li>
      <li><b>Groups researched:</b> ${GP.map(g=>esc(g.org)+' ('+g.nPositions+' positions'+(g.status==='pending'?', research in progress':'')+')').join('; ')}.</li>
      <li><b>Matching money:</b> groups are matched to money by the names of the committees they control.</li>
      <li><b>Not researched:</b> party-aligned super PACs, which make most of the outside spending in these races.</li>
      <li><b>Correlation, not cause:</b> agreeing with a funder's positions is not evidence that money changed a vote.</li>
    </ul>
    <h3>Money and votes over time</h3>
    <p>Under each comparison, a timeline shows the group's money to or about the candidate by month since ${H0()}. The compared votes are numbered circles on the same time axis.</p>
    <ul class="list">
      <li><b>Above the line:</b> contributions to the campaign from the group's PACs, and independent expenditures supporting the candidate.</li>
      <li><b>Below the line:</b> independent expenditures opposing the candidate. This is money spent to defeat them, not money they received.</li>
      <li><b>Committees:</b> listed under each chart, including the group's own connected PAC where the FEC committee file names the group.</li>
      <li><b>Contributions:</b> direct and in-kind, from the FEC bulk file of committee contributions to candidates (2020–2026 cycles), by transaction date. They include earlier campaigns for another office (for example, a House member now running for the Senate), matched by FEC candidate ID. Memo lines are left out.</li>
      <li><b>Outside spending:</b> before 2025, from the same bulk file. From January 2025, from the outside-spending data used everywhere else on this site, because the bulk file misses the latest 24- and 48-hour notices.</li>
      <li><b>What counts:</b> only general-election items that name the candidate directly, including runoffs after a general election (such as Georgia's in January 2021). Primary spending and spending about an opponent are not shown, so a chart's total can be lower than the totals above it.</li>
      <li><b>Correlation, not cause:</b> money arriving before or after a vote does not show that it changed the vote. Groups mostly fund people who already vote their way, and spend most in the months before an election.</li>
    </ul>
    <h2>Glossary</h2>
    <dl class="kvd">
      <dt>Campaign funds raised</dt><dd>${esc(GLOSS.receipts)}</dd>
      <dt>Independent expenditure</dt><dd>${esc(GLOSS.ie)}</dd>
      <dt>Outside spending</dt><dd>All independent expenditures by super PACs, other outside groups and party committees. "For" a candidate means supporting them or opposing their opponent.</dd>
      <dt>Super PAC</dt><dd>${esc(GLOSS.superpac)}</dd>
      <dt>PAC contribution</dt><dd>${esc(GLOSS.pac)}</dd>
      <dt>Joint fundraising transfer</dt><dd>${esc(GLOSS.transfers)}</dd>
      <dt>Earmarked contribution</dt><dd>${esc(GLOSS.earmarked)}</dd>
      <dt>Roll call</dt><dd>A recorded vote. Each member's position is listed by name in the official record.</dd>
      <dt>Cloture</dt><dd>A Senate vote to end debate. It usually needs 60 votes. A vote for cloture is a vote to move a measure forward.</dd>
      <dt>DW-NOMINATE</dt><dd>A political-science score of where a member of Congress sits on a left–right scale, estimated from all their roll-call votes.</dd>
      <dt>Insufficient data</dt><dd>Shown instead of an alignment figure when the evidence covers too few of your chosen issues.</dd>
    </dl>
    <h2>Automatic refresh checks</h2>
    <ul class="list">
      <li><b>Before publishing:</b> the update service checks source IDs, required fields, amounts, page-by-page fetching, and vote identities.</li>
      <li><b>If an update fails:</b> the previous published records are kept.</li>
      <li><b>Reviewed research:</b> stays the imported snapshot. It is not fact-checked or reclassified automatically.</li>
      <li><b>History and coverage:</b> on the <a href="#updates">API updates</a> and <a href="#websites">Website updates</a> pages.</li>
    </ul>
    <h2>Known gaps</h2>
    <ul class="list">
      <li><b>Dates:</b> campaign funds run through each campaign's latest report (mostly June 30, 2026). Outside spending runs through ${fmtDate(IE.asof)}.</li>
      <li><b>No report yet:</b> Troy Jackson (D-ME) has not filed a financial report.</li>
      <li><b>Missing PAC rows:</b> two of Sen. Collins' reports (Year-End 2025 and Pre-Primary 2026) could not be retrieved, so those PAC rows are incomplete. Several other candidates' rows are a few short of their reports' totals; each profile shows its coverage.</li>
      <li><b>Possible duplicate:</b> one of Sen. Marshall's reports (April 2025) transcribed to $5,000 more than the report's subtotal. It is flagged on Marshall's profile.</li>
      <li><b>Earmarked totals:</b> read for five groups that bundle (see above). Other groups' bundling isn't read yet, and the FEC reading can miss gifts a conduit reported in an unusual way, as it did for Sen. Booker.</li>
      <li><b>Net worth:</b> only for sitting members, and a paper-filed report can't be read.</li>
      <li><b>House toss-ups:</b> 14 of the 22 are shown with results only. Their candidates have no profile, record, statement or ethics research yet.</li>
      <li><b>Issue list:</b> covers ${ISS.length} issues that could be documented. Candidates whose records are mostly on other topics (for example, Texas education bills) have little coded evidence. Several candidates without a voting record show "Insufficient data".</li>
      <li><b>Primary results:</b> some 2026 primary percentages could not be confirmed against certified results and were removed from status lines.</li>
      <li><b>State records:</b> thin where old journals are offline. None could be sourced for Chris Pappas or Juliana Stratton, and only a leadership post for Mary Peltola.</li>
      <li><b>Independent candidates:</b> outside spending on Dan Osborn (Nebraska) and Seth Bodnar (Montana) is missing from the compiled data, so those races are marked incomplete.</li>
      <li><b>Sherrod Brown's ideology score:</b> Voteview's page did not show a numeric score, so none is displayed.</li>
    </ul>
    <h2>Independence</h2>
    <p>Built from public records. No ties to any campaign, party or PAC. Nothing here is a voting recommendation.</p>
  </section>`;
  methodTree(app);
}

// ---------- Methodology as a tree (public/method-tree.js) ----------
// The trackers, explained: what counts toward each one's mark, what's only shown, and where they appear.
function methodTrackers(){
  const list=LOBBIES.map(t=>`${t.emoji} ${esc(t.name)}`).join(', '),causes=CAUSES.map(t=>`${t.emoji} ${esc(t.name)}`).join(', ');
  return `<p>${LOBBY_COUNT[0].toUpperCase()+LOBBY_COUNT.slice(1)} lobbies whose money to each campaign is followed: ${list}. Shown only; no grade uses them.</p>
    ${CAUSES.length?`<p>And ${CAUSE_COUNT} cause groups, followed the same way and shown in their own section (since Nov. 28, 2026): ${causes}. A gray <span class="lk-mark">●</span> means they took some and <span class="lk-mark">○</span> none, never a mark against anyone; they aren't part of the No lobby money bonus, the report card or the ticker. Pro-Union counts every PAC the FEC lists as a labor organization's; Pro-Peace / Two-State + Palestine counts the gifts J Street passes on, as the Pro-Israel Lobby counts AIPAC's.</p>`:''}
    <ul class="list">
      <li><b>What counts toward the mark</b> (<span class="lk-mark lk-took">✕</span> took some, <span class="lk-mark lk-none">✓</span> none, <span class="lk-mark lk-waiting">…</span> not read yet): checks from the tracker's PACs to the campaign, found by FEC committee ID or by name, refunds taken off; the gifts a group collected from donors and passed on (the Pro-Israel Lobby's AIPAC, NORPAC, JACPAC and the RJC); and, for the Pro-Israel Lobby, its named donors' own checks.</li>
      <li><b>Shown beside it, never counted:</b> gifts from people who work for the companies on the crypto and AI list (Big Tech + AI and Crypto), and super PAC spending, which no campaign takes.</li>
      <li><b>Tracking Lobby Money:</b> on each profile's Big Money Independence tab, one line a tracker with its mark and amount for the period picked. A ✓ on all eight this cycle earns Big Money Independence's No lobby money bonus (+5, since Nov. 26, 2026). Under the Pro-Israel Lobby, Crypto and Big Tech + AI, "Spent to help them win" adds what their own super PACs spent for the person and against their opponents in a race they were in, and "Spent against them".</li>
      <li><b>Career Totals:</b> every sitting member ranked by what their campaigns have taken from a tracker over their whole career (every FEC cycle since 1979–80), in seven bands, from the Million Dollar Club down to $5K to $25K, Under $5K and None, ever.</li>
      <li><b>The Trackers view (on the Super PACs page) and the seating charts:</b> every reviewed profile ranked by this cycle's money from each tracker, and every seat in the House and Senate colored by whether its member took any.</li>
      <li><b>Sources:</b> the FEC's bulk files of PAC checks (pas2) and committees (cm) for every cycle and its independent-expenditure file, and, with the FEC key, the payments that show gifts passed on and the named donors' gifts. <span class="mono">npm run corporate:pacs</span> builds them.</li>
      <li><b>Who's in and who's out:</b> each tracker's companies, groups and PACs are under "Who is followed" on every profile's tracker tabs. Big Pharma and Health Insurers + PBMs were one tracker until November 18, 2026: they're two because insurers and drugmakers often lobby against each other on drug prices.</li>
    </ul>`;
}
// Open every box around an element, so a link to it (#method-unbought) shows it.
function openTo(el){for(let d=el?.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;}
// The Methodology page's sections, rebuilt as the tree in METHOD_TREE: each heading becomes a box with its text inside.
function methodTree(root){
  const hero=root.querySelector('.hero');
  const items=[...root.querySelectorAll('h2')].map(h=>{const nodes=[];let n=h.nextSibling;
    while(n&&!(n.nodeType===1&&(n.tagName==='H2'||n.querySelector?.('h2')))){nodes.push(n);n=n.nextSibling;}
    return {title:h.textContent.trim(),id:h.id||null,nodes};});
  const firstText=nodes=>{for(const n of nodes){if(n.nodeType!==1)continue;const e=n.matches('p,li')?n:n.querySelector('p,li');if(e)return e.textContent;}return '';};
  const topic=(title,nodes,{id=null,html='',blurb=null,cls=''}={})=>{
    const d=document.createElement('details');d.className='mt-leaf'+(cls?` ${cls}`:'');if(id)d.id=id;
    const b=blurb??blurbOf(firstText(nodes));
    d.innerHTML=`<summary><span class="mt-car" aria-hidden="true"></span><span class="mt-st"><b>${esc(title)}</b>${b?`<small>${esc(b)}</small>`:''}</span></summary><div class="mt-body">${html}</div>`;
    const body=d.querySelector('.mt-body');for(const n of nodes)body.appendChild(n);return d;};
  // The parts that move: a retired section, or the old entries in the change log.
  const split=(nodes,rules)=>{const out={keep:[]};let at='keep';
    for(const n of nodes){if(n.nodeType===1&&n.tagName==='H3'){const r=rules.find(([re])=>re.test(n.textContent.trim()));if(r){at=r[1];continue;}at='keep';}
      (out[at]||=[]).push(n);}
    return out;};
  const built={},used=new Set();
  const six=items.find(i=>i.title.startsWith(BUILT_SECTIONS[0]));
  if(six){used.add(six);
    built['@six']=six.nodes.filter(n=>n.nodeType===1&&n.matches('section.method-six')).map(sec=>{const h=sec.querySelector('h3'),t=h?.textContent.trim()||'';h?.remove();
      return topic(t,[sec],{blurb:blurbOf(sec.querySelector('p')?.textContent)});});}
  const grades=items.find(i=>i.title.startsWith('Grades on the home page'));
  if(grades){const g=split(grades.nodes,[[/^The three primary grades/,'retired'],[/^Outside money by month/,'outside']]);grades.nodes=g.keep;
    if(g.retired)built['@retiredGrades']=[topic('The three primary grades (retired November 7, 2026)',g.retired)];
    if(g.outside)built['@outsideMonthly']=[topic('Outside money by month',g.outside)];
    grades.title='The grade scale, and actions over words';}
  const log=items.find(i=>i.title.startsWith('Monthly recalculation'));
  if(log){const migrations=log.nodes.filter(n=>n.nodeType===1&&n.matches('.note')&&/Presentation migration/.test(n.textContent));
    const old=log.nodes.filter(n=>n.nodeType===1&&n.matches('.chart')&&/Retired grades:/.test(n.textContent));
    log.nodes=log.nodes.filter(n=>!migrations.includes(n)&&!old.includes(n));
    if(old.length)built['@oldLogs']=[topic('Earlier score logs (retired grades)',old,{blurb:'The monthly recalculations recorded before the six scores, kept as they were.'})];
    if(migrations.length)built['@migrations']=[topic('Changes to how scores are shown',migrations.reverse(),{blurb:'Each change to how a score is shown, not how it\'s figured, newest first.'})];}
  const integ=items.find(i=>i.title.startsWith('Integrity (provisional'));if(integ)integ.title='Integrity (retired November 7, 2026)';
  const changes=items.find(i=>i.title.startsWith('What changed in this version'));if(changes)changes.title='Rule changes through November 1, 2026';
  built['@trackers']=[topic('Trackers',[],{id:'method-trackers',html:methodTrackers(),blurb:`The ${LOBBY_COUNT} lobbies whose money is followed, what counts toward each one's mark, and where they show.`})];
  // Each branch's topics, in its order; a heading no branch names goes under "More".
  const per=Object.fromEntries(METHOD_TREE.map(b=>[b.key,[]])),more=[];
  for(const it of items){if(used.has(it))continue;const at=topicOf(it.title.startsWith('The grade scale')?'Grades on the home page':it.title.startsWith('Integrity (retired')?'Integrity (provisional':it.title.startsWith('Rule changes through')?'What changed in this version':it.title);
    const blurb=it===integ?'How Integrity was worked out before November 7, 2026, when its parts became Keeps Their Word (now Trustworthy), Big Money Independence and Ethics Record.':null;
    const d=topic(it.title,it.nodes,{id:it.id,blurb});if(at)per[at.branch].push([at.at,d]);else more.push(d);}
  const tree=document.createElement('section');tree.className='section mt';tree.setAttribute('aria-label','Methodology topics');
  tree.innerHTML=`<div class="mt-bar"><input class="mt-q" type="search" placeholder="Find a topic (e.g. Share from PACs, Legal Trouble)" aria-label="Find a topic"><button type="button" class="mt-b" data-all="1">Open all</button><button type="button" class="mt-b" data-all="0">Close all</button></div><p class="mt-none small muted" hidden>No topic mentions that.</p><div class="mt-root"></div>`;
  const rootEl=tree.querySelector('.mt-root');
  const branch=(b,kids,lead=null)=>{const d=document.createElement('details');d.className='mt-branch';d.id=b.key==='six'?'method-six':`method-tree-${b.key}`;
    d.innerHTML=`<summary><span class="mt-car" aria-hidden="true"></span><span class="mt-ic" aria-hidden="true">${b.icon}</span><span class="mt-st"><b>${esc(b.name)}</b><small>${esc(b.about)}</small></span><span class="mt-n">${kids.length} topic${kids.length===1?'':'s'}</span></summary><div class="mt-kids"></div>`;
    const k=d.querySelector('.mt-kids');if(lead)k.appendChild(lead);for(const x of kids)k.appendChild(x);return d;};
  for(const b of METHOD_TREE){
    const kids=b.topics.flatMap((t,at)=>t.startsWith('@')?(built[t]||[]):per[b.key].filter(([a])=>a===at).map(([,d])=>d));
    let lead=null;if(b.key==='six'&&six){const p=six.nodes.find(n=>n.nodeType===1&&n.matches('p'));if(p){lead=p;p.classList.add('mt-lead');}}
    rootEl.appendChild(branch(b,kids,lead));
  }
  if(more.length)rootEl.appendChild(branch({key:'more',icon:'📎',name:'More',about:'Other notes.'},more));
  root.innerHTML='';if(hero)root.appendChild(hero);root.appendChild(tree);
  const q=tree.querySelector('.mt-q'),none=tree.querySelector('.mt-none');
  tree.addEventListener('click',e=>{const b=e.target.closest('[data-all]');if(!b)return;q.value='';filter();tree.querySelectorAll('details').forEach(d=>{d.open=b.dataset.all==='1';});});
  // Find a topic: the boxes that mention it stay, opened; the rest are hidden until the box is cleared.
  const filter=()=>{const v=q.value.trim().toLowerCase();let hits=0;
    for(const br of tree.querySelectorAll('.mt-branch')){let any=false;
      for(const t of br.querySelectorAll(':scope > .mt-kids > .mt-leaf')){const hit=!v||t.textContent.toLowerCase().includes(v);t.hidden=!hit;if(v)t.open=hit;if(hit)any=true;}
      br.hidden=!!v&&!any;if(v)br.open=any;if(any&&v)hits++;}
    none.hidden=!v||hits>0;if(!v)tree.querySelectorAll('details').forEach(d=>{d.open=false;});};
  q.addEventListener('input',filter);
}

// ---------- tooltips ----------
// Provisional labels (provQ): one set of listeners for the whole page, so a label drawn anywhere, at any time, works.
// Hover and keyboard focus show the reason; a tap shows it (and doesn't follow the tile's link or open its row);
// a tap elsewhere or Escape hides it. The tile's own title is held back while the label is hovered, so two tips don't stack.
(function provTips(){
  let on=null;
  const place=el=>{const r=el.getBoundingClientRect(),c=provisionalCard(el.dataset.prov),mk=(tag,cls,x)=>{const e=document.createElement(tag);e.className=cls;if(x)e.textContent=x;return e;};
    const head=mk('div','tc-hd'),rows=mk('div','tc-rows');head.append(mk('div','tc-nm',c.title));
    if(c.lines){head.append(mk('div','tc-kind',c.sub));const box=mk('div','tc-lean');
      for(const l of c.lines){const d=mk('div','tc-lt'),b=mk('b','',`${l.n} ${l.what}`);d.append(l.lead?document.createTextNode(l.lead):'',b,mk('span','m',` (${l.need} needed)`));box.append(d);}
      head.append(box);tip.classList.add('tip-card');tip.replaceChildren(head);}
    else{for(const [k,v] of c.rows){const row=mk('div','tc-row');row.append(mk('div','tc-k',k),mk('div','tc-v',v));rows.append(row);}
      tip.classList.add('tip-card');tip.replaceChildren(head,rows);}
    tip.classList.add('show');
    const w=tip.offsetWidth,h=tip.offsetHeight,x=Math.max(10,Math.min(r.left,window.innerWidth-w-10)),below=r.bottom+6+h<=window.innerHeight;
    tip.style.left=x+'px';tip.style.top=(below?r.bottom+6:Math.max(6,r.top-6-h))+'px';on=el;};
  const hide=()=>{tip.classList.remove('show');if(on){const t=on.closest('[data-title-held]');if(t){t.title=t.dataset.titleHeld;delete t.dataset.titleHeld;}}on=null;};
  const hold=el=>{const t=el.parentElement?.closest('[title]');if(t){t.dataset.titleHeld=t.title;t.removeAttribute('title');}};
  document.addEventListener('mouseover',e=>{const el=e.target.closest?.('.prov-q');if(el&&el!==on){hold(el);place(el);}});
  document.addEventListener('mouseout',e=>{const el=e.target.closest?.('.prov-q');if(el&&!el.contains(e.relatedTarget)&&document.activeElement!==el)hide();});
  document.addEventListener('focusin',e=>{const el=e.target.closest?.('.prov-q');if(el)place(el);});
  document.addEventListener('focusout',e=>{if(e.target.closest?.('.prov-q'))hide();});
  document.addEventListener('click',e=>{const el=e.target.closest?.('.prov-q');
    if(el){e.preventDefault();e.stopPropagation();place(el);return;}
    if(on)hide();},true);
  document.addEventListener('keydown',e=>{const el=e.target.closest?.('.prov-q');
    if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();place(el);}
    else if(e.key==='Escape'&&on)hide();},true);
  window.addEventListener('scroll',()=>{if(on)hide();},{passive:true});
})();
function bindTips(root){
  root.querySelectorAll('[data-tip]').forEach(el=>{
    if(el.dataset.tipBound)return;el.dataset.tipBound='1';
    el.addEventListener('mouseenter',()=>{fillTip(tip,el);tip.classList.add('show');});
    el.addEventListener('mousemove',e=>{const x=Math.max(10,Math.min(e.clientX+12,window.innerWidth-370));tip.style.left=x+'px';tip.style.top=(e.clientY+14)+'px';});
    el.addEventListener('mouseleave',()=>tip.classList.remove('show'));
    el.setAttribute('tabindex','0');el.setAttribute('aria-label',el.dataset.tip);
    el.addEventListener('focus',()=>{const r=el.getBoundingClientRect();fillTip(tip,el);tip.style.left=Math.max(10,Math.min(r.left,window.innerWidth-370))+'px';tip.style.top=(r.bottom+6)+'px';tip.classList.add('show')});
    el.addEventListener('blur',()=>tip.classList.remove('show'));
  });
}
route();
})();

// Safety net (Dec. 18, 2026): any hover card that appears after a page's first draw (a card's time switch or filter redraws its
// own part of the page) is bound here, so a redraw that forgets to bind its tips can't leave names without a hover card.
(()=>{let q=false;
  new MutationObserver(()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;const a=document.getElementById('app');if(a)hoverTips(a);});})
    .observe(document.getElementById('app')||document.body,{childList:true,subtree:true});})();
