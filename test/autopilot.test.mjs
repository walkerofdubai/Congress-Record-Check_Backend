// The upkeep on autopilot (Nov. 29, 2026): each job runs when it's due, in order, a failed one waits a day and becomes a
// reminder after two, an FEC job is followed by the wait the FEC's hourly allowance needs, and the first start runs
// nothing (everything counts as just done).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {JOBS,periodStart,isDue,seed,dueJobs,runDue,remind,errorLine,STATE,REMINDERS,TIMES} from '../scripts/autopilot.mjs';
import {summarize} from '../scripts/job-times.mjs';

const d=s=>new Date(s+'T12:00:00');
const job=key=>JOBS.find(j=>j.key===key);
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'autopilot-'));

test('when each kind of job is due',()=>{
  assert.ok(isDue(job('scores-monthly'),{at:d('2026-11-03').toISOString()},d('2026-12-01')),'a new month');
  assert.ok(!isDue(job('scores-monthly'),{at:d('2026-12-01').toISOString()},d('2026-12-20')),'once a month');
  const at=s=>new Date(s);
  assert.ok(isDue(job('attendance'),{at:at('2026-12-09T23:00:00').toISOString()},at('2026-12-10T01:00:00')),'once each calendar day (Dec. 10, 2026)');
  assert.ok(!isDue(job('attendance'),{at:at('2026-12-10T01:00:00').toISOString()},at('2026-12-10T23:00:00')),'not twice in a day');
  assert.ok(isDue(job('corporate-pacs'),{at:d('2026-12-01').toISOString()},d('2026-12-08')),'the big FEC bulk files weekly');
  assert.ok(!isDue(job('corporate-pacs'),{at:d('2026-12-01').toISOString()},d('2026-12-06')));
  assert.ok(isDue(job('nonprofits'),{at:d('2026-11-29').toISOString()},d('2026-12-01')),'990s monthly, as the IRS posts them');
  assert.deepEqual(periodStart('quarter',d('2027-01-20')).toDateString(),new Date(2026,9,21).toDateString(),'before Jan. 21 the October window still holds');
  assert.ok(isDue(job('lobbying'),{at:d('2026-11-29').toISOString()},d('2027-01-21')),'after the January lobbying deadline');
  assert.ok(!isDue(job('lobbying'),{at:d('2026-11-29').toISOString()},d('2027-01-20')));
  assert.ok(isDue(job('new-congress'),{at:d('2026-11-29').toISOString()},d('2027-01-03')),'Jan. 3 of an odd year');
  assert.ok(!isDue(job('new-congress'),{at:d('2027-01-03').toISOString()},d('2028-06-01')),'not again until 2029');
  assert.ok(isDue(job('pac-lines'),{at:d('2026-11-29').toISOString()},d('2026-12-15')),'mid-December of an election year');
  assert.ok(!isDue(job('pac-lines'),{at:d('2026-12-15').toISOString()},d('2027-12-20')),'not in an odd year');
  assert.ok(isDue(job('ratings'),{at:d('2026-11-29').toISOString()},d('2026-12-01')),'scorecards each month');
  assert.ok(isDue(job('senate-reports'),{at:d('2026-11-26').toISOString()},d('2026-11-27')),'every day');
  assert.ok(!isDue(job('attendance'),{at:d('2026-11-01').toISOString(),failedAt:new Date(d('2026-12-01')-3600e3).toISOString()},d('2026-12-01')),'a failed job waits 6 hours');
});

