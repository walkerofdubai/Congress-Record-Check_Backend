// The weekly 2028 announcements scan: the checks every item passes before it waits for review, matching people to
// profiles (namesakes), and what an approval writes. Real roster and the real data/race-2028.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from '../scripts/scan-2028.mjs';
import {JOBS} from '../scripts/autopilot.mjs';

const read=f=>JSON.parse(fs.readFileSync(new URL(`../${f}`,import.meta.url),'utf8'));
const people=read('data/race-2028.json');
const roster=S.rosterFrom({senate:read('public/senate.json'),house:read('public/house.json'),elect:read('public/members-elect.json')});
const win={from:'2026-12-01',to:'2026-12-09'};
// A fake web: each URL gives a status and a page.
const web=pages=>async url=>{const p=pages[url]||{status:404,body:''};return {ok:p.status<300,status:p.status,text:async()=>p.body};};
const empty={queue:{items:[]},reviews:{decisions:[]},congress:{seats:[]}};

test('a daily job in autopilot (Dec. 10, 2026), with the other daily jobs ahead of the FEC chain',()=>{
  const j=JOBS.find(j=>j.key==='race-2028-scan'),order=JOBS.map(j=>j.key);
  assert.equal(j.when,'day');
  assert.deepEqual(j.steps,[['scripts/scan-2028.mjs']]);
  assert.ok(order.indexOf('race-2028-scan')<order.indexOf('corporate-pacs'));
  // The Pulse pull for the Top 3 issues, daily too, with the Top 3 rebuilt after it.
  assert.equal(JOBS.find(j=>j.key==='pulse-congress').when,'day');
  assert.ok(order.indexOf('pulse-congress')<order.indexOf('top-issues'));
});

test('every item needs a kind, a dated news link in the window, and their own words where the rule asks',()=>{
  const ok={kind:'considering',name:'Jane Doe',party:'D',quote:'I am thinking about it.',date:'2026-12-05',source:'AP',url:'https://apnews.com/x'};
  assert.equal(S.problem(ok,win),null);
  assert.match(S.problem({...ok,url:'https://en.wikipedia.org/wiki/2028'},win),/Wikipedia/);
  assert.match(S.problem({...ok,quote:''},win),/own words/,'Considering needs a quote of theirs (Rule 2)');
  assert.equal(S.problem({...ok,kind:'media',quote:''},win),null,'Media speculated needs none (Rule 3)');
  assert.match(S.problem({...ok,date:'2026-11-02'},win),/outside/);
  assert.match(S.problem({...ok,date:'2026-12-20'},win),/outside/,'never a future date');
  assert.match(S.problem({...ok,kind:'declared'},win),/unknown kind/);
  assert.match(S.problem({...ok,kind:'retiring',chamber:'house',state:'IL'},win),/district/);
  assert.match(S.problem({...ok,url:'http://x.com'},win),/link/);
});

test('profiles: first name, last name and state must match one person; a namesake is flagged, never linked',()=>{
  assert.deepEqual(S.matchPerson({name:'Mark Kelly',kind:'considering'},roster),{id:'kelly'});
  // Same last name, different first name: the usual trap.
  const m=S.matchPerson({name:'Megyn Kelly',kind:'media'},roster);
  assert.equal(m.id,undefined);
  assert.ok(m.namesake.some(n=>n.startsWith('Mark Kelly')));
  // A House retirement must match the district too; nicknames in quotes count as first names.
  assert.deepEqual(S.matchPerson({name:'Bobby Scott',kind:'retiring',chamber:'house',state:'VA',district:3},roster),{id:'scottva'});
  assert.equal(S.matchPerson({name:'Bobby Scott',kind:'retiring',chamber:'house',state:'VA',district:5},roster).id,undefined);
  assert.deepEqual(S.matchPerson({name:'Hank Johnson',kind:'retiring',chamber:'house',state:'GA',district:4},roster),{id:'hjohnson'});
  // State keeps two Johnsons apart; the senator from Wisconsin is not the Speaker.
  assert.deepEqual(S.matchPerson({name:'Ron Johnson',kind:'retiring',chamber:'senate',state:'WI'},roster),{id:'johnson'});
  assert.equal(S.matchPerson({name:'Mike Johnson',kind:'retiring',chamber:'senate',state:'WI'},roster).id,undefined);
  // Short first names: Chuck is Charles E. Schumer (found in the Dec. 9 dry run on real news), Mike is not Mark.
  assert.deepEqual(S.matchPerson({name:'Chuck Schumer',kind:'retiring',chamber:'senate',state:'NY'},roster),{id:'schumer'});
  assert.equal(S.matchPerson({name:'Mike Kelly',kind:'running',chamber:'senate',state:'AZ'},roster).id,undefined);
  // A challenger with no seat in Congress has no profile.
  assert.deepEqual(S.matchPerson({name:'Pat Nobody',kind:'challenger',chamber:'senate',state:'NY'},roster),{});
});

