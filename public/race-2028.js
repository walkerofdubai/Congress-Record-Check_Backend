// The 2028 presidential race page (#race-2028), from public/race-2028.json (npm run race:2028).
// Parties are the rows; the columns are Filed (FEC, Rule 1), Considering (their own words, Rule 2) and
// Media speculated (a news outlet names them, Rule 3). Rules: docs/RACE_2028.md.
// raceHTML is pure so the tests can render it; renderRace mounts it.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
// "2026-10-28" -> "Oct. 28, 2026"; "2026-11" -> "Nov. 2026" (a month only when the source gives no day).
export function fmtDate(d){
  const m=/^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(d||''));if(!m)return esc(d);
  const mo=MONTHS[Number(m[2])-1];return m[3]?`${mo} ${Number(m[3])}, ${m[1]}`:`${mo} ${m[1]}`;
}
// A quote more than a year older than the page's own check date is marked.
export function isOld(d,asOf){
  const m=/^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(d||''));const a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(asOf||''));if(!m||!a)return false;
  const when=Date.UTC(+m[1],+m[2]-1,m[3]?+m[3]:28),now=Date.UTC(+a[1],+a[2]-1,+a[3]);return now-when>365*864e5;
}
// The switch at the top of both 2028 pages: Presidential races (#race-2028) and Congressional races (#race-2028-congress).
export const SWITCH=on=>`<nav class="r28-switch" aria-label="Which 2028 races"><a href="#race-2028"${on==='pres'?' class="on" aria-current="page"':''}>Presidential races</a><a href="#race-2028-congress"${on==='cong'?' class="on" aria-current="page"':''}>Congressional races</a></nav>`;
const usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const initials=n=>String(n).replace(/\b(Jr|Sr|II|III|IV)\.?$/,'').trim().split(/\s+/).filter(Boolean).map(w=>w[0]).filter((c,i,a)=>i===0||i===a.length-1).join('').toUpperCase();
const LABEL={D:'Democrats',R:'Republicans',O:'Other parties and independents'};
const FEC=id=>`https://www.fec.gov/data/candidate/${encodeURIComponent(id)}/`;

function photo(p,k,linked){
  const img=linked?`<img src="/portraits/${esc(p.id)}.webp" alt="" loading="lazy" data-drop-on-error>`:'';
  return `<div class="r28-photo ${k}" aria-hidden="true"><span>${esc(initials(p.name))}</span>${img}</div>`;
}
function head(p,k,ids){
  const linked=!!(p.id&&ids.has(p.id));
  const tag=linked?`<a class="r28-open" href="#${esc(p.id)}">Profile →</a>`:`<span class="r28-wait" title="This person's records haven't been read yet. Unknown, not a clean record.">Waiting</span>`;
  // A name with a profile page on the site gets a dotted gray underline and links to it; a name without one has no line.
  const nm=linked?`<a class="r28-pl" href="#${esc(p.id)}">${esc(p.name)}</a>`:esc(p.name);
  return `${photo(p,k,linked)}<div class="r28-b"><div class="r28-nm"><h4>${nm}</h4>${tag}</div>${p.role?`<div class="r28-role">${esc(p.role)}</div>`:''}`;
}
const src=(p)=>`<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.source)}</a>`;
const filedCard=(p,k,ids,d)=>`<article class="r28-card">${head(p,k,ids)}
  <div class="r28-fact"><b>${usd(p.raised)}</b> raised${p.through?` through ${fmtDate(p.through)}`:''}</div>
  <div class="r28-src">Form 2 on file · <a href="${FEC(p.fec)}" target="_blank" rel="noopener">FEC ${esc(p.fec)}</a>${p.why==='major'?' · listed at any amount (officeholder or nominee)':''}</div></div></article>`;
const consCard=(p,k,ids,d)=>`<article class="r28-card">${head(p,k,ids)}${p.exploratory
  ?`<div class="r28-fact"><b>Exploratory committee</b></div><div class="r28-src">${fmtDate(p.date)} · ${src(p)}</div>`
  :`<blockquote>“${esc(p.quote)}”</blockquote>${p.context?`<div class="r28-sub">${esc(p.context)}</div>`:''}<div class="r28-src">${fmtDate(p.date)} · ${src(p)}${isOld(p.date,d.peopleChecked)?' · <span class="r28-old">over a year old</span>':''}</div>`}</div></article>`;
const mediaCard=(p,k,ids,d)=>`<article class="r28-card">${head(p,k,ids)}<div class="r28-src">Named by ${src(p)}, ${fmtDate(p.date)}${p.why?` · ${esc(p.why)}`:''}</div></div></article>`;