test('a weekly job runs from its weekday and hour; the new-legislation scan is daily since Dec. 10, 2026',()=>{
  const at=s=>new Date(s);
  assert.equal(periodStart('week',at('2026-12-09T09:00:00'),1,7).toString(),at('2026-12-07T07:00:00').toString(),'a Wednesday: from that Monday');
  assert.equal(periodStart('week',at('2026-12-14T06:59:00'),1,7).toString(),at('2026-12-07T07:00:00').toString(),'Monday before 7: still last week');
  assert.equal(periodStart('week',at('2026-12-14T07:00:00'),1,7).toString(),at('2026-12-14T07:00:00').toString());
  const w=job('state-export');
  assert.ok(!isDue(w,{at:at('2026-12-07T07:10:00').toISOString()},at('2026-12-13T23:00:00')),'LegiScan once a week');
  assert.ok(!isDue(w,{at:at('2026-12-07T07:10:00').toISOString()},at('2026-12-14T06:00:00')));
  assert.ok(isDue(w,{at:at('2026-12-07T07:10:00').toISOString()},at('2026-12-14T07:05:00')),'Monday morning, after the Sunday datasets');
  assert.ok(isDue(w,{at:at('2026-12-07T07:10:00').toISOString()},at('2026-12-16T10:00:00')),'a Mac that was asleep Monday catches up');
  const j=job('new-legislation');
  assert.equal(j.when,'day');
  const steps=j.steps(at('2026-12-14T07:05:00'));
  assert.deepEqual(steps.map(s=>s[0]),['scripts/build-bill-index.mjs','scripts/scan-legislation.mjs'],'the bills are read again first');
  assert.deepEqual(steps[0].slice(1),['--from','119','--to','119']);
});

test('the first start runs nothing: everything counts as just done until its next date',()=>{
  const now=d('2026-11-29'),st=seed(now);
  assert.deepEqual(dueJobs(st,now),[]);
  assert.deepEqual(dueJobs(st,d('2026-12-01')).map(j=>j.key).slice(0,5),['attendance','get-it-done','across','statements-export','pulse-congress'],'the daily ones first, in the list\'s order');
  assert.ok(dueJobs(st,d('2026-12-15')).some(j=>j.key==='pac-lines'));
  assert.ok(dueJobs(st,d('2027-01-03')).some(j=>j.key==='new-congress'));
});

test('a run: due jobs in order, the FEC wait, a failure waits a day and reminds after the second',async()=>{
  const root=tmp(),ran=[],slept=[];let clock=d('2026-11-29');const logs=[];
  const opts={now:()=>clock,sleep:async ms=>{slept.push(ms);},log:m=>logs.push(m),notify:false,running:async()=>false,
    run:async step=>{ran.push(step[0]);return step[0].includes('build-group-lean')?{error:new Error('x'),out:'',err:'boom'}:{out:'ok'};}};
  assert.deepEqual(await runDue(root,opts),[],'the first start only turns it on');
  clock=d('2026-12-07');
  const did=await runDue(root,opts);
  assert.ok(did.includes('corporate-pacs')&&did.includes('money')&&!did.includes('lobbying'));
  assert.ok(ran.indexOf('scripts/build-attendance.mjs')<ran.indexOf('scripts/build-corporate-pacs.mjs'));
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));
  assert.equal(st['groups-lean'].failures,1);assert.ok(st['corporate-pacs'].at.startsWith('2026-12-07'));
  assert.deepEqual(await runDue(root,opts),[],'nothing again the same day');
  clock=d('2026-12-08');await runDue(root,opts);
  const rem=JSON.parse(fs.readFileSync(path.join(root,REMINDERS),'utf8'));
  assert.match(rem['job:groups-lean'].text,/failed 2 times in a row: boom/);
  assert.ok(logs.some(l=>/Autopilot: corporate-pacs done in/.test(l)));
});

test('the FEC wait comes only right after an FEC job',async()=>{
  const root=tmp(),slept=[];let clock=d('2026-11-29');
  const opts={now:()=>clock,sleep:async ms=>{slept.push(ms);},log:()=>{},notify:false,running:async()=>false,run:async()=>({out:'ok'})};
  await runDue(root,opts);
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));
  for(const k of Object.keys(st))if(!['state-export','money'].includes(k))st[k].at=d('2026-12-02').toISOString();
  fs.writeFileSync(path.join(root,STATE),JSON.stringify(st));
  clock=d('2026-12-02');await runDue(root,opts);
  assert.deepEqual(slept,[],'state-export isn\'t an FEC job, so money doesn\'t wait');
});

