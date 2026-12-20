// The "Top 3 donors" card on the Big Money Independence tab, under "Bundled through groups" (since Dec. 16, 2026).
// Shown only: not part of any grade. Who gave the campaign the most, from records the site already keeps:
//   - Groups that pass gifts on (research.json "bundled"): the gifts from individuals the group collected and handed over,
//     plus the group's own PAC check, counted as one donor.
//   - PAC checks (the PAC lines, as the PACs-by-kind box reads them, without leadership PACs and politicians' committees).
// A donor's checks are added up. A PAC can give $5,000 for each election, so many PACs tie at the limit: a tie takes one
// place and its names are listed (not picked from, which would be arbitrary). Employers aren't ranked yet (the FEC's
// employer lines haven't been read); the card says so rather than leave them out silently.
// Since Dec. 18, 2026 a three-way switch (the same as the trackers): This election cycle (the campaign's own FEC reports, as
// before), The last 5 years (the 2022, 2024 and 2026 cycles) and Career total (every cycle since 1980), the last two from
// public/donor-periods.json (npm run donors:periods) with the gifts a group passed on from research.json bundled byCycle.
import {pacKindsFor,short$,niceName} from './money-map.js';
export {niceName};

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const full$=n=>'$'+Math.round(n).toLocaleString('en-US');
const num=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
const PLACES=3;
// Lines that aren't donors in their own right: the donation sites ActBlue and WinRed (they only pass individuals' gifts on),
// joint fundraising committees, and a candidate's own "nominee fund" (FEC committees with no ID on file are caught by name).
const SITES=new Set(['C00401224','C00694323']);
const notDonor=(name,t)=>SITES.has(t?.id)||t?.kind==='joint'||/\bnominee\b/i.test(name);

// opts: the same as moneyMap's (bundled, groups, categories, pacNames, pacType) plus conduits: research.json bundled.conduits
// ({key: [committee IDs]}). Returns null when the campaign has no FEC report yet, else
// {receipts, pacTotal, window, pacRead, tiers: [{a, list: [{name, a, kind, parts, id}]}], donors, leadOut}.
export function topDonors(s,opts={}){
  const c=s?.camp;if(!c||c.missing||!(num(c.receipts)>0))return null;
  const {bundled=null,groups={},conduits={},categories={},pacNames=[],pacType=null,period='cycle',periods=null,idName=null}=opts;
  if(period!=='cycle')return periodDonors(s,{bundled,groups,conduits,period,periods,idName});
  const pk=pacKindsFor(s,{categories,pacNames,pacType,skip:notDonor}),donors=[],seen=new Set();
  // A group that passes gifts on: its routed gifts plus its own PAC check, one donor (and its PAC line is not listed again).
  for(const [k,v] of Object.entries(bundled||{})){
    const routed=num(v?.routed),direct=num(v?.direct),a=routed+direct;if(!(a>0))continue;
    const ids=k.startsWith('fec:')?[k.slice(4)]:(conduits[k]||[]);ids.forEach(i=>seen.add(i));
    donors.push({name:groups[k]||k,a,kind:'Group that passes on gifts',group:true,n:num(v?.n),
      parts:[routed>0&&`${full$(routed)} from ${num(v?.n).toLocaleString('en-US')} gifts it passed on`,direct>0&&`${full$(direct)} PAC check`].filter(Boolean).join(' + ')});
  }
  for(const kind of pk.kinds)for(const p of kind.pacs){
    if(p.id&&seen.has(p.id))continue;
    donors.push({name:p.name,a:p.a,kind:kind.label,parts:`${p.n} check${p.n===1?'':'s'}`,id:p.id||null});
  }
  donors.sort((x,y)=>y.a-x.a||x.name.localeCompare(y.name));
  // Places by amount: donors with the same amount share one place.
  const tiers=[];for(const d of donors){const t=tiers.at(-1);if(t&&Math.abs(t.a-d.a)<0.5)t.list.push(d);else tiers.push({a:d.a,list:[d]});}
  return {receipts:num(c.receipts),pacTotal:num(c.pac),window:s.pac?.window||null,pacRead:num(s.pac?.retrieved),pacLines:(s.pac?.rows||[]).length>0,
    tiers:tiers.slice(0,PLACES),donors:donors.length,leadOut:pk.lead};
}

