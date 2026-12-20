// The ticker under the top bar and the Latest updates page (public/ticker.js), and the refresh's newest trades and
// disclosures for them (tickerRecent, tickerMerge in src/refresh.mjs).
import {withRemovedHouse,withRemovedResearch,withRemovedSenate} from './fixtures/with-removed.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import researchFile from '../public/research.json' with {type:'json'};
const research=withRemovedResearch(researchFile);
// The races as the site had them on Nov. 13: Alaska still counting (called Nov. 17), the tests' race still counting.
import akCounting from './fixtures/alaska-counting-2026-11-11.json' with {type:'json'};
const akRace=research.races.find(r=>r.id==='S-AK'),AK_CALLED=akRace.result,ASOF=research.election.asof;akRace.result=akCounting.result;research.election.asof='2026-11-13';
import log from '../public/score-presentation-log.json' with {type:'json'};
import houseFile from '../public/house.json' with {type:'json'};
const house=withRemovedHouse(houseFile);
import senateFile from '../public/senate.json' with {type:'json'};
const senate=withRemovedSenate(senateFile);
import {TICKER,raceItems,siteItems,ratingItems,liveItems,newsItems,fecItems,legalItems,allItems,stripData,stripHTML,cardItems,cardHTML,cardsHTML,amountShort,assetShort,pacShort,latestHTML,shortDate,mountTicker,mountCards,isFresh,seatLabel,pagePeople} from '../public/ticker.js';
import {tickerRecent,tickerMerge,tickerList,getTicker,feedSignature,statement,TICKER_KINDS,TICKER_DAYS,TICKER_VERSION} from '../src/refresh.mjs';
import {promiseTopic,conflictWhy} from '../public/ticker.js';
import {openDatabase} from '../scripts/sqlite.mjs';

const people=new Map();for(const p of [...house.members,...senate.senators,...research.cands,...research.members])people.set(p.id,p);
const NOV9=Date.parse('2026-11-09T15:00:00Z'),NOV14=Date.parse('2026-11-14T15:00:00Z');
const text=x=>x.parts.map(p=>typeof p==='string'?p:p.grade?p.grade:`${p.name} (${p.party})`).join('');

test('the windows: the page\'s 45 days by default; a timestamp exactly, a date alone counted from noon UTC that day',()=>{
  assert.deepEqual([TICKER.trades,TICKER.pac,TICKER.cards,TICKER.pageDays,TICKER.lateDays],[24,12,16,45,45]);
  assert.equal(isFresh('2026-11-03T00:00:00Z',NOV9,7),true);assert.equal(isFresh('2026-11-02T14:00:00Z',NOV9,7),false,'7 days and an hour before');
  assert.equal(isFresh('2026-11-03',NOV9,7),true,'a date alone: from noon that day');assert.equal(isFresh('2026-11-02',NOV9,7),false,'noon 7 days and 3 hours before');
  assert.equal(isFresh('2026-11-08',NOV9,1),false,'a 1-day window: yesterday, past noon today');assert.equal(isFresh('2026-11-09',NOV9,1),true);
  assert.equal(isFresh('2026-11-12',NOV9),false,'a date to come');assert.equal(isFresh('',NOV9),false);assert.equal(isFresh('2026-09-27',NOV9),true,'45 days by default');
  assert.equal(isFresh('2026-09-27',NOV9,TICKER.pageDays),true);assert.equal(isFresh('2026-09-20',NOV9,TICKER.pageDays),false);
});

test('races: a race still counting stays on, pinned; a call within the window of its own date',()=>{
  const NOV13=Date.parse('2026-11-13T15:00:00Z'),items=raceItems(research,{now:NOV13,people,days:1});
  const ak=items.find(x=>x.key==='race:S-AK');
  assert.deepEqual([ak.tag,ak.date,text(ak),ak.href,ak.pinned],['Still counting','2026-11-11','Alaska Senate: Peltola (D) leads Sullivan (R) by 3,975 votes','#peltola',true]);
  assert.ok(items.length&&items.every(x=>x.tag==='Still counting'),'a day\'s window two days after the last call: only the races still counting');
  const all=raceItems(research,{now:NOV13,people});
  const ms=all.find(x=>x.key==='race:S-MS'),me=all.find(x=>x.key==='race:S-ME');
  assert.equal(text(ms),'Mississippi Senate: Colom (D) wins · called by the AP on Nov. 11; Cindy Hyde-Smith conceded','"Called" starts lower case');
  assert.ok(me&&/· Susan Collins conceded/.test(text(me)),'a name keeps its capital');
  const night=raceItems({...research,election:{...research.election,asof:'2026-11-04'}},{now:Date.parse('2026-11-04T20:00:00Z'),people});
  const ga=night.find(x=>x.key==='race:S-GA');
  assert.deepEqual([ga.tag,text(ga),ga.href],['Race called','Georgia Senate: Ossoff (D) wins · called by NBC News and CBS News','#ossoff']);
  assert.ok(night.some(x=>/^Arizona AZ-06: Mendoza \(D\) wins/.test(text(x))),'a House toss-up names its winner as the race lists them');
  assert.deepEqual(raceItems(research,{now:Date.parse('2027-01-15'),people}),[],'gone once the results are weeks old, even still counting');
  // Alaska once it was called, Nov. 17: a call like the others, no longer pinned.
  akRace.result=AK_CALLED;research.election.asof=ASOF;
  const called=raceItems(research,{now:Date.parse('2026-11-19T15:00:00Z'),people}).find(x=>x.key==='race:S-AK');
  assert.deepEqual([called.tag,text(called),called.href,!!called.pinned],['Race called','Alaska Senate: Peltola (D) wins · called by the AP on Nov. 17; Peltola won a majority outright','#peltola',false]);
  akRace.result=akCounting.result;research.election.asof='2026-11-13';
});