test('a reminder is shown at most once a day unless it changes',()=>{
  const root=tmp();
  assert.equal(remind(root,'k','one',{notify:false,now:d('2026-11-29')}),true);
  assert.equal(remind(root,'k','one',{notify:false,now:d('2026-11-29')}),false);
  assert.equal(remind(root,'k','two',{notify:false,now:d('2026-11-29')}),true);
  assert.equal(remind(root,'k','two',{notify:false,now:d('2026-11-30')}),true);
});

test('npm start runs it every hour, and prints what\'s waiting when it starts',()=>{
  const local=fs.readFileSync(new URL('../scripts/local.mjs',import.meta.url),'utf8');
  assert.ok(local.includes("import {runDue,liveSite,REMINDERS,retryAfterRestart,clearReminder} from './autopilot.mjs';"));
  assert.ok(local.includes('updateConflicts();updatePromises();autopilot();},60*60_000);')&&local.includes('setTimeout(autopilot,30*60_000);'));
  assert.ok(local.includes('`Waiting on you: ${r.text}`')&&local.includes('retryAfterRestart(root)'),'a failing job is tried again after a restart, and says so');
});

test('the live site: a reminder of what\'s waiting, or with AUTO_PUSH=true a commit, pull and push of data and public',async()=>{
  const {liveSite}=await import('../scripts/autopilot.mjs');
  const {execFileSync}=await import('node:child_process');
  const g=(cwd,...a)=>execFileSync('git',a,{cwd,stdio:'pipe'}).toString().trim();
  const remote=tmp();g(remote,'init','-q','--bare','-b','main');
  const root=tmp();g(root,'init','-q','-b','main');g(root,'config','user.email','t@example.com');g(root,'config','user.name','T');
  fs.mkdirSync(path.join(root,'data'));fs.writeFileSync(path.join(root,'data','a.json'),'{}');g(root,'add','.');g(root,'commit','-q','-m','start');
  g(root,'remote','add','origin',remote);g(root,'push','-q','-u','origin','main');
  fs.writeFileSync(path.join(root,'data','a.json'),'{"x":1}');fs.mkdirSync(path.join(root,'public'));fs.writeFileSync(path.join(root,'public','b.json'),'{}');
  assert.equal(await liveSite(root,{auto:false,notify:false}),2);
  assert.match(JSON.parse(fs.readFileSync(path.join(root,REMINDERS),'utf8'))['live-site'].text,/^2 data files changed here aren't on the live site yet/);
  assert.equal(await liveSite(root,{auto:true,notify:false,today:'2026-12-01'}),0,'pushed');
  assert.equal(g(remote,'log','-1','--format=%s','main'),'Automatic data update 2026-12-01');
  assert.ok(!JSON.parse(fs.readFileSync(path.join(root,REMINDERS),'utf8'))['live-site'],'and the reminder is cleared');
  // A commit made here whose push never happened goes up on the next try, even with nothing new changed (Dec. 3, 2026)
  fs.writeFileSync(path.join(root,'data','a.json'),'{"x":2}');g(root,'add','.');g(root,'commit','-q','-m','committed, not pushed');
  assert.equal(await liveSite(root,{auto:true,notify:false,today:'2026-12-03'}),0,'pushed the earlier commit');
  assert.equal(g(remote,'log','-1','--format=%s','main'),'committed, not pushed');
});

test('a pull or push that couldn\'t reach GitHub is told apart from a conflict',async()=>{
  const {offline}=await import('../scripts/autopilot.mjs');
  assert.ok(offline("fatal: unable to access 'https://github.com/x/y.git/': Could not resolve host: github.com"));
  assert.ok(offline('ssh: connect to host github.com port 22: Network is unreachable'));
  assert.ok(!offline('CONFLICT (content): Merge conflict in public/news.json'));
  assert.ok(!offline('Automatic merge failed; fix conflicts and then commit the result.'));
});

test('a job whose script is already running by hand waits until that run ends, and says so once a day',async()=>{
  const root=tmp(),ran=[],logs=[];let clock=d('2026-11-29');
  const opts={now:()=>clock,sleep:async()=>{},log:m=>logs.push(m),notify:false,run:async s=>{ran.push(s[0]);return {out:'ok'};},running:async script=>script.includes('collect-campaign-text')};
  await runDue(root,opts);clock=d('2026-12-01');const did=await runDue(root,opts);
  assert.ok(!did.includes('campaign-sites')&&!ran.some(s=>s.includes('collect-campaign-text')),'not started twice');
  assert.ok(logs.some(l=>/campaign-sites waits: collect-campaign-text\.mjs is already running here; it starts within the hour after that run ends\./.test(l)));
  const n=logs.filter(l=>/campaign-sites waits/.test(l)).length;clock=new Date(clock.getTime()+3600e3);await runDue(root,opts);
  assert.equal(logs.filter(l=>/campaign-sites waits/.test(l)).length,n,'not said again the same day');
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));assert.ok(!st['campaign-sites'].failures,'not a failure');
  assert.ok(isDue(JOBS.find(j=>j.key==='campaign-sites'),st['campaign-sites'],d('2026-12-02')),'still due, tried again');
});