function cell(key,label,list,card,k,ids,d,note,empty){
  return `<div class="r28-cell r28-${key}"><div class="r28-cl">${label} <span>${list.length}</span></div>
  ${list.length?list.map(p=>card(p,k,ids,d)).join(''):`<p class="r28-empty">${empty}</p>`}${note?`<p class="r28-note">${note}</p>`:''}</div>`;
}
const names=a=>a.map(esc).join(', ').replace(/, ([^,]*)$/,' and $1');

export function raceHTML(d,ids=new Set()){
  if(!d?.parties)return `<section class="section" id="race-2028">${SWITCH('pres')}<div class="page-eyebrow">THE 2028 PRESIDENTIAL RACE</div><h1>Who's running for president in 2028</h1><p class="r28-empty">Waiting: the list hasn't been built yet (npm run race:2028).</p></section>`;
  const min=usd(d.minRaised);
  const rows=['D','R','O'].map(k=>{const x=d.parties[k];
    const underNote=x.under.length?`Also filed, under ${min}: ${names(x.under.map(u=>`${u.name} (${usd(u.raised)})`))}${x.under.length>=3?', and others':''}.`:'';
    const consNote=[x.checking.considering.length?`Also named as interested, with their own dated words still being checked: ${names(x.checking.considering)}.`:'',
      ...x.notMet.map(n=>`${esc(n.name)}'s “${esc(n.said)}” doesn't meet the rule: it ${esc(n.why)}.`)].filter(Boolean).join(' ');
    const medNote=[x.checking.media.length?`Also named, with a dated news source still being added: ${names(x.checking.media)}.`:'',
      ...x.off.map(o=>`${esc(o.name)} is left off: ${esc(o.said)} (<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.source)}</a>, ${fmtDate(o.date)}).`)].filter(Boolean).join(' ');
    return `<section class="r28-row ${k}" aria-labelledby="r28-${k}"><h2 class="r28-ph" id="r28-${k}">${LABEL[k]}</h2><div class="r28-cells">
      ${cell('filed','Filed',x.filed,filedCard,k,ids,d,underNote,'No one meets the bar yet.')}
      ${cell('cons','Considering',x.considering,consCard,k,ids,d,consNote,'No one yet.')}
      ${cell('media','Media speculated',x.media,mediaCard,k,ids,d,medNote,'No one yet.')}</div></section>`;}).join('');
  return `<section class="section" id="race-2028">${SWITCH('pres')}
<div class="page-eyebrow">THE 2028 PRESIDENTIAL RACE</div>
<h1>Who's running for president in 2028</h1>
<p class="intro r28-intro">Three levels of evidence, kept apart: federal filings, the person's own words, and what news outlets speculate. Nothing here is a prediction or an endorsement.</p>
<div class="r28-key">
 <div><b>Filed · ${d.counts.filed}</b><span>FEC Form 2, a campaign committee, and ${min} or more raised.${d.filedTotal?` ${d.filedTotal.toLocaleString('en-US')} people have filed a Form 2 for 2028.`:''} FEC totals read ${fmtDate(d.asOf)}.</span></div>
 <div><b>Considering · ${d.counts.considering}</b><span>Their own dated words that they're weighing a run, or an exploratory committee.</span></div>
 <div class="m"><b>Media speculated · ${d.counts.media}</b><span>Named as a possible candidate by a news outlet. Not their own words.</span></div>
</div>
<div class="r28-colheads" aria-hidden="true"><div>Filed</div><div>Considering</div><div>Media speculated</div></div>
${rows}
<div class="r28-how"><b>How someone moves.</b> People move up a column on their own: from Media speculated to Considering once they're quoted weighing a run, and to Filed once their Form 2 meets the bar. They leave the page when they say they won't run. Quotes older than a year are marked. "Waiting" means the site hasn't read their records yet, not that the record is clean. The starting list is Wikipedia's 2028 primary pages, and every card links its own source (people checked ${fmtDate(d.peopleChecked)}). <a href="#method">Methodology</a></div>
</section>`;
}

let cache=null;
export function renderRace(app,ids){
  app.innerHTML=raceHTML(null,ids).replace('the list hasn\'t been built yet (npm run race:2028)','loading…');
  (cache||(cache=fetch('/race-2028.json').then(r=>r.ok?r.json():null).catch(()=>null))).then(d=>{if(!d)cache=null;if(location.hash==='#race-2028')app.innerHTML=raceHTML(d,ids);});
}