test('site updates and ratings: within the window; rule changes and entries without a headline left out',()=>{
  const nov8=Date.parse('2026-11-08T20:00:00Z');
  assert.deepEqual(siteItems(log.entries,{now:nov8,days:1}).map(x=>[x.tag,text(x)]),[['Site update','Interest-group ratings are shown as letter grades']]);
  assert.deepEqual(siteItems([{date:'2026-11-08',headline:'A rule',note:'Rule change: something'}],{now:nov8}),[],'a rule change isn\'t shown');
  assert.ok(siteItems(log.entries,{now:NOV14}).length>=2,'the page keeps 45 days');
  const r={checked:'2026-11-09',groups:{a:{read:'2026-11-09'},b:{read:'2026-11-09'},c:{status:'blocked'}},people:{x:[],y:[],z:[]}};
  assert.deepEqual(ratingItems(r,{now:NOV9}).map(text),['Interest-group ratings read: 2 groups · 3 profiles rated']);
  assert.deepEqual(ratingItems({...r,checked:'2026-08-07'},{now:NOV9}),[]);
});

test('the refresh\'s trades (with how late they were filed) and annual reports (with net worth, against the year before)',()=>{
  const live={items:[{kind:'trade',subject:'ossoff',disclosed:'2026-11-06',traded:'2026-08-20',seen:'2026-11-09T09:00:00Z',type:'sale',amount:'$1,001 - $15,000',ticker:'AAPL',owner:'spouse'},
    {kind:'trade',subject:'ossoff',disclosed:'2026-11-05',traded:'2026-10-20',type:'purchase',ticker:'MSFT'},
    {kind:'filing',subject:'begich',filed:'2026-11-09',seen:null,year:2025,worth:[1100000,3600000],was:[900000,2400000],wasYear:2024},
    {kind:'filing',subject:'collins',filed:'2026-11-08',year:2025},{kind:'trade',subject:'nobody-here',disclosed:'2026-11-09',type:'sale'}]};
  const items=liveItems(live,{now:NOV9,people});
  assert.deepEqual(items.map(text),['Ossoff (D) reported a sale of $1,001–$15,000 in AAPL (spouse) · filed 33 days late','Ossoff (D) reported a purchase in MSFT',
    'Begich (R) filed their 2025 annual report: net worth $1.10M–$3.60M, up from $900K–$2.40M in 2024','Collins (R) filed their 2025 annual financial disclosure']);
  assert.deepEqual(items.map(x=>[x.tag,x.href]),[['Stock trade','#ossoff-unbought'],['Stock trade','#ossoff-unbought'],['Net worth','#begich-unbought'],['Disclosure','#collins-unbought']]);
  // What the strip and the net worth card show.
  assert.deepEqual(items[0].trade,{dir:'sell',sym:'AAPL',amount:'$1K–$15K',late:33,owner:'spouse'});
  assert.deepEqual(items[1].trade,{dir:'buy',sym:'MSFT',amount:'',late:0,owner:null});
  assert.deepEqual(items[2].w,{worth:[1100000,3600000],was:[900000,2400000],wasYear:2024,year:2025});
  assert.equal(amountShort('$1,000,001 - $5,000,000'),'$1M–$5M');assert.equal(assetShort('Apple Inc. Common Stock'),'Apple');
  assert.equal(pacShort('GENERAL ELECTRIC COMPANY AEROSPACE EMPLOYEE POLITICAL ACTION COMMITTEE (GE AEROSPACE PAC)'),'GE Aerospace PAC');
  assert.equal(pacShort('THE BOEING COMPANY PAC'),'Boeing PAC');
});