test('a crash is reported by its error and its cause, not by the lines Node prints after it',()=>{
  const crash=['node:internal/deps/undici/undici:13510','      Error.captureStackTrace(err);','            ^','','TypeError: fetch failed','    at node:internal/deps/undici/undici:13510:13',
    '    at async download (file:///x/scripts/build-corporate-pacs.mjs:80:15) {','  [cause]: Error: getaddrinfo ENOTFOUND www.fec.gov','}','','Node.js v26.7.0'].join('\n');
  assert.equal(errorLine(crash),'TypeError: fetch failed (getaddrinfo ENOTFOUND www.fec.gov)');
  assert.equal(errorLine('Reading…\n  Congress.gov didn\'t answer; waiting, then trying again\n'),'Congress.gov didn\'t answer; waiting, then trying again','no crash: the last line');
  assert.equal(errorLine(''),'');
  // Other ways Node prints a crash, each ending in a lone "}" (a Pulse job reminder showed only "}" on Dec. 9, 2026).
  assert.equal(errorLine('node:internal/process/promises:394\n    triggerUncaughtException(err, true);\n    ^\n\n[TypeError: fetch failed] {\n  cause: Error: other side closed\n      at f (x:1:1) {\n    code: \'UND_ERR_SOCKET\'\n  }\n}\n\nNode.js v26.7.0\n'),'TypeError: fetch failed (other side closed)');
  assert.equal(errorLine('node:internal/process/promises:392\n      new UnhandledPromiseRejection(reason);\n      ^\n\nUnhandledPromiseRejection: This error originated either by throwing inside of an async function without a catch block, or by rejecting a promise which was not handled with .catch(). The promise rejected with the reason "x".\n    at throwUnhandledRejectionsMode (node:internal/process/promises:392:7) {\n  code: \'ERR_UNHANDLED_REJECTION\'\n}\n\nNode.js v26.7.0\n'),'Unhandled rejection: x');
  assert.equal(errorLine('node:internal/deps/undici/undici:15456\n      Error.captureStackTrace(err);\n            ^\n\nDOMException [TimeoutError]: The operation was aborted due to timeout\n    at node:internal/deps/undici/undici:15456:13\n\nNode.js v26.7.0\n'),'DOMException [TimeoutError]: The operation was aborted due to timeout');
  assert.equal(errorLine('{\n  status: 500,\n  body: \'x\'\n}\n'),'','an object dump alone says nothing: the step\'s output is used instead');
  assert.equal(errorLine('    at main (file:///x.mjs:1:1)\nError: the Pulse check stopped: fetch failed (getaddrinfo ENOTFOUND api.americaspoliticalpulse.com)\n'),'Error: the Pulse check stopped: fetch failed (getaddrinfo ENOTFOUND api.americaspoliticalpulse.com)');
});

