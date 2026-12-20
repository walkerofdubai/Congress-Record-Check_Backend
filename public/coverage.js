// Who's graded (#graded, a view of the Rankings page): for each of the six scores, who has a grade, who doesn't yet and
// why, with the evidence each grade counted ("3 decided promises of 5 found"). Worked out in the page from the same rows
// the Rankings page ranks (public/app.js rankRows), so it is always as current as the grades themselves.
// scripts/score-coverage.mjs prints the same counts from the command line.
import {gradeMark,gradeKey,pct1} from './grades.js';
import {leanLabel,TRUSTWORTHY,IDEOLOGY_FIRM,provisionalExplain} from './six-scores.js';
import {WHO} from './rankings.js';
import {NEW_DAYS} from './first-graded.js';

export const COVER_SCORES=[
  {key:'ideology',name:'Ideology',done:'placed'},
  {key:'word',name:'Trustworthy',done:'graded'},
  {key:'showsup',name:'Effectiveness',done:'graded'},
  {key:'unbought',name:'Big Money Independence',done:'graded',disclosure:true},
  {key:'aboveboard',name:'Ethics Record',done:'graded',disclosure:true},
  {key:'peoplefirst',name:'Working Families First',done:'graded'},
];
const n=v=>Number(v)||0,plural=(k,one,many=`${one}s`)=>`${k.toLocaleString('en-US')} ${k===1?one:many}`;

// One person's coverage: for each score, {graded, value, what (the evidence counted, in words), why (no grade yet)}.
// x: their six scores (public/scoring.js six); unbought and aboveboard: those two worked out with their disclosures,
// when read (the Rankings page reads them from the refresh), else x's own.
export function coverageRow(x,{unbought=x.unbought,aboveboard=x.aboveboard}={}){
  const i=x.ideology||{},w=x.word||{},s=x.showsup||{},a=aboveboard||{},f=x.peoplefirst||{},u=unbought||null;
  const cats=(i.categories||[]).filter(c=>c.lean!==null),qs=i.questions??cats.reduce((t,c)=>t+n(c.n),0),deep=i.deep??cats.filter(c=>n(c.n)>=2).length;
  const att=s.detail?.attendance||{},law=s.law||s.detail?.getItDone||{};
  const ab=(a.parts||[]).filter(pt=>pt&&pt.key!=='legal'&&Number.isFinite(pt.index)).length,legal=(a.parts||[]).find(pt=>pt?.key==='legal');
  const has=(u?.needs||[]).filter(([,ok])=>ok).map(([l])=>l),lacks=(u?.needs||[]).filter(([,ok])=>!ok).map(([l])=>l.replace(/^[A-Z]/,c=>c.toLowerCase()));
  return {
    ideology:{graded:Number.isFinite(i.lean),value:i.lean??i.provisional?.lean??null,provisional:!!i.provisional&&!Number.isFinite(i.lean),what:`${plural(qs,'question')} with a stance, ${plural(deep,'category','categories')} with 2 or more`,why:i.why||null,explain:provisionalExplain('ideology',i.provisional&&{...i.provisional,questions:i.provisional.questions??qs,categories:i.provisional.categories??deep}),...ideoGap(i,qs,deep)},
    word:{graded:Number.isFinite(w.pct),value:w.pct??w.provisional?.pct??null,provisional:!!w.provisional&&!Number.isFinite(w.pct),what:`${n(w.score?.promises)>=n(w.score?.clear)?`${n(w.score?.clear).toLocaleString('en-US')} decided of ${plural(n(w.score?.promises),'promise')} found`:plural(n(w.score?.clear),'decided promise')}, ${plural(n(w.truth?.n),'checked claim')}`,
      why:w.why||null,explain:provisionalExplain('word',w.provisional),...trustGap(w)},
    showsup:{graded:Number.isFinite(s.pct),value:s.pct??null,what:`${plural(n(att.votes),'roll call')}${law.bills!=null?`, ${plural(n(law.bills),'bill')} sponsored`:''}`,why:s.why||att.why||null},
    unbought:{graded:u?Number.isFinite(u.pct):null,value:u?.pct??null,what:!u?'their disclosures are being read':has.length?`${has.join('; ')}${lacks.length?`; waiting on ${lacks.join('; ')}`:''}`:`waiting on ${lacks.join('; ')||'its records'}`,why:u?.why||null},
    aboveboard:{graded:Number.isFinite(a.pct),value:a.pct??null,what:`legal record ${Number.isFinite(legal?.index)?`reviewed (${plural(a.legal?.rows?.length||0,'case')})`:'not reviewed'}, ${ab} of 4 other parts read`,why:a.why||null},
    peoplefirst:{graded:Number.isFinite(f.pct),value:f.pct??(f.provisional?.pct??null),provisional:!!f.provisional&&!Number.isFinite(f.pct),what:plural(n(f.v?.n),'scored action'),why:f.why||null,explain:provisionalExplain('peoplefirst',f.provisional)},
  };
}

