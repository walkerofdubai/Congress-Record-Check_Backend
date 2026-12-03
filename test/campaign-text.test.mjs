import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {electionDay,campaignSite,campaignYears,pageText,dropRepeated,issueLinks,indexPath,wayback,readCampaign,fecFacts,scriptText,savedIssuePages,retryable,WaybackDown} from '../scripts/collect-campaign-text.mjs';

test('election days and the years someone was on the ballot',()=>{
  assert.deepEqual([2016,2018,2020,2022,2024,2026].map(electionDay),['2016-11-08','2018-11-06','2020-11-03','2022-11-08','2024-11-05','2026-11-03']);
  // The FEC's years; a sitting House member's even years since they took office as well; a senator's seat years.
  assert.deepEqual(campaignYears({fecYears:[1996,2002,2008,2014,2020,2026],chamber:'S',inOffice:true},2016,2026),[2020,2026]);
  assert.deepEqual(campaignYears({fecYears:[2026],chamber:'H',inOffice:true,since:'U.S. Representative since January 2021'},2016,2026),[2020,2022,2024,2026]);
  // State legislature races (Dec. 2, 2026): the election years they served in, odd ones where the state votes then.
  assert.deepEqual(campaignYears({fecYears:[2026],chamber:'S',stateLegYears:[2018,2026],stateLeg:['Texas House of Representatives, District 50, 2023–present']},2016,2026),[2018,2020,2022,2024,2026]);
  assert.deepEqual(campaignYears({fecYears:[2026],chamber:'S',stateLegYears:[2018,2024],stateLeg:['Virginia House of Delegates, 2018–2024']},2016,2026),[2017,2019,2021,2023,2026]);
  assert.deepEqual(campaignYears({fecYears:[2026],chamber:'H',stateLegYears:[2014,2018],stateLeg:['West Virginia Senate, 2016–2019']},2016,2026),[2016,2018,2026],'West Virginia votes in even years');
  assert.deepEqual(campaignYears({fecYears:[2026],chamber:'S',stateLegYears:[2018,2024],stateLeg:'TX'},2016,2026),[2018,2020,2022,2024,2026],'the state code, as data/config.json has it');
  assert.deepEqual(campaignYears({fecYears:[2026],chamber:'S',stateLegYears:[2018,2024],stateLeg:'VA'},2016,2026),[2017,2019,2021,2023,2026]);
  assert.deepEqual(campaignYears({chamber:'S',seat:'Class 3 · on the ballot November 3, 2028',inOffice:true},2016,2026),[2016,2022]);
  assert.deepEqual(campaignYears({chamber:'S',inOffice:false,cycle:2026},2016,2026),[2026]);
});

test('campaign websites: from config or the FEC, never an official .gov site or a social media page',()=>{
  assert.deepEqual(campaignSite('WWW.SUSANCOLLINS.COM'),{root:'https://www.susancollins.com/',page:null,host:'susancollins.com'});
  assert.deepEqual(campaignSite('https://baisleyforsenate.com/issues/'),{root:'https://baisleyforsenate.com/',page:'https://baisleyforsenate.com/issues/',host:'baisleyforsenate.com'});
  for(const u of ['https://collins.house.gov/about','https://www.ricketts.senate.gov/','https://www.facebook.com/p/Eric-Flores','https://secure.actblue.com/donate/x','',null,'not an address'])assert.equal(campaignSite(u),null,String(u));
});

const HOME=`<html><head><title>Jon for Senate</title><script>var x=1</script></head><body>
<nav><a href="/">Home</a><a href="/issues">Issues</a><a href="/donate">Donate</a></nav>
<header><h1>Jon Smith for Senate</h1></header>
<p>Jon is running to put working families first and to clean up Washington.</p>
<a href="https://www.jonforsenate.com/issues/">On the Issues</a> <a href="/about">About Jon</a> <a href="/news/123">News</a>
<a href="https://other.org/issues">Elsewhere</a> <a href="/priorities?utm=1#top">Our Priorities</a> <a href="/files/plan.pdf">Plan (PDF)</a>
<form><input name="email"><button>Sign up</button></form>
<footer><p>Paid for by Jon for Senate. All rights reserved.</p></footer></body></html>`;
const ISSUES=`<html><head><title>Issues</title></head><body><h2>Where Jon stands</h2>
<a href="/issues/stock-trading">Ban stock trading</a><a href="/issues/health-care">Health care</a><a href="/volunteer">Volunteer</a>
<p>Jon will fight for the people of our state every single day.</p></body></html>`;
const STOCKS=`<html><head><title>Ban stock trading</title></head><body><h2>Ban Congressional Stock Trading</h2>
<p>As Senator, Jon will vote to ban members of Congress from trading individual stocks.</p>
<ul><li>Jon will introduce a bill to require blind trusts.</li><li>Short.</li></ul>
<p>Donate today to support the campaign.</p><p>Jon will fight for the people of our state every single day.</p></body></html>`;

