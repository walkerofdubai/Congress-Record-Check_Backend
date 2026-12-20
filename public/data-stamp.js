// "Data last updated" under the status strip, and a bar across the top when the hosted copy has gone stale (Dec. 16, 2026).
// npm run deploy:saved writes /data-updated.json ({"updatedAt": ISO time}) into each upload, so the date is the day the site
// was last uploaded. The local site has no such file and shows neither the stamp nor the bar.
export const STALE_DAYS=3;
const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
// "Dec. 16, 2026", the calendar day in New York.
export function fmtDay(iso){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date(iso)).map(x=>[x.type,x.value]));
  return `${MONTHS[Number(p.month)-1]} ${Number(p.day)}, ${p.year}`;
}
// {day, stale, days} for an upload time, or null when there is no usable time (then nothing is shown).
export function stampState(updatedAt,now=new Date()){
  const t=Date.parse(updatedAt);if(!Number.isFinite(t))return null;
  const days=Math.max(0,Math.floor((now.getTime()-t)/86400000));
  return {day:fmtDay(updatedAt),days,stale:days>=STALE_DAYS};
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function stampHTML(st){
  const ago=st.days>=1?` (${st.days} ${st.days===1?'day':'days'} ago)`:'';
  return `<span class="dot" aria-hidden="true"></span><span>Data last updated <b>${esc(st.day)}</b>${st.stale?esc(ago):''}</span>`;
}
export const barText=st=>`Updates are paused. Figures on this site were last refreshed ${st.day} and may be out of date.`;
export async function showStamp(doc=document,fetchImpl=fetch){
  let j;try{const r=await fetchImpl('/data-updated.json',{cache:'no-cache'});if(!r.ok)return;j=await r.json();}catch{return;}
  const st=stampState(j?.updatedAt);if(!st)return;
  doc.getElementById('data-stamp')?.remove();doc.getElementById('stale-bar')?.remove();
  const banner=doc.getElementById('refresh-banner');if(!banner)return;
  const el=doc.createElement('div');el.id='data-stamp';el.className='data-stamp'+(st.stale?' stale':'');el.setAttribute('role','status');el.innerHTML=stampHTML(st);banner.after(el);
  if(st.stale){const bar=doc.createElement('div');bar.id='stale-bar';bar.className='stale-bar';bar.setAttribute('role','alert');bar.textContent=barText(st);doc.body.prepend(bar);}
}
if(typeof document!=='undefined'&&typeof window!=='undefined')showStamp();