test('the FEC money jobs have time to wait out the key\'s hourly limit, and the slow one is weekly (Dec. 18, 2026)',()=>{
  const money=JOBS.find(j=>j.key==='money'),bundled=JOBS.find(j=>j.key==='bundled');
  assert.deepEqual(money.steps,[['scripts/update-campaign-money.mjs']],'the daily campaign totals no longer wait behind the 7-hour search');
  assert.equal(bundled.hours,12);assert.equal(bundled.when,'week');assert.deepEqual(bundled.steps,[['scripts/build-bundled.mjs']]);
  assert.ok(bundled.wait>0,'it waits for the FEC key\'s hourly allowance after another FEC job');
});

test('score-critical jobs run daily and ahead of the long FEC jobs (Dec. 10, 2026)',()=>{
  for(const k of ['attendance','get-it-done','across','bills','truth','statements-export','senate-reports','legal','money'])assert.equal(job(k).when,'day',`${k} is daily`);
  const order=JOBS.map(j=>j.key),i=k=>order.indexOf(k);
  for(const k of ['bills','across','truth','senate-reports'])assert.ok(i(k)<i('corporate-pacs'),`${k} comes before the FEC chain`);
  const now=d('2026-12-20'),st=seed(d('2026-12-01'));
  assert.deepEqual(dueJobs(st,now).map(j=>j.key).slice(0,3),['attendance','get-it-done','across'],'daily ones due first');
  const steps=job('bills').steps(d('2026-12-20'));
  assert.deepEqual(steps[0],['scripts/build-bill-index.mjs','--from','119','--to','119'],'only the current Congress is read again each day');
});

test('a failed job is tried again after 6 hours, not a day',()=>{
  const j=job('attendance'),failedAt=d('2026-12-10');
  assert.ok(!isDue(j,{at:d('2026-11-01').toISOString(),failedAt:failedAt.toISOString()},new Date(failedAt.getTime()+5*3600e3)));
  assert.ok(isDue(j,{at:d('2026-11-01').toISOString(),failedAt:failedAt.toISOString()},new Date(failedAt.getTime()+7*3600e3)));
});

test('each step\'s time is logged and summarized',async()=>{
  const root=tmp();let clock=d('2026-11-29');
  const opts={now:()=>clock,sleep:async()=>{},log:()=>{},notify:false,running:async()=>false,run:async()=>{clock=new Date(clock.getTime()+60e3);return {out:'ok'};}};
  await runDue(root,opts);clock=d('2026-12-07');await runDue(root,opts);
  const lines=fs.readFileSync(path.join(root,TIMES),'utf8').trim().split('\n').map(l=>JSON.parse(l));
  const a=lines.find(l=>l.job==='groups-lean');
  assert.ok(a&&a.ok&&a.steps[0][1]===60000);
  const by=summarize(lines.map(l=>JSON.stringify(l)));
  assert.equal(by['groups-lean'].runs,1);assert.equal(by['groups-lean'].max,60000);
});