test('a page as text: headings and paragraphs, without scripts, menus, forms, footers or donate lines',()=>{
  const t=pageText(HOME);
  assert.equal(t.title,'Jon for Senate');
  assert.equal(t.text,'## Jon Smith for Senate\nJon is running to put working families first and to clean up Washington.');
  assert.equal(pageText(STOCKS).text,'## Ban Congressional Stock Trading\nAs Senator, Jon will vote to ban members of Congress from trading individual stocks.\n- Jon will introduce a bill to require blind trusts.\nJon will fight for the people of our state every single day.');
  assert.equal(pageText('<p>Tom&rsquo;s plan &amp; the &#8220;deal&#8221; costs $5&nbsp;million now</p>').text,'Tom’s plan & the “deal” costs $5 million now');
  // A line most pages of a campaign repeat is the site's, not a position.
  const pages=dropRepeated([{text:'## A\nJon will fight for the people.\nOne'},{text:'## B\nJon will fight for the people.\nTwo'},{text:'## C\nJon will fight for the people.\nThree'}]);
  assert.deepEqual(pages.map(p=>p.text),['## A\nOne','## B\nTwo','## C\nThree']);
});

test('the links to where they stand: same site, issue pages first, no donate, news, files or other sites',()=>{
  // (/issues and https://www.jonforsenate.com/issues/ are one page)
  assert.deepEqual(issueLinks(HOME,'https://jonforsenate.com/').map(l=>l.url),['https://jonforsenate.com/issues','https://jonforsenate.com/priorities']);
  assert.deepEqual(issueLinks(ISSUES,'https://jonforsenate.com/issues',{under:'/issues'}).map(l=>l.url),['https://jonforsenate.com/issues/stock-trading','https://jonforsenate.com/issues/health-care']);
  assert.deepEqual(['https://x.com/issues','https://x.com/our-priorities','https://x.com/issues/health','https://x.com/about'].map(indexPath),['/issues','/our-priorities',null,null]);
});

// A pretend Wayback Machine: saved copies of a few pages, and the requests made to it.
function fakeWayback(saved){
  const calls=[];
  const fetch=async u=>{u=new URL(String(u));calls.push(u.href);
    if(u.pathname==='/cdx/search/cdx'&&u.searchParams.get('matchType')==='domain'){const host=u.searchParams.get('url'),to=u.searchParams.get('to');
      const keys=Object.keys(saved).filter(k=>k.startsWith(host)&&/issue|priorit|plan|stand/i.test(k)&&saved[k].some(s=>s.ts.slice(0,8)<=to));
      return keys.length?Response.json([['original'],...keys.map(k=>[`https://${k}`])]):new Response('',{status:200});}
    if(u.pathname==='/cdx/search/cdx'){const page=u.searchParams.get('url').replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''),to=u.searchParams.get('to');
      const hits=(saved[page]||[]).filter(s=>s.ts.slice(0,8)<=to&&s.ts.slice(0,8)>=u.searchParams.get('from'));
      // (with no saved copy, an empty answer, as the Wayback Machine can send)
      return hits.length?Response.json([['timestamp','original'],...hits.map(s=>[s.ts,`https://${page}`])]):new Response('',{status:200});}
    const m=/^\/web\/(\d{14})id_\/https?:\/\/(?:www\.)?(.+?)\/?$/.exec(u.pathname);
    const hit=m&&(saved[m[2]]||[]).find(s=>s.ts===m[1]);
    return hit?new Response(hit.html,{status:200}):new Response('',{status:404});};
  return {fetch,calls};
}