test('the news build\'s items: grade changes, promise checks, the trackers\' PAC checks and super PAC filings',()=>{
  const news={items:[
    {key:'g1',kind:'grade',id:'marshall',grade:'word',from:67,to:85,fromLetter:'D',toLetter:'B',why:'10 more promises checked, 1 broken',date:'2026-11-14',seen:null},
    {key:'g2',kind:'grade',id:'ossoff',grade:'word',from:null,to:74,fromLetter:null,toLetter:'C',why:'23 promises decided',date:'2026-11-14',seen:null},
    {key:'g3',kind:'grade',id:'collins',grade:'showsup',from:88,to:null,fromLetter:'B',toLetter:null,why:'their record changed',date:'2026-11-14',seen:null},
    {key:'p1',kind:'promise',id:'booker',promise:'decriminalize-drugs@2021-04-21',topic:'decriminalize-drugs',status:'partly',date:'2026-11-13'},
    {key:'l1',kind:'lobby',tracker:'defense',pac:'THE BOEING COMPANY PAC',amount:5000,date:'2026-10-07',seen:'2026-11-12T10:00:00Z',ids:['clyburn','moolenaar','meng','hagerty','nobody','tonko']},
    {key:'l2',kind:'lobby',tracker:'pharma',pac:'PERATON CORP. PAC (A.K.A. \'PERATON PAC\')',amount:1000,date:'2026-10-12',ids:['clark']},
    {key:'s1',kind:'superpac',tracker:'crypto',spender:'DEFEND AMERICAN JOBS',cand:'S4NE00207',name:'OSBORN, DAN',party:'I',seat:'S-NE',so:'O',amount:2650335.68,date:'2026-10-27'},
    {key:'s2',kind:'superpac',tracker:'aipac',spender:'UNITED DEMOCRACY PROJECT (UDP)',cand:'H0XX00000',name:'SMITH, JANE',party:'R',seat:'H-TX-09',so:'S',amount:73834.08,date:'2026-10-29'},
    {key:'old',kind:'promise',id:'booker',promise:'x@2020-01-01',status:'kept',date:'2026-08-01'}]};
  const items=newsItems(news,{now:NOV14,people});
  assert.deepEqual(items.map(text),[
    'Marshall (R) Trustworthy D → B (67.0% → 85.0%): 10 more promises checked, 1 broken','Ossoff (D) Trustworthy: C (74.0%), 23 promises decided',
    'Collins (R) Effectiveness: no longer graded (their record changed)','Booker (D): drug decriminalization promise (Apr 2021), partially kept',
    'Big Defense 🪖 · The Boeing Company PAC gave $5,000 each to Clyburn (D), Moolenaar (R), Meng (D), Hagerty (R) and 1 more',
    'Big Pharma 💊 · Peraton Corp. PAC gave $1,000 to Clark (D)',
    'Crypto 🤑 · Defend American Jobs spent $2.65M against Osborn (I), Nebraska Senate',
    'Pro-Israel Lobby 🇮🇱 · United Democracy Project spent $73,834 for Smith (R), TX-9']);
  assert.deepEqual(items.map(x=>x.tag),['Grade change','Newly graded','Grade change','Promise check','Lobby money','Lobby money','Super PAC','Super PAC']);
  assert.deepEqual(items.map(x=>x.href),['#marshall-word','#ossoff-word','#collins-showsup','#booker-word','#trackers-defense','#clark-unbought','#osborn-unbought','#superpacs']);
  assert.equal(items[4].at,'2026-11-12T10:00:00Z','placed by when it was first read');
  assert.ok(!items.some(x=>x.key==='old'),'past the page\'s 45 days');
  assert.deepEqual([seatLabel('S-MI'),seatLabel('H-NY-12'),seatLabel('H-WY-00')],['Michigan Senate','NY-12','WY-AL']);
  // A promise is named by its topic, never its words; a file built before topics were kept reads it from the promise's id.
  assert.equal(text(newsItems({items:[{key:'q',kind:'promise',id:'collins',promise:'abortion@2022-08-01',status:'kept',quote:'I support a woman\'s right to have an abortion, and I believe…',date:'2026-11-13'}]},{now:NOV14,people})[0]),
    'Collins (R): abortion promise (Aug 2022), kept');
  assert.deepEqual([promiseTopic('stay-in-nato'),promiseTopic('border-security'),promiseTopic('some-new-question')],['NATO','border security','some new question']);
  const topics=new Set(Object.values(JSON.parse(fs.readFileSync(new URL('../public/promises.json',import.meta.url),'utf8')).people).flat().flatMap(p=>p.qs.map(([q])=>q)));
  assert.ok([...topics].every(q=>promiseTopic(q).length<=30),'every promise topic in a few words');
});

test('FEC reports: one item a report date, with how many campaigns and who raised most',()=>{
  const r={members:[{id:'collins',short:'Collins',party:'R',camp:{end:'2026-10-14',receipts:22465217}},{id:'ossoff',short:'Ossoff',party:'D',camp:{end:'2026-10-14',receipts:30100000}},{id:'x',camp:{end:'2026-07-15',receipts:9}}],cands:[{id:'y',camp:{missing:true,end:'2026-10-14'}}]};
  const items=fecItems(r,{now:NOV14,people});
  assert.deepEqual(items.map(text),['Reports through Oct 14 read for 2 campaigns · most raised: Ossoff (D) $30.1M this cycle']);
  assert.deepEqual([items[0].tag,items[0].href,items[0].date],['FEC reports','#rankings','2026-10-14']);
});