test('failing jobs go into data/autopilot-failures.json with their log, secrets hidden, and come off when they work again (Dec. 9, 2026)',async()=>{
  const {FAILURES,scrub}=await import('../scripts/autopilot.mjs');
  const root=tmp();let clock=d('2026-11-29'),fail=true;
  const opts={now:()=>clock,sleep:async()=>{},log:()=>{},notify:false,running:async()=>false,
    run:async step=>step[0].includes('pulse-congress')&&fail?{error:new Error('Command failed'),out:'Reading 535 members…\nfetch https://api.example.com/x?api_key=abc123secret&page=2',err:'file:///Users/mak/Public-Ledger/scripts/pulse-congress.mjs:40\nSyntaxError: Unexpected token \'}\'\n}'}:{out:'ok'}};
  await runDue(root,opts);
  assert.ok(!fs.existsSync(path.join(root,FAILURES)),'nothing failing, no file');
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));st['pulse-congress'].at=d('2026-11-01').toISOString();fs.writeFileSync(path.join(root,STATE),JSON.stringify(st));
  clock=d('2026-11-30');await runDue(root,opts);
  let f=JSON.parse(fs.readFileSync(path.join(root,FAILURES),'utf8'));
  const p=f.jobs['pulse-congress'];
  assert.deepEqual(Object.keys(f.jobs),['pulse-congress'],'only the failing job');
  assert.equal(p.failures,1);assert.equal(p.step,'scripts/pulse-congress.mjs');
  assert.match(p.log,/SyntaxError: Unexpected token/,'the log says why');
  assert.ok(!p.log.includes('abc123secret')&&p.log.includes('api_key=[hidden]'),'a key in a link is hidden');
  assert.ok(!p.log.includes('/Users/mak')&&p.log.includes('~/Public-Ledger'),'no user name');
  clock=new Date(clock.getTime()+7*3600e3);await runDue(root,opts);
  f=JSON.parse(fs.readFileSync(path.join(root,FAILURES),'utf8'));
  assert.equal(f.jobs['pulse-congress'].failures,2);assert.equal(f.jobs['pulse-congress'].since,d('2026-11-30').toISOString(),'since the first failure');
  const before=fs.readFileSync(path.join(root,FAILURES),'utf8');await runDue(root,opts);
  assert.equal(fs.readFileSync(path.join(root,FAILURES),'utf8'),before,'unchanged when nothing ran, so no new commit');
  fail=false;clock=new Date(clock.getTime()+7*3600e3);await runDue(root,opts);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,FAILURES),'utf8')).jobs,{},'off the list once it works');
  assert.equal(scrub('key sk-ant-xyz987654 used',{ANTHROPIC_API_KEY:'sk-ant-xyz987654'}),'key [hidden] used','a .dev.vars secret is hidden wherever it shows');
  assert.equal(scrub('Authorization: Bearer abc.def-123',{}),'Authorization: Bearer [hidden]');
});

test('the jobs that waited for someone to type them (Dec. 10, 2026)',async()=>{
  const when=Object.fromEntries(JOBS.map(j=>[j.key,j.when]));
  assert.deepEqual({fr:when['floor-record'],vp:when['vote-positions'],me:when['members-elect'],co:when.cosponsors,pt:when['pac-types'],bw:when['bmi-why'],bs:when.bluesky,sh:when['superpacs-history'],rp:when['ratings-pages'],cs:when.consistency},
    {fr:'day',vp:'day',me:'day',co:'week',pt:'month',bw:'month',bs:'quarter',sh:'year',rp:'month',cs:'week'});
  const order=JOBS.map(j=>j.key);
  assert.ok(order.indexOf('bmi-why')<order.indexOf('scores-monthly'),'the BMI counts are saved before the coverage count reads them');
  assert.deepEqual(job('bluesky').steps[0],['scripts/find-bluesky.mjs','--write','--linked-only'],'a verified badge alone is never saved');
  assert.deepEqual(job('bmi-why').steps[0],['scripts/bmi-coverage.mjs','--save']);
  // members-elect: daily until the new House sits on Jan. 3, 2027, then never again.
  const me=job('members-elect');
  assert.ok(isDue(me,{at:d('2027-01-01').toISOString()},d('2027-01-02')));
  assert.ok(!isDue(me,{at:d('2027-01-01').toISOString()},new Date(2027,0,3,0,1)),'not from Jan. 3');
  assert.ok(!isDue(me,{},d('2027-02-01')));
  assert.equal(job('pac-types').wait,60,'pac-types waits out the FEC hour');
});

