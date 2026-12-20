// The "Top 3 issues they talk about" card on the Trustworthy tab (since Dec. 8, 2026), from public/top-issues.json
// (scripts/top-issues.mjs). Shown only: not part of any grade. Below the minimum it says not enough yet, never a guess.
import {ISSUE_ICON} from './issue-icons.js';

const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SRC={floor:['floor speech','floor speeches'],press:['press release','press releases'],newsletter:['newsletter','newsletters'],post:['post','posts'],site:['campaign-site page','campaign-site pages']};
const ORDER=['floor','press','newsletter','post','site'];
// "231 floor speeches and 1 campaign-site page"
export function sourceWords(src={}){
  const parts=ORDER.filter(k=>src[k]).map(k=>`${src[k]} ${SRC[k][src[k]===1?0:1]}`);
  return parts.length>1?`${parts.slice(0,-1).join(', ')} and ${parts.at(-1)}`:parts[0]||'nothing yet';
}
const monthYear=d=>{const [y,m]=String(d||'').split('-');return y&&m?`${['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'][+m-1]} ${y}`:'';};

// file: public/top-issues.json; catName: {category id: name} from public/questions.json.
export function topIssuesCard(id,file,catName={}){
  if(!file?.people)return '';
  const r=file.people[id]||{n:0,src:{},enough:false,top:[]},since=monthYear(file.since),min=file.min,minIssue=file.minIssue;
  const how=`<details class="st2-acc"><summary>How this is counted</summary><ul class="st-src">
    <li><b>What's read:</b> their floor speeches in the Congressional Record, press releases, Bluesky and Threads posts, and their campaign website, since ${esc(since)} (this Congress), plus their press releases and e-newsletters in America's Political Pulse (Westwood and Lelkes, 2024, CC BY 4.0). Arms-sale notices and other paperwork they only submit aren't counted.</li>
    <li><b>Each speech, post or page counts once</b> (the same words printed twice count once), for the issue most of its sentences are about. One spread evenly across three or more issues counts for none.</li>
    <li><b>Issues</b> are the same 17 used for Ideology (Healthcare, Immigration, Economic and so on), found from the words they use ("Medicaid", "the border", "tariffs").</li>
    <li><b>Top 3</b> are the issues with the most speeches and posts; the number beside each is how many (point to it for the kinds). A tie goes to the issue with more sentences about it.</li>
    <li><b>In small type</b> under Economic, Foreign Policy and Healthcare: what they talk about most within it (taxes, tariffs, Iran, China, Medicaid and so on), each counted once for every speech or post about the issue that names it. Up to 3 are shown, each named in at least ${file.minSubtopic||3}; fewer show when fewer reach that.</li>
    <li><b>A minimum:</b> at least ${min} speeches or posts with a main issue, and an issue needs at least ${minIssue} to be listed. Below that it shows as not enough yet, not a guess.</li>
    <li>This shows what they talk about, not what they did or which side they took. It isn't part of the Trustworthy grade.</li></ul></details>`;
  let body;
  if(!r.enough)body=`<div class="note"><b>Not enough to tell yet.</b> ${r.n?`Only ${r.n} of their speeches, posts and pages since ${esc(since)} ${r.n===1?'is':'are'} mainly about one issue (${esc(sourceWords(r.src))}).`:`None of what's been read from them since ${esc(since)} is mainly about one issue yet.`} At least ${min} are needed before a top 3 is shown. This is a gap in what's been read, not a sign they don't talk about issues.</div>`;
  else body=`<ol class="ti-list">${r.top.map(([c,k])=>`<li><span class="ti-ico" aria-hidden="true">${ISSUE_ICON[c]||'•'}</span><span class="ti-name"><span class="ti-head">${esc(catName[c]||c)}<span class="ti-n" title="${esc(sourceWords(r.bySrc?.[c]))}">· ${k} statement${k===1?'':'s'}</span></span>${r.subs?.[c]?.length?`<span class="ti-sub">(${r.subs[c].map(x=>esc(x[0])).join(', ')})</span>`:''}</span></li>`).join('')}</ol>
    ${r.top.length<3?`<p class="ti-from">${r.top.length===0?'No issue comes':r.top.length===1?'Only one issue comes':`Only ${r.top.length} issues come`} up in at least ${minIssue} of them so far.</p>`:''}
    <p class="ti-from">From ${r.n} speeches, posts and pages since ${esc(since)}: ${esc(sourceWords(r.src))}.</p>`;
  return `<section class="st2-card ti-card" id="top-issues"><header class="st2-ch"><span class="st2-ico" aria-hidden="true">💬</span><div><h3>Top 3 issues they talk about</h3><p>What their speeches and posts are mostly about · not part of the grade</p></div></header>${body}${how}</section>`;
}