test('one campaign read from the Wayback Machine: the last copy before election day, its issue pages and those under them',async()=>{
  const cache=fs.mkdtempSync(path.join(os.tmpdir(),'wayback-'));
  const w=fakeWayback({
    'jonforsenate.com':[{ts:'20200915120000',html:HOME.replace('working families','farmers')},{ts:'20201101120000',html:HOME},{ts:'20201210120000',html:'<p>After the election, a thank-you page only.</p>'}],
    'jonforsenate.com/issues':[{ts:'20201020000000',html:ISSUES}],
    'jonforsenate.com/issues/stock-trading':[{ts:'20200801000000',html:STOCKS}],
  });
  const c=await readCampaign(wayback({fetch:w.fetch},{wait:0,cache}),campaignSite('jonforsenate.com'),2020);
  assert.deepEqual([c.saved,c.capture.date,c.electionDay],[true,'2020-11-01','2020-11-03']);
  assert.deepEqual(c.pages.map(p=>[p.date,new URL(p.original).pathname]),[['2020-11-01','/'],['2020-10-20','/issues'],['2020-08-01','/issues/stock-trading']]);
  assert.match(c.pages[0].text,/working families first/);
  assert.match(c.pages[2].text,/ban members of Congress from trading individual stocks/);
  assert.equal(c.pages[0].url,'https://web.archive.org/web/20201101120000/https://jonforsenate.com');
  // Pages that were never saved are listed, not invented.
  assert.deepEqual(c.notSaved,['https://jonforsenate.com/issues/health-care','https://jonforsenate.com/priorities']);
  // A second read comes from the pages kept on this computer.
  const before=w.calls.filter(u=>u.includes('id_')).length;
  await readCampaign(wayback({fetch:w.fetch},{wait:0,cache}),campaignSite('jonforsenate.com'),2020);
  assert.equal(w.calls.filter(u=>u.includes('id_')).length,before);
  // No copy before election day: said so.
  const none=await readCampaign(wayback({fetch:w.fetch},{wait:0,cache}),campaignSite('jonforsenate.com'),2016);
  assert.deepEqual([none.saved,none.pages],[false,[]]);
  fs.rmSync(cache,{recursive:true,force:true});
});

test('the FEC: every campaign of theirs, House and Senate, with its years and committee website, only with a key',async()=>{
  assert.equal(await fecFacts({fecCmte:'C1',fecCand:'S1'},{}),null);
  const env={FEC_API_KEY:'k',fetch:async u=>{u=new URL(String(u));
    if(u.pathname==='/v1/candidates/')return Response.json({results:[{candidate_id:'S1',name:'SMITH, JON'},{candidate_id:'H1',name:'SMITH, JONATHAN R.'},{candidate_id:'H9',name:'SMITH, MARY'}]});
    if(u.pathname==='/v1/candidate/S1/')return Response.json({results:[{election_years:[2026]}]});
    if(u.pathname==='/v1/candidate/H1/')return Response.json({results:[{election_years:[2020,2022,2024]}]});
    if(u.pathname==='/v1/candidate/S1/committees/')return Response.json({results:[{committee_id:'C1',website:'WWW.JONFORSENATE.COM'}]});
    if(u.pathname==='/v1/candidate/H1/committees/')return Response.json({results:[{committee_id:'C2'}]});
    if(u.pathname==='/v1/committee/C2/')return Response.json({results:[{website:'jonforcongress.com'}]});
    return new Response('',{status:404});}};
  // Mary Smith, of the same state, is someone else.
  assert.deepEqual(await fecFacts({name:'Jon Smith',state:'IA',fecCmte:'C1',fecCand:'S1'},env),{websites:['WWW.JONFORSENATE.COM','jonforcongress.com'],years:[2020,2022,2024,2026],candidacies:['S1','H1']});
});

