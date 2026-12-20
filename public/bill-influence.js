// Bill influence (since Dec. 6, 2026): on a bill's page, who lobbied on it (lda.gov filings, through Gov Relations) and how its
// sponsor was funded (FEC records, through Poliscope). public/bill-influence.json, from scripts/bill-influence.mjs. Both are shown
// side by side as association: a report naming a bill doesn't say which side the client took, and a gift to the sponsor doesn't
// show it changed a vote. Nothing here is used in a grade. A bill with no entry shows "not read yet", never "none".
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const usd=n=>n>=1e6?`$${(n/1e6).toFixed(1)}M`:`$${Math.round(n).toLocaleString('en-US')}`;
const num=n=>Number(n).toLocaleString('en-US');

export function lobbyingHTML(l,note){
  if(!l)return `<p class="small muted"><b>Who lobbied on it:</b> not read yet, so this says nothing about whether anyone did.${note?` ${esc(note)}`:''}</p>`;
  const stat=(label,v,sub)=>`<div class="lg-stat"><span>${esc(label)}</span><b>${esc(v)}</b><small>${esc(sub)}</small></div>`;
  const rows=l.top.map(c=>`<tr><td><b>${esc(c.name)}</b>${(c.similar||[]).length?`<div class="bi-via">Listed apart from ${esc(c.similar.join(', '))}: separate IDs on the filings, not combined by name.</div>`:''}</td><td class="bi-n">${num(c.reports)}</td><td class="bi-via">${esc((c.through||[]).join(' · '))||'not stated'}${c.partial?' · and others (list shortened)':''}</td><td class="bi-nw"><a href="${esc(c.url)}" target="_blank" rel="noopener">filings ↗</a></td></tr>`).join('');
  return `<div class="lg-stats">${stat('Lobbying reports naming it',num(l.reports),'Gov Relations, from lda.gov')}${stat('Clients',num(l.clients),'companies and groups')}${stat('Lobbying firms',num(l.firms),'plus in-house staff')}${l.xcheck?stat('Cross-check',num(l.xcheck.filings),`filings found by ${l.xcheck.source}, counted a different way`):''}</div>
  ${l.top.length?`<div class="tablewrap"><table class="bi-t"><thead><tr><th>Client</th><th class="bi-n">Reports</th><th>Lobbying through</th><th>Source</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="lg-m">${l.top.length} of ${num(l.clients)} clients: the ones with the most reports among the first batch Gov Relations returns, so some clients with more reports may not be shown.${l.url?` <a href="${esc(l.url)}" target="_blank" rel="noopener">All of them at Gov Relations ↗</a>`:''}</p>`:`<p class="lg-m">Gov Relations gives the counts for this bill but doesn't list its clients.${l.url?` <a href="${esc(l.url)}" target="_blank" rel="noopener">See it at Gov Relations ↗</a>`:''}</p>`}
  <div class="bi-cav">A report that names a bill doesn't say whether the client was for or against it, or that the lobbying changed anything. The two counts differ because each counts filings its own way.</div>`;
}
export function sponsorHTML(s){
  if(!s)return '<p class="small muted"><b>How the sponsor was funded:</b> not read yet.</p>';
  const rows=s.top.map(d=>`<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.type)}</td><td class="bi-n">${usd(d.total)}</td><td class="bi-n">${d.gifts==null?'':num(d.gifts)}</td></tr>`).join('');
  const who=s.person?`<a href="#${esc(s.person)}">${esc(s.name)}</a>`:esc(s.name);
  const cycles=s.cycles.length?`${s.cycles[0]} to ${s.cycles.at(-1)}`:'cycles not stated';
  return `<p class="lg-lede" style="font-size:.9rem">${who}${s.party||s.state?` (${esc([s.party&&s.party[0],s.state].filter(Boolean).join('-'))})`:''}, FEC records for ${esc(cycles)}: <b>${usd(s.raised)} raised</b>${s.donors!=null?` from ${num(s.donors)} donors`:''}.${s.smallPct!=null?` ${s.smallPct}% of contributions were small-dollar.`:''}</p>
  ${s.top.length?`<div class="tablewrap"><table class="bi-t"><thead><tr><th>Top committees giving to the campaign</th><th>Type</th><th class="bi-n">Total</th><th class="bi-n">Gifts</th></tr></thead><tbody>${rows}</tbody></table></div>`:''}
  <p class="lg-m">People who give are added up, never named.${s.fec?` <a href="${esc(s.fec)}" target="_blank" rel="noopener">Their FEC page ↗</a>`:''}</p>
  <div class="bi-cav">Lobbying on the bill and giving to its sponsor are both public records, shown side by side. They don't show that money changed a vote. Donors with similar names are not combined. The cycles shown are all the sponsor's FEC cycles on file, not only those before the bill.</div>`;
}
// The two blocks for one bill (entry: public/bill-influence.json bills[id], or undefined when the bill hasn't been read).
export function billInfluenceHTML(entry){
  return `<div class="chart lg-sec" id="lg-lobby"><h3>Who lobbied on it</h3><div class="sub">Lobbying reports that name this bill (Lobbying Disclosure Act filings at lda.gov, through Gov Relations).</div>${lobbyingHTML(entry?.lobbying,entry?.lobbyingNote)}</div>
  <div class="chart lg-sec" id="lg-sponsor"><h3>How the sponsor was funded</h3><div class="sub">The bill's primary sponsor's campaign money (FEC records, through Poliscope).</div>${sponsorHTML(entry?.sponsor)}</div>`;
}
