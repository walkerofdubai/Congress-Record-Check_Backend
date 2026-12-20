// "Newly reported trades" on the Big Money Independence tab: the stock trades a member reported in the last weeks that the daily
// trade watch found (scripts/trade-watch.mjs, through public/new-trades.json) and that the official trade data doesn't hold yet.
// The official filing is the record. Nothing here is scored, and a report is not a finding of wrongdoing.
const OWN={member:'Their own',self:'Their own',spouse:'Spouse',joint:'Joint',dependent:'Dependent',unknown:'Not stated'};
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export const SHOWN=8;
export function tradeSummary(rows){
  const sells=rows.filter(t=>/sell/.test(t.side)).length;
  return {n:rows.length,buys:rows.filter(t=>t.side==='buy').length,sells,late:rows.filter(t=>t.days!=null&&t.days>45).length,
    owners:[...new Set(rows.map(t=>OWN[t.owner]||'Not stated'))]};
}
const row=(t,hide)=>`<tr${hide?' class="nt-extra" hidden':''}><td data-l="Traded">${esc(t.traded||'Not read')}</td><td data-l="Account">${esc(OWN[t.owner]||'Not stated')}</td><td data-l="Asset">${esc(t.asset)}${t.ticker?` <span class="muted">(${esc(t.ticker)})</span>`:''}</td><td data-l="Type" class="${t.side==='buy'?'nt-buy':'nt-sell'}">${esc(t.side)}</td><td class="r" data-l="Amount">${esc(t.amount||'Not read')}</td><td class="r" data-l="Days to report">${t.days==null?'—':t.days}</td><td data-l="Filing"><a href="${esc(t.filing)}" target="_blank" rel="noopener">Filing ↗</a></td></tr>`;
// rows: this person's entries from public/new-trades.json; built: the date the file was written. Returns '' when there are none.
export function newTradesHTML(rows,built){
  if(!rows?.length)return '';
  const m=tradeSummary(rows);
  const stat=(l,v,small)=>`<div class="nt-stat"><div class="l">${l}</div><div class="v${small?' nt-small':''}">${v}</div></div>`;
  return `<section class="st-sec nt-sec" id="u-newtrades"><h2>Newly reported trades <span class="nt-tag">Waiting for the official record</span></h2>
    <p class="small">Trades they reported in the last few weeks, found by the daily check. The filing is the record. <b>Not scored yet:</b> these don't change any grade until they are read into the official trade data. A report is not a finding of wrongdoing.</p>
    <div class="nt-stats">${stat('Reported',m.n)}${stat('Buys / sells',`${m.buys} / ${m.sells}`)}${stat('Accounts',esc(m.owners.join(', ')),true)}${stat('Reported after 45 days',m.late)}</div>
    <div class="tablewrap"><table><thead><tr><th>Traded</th><th>Account</th><th>Asset</th><th>Type</th><th class="r">Amount</th><th class="r">Days to report</th><th>Official filing</th></tr></thead><tbody>${rows.map((t,i)=>row(t,i>=SHOWN)).join('')}</tbody></table></div>
    ${rows.length>SHOWN?`<div class="nt-more"><button type="button" class="nt-toggle" aria-expanded="false">Show all ${rows.length}</button></div>`:''}
    <p class="small muted">Last checked ${esc(built||'—')}. Amounts are the ranges on the form. Some may already be in the official trade data above.</p></section>`;
}
export function bindNewTrades(sec){
  const b=sec?.querySelector('.nt-toggle');if(!b)return;
  b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';sec.querySelectorAll('.nt-extra').forEach(r=>{r.hidden=!open;});b.setAttribute('aria-expanded',String(open));b.textContent=open?'Show fewer':`Show all ${sec.querySelectorAll('tbody tr').length}`;});
}
let cache;
export const loadNewTrades=()=>cache||(cache=fetch('/new-trades.json').then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(!d)cache=null;return d;}));
