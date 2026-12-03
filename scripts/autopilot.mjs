// The upkeep that used to wait for someone to type a command (since Nov. 29, 2026): npm start (scripts/local.mjs) checks
// every hour and runs whatever is due, one job after another, in the order the README's upkeep list gives. Grades are
// figured from the files these write each time a profile opens, so they follow on their own. The conflicts (daily) and
// the promise finder (weekly) run apart, in scripts/local.mjs.
//   when    month: once each calendar month, from the 1st · quarter: once after each lobbying deadline (from Jan. 21,
//           Apr. 21, Jul. 21, Oct. 21) · year: once each January · election-december: from Dec. 1 or 15 of an
//           election year · new-congress: from Jan. 3 of an odd year · days:N: every N days
//   steps   the scripts to run, in order, each [script, ...arguments] (or a function of the date that gives them)
//   wait    minutes to wait first when an FEC job ran just before it in the same run (the FEC's hourly allowance)
//   hours   how long a step may run before it's stopped (it picks up where it left off next time)
// A job whose script is already running (started by hand in another window) is left for the next day, never run twice.
// What a job can't do on its own becomes a reminder: printed, kept in .local/reminders.json, and on a Mac shown as a
// notification (at most once a day each): a job that failed twice in a row, a one-time setup it needs, and, unless
// AUTO_PUSH=true, data changed here that isn't on the live site yet. With AUTO_PUSH=true (in .dev.vars) it commits the
// changed data and public files once a day, pulls, and pushes them itself.
import fs from 'node:fs';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {congressOn} from './build-across.mjs';

export const STATE='.local/autopilot.json',REMINDERS='.local/reminders.json';
const FEC=new Set(['corporate-pacs','superpac-races','outside','money','campaign-sites']);
export const JOBS=[
  // Monthly, in this order.
  {key:'attendance',when:'month',what:'Effectiveness: missed votes',steps:[['scripts/build-attendance.mjs']]},
  {key:'get-it-done',when:'month',what:'Effectiveness: bills advanced',steps:[['scripts/build-get-it-done.mjs']]},
  // This Congress's bills read again, then who worked across the aisle on them.
  {key:'across',when:'month',what:'Effectiveness: working across the aisle',hours:2,
    steps:now=>{const c=String(congressOn(now));return [['scripts/build-bill-index.mjs','--from',c,'--to',c],['scripts/build-across.mjs','--congress',c]];}},
  {key:'corporate-pacs',when:'month',what:'PAC checks, trackers and seating charts (FEC bulk files)',hours:10,steps:[['scripts/build-corporate-pacs.mjs']]},
  {key:'groups-lean',when:'month',what:'which way each group leans',steps:[['scripts/build-group-lean.mjs']]},
  {key:'superpac-races',when:'month',what:'super PAC spending for and against each candidate',hours:4,steps:[['scripts/build-super-pac-races.mjs']]},
  {key:'outside',when:'month',what:'outside spending on the profiles',hours:4,steps:[['scripts/build-outside-spending.mjs']]},
  {key:'statements-export',when:'month',what:'press releases and posts, for tagging',steps:[['scripts/export-statements.mjs']]},
  // Fact-checks of what they said, for Trustworthy's Truthful Statements (since Dec. 2, 2026).
  {key:'truth',when:'month',what:'Trustworthy: fact-checked claims',steps:[['scripts/export-truth.mjs'],['scripts/build-truth.mjs']]},
  {key:'state-export',when:'month',what:'state legislature records, for tagging and the profiles',steps:[['scripts/export-state-records.mjs','--legiscan'],['scripts/state-acts.mjs']]},
  {key:'money',when:'month',what:'campaign totals and money routed through groups (FEC)',wait:60,hours:12,steps:[['scripts/update-campaign-money.mjs'],['scripts/build-bundled.mjs']]},
  {key:'scores-monthly',when:'month',what:'the monthly grade log',steps:[['scripts/scores-monthly.mjs'],['scripts/integrity-preview-monthly.mjs']]},
  // Quarterly, after the lobbying deadlines.
  {key:'lobbying',when:'quarter',what:'Working Families First: bills their donors lobbied on',hours:4,steps:[['scripts/build-lobbied-bills.mjs']]},
  {key:'bills',when:'quarter',what:'Ideology and Working Families First: new bills on the questions',hours:4,steps:[['scripts/build-bill-index.mjs'],['scripts/build-question-record.mjs'],['scripts/build-promises.mjs']]},
  {key:'nonprofits',when:'quarter',what:'nonprofits\' 990 filings',hours:4,steps:[['scripts/build-990.mjs']]},
  // Yearly, and around elections and a new Congress.
  {key:'ratings',when:'year',what:'Ideology: interest-group scorecards',hours:4,steps:[['scripts/collect-ratings.mjs']]},
  {key:'labor-pacs',when:'year',what:'the union committees for Pro-Union',steps:[['scripts/build-labor-pacs.mjs']]},
  {key:'pac-lines',when:'election-december',day:15,what:'PAC lines from the post-election reports',hours:4,steps:[['scripts/fill-pac-lines.mjs']]},
  {key:'campaign-sites',when:'election-december',day:1,what:'campaign websites from the Wayback Machine',hours:48,
    steps:now=>[['scripts/collect-campaign-text.mjs','--everyone','--from',String(now.getFullYear()-4),'--pages','8']]},
  {key:'new-congress',when:'new-congress',what:'the House and the Senate as the new Congress sits',steps:[['scripts/build-house.mjs'],['scripts/build-senate.mjs']]},
  // The Senate's disclosure site can't be read by the refresh: a batch of 30 pages every 3 days, imported after.
  {key:'senate-reports',when:'days:3',what:'Senate annual and trade reports',hours:3,steps:[['scripts/efd-browser.mjs','--batch','30','--import']]},
];