// The last 5 years and the career: every PAC's checks over the period (public/donor-periods.json, already without leadership
// PACs, party and politicians' committees, the donation sites and nominee funds), with each group that passes on gifts counted
// as in the cycle view: the gifts it passed on in those cycles (research.json bundled byCycle) plus its own checks.
// {unread:true} when the member isn't in the file (unknown, not none).
export const FIVE_CYCLES=[2022,2024,2026];
function periodDonors(s,{bundled,groups,conduits,period,periods,idName}){
  const c=s.camp,mine=periods?.people?.[s.id]?.[period];
  const base={receipts:num(c.receipts),pacTotal:num(c.pac),period,pacLines:true,leadOut:0,window:null};
  if(!Array.isArray(mine))return {...base,unread:true,tiers:[],donors:0};
  const cys=period==='five'?FIVE_CYCLES:null,inP=y=>!cys||cys.includes(Number(y));
  const own=new Map(mine.map(([id,name,a,by])=>[id,{name,a,by}])),donors=[],seen=new Set();
  for(const [k,v] of Object.entries(bundled||{})){
    let routed=0,n=0;for(const [y,x] of Object.entries(v?.byCycle||{}))if(inP(y)){routed+=num(x?.routed);n+=num(x?.n);}
    const ids=k.startsWith('fec:')?[k.slice(4)]:(conduits[k]||[]);
    // Its own checks, except a check in a cycle where the same amount was also read as a gift it forwarded (one payment, counted once).
    let direct=0;for(const i of ids){const e=own.get(i);if(!e)continue;
      if(!e.by){direct+=e.a;continue;}
      for(const [y,amt] of Object.entries(e.by))if(!(Math.abs(amt-num(v?.byCycle?.[y]?.routed))<0.5&&num(v?.byCycle?.[y]?.routed)>0))direct+=amt;}
    const a=routed+direct;if(!(a>0))continue;
    ids.forEach(i=>seen.add(i));
    donors.push({name:niceName(groups[k]||k),a,kind:'Group that passes on gifts',group:true,n,
      parts:[routed>0&&`${full$(routed)} from ${n.toLocaleString('en-US')} gift${n===1?'':'s'} it passed on`,direct>0&&`${full$(direct)} PAC checks`].filter(Boolean).join(' + ')});
  }
  for(const [id,{name,a}] of own){if(seen.has(id)||!(a>0))continue;donors.push({name:idName?.(id)||niceName(name),a,kind:'PAC',parts:'PAC checks',id});}
  donors.sort((x,y)=>y.a-x.a||x.name.localeCompare(y.name));
  const tiers=[];for(const d of donors){const t=tiers.at(-1);if(t&&Math.abs(t.a-d.a)<0.5)t.list.push(d);else tiers.push({a:d.a,list:[d]});}
  return {...base,tiers:tiers.slice(0,PLACES),donors:donors.length};
}

// A name that shows a short description of the organization on hover (the same .org tips used elsewhere). No description: plain text.
const tip=(about,name,kind)=>{const a=about?.(name,kind);return a?`<span class="org" data-tip-name="${esc(name)}" data-tip="${esc(`${name}: ${a}`)}">${esc(name)}</span>`:esc(name);};
const row=(t,i,about)=>{
  const one=t.list.length===1,d=t.list[0];
  const name=one?tip(about,d.name,d.group?'group':'pac'):`${t.list.length} PACs tied`;
  const names=t.list.slice(0,3).map(x=>tip(about,x.name,x.group?'group':'pac')).join('; ')+(t.list.length>3?`; and ${t.list.length-3} more`:'');
  const sub=one?`${esc(d.kind)} · ${esc(d.parts)}`:`${full$(t.a)} each: ${names}`;
  return `<li><span class="td-rank">${i+1}</span><span class="td-name"><span class="td-head">${name}</span><span class="td-sub">${sub}</span></span><span class="td-amt num">${full$(t.a)}${one?'':'<small> each</small>'}</span></li>`;
};

