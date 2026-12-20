// One-line descriptions of the organizations named on profiles (PACs, outside spenders, the groups whose public positions
// are collected, and donors' employers), shown when a name is hovered, tapped or focused. In order of preference: a
// hand-written description for the researched groups and a few well-known committees; the researched note an outside
// spender already carries; otherwise a description built from what the app knows about the committee (its type, the
// sector this app assigned from its name, and its stated orientation). Nothing here is used in a grade.
import {categoryAlign,spenderSector,ALIGN_LABEL,SECTOR_LABEL_EXTRA} from './influence.js';
import {employerIndustry} from './employer-type.js';
import {pacTypeOf,pacKind,PAC_KINDS} from './pac-types.js';

// The groups whose scorecards and key-vote letters are collected (research.json groupPos), by key.
export const GROUP_ABOUT={
  aflcio:'Federation of U.S. labor unions; its political program backs candidates it sees as pro-worker.',
  afp:'Conservative, libertarian-leaning advocacy network founded with support from Charles and David Koch; backs lower taxes and less regulation.',
  afscme:'Labor union of state, county and city government workers and health-care workers.',
  ara:'Advocacy group for retirees, founded by labor unions, focused on Social Security and Medicare.',
  cfg:'Conservative group that backs free-market, low-tax Republican candidates, often in primaries. Its PAC gives directly to candidates, and its super PAC, Club for Growth Action, spends on its own.',
  chamber:'The largest U.S. business lobbying group, representing companies and trade associations.',
  teamsters:'Labor union of truck drivers, warehouse, delivery and many other workers; about 1.3 million members.',
  cwa:'Labor union of communications, media, airline, health-care and public-sector workers.',
  cfa:'Association of nonprofit consumer groups that lobbies on consumer protection, including bank fees and credit.',
  giffords:'Gun-safety advocacy group founded by former Rep. Gabby Giffords.',
  hrc:'The largest U.S. LGBTQ+ civil-rights advocacy group.',
  lcv:'Environmental advocacy group that scores lawmakers on environmental votes.',
  nfib:'Small-business advocacy group; generally favors lower taxes and less regulation.',
  nra:'Gun-rights advocacy group and lobby.',
  nrlc:'National anti-abortion advocacy group.',
  ppaf:'Political advocacy arm of Planned Parenthood, the reproductive-health provider; supports abortion rights.',
  rffa:'Abortion-rights advocacy group, known until 2023 as NARAL Pro-Choice America.',
  scf:'Conservative PAC founded by former Sen. Jim DeMint that backs hard-line conservatives in Senate races, including primaries.',
  seiu:'Labor union of service workers, including health-care, building-service and public-sector workers.',
  heritage:'Conservative advocacy group, the Heritage Foundation\'s lobbying arm. It scores members of Congress on its key votes; it spends in elections through the Sentinel Action Fund, a super PAC.',
  fairshake:'Network of super PACs (Fairshake, Defend American Jobs, Protect Progress) funded largely by cryptocurrency companies; backs crypto-friendly candidates of both parties.',
  edf:'Environmental advocacy group; EDF Action Votes is its super PAC.',
  nrdc:'Environmental advocacy group; NRDC Action Votes is its super PAC.',
  cffe:'Hybrid PAC that backs Democrats on child care, health care and paid family leave, funded in part by labor unions including SEIU and the NEA.',
  emily:'Group that recruits and funds Democratic women who support abortion rights. Its PAC gives directly to candidates, and its super PAC, Women Vote!, spends on its own.',
  acu:'Trade association of U.S. credit unions, formed in 2024 when CUNA and NAFCU merged.',
  aipac:'Pro-Israel lobbying group that strongly backs U.S. military and financial aid to Israel and the U.S.-Israel alliance. Its PAC gives to candidates directly, and its super PAC, United Democracy Project, spends on its own.',
  aha:'Trade association of U.S. hospitals and health systems.',
  ama:'The largest U.S. association of physicians.',
  aba:'Trade association of U.S. banks, mostly larger ones.',
  mba:'Trade association of mortgage lenders and real-estate finance companies.',
  icba:'Trade association of community banks.',
  nar:'Trade association of real-estate agents and brokers, one of the largest PAC givers in politics.',
  aft:'Labor union of teachers, school staff, college faculty and health-care and public workers.',
  nea:'The largest U.S. labor union, of public-school teachers and education workers.',
  phrma:'Trade association of brand-name drug companies.',
  sba:'National anti-abortion group (formerly the Susan B. Anthony List) that backs anti-abortion candidates.',
  everytown:'Gun-safety advocacy group, the umbrella for Moms Demand Action and Students Demand Action.',
  jstreet:'Liberal pro-Israel advocacy group that backs a two-state solution. Its PAC, JStreetPAC, collects supporters\' donations and passes them to candidates.',
};
// What each rating group is and what its scorecard measures, two sentences each (Dec. 16, 2026), by group key (public/group-ratings.json).
// Shown on hover in the Rated by groups card. Nothing here is used in a grade.
export const RATING_ABOUT={
  heritage:'Conservative advocacy group, the political arm of the Heritage Foundation. Its scorecard rates members of Congress on how often they vote with its positions on key bills.',
  clubforgrowth:'Conservative group that backs free-market, low-tax Republican candidates, often in primaries. Its scorecard rates members on votes about taxes, spending and regulation.',
  afp:'Conservative, libertarian-leaning advocacy network founded with support from Charles and David Koch. Its scorecard rates members on votes about taxes, spending and regulation.',
  scf:'Conservative PAC founded by former Sen. Jim DeMint that backs hard-line conservatives in Senate races. Its scorecard rates members of Congress on votes it counts as conservative.',
  nra:'Gun-rights advocacy group and lobby, one of the largest in the country. It grades members of Congress from A to F on their record on gun legislation.',
  nrlc:'National anti-abortion advocacy group, founded in 1968. Its scorecard rates members of Congress on votes about abortion and related life issues.',
  chamber:'The largest U.S. business lobbying group, representing companies and trade associations. Its scorecard rates members on how they vote on bills it has taken a position on.',
  nfib:'Small-business advocacy group that generally favors lower taxes and less regulation. It rates members of Congress on votes it calls key to small business.',
  edf:'Environmental advocacy group; EDF Action Votes is its super PAC. It scores members of Congress on votes about climate, clean air and clean water.',
  nrdc:'Environmental advocacy group; NRDC Action Votes is its super PAC. It scores members of Congress on votes about climate, energy and wildlife protection.',
  aflcio:'Federation of U.S. labor unions whose political program backs candidates it sees as pro-worker. Its scorecard rates members on votes about labor and working-family issues.',
  seiu:"Labor union of service workers, including health-care, building-service and public-sector workers. It rates members of Congress on votes about workers' rights, health care and wages.",
  afscme:'Labor union of state, county and city government workers and health-care workers. It rates members of Congress on votes about public-sector jobs, pay and worker rights.',
  nea:'The largest U.S. labor union, of public-school teachers and education workers. It rates members of Congress on votes about education funding and policy.',
  aft:"Labor union of teachers, school staff, college faculty and health-care and public workers. It rates members of Congress on votes about education and workers' rights.",
  giffords:'Gun-safety advocacy group founded by former Rep. Gabby Giffords. It grades members of Congress on their record on gun-safety legislation.',
  everytown:'Gun-safety advocacy group, the umbrella for Moms Demand Action and Students Demand Action. It rates members of Congress on votes about gun laws.',
  ppaction:'Political advocacy arm of Planned Parenthood, the reproductive-health provider, which supports abortion rights. It scores members of Congress on votes about abortion and reproductive health.',
  hrc:'The largest U.S. LGBTQ+ civil-rights advocacy group. Its Congressional Scorecard rates members on their votes and bills on LGBTQ+ equality.',
  aclu:'Civil-liberties group that goes to court and lobbies on free speech, privacy and civil rights. It scores members of Congress on votes about those rights.',
  sba:'National anti-abortion group, formerly the Susan B. Anthony List, that backs anti-abortion candidates. It grades members of Congress on their votes about abortion.',
  lcv:'Environmental advocacy group that scores lawmakers on environmental votes. Its National Environmental Scorecard rates members each year on climate, energy and conservation votes.',
  rfa:'Abortion-rights advocacy group, known until 2023 as NARAL Pro-Choice America. It scores members of Congress on votes about abortion rights.',
  goa:'Gun-rights advocacy group that opposes new gun laws and backs the Second Amendment. It grades members of Congress from A to F on their votes about guns.',
  numbersusa:'Advocacy group that lobbies for lower immigration levels. It grades members of Congress on their votes and bills on immigration.',
  ara:'Advocacy group for retirees, founded by labor unions, focused on Social Security and Medicare. It scores members of Congress on votes that affect older Americans.',
  nssf:'Trade association of the firearms, ammunition and hunting industry. It rates members of Congress on votes about gun laws and the industry.',
  sfla:'Anti-abortion advocacy group aimed at students and young people, the political arm of Students for Life of America. It scores members of Congress on abortion votes.',
  aea:'Free-market energy advocacy group that supports oil, gas and coal and opposes climate regulation. It scores members of Congress on votes about energy and climate.',
  defenders:'Wildlife conservation group that lobbies to protect endangered species and their habitat. It scores members of Congress on votes about wildlife and public lands.',
  climatehawks:'Group that backs candidates who put action on climate change first. It scores members of Congress on votes about climate and clean energy.',
  cwa:"Labor union of communications, media, airline, health-care and public-sector workers. It rates members of Congress on votes about workers' rights, jobs and communications policy.",
  teamsters:"Labor union of truck drivers, warehouse, delivery and many other workers, with about 1.3 million members. It rates members of Congress on votes about workers' rights and jobs.",
  apwu:"Labor union of U.S. Postal Service clerks, maintenance and motor-vehicle workers. It rates members of Congress on votes about the Postal Service and workers' rights.",
  ntu:'Taxpayer advocacy group that lobbies for lower taxes and less government spending. Its scorecard rates members of Congress on votes about taxes and spending.',
  ccagw:'Watchdog group that lobbies against what it sees as government waste, known for its annual Pig Book. It rates members of Congress on votes about spending.',
  network:'Catholic social-justice lobby, founded by Catholic sisters. It scores members of Congress on votes about poverty, health care and the federal budget.',
  naacp:'The oldest U.S. civil-rights organization, founded in 1909. It grades members of Congress on votes about civil rights, voting rights and criminal justice.',
  civilrights:'Coalition of civil and human rights groups that lobbies Congress on civil rights. It scores members on votes about voting rights, justice and equality.',
  aauw:"Group that advocates for women's equality in education, pay and the workplace. It scores members of Congress on votes about those issues.",
  cpac:'Conservative activist group run by the American Conservative Union, which holds the Conservative Political Action Conference. It rates members of Congress on how often they vote conservative.',
  jbs:'Anti-communist, limited-government group founded in 1958. Its Freedom Index rates members of Congress on votes it says follow the Constitution.',
  rlc:'Libertarian-leaning group of Republicans that backs limited government and individual liberty. Its Liberty Index rates members on votes about spending, civil liberties and regulation.',
  progressivepunch:'Website that ranks members of Congress by how progressive their votes are. It scores their voting records, not their statements.',
  ada:'Liberal advocacy group, founded in 1947. It rates members of Congress on votes it counts as liberal.',
  frc:'Conservative Christian group that lobbies on family, marriage and religious-liberty issues. FRC Action is its political arm, and it scores members of Congress on those votes.',
  ncpssm:'Advocacy group for older Americans, focused on protecting Social Security and Medicare. It scores members of Congress on votes about those programs.',
  ecu:'Group that campaigns to limit money in politics; End Citizens United Action Fund is its super PAC. It scores members of Congress on votes about campaign finance and elections.',
  commoncause:'Watchdog group that campaigns for open government, voting rights and ethics. It scores members of Congress on votes about democracy and campaign money.',
  humane:'Animal-protection group, the lobbying arm of Humane World for Animals, formerly the Humane Society of the United States. It scores members of Congress on votes about animal welfare.',
  standwithcrypto:'Advocacy group, started by the crypto exchange Coinbase, that backs crypto-friendly policy. It rates members of Congress on votes about cryptocurrency.',
  c4ip:'Policy group focused on cryptocurrency and technology. It grades members of Congress on their votes on those issues.',
  ajp:'Americans for Justice in Palestine Action, an advocacy group that lobbies for Palestinian rights. It grades members of Congress on votes about Israel and Palestine.',
  imeu:'Institute for Middle East Understanding Policy Project, a group that provides research and advocacy on Palestinians and the Middle East. It scores members on votes about Israel and Palestine.',
  niac:'NIAC Action, the lobbying arm of the National Iranian American Council, which advocates diplomacy with Iran. It scores members of Congress on votes about Iran and Middle East policy.',
  napo:'Association of police unions and organizations. It rates members of Congress on votes about law enforcement.',
  norml:'Group that campaigns to legalize marijuana. It grades members of Congress on their votes and positions on marijuana laws.',
  fp4a:'Nonpartisan group that works on U.S. foreign policy. It scores members of Congress on votes and cosponsorships across 20 foreign policy issues.',
  iaff:'Union of professional fire fighters and emergency medical workers. It grades members of Congress A to F on votes and bills that affect them.',
  afa:'Nonprofit behind the America First Scorecard. It gives members of Congress a letter grade on stand-alone bills about immigration, trade and foreign policy.',
  lugar:'Nonpartisan group founded by former Sen. Richard Lugar that promotes bipartisan governance. Its Bipartisan Index scores members on how often they work across the aisle.',
  centeraction:'Center Action Fund is the political arm of Center for Biological Diversity, which focuses on environmental protection and wildlife conservation. Its 119th Congress scorecard reports current and lifetime alignment with its environmental positions; absences count against members.',
  defendthevote:'Defend the Vote Action Fund is a voting-rights and democracy advocacy organization. Its 2025–26 scorecard grades support for voting-rights and election-integrity measures and opposition to bills it says weaken democracy, transparency or accountability.',
  ila:'The Institute for Legislative Analysis is a limited-government research and advocacy organization. Its 2025 Limited Government Index measures the weighted share of scored votes that match its positions; members with too few rated votes are left ungraded.',
  monroesociety:'The Monroe Society describes itself as an American nationalist organization. Its 119th Congress scorecard compares weighted roll-call votes with its positions on immigration, foreign policy, trade, workers and integrity; members with insufficient votes are marked incomplete.',
  mfaaction:'Moms for America Action is a conservative advocacy group focused on parental rights, education and family policy. Its 2025 scorecard reports the share of weighted votes matching its positions across multiple policy categories, with a minimum-vote threshold.',
};
// Well-known committees by name (compared without case or punctuation).
const NAMED_ABOUT={
  'aipac':'Pro-Israel lobbying group that strongly backs U.S. military and financial aid to Israel and the U.S.-Israel alliance. Its PAC gives to candidates directly, and its super PAC, United Democracy Project, spends on its own.',
  'swing left':'Grassroots group, founded after the 2016 election, that sends volunteers and donations to help Democrats win competitive districts. It has hybrid PAC status, so it can give to candidates and spend on its own.',
  'zinc collective pac':'Group that connects tech and data professionals with Democratic campaigns to help Democrats win and hold majorities. Its PAC gives to Democratic candidates and state party committees.',
  'vote mama':'Group, founded in 2018, that helps mothers of young children run for office as Democrats. It backs candidates who support abortion rights, paid family leave and universal pre-K.',
  'welcomepac':'Hybrid PAC that recruits and supports centrist Democratic candidates, including members of the Blue Dog Coalition. It can give to candidates directly and also spend on its own.',
  'new democrat coalition action fund':'Political arm of the New Democrat Coalition, a caucus of centrist House Democrats. It raises money and gives to Democratic candidates.',
  'norpac':'Pro-Israel PAC based in Englewood Cliffs, New Jersey, formed in 1994. It gives to congressional candidates of both parties who hold pro-Israel positions.',
  'elect democratic women':'PAC formed in 2018 by seven Democratic congresswomen to back Democratic women candidates. It gives to and spends for women in the DCCC\'s Red to Blue program.',
  'club for growth':'Conservative group that backs free-market, low-tax Republican candidates, often in primaries. Its PAC gives directly to candidates, and its super PAC, Club for Growth Action, spends on its own.',
  'club for growth pac':'Conservative group that backs free-market, low-tax Republican candidates, often in primaries. Its PAC gives directly to candidates, and its super PAC, Club for Growth Action, spends on its own.',
  'american association for justice':'Association of trial lawyers who represent injured people in court. Its PAC gives to federal candidates.',
  'american council of life insurers pac':'PAC of the American Council of Life Insurers, the trade association of U.S. life insurance companies. It gives to federal candidates.',
  'league of conservation voters action fund':'Political arm of the League of Conservation Voters, an environmental advocacy group. It backs candidates it sees as strong on climate and conservation.',
  'maga inc':'Super PAC that supports Donald Trump and candidates he backs.',
  'fairshake':'Super PAC funded largely by cryptocurrency companies; backs crypto-friendly candidates of both parties.',
  'defend american jobs':'Super PAC in the cryptocurrency industry\'s Fairshake network; backs crypto-friendly Republicans.',
  'protect progress':'Super PAC in the cryptocurrency industry\'s Fairshake network; backs crypto-friendly Democrats.',
  'nrsc':'National Republican Senatorial Committee: the Republican Party\'s committee for Senate races.',
  'dscc':'Democratic Senatorial Campaign Committee: the Democratic Party\'s committee for Senate races.',
  'nrcc':'National Republican Congressional Committee: the Republican Party\'s committee for House races.',
  'dccc':'Democratic Congressional Campaign Committee: the Democratic Party\'s committee for House races.',
  'nrdc action votes':'Super PAC of the political arm of the Natural Resources Defense Council, an environmental group.',
  'giffords pac':'Political committee of Giffords, the gun-safety group founded by former Rep. Gabby Giffords.',
  'afscme working families fund':'Political fund of AFSCME, the union of state, county and city government workers.',
  'americas credit unions':'Trade association of U.S. credit unions.',
  'end citizens united action fund':'Super PAC of End Citizens United, a group that campaigns to limit money in politics.',
  'aipac pac':'PAC of AIPAC, the pro-Israel lobbying group, which started giving directly to candidates in 2022.',
  'actblue':'Online fundraising platform that processes donations for Democratic candidates and groups.',
  'winred':'Online fundraising platform that processes donations for Republican candidates and groups.',
};
// An employer's card: who gave (itemized gifts over $200, the employees' own, not company money) and its industry, read from the name
// by public/employer-type.js. An industry nothing settles says "Not read yet", never a guess.
export const employerAbout=name=>`\n[Employer of individual donors]\n• Who: Employer named by individual donors; the employees' own itemized gifts over $200, not company money\n• Type: ${employerIndustry(name)?.label||'Not read yet'}`;
export const SMALL_DOLLAR_ABOUT='\n[Small donors]\n• Who: People who gave $200 or less in total; the FEC does not list them by name, so they appear as one total\n• Type: FEC totals, not itemized';
const SPENDER_KIND={
  super_pac:'Super PAC: can raise and spend unlimited sums, but may not coordinate with campaigns.',
  other:'Outside group other than a super PAC (such as a nonprofit, union or trade group) reporting its own spending to the FEC.',
  party:'Party committee, spending on its own rather than through the campaign.',
};
const PAC_KIND={
  lead:'Leadership PAC or politician-affiliated committee: run by an elected official, often to give to other candidates.',
  labor:'PAC of a labor union or employee association.',
  biz:'PAC of a business association that spans several industries.',
  ideo:'Ideological, single-issue or advocacy PAC.',
  tribal:'PAC of a tribal government or Alaska Native corporation.',
  other:'PAC whose name does not say who sponsors it; many are lawmakers\' leadership PACs.',
};
const norm=v=>String(v||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
// ---- The hover card: a header line in parentheses (who the group mainly backs), then titled bullets. Every text starts
// with a newline so it reads under the name ("Google:" then the lines). The hand-written descriptions above stay as they
// are; they are split into their sentences here: the first is "Who", the rest are titled by what they say.
const SENT=/(?<!\b(?:[A-Z]|Sen|Rep|Gov|Inc|Jr|Sr|Dr|Mr|Ms|St|Co|Corp|Assoc|Int'l|U\.S|No)\.)(?<=[.!?])\s+(?=[A-Z])/;
const sentences=t=>String(t||'').trim().split(SENT).map(x=>x.trim()).filter(Boolean);
const cut=t=>String(t||'').replace(/\.$/,'');
const up=t=>t?t[0].toUpperCase()+t.slice(1):t;
// "It rates members on…" under the title "What it rates" becomes "Members on…".
const ratesWhat=x=>up(x.replace(/^(?:Its [\w' -]+? |It )(rates|scores|grades) /,(m,v)=>v+' '));
const titleOf=x=>/^(Its|The)\b.*\b(scorecard|Scorecard|Index|letter)\b|^It (scores|rates|grades)\b|^(Its scorecard|Scores)/.test(x)?'What it rates'
  :/^(Its|Their) (PAC|super PAC)\b|^It (spends|gives)\b|\bspends on its own\b|\bgives directly\b/.test(x)?'How it spends':'Also';
// Hand edits to a rating group's card (the owner's wording, Dec. 18, 2026).
export const RATING_CARD={
  heritage:{who:'Conservative advocacy group, the lobbying arm of the Heritage Foundation',rates:'Rates votes on spending, taxes, regulation, immigration and judges',also:'Spends in elections through the Sentinel Action Fund, a super PAC'},
};
// A union PAC's trade, only when the PAC's own name states it (never guessed).
const TRADES=[[/rail labor attorneys/i,'attorneys who represent railroad workers'],[/afl-cio cope/i,'many unions (the AFL-CIO is their federation)'],[/fire ?fight/i,'firefighters'],[/letter carriers/i,'rural letter carriers'],[/\bpilots?\b|shared aircraft/i,'airline pilots'],
  [/aviation safety|\bFAA\b/i,'FAA employees'],[/teachers|\bAFT\b|\bNEA\b|education assoc|school employees/i,'teachers and school staff'],
  [/electrical workers|\bIBEW\b/i,'electrical workers'],[/machinists/i,'machinists and aerospace workers'],[/steelworkers/i,'steelworkers'],[/teamsters|d\.r\.i\.v\.e/i,'truck drivers and warehouse workers'],
  [/nurses/i,'nurses'],[/healthcare workers/i,'healthcare workers'],[/police|fraternal order/i,'police officers'],[/plumbers|pipefitters|journeymen & apprentices/i,'plumbers and pipefitters'],[/laborers/i,'construction laborers'],
  [/postal|mail handlers|amer post work|\bapwu\b/i,'postal workers'],[/operating engineers|^engineers political education/i,'operating engineers'],[/boilermakers/i,'boilermakers'],[/iron ?workers|bridge, structur/i,'ironworkers'],
  [/carpenters/i,'carpenters'],[/communications workers/i,'communications workers'],[/service employees|seiu/i,'service workers'],[/\bafscme\b|state,? county/i,'state, county and city government workers'],
  [/flight attendants/i,'flight attendants'],[/air traffic/i,'air traffic controllers'],[/utility workers/i,'utility workers'],[/sheet metal/i,'sheet metal workers'],
  [/transportation trades/i,'transportation workers\' unions'],[/transit|transport workers/i,'transit and transport workers'],[/smart td|\bsmart\b/i,'rail and transportation workers'],
  [/government employees|govt empl|treasury employees|federal emp/i,'federal government employees'],[/professional engineers in california government/i,'California state engineers'],
  [/food and commercial|\bUFCW\b/i,'food and commercial workers'],[/bctgm/i,'bakery, confectionery, tobacco and grain mill workers'],[/elevator constructors/i,'elevator constructors'],
  [/building trades/i,'building trades workers'],[/plasterers|cement masons/i,'plasterers and cement masons'],[/bricklayers/i,'bricklayers and allied craftworkers'],[/painters and all/i,'painters and allied trades workers'],
  [/longshore/i,'longshore and dock workers'],[/mine workers/i,'coal miners'],[/railroad|rail labor|locomotive|train dispatchers/i,'railroad workers'],[/maritime|marine engineers|seafarers/i,'merchant mariners'],
  [/\bUAW\b/i,'autoworkers'],[/international alliance of th/i,'stage and film workers'],[/actors' equity/i,'stage actors and stage managers']];
// The industry chip on a PAC card (Dec. 19, 2026): what a union's members do, or the short name of the sector this app assigned from
// the PAC's name. Not for party, leadership, ideological, tribal or unclassified PACs, which have no industry.
const PAC_INDUSTRY={health:'Health care',pharma:'Drugs and biotech',insur:'Insurance',finance:'Finance',oil:'Oil, gas and mining',utility:'Energy: utilities',defense:'Defense and aerospace',ag:'Agriculture and food',tech:'Technology, telecom and media',transport:'Transportation',realestate:'Real estate and construction',retail:'Retail and hospitality',law:'Law and lobbying',prof:'Professional services',manuf:'Manufacturing',biz:'Cross-industry business'};
export const pacIndustry=(name,cat)=>{if(cat==='labor'){const t=tradeOf(name);return t?t[0].toUpperCase()+t.slice(1):null;}return PAC_INDUSTRY[cat]||null;};
const tradeOf=name=>(TRADES.find(([re])=>re.test(name))||[])[1]||null;
const money$=n=>n>=1e6?`$${(n/1e6).toFixed(1)}M`:n>=1e3?`$${Math.round(n/1e3)}K`:`$${Math.round(n)}`;
// The header line from a lean entry (group-lean.json or pac-lean.json); x undefined means not read.
export function leanLine(x,years=[],verb='backs'){
  const span=years.length?`, ${years[0]}–${years.at(-1)}`:'';
  if(!x)return '(Who they back: not read yet)';
  if(x.basis==='scorecard')return x.lean==='bipartisan'?'(Bipartisan: its scorecard takes neither side)':`(${x.lean==='republican'?'Conservative':'Liberal'} scorecard: it rates ${x.lean==='republican'?'conservative':'liberal'} votes higher)`;
  if(x.basis==='set')return `(${{republican:'Republican',democrat:'Democratic',bipartisan:'Bipartisan',libertarian:'Libertarian'}[x.lean]||'Mixed'}: see the note below)`;
  const t=(x.R||0)+(x.D||0);
  if(!t)return `(No gifts to candidates found${span})`;
  if(!x.lean)return `(Too few gifts to say: ${money$(t)}${span})`;
  const r=x.rShare,d=Math.round((100-r)*10)/10;
  return x.lean==='republican'?`(Mainly ${verb} Republicans: ${r}% of ${money$(t)}${span})`
    :x.lean==='democrat'?`(Mainly ${verb} Democrats: ${d}% of ${money$(t)}${span})`
    :`(Both parties: ${r}% Republican, ${d}% Democratic, of ${money$(t)}${span})`;
}
// lean: the header line or null for none. rows: [title, value] pairs, empty ones skipped.
// kind: the small line under the name ("PAC", "Rating group · conservative scorecard"), shown in brackets for the renderer.
function card(lean,rows,kind){
  const b=rows.map(([t,v])=>`• ${t}: ${v?cut(v):'Not read yet'}`);
  return `\n${kind?`[${kind}]\n`:''}${lean?lean+'\n':''}${b.join('\n')}`;
}
// A hand-written description as rows: the first sentence is Who, the others are titled by what they say.
const rowsOf=text=>{const [first,...rest]=sentences(text);const by={};
  for(const x of rest){const t=titleOf(x),v=t==='What it rates'?ratesWhat(x):x;by[t]=by[t]?`${by[t]}. ${cut(v)}`:cut(v);}
  return [['Who',first],...['What it rates','How it spends','Also'].map(t=>[t,by[t]])];};
// A name that shows its hover card (the same .org spans everywhere on the site). about: (name,kind)=>card text or null.
const escH=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const tipSpan=(about,name,kind,inner)=>{const a=about?.(name,kind);return a?`<span class="org" data-tip-name="${escH(name)}" data-tip="${escH(`${name}: ${a}`)}">${inner??escH(name)}</span>`:(inner??escH(name));};
// The Who sentence of a card, for places that have room for one line only (the treemap tiles).
export const whoOf=t=>{const m=/\n• Who: ([^\n]*)/.exec(t||'');return m?m[1]:String(t||'').trim();};

export function makeOrgs(data,extra=null){
  const L=()=>(typeof extra==='function'?extra():extra)||{};
  const label=c=>(data.categories||{})[c]||SECTOR_LABEL_EXTRA[c]||c;
  // A PAC's sector is the same on every profile, so the first one seen is kept.
  const pacCat=new Map();
  for(const s of [...(data.members||[]),...(data.cands||[]),...(data.featured||[])])for(const [ni,,cat] of s.pac?.rows||[])if(!pacCat.has(ni))pacCat.set(ni,cat);
  // A long committee name is cut by the FEC's records and restored when the data loads (expandPacNames), so each PAC is
  // also findable by the cut spelling that older lists and hand-written entries are keyed to.
  const pacByName=new Map((data.pacNames||[]).map((n,i)=>[norm(n),i]));
  (data.pacNamesCut||[]).forEach((n,i)=>{const k=norm(n);if(!pacByName.has(k))pacByName.set(k,i);});
  // "American Association for Justice Political Action Committee" is the same committee as the entry "american association for justice".
  const stripPac=k=>k.replace(/ (?:political action committee|political committee|federal pac|pac|fund)(?: inc)?$/,'').trim();
  const keysOfPac=i=>[...new Set([norm((data.pacNames||[])[i]),norm((data.pacNamesCut||[])[i]),stripPac(norm((data.pacNames||[])[i]))].filter(Boolean))];
  const namedOfPac=i=>{for(const k of keysOfPac(i))if(NAMED_ABOUT[k])return NAMED_ABOUT[k];return null;};
  const groupOfPac=i=>{for(const k of keysOfPac(i))if(groupByName.has(k))return groupByName.get(k);return undefined;};
  const cmByName=new Map((data.ie?.cm||[]).map(c=>[norm(c[1]),c]));
  const groupByName=new Map();
  for(const g of data.groupPos||[])for(const n of [g.org,...(g.committees||[])])groupByName.set(norm(n),g.key);
  const groupLine=(key,verb='backs')=>{const l=L(),x=l.groupLean?.groups?.[key];return {line:leanLine(x,l.groupLean?.cycles),note:x?.why};};

  // Every card has the same bullets (the owner's call, Dec. 18, 2026): PACs, groups, spenders and employers: Who and Type;
  // rating groups: Who only ("What it does" removed at the owner's request, Dec. 19, 2026). A bullet with nothing read says "Not read yet", never drops out.
  // A hand-written description as one "Who" line: the first sentence, then the others after semicolons.
  const whoLine=text=>{const [f,...r]=sentences(text);return [cut(f),...r.map(x=>{const y=cut(x);return y[0].toLowerCase()+y.slice(1);})].filter(Boolean).join('; ');};
  const typeOfCmte=id=>{const c=id&&(data.pacCommittees||{})[id];if(!c)return null;const k=pacKind(c);if(k==='other')return null;
    return `${PAC_KINDS[k].label}${String(c[2]||'').toUpperCase()==='B'&&k!=='lobbyist'?' · registered lobbyist PAC':''}`;};
  function pac(i){
    const name=(data.pacNames||[])[i],cat=pacCat.get(i),orient=(data.pacOrient||{})[i],gk=groupOfPac(i);
    const named=namedOfPac(i)||GROUP_ABOUT[gk];
    const id=(data.pacIds||[])[i],l=L();
    // A PAC that belongs to a researched group takes the group's lean (its money counts the group's spending too).
    let lean,note;
    if(gk&&l.groupLean?.groups?.[gk]){({line:lean,note}=groupLine(gk));}
    else lean=leanLine(id?l.pacLean?.pacs?.[id]:null,l.pacLean?.cycles,'gives to');
    const t=pacTypeOf(data,i),ind=pacIndustry(name,cat),type=[t&&`${t.label}${t.lobbyist?' · registered lobbyist PAC':''}`,ind].filter(Boolean).join(' · ')||null;
    let who;
    if(named)who=whoLine(named);
    else if((cat==='labor'||(!cat&&t?.kind==='labor')||(!cat&&/\bapwu\b/i.test(name)))&&!(t&&(t.kind==='trade'||t.kind==='corporate'))){const trade=tradeOf(name);who=`PAC of a labor union or employee association${trade?` for ${trade}`:''}`;}
    else if(cat==='labor')who='Political action committee; sponsor and sector not identified';
    else if(PAC_KIND[cat])who=PAC_KIND[cat].replace(/: /,', ');
    else if(cat){
      const sector=label(cat).toLowerCase(),kindName=t?.kind==='corporate'?'Company PAC':t?.kind==='trade'?'Trade association PAC':t?.kind==='membership'?'Professional or membership association PAC':null;
      who=`${kindName||'PAC of a company or a trade or professional group'} in ${sector} (sector assigned by this app from its name)`;
    }
    else who='Political action committee; sponsor and sector not identified';
    if(orient)who=`${cut(who)}; orientation: ${orient}`;
    if(note)who=`${cut(who)}. ${note}`;
    return card(lean,[['Who',who],['Type',type]],'PAC');
  }
  function spender(c){
    const [,name,cls,note]=c,gk=groupByName.get(norm(name)),named=NAMED_ABOUT[norm(name)]||GROUP_ABOUT[gk];
    const lead=note||named,g=gk&&L().groupLean?.groups?.[gk]?groupLine(gk):null;
    const kind=SPENDER_KIND[cls]||'',kindFirst=kind.split(/:\s+/)[0]||null;
    let who=lead?whoLine(lead.replace(/[^.!?]$/,m=>m+'.')):kindFirst;
    if(g?.note)who=`${cut(who)}. ${g.note}`;
    return card(g?g.line:'(Who they back: not read yet)',[['Who',who],['Type',kindFirst]],kindFirst&&/super PAC/i.test(kindFirst)?'Super PAC':cls==='party'?'Party committee':'Outside spender');
  }
  const groupCard=key=>{const t=GROUP_ABOUT[key];if(!t)return null;const g=groupLine(key),gp=(data.groupPos||[]).find(x=>x.key===key);
    const type=(gp?.fecIds||[]).map(c=>typeOfCmte(c.id)).find(Boolean)||null;
    return card(g.line,[['Who',g.note?`${cut(whoLine(t))}. ${g.note}`:whoLine(t)],['Type',type]],'Advocacy group');};
  function ratingCard(key){
    const t=RATING_ABOUT[key]||GROUP_ABOUT[key];if(!t)return null;
    const l=L(),x=l.groupLean?.ratings?.[key]||l.groupLean?.groups?.[key],r=l.ratings?.groups?.[key],ov=RATING_CARD[key];
    const by=Object.fromEntries(rowsOf(t));
    return card(leanLine(x,l.groupLean?.cycles),[['Who',x?.why?`${cut(ov?.who||by.Who)}. ${x.why}`:ov?.who||by.Who]],`Rating group${r?.lean==='conservative'?' · conservative scorecard':r?.lean==='liberal'?' · liberal scorecard':''}`);
  }
  // kind narrows the lookup when the caller knows what the name is: 'pac', 'spender', 'employer' or 'group'.
  // fallback: the caller knows the name is a PAC or spender, so a name we have nothing on still gets the same card, saying so.
  function about(name,kind,fallback=false){
    const r=about1(name,kind);
    return r||(fallback&&(kind==='pac'||kind==='spender'||kind==='group')?card('(Who they back: not read yet)',[['Who',null],['Type',null]],kind==='spender'?'Outside spender':kind==='group'?'Group that passes on gifts':'PAC'):null);
  }
  function about1(name,kind){
    if(kind==='employer')return employerAbout(name);
    if(kind==='small')return SMALL_DOLLAR_ABOUT;
    const k=norm(name),pi=pacByName.get(k),g=groupByName.get(k)||(pi!=null&&kind!=='spender'?groupOfPac(pi):undefined);
    if(g&&(kind==='group'||!kind))return groupCard(g);
    if(kind!=='pac'&&cmByName.has(k))return spender(cmByName.get(k));
    if(kind!=='spender'&&pacByName.has(k))return pac(pacByName.get(k));
    const n=NAMED_ABOUT[k]||(g?GROUP_ABOUT[g]:null);
    return n?card(g?groupLine(g).line:'(Who they back: not read yet)',[['Who',whoLine(n)],['Type',null]],'Advocacy group'):null;
  }
  return {about,pac,spender,group:groupCard,rating:ratingCard};
}