const DAY=864e5;
// The start of the period a job is due in, for the date given (a Date), or null when it isn't due at all yet.
export function periodStart(when,now,day=1){
  const y=now.getFullYear(),m=now.getMonth();
  if(when==='month')return new Date(y,m,1);
  if(when==='quarter'){const starts=[0,3,6,9].map(q=>new Date(y,q,21)).filter(d=>d<=now);return starts.at(-1)||new Date(y-1,9,21);}
  if(when==='year')return new Date(y,0,1);
  if(when==='election-december'){const ey=y%2===0?y:y-1,d=new Date(ey,11,day);return d<=now?d:new Date(ey-2,11,day);}
  if(when==='new-congress'){const cy=y%2===1?y:y-1,d=new Date(cy,0,3);return d<=now?d:new Date(cy-2,0,3);}
  return null;
}
// Is it due? state[key] = {at: last success, failedAt, failures}. A failed job waits a day before it's tried again.
export function isDue(job,st={},now=new Date()){
  if(st.failedAt&&now-new Date(st.failedAt)<DAY)return false;
  const last=st.at?new Date(st.at):null;
  const days=/^days:(\d+)$/.exec(job.when);
  if(days)return !last||now-last>=Number(days[1])*DAY;
  const start=periodStart(job.when,now,job.day);
  return !last||last<start;
}
// The first time: everything counts as just done, so nothing runs at once and each job waits for its next date.
export function seed(now=new Date()){return Object.fromEntries(JOBS.map(j=>[j.key,{at:now.toISOString()}]));}
export const dueJobs=(state,now=new Date())=>JOBS.filter(j=>isDue(j,state[j.key],now));

