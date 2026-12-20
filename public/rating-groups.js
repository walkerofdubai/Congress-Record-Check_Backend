// The Rating Groups page (#rating-groups, a tab beside Trackers; mockup approved Dec. 19, 2026): every interest group whose
// scorecard the site follows (public/group-ratings.json), in columns by lean (Liberal, Nonpartisan, Conservative) and rows by
// the issue the group rates. Shown only: no grade uses it. Unknown is not none: a group whose scorecard hasn't been read
// shows as "not read yet", never as a group with a clean or empty record.
// ratingGroupsModel and ratingGroupsHTML are pure so the tests can run them; renderRatingGroups mounts the page.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const LEANS=[['liberal','Liberal'],['none','Nonpartisan'],['conservative','Conservative']];
export const ISSUE_ORDER=['Overall','Taxes & spending','Labor','Guns','Abortion','Environment','Civil rights','Immigration','Seniors','Family & religion','Money in politics','Animal welfare','Crypto & tech','Israel, Palestine & Iran','Policing','Marijuana','Bipartisanship','Foreign policy'];
// Three short summaries of each rated group's public policy priorities.
export const RATING_STANCES={
  heritage:['Lowering Taxes','Reducing Federal Spending','Deregulating Business'],
  clubforgrowth:['Deregulating Markets','Lowering Taxes','Lowering Spending'],
  afp:['Lowering Taxes','Cutting Red Tape','Limiting Government Spending'],
  nrlc:['Protecting Unborn Life','Restricting Abortion','Opposing Abortion Funding'],
  nfib:['Lowering Business Taxes','Reducing Regulations','Affordable Health Coverage'],
  aflcio:['Strengthening Worker Rights','Raising Wages','Safer Workplaces'],
  nea:['Funding Public Schools','Supporting Educators','Opposing School Vouchers'],
  ppaction:['Protecting Abortion Rights','Expanding Reproductive Health','Protecting Contraception Access'],
  hrc:['LGBTQ+ Equality','Protecting Trans Rights','Ending Discrimination'],
  sba:['Protecting Unborn Life','Restricting Abortion','Defunding Abortion Providers'],
  lcv:['Climate Action','Clean Energy','Wildlife Conservation'],
  centeraction:['Protecting Clean Air','Conserving Wildlife','Defending Public Lands'],
  rfa:['Protecting Abortion Rights','Expanding Contraception Access','Paid Family Leave'],
  goa:['Expanding Gun Rights','Opposing Gun Control','Defending the Second Amendment'],
  numbersusa:['Lower Immigration Levels','Stronger Border Enforcement','Mandatory E-Verify'],
  ara:['Expanding Social Security','Strengthening Medicare','Lowering Drug Costs'],
  nssf:['Protecting Gun Rights','Defending Firearm Commerce','Promoting Hunting Access'],
  sfla:['Protecting Unborn Life','Restricting Abortion','Defunding Abortion Providers'],
  aea:['Expanding Fossil Fuels','Deregulating Energy Markets','Opposing Climate Rules'],
  cwa:['Strengthening Worker Rights','Raising Wages','Protecting Communications Jobs'],
  ntu:['Lowering Taxes','Reducing Government Spending','Reducing Regulation'],
  ccagw:['Cutting Federal Spending','Reducing Government Waste','Limiting Government Growth'],
  network:['Supporting Low-Income Families','Expanding Health Care','Protecting Social Programs'],
  civilrights:['Protecting Voting Rights','Advancing Civil Rights','Reforming Criminal Justice'],
  defendthevote:['Protecting Voting Rights','Securing Fair Elections','Ending Dark Money'],
  cpac:['Free Market Policies','Limited Government','Secure Borders'],
  jbs:['Limiting Federal Power','Upholding the Constitution','Protecting National Sovereignty'],
  ila:['Limiting Federal Power','Reducing Government Spending','Reducing Regulation'],
  rlc:['Limited Government','Protecting Individual Liberty','Reducing Government Spending'],
  progressivepunch:['Progressive Vote Alignment','Broad Issue Coverage','Congressional Vote Tracking'],
  ada:['Protecting Voting Rights','Funding Public Education','Progressive Tax Reform'],
  frc:['Protecting Religious Liberty','Supporting Traditional Families','Opposing Abortion'],
  mfaaction:['Defending Parental Rights','Expanding School Choice','Supporting Medical Freedom'],
  ncpssm:['Protecting Social Security','Strengthening Medicare','Opposing Benefit Cuts'],
  ecu:['Ending Dark Money','Disclosing Political Donors','Protecting Voting Rights'],
  humane:['Ending Animal Cruelty','Protecting Farm Animals','Defending Wildlife'],
  standwithcrypto:['Clear Crypto Rules','Protecting Digital Assets','Supporting Crypto Innovation'],
  c4ip:['Protecting Patent Rights','Strengthening IP Protections','Advancing Innovation'],
  ajp:['Protecting Palestinian Rights','Expanding Humanitarian Access','Restricting Arms Transfers'],
  imeu:['Amplifying Palestinian Voices','Accurate Palestine Coverage','Equal Human Rights'],
  niac:['Preventing War With Iran','Diplomacy Over Sanctions','Protecting Iranian Americans'],
  lugar:['Bipartisan Cooperation','Cross-Party Collaboration','Legislative Problem Solving'],
  monroesociety:['Securing the Border','Avoiding Entangling Wars','Protecting American Industry'],
  afa:['Christian Nationalism','Restricting Immigration','Opposing Zionism'],
  fp4a:['Strengthening U.S. Diplomacy','Supporting Global Partnerships','Defending Human Rights'],
  iaff:['Firefighter Safety','Protecting Firefighter Jobs','Funding Emergency Services']
};
const leanKey=l=>l==='liberal'||l==='conservative'?l:'none';
const leanLabel=l=>({liberal:'Liberal',conservative:'Conservative',none:'Nonpartisan'}[leanKey(l)]);
export function ratingGroupsModel(file){
  // A group that publishes no scores for members of Congress (no scorecard, or one for states only) isn't listed (since Dec. 19, 2026).
  const NO_SCORES=new Set(['none','states']);
  const groups=Object.entries(file?.groups||{}).filter(([,g])=>g.rated||!NO_SCORES.has(g.status)).map(([key,g])=>({key,org:g.org,issue:g.issue,lean:leanKey(g.lean),url:g.url||'',year:g.year??null,
    read:!!g.rated,matched:g.matched||0,rated:g.rated||0,status:g.status||(g.rated?'read':'unread')}));
  const issues=[...ISSUE_ORDER.filter(i=>groups.some(g=>g.issue===i)),...[...new Set(groups.map(g=>g.issue))].filter(i=>!ISSUE_ORDER.includes(i)).sort()];
  const count=Object.fromEntries(LEANS.map(([k])=>[k,groups.filter(g=>g.lean===k).length]));
  return {groups,issues,count,total:groups.length,read:groups.filter(g=>g.read).length,
    cell:(issue,lean)=>groups.filter(g=>g.issue===issue&&g.lean===lean).sort((a,b)=>b.read-a.read||b.matched-a.matched||a.org.localeCompare(b.org))};
}
// The group's name carries data-rating, so the same hover card as on the politician pages (public/orgs.js: its lean from where its money goes,
// and who it is and what its scorecard rates) opens on it: app.js paintLean fills it in after the page is drawn.
export const rgTabs=on=>`<nav class="rgt" aria-label="Rating Groups views">${[['rating-groups','lean','By lean'],['rating-groups-grades','grade','By grade']].map(([h,k,l])=>`<a href="#${h}"${k===on?' class="on" aria-current="page"':''}>${l}</a>`).join('')}</nav>`;
const chip=g=>`<span class="rg-chip${g.read?'':' off'}"><i aria-hidden="true"></i><span data-rating="${esc(g.key)}">${esc(g.org)}</span> <em>${g.read?g.matched:'not read yet'}</em></span>`;
export function ratingGroupsHTML(file){
  const m=ratingGroupsModel(file);
  const rows=m.issues.map(i=>`<div class="rg-issue">${esc(i)}</div>`+LEANS.map(([k,w])=>{const l=m.cell(i,k);
    return `<div class="rg-cell${l.length?'':' empty'}" data-lean="${w}">${l.length?l.map(chip).join(''):'<span class="rg-empty" aria-label="none on the list">—</span>'}</div>`;}).join('')).join('');
  return `<section class="section"><div class="kicker">Rating Groups</div><h1>Who rates Congress, and from where</h1>
    ${rgTabs('lean')}
    <p class="intro rg-note">The ${m.total} interest groups whose scorecards the site follows, by where they lean and what issue they rate. Shown beside the Ideology tab, never part of a grade. Ratings are read for ${m.read} of them so far.</p>
    <div class="rg-key"><span><i class="on"></i>Ratings read; the number is how many members we matched</span><span><i class="offk"></i>On the list, scorecard not read yet</span></div>
    <div class="rg-grid"><div class="rg-hd"></div>${LEANS.map(([k,w])=>`<div class="rg-hd ${k}">${w} <small>${m.count[k]} group${m.count[k]===1?'':'s'}</small></div>`).join('')}${rows}</div>
    <p class="small muted" style="margin-top:10px">Hover or tap a group's name for who it is, what it rates and where its money goes (the same card as on the politician pages). A group's lean is how it describes itself or is widely classed, not our judgment.</p></section>`;
}
export function renderRatingGroups(app,file){
  document.title='Rating Groups · CivicTrace';
  app.innerHTML=ratingGroupsHTML(file);
}

