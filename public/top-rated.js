// The "Rated by groups" card in the Overview tab's Summary (Dec. 16, 2026): the three places they are rated highest and the
// three lowest, from each group's own published scorecard (public/group-ratings.json, scripts/collect-ratings.mjs). Shown,
// not graded. A group that gives letter grades converts as in the Ideology tab (A 100, B 75, C 50, D 25, F 0). Many groups
// end on the same number (0 and 100 are common), so groups with the same score share one place and are listed, never
// picked from. A rating with no score or grade (a lifetime figure only) is left out.
import {ratingScore} from './question-scores.js';

const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shown=r=>r.score!=null?`${Math.round(r.score)}%`:String(r.grade||'');
export const PLACES=3;

// rows: one person's ratings [{group, org, issue, score?, grade?, year}]. dir: 1 highest first, -1 lowest first.
export function ratedPlaces(rows,dir=1){
  const rs=(rows||[]).map(r=>({...r,v:ratingScore(r)})).filter(r=>r.v!=null);
  rs.sort((a,b)=>dir*(b.v-a.v)||String(a.org).localeCompare(String(b.org)));
  const t=[];for(const r of rs){const l=t.at(-1);if(l&&l.v===r.v)l.list.push(r);else t.push({v:r.v,list:[r]});}
  return t.slice(0,PLACES);
}
// A group's name with its description on hover (bold name, as in the Top 3 donors card); plain text when none is written.
const tip=(about,r)=>{const a=about?.(r.group,r.org);return a?`<span class="org" data-tip-name="${esc(r.org)}" data-tip="${esc(`${r.org}: ${a}`)}">${esc(r.org)}</span>`:esc(r.org);};
const li=(about)=>(t,i)=>{
  const one=t.list.length===1,r=t.list[0];
  const names=t.list.slice(0,3).map(x=>tip(about,x)).join('; ')+(t.list.length>3?`; and ${t.list.length-3} more`:'');
  return `<li><span class="td-rank">${i+1}</span><span class="td-name"><span class="td-head">${one?tip(about,r):`${t.list.length} groups tied`}</span><span class="td-sub">${one?`${esc(r.issue)}${r.year?` · ${esc(r.year)}`:''}`:names}</span></span><span class="td-amt num">${one?esc(shown(r)):`${t.v}%`}</span></li>`;
};
export function topRatedCard(rows,{about=null}={}){
  const n=(rows||[]).filter(r=>ratingScore(r)!=null).length;
  const head=`<header class="st2-ch"><span class="st2-ico" aria-hidden="true">⭐</span><div><h3>Rated by groups</h3><p>Who rates them highest and lowest · not part of the grade</p></div></header>`;
  if(!n)return `<section class="st2-card td-card" id="top-rated">${head}<div class="note"><b>No group ratings read yet.</b> That is a gap in what's been read, not a sign no group rates them.</div></section>`;
  return `<section class="st2-card td-card" id="top-rated">${head}
    <h4 class="td-h">Top 3 highest rated by</h4><ol class="td-list">${ratedPlaces(rows,1).map(li(about)).join('')}</ol>
    <h4 class="td-h">Bottom 3 lowest rated by</h4><ol class="td-list">${ratedPlaces(rows,-1).map(li(about)).join('')}</ol>
    <p class="ti-from">Each group's own scorecard as it publishes it (a letter grade counts as A 100, B 75, C 50, D 25, F 0). ${n} group${n===1?'':'s'} rate${n===1?'s':''} them. Groups with the same score share a place and are listed. A high or low rating shows which groups agree with their record, not whether they are right.</p></section>`;
}