test('screening: a dead link or a page that doesn\'t name them is dropped; a paywall is kept and marked',async()=>{
  const items=[
    {kind:'retiring',name:'Danny K. Davis',party:'D',chamber:'house',state:'IL',district:7,quote:'I will not seek re-election.',date:'2026-12-04',source:'Sun-Times',url:'https://a.test/davis'},
    {kind:'challenger',name:'Pat Nobody',party:'R',chamber:'senate',state:'GA',date:'2026-12-05',source:'AJC',url:'https://a.test/gone'},
    {kind:'challenger',name:'Sam Other',party:'D',chamber:'senate',state:'NC',date:'2026-12-05',source:'WRAL',url:'https://a.test/wrong'},
    {kind:'media',name:'Jane Roe',party:'R',date:'2026-12-06',source:'NYT',url:'https://a.test/paywall'},
    {kind:'media',name:'Josh Shapiro',party:'D',date:'2026-12-06',source:'Politico',url:'https://a.test/shapiro'},
    {kind:'considering',name:'Josh Shapiro',party:'D',quote:'I am taking a hard look at it.',date:'2026-12-06',source:'Politico',url:'https://a.test/shapiro'},
    {kind:'considering',name:'Mark Kelly',party:'D',quote:'Still thinking.',date:'2026-12-06',source:'CNN',url:'https://a.test/kelly'},
  ];
  const fetchFn=web({'https://a.test/davis':{status:200,body:'<p>Rep. Danny Davis says he will retire</p>'},
    'https://a.test/wrong':{status:200,body:'An article about something else'},'https://a.test/paywall':{status:403,body:''},
    'https://a.test/shapiro':{status:200,body:'Shapiro weighs 2028'},'https://a.test/kelly':{status:200,body:'Kelly'}});
  const r=await S.screen(items,{...win,people,roster,fetchFn,...empty});
  const why=Object.fromEntries(r.dropped.map(d=>[`${d.item.name}|${d.item.kind}`,d.why]));
  assert.match(why['Pat Nobody|challenger'],/gone \(404\)/);
  assert.match(why['Sam Other|challenger'],/doesn't name them/);
  assert.match(why['Josh Shapiro|media'],/already on the page/,'Shapiro is already Media speculated');
  assert.match(why['Mark Kelly|considering'],/already on the page/,'Kelly is already Considering');
  const kept=Object.fromEntries(r.kept.map(k=>[`${k.name}|${k.kind}`,k]));
  assert.equal(kept['Danny K. Davis|retiring'].id,'ddavis');
  assert.equal(kept['Jane Roe|media'].link,'not read (403)');
  assert.ok(kept['Josh Shapiro|considering'],'his own words move him up from Media speculated');
  assert.deepEqual(r.queue.items.map(x=>x.n),[1,2,3]);
  // Run again: nothing is queued twice.
  const again=await S.screen(items,{...win,people,roster,fetchFn,...empty,queue:r.queue});
  assert.equal(again.kept.length,0);
});

test('approving: presidential items go in data/race-2028.json, congressional ones in the map\'s seats list; decided ones never return',async()=>{
  const queue={items:[
    {n:1,kind:'considering',name:'Josh Shapiro',party:'D',role:'Governor of Pennsylvania',quote:'I am taking a hard look at it.',date:'2026-12-06',source:'Politico',url:'https://a.test/shapiro'},
    {n:2,kind:'retiring',name:'Danny K. Davis',id:'ddavis',party:'D',chamber:'house',state:'IL',district:7,quote:'I will not seek re-election.',date:'2026-12-04',source:'Sun-Times',url:'https://a.test/davis'},
    {n:3,kind:'off',name:'Mark Kelly',party:'D',quote:'I am not running.',date:'2026-12-07',source:'CNN',url:'https://a.test/kelly2'},
    {n:4,kind:'media',name:'Tom Cotton',party:'R',date:'2026-12-07',source:'Axios',url:'https://a.test/cotton'},
  ]};
  const d=S.decide(queue,{decisions:[]},[1,2,3,4],'approved','2026-12-09');
  const congress={senate:{FL:{name:'kept as is'}},seats:[]};
  const out=S.applyApproved(d.chosen,people,congress,'2026-12-09');
  assert.ok(out.people.considering.some(p=>p.name==='Josh Shapiro'&&p.quote));
  assert.ok(!out.people.media.some(p=>p.name==='Josh Shapiro'),'moved up, not in two columns');
  assert.ok(!out.people.considering.some(p=>p.name==='Mark Kelly'));
  assert.equal(out.people.off.find(p=>p.name==='Mark Kelly').said,'I am not running.');
  assert.ok(!out.people.checking.media.R.includes('Tom Cotton'),'a name waiting for a source leaves the waiting list');
  assert.ok(out.people.media.some(p=>p.name==='Tom Cotton'));
  assert.deepEqual(out.congress.seats,[{chamber:'house',state:'IL',district:7,kind:'retiring',name:'Danny K. Davis',id:'ddavis',party:'D',quote:'I will not seek re-election.',date:'2026-12-04',source:'Sun-Times',url:'https://a.test/davis'}]);
  assert.deepEqual(out.congress.senate,{FL:{name:'kept as is'}},'the map thread\'s own data is left alone');
  assert.equal(out.congress.checked,'2026-12-09');
  assert.equal(d.queue.items.length,0);
  // A rejected or approved item found again is skipped.
  const r=await S.screen([{...queue.items[1],url:'https://a.test/davis'}],{...win,people,roster,fetchFn:web({}),congress:{seats:[]},queue:{items:[]},reviews:d.reviews});
  assert.match(r.dropped[0].why,/already queued or decided/);
});

test('the reply is read as a JSON array, and anything else is no items',()=>{
  assert.deepEqual(S.parseReply('Here you go:\n[{"kind":"media","name":"A B"}]'),[{kind:'media',name:'A B'}]);
  assert.deepEqual(S.parseReply('Nothing found.'),[]);
  assert.deepEqual(S.parseReply('[not json]'),[]);
});

test('the API call: web search tool, continues a paused turn, and a refusal is no items',async()=>{
  const calls=[];
  const replies=[{stop_reason:'pause_turn',content:[{type:'server_tool_use',id:'x',name:'web_search',input:{query:'q'}}]},
    {stop_reason:'end_turn',content:[{type:'text',text:'[{"kind":"media","name":"A B"}]'}],usage:{server_tool_use:{web_search_requests:3}}}];
  const fetchFn=async(url,o)=>{calls.push(JSON.parse(o.body));return {ok:true,json:async()=>replies.shift()};};
  const r=await S.askClaude('p',{key:'k',fetchFn});
  assert.equal(r.items.length,1);assert.equal(r.searches,3);
  assert.equal(calls[0].tools[0].type,'web_search_20260318');
  assert.equal(calls[1].messages.length,2,'the paused turn is sent back to continue');
  const refused=await S.askClaude('p',{key:'k',fetchFn:async()=>({ok:true,json:async()=>({stop_reason:'refusal',content:[]})})});
  assert.deepEqual(refused.items,[]);
});