test('pages drawn by scripts, accordion headings, short points, and a splash page before election day',async()=>{
  const next=`<html><body><div id="root"></div><script id="__NEXT_DATA__" type="application/json">{"props":{"page":{"body":"<p>Jon will vote to ban members of Congress from trading individual stocks.</p>","cta":"Donate now to keep our campaign strong this fall","css":".x{color:red}"}}}</script></body></html>`;
  assert.deepEqual(scriptText(next),['Jon will vote to ban members of Congress from trading individual stocks.']);
  assert.equal(pageText(next).text,'Jon will vote to ban members of Congress from trading individual stocks.');
  assert.equal(pageText('<form id="aspnetForm"><button>Health Care</button><div><p>Jon will protect Medicare and Social Security.</p></div><ul><li>Protect Social Security</li></ul><input type="submit" value="Go"></form>').text,'## Health Care\nJon will protect Medicare and Social Security.\n- Protect Social Security');
  assert.deepEqual(savedIssuePages(['https://jonforsenate.com/on-the-issues/','https://www.jonforsenate.com/issues/health?x=1','https://jonforsenate.com/news/plan-for-today','https://other.com/issues','https://jonforsenate.com/a/b/c/d/issues'],'https://jonforsenate.com/').map(l=>l.url),['https://jonforsenate.com/on-the-issues']);
  // The last copy is a vote reminder and the issues page isn't linked from it: the copy from three weeks before, and
  // the saved issues page, are read instead.
  const cache=fs.mkdtempSync(path.join(os.tmpdir(),'wayback-'));
  const w=fakeWayback({
    'jonforsenate.com':[{ts:'20201005120000',html:'<h1>Jon for Senate</h1><p>Jon is running to put working families first, to lower costs for families and to clean up Washington. '.repeat(8)+'</p>'},{ts:'20201102120000',html:'<p>Election Day is November 3rd. Find your polling place now.</p>'}],
    'jonforsenate.com/where-jon-stands':[{ts:'20200901000000',html:STOCKS}],
  });
  const c=await readCampaign(wayback({fetch:w.fetch},{wait:0,cache}),campaignSite('jonforsenate.com'),2020);
  assert.deepEqual(c.pages.map(p=>[p.date,new URL(p.original).pathname]),[['2020-10-05','/'],['2020-09-01','/where-jon-stands']]);
  fs.rmSync(cache,{recursive:true,force:true});
});

test('a slow Wayback Machine: tried again, and a page it never sends is listed as not read while the rest are kept',async()=>{
  const cache=fs.mkdtempSync(path.join(os.tmpdir(),'wayback-'));
  const w=fakeWayback({
    'jonforsenate.com':[{ts:'20201101120000',html:HOME}],
    'jonforsenate.com/issues':[{ts:'20201020000000',html:ISSUES}],
    'jonforsenate.com/issues/stock-trading':[{ts:'20200801000000',html:STOCKS}],
  });
  const slow=()=>Object.assign(new Error('The operation was aborted due to timeout'),{name:'TimeoutError'});
  let homeTries=0;
  const fetch=async u=>{const s=String(u);
    // The homepage's list of copies times out twice before it answers; the health-care page never answers.
    if(s.includes('/cdx/')&&!s.includes('matchType')&&/url=https%3A%2F%2Fjonforsenate\.com%2F&/.test(s)&&homeTries++<2)throw slow();
    if(s.includes('health-care'))throw slow();
    return w.fetch(u);};
  const c=await readCampaign(wayback({fetch},{wait:0,cache}),campaignSite('jonforsenate.com'),2020);
  assert.ok(homeTries>=3,`${homeTries}`);
  assert.deepEqual(c.pages.map(p=>new URL(p.original).pathname),['/','/issues','/issues/stock-trading']);
  assert.deepEqual(c.unread,['https://jonforsenate.com/issues/health-care']);
  // The answers it did get are kept, so a second read asks only for the page it didn't get.
  const asked=[];await readCampaign(wayback({fetch:async u=>{asked.push(String(u));return fetch(u);}},{wait:0,cache}),campaignSite('jonforsenate.com'),2020);
  assert.ok(asked.length&&asked.every(u=>u.includes('health-care')),asked.join('\n'));
  // What is tried again: timeouts, dropped connections, 429 and 5xx; not a 404 or a refused address.
  assert.deepEqual([slow(),new TypeError('fetch failed'),{statusCode:429},{statusCode:503},{statusCode:404},new Error('Unapproved data source')].map(retryable),[true,true,true,true,false,false]);
  fs.rmSync(cache,{recursive:true,force:true});
});

test('a Wayback Machine that stops answering: the run stops instead of waiting for hours, and a slow site search is asked once',async()=>{
  const cache=fs.mkdtempSync(path.join(os.tmpdir(),'wayback-'));
  let calls=0;const wb=wayback({fetch:async()=>{calls++;throw Object.assign(new Error('timeout'),{name:'TimeoutError'});}},{wait:0,cache});
  // A site search that fails isn't asked again for that site.
  await assert.rejects(wb.issuePages('slow.com','2019-01-01','2020-11-03'));
  assert.equal(await wb.issuePages('slow.com','2021-01-01','2022-11-08'),null);
  assert.equal(calls,3);
  // Each request is tried 3 times; after 5 failed requests in a row, WaybackDown.
  for(let i=0;i<3;i++)await assert.rejects(wb.last(`https://slow.com/p${i}`,'2020-01-01','2020-11-03'),e=>e.name==='TimeoutError');
  await assert.rejects(wb.last('https://slow.com/p9','2020-01-01','2020-11-03'),e=>e instanceof WaybackDown);
  assert.equal(retryable(new WaybackDown()),false);
  fs.rmSync(cache,{recursive:true,force:true});
});

