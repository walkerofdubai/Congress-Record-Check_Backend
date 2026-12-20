// "Summary: Stance on Mainstream Issues" in the Overview tab's Summary section (Dec. 10, 2026, the owner's list and labels). Each issue
// reads one of the alignment questions (public/questions.json) the site already keeps a record on, with the same points
// (public/question-scores.js). Shown, never scored.
//   support      the question's side (index into its sides) that supports the issue
//   bills, why   only the coded bills whose title (bills) or plain-English reason (why) matches count (the issue is narrower than its question); the matching
//                bill ids are listed in public/mainstream-issues.json (scripts/build-question-record.mjs), so the page
//                doesn't need the whole question-meta.json for the counts
//   none         no question on the site covers it yet: "Not tracked yet"
// Marks (Dec. 16, 2026): only what they said. A check if they said they support it, an X if they said they oppose it, nothing
// otherwise ("No statement yet", never an X). No leans, votes or bills.
import {MIN_POINTS} from './question-scores.js';

export const MAINSTREAM_ISSUES={
  liberal:[
    {label:'M4A',q:'single-payer',support:0},
    {label:'Abolish ICE',q:'abolish-ice',support:0},
    {label:'Cancel Student Debt',none:true},
    {label:'Wealth Tax for Billionaires',q:'tax-the-rich',support:0,approx:'Closest question: "Should taxes on the wealthy go up?", which is broader than a wealth tax'},
    {label:'Arms Embargo on Israel',q:'arms-human-rights',support:0,bills:'israel|palestinian',approx:'Only the bills on arms for Israel coded to "Should arms sales be restricted to countries accused of human rights abuses?"'},
    {label:'Raise Minimum Wage $15+',q:'minimum-wage',support:0,approx:'From the question "Should the federal minimum wage go up?"; the $15 level isn\'t checked'},
    {label:'Moratorium on Data Center Construction',q:'data-center-ban',support:0},
    {label:'Abolish the Filibuster',q:'end-filibuster',support:0},
    {label:'Free-Tuition College',q:'free-college',support:0},
    {label:'End Citizens United',q:'donation-limits',support:0,bills:'constitution',approx:'Only the constitutional amendments on campaign money coded to "Should there be a limit on how much one donor can give a candidate?"'},
    {label:'Ban Congressional Stock Trading',q:'congress-stock-trading',support:1},
    {label:'Recognize Gaza Genocide',none:true},
    {label:'Federally legalize Marijuana',q:'marijuana',support:0,approx:'From the question "Should marijuana be legal?", which also counts medical-marijuana and decriminalization bills'},
    {label:'Expand the Court',q:'court-reform',support:0,why:'from 9 to 13|nine justices|adding seats',approx:'Only the bills on the number of Supreme Court seats coded to "Should the Supreme Court get more seats and term limits for justices?" (the term-limit bills don\'t count)'},
    {label:'Ban on Semi-Automatic Weapons',q:'assault-weapons',support:0,why:'semiautomatic|bans new assault weapons',approx:'Only the bans on semiautomatic or assault weapons coded to "Should the federal government ban assault weapons or buy them back?" (magazine limits, buybacks and taxes don\'t count)'},
  ],
  conservative:[
    {label:'Ban Transgenderism in Sports',none:true},
    {label:'Deport All Undocumented Immigrants (Regardless of No Criminal Record)',none:true},
    {label:'Abolish the Department of Education',q:'abolish-education-dept',support:0},
    {label:'End Critical Race Theory in Every School',q:'critical-race-theory',support:1},
    {label:'Require Ten Commandments displays in schools',none:true},
    {label:'Finish the southern border wall',q:'border-wall',support:0},
    {label:'Federalize Voter ID law',q:'voter-id',support:0,approx:'From the question "Should voters have to show a photo ID?"'},
    {label:'Stop U.S. aid to Ukraine',q:'ukraine-aid',support:1},
    {label:'End Birth Right Citizenship',q:'birthright-citizenship',support:1},
    {label:'More Drilling and "Energy Dominance"',q:'offshore-drilling',support:0,approx:'From the question "Should the U.S. expand offshore oil drilling?", the drilling question with the most coded bills'},
    {label:'Eliminate Tax on Tips and Overtime',none:true},
    {label:'National concealed carry',q:'gun-purchase-limits',support:1,why:'concealed',approx:'Only the concealed-carry reciprocity bills coded to "Should buying a gun come with more restrictions than it does now?"'},
  ]};
