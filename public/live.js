import {drawDelay,categoryBars,hoverTips,legend} from './charts.js';
import {LATE_DAYS} from './grades.js';
import {makeOrgs,employerAbout} from './orgs.js';
import {sizeParts,sizeShare} from './donor-sizes.js';
import {rangeText} from './net-worth.js';
import {holdingsLead,officialDisclosureCoverage} from './holdings.js';
import {tradeCoverage} from './six-scores.js';
import {npOf,npLine,npDetails,npChip} from './nonprofits.js';
import {KEY_RECORD,RECORD_STATES,RECORD_CHECKED} from './key-record.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash=n=>n==null?'Not reported':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
const date=v=>v?new Date(/^\d{4}-\d{2}-\d{2}$/.test(v)?v+'T12:00:00Z':v).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'Not yet checked';
const time=v=>v?new Date(v).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Never';
const kindName={campaign:'Campaign totals',pac:'PAC contributions',outside:'Outside spending',legislation:'Sponsored legislation',vote:'Roll-call vote',committee:'Campaign committee', 'senate-index':'Senate vote discovery','house-next':'House vote discovery'};
const kindLabel=j=>kindName[j.kind]||j.label||j.kind;
// Every key in .dev.vars, what it unlocks and where to get it (the README has the same table).
const KEYS=[['FEC_API_KEY','https://api.open.fec.gov/developers/','Campaign totals, donors by employer and by gift size, PAC contributions, outside spending, FEC enforcement records'],
  ['CONGRESS_API_KEY','https://api.congress.gov/sign-up/','Sponsored and cosponsored bills, House roll calls, bill details, CRS reports, committee meetings'],
  ['GOVINFO_API_KEY','https://www.govinfo.gov/api-signup','Floor speeches and hearing transcripts (the Congress.gov key also works)'],
  ['OPENSTATES_API_KEY','https://openstates.org/accounts/signup/','State legislators\' bills, votes and sponsorships'],
  ['LEGISCAN_API_KEY','https://legiscan.com/legiscan','State bills, cross-checked against Open States'],
  ['LDA_API_KEY','https://lda.gov/','Lobbying filings (optional: works without a key at a lower limit)'],
  ['BARGO_API_KEY','https://www.bargo.ai/free-apis/dash','Stock trades (optional: works without a key at a lower limit)'],
  ['EULERPOOL_API_KEY','https://eulerpool.com/developers/register','Stock trades: the newest 500 in Congress, once a day (optional: works without a key at a lower limit)'],
  ['COURTLISTENER_API_TOKEN','https://www.courtlistener.com/help/api/rest/','Court records'],
  ['GOOGLE_API_KEY','https://developers.google.com/fact-check-tools','Fact-checks and YouTube videos'],
  ['NYT_API_KEY','https://developer.nytimes.com/','New York Times articles'],
  ['REGULATIONS_API_KEY','https://open.gsa.gov/api/regulationsgov/','Comments on federal rules (the Congress.gov key also works)'],
  ['SAM_API_KEY','https://open.gsa.gov/api/entity-api','Companies\' federal IDs, for federal contracts'],
  ['SEC_USER_AGENT','https://www.sec.gov/search-filings/edgar-application-programming-interfaces','Your name and email, which SEC EDGAR asks for (not a key)'],
  ['THREADS_ACCESS_TOKEN','https://developers.facebook.com/docs/threads/keyword-search','Threads posts that mention an issue (free; needs Meta\'s approval, and the token lasts 60 days)'],
  ['PULSE_KEY','https://americaspoliticalpulse.com/api','Members\' press releases and newsletters for the Top 3 issues (free account; read by npm run pulse:congress)'],
  ['ANTHROPIC_API_KEY','https://console.anthropic.com/','The promise finder reads new statements by itself every week (optional: without it, a Claude session reads them)']];
// The websites the refresh reads directly (pages, files and feeds posted for people, not an API), in the order Website
// updates lists them. match picks out each one's jobs.
const SITES=[
  {name:'House Clerk',url:'https://clerk.house.gov/',reads:'House roll-call votes and the official committee lists.',note:'House votes from 2023 on come through the Congress.gov API instead when its key is set.',match:j=>j.kind==='house-next'||j.kind==='house-committees'||j.kind==='vote'&&j.id.startsWith('vote:H:')},
  {name:'Senate.gov',url:'https://www.senate.gov/',reads:'Senate roll-call votes and the official committee lists.',note:'When Senate.gov turns scripts away (HTTP 403), Senate roll calls and the list of new votes come from Voteview\'s free files instead, checked against Voteview\'s own yea and nay counts.',match:j=>j.kind==='senate-index'||j.kind==='senate-committees'||j.kind==='vote'&&j.id.startsWith('vote:S:')},
  {name:'House Clerk disclosures',url:'https://disclosures-clerk.house.gov/FinancialDisclosure',reads:'The yearly index of disclosure filings, and each House member\'s trade reports (PDFs).',note:'Reports filed on paper are scanned images, so they\'re listed on the profile to check by hand.',match:j=>j.kind==='house-fd'||j.kind==='trades-house'},
  {name:'Senate eFD',url:'https://efdsearch.senate.gov/',reads:'Each senator\'s trade reports.',note:'The site asks every visitor to agree to its terms first. The refresh agrees at the start of each session.',match:j=>j.kind==='trades-senate'},
  {name:'Members\' official websites',url:null,reads:'The press-release feed on each sitting member\'s own website.',note:'Each feed is found from the website\'s homepage or the address congress-legislators lists.',match:j=>j.kind==='press'}];
const siteOf=j=>SITES.find(x=>x.match(j));
const siteList=s=>`<div class="live-card"><h3>Websites we read</h3><ul class="live-linklist">${SITES.map(x=>{const jobs=s.jobs.filter(j=>j.site&&x.match(j)),ready=jobs.filter(j=>j.status==='ready'&&!j.stale).length,retry=jobs.filter(j=>j.status==='error').length;
  return `<li>${link(x.url,x.name)}<small>${esc(x.reads)}${x.note?' '+esc(x.note):''}</small><small>${jobs.length?`<b>${ready} of ${jobs.length}</b> updated${retry?` · ${retry} retrying`:''}`:'No checks queued yet.'}</small></li>`;}).join('')}</ul>${pts([['Trade reports','By law (the Ethics in Government Act), they can\'t be used for commercial purposes other than news media, for credit ratings, or to raise money.'],['Pace','At most 10 requests to each website per refresh batch.']])}</div>`;