// Where individual donors work: their top 3 employers (people who list the company, not company money), from
// public/employer-donors.json (npm run employers:build). A member not in the file hasn't been read: said so, never none.
function employerList(e,asOf,itemized=0,about=null){
  if(!e||!Array.isArray(e.top))return '<p class="ti-from td-wait">Where individual donors work (by employer): not read yet.</p>';
  if(!e.top.length)return '<p class="ti-from td-wait">Where individual donors work (by employer): no employer named on the itemized gifts read.</p>';
  // Places by amount, as for the PACs: employers with the same total share one place, their names listed.
  const tiers=[];for(const x of e.top){const t=tiers.at(-1);if(t&&Math.abs(t.a-x[1])<0.5)t.list.push(x);else tiers.push({a:x[1],list:[x]});}
  const rows=tiers.slice(0,3).map((t,i)=>{const one=t.list.length===1,x=t.list[0];
    const names=t.list.slice(0,3).map(y=>tip(about,y[0],'employer')).join('; ')+(t.list.length>3?`; and ${t.list.length-3} more`:'');
    return `<li><span class="td-rank">${i+1}</span><span class="td-name"><span class="td-head">${one?tip(about,x[0],'employer'):`${t.list.length} employers tied`}</span><span class="td-sub">${one?`People who list it as their employer · ${x[2].toLocaleString('en-US')} gift${x[2]===1?'':'s'}`:`${full$(t.a)} each: ${names}`}</span></span><span class="td-amt num">${full$(t.a)}${one?'':'<small> each</small>'}</span></li>`;}).join('');
  const none=e.total>0&&e.none>0?` ${full$(e.none)} of the ${full$(e.total)} in itemized gifts named no employer (retired, self-employed and the like) and isn't ranked.`:'';
  const part=itemized>0&&e.total/itemized<0.7?`<div class="note"><b>Partly read.</b> Only ${Math.round(e.total/itemized*100)}% of the ${short$(itemized)} the FEC counts as itemized gifts to this campaign was found in the file, so an employer may be missing from this list.</div>`:'';
  return `<h4 class="td-h">Where individual donors work</h4><ol class="td-list">${rows}</ol>${part}<p class="ti-from">Itemized gifts over $200${asOf?` through ${esc(asOf)}`:''}.${none} Their gifts, not company money.</p>`;
}