// Trustworthy's reason in short (gap) and the group it's counted in (group): a grade needs 3 decided promises or 5
// checked claims, one of them a published fact-check.
// Ideology's reason in short and its group (since Dec. 3, 2026: placed with 15 questions across 5 categories, 2 or more in each).
function ideoGap(i,qs,deep){
  if(Number.isFinite(i.lean))return {};
  const F=IDEOLOGY_FIRM,parts=[qs<F.questions?`${F.questions-qs} more question${F.questions-qs===1?'':'s'}`:null,deep<F.categories?`${F.categories-deep} more categor${F.categories-deep===1?'y':'ies'} with ${F.perCategory} or more`:null].filter(Boolean).join(' and ');
  return i.provisional?{group:`Provisional: short of ${F.questions} questions across ${F.categories} categories`,gap:`Provisional: needs ${parts}`}
    :{group:'Stances in fewer than 3 categories',gap:`Needs ${parts}`};
}
// (since Dec. 6, 2026: 7 decided promises, or 10 checked claims with 3 from fact-checkers; from 3 promises, provisional)
function trustGap(w){
  if(Number.isFinite(w.pct))return {};
  const F=TRUSTWORTHY.firm,clear=n(w.score?.clear),found=n(w.score?.promises),claims=n(w.truth?.n),fact=n(w.truth?.factChecked);
  const more=k=>`${k} more decided promise${k===1?'':'s'}`;
  const orClaims=claims?`, or ${Math.max(0,F.claims-claims)} more checked claims${fact<F.factChecks?` (${F.factChecks-fact} more from fact-checkers)`:''}`:'';
  if(!found&&!clear&&!claims)return {group:'No promises or checked claims found yet',gap:'No promises or checked claims found yet'};
  if(!clear&&!w.provisional)return {group:'Promises found, none decided yet',gap:`Needs ${more(F.promises)} (${plural(found,'promise')} found, waiting on a verdict)`};
  if(w.provisional)return {group:`Provisional: fewer than ${F.promises} decided promises`,gap:`Provisional: needs ${more(Math.max(0,F.promises-clear))}${orClaims}`};
  return {group:'1 or 2 decided promises',gap:`Needs ${more(F.promises-clear)}${orClaims}`};
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const signed=v=>`${v>0?'+':v<0?'−':''}${Math.abs(v)}`;
const inWho=(r,who)=>!who||(who==='C'?!!r.cand:!r.cand&&!r.office&&r.chamber===who);
// A reason, with its numbers taken out, so people waiting on the same thing are counted together.
export const reasonOf=c=>c.group||reasonKey(c.why);
export const reasonKey=w=>String(w||'No reason given').replace(/\s*\(\d[^)]*\)/g,'').replace(/\d[\d,.]*/g,'#').trim();
export const SHOW=[['not','Not graded yet'],['graded','Graded'],['new','Newly graded'],['','Everyone']];
// Dates the AP way ("Dec. 4"), for the new-grades note.
const MON=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
export const shortDate=d=>`${MON[Number(d.slice(5,7))-1]} ${Number(d.slice(8,10))}`;
const dateSpan=ds=>{const a=ds.reduce((x,y)=>x<y?x:y),b=ds.reduce((x,y)=>x>y?x:y);return a===b?shortDate(a):a.slice(0,7)===b.slice(0,7)?`${shortDate(a)}–${Number(b.slice(8,10))}`:`${shortDate(a)} – ${shortDate(b)}`;};
// The note above the tiles: who got a first grade in the last 14 days, score by score (public/first-graded.js).
// fresh: {byKey: {key: Map(id → date)}, seen: the newest first grade this browser had seen before this visit}.
export function freshNote(rows,fresh){
  const name=new Map((rows||[]).map(r=>[r.id,r.name])),parts=[];let unseen=false;
  for(const sc of COVER_SCORES){const m=fresh?.byKey?.[sc.key];if(!m?.size)continue;const ds=[...m.values()];if(!fresh.seen||ds.some(d=>d>fresh.seen))unseen=true;
    const btn=`<button type="button" data-newkey="${sc.key}">${esc(sc.name)}</button>`;
    parts.push(m.size===1?`${esc(name.get([...m.keys()][0])||'1 person')} got a first ${btn} grade (${dateSpan(ds)})`:`${m.size.toLocaleString('en-US')} people got their first ${btn} grade (${dateSpan(ds)})`);}
  if(!parts.length)return '';
  const list=parts.length<3?parts.join(', and '):`${parts.slice(0,-1).join(', ')}, and ${parts.at(-1)}`;
  return `<div class="cv-new" role="status"><b>${unseen&&fresh.seen?'New since your last visit:':`New in the last ${NEW_DAYS} days:`}</b> ${list}.</div>`;
}
export const COVER_PAGE=50;