const badge=j=>{const state=j.status==='ready'&&j.stale?'stale':j.status;return `<span class="live-state ${esc(state)}">${esc({ready:'Updated',pending:j.page?'Fetching pages':'Queued',running:'Fetching',blocked:'Setup needed',error:'Retry scheduled',stale:'Needs refresh'}[state]||state)}</span>`;};
const link=(url,label)=>{try{const u=new URL(url);if(u.protocol!=='https:')return esc(label);return `<a href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;}catch{return esc(label);}};
let statusPromise=null,statusTime=0;
async function status(force=false){if(force||!statusPromise||Date.now()-statusTime>15000){statusTime=Date.now();statusPromise=get('/api/status').catch(e=>{statusPromise=null;throw e;});}return statusPromise;}
// Money in short form for a range's ends: $950K, $1.2M.
const short=n=>{const a=Math.abs(n),v=a>=1e6?`$${(a/1e6).toFixed(a>=1e7?0:1)}M`:a>=1e3?`$${Math.round(a/1e3)}K`:`$${Math.round(a)}`;return n<0?'−'+v:v;};
// The net-worth card: the range, how it's figured, and what was read from the report.
function netWorthBody(x){
  const lead=holdingsLead(x);
  const report=`${x.year?`${esc(x.year)} report`:'Annual report'}${x.filed?`, filed ${date(x.filed)}`:''}: ${link(x.url,'open the report')}`;
  if(x.unreadable)return `${pts([['Report',report],['Not read','filed on paper (a scanned image) or not readable as text, so no range is shown; check the report by hand']])}`;
  const row=(a,b,c)=>`<tr><td>${esc(a||'—')}</td><td>${esc(b||'')}</td><td class="r">${esc(c)}</td></tr>`;
  return `<p class="live-stat-line"><strong>${esc(rangeText(x,short))}</strong></p>
    ${pts([['Report',`${report}${x.imported?`; saved from a browser and imported on ${date(x.imported)}, since Senate eFD turns scripts away`:''}`],['Lowest','every asset at the bottom of its range, minus every debt at the top of its'],['Highest','the reverse; "or more" when an asset has no upper limit on the form'],
      ['Read',`${x.nAssets} asset${x.nAssets===1?'':'s'} (${esc(rangeText({low:x.assetsLow,high:x.assetsHigh},short))}) and ${x.nDebts} debt${x.nDebts===1?'':'s'} (${esc(rangeText({low:x.debtsLow,high:x.debtsHigh},short))})${x.unread?`; ${x.unread} with no amount (undetermined) left out`:''}`],
      ['Not on the form','their home and a mortgage on it, unless the home earns income'],['Not graded','shown only; no grade uses it'],
      ...(lead?[['How they hold investments',`${esc(lead.label.toLowerCase())}${lead.status==='blind-trust'&&lead.stocks?`, plus ${lead.stocks} individual stock${lead.stocks===1?'':'s'} or option${lead.stocks===1?'':'s'} outside it`:''}${lead.managed?`; ${lead.managed} managed account${lead.managed===1?'':'s'}, which count as theirs`:''}. Read from this report and not reviewed yet: a qualified blind trust changes the Integrity grade only after review`]]:[])])}
    ${x.assets?.length?`<details><summary>Assets as listed (${x.assets.length})</summary><div class="tablewrap"><table><thead><tr><th>Asset</th><th>Owner</th><th class="r">Value</th></tr></thead><tbody>${x.assets.map(a=>row(a.name,a.owner,a.value)).join('')}</tbody></table></div></details>`:''}
    ${x.debts?.length?`<details><summary>Debts as listed (${x.debts.length})</summary><div class="tablewrap"><table><thead><tr><th>Creditor</th><th>Owner</th><th class="r">Amount</th></tr></thead><tbody>${x.debts.map(d=>row(d.creditor,d.owner,d.amount)).join('')}</tbody></table></div></details>`:''}
    ${netWorthYears(x)}`;
}
// Every year's annual report on file (the history kept with the newest), newest first: its net-worth range, its
// individual stocks and the report. Only with more than one year.
export function netWorthYears(x){
  const years=(x?.history||[]).filter(h=>h.year!=null);
  if(years.length<2)return '';
  const cell=h=>h.unreadable?'not readable (filed on paper)':rangeText(h,short);
  const stocks=h=>h.unreadable?'—':h.stocks?`${rangeText(h.stocks,short)} in ${h.stocks.count}`:'none listed';
  return `<details open><summary>Net worth by year (${years.length} annual reports)</summary><div class="tablewrap"><table><thead><tr><th>Report year</th><th class="r">Net worth</th><th class="r">Individual stocks</th><th>Report</th></tr></thead><tbody>${
    years.map(h=>`<tr><td>${esc(h.year)}</td><td class="r">${esc(cell(h))}</td><td class="r">${esc(stocks(h))}</td><td>${h.url?link(h.url,'open'):''}</td></tr>`).join('')}</tbody></table></div><p class="live-footnote">Each year is that year's form, read the same way; the ranges are wide, so a change is clearest when both ends move.</p></details>`;
}
const profileCache=new Map();
function profileData(id){const c=profileCache.get(id);if(c&&Date.now()-c.t<15000)return c.p;const p=get('/api/profile?id='+encodeURIComponent(id)).catch(e=>{profileCache.delete(id);throw e;});profileCache.set(id,{t:Date.now(),p});return p;}
async function get(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Object.assign(new Error('Saved records are temporarily unavailable.'),{status:r.status});return r.json();}
// One key's track record: a dot, its label, what was found and the sources. A key with no record reads "Not checked yet".
const keyRecord=k=>{const r=KEY_RECORD[k];if(!r)return '<div class="kr-rec"><i class="kr-dot gray" aria-hidden="true"></i><div><b>Not checked yet</b></div></div>';const st=RECORD_STATES[r.state];
  return `<div class="kr-rec"><i class="kr-dot ${st.dot}" aria-hidden="true"></i><div><b>${esc(st.label)}</b><span class="live-meta">${esc(r.found)}${r.sources.length?' '+r.sources.map(([l,u])=>link(u,l+' ↗')).join(' · '):''}</span></div></div>`;};
const setup=s=>{const have=KEYS.filter(([k])=>s.keys[k]).length,needed=KEYS.filter(([k,,what])=>!s.keys[k]&&!/optional/i.test(what)).length;return `<details class="live-card live-setup" ${needed?'open':''}><summary>Connect official data sources (${have} of ${KEYS.length} keys set)</summary>${pts([['No key needed','The Federal Register, Bluesky, the Wayback Machine, GDELT, DOJ releases, FARA, USAspending and ProPublica. The websites on <a href="#websites">Website updates</a> need no key either.'],['More Bluesky accounts','Run <code>npm run social:bluesky</code> to find and confirm them.'],['Free keys','Each key below unlocks only its own sources. Every key that is set is used at the same time.']])}
  <p class="live-footnote">Each key is a private password, even when it's free. <b>Public</b> means a government agency runs the source; <b>Private</b> means a company, nonprofit or university lab does. The track record says whether the provider has faced criticism, with a source for each item. It doesn't say the data is wrong, and court rulings are kept apart from accusations. Checked ${esc(RECORD_CHECKED)}.</p>
  <div class="kr-legend">${Object.values(RECORD_STATES).map(x=>`<span><i class="kr-dot ${x.dot}" aria-hidden="true"></i>${esc(x.label)}</span>`).join('')}</div>
  ${[['public','Public: run by a government agency','The data is what filers and agencies report. The agency doesn\'t confirm that every filing is true.'],['private','Private: run by a company, nonprofit or university lab','Their data comes with each provider\'s terms of use.']].map(([g,head,sub])=>{const rows=KEYS.filter(([k])=>(KEY_RECORD[k]?.group||'private')===g);return `<div class="kr-group"><h4>${head} (${rows.length})</h4><p>${sub}</p><div class="tablewrap"><table class="kr-table"><thead><tr><th>Key in <code>.dev.vars</code></th><th>Unlocks</th><th>Track record</th><th>Set</th></tr></thead><tbody>${rows.map(([k,u,what])=>`<tr><td><code>${esc(k).replace(/_/g,'_<wbr>')}</code><div class="live-meta">${esc(KEY_RECORD[k]?.who||'')}</div><div class="live-meta">${link(u,'Get it')}</div></td><td>${esc(what)}</td><td>${keyRecord(k)}</td><td>${s.keys[k]?'<span class="live-state ready">Set</span>':/optional/i.test(what)?'<span class="live-state">Optional</span>':'<span class="live-state blocked">Not set</span>'}</td></tr>`).join('')}</tbody></table></div></div>`;}).join('')}
  <ol><li>Copy <code>.dev.vars.example</code> to <code>.dev.vars</code> in the project folder and enter each key after its name.</li><li>Restart the local server. Queued sources start updating on their own.</li></ol>${pts([['Keys','Stay on the backend and are never saved in links.'],['Scheduled checks','Need this local server running. Deploying to Cloudflare runs them unattended.']])}</details>`;};
function jobsFor(s,id){return s.jobs.filter(j=>j.subject===id);}
function freshness(s,id,kind,checkedAt){const j=s.jobs.find(j=>j.subject===id&&j.kind===kind);return `<div class="live-meta">${j?badge(j):''} Last successful check: ${time(checkedAt)}${j?.error?` · ${esc(j.error)}`:''}</div>`;}
const stat=(name,value,detail='')=>`<div class="live-stat"><span>${esc(name)}</span><strong>${esc(value)}</strong><span>${esc(detail)}</span></div>`;
const empty=(s,id,kind)=>{const job=s.jobs.find(j=>j.subject===id&&j.kind===kind);return `<div class="live-empty">${esc(job?.error||(job?'Waiting for the first complete refresh.':'No source identifier is configured for this person.'))} ${job?badge(job):''} <a href="${job?.site?'#websites':'#updates'}">View update status</a></div>`;};
function transactions(section,kind){
  const e=section.excluded;
  return `<p class="live-meta">Activity from ${date(section.start)} through ${date(section.through)} · ${section.count.toLocaleString()} included records</p>
  ${kind==='outside'?`<div class="live-stats">${stat('Directly supporting',cash(section.support))}${stat('Directly opposing',cash(section.oppose))}</div><p class="live-footnote">General-election spending naming this candidate. Spending against an opponent is not credited here. <b>Not campaign money:</b> these amounts are separate from campaign receipts.</p>`:`<div class="live-stats">${stat('Itemized PAC receipts',cash(section.total),'FEC Form 3, line 11C')}</div><p class="live-footnote">Itemized receipts only. They are already part of campaign receipts. The reviewed sectors below have their own research dates.</p>`}
  ${e.unknownDate?`<p class="live-warning"><b>Incomplete:</b> ${e.unknownDate} records had no usable date and are left out.</p>`:''}
  <details><summary>Inspect transactions (${Math.min(section.count,section.rowLimit)} shown)</summary><div class="tablewrap"><table><thead><tr><th>Date</th><th>${kind==='pac'?'Contributor':'Spender'}</th>${kind==='outside'?'<th>Position</th>':''}<th>Amount</th><th>Source</th></tr></thead><tbody>${section.rows.map(r=>`<tr><td>${date(r.date)}</td><td>${org(r.name,orgAbout(r.name,kind==='pac'?'pac':'spender')||LIVE_ABOUT[kind])}</td>${kind==='outside'?`<td>${r.direction==='S'?'Supports':'Opposes'}</td>`:''}<td>${cash(r.amount)}</td><td>${link(r.source,'Filing')}</td></tr>`).join('')||'<tr><td colspan="5">No qualifying records in the reporting window.</td></tr>'}</tbody></table></div></details>
  <p class="live-footnote"><b>Left out:</b> ${e.memo} memo entries; ${e.duplicates} repeated transactions; ${e.outOfPeriod} outside the date window${kind==='outside'?`; ${e.otherElection} primary, special, or unspecified election records`:''}. Negative corrections are kept. ${link(section.source,'Explore the FEC records')}</p>`;
}
// ---------- sources added with the overhaul ----------
// An organization's name with its one-line description on hover (public/orgs.js). Refreshed FEC names are matched to the
// reviewed research where they can be; otherwise a general description of what the committee is.
let orgs;
const orgAbout=(name,kind)=>(window.ORGS||(orgs||=window.DATA?makeOrgs(window.DATA):null))?.about(name,kind)||null;
const LIVE_ABOUT={pac:'Political action committee that gave to the campaign. Its FEC page lists who sponsors it.',outside:'Outside group that reported spending on this race to the FEC. It may not coordinate with the campaign.'};
// The groups behind electioneering ads or communication costs, largest first. sides: show for and against.
const spendTable=(x,sides)=>x?.count?`<p class="live-meta"><b>${cash(x.total)}</b> in ${x.count} item${x.count===1?'':'s'} from ${x.groups.length} group${x.groups.length===1?'':'s'}${sides?` · ${cash(x.for)} for them, ${cash(x.against)} against`:''}</p>
  <div class="tablewrap"><table><thead><tr><th>Group</th>${sides?'<th class="r">For</th><th class="r">Against</th>':'<th class="r">Amount</th>'}<th class="r">Items</th><th>Dates</th></tr></thead><tbody>${x.groups.slice(0,20).map(g=>`<tr><td>${link(g.url,g.group)}${g.fewDonors?' <span class="live-warning">lists few donors</span>':''}${npChip(npOf(window.NONPROFITS,{name:g.group}))}</td>${sides?`<td class="r">${cash(g.for)}</td><td class="r">${cash(g.against)}</td>`:`<td class="r">${cash(g.amount)}</td>`}<td class="r">${g.n}</td><td>${date(g.first)}${g.last&&g.last!==g.first?` – ${date(g.last)}`:''}</td></tr>`).join('')}</tbody></table></div>`
  :'<div class="live-empty">None reported to the FEC.</div>';
const LD203={feca:'Campaign gifts',he:'Events in their honor',me:'Meetings and events',ple:'Presidential library',pic:'Inauguration'};
const org=(name,about)=>about?`<span class="org" data-tip="${esc(`${name}: ${about}`)}">${esc(name)}</span>`:esc(name);
const li=(url,label,small)=>`<li>${url?link(url,label):esc(label)}${small?`<small>${small}</small>`:''}</li>`;
const ul=(rows,fn,none)=>rows&&rows.length?`<ul class="live-linklist">${rows.map(fn).join('')}</ul>`:`<div class="live-empty">${esc(none)}</div>`;
// Labeled bullet points: [label, html] pairs, falsy entries skipped.
const pts=items=>{const it=items.filter(Boolean);return it.length?`<ul class="pts small">${it.map(([l,t])=>`<li><b>${l}:</b> ${t}</li>`).join('')}</ul>`:'';};
// A list that goes back years (history to 2016): the newest rows, then each earlier year in its own fold.
function yearly(rows,fn,none,shown=12){
  if(!rows||!rows.length)return `<div class="live-empty">${esc(none)}</div>`;
  const by=new Map();for(const r of rows.slice(shown)){const y=String(r.date||'').slice(0,4)||'Undated';(by.get(y)||by.set(y,[]).get(y)).push(r);}
  return `<ul class="live-linklist">${rows.slice(0,shown).map(fn).join('')}</ul>${[...by].map(([y,l])=>`<details class="live-year"><summary>${esc(y)} (${l.length})</summary><ul class="live-linklist">${l.map(fn).join('')}</ul></details>`).join('')}`;
}
// Every year's count, including records a list leaves out to stay short.
const yearCounts=(by,label='By year')=>by&&Object.keys(by).length>1?`<p class="live-meta">${esc(label)}: ${Object.entries(by).sort((a,b)=>b[0].localeCompare(a[0])).map(([y,n])=>`${esc(y)} (${Number(n).toLocaleString()})`).join(' · ')}</p>`:'';
// "114th Congress (2015–16)"
const ordinal=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th');
const congressName=c=>`${ordinal(Number(c))} Congress (${1787+2*c}–${String(1788+2*c).slice(2)})`;
const congressOf=year=>Math.floor((year-1789)/2)+1;
const byCongress=by=>by&&Object.keys(by).length>1?`<p class="live-meta">By Congress: ${Object.entries(by).sort((a,b)=>b[0]-a[0]).map(([c,n])=>`${ordinal(Number(c))} (${n})`).join(' · ')}</p>`:'';
const billsMeta=(x,what)=>x.since||x.byCongress?`<p class="live-meta">${x.count.toLocaleString()} measures ${what} from the ${esc(congressName(congressOf(x.since||2016)))} on.</p>${byCongress(x.byCongress)}`:`<p class="live-meta">${x.count} measures ${what} in Congress ${x.congress}. Showing the latest ${x.rows.length}.</p>`;
// An alignment issue's name, for the Threads posts found by searching for it.
const issueName=id=>(window.DATA?.issues||[]).find(i=>i.id===id)?.label||id;
// Each part of the saved research with the date it runs through (from the Nov. 18, 2026 audit: one "snapshot" date for
// the whole file read as if outside spending stopped when the hand research did, or the other way round).
const isoDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):d||'';
export function sectionDates(D=window.DATA,reviewedAt=null){
  const out=[];const r=reviewedAt||D?.asof;if(r)out.push(['Reviewed research',r]);
  if(D?.ie?.asof)out.push(['Outside spending filed through',isoDay(D.ie.asof)]);
  if(D?.bundled?.asOf)out.push(['Gifts routed through groups read',isoDay(D.bundled.asOf)]);
  out.push(['Campaign money','through each campaign\'s latest FEC report']);
  return out;
}
const datesText=(D,r)=>sectionDates(D,r).map(([k,v])=>`${k}: ${v}`).join(' · ');
const chips=a=>(a||[]).map(x=>`<span class="live-state">${esc(x)}</span>`).join(' ');
const billName=k=>{const m=/^(\d+)-([a-z]+)-(\d+)$/.exec(k||'');const L={hr:'H.R.',s:'S.',hjres:'H.J.Res.',sjres:'S.J.Res.',hconres:'H.Con.Res.',sconres:'S.Con.Res.',hres:'H.Res.',sres:'S.Res.'};return m?`${L[m[2]]} ${m[3]} (${m[1]}th)`:k;};
const SECTIONS={
  cosponsored:{title:'Cosponsored legislation',body:x=>`${billsMeta(x,'cosponsored')}${yearly(x.rows,r=>li(r.source,r.measure+' · '+r.title,`Introduced ${date(r.date)}${r.latestAction?' · '+esc(r.latestAction):''}`),'No cosponsored measures returned.',15)}`},
  crs:{title:'CRS reports on their bills',merged:true,body:x=>yearly(x,r=>li(r.url,r.title,`${esc(billName(r.bill))} · ${date(r.date)}`),'No Congressional Research Service reports on bills they sponsored or cosponsored.')},
  'official-acts':{title:'Official acts (Federal Register)',body:x=>yearCounts(x.byYear)+yearly(x.rows,r=>li(r.url,r.title,`${esc(r.type||'')}${r.order?' · Executive Order '+esc(r.order):''} · ${date(r.date)}`),'No documents found.',20)},
  stateBills:{title:'State legislative record',merged:true,body:(x,p)=>`<p class="live-footnote"><b>Sources:</b> Open States and LegiScan. A bill found in both shows once. Check the legislature's own record before relying on it.</p>${yearly(x,r=>li(r.url||r.links?.[0],`${r.identifier} · ${r.title||'Untitled'}`,`${esc(r.state)} ${esc(r.session||'')} · ${esc(r.role||'sponsor')}${r.date?' · '+date(r.date):''}${r.votes?.length?` · ${r.votes.length} recorded vote${r.votes.length>1?'s':''}`:''} · ${chips(r.sources)}`),p?.sections?.['state-openstates']?.notCovered||p?.sections?.['state-legiscan']?.notCovered||'No state bills returned.')}`},
  committees:{title:'Committee assignments (official lists)',merged:true,body:x=>{const name=id=>(window.COMMITTEES?.committees?.[id]?.name)||id;return `${freshnessText(x.checkedAt)}${ul(x.rows,r=>li(null,name(r.id)),'No assignments listed.')}${x.added.length||x.removed.length?`<p class="live-warning">Differs from the reviewed list${x.added.length?`: added ${esc(x.added.map(name).join(', '))}`:''}${x.removed.length?`${x.added.length?';':':'} no longer listed ${esc(x.removed.map(name).join(', '))}`:''}. Rebuild with <code>node scripts/build-ids.mjs</code> after review.</p>`:'<p class="live-footnote">Matches the reviewed committee list.</p>'}`;}},
  'crec-day':{title:'Floor speeches (Congressional Record)',body:x=>`${x.count?`<p class="live-meta">${x.count.toLocaleString()} speeches in the Record issues read so far, back to 2016${x.rows.length<x.count?`; the newest ${x.perYear} of each year are listed`:''}.</p>`:''}${yearCounts(x.byYear)}`+yearly(x.rows,r=>li(r.url,r.title,`${date(r.date)} · ${esc({SENATE:'Senate',HOUSE:'House',EXTENSIONS:'Extensions of Remarks'}[r.section]||r.section||'')}`),'No speeches in the Record issues checked so far.',15)},
  hearing:{title:'Hearing transcripts',body:x=>yearCounts(x.byYear)+yearly(x.rows,r=>li(r.url,r.title,`${date(r.date)}${r.committees?.length?' · '+esc(r.committees.join('; ')):''}`),'None found.')},
  meeting:{title:'Committee meetings and testimony',body:x=>yearly(x.rows,r=>`<li>${link(r.url,r.title||'Committee meeting')}<small>${date(r.date)}${r.witnesses?.length?' · Witnesses: '+esc(r.witnesses.map(w=>w.name+(w.organization?` (${w.organization})`:'')).join('; ')):''}${r.documents?.length?' · '+r.documents.slice(0,4).map(d=>link(d.url,d.type||'Document')).join(', '):''}</small></li>`,'No recent meetings of their committees.')},
  votesmart:{title:'Vote Smart positions and ratings',body:x=>`${x.npat?`<p class="live-meta">Political Courage Test: ${x.npat.took==='yes'?'answered':'not answered'} · ${link(x.npat.url,'View on Vote Smart')}</p>`:''}${x.ratings.length?`<div class="tablewrap"><table><thead><tr><th>Group</th><th>Rating</th><th>Year</th></tr></thead><tbody>${x.ratings.slice(0,20).map(r=>`<tr><td>${esc(r.group)}</td><td>${esc(r.rating)}</td><td>${esc(r.timespan)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="live-empty">No interest-group ratings returned.</div>'}<p class="live-footnote">${link(x.url,'All ratings on Vote Smart')}</p>`},
  factcheck:{title:'Fact-checks',body:x=>yearCounts(x.byYear)+yearly(x.rows,r=>li(r.url,r.claim||'Claim',`${esc(r.publisher||'')}${r.rating?' rated it <b>'+esc(r.rating)+'</b>':''} · ${date(r.date)}`),'No published fact-checks found.')},
  youtube:{title:'Videos (YouTube)',body:x=>yearCounts(x.byYear)+yearly(x.rows,r=>li(r.url,r.title,date(r.date)),'No uploads found.')},
  bluesky:{title:'Bluesky posts',body:x=>`${pts([x.accounts?.length&&['Accounts',x.accounts.map(h=>'@'+esc(h)).join(', ')],x.missing?.length&&['No account at',x.missing.map(esc).join(', ')]])}${ul(x.rows,r=>li(r.url,r.text||'Post',`@${esc(r.handle)} · ${date(r.date)}`),x.accounts?.length?'No recent posts.':'No Bluesky account found yet.')}`},
  press:{title:'Press releases',body:x=>`<p class="live-footnote"><b>Source:</b> ${x.feed?link(x.feed,'the office\'s own feed'):'the office\'s own feed'} on its official website. Press releases often carry the same message as the office's posts on X and Facebook.</p>${ul(x.rows,r=>li(r.url,r.title,date(r.date)),'No press releases found.')}`},
  threads:{title:'Threads posts',body:x=>`<p class="live-footnote"><b>Found by:</b> searching the account for each of the site's issues, so only posts that mention one are listed.</p>${ul(x.rows,r=>li(r.url,r.text||'Post',`@${esc(r.user)} · ${(r.issues||[]).map(i=>esc(issueName(i))).join(', ')} · ${date(r.date)}`),'No posts that mention an issue.')}`},
  wayback:{title:'Campaign-site snapshots',body:x=>`<p class="live-meta">${x.count} distinct versions of ${link(x.site,new URL(x.site).host)} since ${date(x.first)}, so a promise can be compared after it is edited or deleted.</p>${yearCounts(x.byYear)}${yearly(x.rows,r=>li(r.url,`Snapshot of ${date(r.date)}`),'No snapshots yet.')}`},
  news:{title:'News coverage',merged:true,body:x=>`<p class="live-footnote"><b>Sources:</b> GDELT and the New York Times. An article found in both shows once. <b>Leads only:</b> for statement checks and ethics cases, not evidence by themselves. GDELT covers the last three months; the New York Times goes back to 2016.</p>${yearly(x,r=>li(r.url,r.title||r.url,`${esc(r.outlet||'')} · ${date(r.date)} · ${chips(r.sources)}`),'No articles found.')}`},
  trades:{title:'Stock trades',merged:true,mount:(host,x,person)=>{const el=host.querySelector('#live-delay');if(el)drawDelay(el,tradeDays(x),LATE_DAYS);hoverTips(host);},
    body:(x,p,person,s)=>{let tradeRow;const f=p.sections['house-fd']?.rows||[],over=overseen(person),by={};for(const t of x)if(t.sector)by[t.sector]=(by[t.sector]||0)+1;
    const cats=Object.entries(by).map(([label,value])=>({label,value,hi:over.includes(label)})).sort((a,b)=>b.value-a.value);
    const unread=p.merged.tradesUnread||[],officialKind=person.chamber==='S'?'trades-senate':'trades-house';
    const official=s.jobs.find(j=>j.subject===person.id&&j.kind===officialKind),coverage=officialDisclosureCoverage(official);
    return `${pts([['Official reports',`Read straight from the member's own trade reports: ${person.chamber==='S'?'the Senate eFD site':'the House Clerk'}, back to 2016. Their dates win.${['trades-senate','trades-house'].some(k=>p.sections[k]?.more)?' Older reports are still being read, 80 at a time.':''}${p.sections['trades-senate']?.imported?` Senate eFD turns scripts away, so these reports were saved from a browser and imported on ${date(p.sections['trades-senate'].imported)}.`:''}`],['Also checked','Bargo, which covers about the last 3 months. A trade found in more than one place shows once.'],['Leads only','A trade counts toward the Integrity grade only after review.']])}
    ${coverage.complete?'':`<p class="live-warning"><b>Official trade coverage incomplete:</b> ${esc(coverage.reason)} No rows from an incomplete import means unknown activity, not no trades. <a href="#updates">View source status</a>.</p>`}
    ${x.length?`<h4>Days from trade to disclosure</h4><div class="cx-plot" id="live-delay"></div>${legend([['var(--crit)','Late or never disclosed'],['var(--cx-other)','On time']])}${cats.length?`<h4>Trades by sector</h4>${categoryBars(cats,{highlightLabel:'Overseen by their committees',otherLabel:'Other sectors'})}`:''}`:''}
    ${x.length?`<div class="tablewrap"><table class="keep"><thead><tr><th>Traded</th><th>Filed</th><th>Company</th><th>Type</th><th>Amount</th><th>Owner</th><th>Sources</th></tr></thead><tbody>${x.slice(0,100).map(tradeRow=t=>`<tr><td>${date(t.traded)}</td><td>${date(t.filed)}${t.filed&&t.traded?`<div class="live-meta">${Math.round((Date.parse(t.filed)-Date.parse(t.traded))/864e5)} days</div>`:''}${t.official?`<div>${link(t.official.url,'Official filing')}</div>`:''}</td><td>${esc(t.ticker||'')} ${esc(t.asset||'')}${t.sector?`<div class="live-meta">${esc(t.sector)}</div>`:''}</td><td>${esc(t.type)}</td><td>${esc(t.amount||'')}</td><td>${esc(t.owner||'')}</td><td>${chips(t.sources)}${(t.review||[]).map(r=>`<div class="live-warning">${esc(r)}</div>`).join('')}</td></tr>`).join('')}</tbody></table></div>${x.length>100?`<details><summary>${x.length-100} older trades</summary><div class="tablewrap"><table class="keep"><thead><tr><th>Traded</th><th>Filed</th><th>Company</th><th>Type</th><th>Amount</th><th>Owner</th><th>Sources</th></tr></thead><tbody>${x.slice(100).map(tradeRow).join('')}</tbody></table></div></details>`:''}`:`<div class="live-empty">${coverage.complete?'No trade rows were found in the latest imported reports.':'Trade activity is unknown until official report imports complete.'}</div>`}
    ${unread.length?`<details open><summary>Reports to check by hand (${unread.length})</summary><p class="live-footnote">Filed on paper (a scanned image) or not readable as text, so their trades aren't listed above.</p><ul class="live-linklist">${unread.map(r=>li(r.url,`Trade report filed ${date(r.filed)}`,esc(r.why))).join('')}</ul></details>`:''}
    ${f.length?`<details><summary>Official House disclosure filings (${f.length})</summary><ul class="live-linklist">${f.map(r=>li(r.url,`${r.ptr?'Periodic transaction report':'Financial disclosure ('+r.type+')'} ${r.id}`,`Filed ${date(r.filed)}`)).join('')}</ul></details>`:''}`;}},
  courts:{title:'Court records (leads)',body:x=>yearly(x.rows,r=>li(r.url,r.title,`${esc(r.kind)} · ${esc(r.court||'')}${r.docket?' · '+esc(r.docket):''} · ${date(r.date)}`),'No court records found.')},
  'fec-legal':{title:'FEC enforcement records (leads)',body:x=>yearly(x.rows,r=>li(r.url,r.title,`${esc(r.kind)}${r.opened?' · opened '+date(r.opened):''}${r.closed?' · closed '+date(r.closed):''}`),'No enforcement records found.')},
  doj:{title:'DOJ press releases (leads)',body:x=>yearly(x.rows,r=>li(r.url,r.title,date(r.date)),'No press releases name them.')},
  donors:{title:'Top donor organizations (by employer)',body:x=>`<p class="live-footnote">Itemized gifts from individuals, grouped by the donor's employer. Donors' names are never shown.${x.notOrgs?` Retired, self-employed and similar entries are left out.`:''}</p>${x.orgs.length?`<div class="tablewrap"><table><thead><tr><th>Organization</th><th>Total</th><th>Contributions</th></tr></thead><tbody>${x.orgs.slice(0,20).map(o=>`<tr><td>${org(o.employer,employerAbout(o.employer))}</td><td>${cash(o.total)}</td><td>${o.count}</td></tr>`).join('')}</tbody></table></div>`:'<div class="live-empty">No employer totals returned.</div>'}
    ${Object.keys(x.cycles||{}).length?`<details><summary>Earlier election cycles, back to 2016</summary><div class="tablewrap"><table><thead><tr><th>Cycle</th><th>Top organizations (employees' itemized gifts)</th></tr></thead><tbody>${Object.entries(x.cycles).sort((a,b)=>b[0]-a[0]).map(([c,l])=>`<tr><td>${esc(c)}</td><td>${l.length?l.slice(0,5).map(o=>`${org(o.employer,employerAbout(o.employer))} ${cash(o.total)}`).join(' · '):'None itemized'}</td></tr>`).join('')}</tbody></table></div></details>`:''}`},
  'donor-sizes':{title:'Individual donors by gift size',body:x=>{const parts=sizeParts(x);
    return `${pts([['Source',`the FEC's totals by gift size for the campaign committee, ${esc(x.cycle-1)}–${esc(x.cycle)} cycle${x.start?`, ${date(x.start)} to ${date(x.end)}`:''}. ${link(x.source,'FEC page')}`],
      ['Gift size','each contribution counts by its own amount, not the donor\'s total for the cycle'],
      ['Gifts reported only as a total',x.unitemized!=null?`${cash(x.unitemized)} from donors who gave $200 or less in all, in the first group`:'not reported'],
      x.notSorted>0&&['Not sorted by size yet',`${cash(x.notSorted)} in itemized gifts from a newly filed report; the FEC sorts them by size within a few days`],
      ['Not graded','shown only; no grade or index uses it']])}
    ${parts.length?`<div class="tablewrap"><table><thead><tr><th>Gift size</th><th class="r">Amount</th><th class="r">Share</th><th class="r">Itemized gifts</th></tr></thead><tbody>${parts.map(p=>`<tr><td><i class="sz-swatch" style="background:var(--${p.key})"></i> ${esc(p.label)}</td><td class="r">${cash(p.total)}</td><td class="r">${sizeShare(p.total,x.total)}</td><td class="r">${p.count?p.count.toLocaleString():'—'}</td></tr>`).join('')}<tr><td><b>Total from individuals</b></td><td class="r"><b>${cash(x.total)}</b></td><td class="r">100%</td><td></td></tr></tbody></table></div>`:'<div class="live-empty">No gifts from individuals reported for this cycle yet.</div>'}`;}},
  'net-worth-house':{title:'Net worth (latest annual disclosure)',body:x=>netWorthBody(x)},
  'net-worth-senate':{title:'Net worth (latest annual disclosure)',body:x=>netWorthBody(x)},
  'campaign-history':{title:'Campaign money by election cycle',body:x=>x.cycles?.length?`<p class="live-footnote">From the FEC's totals for the campaign committee, each two-year cycle back to 2016. PACs: money from other political committees.</p><div class="tablewrap"><table><thead><tr><th>Cycle</th><th class="r">Raised</th><th class="r">From individuals</th><th class="r">From PACs</th><th class="r">Spent</th><th class="r">Cash at end</th></tr></thead><tbody>${x.cycles.map(c=>`<tr><td>${esc(c.cycle)}<div class="live-meta">${date(c.start)}–${date(c.end)}</div></td><td class="r">${cash(c.receipts)}</td><td class="r">${cash(c.individual)}</td><td class="r">${cash(c.pac)}</td><td class="r">${cash(c.disbursements)}</td><td class="r">${cash(c.cash)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="live-empty">No cycles reported for this committee since 2016.</div>'},
  lobbying:{title:'Lobbying by top donor organizations',body:x=>`<p class="live-footnote">Up to 25 filings a year for each organization, back to 2016.</p>${yearCounts(x.byYear,'Filings read by year')}`+yearly(x.rows,r=>li(r.url,`${r.org} · ${r.registrant||'self-filed'}`,`${esc(r.period||'')} ${esc(r.year||'')}${r.amount?' · '+cash(r.amount):''}${r.issues?.length?' · '+esc(r.issues.join(', ')):''}${r.bills?.length?' · Bills: '+esc(r.bills.map(billName).join(', ')):''}`),'No lobbying filings found for their top donor organizations.',20)},
  fara:{title:'Foreign-agent registrations',merged:true,body:x=>ul(x,r=>li(r.url,r.name,`Registration ${esc(r.id)}`),'None of their top donor organizations is registered as a foreign agent.')},
  regulations:{title:'Comments on federal rules by top donors',body:x=>yearly(x.rows,r=>li(r.url,r.title||r.id,`${esc(r.org)} · ${esc(r.agency||'')} · ${date(r.date)}`),'No comments found.')},
  sam:{title:'Company federal IDs (SAM.gov)',body:x=>ul(x.rows,r=>li(null,r.org,r.uei?`UEI ${esc(r.uei)} · ${esc(r.name)}`:`<span class="live-warning">${esc(r.review)}</span>`),'No organizations checked yet.')},
  contracts:{title:'Federal contracts to top donor organizations',body:x=>`<p class="live-meta">${cash(x.total)} in the largest awards found, from fiscal year 2016 on. <b>Context only:</b> not proof of influence.</p>${ul(x.rows.slice(0,20),r=>li(r.url,`${r.org} · ${cash(r.amount)}`,`${esc(r.agency||'')} · ${date(r.date)}${r.description?' · '+esc(r.description):''}`),'No contracts found.')}`},
  // Sources that cover the same thing, joined into one card each (src/merge.mjs). sources: the jobs behind the card, so
  // each one's status shows and a source that hasn't run yet is visible.
  hearings:{title:'Hearings and committee meetings',merged:true,sources:[['meetings','Congress.gov meetings'],['hearing-index','GovInfo transcripts']],
    body:x=>`<p class="live-footnote"><b>Joined:</b> a committee meeting and its transcript show as one hearing. The meeting gives the witnesses, documents and bills; the transcript gives the text and who attended.</p>${yearly(x,r=>{
      const names=r.committeeNames?.length?r.committeeNames:(r.committees||[]).map(c=>window.COMMITTEES?.committees?.[c]?.name).filter(Boolean),w=r.witnesses||[];
      return `<li>${link(r.meeting?.url||r.transcript?.url,r.title||'Hearing')}<small>${date(r.date)}${names.length?' · '+esc([...new Set(names)].join('; ')):''}${w.length?' · Witnesses: '+esc(w.slice(0,4).map(x=>x.name+(x.organization?` (${x.organization})`:'')).join('; '))+(w.length>4?` and ${w.length-4} more`:''):''}${(r.documents||[]).length?' · '+r.documents.slice(0,3).map(d=>link(d.url,d.type||'Document')).join(', '):''} · ${r.transcript?`${link(r.transcript.url,'Transcript')}${r.attended?' (attended)':''}`:'Transcript not published yet'} · ${chips(r.sources)}</small></li>`;},'No hearings of their committees found.',20)}`},
  legal:{title:'Legal leads',merged:true,sources:[['courts','CourtListener'],['fec-legal','FEC enforcement'],['doj','DOJ press releases']],
    body:x=>`<p class="live-footnote"><b>Leads only:</b> a case is scored only after its status is confirmed from an official record. <b>Joined:</b> a docket and an opinion in the same case, and a DOJ release that cites the case's docket number, show as one case.</p>${yearly(x,r=>`<li>${esc(r.title||'Record')}<small>${esc(r.kinds.join(' · '))}${r.court?' · '+esc(r.court):''}${r.docket?' · '+esc(r.docket):''}${r.opened?' · opened '+date(r.opened):''}${r.closed?' · closed '+date(r.closed):''} · ${date(r.date)} · ${chips(r.sources)}</small><small>${r.links.map(l=>link(l.url,`${l.label}${l.date?', '+date(l.date):''}`)).join(' · ')}</small></li>`,'No court records, FEC enforcement records or DOJ press releases name them.',25)}`},
  statements:{title:'Statements across channels',merged:true,sources:[['press','Press releases'],['bluesky','Bluesky'],['threads','Threads'],['youtube','YouTube']],
    body:x=>`${pts([['Joined','The same message posted in more than one place shows once: a post that links to the press release, or repeats most of its words within 3 days. The press release leads.'],
      x.feed&&['Press releases',`from ${link(x.feed,"the office's own feed")} on its official website`],x.accounts?.length&&['Bluesky',x.accounts.map(h=>'@'+esc(h)).join(', ')],x.missing?.length&&['No Bluesky account at',x.missing.map(esc).join(', ')],
      ['Threads','found by searching the account for each of the site\'s issues, so only posts that mention one are listed']])}${yearly(x.rows,r=>`<li>${link(r.url,r.text||'Statement')}<small>${esc(r.source)} · ${date(r.date)}${r.also.length?' · Also on '+r.also.map(a=>link(a.url,a.source)).join(', '):''}${r.issues?.length?' · '+chips(r.issues.map(issueName)):''}</small></li>`,'No statements found.',30)}`},
  donorOrgs:{title:'Top donor organizations across sources',merged:true,sources:[['donors','FEC donors'],['lobbying','LDA.gov'],['fara','FARA'],['regulations','Regulations.gov'],['sam','SAM.gov'],['contracts','USAspending']],
    body:(x,p,person)=>{const nc='<span class="muted">Not checked yet</span>',none='—',n=(v,one,many)=>`${v} ${v===1?one:many}`;
      return `<p class="live-footnote">The ${x.rows.length} organizations whose employees gave the most (itemized gifts grouped by employer; donors' names are never shown), with what each other source found for the same organization. <b>Context only:</b> not proof of influence.</p>
      <div class="tablewrap"><table class="keep"><thead><tr><th>Organization</th><th class="r">Employees gave</th><th>Lobbying</th><th>Foreign agent</th><th>Rule comments</th><th>Federal contracts</th></tr></thead><tbody>${x.rows.map(r=>`<tr><td>${org(r.org,employerAbout(r.org))}</td><td class="r">${cash(r.given)}</td>
        <td>${!x.checked.lobbying?nc:r.lobbying.n?`${link(r.lobbying.url,n(r.lobbying.n,'filing','filings'))}${r.lobbying.amount?` · ${cash(r.lobbying.amount)}`:''}${r.lobbying.issues.length?`<div class="live-meta">${esc(r.lobbying.issues.join(', '))}</div>`:''}`:none}</td>
        <td>${!x.checked.fara?nc:r.fara.length?r.fara.map(f=>link(f.url,'Registration '+f.id)).join(', '):none}</td>
        <td>${!x.checked.regulations?nc:r.comments.n?`${link(r.comments.latest?.url,n(r.comments.n,'comment','comments'))}`:none}</td>
        <td>${!x.checked.sam?nc:r.samReview?`<span class="live-warning">${esc(r.samReview)}</span>`:!r.uei?none:!x.checked.contracts?nc:r.contracts.n?`${link(r.contracts.top?.url,cash(r.contracts.total))} in ${n(r.contracts.n,'award','awards')}`:'None found'}</td></tr>`).join('')}</tbody></table></div>
      ${['lobbying','regulations','sam','contracts'].filter(k=>p.sections[k]).map(k=>`<details><summary>${esc(SECTIONS[k].title)}</summary>${SECTIONS[k].body(p.sections[k],p,person)}</details>`).join('')}${p.merged?.fara?.length?`<details><summary>${esc(SECTIONS.fara.title)}</summary>${SECTIONS.fara.body(p.merged.fara)}</details>`:''}`;}},
  // Ads that named them near an election (FEC electioneering communications) and corporations' and unions' messages to
  // their own members about them (FEC communication costs): by group, shown only.
  electioneering:{title:'Ads that named them near an election',body:x=>`${pts([['What these are','TV, radio and cable ads that name them within 30 days of a primary or 60 days of a general election, paid for by a group that isn\'t a political committee (FEC electioneering communications). They needn\'t say "vote for", so they aren\'t counted as outside spending for or against them.'],
      ['Their donors','A group that files these reports names only the donors who gave for the ads, so most of its money\'s sources aren\'t public.'],['Not graded','shown only']])}${spendTable(x,false)}`},
  'communication-costs':{title:'Corporations and unions telling their members how to vote',body:x=>`${pts([['What these are','what a corporation or union spent telling its own members, executives or shareholders to vote for or against them, reported to the FEC once it passes $2,000 an election (communication costs).'],
      ['Not graded','shown only']])}${spendTable(x,true)}`},
  // Lobbyists' and lobbying organizations' gifts that name them as the one honored (LDA.gov LD-203). Lobbyists are people,
  // so their gifts are only added up; an organization's own gifts name it.
  'lobbyist-gifts':{title:'Lobbyists\' political gifts to them',body:x=>{
    const types=Object.entries(x.types||{}).map(([k,v])=>`${esc(LD203[k]||k)} ${cash(v)}`).join(' · ');
    return `${pts([['What these are','gifts that lobbyists and lobbying organizations report twice a year (LDA.gov, LD-203) naming them as the one honored: gifts to their campaign or leadership PAC, and events held in their honor. The current cycle\'s two years.'],
      ['Lobbyists','added up, never named.'],x.capped?.length&&['Partly read',`${x.capped.join(', ')}: more reports name them than were read`],['Not graded','shown only']])}
    ${x.total?`<p class="live-meta"><b>${cash(x.total)}</b> in all${types?` · ${types}`:''}</p>
      <p class="live-meta">From ${x.lobbyists.people} lobbyist${x.lobbyists.people===1?'':'s'}: ${cash(x.lobbyists.amount)} in ${x.lobbyists.gifts} gift${x.lobbyists.gifts===1?'':'s'}.</p>
      ${x.organizations.length?`<div class="tablewrap"><table><thead><tr><th>Lobbying organization (its own gifts)</th><th class="r">Amount</th><th class="r">Gifts</th></tr></thead><tbody>${x.organizations.slice(0,15).map(o=>`<tr><td>${link(o.url,o.name)}</td><td class="r">${cash(o.amount)}</td><td class="r">${o.n}</td></tr>`).join('')}</tbody></table></div>`:''}`
      :'<div class="live-empty">No lobbyist gift names them in the reports read.</div>'}`;}},
  'outside-groups':{title:'Groups behind outside spending',body:x=>ul(x.rows,r=>r.ein?(o=>o?`<li>${link(r.url,r.name)}<small>${npLine(o,{lead:'Its'})}</small><details class="np-more"><summary class="small">Its tax return: political groups it paid, grants it made, grants it got</summary>${npDetails(o)}</details></li>`:li(r.url,r.name,`Nonprofit (501(c)(${esc(r.subsection??'?')})) · ${r.filings.map(f=>`${esc(f.year)}: revenue ${cash(f.revenue)}`).join('; ')}`))(npOf(window.NONPROFITS,{ein:r.ein})):li(r.irs527,r.group,esc(r.review)+' · search the IRS 527 filings'),'No outside spenders checked yet.')},
};
// Days from trade to disclosure, and late, for trades not reviewed yet (the same 45-day rule as the grade).
const tradeDays=x=>x.map(t=>{const days=t.filed&&t.traded?Math.round((Date.parse(t.filed)-Date.parse(t.traded))/864e5):null;return {...t,company:t.asset||t.ticker,days,missing:!t.filed,late:!t.filed||days>LATE_DAYS};});
const overseen=person=>{const C=window.COMMITTEES||{committees:{},people:{}},S=window.COMMITTEE_SECTORS||{};return [...new Set((C.people[person.id]||[]).flatMap(c=>(S[C.committees[c.id]?.parent||c.id]||{}).sectors||[]))];};
const freshnessText=at=>`<div class="live-meta">Last successful check: ${time(at)}</div>`;
// For a joined card: each source behind it, with its status, so it's clear which have reported and which haven't yet.
const sourcesLine=(s,person,list)=>`<div class="live-meta"><b>Sources:</b> ${list.map(([kind,label])=>{const j=s.jobs.find(j=>j.kind===kind&&(j.subject===person.id||!j.person));return `${esc(label)} ${j?badge(j):'<span class="live-state">Not covered</span>'}`;}).join(' · ')}</div>`;
function sourceCard(p,s,person,key){
  const def=SECTIONS[key];if(!def)return '';
  const data=def.merged?p.merged?.[key]:p.sections[key];
  // Sources that check everyone at once (the Record, hearings, meetings) report status on their discovery job.
  const jobKind={stateBills:'state-openstates',trades:person.chamber==='S'?'trades-senate':'trades-house',news:'news-gdelt',committees:person.chamber==='S'?'senate-committees':'house-committees','crec-day':'crec-index',hearing:'hearing-index',meeting:'meetings',hearings:'meetings',legal:'courts',statements:'press',donorOrgs:'donors'}[key]||key;
  const job=s.jobs.find(j=>j.kind===jobKind&&(j.subject===person.id||!j.person));
  const has=def.merged?(Array.isArray(data)?true:!!data):!!data;
  const why=job?.error||(!job?'This source does not cover this person.':!job.person&&job.last_success?`No records for ${person.name} in the latest check.`:'Waiting for the first complete refresh.');
  const status=def.sources?sourcesLine(s,person,def.sources):'';
  const body=has?status+(def.merged?'':freshness(s,person.id,key,data.checkedAt))+def.body(data,p,person,s):`${status}<div class="live-empty">${esc(why)} ${job?badge(job):''} <a href="${job?.site?'#websites':'#updates'}">View update status</a></div>`;
  return `<div class="live-card"><h3>${esc(def.title)}</h3>${body}</div>`;
}
export const RecordLive={
  // One refreshed record for a person (null if it hasn't been fetched yet). Throws when the update service is offline.
  async section(id,key){const p=await profileData(id);return p?.sections?.[key]||null;},
  // The person's net-worth record, from whichever chamber's reports cover them.
  async netWorth(id){const p=await profileData(id);return p?.sections?.['net-worth-house']||p?.sections?.['net-worth-senate']||null;},
  async netWorthStatus(id){const s=await status();return s.jobs.find(j=>j.subject===id&&/^net-worth-/.test(j.kind))||null;},
  // What the official disclosure reports read so far say, for the Big Money Independence and Ethics Record grades: the latest annual
  // report (assets), the gift sizes, and the trades (merged, with each company's industry) with whether the trade reports
  // were read completely. null when the update service is offline.
  async disclosure(id,chamber){
    let p,st;try{[p,st]=await Promise.all([profileData(id),status()]);}catch{return null;}
    const kind=chamber==='S'?'trades-senate':'trades-house',sec=p?.sections?.[kind]||null,job=st?.jobs?.find(j=>j.subject===id&&j.kind===kind)||null;
    const {why,asOf,readable,readWhy,paperFiled}=tradeCoverage(sec,job,p?.merged?.tradesUnread||[]);
    const official=(p?.merged?.trades||[]).filter(t=>t.official);
    const part=k=>p?.sections?.[k]||null;
    return {netWorth:p?.sections?.['net-worth-house']||p?.sections?.['net-worth-senate']||null,sizes:p?.sections?.['donor-sizes']||null,
      money:{history:part('campaign-history'),pacs:part('pac-history'),efile:part('pac-efile'),states:part('donor-states'),jfc:part('joint-fundraising'),industry:part('industry-gifts')},
      trades:{rows:official,covered:!why,why,asOf,readable,readWhy,paperFiled,checkedAt:sec?.checkedAt||null}};
  },
  async netWorthStatus(id){const s=await status();return s.jobs.find(j=>j.subject===id&&/^net-worth-/.test(j.kind))||null;},
  async standalone(host,id){
    host.innerHTML='<section class="section"><p>Loading candidate…</p></section>';
    try{const p=await get('/api/profile?id='+encodeURIComponent(id));if(!location.hash.startsWith('#'+id))return;host.innerHTML=`<div class="live-head"><h1>${esc(p.person.name)}</h1><a href="#home">Back to people</a></div><section class="section" id="live-person"></section>`;await this.profile(p.person,host.querySelector('#live-person'));}catch{host.innerHTML='<section class="section"><h1>Profile unavailable</h1><a href="#updates">Return to updates</a></section>';}
  },
  async banner(){
    const element=document.querySelector('#refresh-banner');if(!element)return;
    try{const s=await status();
      element.innerHTML=`<span>${esc(datesText(window.DATA,s.reviewedAt))}. Official records refresh separately.</span><a href="#updates">Source status &amp; coverage</a>`;
      const pane=document.querySelector('#pane'),hash=location.hash;
      if(pane&&!pane.dataset.basic&&!document.querySelector('.profile-coverage')&&/^#[a-zA-Z0-9]+(-[a-z]+)?$/.test(hash)&&!pane.querySelector('.snapshot-note')){pane.insertAdjacentHTML('afterbegin',`<div class="snapshot-note">${esc(datesText(window.DATA,s.reviewedAt))}. Figures below keep their original reporting dates.${pane.querySelector('#live-records')?' <a href="#live-records" data-latest>See latest official records</a>.':''}</div>`);
        pane.querySelector('[data-latest]')?.addEventListener('click',e=>{e.preventDefault();const t=pane.querySelector('#live-records');if(!t)return;for(let d=t.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;t.scrollIntoView({behavior:'smooth',block:'start'});});
        const own=pane.querySelector('#live-records'),a=pane.querySelector('.snapshot-note a');if(own&&a)a.addEventListener('click',e=>{e.preventDefault();own.scrollIntoView({behavior:'smooth',block:'start'});});}
    }catch{element.innerHTML='Saved research is available. The update service is offline.';}
  },
  // API updates (#updates) and Website updates (#websites): the same page, for the jobs that read an API and for the jobs
  // that read a website directly.
  dashboard(host){return this.updates(host,false);},
  sites(host){return this.updates(host,true);},
  async updates(host,sites){
    const hash=sites?'#websites':'#updates',title=sites?'Website updates':'API updates';
    host.innerHTML=`<section class="section"><h1>${title}</h1><p>Loading refresh history…</p></section>`;
    try{const s=await status(true);if(!host.isConnected||location.hash!==hash)return;
      const jobs=s.jobs.filter(j=>!!j.site===sites),siteIds=new Set(s.jobs.filter(j=>j.site).map(j=>j.id));
      const history=s.history.filter(r=>siteIds.has(r.job_id)===sites);
      const count=st=>jobs.filter(j=>st==='ready'?j.status==='ready'&&!j.stale:j.status===st).length;
      host.innerHTML=`<div class="live-head"><div><div class="live-label">Official records</div><h1>${title}</h1><p>${sites?'Official websites read directly: the pages, files and feeds they post for the public. None needs a key.':'Sources read through their APIs.'} Each source publishes after a complete, validated check. If a check fails, its previous records stay available.</p></div><button class="live-btn" id="check-updates">${s.local?'Run next refresh batch':'Reload status'}</button></div>
      <div class="live-stats">${sites?stat('Websites',SITES.length)+stat('Sources updated',count('ready'))+stat('Queued',count('pending'))+stat('Retrying',count('error')):stat('Sources updated',count('ready'))+stat('Awaiting API keys',count('blocked'))+stat('Retrying',count('error'))+stat('Research reviewed',s.reviewedAt)}</div>
      <p class="live-footnote">${s.local?'The local server checks the queue every minute. Each source is due daily. Large sources may take several batches. Updates pause when the server stops.':'The scheduler checks the queue every five minutes. Each source is due daily.'} ${sites?'Sources read through an API are on <a href="#updates">API updates</a>.':'Websites read directly are on <a href="#websites">Website updates</a>.'}</p>
      ${sites?siteList(s):s.local?setup(s):''}<div id="refresh-result" role="status"></div>
      <div class="live-filter"><input id="job-search" type="search" placeholder="Find a candidate or source" aria-label="Find a candidate or source"><select id="job-filter" aria-label="Filter update status"><option value="all">All sources</option><option value="ready">Updated</option>${sites?'':'<option value="blocked">Setup needed</option>'}<option value="error">Retry scheduled</option><option value="pending">Queued</option></select></div>
      <div class="tablewrap"><table><thead><tr><th>Source</th><th>Person / record</th><th>Status</th><th>Last checked</th><th>Records through</th></tr></thead><tbody id="jobs-body"></tbody></table></div>
      <div class="live-card"><h3>Recent refresh history</h3><div class="live-log">${history.map(r=>`<p><b>${esc(r.job_id)}</b> · ${time(r.at)}<br>${esc(r.message)}${r.status==='success'?` · ${r.row_count} records`:''}</p>`).join('')||'<p>No refreshes have completed yet.</p>'}</div></div>
      <div class="live-card"><h3>What refreshes automatically</h3>${pts([['Money','Campaign totals, donors by gift size, PAC contributions, outside spending and the nonprofits behind it, donors grouped by employer and by month, lobbying and foreign-agent filings, comments on federal rules, companies\' federal IDs and contracts.'],['Record','Sponsored and cosponsored bills, bill details and CRS reports, roll calls, official acts, state legislative records (Open States and LegiScan), and official committee lists.'],['Statements','Floor speeches, hearings, committee meetings and testimony, members\' press releases, Vote Smart positions and ratings, fact-checks, YouTube, Bluesky, Threads, campaign-site snapshots, and news (GDELT and the New York Times).'],['Ethics leads','Net worth from each member\'s latest annual disclosure, as a range; stock trades from the members\' own reports (House Clerk and Senate eFD), cross-checked with Bargo; court records, FEC enforcement records and DOJ press releases.']])}<h3 style="margin-top:12px">What it never changes</h3>${pts([['Grades, by themselves','New records are listed for review. A grade changes only after the reviewed research is updated and the monthly scores are recalculated.'],['Reviewed research','Voteview scores, race ratings, biographies, ethics cases and statement checks.'],['Check dates','When a source was retrieved, not when the event happened.']])}</div>`;
      const renderRows=()=>{const q=host.querySelector('#job-search').value.toLowerCase(),filter=host.querySelector('#job-filter').value;host.querySelector('#jobs-body').innerHTML=jobs.filter(j=>(filter==='all'||j.status===filter)&&`${j.name} ${kindLabel(j)} ${j.id} ${sites?siteOf(j)?.name||'':''}`.toLowerCase().includes(q)).map(j=>`<tr><td>${esc(kindLabel(j))}${sites&&siteOf(j)?`<div class="live-meta">${esc(siteOf(j).name)}</div>`:''}</td><td>${!j.person?esc(j.name):`<a href="#${esc(j.subject)}-${j.kind==='legislation'?'bills':j.tab==='ethics'?'ethics':j.tab==='promises'?'promises':j.tab==='match'?'match':'latest'}">${esc(j.name)}</a>`}</td><td>${badge(j)}${j.error?`<div class="live-meta">${esc(j.error)}</div>`:''}</td><td>${time(j.last_success)}</td><td>${j.checked_through?date(j.checked_through):'—'}</td></tr>`).join('')||'<tr><td colspan="5">No matching sources.</td></tr>';};
      renderRows();host.querySelector('#job-search').addEventListener('input',renderRows);host.querySelector('#job-filter').addEventListener('change',renderRows);
      host.querySelector('#check-updates').onclick=async e=>{e.target.disabled=true;e.target.textContent='Checking…';try{if(s.local){const r=await fetch('/api/refresh',{method:'POST',headers:{'X-Requested-With':'PublicLedger'}});if(!r.ok)throw new Error('Refresh could not start.');}if(location.hash===hash)await this.updates(host,sites);await this.banner();}catch{host.querySelector('#refresh-result').textContent='The update service is unavailable. Saved records are unchanged.';e.target.disabled=false;e.target.textContent='Try again';}};
    }catch{host.innerHTML=`<section class="section"><h1>${title}</h1><p>The update service is offline. Restart the local server to resume checks.</p><a href="#home">Return to saved research</a></section>`;}
  },
  // parts limits it to some sections (campaign, pac, outside, legislation, votes), for a profile tab that shows only those.
  // intro replaces the line under the heading (a basic profile has no reviewed research above it).
  async profile(person,host,parts,{intro}={}){
    if(!host)return;
    const want=k=>!parts||parts.includes(k);
    host.innerHTML='<p>Loading latest official records…</p>';
    try{const [p,s]=await Promise.all([profileData(person.id),status()]);if(!host.isConnected)return;
      if(parts)parts=parts.flatMap(k=>k!=='netWorth'?[k]:s.jobs.filter(j=>j.subject===person.id&&/^net-worth-/.test(j.kind)).map(j=>j.kind).slice(0,1));
      const {campaign,pac,outside,legislation}=p.sections;
      host.innerHTML=`${parts?`<h2>Latest official records</h2><p class="live-meta">${esc(intro||'These update on their own from official sources, separately from the reviewed research above.')}`:'<div class="live-label">Latest official records</div><h2>Recorded activity</h2><p class="live-meta">These records update independently of the reviewed profile.'} <a href="#updates">Check all sources and refresh history</a>.</p>
      ${want('campaign')?`<div class="live-card"><h3>Campaign finances</h3>${campaign?`${freshness(s,person.id,'campaign',campaign.checkedAt)}<p class="live-meta">Report covers ${date(campaign.start)}–${date(campaign.end)} · ${link(campaign.source,'FEC committee summary')}</p><div class="live-stats">${stat('Campaign receipts',cash(campaign.receipts))}${stat('Cash on hand',cash(campaign.cash))}${stat('Disbursements',cash(campaign.disbursements))}${stat('Debts',cash(campaign.debts))}</div>`:empty(s,person.id,'campaign')}</div>`:''}
      ${want('pac')?`<div class="live-card"><h3>PAC contributions</h3>${pac?freshness(s,person.id,'pac',pac.checkedAt)+transactions(pac,'pac'):empty(s,person.id,'pac')}</div>`:''}
      ${want('outside')?`<div class="live-card"><h3>Outside spending</h3>${outside?freshness(s,person.id,'outside',outside.checkedAt)+transactions(outside,'outside'):empty(s,person.id,'outside')}</div>`:''}
      ${person.bioguide&&want('legislation')?`<div class="live-card"><h3>Sponsored legislation</h3>${legislation?`${freshness(s,person.id,'legislation',legislation.checkedAt)}${billsMeta(legislation,'sponsored')}${yearly(legislation.rows,r=>li(r.source,r.measure+' · '+r.title,`Introduced ${date(r.date)}${r.latestAction?' · '+esc(r.latestAction):''}`),'No sponsored measures returned.',15)}`:empty(s,person.id,'legislation')}</div>`:''}
      ${(parts||[]).filter(k=>SECTIONS[k]).map(k=>sourceCard(p,s,person,k)).join('')}
      ${want('votes')?`<div class="live-card"><h3>Roll-call votes</h3><p class="live-footnote">${esc(p.voteScope)} A missing record doesn't mean they voted or were absent.</p>${p.votes.length?`<ul class="live-linklist">${p.votes.map(v=>`<li><span class="live-state">${esc(v.position)}</span> ${link(v.source,v.title)}<small>${date(v.date)} · ${v.chamber==='S'?'Senate':'House'} roll ${v.number} · ${esc(v.result)}${v.via?` · from ${v.voteview?link(v.voteview,v.via):esc(v.via)}`:''} · checked ${time(v.checkedAt)}</small></li>`).join('')}</ul>`:'<div class="live-empty">No matching official roll calls have completed a refresh yet.</div>'}</div>`:''}`;
      for(const k of parts||[]){const d=SECTIONS[k];if(d?.mount){const x=d.merged?p.merged?.[k]:p.sections[k];if(x)d.mount(host,x,person);}}
      hoverTips(host);
    }catch(e){if(!host.isConnected)return;
      // Someone the refresh doesn't read (a member-elect who didn't serve in a state legislature, until they take office).
      host.innerHTML=e?.status===404?'<div class="live-empty">The refresh doesn\'t read official records for this profile yet. It starts once they take office and the new House is read.</div>':'<div class="live-empty">Latest official records are temporarily unavailable. The reviewed research on this profile is unaffected.</div>';}
  }
};