test('a job whose key isn\'t set is skipped, not failed, and said once a day',async()=>{
  const root=tmp(),ran=[],logs=[];let clock=d('2026-11-29');const saved=process.env.OPENAI_API_KEY;delete process.env.OPENAI_API_KEY;
  try{
    const opts={now:()=>clock,sleep:async()=>{},log:m=>logs.push(m),notify:false,running:async()=>false,run:async step=>{ran.push(step.join(' '));return {out:'ok'};},only:'consistency'};
    await runDue(root,opts);clock=d('2026-12-20');
    assert.deepEqual(await runDue(root,opts),[]);await runDue(root,opts);
    assert.deepEqual(ran,[]);
    assert.equal(logs.filter(l=>/consistency skipped: it needs OPENAI_API_KEY/.test(l)).length,1);
    const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));assert.ok(!st.consistency.failures);
    process.env.OPENAI_API_KEY='sk-test-123456';
    assert.deepEqual(await runDue(root,opts),['consistency']);
    assert.deepEqual(ran,['scripts/consistency.mjs prepare','scripts/consistency.mjs run','scripts/consistency.mjs export']);
  }finally{if(saved===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=saved;}
});

test('bmi:why counts who waits on what, by chamber, with their ids for the saved file',async()=>{
  const {summarize}=await import('../scripts/bmi-coverage.mjs');
  const fin={people:{},sourceCoverage:{}};
  const s=summarize([{id:'a',chamber:'S',pac:0,holdings:{status:'blind-trust'}},{id:'b',chamber:'H',pac:5}],fin,{bulkKinds:{}});
  assert.equal(s.members,2);assert.equal(s.senators,1);assert.equal(s.house,1);assert.equal(s.ready+s.waiting,2);
  const pac=s.waits.find(w=>/PAC money/.test(w.why));
  assert.deepEqual([pac.count,pac.senators,pac.house,pac.who],[1,0,1,['b']],'no PAC money at all needs no sorting');
  assert.ok(s.waits.every((w,i,a)=>!i||a[i-1].count>=w.count),'most common first');
});

test('a restart lifts the 6-hour wait, so a job fixed by a pull runs at the first check and its reminder clears (Dec. 10, 2026)',async()=>{
  const {retryAfterRestart}=await import('../scripts/autopilot.mjs');
  const root=tmp(),failedAt=d('2026-12-10');
  fs.mkdirSync(path.join(root,'.local'),{recursive:true});
  const st=seed(d('2026-12-01'));st['exec-statements']={at:d('2026-12-01').toISOString(),failedAt:failedAt.toISOString(),failures:2,error:'404'};
  fs.writeFileSync(path.join(root,STATE),JSON.stringify(st));
  remind(root,'job:exec-statements','failed 2 times',{notify:false,now:failedAt});
  const soon=new Date(failedAt.getTime()+3600e3);
  assert.ok(!isDue(job('exec-statements'),st['exec-statements'],soon),'before: waits 6 hours');
  assert.deepEqual(retryAfterRestart(root),['exec-statements']);
  const after=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'))['exec-statements'];
  assert.ok(isDue(job('exec-statements'),after,soon),'after a restart: due at the next check');
  assert.equal(after.failures,2,'the count stays, so a job still broken reminds again at once');
  const ran=await runDue(root,{now:()=>soon,run:async()=>({out:'ok'}),running:async()=>false,sleep:async()=>{},log:()=>{},notify:false,only:'exec-statements'});
  assert.deepEqual(ran.map(j=>j.key??j),['exec-statements']);
  assert.ok(!JSON.parse(fs.readFileSync(path.join(root,REMINDERS),'utf8'))['job:exec-statements'],'the reminder is gone once it works');
  assert.deepEqual(retryAfterRestart(root),[],'nothing failing, nothing to retry');
});

test('the hosted copy is uploaded each day, after every other daily job (Dec. 16, 2026)',()=>{
  assert.equal(job('deploy-saved').when,'day');
  assert.deepEqual(job('deploy-saved').steps,[['scripts/deploy-saved.mjs']]);
  const order=JOBS.map(j=>j.key),at=order.indexOf('deploy-saved');
  for(const j of JOBS)if(j.when==='day'&&j.key!=='deploy-saved'&&!j.until)assert.ok(order.indexOf(j.key)<at,`${j.key} runs before the upload`);
});

