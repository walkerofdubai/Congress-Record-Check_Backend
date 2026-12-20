// The Rankings page (#rankings, approved Nov. 14, 2026 from the mockup): a tab for each of the six scores, and two boxes
// side by side, the 10 at one end and the 10 at the other. Ideology is a position, so its boxes are the most liberal and
// the most conservative. For the five grades, the left box lists only people at 70% (a C) or higher and the right box only
// people under 70%, so nobody with a passing grade is called "Dishonest" or "Unethical" just because few are graded;
// a box shows fewer than 10 when fewer qualify, and says so. Ties go to whoever has more evidence (more questions,
// promises, votes, trades or scored actions), then by name, and a box says how many are tied. Each right-hand box carries
// a line saying a low score isn't a finding of wrongdoing. The page builds each person's row (public/app.js); this file
// sorts and draws them.
import {letter,gradeMark,gradeKey,pct1} from './grades.js';
import {leanLabel} from './six-scores.js';

export const RANK={size:10,cut:70};
export const RANK_SCORES=[
  {key:'ideology',name:'Ideology',left:'Top 10 Liberal',right:'Top 10 Conservative',position:true,unit:'questions',
    note:'A position from −100 (most liberal) to +100 (most conservative), not a grade. It needs stances on 15 questions across 5 categories, 2 or more in each.'},
  {key:'word',name:'Trustworthy',left:'Top 10 Most Trustworthy',right:'Top 10 Least Trustworthy',unit:'promises',
    note:'Whether they keep their promises (70%) and whether what they say is true (30%). It needs 7 decided promises, or 10 checked claims with 3 from published fact-checkers. Called Keeps Their Word until Dec. 2, 2026.'},
  {key:'showsup',name:'Effectiveness',left:'Top 10 Most Effective',right:'Top 10 Least Effective',unit:'votes',
    note:'Roll-call attendance since 2018, how far the bills they sponsor get, and how much they work with the other party (called Shows Up until Nov. 29, 2026). Delegates aren\'t graded.',
    // Graded two ways (public/six-scores.js showsUp basis), so ranked apart (from the Nov. 18, 2026 audit).
    bases:[['both','Attendance + bills or cross-party work'],['attendance','Attendance only']],
    basisNote:'Without Lawmaking or Working Across the Aisle (too few bills, or not read yet) the grade is attendance alone, so those are ranked on their own.'},
  {key:'unbought',name:'Big Money Independence',left:'Top 10 Purists',right:'Top 10 Sellouts',unit:null,disclosure:true,
    note:'How independent their campaign money and holdings are from special interests. It needs their financial disclosure read.'},
  {key:'aboveboard',name:'Ethics Record',left:'Top 10 Ethical',right:'Top 10 Unethical',unit:'trades',disclosure:true,
    note:'Conflicts, the disclosure rules and legal trouble. It needs their legal record reviewed and their trade reports read.'},
  {key:'peoplefirst',name:'Working Families First',left:'Top 10 for Working People',right:'Top 10 for the Rich',unit:'scored actions',
    note:'Whether their votes and bills favor working people or business interests.'},
];
export const RANK_BY=Object.fromEntries(RANK_SCORES.map(s=>[s.key,s]));
export const WHO=[['','Everyone'],['S','Senate'],['H','House'],['C','Candidates']];
const inWho=(r,who)=>!who||(who==='C'?!!r.cand:!r.cand&&!r.office&&r.chamber===who);

