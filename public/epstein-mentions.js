// The "Epstein files" card on each Ethics Record tab (since Dec. 18, 2026): how many documents in the Justice
// Department's Epstein Library name this person. A count of mentions, not a finding of anything: it is never counted
// in a score, and it says so on the card. Data: public/epstein-mentions.json, written by scripts/epstein-count.mjs.
//   {asof, complete, library, docs, noText, people: {id: {count, ids: [first document numbers]}}}
// Unknown is not none: with no file, an incomplete run, or someone the run didn't cover, the card reads "Not counted yet".
export const EPSTEIN_URL='https://www.justice.gov/epstein';
export const EPSTEIN_NOTE='Being named is not a finding of wrongdoing. People appear for being mentioned, emailed or listed. This count changes no score.';
// What the card shows for one person: {state:'count',count,...} or {state:'unknown'}.
export function epsteinState(id,data){
  const r=data?.people?.[id];
  if(!data||data.complete!==true||!data.asof||!r||!Number.isInteger(r.count)||r.count<0)return {state:'unknown'};
  return {state:'count',count:r.count,asof:data.asof,docs:data.docs??null,noText:data.noText??null,library:data.library||'DOJ Epstein Library'};
}
const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const dateText=iso=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(iso||'');return m?`${MONTHS[+m[2]-1]} ${+m[3]}, ${m[1]}`:String(iso||'');};
export function epsteinCardHTML(s,data,esc=t=>t){
  const st=epsteinState(s.id,data),name=esc(s.name||s.short||'this person');
  const head='<h4>Epstein files</h4>';
  if(st.state==='unknown')return `<section class="epf" aria-label="Mentions in the Epstein files">${head}<div class="epf-n epf-unk">Not counted yet</div><p>The Justice Department's Epstein files haven't been read for this name yet. That is not the same as zero.</p><p class="epf-note">${esc(EPSTEIN_NOTE)}</p></section>`;
  const scans=st.noText?` ${st.noText.toLocaleString('en-US')} scanned files with no readable text weren't searched.`:'';
  return `<section class="epf" aria-label="Mentions in the Epstein files">${head}<div class="epf-n">${st.count.toLocaleString('en-US')}<small>document${st.count===1?'':'s'} name${st.count===1?'s':''} ${name}</small></div><p>${esc(st.library)}, read through ${esc(dateText(st.asof))}.${esc(scans)} <a href="${EPSTEIN_URL}" target="_blank" rel="noopener">Library ↗</a></p><p class="epf-note">${esc(EPSTEIN_NOTE)}</p></section>`;
}