test('--everyone adds every senator, House member and member-elect once, whoever has no campaign text first', async()=>{
  const {campaignPeople}=await import('../scripts/collect-campaign-text.mjs');
  const files={research:{members:[{id:'ossoff',name:'Jon Ossoff',chamber:'S'}],cands:[{id:'cand',name:'A Candidate'}]},
    senate:{senators:[{id:'ossoff',name:'Jon Ossoff',class:2},{id:'warren',name:'Elizabeth Warren',class:1,since:'2013-01-03'}]},
    house:{members:[{id:'quigley',name:'Mike Quigley',seat:'IL-5',since:'2009-04-07'}]},elect:{members:[{id:'carl',name:'Jerry Carl',seat:'AL-1',district:1,elect:true}]},
    config:{people:[{id:'warren',campaignSite:'elizabethwarren.com'}]}};
  assert.deepEqual(campaignPeople(files).map(p=>p.id),['ossoff','cand'],'the full profiles only, as before');
  const all=campaignPeople(files,{everyone:true,has:id=>id==='ossoff'});
  assert.deepEqual(all.map(p=>p.id),['cand','warren','quigley','carl','ossoff']);
  const by=Object.fromEntries(all.map(p=>[p.id,p]));
  assert.deepEqual([by.warren.chamber,by.warren.seat,by.warren.inOffice,by.warren.campaignSite],['S','Class 1',true,'elizabethwarren.com']);
  assert.deepEqual([by.quigley.chamber,by.quigley.inOffice],['H',true]);
  assert.deepEqual([by.carl.chamber,by.carl.inOffice],['H',false]);
  assert.deepEqual(campaignPeople(files,{everyone:true,only:'quigley'}).map(p=>p.id),['quigley']);
  assert.deepEqual(campaignPeople(files,{everyone:true,only:'quigley, carl'}).map(p=>p.id),['quigley','carl'],'several, comma-separated');
});

test('the FEC: a request it doesn\'t answer (its hourly allowance used up) makes the answer busy, not "no website"',async()=>{
  const {fecFacts}=await import('../scripts/collect-campaign-text.mjs');
  const answers=(search)=>({FEC_API_KEY:'k',fetch:async u=>{u=new URL(String(u));
    if(u.pathname==='/v1/candidates/')return search();
    if(u.pathname==='/v1/candidate/S1/')return Response.json({results:[{election_years:[2026]}]});
    if(u.pathname==='/v1/candidate/S1/committees/')return Response.json({results:[{committee_id:'C1',website:'jonforsenate.com'}]});
    return new Response('',{status:404});}});
  const p={name:'Jon Smith',state:'IA',fecCand:'S1'};
  assert.deepEqual(await fecFacts(p,answers(()=>new Response('',{status:429}))),{websites:['jonforsenate.com'],years:[2026],candidacies:['S1'],busy:true});
  assert.deepEqual(await fecFacts(p,answers(()=>new Response('',{status:503}))),{websites:['jonforsenate.com'],years:[2026],candidacies:['S1'],busy:true});
  // A 404 is an answer: nothing there.
  assert.deepEqual(await fecFacts(p,answers(()=>new Response('',{status:404}))),{websites:['jonforsenate.com'],years:[2026],candidacies:['S1']});
});