// rows: Rankings rows, each with cover (coverageRow). state: {key, show, state, who, q, reason, all}. Returns the page.
export function coverageHTML(rows,state={},{states=[],loading=false,fresh=null}={}){
  // "New" only counts people the page grades right now, so a tag can never outnumber the tile's graded count.
  const gradedOn=key=>new Set((rows||[]).filter(r=>r.cover?.[key]?.graded===true).map(r=>r.id));
  if(fresh?.byKey)fresh={...fresh,byKey:Object.fromEntries(Object.entries(fresh.byKey).map(([key,m])=>{const ok=gradedOn(key);return [key,new Map([...m].filter(([id])=>ok.has(id)))];}))};
  const score=COVER_SCORES.find(s=>s.key===state.key)||COVER_SCORES[1],k=score.key,show=state.show??'not',isNew=fresh?.byKey?.[k]||new Map();
  const newChip=key=>{const c=fresh?.byKey?.[key]?.size;return c?`<span class="cv-newchip">${c.toLocaleString('en-US')} new</span>`:'';};
  const scope=(rows||[]).filter(r=>(!state.state||r.state===state.state)&&inWho(r,state.who));
  const tiles=COVER_SCORES.map(s=>{
    const wait=loading&&s.disclosure,g=scope.filter(r=>r.cover?.[s.key]?.graded===true).length,all=scope.length,p=all?Math.round(g/all*100):0;
    if(!wait&&!g&&scope.some(r=>r.cover?.[s.key]?.graded==null))return `<button type="button" class="cv-tile" data-cover="${s.key}" aria-pressed="${s.key===k}"><span class="cv-name">${esc(s.name)}</span><span class="cv-num">Can't read disclosures right now</span><span class="cv-track" aria-hidden="true"><i style="width:0"></i></span><span class="cv-sub">The update service is offline</span></button>`;
    return `<button type="button" class="cv-tile" data-cover="${s.key}" aria-pressed="${s.key===k}"><span class="cv-name">${esc(s.name)}${newChip(s.key)}</span>`
      +`<span class="cv-num">${wait?'…':`<b>${g.toLocaleString('en-US')}</b> of ${all.toLocaleString('en-US')} ${s.done}`}</span>`
      +`<span class="cv-track" aria-hidden="true"><i style="width:${wait?0:p}%"></i></span><span class="cv-sub">${wait?'Reading their disclosures…':`${(all-g).toLocaleString('en-US')} not yet`}</span></button>`;
  }).join('');
  const not=scope.filter(r=>r.cover?.[k]?.graded===false);
  const tally=new Map(),label=new Map();for(const r of not){const c=r.cover[k],w=reasonOf(c);tally.set(w,(tally.get(w)||0)+1);if(!label.has(w))label.set(w,c.group||String(c.why||'No reason given').replace(/\s*\(\d[^)]*\)/g,''));}
  const reasons=[...tally].sort((a,b)=>b[1]-a[1]);
  const q=String(state.q||'').trim().toLowerCase();
  const list=scope.filter(r=>{const c=r.cover?.[k];if(!c)return false;
    if(show==='not'&&c.graded!==false)return false;if(show==='graded'&&c.graded!==true)return false;if(show==='new'&&!isNew.has(r.id))return false;
    if(state.reason&&reasonOf(c)!==state.reason)return false;
    return !q||String(r.name).toLowerCase().includes(q);}).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const shown=state.all?list:list.slice(0,COVER_PAGE);
  const value=c=>!c.graded?(c.provisional&&Number.isFinite(c.value)?`<span class="cv-prov">${score.key==='ideology'?esc(signed(c.value)):pct1(c.value)} ${c.explain?`<span class="prov-q" tabindex="0" role="button" aria-label="${esc(c.explain)}" data-prov="${esc(c.explain)}">provisional</span>`:'provisional'}</span>`:'<span class="cv-none">—</span>')
    :score.key==='ideology'?`<b>${esc(signed(c.value))}</b> <span class="rk-chip rk-lean rk-${c.value<0?'lib':'con'}">${esc(leanLabel(c.value))}</span>`
    :`<b>${pct1(c.value)}</b> <span class="rk-chip gr-${gradeKey(c.value)}">${gradeMark(c.value)}</span>`;
  const row=r=>{const c=r.cover[k];return `<tr><th scope="row"><a href="#${esc(r.id)}">${esc(r.name)}</a>${isNew.has(r.id)?`<span class="upd-new cv-newtag" title="First graded ${esc(shortDate(isNew.get(r.id)))}">New</span>`:''}<span class="cv-meta">${esc([r.party,r.state,r.officeLabel||(r.cand?'Candidate':r.chamber==='S'?'Senate':r.chamber==='H'?'House':'')].filter(Boolean).join(' · '))}</span></th>`
    +`<td class="cv-val">${value(c)}</td><td>${esc(String(c.what).replace(/^./,ch=>ch.toUpperCase()))}</td><td class="cv-why"${c.gap&&c.why?` title="${esc(c.why)}"`:''}>${c.graded?'':esc(c.gap||c.why||'')}</td></tr>`;};
  return `<div class="page-eyebrow">RANKINGS</div>${state.views||''}<h1>Who's graded</h1>
    <p class="rk-lede">A score needs enough evidence before it grades anyone. Here's who has each one, who doesn't yet, and why.</p>
    ${freshNote(rows,fresh)}<div class="cv-tiles">${tiles}</div>
    <h2 class="cv-h">${esc(score.name)}: why ${not.length.toLocaleString('en-US')} ${not.length===1?'person isn\'t':'people aren\'t'} ${score.done} yet</h2>
    ${reasons.length?`<div class="cv-reasons">${reasons.slice(0,5).map(([w,c])=>`<button type="button" class="cv-reason" data-reason="${esc(w)}" aria-pressed="${w===state.reason}"><b>${c.toLocaleString('en-US')}</b> ${esc(label.get(w))}</button>`).join('')}</div>`:''}
    <div class="rk-bar"><label><span class="sr-only">Show</span><select class="rk-sel" data-cfilter="show">${SHOW.map(([c,l])=>`<option value="${c}"${c===show?' selected':''}>${l}</option>`).join('')}</select></label>
      <label><span class="sr-only">State</span><select class="rk-sel" data-cfilter="state"><option value="">All states</option>${states.map(([c,nm])=>`<option value="${esc(c)}"${c===state.state?' selected':''}>${esc(nm)}</option>`).join('')}</select></label>
      <label><span class="sr-only">Who</span><select class="rk-sel" data-cfilter="who">${WHO.map(([c,nm])=>`<option value="${c}"${c===(state.who||'')?' selected':''}>${nm}</option>`).join('')}</select></label>
      <label class="cv-q"><span class="sr-only">Name</span><input class="rk-sel" type="search" data-cfilter="q" placeholder="Find a name" value="${esc(state.q||'')}"></label>
      <p>${list.length.toLocaleString('en-US')} ${list.length===1?'person':'people'}${show==='new'?` graded for the first time in the last ${NEW_DAYS} days`:''}${state.reason?' with this reason':''}.</p></div>
    <div class="cv-wrap"><table class="cv-table"><thead><tr><th scope="col">Name</th><th scope="col">${score.key==='ideology'?'Position':'Grade'}</th><th scope="col">Evidence counted</th><th scope="col">Why not yet</th></tr></thead>
      <tbody>${shown.map(row).join('')||`<tr><td colspan="4" class="rk-empty">${loading&&score.disclosure?'Reading their disclosures…':'No one matches.'}</td></tr>`}</tbody></table></div>
    ${list.length>shown.length?`<div class="rk-foot"><button type="button" class="rk-viewall" data-call>Show all ${list.length.toLocaleString('en-US')}</button></div>`:''}`;
}