const PERIODS=[['cycle','This election cycle (2025–26)'],['five','The last 5 years'],['career','Career total']];
const fmtDay=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d||'');return m?`${['Jan.','Feb.','Mar.','Apr.','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'][+m[2]-1]} ${+m[3]}, ${m[1]}`:'';};
// opts.period: 'cycle' (the default), 'five' or 'career'; opts.periods: public/donor-periods.json (the switch shows only with it);
// opts.bundledFrom: the first cycle research.json's passed-on gifts were read from (for the career note).
export function topDonorsCard(s,opts={}){
  const period=opts.periods?(opts.period||'cycle'):'cycle',r=topDonors(s,{...opts,period});if(!r)return '';
  const sw=opts.periods?`<div class="cg-seg td-seg" role="group" aria-label="Time period">${PERIODS.map(([k,l])=>`<button type="button" data-td-period="${k}" aria-pressed="${k===period}">${l}</button>`).join('')}</div>`:'';
  const head=`<header class="st2-ch"><span class="st2-ico" aria-hidden="true">💵</span><div><h3>Top 3 donors</h3><p>Who gave the campaign the most · not part of the grade</p></div></header>${sw}`;
  const open=`<section class="st2-card td-card" id="top-donors" data-td-id="${esc(s.id)}">`;
  if(period!=='cycle')return open+head+periodBody(r,opts,period);
  const list=r.tiers.length?`<ol class="td-list">${r.tiers.map((t,i)=>row(t,i,opts.about)).join('')}</ol>`:'<p class="small muted">No gifts from groups or PACs read yet.</p>';
  const pacNote=r.pacLines?'':'<div class="note"><b>PAC checks not read yet.</b> Only the groups that passed on gifts are ranked until this campaign\'s PAC lines are read. This is a gap in what\'s been read, not a sign there are none.</div>';
  const from=r.window?`From the campaign's FEC reports, ${esc(r.window)}. `:'';
  return `${open}${head}
    <dl class="td-tot"><div><dt>Total raised</dt><dd class="num">${short$(r.receipts)}</dd></div><div><dt>From PACs</dt><dd class="num">${short$(r.pacTotal)}</dd></div></dl>
    ${list}${pacNote}
    ${employerList(opts.employers,opts.employerAsOf,num(s.camp?.itemized),opts.about)}
    <p class="ti-from">${from}A group that passes on gifts shows the gifts it collected from individuals plus its own PAC check.${r.leadOut>0?` Leadership PACs and politicians' committees (${short$(r.leadOut)}) are left out.`:''}</p>
    ${howCounted()}</section>`;
}
// The last 5 years and the career: the ranking, then what's counted and the employers' gap as collapsed notes (light gray).
function periodBody(r,opts,period){
  const name=period==='five'?'the last 5 years':'the career';
  if(r.unread)return `<div class="note"><b>Not read yet.</b> This campaign's PAC checks for ${name} haven't been read. This is a gap in what's been read, not a sign there are none.</div>${howCounted()}</section>`;
  const list=r.tiers.length?`<ol class="td-list">${r.tiers.map((t,i)=>row(t,i,opts.about)).join('')}</ol>`:'<p class="small muted">No gifts from groups or PACs found.</p>';
  const thru=fmtDay(opts.periods?.through),from=period==='five'?'Jan. 1, 2021 (the 2022, 2024 and 2026 cycles)':String(opts.periods?.cycles?.career?.[0]||1980),bf=opts.bundledFrom;
  const counted=`<details class="st2-acc td-acc"><summary>What's counted</summary><div class="td-note">Every PAC's checks to this member's campaigns since ${from}${thru?`, read from the FEC's files through ${esc(thru)}`:''}. A group that passes on gifts shows the gifts it passed on in those cycles (from the FEC's payment records) plus its own checks. Leadership PACs, politicians' committees, ActBlue, WinRed and joint fundraising committees are left out.${period==='career'&&bf?` Passed-on gifts were read from ${bf} on, so a group that mostly passed on gifts before then ranks lower than it should.`:''} The campaign totals and the employer list on the This election cycle tab are that cycle's only.</div></details>`;
  const emp=`<h4 class="td-h">Where individual donors work</h4><details class="st2-acc td-acc"><summary>Not read yet for ${name}</summary><div class="td-note">Employers come from the FEC's itemized-gift files, one per cycle (about 4 GB each), and only this election cycle has been read. Switch to This election cycle to see where donors work. This is a gap in what's been read, not a sign there are none.</div></details>`;
  return `${list}${counted}${emp}<p class="ti-from">A group that passes on gifts shows the gifts it collected from individuals plus its own PAC checks.</p>${howCounted()}</section>`;
}
const howCounted=()=>`<details class="st2-acc td-acc"><summary>How this is counted</summary><ul class="st-src">
      <li><b>One line a donor:</b> all its checks added up. A group that passes on gifts counts the gifts it collected from individuals (the same ones listed under Bundled through groups) plus its own PAC check.</li>
      <li><b>Ties:</b> a PAC can give $5,000 for each election, so many PACs end at the same amount. A tie takes one place and the names are listed, never picked from.</li>
      <li><b>Left out:</b> leadership PACs and politicians' committees, as in PACs by kind; ActBlue and WinRed, joint fundraising committees and a candidate's own nominee fund, which pass money on and aren't donors in their own right. Individual donors aren't ranked.</li>
      <li><b>Where donors work:</b> the employer each person typed on a gift over $200 (the FEC's itemized gifts), cleaned so the same company counts once ("Google LLC" and "Alphabet Inc" are Google). These are people who work there, not company money. "Retired", "self-employed" and blanks are never ranked. A campaign not read yet says so.</li>
      <li><b>The time switch:</b> This election cycle is the campaign's own FEC reports. The last 5 years and Career total add every PAC's checks from the FEC's bulk files for the 2022, 2024 and 2026 cycles, or every cycle since 1980.</li>
      <li>Giving shows who funded the campaign. It doesn't show why, or that money changed a vote. It isn't part of the Big Money Independence grade.</li></ul></details>`;