test('the strip: the newest stock trades and PAC checks in 45 days, newest first',()=>{
  const live={items:[{kind:'trade',subject:'ossoff',id:'t1',disclosed:'2026-11-12',type:'sale',ticker:'AAPL',amount:'$1,001 - $15,000'},{kind:'trade',subject:'ossoff',id:'t2',disclosed:'2026-10-20',type:'purchase',ticker:'MSFT'},
    {kind:'trade',subject:'ossoff',id:'t3',disclosed:'2026-08-01',type:'purchase',ticker:'OLD'}]};
  const news={items:[{key:'l1',kind:'lobby',tracker:'defense',pac:'THE BOEING COMPANY PAC',amount:1000,date:'2026-10-12',ids:['tonko','kamlagerdove']},{key:'g',kind:'grade',id:'marshall',grade:'word',from:67,to:85,fromLetter:'D',toLetter:'B',why:'x',date:'2026-11-14'}]};
  const strip=stripData(allItems({research:{races:[]},log:[],ratings:null,people,live,news},{now:NOV14}));
  assert.deepEqual(strip.trades.map(x=>x.trade.sym),['AAPL','MSFT'],'45 days, newest first');
  assert.deepEqual(strip.pac.map(x=>x.l.pac),['Boeing PAC']);
  assert.deepEqual(stripData(allItems({research:{races:[]},log:[],ratings:null,people},{now:NOV14})),{trades:[],pac:[]});
  assert.equal(shortDate('2026-11-04'),'Nov 4');assert.equal(shortDate('2026-11-09T09:00:00Z'),'Nov 9');
});