// Since Dec. 17, 2026: the weekly state export ran into its 2-hour limit on Dec. 16 (it was still reading sessions).
test('the weekly state export has hours to finish, and a step stopped at its time limit says so',async()=>{
  assert.equal(JOBS.find(j=>j.key==='state-export').hours,8);
  const root=tmp();let clock=d('2026-12-07');
  const opts={now:()=>clock,sleep:async()=>{},log:()=>{},notify:false,running:async()=>false,
    run:async step=>step[0].includes('state-service')?{error:Object.assign(new Error('Command failed'),{killed:true,signal:'SIGTERM'}),out:'  NY 2019-2020: 15296 roll calls',err:''}:{out:'ok'}};
  await runDue(root,opts);clock=d('2026-12-14');await runDue(root,{...opts,only:'state-export'});
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));
  assert.match(st['state-export'].error,/stopped after 8 hours, its time limit/);
});

// Dec. 15, 2026: the Senate reports failed on the Mac since Dec. 12 with "Playwright isn't installed here", but the
// failure list showed only its last line ("then run this again.") and the one-time setup reminder never came.
test('the Senate reports without Playwright: the setup reminder, and an error that says what is missing',async()=>{
  const root=tmp();let clock=d('2026-12-12');
  const out=(await import('../scripts/efd-browser.mjs')).NO_PLAYWRIGHT;
  const opts={now:()=>clock,sleep:async()=>{},log:()=>{},notify:false,running:async()=>false,only:'senate-reports',
    run:async()=>({error:new Error('exit 1'),out:out+'\n',err:''})};
  await runDue(root,opts);clock=d('2026-12-13');await runDue(root,opts);
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));
  assert.match(st['senate-reports'].error,/Playwright isn't installed/);
  const rem=JSON.parse(fs.readFileSync(path.join(root,REMINDERS),'utf8'));
  assert.match(rem['setup:playwright']?.text||'',/npx playwright install chromium/);
});

test('the manual scripts added on Dec. 18, 2026 run on their own',()=>{
  assert.deepEqual(job('interviews-check').steps,[['scripts/interview-queue.mjs']]);
  assert.equal(job('interviews-check').when,'day');
  assert.equal(job('question-candidates').when,'week');
  assert.deepEqual(job('portraits-fetch').steps,[['scripts/fetch-portrait-photos.mjs']]);
  assert.equal(job('portraits-fetch').when,'month');
  for(const k of ['interviews-check','question-candidates','portraits-fetch'])assert.ok(!job(k).needs,`${k} needs no key`);
  const order=JOBS.map(j=>j.key);
  assert.ok(order.indexOf('question-candidates')>order.indexOf('bills'),'the candidates read the index the bills job rebuilt');
});

// Dec. 19, 2026: npm start kept printing "The Senate reports need a browser once" after the setup was done, because the
// reminder only went away when the next Senate run succeeded.
test('the browser check tells apart a missing package, a missing Chromium and a ready browser',async()=>{
  const {playwrightReady}=await import('../scripts/playwright-check.mjs');
  assert.deepEqual(await playwrightReady(async()=>{throw new Error('Cannot find package');}),{ok:false,why:'package'});
  const pw={chromium:{executablePath:()=>'/x/chrome'}};
  assert.deepEqual(await playwrightReady(async()=>pw,()=>false),{ok:false,why:'browser'});
  assert.deepEqual(await playwrightReady(async()=>({default:pw}),()=>false),{ok:false,why:'browser'});
  assert.deepEqual(await playwrightReady(async()=>pw,()=>true),{ok:true});
});
test('playwright is a real devDependency, so npm install keeps it',()=>{
  const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.ok(pkg.devDependencies.playwright);
});
test('the setup reminder goes away on npm start once the browser is ready',()=>{
  const src=fs.readFileSync(new URL('../scripts/local.mjs',import.meta.url),'utf8');
  assert.match(src,/playwrightReady\(\)\)\.ok\)clearReminder\(root,'setup:playwright'\)/);
});