test('the FEC lookup: spaced out, waits when the hour\'s allowance is used up, keeps its answers, and gives up after its tries',async()=>{
  const {fecLookup}=await import('../scripts/collect-campaign-text.mjs');
  const cache=fs.mkdtempSync(path.join(os.tmpdir(),'fec-'));
  let calls=0,refuse=2;const logs=[];
  const env={FEC_API_KEY:'k',fetch:async u=>{calls++;u=new URL(String(u));
    if(refuse>0){refuse--;return new Response('',{status:429});}
    if(u.pathname==='/v1/candidates/')return Response.json({results:[]});
    if(u.pathname==='/v1/candidate/S1/')return Response.json({results:[{election_years:[2024]}]});
    if(u.pathname==='/v1/candidate/S1/committees/')return Response.json({results:[{committee_id:'C1',website:'jon.com'}]});
    return new Response('',{status:404});}};
  const fl=fecLookup(env,{wait:0,pause:1,tries:3,cache,log:m=>logs.push(m)});
  const jon={id:'jon',name:'Jon Smith',state:'IA',fecCand:'S1'};
  assert.deepEqual(await fl.facts(jon),{websites:['jon.com'],years:[2024],candidacies:['S1']});
  assert.equal(logs.filter(l=>/waiting/.test(l)).length,2,'waited twice, then it answered');
  const n=calls;assert.deepEqual(await fl.facts(jon),{websites:['jon.com'],years:[2024],candidacies:['S1']});
  assert.equal(calls,n,'the second time comes from what was kept');
  assert.ok(fs.existsSync(path.join(cache,'jon.json')));
  // It never answers again: after its tries the rest go without it, asking nothing, and nothing is kept for them.
  refuse=Infinity;
  const ann={id:'ann',name:'Ann Lee',state:'IA',fecCand:'S2'};
  assert.equal((await fl.facts(ann)).busy,true);assert.equal(fl.gaveUp,true);
  const m=calls;assert.equal((await fl.facts({id:'bo',name:'Bo Lee',state:'IA',fecCand:'S3'})).busy,true);assert.equal(calls,m);
  assert.ok(!fs.existsSync(path.join(cache,'ann.json')));
  assert.equal(await fecLookup({},{cache}).facts(jon),null,'no key, no FEC');
  fs.rmSync(cache,{recursive:true,force:true});
});

test('a run with --from 2022 keeps the campaigns before 2022 that were read before',async()=>{
  const {keepEarlier}=await import('../scripts/collect-campaign-text.mjs');
  const c=(year,site)=>({year,site,saved:true,pages:[{url:site}],posts:[]});
  const before={sites:['https://electjon.com/'],years:[2017,2020,2026],campaigns:[c(2017,'https://electjon.com/'),c(2020,'https://electjon.com/'),c(2026,'https://old.com/')]};
  const now=keepEarlier(before,{from:2022,to:2026,years:[2026],sites:['https://electjon.com/'],campaigns:[c(2026,'https://electjon.com/')]});
  assert.deepEqual(now.years,[2017,2020,2026]);
  assert.deepEqual(now.campaigns.map(x=>`${x.year} ${x.site}`),['2017 https://electjon.com/','2020 https://electjon.com/','2026 https://electjon.com/'],'the years this run read are replaced');
  assert.deepEqual(now.sites,['https://electjon.com/']);
  assert.deepEqual(keepEarlier(null,{from:2022,to:2026,years:[2024],sites:[],campaigns:[]}),{years:[2024],sites:[],campaigns:[]});
});

test('a site listed as not theirs (another candidate with the same name) is never kept for them',async()=>{
  const {keepEarlier,notTheirs}=await import('../scripts/collect-campaign-text.mjs');
  const not=notTheirs({notCampaignSites:['https://rickallenforcongress.com/','www.other.org']});
  assert.deepEqual([...not],['rickallenforcongress.com','other.org']);
  assert.equal(notTheirs({}).size,0);
  const c=(year,site)=>({year,site,saved:true,pages:[{url:site}],posts:[]});
  const before={sites:['https://www.rickwallenforcongress.com/','https://rickallenforcongress.com/'],years:[2016,2018],campaigns:[c(2016,'https://www.rickwallenforcongress.com/'),c(2016,'https://rickallenforcongress.com/')]};
  const now=keepEarlier(before,{from:2022,to:2026,years:[2024],sites:[],campaigns:[],not});
  assert.deepEqual(now.campaigns.map(x=>x.site),['https://www.rickwallenforcongress.com/'],'what was saved from it is dropped');
  assert.deepEqual(now.sites,['https://www.rickwallenforcongress.com/']);
  const people=JSON.parse(fs.readFileSync(new URL('../data/config.json',import.meta.url),'utf8')).people;
  assert.deepEqual(people.find(p=>p.id==='allen').notCampaignSites,['https://rickallenforcongress.com/'],'a Georgia 2nd District candidate, not Rep. Rick W. Allen (12th)');
  for(const id of ['scholten','salinas'])assert.deepEqual(people.find(p=>p.id===id).notCampaignSites,['https://jasonminnicozzi.com/'],'a North Carolina state senate candidate');
});