// rows: [{id, name, party, state, chamber, cand, office, scores: {key: number|null}, n: {key: evidence count},
// basis: {key: how it was graded}}]. A score graded two ways (score.bases) ranks one way at a time (basis, the first by
// default); byBasis counts each. Returns how many have the score in the group picked, and each box: every qualifying
// row in order, the top `size`, and how many share the first row's value.
export const basisOf=(r,score)=>r.basis?.[score.key]||score.bases?.[0][0];
export function rankSides(rows,score,{state='',who='',basis=''}={},{size=RANK.size,cut=RANK.cut}={}){
  const k=score.key,v=r=>r.scores[k],ev=r=>r.n?.[k]||0,name=(a,b)=>String(a.name).localeCompare(String(b.name));
  const all=(rows||[]).filter(r=>Number.isFinite(r.scores?.[k])&&(!state||r.state===state)&&inWho(r,who));
  const pick=score.bases?(score.bases.some(([b])=>b===basis)?basis:score.bases[0][0]):null;
  const byBasis=score.bases?Object.fromEntries(score.bases.map(([b])=>[b,all.filter(r=>basisOf(r,score)===b).length])):null;
  const pool=pick?all.filter(r=>basisOf(r,score)===pick):all;
  const hi=(a,b)=>v(b)-v(a)||ev(b)-ev(a)||name(a,b),lo=(a,b)=>v(a)-v(b)||ev(b)-ev(a)||name(a,b);
  const [left,right]=score.position?[pool.filter(r=>v(r)<0).sort(lo),pool.filter(r=>v(r)>0).sort(hi)]:[pool.filter(r=>v(r)>=cut).sort(hi),pool.filter(r=>v(r)<cut).sort(lo)];
  const side=list=>({all:list,top:list.slice(0,size),tied:list.length?list.filter(r=>v(r)===v(list[0])).length:0});
  return {pool:pool.length,left:side(left),right:side(right),basis:pick,byBasis};
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const ini=n=>String(n||'').split(/\s+/).filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const signed=v=>`${v>0?'+':v<0?'−':''}${Math.abs(v)}`;
const valueText=(score,v)=>score.position?signed(v):pct1(v);
function rowHTML(r,i,score,portraits){
  const v=r.scores[score.key],n=r.n?.[score.key],file=portraits?.[r.id]?.file,side=r.party==='D'?'d':r.party==='R'?'r':'i';
  const val=score.position?`<b>${esc(signed(v))}</b><span class="rk-chip rk-lean rk-${v<0?'lib':'con'}">${esc(leanLabel(v))}</span>`
    :`<b>${pct1(v)}</b><span class="rk-chip gr-${gradeKey(v)}">${gradeMark(v)}</span>`;
  return `<a class="rk-row" href="#${esc(r.id)}"><span class="rk-n">${i+1}</span>${file?`<img class="rk-pic rk-${side}" src="/${esc(file)}" alt="" loading="lazy" decoding="async">`:`<span class="rk-pic rk-ini rk-${side}" aria-hidden="true">${esc(ini(r.name))}</span>`}`
    +`<span class="rk-who"><span class="rk-nm">${esc(r.name)}</span><span class="rk-sub">${esc([r.party,r.state,r.officeLabel].filter(Boolean).join(' · '))}${n&&score.unit?` · ${n.toLocaleString('en-US')} ${esc(score.unit)}`:''}</span></span><span class="rk-v">${val}</span></a>`;
}
function boxHTML(which,score,side,{open=false,portraits,loading=false,cut=RANK.cut}={}){
  const good=which==='left',title=good?score.left:score.right,list=open?side.all:side.top;
  const icon=score.position?(good?['◀','lib']:['▶','con']):good?['▲','good']:['▼','bad'];
  const shown=list.length,first=list[0]?.scores[score.key];
  const notes=[];
  if(side.tied>shown&&shown)notes.push(`${side.tied} people tied at ${valueText(score,first)}; these have the most evidence.`);
  if(!score.position&&side.all.length&&side.all.length<RANK.size)notes.push(good?`Only ${side.all.length} score${side.all.length===1?'s':''} ${cut}% or higher.`:`Only ${side.all.length} score${side.all.length===1?'s':''} under ${cut}%.`);
  const empty=loading?'Reading their disclosures…':score.disclosure?`No one here yet. It fills in as the refresh reads their disclosures.`:score.position?'No one placed on this side yet.':good?`No one here scores ${cut}% or higher.`:`No one here scores under ${cut}%.`;
  const more=side.all.length>RANK.size?`<button type="button" class="rk-all" data-open="${which}" aria-expanded="${open}">${open?'Show top 10':`See all (${side.all.length})`}</button>`:'';
  return `<section class="rk-box" aria-labelledby="rk-${which}-h"><div class="rk-head"><span class="rk-ic rk-${icon[1]}" aria-hidden="true">${icon[0]}</span><h2 id="rk-${which}-h">${esc(title)}</h2>${more}</div>`
    +notes.map(t=>`<p class="rk-note">${esc(t)}</p>`).join('')
    +(shown?`<div class="rk-list">${list.map((r,i)=>rowHTML(r,i,score,portraits)).join('')}</div>`:`<p class="rk-empty">${esc(empty)}</p>`)
    +(!good&&!score.position&&shown?`<p class="rk-fine">Lowest scores on this measure, not a finding of wrongdoing.</p>`:'')+'</section>';
}
// How the graded count splits between the two boxes, so it adds up with each box's "See all (n)" (from Dec. 11, 2026:
// "24 people graded" beside "See all (23)" read as a miscount when the 24th was the one person under 70%).
const split=({left,right},cut=RANK.cut)=>left.all.length&&right.all.length?`: ${left.all.length.toLocaleString('en-US')} at ${cut}% or higher, ${right.all.length.toLocaleString('en-US')} under.`:'.';
// The page: tabs, the score's note with how many are graded, the filters, and the two boxes. state: {key, state, who,
// open: {left, right}}; states: [[code, name]]; loading: true while the refresh's disclosures are still being read.
export function rankingsHTML(rows,state={},{portraits={},states=[],loading=false,views=''}={}){
  const score=RANK_BY[state.key]||RANK_SCORES[0],sides=rankSides(rows,score,state),wait=loading&&score.disclosure;
  return `<div class="page-eyebrow">RANKINGS</div>${views}<h1>Rankings</h1><p class="rk-lede">Who ranks highest and lowest on each score.</p>
    <div class="rk-tabs" role="tablist" aria-label="Score">${RANK_SCORES.map(s=>`<button type="button" class="rk-tab" role="tab" data-key="${s.key}" aria-selected="${s.key===score.key}">${esc(s.name)}</button>`).join('')}</div>
    <div class="rk-bar"><p>${esc(score.note)} ${wait?'Reading the disclosures…':`${sides.pool.toLocaleString('en-US')} ${sides.pool===1?'person':'people'} graded${score.position?' or placed.':split(sides)}`} Ties go to whoever has more evidence.</p>
      <label><span class="sr-only">State</span><select class="rk-sel" data-filter="state"><option value="">All states</option>${states.map(([c,n])=>`<option value="${esc(c)}"${c===state.state?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
      <label><span class="sr-only">Who</span><select class="rk-sel" data-filter="who">${WHO.map(([c,n])=>`<option value="${c}"${c===(state.who||'')?' selected':''}>${n}</option>`).join('')}</select></label>
      ${score.bases?`<label><span class="sr-only">Graded on</span><select class="rk-sel" data-filter="basis">${score.bases.map(([b,n])=>`<option value="${b}"${b===sides.basis?' selected':''}>${esc(n)} (${sides.byBasis[b].toLocaleString('en-US')})</option>`).join('')}</select></label>`:''}</div>
    ${score.basisNote?`<p class="rk-note rk-basis">${esc(score.basisNote)}</p>`:''}
    <div class="rk-grid">${boxHTML('left',score,sides.left,{open:!!state.open?.left,portraits,loading:wait})}${boxHTML('right',score,sides.right,{open:!!state.open?.right,portraits,loading:wait})}</div>
    ${sides.left.all.length>RANK.size||sides.right.all.length>RANK.size?`<div class="rk-foot"><button type="button" class="rk-viewall" data-open="both">${state.open?.left&&state.open?.right?'Show the top 10s':'View all rankings'} <span aria-hidden="true">→</span></button></div>`:''}`;
}