// ----- By grade (#rating-groups-grades, #rating-groups-grades-lcv): one group's grades for every member it rated, in A–F columns. -----
// A group that gives its own letter grade shows it as given (A+ and A- sit in the A column); a group that publishes a percent
// gets a letter on this site's scale (grades.js letter: A 90 and up, B 80, C 70, D 60, F below 60). Shown only, never part of a grade.
export const GRADES=['A','B','C','D','F'];
export const RANGE={A:'90–100%',B:'80–89%',C:'70–79%',D:'60–69%',F:'under 60%'};
// A+ before A before A- (a group's own grades; the plain letter sorts alone).
export const signRank=g=>g.endsWith('+')?0:g.endsWith('-')?2:1;
export const letterOf=pct=>pct>=90?'A':pct>=80?'B':pct>=70?'C':pct>=60?'D':'F';
const PARTY={Democrats:'D',Republicans:'R',Independents:'I'};
// The groups with ratings to show, by name.
export const ratedGroups=file=>Object.entries(file?.groups||{}).filter(([,g])=>g.rated).sort((a,b)=>a[1].org.localeCompare(b[1].org)).map(([key,g])=>({key,...g}));
const ratedGroupsByIssue=file=>{
  const groups=ratedGroups(file),order=new Map(ISSUE_ORDER.map((issue,index)=>[issue,index]));
  const issues=[...new Set(groups.map(g=>g.issue||'Other'))].sort((a,b)=>(order.get(a)??Infinity)-(order.get(b)??Infinity)||a.localeCompare(b));
  return issues.map(issue=>({issue,groups:groups.filter(g=>(g.issue||'Other')===issue)}));
};
// members: [{id,party,state,district,chamber}] (the House and Senate lists). Filters: chamber 'S'|'H'|'', party 'D'|'R'|'I'|'', q (name search).
export function gradeModel(file,members,key,{chamber='',party='',q=''}={}){
  const g=file?.groups?.[key];if(!g||!g.rated)return null;
  const meta=new Map((members||[]).map(m=>[m.id,m]));
  const all=[];
  for(const [pid,list] of Object.entries(file.people||{})){
    const r=(list||[]).find(x=>x.group===key);if(!r)continue;
    const own=!!r.grade,L=own?String(r.grade):Number.isFinite(r.score)?letterOf(r.score):null;if(!L)continue;
    const m=meta.get(pid)||{};
    all.push({id:pid,name:r.name||m.name||pid,own,grade:L,col:L[0].toUpperCase(),score:Number.isFinite(r.score)?r.score:null,party:m.party||'',chamber:m.chamber||'',seat:m.chamber==='H'?`${m.state}${m.district?'-'+m.district:''}`:(m.state||'')});
  }
  const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const rows=all.filter(x=>(!chamber||x.chamber===chamber)&&(!party||x.party===party)&&(!q||norm(x.name).includes(norm(q))));
  const own=all.some(x=>x.own);
  const rank=x=>(x.score??0);
  const cols=GRADES.map(c=>{const l=rows.filter(x=>x.col===c).sort((a,b)=>rank(b)-rank(a)||signRank(a.grade)-signRank(b.grade)||a.name.localeCompare(b.name));
    return {grade:c,rows:l,D:l.filter(x=>x.party==='D').length,R:l.filter(x=>x.party==='R').length,I:l.filter(x=>x.party==='I').length};});
  return {group:{key,...g},own,total:all.length,shown:rows.length,cols,top:cols.reduce((a,b)=>b.rows.length>a.rows.length?b:a,cols[0])};
}
const num=n=>n.toLocaleString('en-US');
export function gradeColsHTML(m){
  return m.cols.map(c=>`<section class="gb-col ${c.grade}"><div class="gb-hd"><span class="l">${c.grade}</span><span class="rng">${m.own?'as given':RANGE[c.grade]}</span>
    <div class="n"><b>${num(c.rows.length)}</b> ${c.rows.length===1?'member':'members'}</div><div class="pp">${c.D} D · ${c.R} R${c.I?` · ${c.I} I`:''}</div></div>
    ${c.rows.length?`<ul class="gb-list">${c.rows.map(x=>`<li><span><a href="#${esc(x.id)}">${esc(x.name)}</a>${x.party?`<span class="pc ${esc(x.party)}">${esc(x.party)}${x.seat?' · '+esc(x.seat):''}</span>`:''}</span><span class="v">${m.own?esc(x.grade):x.score==null?'':x.score+'%'}</span></li>`).join('')}</ul>`:'<div class="gb-empty">No one</div>'}</section>`).join('');
}
export function gradesHTML(file,members,key,filters={},who=null){
  const m=gradeModel(file,members,key,filters);
  if(!m)return `<section class="section"><div class="kicker">Rating Groups</div><h1>Who rates Congress, and from where</h1>${rgTabs('grade')}<p class="muted">No ratings have been read for that group yet.</p></section>`;
  const g=m.group,lean=g.lean==='liberal'?'liberal':g.lean==='conservative'?'conservative':'nonpartisan';
  const opt=(v,l,sel)=>`<option value="${esc(v)}"${sel?' selected':''}>${esc(l)}</option>`;
  return `<section class="section"><div class="kicker">Rating Groups</div><h1>Who rates Congress, and from where</h1>${rgTabs('grade')}
    <div class="gb-bar"><div class="grp gb-group-filter"><span>Rating group</span><details class="gb-picker"><summary class="gb-picker-current ${leanKey(g.lean)}" aria-label="Rating group: ${esc(g.org)}, ${leanLabel(g.lean)}">${esc(g.org)}</summary>
      <div class="gb-picker-menu" role="group" aria-label="Rating groups by issue">${ratedGroupsByIssue(file).map(({issue,groups:issueGroups})=>`<div class="gb-picker-issue-group" role="group" aria-label="${esc(issue)}"><div class="gb-picker-issue">${esc(issue)}</div>${issueGroups.map(x=>`<a class="gb-picker-option ${leanKey(x.lean)}" href="#rating-groups-grades-${esc(x.key)}" data-gb-option="${esc(x.key)}" aria-label="${esc(x.org)}, ${leanLabel(x.lean)}"${x.key===key?' aria-current="true"':''}>${esc(x.org)}</a>`).join('')}</div>`).join('')}</div>
    </details></div>
      <label>Chamber<select data-gb="chamber">${opt('','Both',!filters.chamber)}${opt('S','Senate',filters.chamber==='S')}${opt('H','House',filters.chamber==='H')}</select></label>
      <label>Party<select data-gb="party">${opt('','All',!filters.party)}${opt('D','Democrats',filters.party==='D')}${opt('R','Republicans',filters.party==='R')}${opt('I','Independents',filters.party==='I')}</select></label>
      <label>Find a name<input data-gb="q" type="search" placeholder="e.g. Murkowski" value="${esc(filters.q||'')}" autocomplete="off"></label></div>
    <p class="gb-sum" data-gb-sum>${sumHTML(m,lean)}</p>
    <p class="gb-how">${m.own?'This group gives its own letter grades; they are shown as it gave them (A+ and A- sit in the A column).':'This group publishes a percent, not a letter. We turn it into a letter on the site\u2019s scale: A 90 and up, B 80, C 70, D 60, F below 60.'} Shown, never part of a grade.</p>
    ${whoLine(who?.(key))}${stancesHTML(g.key)}
    <div class="gb-cols" data-gb-cols>${gradeColsHTML(m)}</div>
    <p class="gb-notrated">Members this group didn\u2019t score (new members, or those it left out) aren\u2019t listed: they are not rated, never a low grade. <span class="gb-group-name ${leanKey(g.lean)}">${esc(g.org)}</span> rated ${num(m.total)} of the members we follow.</p></section>`;
}
// "Who they are": the same line the group's hover card gives (public/orgs.js), when there is one.
const whoLine=t=>t?`<p class="gb-who"><b>Who they are:</b> ${esc(t)}</p>`:'';
const stancesHTML=key=>{const items=RATING_STANCES[key]||[];return items.length?`<ul class="gb-stances" aria-label="Key stances">${items.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:'';};
const sumHTML=(m,lean)=>`<b class="gb-group-name ${leanKey(m.group.lean)}">${esc(m.group.org)}</b> (${esc(m.group.issue)}, ${lean}) rated <b>${num(m.total)}</b> of the members we follow${m.group.year?`, ${esc(m.group.year)}`:''}. ${m.shown!==m.total?`Showing <b>${num(m.shown)}</b> after your filters. `:''}Most common grade: <b>${m.top.grade}</b> (${num(m.top.rows.length)}).`;
export function renderGrades(app,file,members,key,who=null){
  document.title='Rating Groups by grade · CivicTrace';
  const groups=ratedGroups(file);
  if(!groups.some(g=>g.key===key))key=(groups.find(g=>g.key==='lcv')||groups[0])?.key;
  const f={chamber:'',party:'',q:''};
  app.innerHTML=gradesHTML(file,members,key,f,who);
  const redraw=()=>{const m=gradeModel(file,members,key,f);if(!m)return;
    app.querySelector('[data-gb-cols]').innerHTML=gradeColsHTML(m);
    app.querySelector('[data-gb-sum]').innerHTML=sumHTML(m,m.group.lean==='liberal'?'liberal':m.group.lean==='conservative'?'conservative':'nonpartisan');};
  function bind(){
    const g=s=>app.querySelector(`[data-gb="${s}"]`);
    const picker=app.querySelector('.gb-picker');
    picker.addEventListener('keydown',e=>{if(e.key==='Escape'){picker.open=false;picker.querySelector('summary').focus();}});
    app.querySelectorAll('[data-gb-option]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();key=e.currentTarget.dataset.gbOption;history.replaceState(null,'',`#rating-groups-grades-${key}`);app.innerHTML=gradesHTML(file,members,key,f,who);bind();}));
    g('chamber').addEventListener('change',e=>{f.chamber=e.target.value;redraw();});
    g('party').addEventListener('change',e=>{f.party=e.target.value;redraw();});
    g('q').addEventListener('input',e=>{f.q=e.target.value.trim();redraw();});
  }
  bind();
}