const readJSON=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch{return d;}};
const writeJSON=(f,v)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,JSON.stringify(v,null,1)+'\n');};
const lastLine=s=>String(s||'').trim().split('\n').filter(Boolean).at(-1)||'';
// Why a step failed: the error itself when it crashed ("TypeError: fetch failed"), not the lines Node prints after it
// (its stack, the source line and the "Node.js v26.7.0" it ends with), with its cause when it has one (a network error's
// "getaddrinfo ENOTFOUND www.fec.gov"); otherwise its last line.
export function errorLine(s){
  const lines=String(s||'').split('\n').map(l=>l.trimEnd()).filter(l=>l.trim());
  const err=lines.filter(l=>/^(\w*Error|Error)(\s\[\w+\])?: /.test(l.trim())).at(-1);
  const cause=lines.map(l=>/^\s*\[cause\]: (?:\w*Error: )?(.+?)[ {]*$/.exec(l)?.[1]).filter(Boolean).at(-1);
  if(err)return err.trim()+(cause?` (${cause})`:'');
  return (lines.filter(l=>!/^(Node\.js v\d|\s+at |\s*\^+\s*$|file:\/\/)/.test(l)).at(-1)||'').trim();
}
const took=ms=>{const m=Math.round(ms/60000);return m<60?`${m} min`:`${Math.floor(m/60)} h ${m%60} min`;};

// A step, in its own process: node with the flags the scripts need, the environment npm start has (.dev.vars).
export const runStep=(root,[script,...args],hours=2)=>new Promise(done=>execFile(process.execPath,['--no-warnings=ExperimentalWarning',path.join(root,script),...args],
  {cwd:root,timeout:hours*3600_000,maxBuffer:256*1024*1024},(error,stdout,stderr)=>done({error,out:String(stdout||''),err:String(stderr||'')})));
const git=(root,args)=>new Promise(done=>execFile('git',args,{cwd:root,timeout:10*60_000,maxBuffer:64*1024*1024},(error,stdout,stderr)=>done({error,out:String(stdout||'').trim(),err:String(stderr||'').trim()})));

// Reminders: kept in a file, printed, and on a Mac a notification, each at most once a day.
export function remind(root,key,text,{notify=process.platform==='darwin',now=new Date()}={}){
  const file=path.join(root,REMINDERS),all=readJSON(file,{});
  const old=all[key],fresh=!old||old.text!==text||now-new Date(old.shown||0)>=DAY;
  all[key]={text,since:old?.since||now.toISOString(),shown:fresh?now.toISOString():old.shown};
  writeJSON(file,all);
  if(!fresh)return false;
  console.log(`Reminder: ${text}`);
  if(notify)execFile('osascript',['-e',`display notification ${JSON.stringify(text.slice(0,220))} with title "Public Ledger"`],()=>{});
  return true;
}
export function clearReminder(root,key){const file=path.join(root,REMINDERS),all=readJSON(file,{});if(all[key]){delete all[key];writeJSON(file,all);}}

// One run: every job that's due, in order. run(step, hours) is runStep unless a test gives its own.
// Is a script already running on this computer (pgrep, on a Mac or Linux)?
export const scriptRunning=script=>new Promise(done=>execFile('pgrep',['-f',path.basename(script)],(error,stdout)=>done(!error&&String(stdout).trim().split('\n').some(p=>Number(p)!==process.pid))));
export async function runDue(root,{now=()=>new Date(),run=(step,hours)=>runStep(root,step,hours),running=scriptRunning,sleep=ms=>new Promise(z=>setTimeout(z,ms)),log=console.log,notify}={}){
  const file=path.join(root,STATE);let state=readJSON(file,null);
  if(!state){state=seed(now());writeJSON(file,state);log('Autopilot: on. Monthly, quarterly and yearly upkeep will run here when each is due.');return [];}
  const jobs=dueJobs(state,now()),ran=[];let fecJustRan=false;
  for(const job of jobs){
    const steps=typeof job.steps==='function'?job.steps(now()):job.steps,busy=[];for(const [script] of steps)if(await running(script))busy.push(path.basename(script));
    // Started by hand and still running: checked again each hour, so it starts within the hour after that run ends; said once a day.
    if(busy.length){const day=now().toISOString().slice(0,10),st=state[job.key]||{};
      if(st.waitNoted!==day){log(`Autopilot: ${job.key} waits: ${busy.join(', ')} is already running here; it starts within the hour after that run ends.`);state[job.key]={...st,waitNoted:day};writeJSON(file,state);}
      continue;}
    if(job.wait&&fecJustRan){log(`Autopilot: waiting ${job.wait} minutes for the FEC's hourly allowance before ${job.key}…`);await sleep(job.wait*60_000);}
    log(`Autopilot: ${job.key} (${job.what})…`);const t0=now();let failed=null;
    for(const step of steps){const r=await run(step,job.hours||2);if(r.error){failed=errorLine(r.err)||lastLine(r.out)||String(r.error.message).split('\n')[0];break;}}
    const st=state[job.key]||{};
    if(failed){
      state[job.key]={...st,failedAt:now().toISOString(),failures:(st.failures||0)+1,error:failed.slice(0,300)};
      log(`Autopilot: ${job.key} failed (tried again tomorrow): ${failed.slice(0,200)}`);
      if(state[job.key].failures>=2)remind(root,`job:${job.key}`,`${job.what} (${job.key}) failed ${state[job.key].failures} times in a row: ${failed.slice(0,160)}`,{notify});
      if(job.key==='senate-reports'&&/Cannot find (package|module) 'playwright'|Executable doesn't exist|browserType\.launch/i.test(failed))
        remind(root,'setup:playwright','The Senate reports need a browser once: in Terminal, npm install --no-save playwright && npx playwright install chromium',{notify});
    }else{
      state[job.key]={at:now().toISOString()};clearReminder(root,`job:${job.key}`);if(job.key==='senate-reports')clearReminder(root,'setup:playwright');
      log(`Autopilot: ${job.key} done in ${took(now()-t0)}.`);
    }
    fecJustRan=FEC.has(job.key);writeJSON(file,state);ran.push(job.key);
  }
  return ran;
}

// The live site: with AUTO_PUSH=true the changed data and public files go up once a day by themselves; otherwise a
// reminder says how many are waiting. Only on the main branch, and a pull that conflicts is undone and reported.
// A pull or push that failed because GitHub couldn't be reached (no internet, or the name didn't resolve), not because of
// a conflict (since Dec. 3, 2026): the commit stays here and goes up on the next try.
export const offline=err=>/Could not resolve host|unable to access|Failed to connect|Connection (?:timed out|refused|reset)|Network is unreachable|Operation timed out|Temporary failure in name resolution|Could not read from remote/i.test(String(err||''));
export async function liveSite(root,{auto=process.env.AUTO_PUSH==='true',notify,today=new Date().toISOString().slice(0,10)}={}){
  const st=await git(root,['status','--porcelain','--','data','public']);if(st.error)return null;
  const files=st.out.split('\n').filter(Boolean);
  // Commits made here that never went up (an earlier try couldn't reach GitHub): pushed now too, even with nothing new.
  const ahead=auto?Number((await git(root,['rev-list','--count','@{u}..HEAD'])).out)||0:0;
  if(!files.length&&!ahead){clearReminder(root,'live-site');return 0;}
  if(!auto){remind(root,'live-site',`${files.length} data file${files.length===1?'':'s'} changed here aren't on the live site yet. In Terminal: git add data public && git commit -m "Data update" && git pull --no-rebase --no-edit --autostash && git push (or set AUTO_PUSH=true in .dev.vars to do this daily)`,{notify});return files.length;}
  const br=await git(root,['rev-parse','--abbrev-ref','HEAD']);
  if(br.out!=='main'){remind(root,'live-site',`Automatic pushes only happen on the main branch; this copy is on ${br.out}.`,{notify});return files.length;}
  const n=files.length||ahead,waiting=`Automatic push waiting: GitHub couldn't be reached`;
  if(files.length){await git(root,['add','--','data','public']);
    const c=await git(root,['commit','-m',`Automatic data update ${today}`]);if(c.error&&!/nothing to commit/.test(c.out+c.err)){remind(root,'live-site',`Automatic commit failed: ${lastLine(c.err||c.out)}`,{notify});return n;}}
  const p=await git(root,['pull','--no-rebase','--no-edit','--autostash']);
  if(p.error&&offline(p.err||p.out)){remind(root,'live-site',`${waiting} (${lastLine(p.err||p.out)}). The data is committed here and goes up on the next try; nothing to do.`,{notify});return n;}
  if(p.error){await git(root,['merge','--abort']);remind(root,'live-site',`Automatic push stopped: pulling GitHub's changes conflicted (${lastLine(p.err||p.out)}). Resolve it by hand, or ask Claude.`,{notify});return n;}
  const u=await git(root,['push']);
  if(u.error&&offline(u.err||u.out)){remind(root,'live-site',`${waiting} (${lastLine(u.err||u.out)}). The data is committed here and goes up on the next try; nothing to do.`,{notify});return n;}
  if(u.error){remind(root,'live-site',`Automatic push failed: ${lastLine(u.err||u.out)}`,{notify});return n;}
  clearReminder(root,'live-site');console.log(files.length?`Live site: pushed ${files.length} changed data file${files.length===1?'':'s'}.`:`Live site: pushed the data committed here earlier.`);return 0;
}