export const issueKey=it=>it.label;
const ALL=()=>[...MAINSTREAM_ISSUES.liberal,...MAINSTREAM_ISSUES.conservative];

// The bills that count for each narrowed issue, from the question meta ({question: {bill: [side, why, title]}}):
// {issue: {bill id: title}}, the title so a bill reintroduced in a later Congress counts once (familyOf).
export function issueBills(meta){
  const out={};
  for(const it of ALL())if(it.bills||it.why){const re=new RegExp(it.bills||it.why,'i'),col=it.bills?2:1;out[issueKey(it)]=Object.fromEntries(Object.keys(meta?.[it.q]||{}).filter(b=>re.test(String(meta[it.q][b]?.[col]||''))).sort().map(b=>[b,String(meta[it.q][b]?.[2]||'')]));}
  return out;
}

// One issue's mark, from what they SAID only (Dec. 16, 2026, the owner's rule): a check when they said they support it, an X
// when they said they oppose it or backed the other side of the question, both when they said both ("mixed"), and "No
// statement yet" when they said nothing on it. No leans, and no votes, bills or ratings: those are on the question record
// below. st: their stance on the question (personStances), whose statements are [{side, date, why, src}] tagged to the
// question; side is the question's side, so an issue counts the statements on its support side as for it. An issue narrower
// than, or only close to, its question (bills, why or approx: a $15 level, a wealth tax) can't be told from a statement on the question, so it reads "No statement yet".
const said=(it,st)=>(st?.statements||[]).filter(x=>x?.side===0||x?.side===1);
export function issueMark(it,{st=null}={}){
  if(it.none)return {mark:'untracked',pts:0,against:0,n:0};
  if(it.bills||it.why||it.approx)return {mark:'none',pts:0,against:0,n:0,narrow:true};
  const all=said(it,st),f=all.filter(x=>x.side===it.support).length,g=all.length-f;
  return {mark:f&&!g?'yes':g&&!f?'no':f&&g?'mixed':'none',pts:f,against:g,n:all.length};
}
export function issueMarks({stances={}}={}){
  const one=it=>({...it,...issueMark(it,{st:stances[it.q]})});
  return {liberal:MAINSTREAM_ISSUES.liberal.map(one),conservative:MAINSTREAM_ISSUES.conservative.map(one)};
}

// The statements behind one issue, for its open row, the leading side first. Each: {forIssue, said, text, date, url, link}.
export function issueSources(it,{st=null}={}){
  if(it.none||it.bills||it.why||it.approx)return [];
  const lead=issueMark(it,{st}).mark!=='no';
  return said(it,st).map(x=>({forIssue:x.side===it.support,said:true,text:String(x.why||'').replace(/^[\s"“”]+|[\s"“”]+$/g,'').replace(/\s+/g,' '),date:x.date,url:x.src?.u||null,link:x.title||'Source'}))
    .sort((x,y)=>(x.forIssue===lead?0:1)-(y.forIssue===lead?0:1)||String(y.date||'').localeCompare(String(x.date||'')));
}

export const MARK_ICON={yes:'✓',no:'✕',mixed:'◐',none:'–',untracked:'○'};
export const MARK_WORD={yes:'Supports',no:'Opposes',mixed:'Said both',none:'No statement yet',untracked:'Not tracked yet'};
export function issueTally(marks){
  const all=[...marks.liberal,...marks.conservative],c=k=>all.filter(x=>k.includes(x.mark)).length;
  return {supports:c(['yes']),opposes:c(['no']),mixed:c(['mixed']),none:c(['none','untracked'])};
}
export const hasEvidence=x=>!['none','untracked'].includes(x.mark);
export {MIN_POINTS};