test('the strip\'s markup: TRADES and PAC MONEY labeled, ▲ and ▼, late and owner tags, escaped, looped, the link to the page',()=>{
  const trade=(id,dir,sym,extra={})=>({key:id,kind:'trade',tag:'Stock trade',date:'2026-11-12',href:'#ossoff-unbought',id:'ossoff',trade:{dir,sym,amount:'$1K–$15K',late:0,owner:null,...extra},parts:[]});
  const pac={key:'l',kind:'lobby',tag:'Lobby money',date:'2026-10-12',href:'#trackers-defense',l:{pac:'Boeing <PAC>',amount:1000,ids:['tonko','kamlagerdove'],tracker:'Big Defense'},parts:[]};
  const html=stripHTML({trades:[trade('a','buy','NVDA'),trade('b','sell','AAPL',{late:12,owner:'spouse'})],pac:[pac]},{people});
  assert.match(html,/<span class="tk-label tk-l-trades">.*<span>Trades<\/span>/);assert.match(html,/<span class="tk-label tk-l-pac">.*<span>PAC money<\/span>/);
  assert.match(html,/<span class="tk-arrow tk-buy" aria-label="Bought">▲<\/span><b class="tk-sym">NVDA<\/b><span class="tk-d">Ossoff \(D-GA\)<\/span><span class="tk-amt">\$1K–\$15K<\/span>/);
  assert.match(html,/tk-sell" aria-label="Sold">▼.*<span class="tk-own">spouse<\/span><span class="tk-late">12 days late<\/span>/);
  assert.match(html,/Boeing &lt;PAC&gt;<\/span><span class="tk-to" aria-label="to">→<\/span><span class="tk-d">Tonko \(D-NY\)<\/span><span class="tk-more">\+1 more<\/span><span class="tk-amt">\$1K each<\/span>/);
  assert.match(html,/<div class="tk-set" aria-hidden="true">.*tabindex="-1"/s);assert.match(html,/class="tk-all" href="#latest"/);
  assert.equal((html.match(/class="tk-item"/g)||[]).length,6,'two copies of each');
  assert.ok(!stripHTML({trades:[],pac:[pac]},{people}).includes('Trades'),'no trades: PAC money alone');
  assert.equal(stripHTML({trades:[],pac:[]}),'');
});

test('legal cases dated in 45 days, with their Legal Trouble points',()=>{
  const r={members:[{id:'peltola',name:'Mary Peltola',party:'D',ethics:[{title:'An open case',date:'2026-10-29',status:'investigation',stage:'open',kind:'ethics',outcome:'Open'},
    {title:'A complaint',date:'2026-10-21',status:'allegation',kind:'technical',outcome:'x'},{title:'Context',date:'2026-10-20',status:'context',outcome:'x'},
    {title:'Old',date:'2026-05-01',status:'finding',outcome:'x'},{title:'A month only',date:'2026-10',status:'finding',outcome:'x'}]}]};
  const items=legalItems(r,{now:NOV14,people});
  assert.deepEqual(items.map(x=>[x.e.status,x.e.points,x.href]),[['Open investigation',15,'#peltola-aboveboard'],['Allegation',7.5,'#peltola-aboveboard']]);
  assert.equal(text(items[0]),'Peltola (D): An open case (open investigation, 15 points in Legal Trouble)');
});

test('the cards: races still counting first, then newest first as on the page, at most 16; each card\'s markup',()=>{
  const news={items:[...[1,2,3].map(i=>({key:`g${i}`,kind:'grade',id:'marshall',grade:'word',from:60,to:85,fromLetter:'D',toLetter:'B',why:'8 more promises checked',date:'2026-11-1'+i})),
    {key:'p',kind:'promise',id:'booker',promise:'decriminalize-drugs@2021-04-21',topic:'decriminalize-drugs',status:'partly',date:'2026-11-13'},
    {key:'l1',kind:'lobby',tracker:'defense',pac:'THE BOEING COMPANY PAC',amount:1000,date:'2026-10-12',ids:['tonko','kamlagerdove']},
    {key:'s',kind:'superpac',tracker:'aipac',spender:'UNITED DEMOCRACY PROJECT (UDP)',cand:'S6MI00418',name:'EL-SAYED, ABDUL',party:'D',seat:'S-MI',so:'O',amount:73834.08,date:'2026-10-29'}]};
  const live={items:[{kind:'filing',subject:'begich',filed:'2026-11-09',year:2025,worth:[1100000,3600000],was:[900000,2400000],wasYear:2024},{kind:'trade',subject:'ossoff',disclosed:'2026-11-12',type:'sale',ticker:'AAPL'}]};
  const all=allItems({research,log:log.entries,ratings:null,people,live,news},{now:NOV14}),cards=cardItems(all);
  assert.equal(cards[0].kind,'warn','the race still counting first');assert.ok(cards.length<=TICKER.cards);
  assert.ok(!cards.some(x=>['trade','new'].includes(x.kind)),'trades stay on the strip; the ratings read on the page');
  assert.ok(cards.some(x=>x.kind==='site'),'site updates are cards too (since Nov. 25, 2026)');
  const page=all.filter(x=>!['trade','new'].includes(x.kind));
  assert.deepEqual(cards.map(x=>x.key),[...page.filter(x=>x.pinned),...page.filter(x=>!x.pinned)].slice(0,TICKER.cards).map(x=>x.key),'the page\'s order, newest first; no taking turns by kind (Dec. 1, 2026)');
  const portraits={booker:{file:'portraits/booker.webp'}};
  const html=k=>cardHTML(all.find(x=>x.kind===k),{people,portraits});
  assert.match(html('warn'),/Race · still counting · Nov \d+.*Alaska Senate.*%<\/b>/s);
  assert.match(html('grade'),/<span class="upd-was gr-D">D<\/span> <span class="upd-arrow">→<\/span> <b class="gr-B">B<\/b> <small>85%<\/small>/,'the grade before, not bold; the new one bold');
  assert.match(html('promise'),/<img src="\/portraits\/booker.webp".*Partly kept.*Drug decriminalization promise \(Apr 2021\)/s);
  assert.match(html('superpac'),/United Democracy Project.*upd-against">against<\/span> <b>Abdul El-Sayed<\/b>.*\$73.8K|United Democracy Project.*against.*\$74K/s);
  assert.match(html('lobby'),/Boeing PAC.*Paul Tonko.*and 1 more.*\$1K <small>each<\/small>.*Big Defense tracker/s);
  assert.match(html('filing'),/2025 annual report.*\$1.10M–\$3.60M.*Up from \$900K–\$2.40M in 2024/s);
  assert.match(cardsHTML(cards,{people,portraits}),/<h2 id="upd-h">Latest updates<\/h2><a class="upd-all" href="#latest">.*data-dir="-1".*data-dir="1"/s);
  assert.equal(cardsHTML([],{people}),'');
});

test('the Latest updates page: a filter for each kind with its count, still counting first, then each day',()=>{
  const items=allItems({research,log:log.entries,ratings:null,people,news:{items:[{key:'g',kind:'grade',id:'marshall',grade:'word',from:67,to:85,fromLetter:'D',toLetter:'B',why:'x',date:'2026-11-14'},
    {key:'p',kind:'promise',id:'booker',promise:'a@2021-04-21',status:'kept',quote:'q',date:'2026-11-13'}]}},{now:NOV14});
  const html=latestHTML(items,{now:NOV14});
  assert.match(html,/data-group="" aria-pressed="true">All<small>\d+<\/small>/);
  assert.match(html,/data-group="grade" aria-pressed="false"><span aria-hidden="true">🎓<\/span> Grades<small>1<\/small>/);
  assert.ok(html.indexOf('Still counting</h2>')<html.indexOf('Today, Nov 14')&&html.indexOf('Today, Nov 14')<html.indexOf('Yesterday, Nov 13'));
  const grades=latestHTML(items,{group:'grade',now:NOV14});
  assert.equal((grades.match(/class="lu-row"/g)||[]).length,1);assert.match(grades,/href="#marshall-word"/);
  assert.match(latestHTML([],{now:NOV14}),/Nothing new in the last 45 days/);
  const w={HOUSE:[{id:'a'}],SENATE:[{id:'b'}],DATA:{cands:[{id:'c'}],members:[{id:'b',short:'B'}]}};
  assert.deepEqual([...pagePeople(w).keys()],['a','b','c']);
});

test('mounted: the strip and the cards drawn at once from what the page has, again when the refresh\'s records arrive; hidden when empty',async()=>{
  const host={dataset:{},innerHTML:'',hidden:true},cards={dataset:{},innerHTML:'',hidden:true,addEventListener(){}};
  let answer;const live=new Promise(r=>answer=r);
  mountTicker(host,{research:{races:[]},log:[],ratings:null,people,fetchLive:()=>live});
  mountCards(cards,{research:{races:[]},log:[],ratings:null,people,portraits:{},fetchLive:()=>live});
  assert.equal(host.hidden,true,'nothing yet');assert.equal(cards.hidden,true);
  const today=new Date().toISOString().slice(0,10);
  answer({items:[{kind:'trade',subject:'ossoff',disclosed:today,type:'sale',ticker:'AAPL'},{kind:'filing',subject:'ossoff',filed:today,year:2025,worth:[1000,15000]}]});
  await live;await new Promise(r=>setTimeout(r,0));
  assert.equal(host.hidden,false);assert.match(host.innerHTML,/▼<\/span><b class="tk-sym">AAPL<\/b><span class="tk-d">Ossoff \(D-GA\)/);
  assert.equal(cards.hidden,false);assert.match(cards.innerHTML,/Net worth · .*Jon Ossoff.*\$1K–\$15K/s);
});

test('the refresh keeps each check\'s newest trades (with the date traded) and disclosures (with net worth), stamped with when first read',()=>{
  const now=NOV9;
  assert.deepEqual(TICKER_KINDS,['trades-house','trades-senate','trades-eulerpool','net-worth-house','net-worth-senate']);
  const trades=tickerRecent('trades-house','begich',{rows:[{id:'1',disclosed:'2026-11-05',traded:'2026-10-20',type:'purchase',ticker:'NVDA',amount:'$1,001 - $15,000',asset:'NVIDIA'},
    {id:'2',disclosed:'2026-09-01',type:'sale',ticker:'AAPL'},{id:'3',disclosed:'2026-11-07',type:'sale',ticker:null,asset:'US Treasury Note'}]},{now});
  assert.deepEqual(trades.map(x=>[x.id,x.disclosed,x.traded,x.ticker,x.asset]),[['3','2026-11-07',null,null,'US Treasury Note'],['1','2026-11-05','2026-10-20','NVDA',null]]);
  assert.deepEqual(tickerRecent('net-worth-senate','ossoff',{filed:'2026-10-25T00:00:00Z',year:2025},{now}),[{kind:'filing',subject:'ossoff',filed:'2026-10-25',year:2025,seen:null}]);
  assert.deepEqual(tickerRecent('net-worth-house','begich',{filed:'2026-10-25',year:2025,low:1100000,high:3600000,history:[{year:2025,low:1100000,high:3600000},{year:2024,low:900000,high:2400000}]},{now}),
    [{kind:'filing',subject:'begich',filed:'2026-10-25',year:2025,worth:[1100000,3600000],was:[900000,2400000],wasYear:2024,seen:null}],'the range, and the year before\'s');
  assert.deepEqual(tickerRecent('net-worth-senate','ossoff',{filed:'2026-05-15',year:2025},{now}),[],'an old filing');
  assert.deepEqual(TICKER_DAYS,{trade:45,filing:45},'the Latest updates page\'s 45 days');
  const merged=tickerMerge([trades,[{kind:'filing',subject:'ossoff',filed:'2026-11-08',year:2025}],[{kind:'trade',subject:'x',disclosed:'2026-09-20'}]],{now});
  assert.deepEqual(merged.map(x=>x.disclosed||x.filed),['2026-11-08','2026-11-07','2026-11-05'],'newest first; one past its days dropped');
  assert.ok(trades.every(x=>x.seen===null),'a check\'s first list');
  const later=now+6*36e5,again=tickerRecent('trades-house','begich',{rows:[{id:'4',disclosed:'2026-11-06',type:'purchase',ticker:'MSFT'},{id:'1',disclosed:'2026-11-05',type:'purchase',ticker:'NVDA'}]},{now:later,previous:trades});
  assert.deepEqual(again.map(x=>[x.id,x.seen]),[['4',new Date(later).toISOString()],['1',null]],'the new one stamped; the one on the last list keeps its stamp');
  const third=tickerRecent('trades-house','begich',{rows:[{id:'4',disclosed:'2026-11-06',type:'purchase',ticker:'MSFT'}]},{now:later+36e5,previous:again});
  assert.equal(third[0].seen,new Date(later).toISOString(),'read again: still the first time');
  const wider=tickerRecent('trades-house','begich',{rows:[{id:'4',disclosed:'2026-11-06',type:'purchase',ticker:'MSFT'},{id:'5',disclosed:'2026-10-10',type:'sale',ticker:'F'}]},{now:later,previous:third,stampNew:false});
  assert.deepEqual(wider.map(x=>[x.id,x.seen]),[['4',new Date(later).toISOString()],['5',null]],'a list rebuilt with a wider window: what\'s new to it isn\'t news');
  assert.deepEqual([tickerList('[{"kind":"trade"}]').v,tickerList({v:2,from:'x',items:[]}).from,tickerList('nonsense'),tickerList('{"v":2}')],[1,'x',null,null]);
});

test('the ticker endpoint reads the trades and annual reports already saved, once, and again when a check changes',async()=>{
  const db=openDatabase(':memory:');db.exec(fs.readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'));
  db.exec(`INSERT INTO metadata VALUES ('initialized','x'),('feeds','${feedSignature()}')`);
  const save=async(id,kind,subject,payload,at)=>{
    await statement(db,"INSERT OR IGNORE INTO jobs(id,kind,subject,args,status) VALUES(?,?,?,'{}','ready')",id,kind,subject).run();
    await statement(db,"INSERT INTO snapshots(job_id,run_id,payload,updated_at) VALUES(?,'r',?,?) ON CONFLICT(job_id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at",id,JSON.stringify(payload),at).run();
  };
  // Checks published before the ticker kept lists (or a report imported by hand): no list yet.
  await save('trades-senate:ossoff','trades-senate','ossoff',{rows:[{id:'a',disclosed:'2026-11-10',traded:'2026-08-01',type:'sale',ticker:'AAPL',amount:'$1,001 - $15,000'},{id:'b',disclosed:'2026-06-01',type:'sale',ticker:'X'}]},'2026-11-11T00:00:00Z');
  await save('net-worth-house:begich','net-worth-house','begich',{filed:'2026-10-20',year:2025,low:1e6,high:5e6,history:[{year:2024,low:5e5,high:1e6}]},'2026-11-01T00:00:00Z');
  await save('campaign:ossoff','campaign','ossoff',{receipts:1},'2026-11-01T00:00:00Z');
  // An old list (the first version's, a plain array) for a check: rebuilt, its item keeping its stamp.
  db.exec(`INSERT INTO metadata VALUES ('ticker:net-worth-house:begich','[{"kind":"filing","subject":"begich","filed":"2026-10-20","year":2025,"seen":"2026-11-01T05:00:00.000Z"}]')`);
  const first=await getTicker({DB:db},{now:NOV14});
  assert.deepEqual(first.items.map(x=>[x.kind,x.subject,x.disclosed||x.filed,x.seen]),[['trade','ossoff','2026-11-10',null],['filing','begich','2026-10-20','2026-11-01T05:00:00.000Z']],
    'from the saved checks; a trade past 45 days left out');
  assert.deepEqual([first.items[0].traded,first.items[1].worth,first.items[1].was],['2026-08-01',[1e6,5e6],[5e5,1e6]]);
  const kept=tickerList((await statement(db,"SELECT value FROM metadata WHERE key='ticker:trades-senate:ossoff'").first()).value);
  assert.deepEqual([kept.v,kept.from],[TICKER_VERSION,'2026-11-11T00:00:00Z'],'kept beside the check, with the snapshot\'s time');
  // Reports imported by hand later: the check's snapshot changes, and the new trade is news from now.
  await save('trades-senate:ossoff','trades-senate','ossoff',{rows:[{id:'c',disclosed:'2026-11-12',type:'purchase',ticker:'NVDA'},{id:'a',disclosed:'2026-11-10',traded:'2026-08-01',type:'sale',ticker:'AAPL'}]},'2026-11-14T12:00:00Z');
  const second=await getTicker({DB:db},{now:NOV14});
  assert.deepEqual(second.items.filter(x=>x.kind==='trade').map(x=>[x.id,x.seen]),[['c',new Date(NOV14).toISOString()],['a',null]]);
});

test('Eulerpool\'s daily list adds the trades it matched to members; one their own report also has shows once',()=>{
  const now=NOV9;
  const eu=tickerRecent('trades-eulerpool','Congress',{count:3,matched:3,people:2,byPerson:{
    begich:[{id:'2026-10-20|NVDA|purchase|1001|15000#1',traded:'2026-10-20',disclosed:'2026-11-05',type:'purchase',ticker:'NVDA',amount:'$1,001 - $15,000'},
      {id:'2026-10-21|AAPL|sale|1001|15000#1',traded:'2026-10-21',disclosed:'2026-11-06',type:'sale',ticker:'AAPL'}],
    ossoff:[{id:'2026-10-20|NVDA|purchase|1001|15000#1',traded:'2026-10-20',disclosed:'2026-11-04',type:'purchase',ticker:'NVDA'},{id:'old',traded:'2026-01-02',disclosed:'2026-02-01',type:'sale',ticker:'F'}]}},{now});
  assert.deepEqual(eu.map(x=>[x.subject,x.ticker,x.src]),[['begich','AAPL','eulerpool'],['begich','NVDA','eulerpool'],['ossoff','NVDA','eulerpool']],'every member, newest first; an old one dropped');
  assert.ok(eu.every(x=>x.seen===null),'its first list isn\'t news');
  assert.notEqual(eu[1].id,eu[2].id,'the same trade by two members stays two');
  const own=tickerRecent('trades-house','begich',{rows:[{id:'h1',traded:'2026-10-20',disclosed:'2026-11-05',type:'purchase',ticker:'NVDA'}]},{now});
  const merged=tickerMerge([own,eu],{now});
  assert.deepEqual(merged.map(x=>[x.subject,x.ticker,x.src||'own']),[['begich','AAPL','eulerpool'],['begich','NVDA','own'],['ossoff','NVDA','eulerpool']],'the copy of their own report\'s trade is dropped');
});

test('Conflicts of Interest scores and README site updates from news.json become cards',()=>{
  const now=Date.parse('2026-11-25T18:00:00Z'),people=new Map([['hickenlooper',{id:'hickenlooper',name:'John W. Hickenlooper',short:'Hickenlooper',party:'D',state:'CO',chamber:'S'}],['barr',{id:'barr',name:'Andy Barr',party:'R',state:'KY'}]]);
  const news={items:[{key:'conflict:hickenlooper:76',kind:'conflict',id:'hickenlooper',from:null,to:76,why:'2 interested organizations: Liberty Media, Chipotle Mexican Grill',date:'2026-11-25',seen:'2026-11-25T12:00:00Z'},
    {key:'conflict:barr:100',kind:'conflict',id:'barr',from:null,to:100,why:'nothing on their report',date:'2026-11-25',seen:'2026-11-25T12:00:00Z'},
    {key:'site:2026-11-19:x',kind:'site',date:'2026-11-19',headline:'Alaska is called',seen:'2026-11-25T12:00:00Z'}]};
  const items=newsItems(news,{now,people});
  const c=items.find(x=>x.kind==='conflict'&&x.id==='hickenlooper');
  assert.equal(c.href,'#hickenlooper-aboveboard');assert.equal(c.order,1,'a score with interested organizations before a clean 100');
  assert.match(cardHTML(c,{people}),/Ethics Record · Nov 25.*<div>Conflicts of Interest<\/div>.*Newly scored.*76 <small>of 100<\/small>.*Ties to 2 groups with business before their committees: Liberty Media, Chipotle Mexican Grill/s,'labeled with the score it\'s part of (Dec. 2, 2026); older wording rewritten');
  assert.match(cardHTML(items.find(x=>x.id==='barr'),{people}),/No ties to groups with business before their committees/);
  assert.match(c.parts[1],/^ Ethics Record: Conflicts of Interest 76 of 100 — Ties to 2 groups/);
  assert.equal(conflictWhy('1 interested organization: Acme'),'Ties to 1 group with business before their committees: Acme');
  assert.equal(conflictWhy('Ties to 3 groups with business before their committees: A, B, C'),'Ties to 3 groups with business before their committees: A, B, C','new wording kept');
  const s=items.find(x=>x.kind==='site');assert.equal(s.at,null,'a site update goes by its own date');
  assert.match(cardHTML(s,{people}),/Site update · Nov 19.*Alaska is called/s);
  assert.ok(cardItems(items).some(x=>x.kind==='site')&&cardItems(items).some(x=>x.kind==='conflict'));
});

test('the Latest updates cards\' arrows: up or down from the last result, green or red by what\'s better, neutral for money',async()=>{
  const {trendHTML,totalArrow,totalLine}=await import('../public/ticker.js');
  assert.match(trendHTML(0,9.8),/class="upd-trend good".*▲.*\+9\.8 pts/s);assert.match(trendHTML(20,8.9),/class="upd-trend bad".*▼.*−11\.1 pts/s);
  assert.match(trendHTML(5,5),/upd-trend same/);assert.equal(trendHTML(null,5),'');
  assert.match(totalArrow(374318,321319),/class="upd-trend money" role="img" aria-label="Up to \$374K total".*▲.*\$374K total/s);
  assert.equal(totalArrow(1000,0),'<span class="upd-new">New</span>');assert.equal(totalArrow(null,null),'');
  assert.match(totalLine(374318,321319,'for them this cycle'),/For them this cycle: \$374K, up from \$321K/);
  assert.match(totalLine(1000,0,'from Big Oil this cycle'),/The first from Big Oil this cycle/);
  const now=Date.parse('2026-11-25T18:00:00Z'),seen='2026-11-25T12:00:00Z',ppl=new Map([['barr',{id:'barr',name:'Andy Barr',party:'R',state:'KY'}],['self',{id:'self',name:'Keith Self',party:'R',state:'TX',chamber:'H',district:3}]]);
  const items=newsItems({items:[{key:'grade:barr:peoplefirst:0>9.8',kind:'grade',id:'barr',grade:'peoplefirst',from:0,to:9.8,fromLetter:'F',toLetter:'F',why:'8 more scored actions',date:'2026-11-25',seen},
    {key:'lobby:C1:2026-10-07:1500',kind:'lobby',tracker:'oil',trackers:['oil'],pac:'CHEVRON PAC',cmte:'C1',amount:1500,date:'2026-10-07',ids:['self'],total:5500,was:4000,seen},
    {key:'sp:C2:H1:S:2026-11-13',kind:'superpac',tracker:'tech',spender:'THINK BIG',cmte:'C2',cand:'H1',name:'HORSFORD, STEVEN',party:'D',seat:'H-NV-04',so:'S',amount:52998.88,date:'2026-11-13',total:374318,was:321319,seen}]},{now,people:ppl});
  const card=k=>cardHTML(items.find(x=>x.kind===k),{people:ppl});
  assert.match(card('grade'),/<small>9\.8%<\/small><span class="upd-trend good"/);
  assert.match(card('lobby'),/\$2K<span class="upd-trend money".*From Big Oil this cycle: \$6K, up from \$4K/s);
  assert.match(card('superpac'),/\$53K<span class="upd-trend money".*For them this cycle: \$374K, up from \$321K/s);
});
