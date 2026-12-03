// The upkeep on autopilot (Nov. 29, 2026): each job runs when it's due, in order, a failed one waits a day and becomes a
// reminder after two, an FEC job is followed by the wait the FEC's hourly allowance needs, and the first start runs
// nothing (everything counts as just done).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {JOBS,periodStart,isDue,seed,dueJobs,runDue,remind,errorLine,STATE,REMINDERS} from '../scripts/autopilot.mjs';

const d=s=>new Date(s+'T12:00:00');
const job=key=>JOBS.find(j=>j.key===key);
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'autopilot-'));

test('when each kind of job is due',()=>{
  assert.ok(isDue(job('attendance'),{at:d('2026-11-03').toISOString()},d('2026-12-01')),'a new month');
  assert.ok(!isDue(job('attendance'),{at:d('2026-12-01').toISOString()},d('2026-12-20')),'once a month');
  assert.deepEqual(periodStart('quarter',d('2027-01-20')).toDateString(),new Date(2026,9,21).toDateString(),'before Jan. 21 the October window still holds');
  assert.ok(isDue(job('lobbying'),{at:d('2026-11-29').toISOString()},d('2027-01-21')),'after the January lobbying deadline');
  assert.ok(!isDue(job('lobbying'),{at:d('2026-11-29').toISOString()},d('2027-01-20')));
  assert.ok(isDue(job('new-congress'),{at:d('2026-11-29').toISOString()},d('2027-01-03')),'Jan. 3 of an odd year');
  assert.ok(!isDue(job('new-congress'),{at:d('2027-01-03').toISOString()},d('2028-06-01')),'not again until 2029');
  assert.ok(isDue(job('pac-lines'),{at:d('2026-11-29').toISOString()},d('2026-12-15')),'mid-December of an election year');
  assert.ok(!isDue(job('pac-lines'),{at:d('2026-12-15').toISOString()},d('2027-12-20')),'not in an odd year');
  assert.ok(isDue(job('ratings'),{at:d('2026-11-29').toISOString()},d('2027-01-02')),'each January');
  assert.ok(isDue(job('senate-reports'),{at:d('2026-11-26').toISOString()},d('2026-11-29')),'every 3 days');
  assert.ok(!isDue(job('attendance'),{at:d('2026-11-01').toISOString(),failedAt:new Date(d('2026-12-01')-3600e3).toISOString()},d('2026-12-01')),'a failed job waits a day');
});

test('the first start runs nothing: everything counts as just done until its next date',()=>{
  const now=d('2026-11-29'),st=seed(now);
  assert.deepEqual(dueJobs(st,now),[]);
  assert.deepEqual(dueJobs(st,d('2026-12-01')).map(j=>j.key).slice(0,4),['attendance','get-it-done','across','corporate-pacs'],'in the README\'s order');
  assert.ok(dueJobs(st,d('2026-12-15')).some(j=>j.key==='pac-lines'));
  assert.ok(dueJobs(st,d('2027-01-03')).some(j=>j.key==='new-congress'));
});

test('a run: due jobs in order, the FEC wait, a failure waits a day and reminds after the second',async()=>{
  const root=tmp(),ran=[],slept=[];let clock=d('2026-11-29');const logs=[];
  const opts={now:()=>clock,sleep:async ms=>{slept.push(ms);},log:m=>logs.push(m),notify:false,running:async()=>false,
    run:async step=>{ran.push(step[0]);return step[0].includes('build-group-lean')?{error:new Error('x'),out:'',err:'boom'}:{out:'ok'};}};
  assert.deepEqual(await runDue(root,opts),[],'the first start only turns it on');
  clock=d('2026-12-01');
  const did=await runDue(root,opts);
  assert.ok(did.includes('corporate-pacs')&&did.includes('money')&&!did.includes('lobbying'));
  assert.ok(ran.indexOf('scripts/build-attendance.mjs')<ran.indexOf('scripts/build-corporate-pacs.mjs'));
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));
  assert.equal(st['groups-lean'].failures,1);assert.ok(st['corporate-pacs'].at.startsWith('2026-12-01'));
  assert.deepEqual(await runDue(root,opts),[],'nothing again the same day');
  clock=d('2026-12-02');await runDue(root,opts);
  const rem=JSON.parse(fs.readFileSync(path.join(root,REMINDERS),'utf8'));
  assert.match(rem['job:groups-lean'].text,/failed 2 times in a row: boom/);
  assert.ok(logs.some(l=>/Autopilot: corporate-pacs done in/.test(l)));
});

test('the FEC wait comes only right after an FEC job',async()=>{
  const root=tmp(),slept=[];let clock=d('2026-11-29');
  const opts={now:()=>clock,sleep:async ms=>{slept.push(ms);},log:()=>{},notify:false,running:async()=>false,run:async()=>({out:'ok'})};
  await runDue(root,opts);
  const st=JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));
  for(const k of Object.keys(st))if(!['state-export','money'].includes(k))st[k].at=d('2026-12-01').toISOString();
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
  assert.ok(local.includes("import {runDue,liveSite,REMINDERS} from './autopilot.mjs';"));
  assert.ok(local.includes('updateConflicts();updatePromises();autopilot();},60*60_000);')&&local.includes('setTimeout(autopilot,30*60_000);'));
  assert.ok(local.includes('console.log(`Waiting on you: ${r.text}`)'));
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
});

test('the FEC money job has time to wait out the key\'s hourly limit',()=>{
  assert.equal(JOBS.find(j=>j.key==='money').hours,12);
});
