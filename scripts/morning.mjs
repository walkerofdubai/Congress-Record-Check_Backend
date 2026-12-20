// The morning update (since Dec. 5, 2026): the checks around the upkeep that scripts/autopilot.mjs already runs.
//   npm run morning                (reads .dev.vars; on the computer that has the keys)
//   npm run morning -- --no-push   keep the branch here, don't push it
//   npm run morning -- --skip-sources   don't send the source check's ~15 requests
// In order:
//   1. Work in its own copy of the repo (a git worktree next to this one, on a new branch from origin/main), so a
//      running npm start never sees files change under it. .local, .build, node_modules and .dev.vars are shared.
//   2. Baseline: npm test. If main is already red it stops and says so, so old trouble isn't blamed on today's data.
//   3. Preflight: which keys are set (names only) and which sources answer (scripts/check-sources.mjs, never fatal).
//   4. Refresh: each job autopilot says is due, one at a time (plus the daily news build). A job that fails, or whose
//      files shrink by a fifth or more, has its files put back; one that works is committed on its own.
//   5. Rebuild what is worked out from the data (funders, promises, score coverage) and compare with what's saved.
//      A rebuild that only changes the "built" date is dropped.
//   6. npm test again. Red: nothing is pushed. Green: the branch is pushed (unless --no-push) and the report gives the link.
// The report (plain English) is printed, saved in .local/morning-report.md, and shown as a reminder.
import fs from 'node:fs';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runDue,dueJobs,JOBS,STATE,remind,clearReminder,runStep} from './autopilot.mjs';
import {waiting} from './find-promises-ai.mjs';

export const SHARED=['.local','.build','node_modules','.dev.vars','efd-downloads'];
export const DERIVED=[['scripts/build-funders.mjs'],['scripts/build-promises.mjs'],['scripts/score-coverage.mjs']];
export const NEWS=['scripts/build-news.mjs'];
const WATCH=['data','public'];
export const SHRINK={min:20_000,ratio:0.8};

const exec=(cmd,args,cwd,timeout=10*60_000)=>new Promise(done=>execFile(cmd,args,{cwd,timeout,maxBuffer:256*1024*1024,env:process.env},(error,stdout,stderr)=>done({error,out:String(stdout||'').trim(),err:String(stderr||'').trim()})));
const git=(cwd,args)=>exec('git',args,cwd);

// npm test's TAP summary: counts and the names of the tests (or files) that failed.
export function parseTests(out){
  const n=k=>Number(new RegExp(`^# ${k} (\\d+)`,'m').exec(out)?.[1]);
  const failing=[...String(out).matchAll(/^not ok \d+ - (.+)$/gm)].map(m=>m[1].trim());
  const tests=n('tests'),fail=n('fail');
  return {tests,pass:n('pass'),fail:Number.isNaN(fail)?(failing.length||null):fail,failing:[...new Set(failing)],ran:!Number.isNaN(tests)};
}
export const maskBuilt=s=>String(s).replace(/"built":"\d{4}-\d{2}-\d{2}"/g,'"built":"-"');
export const shrunk=(before,after,{min,ratio}=SHRINK)=>before>=min&&after<before*ratio;
// The keys the due jobs lean on; the optional cross-check keys in .dev.vars.example are not reported.
const KEYS=text=>[...String(text).matchAll(/^([A-Z][A-Z0-9_]{3,})=/gm)].map(m=>m[1]).filter(k=>['FEC_API_KEY','CONGRESS_API_KEY','GOVINFO_API_KEY','OPENSTATES_API_KEY','LEGISCAN_API_KEY','GOOGLE_API_KEY','COURTLISTENER_API_TOKEN','SEC_USER_AGENT'].includes(k));

export async function npmTest(cwd){
  const r=await exec('npm',['test','--silent'],cwd,30*60_000);
  return parseTests(r.out+'\n'+r.err);
}

// Files changed (and new) under data/ and public/ in a worktree.
async function changed(cwd){
  const st=await git(cwd,['status','--porcelain','-uall','--',...WATCH]);
  // (exec trims the output, which can eat the first line's leading space, so the status is read by pattern.)
  return st.out.split('\n').filter(Boolean).map(l=>/^\s*(\S+)\s+(.*)$/.exec(l)).filter(Boolean).map(m=>({status:m[1],file:m[2].replace(/^"|"$/g,'')}));
}
export async function sizeProblems(cwd,files){
  const bad=[];
  for(const {file,status} of files){
    if(status==='??')continue;
    const before=Number((await git(cwd,['cat-file','-s',`HEAD:${file}`])).out);
    let after=0;try{after=fs.statSync(path.join(cwd,file)).size;}catch{}
    if(Number.isFinite(before)&&shrunk(before,after))bad.push(`${file} went from ${Math.round(before/1024)} KB to ${Math.round(after/1024)} KB`);
  }
  return bad;
}
// Files a rebuild only re-dated ("built") are put back as they were; returns how many.
async function dropDateOnly(cwd){
  let dropped=0;
  for(const {file,status} of await changed(cwd)){
    if(status==='??'||status==='D')continue;
    const old=(await git(cwd,['show',`HEAD:${file}`])).out;let now='';try{now=fs.readFileSync(path.join(cwd,file),'utf8');}catch{}
    if(maskBuilt(old)===maskBuilt(now.trim())){await git(cwd,['checkout','--',file]);dropped++;}
  }
  return dropped;
}
const revert=async cwd=>{await git(cwd,['checkout','--',...WATCH]);await git(cwd,['clean','-fdq','--',...WATCH]);};
async function stat(cwd){
  const n=await git(cwd,['diff','--numstat','HEAD~1','HEAD']);
  let add=0,del=0,files=0;for(const l of n.out.split('\n').filter(Boolean)){const [a,d]=l.split('\t');files++;add+=Number(a)||0;del+=Number(d)||0;}
  return {files,add,del};
}
async function commit(cwd,message){
  await git(cwd,['add','--',...WATCH]);
  const c=await git(cwd,['-c','user.name=CivicTrace morning update','-c','user.email=morning@public-ledger.invalid','commit','-q','-m',message]);
  return !c.error;
}

// The worktree: fresh, on its own branch from origin/main, sharing what must not be copied.
export async function prepare(root,{branch,remote='origin',base='main',from=`${remote}/${base}`}){
  const dir=path.resolve(root,'..',path.basename(root)+'-morning');
  const f=await git(root,['fetch','-q',remote,base]);if(f.error)return {error:`could not fetch ${remote}/${base}: ${f.err.split('\n').pop()}`};
  if(fs.existsSync(dir))await git(root,['worktree','remove','--force',dir]);
  await git(root,['worktree','prune']);
  const a=await git(root,['worktree','add','-q','-B',branch,dir,from]);if(a.error)return {error:`could not make the worktree: ${a.err.split('\n').pop()}`};
  for(const name of SHARED){const from=path.join(root,name);if(fs.existsSync(from)&&!fs.existsSync(path.join(dir,name)))fs.symlinkSync(from,path.join(dir,name));}
  return {dir};
}

export async function morning(root,{from,push=true,sources=true,branch,today=new Date().toISOString().slice(0,10),
    run=(step,hours,cwd=root)=>runStep(cwd,step,hours),test=npmTest,checkSources,log=console.log,now=()=>new Date(),notify}={}){
  branch=branch||`data/morning-${today}`;
  const R={today,branch,status:'ok',jobs:[],failed:[],shrank:[],derived:null,dateOnly:0,keys:{set:[],missing:[]},sources:null,baseline:null,final:null,pushed:false,link:null,notes:[]};
  const p=await prepare(root,{branch,...(from?{from}:{})});
  if(p.error){R.status='stopped';R.notes.push(p.error);return finish(root,R,{log,notify});}
  const wt=p.dir;R.dir=wt;

  log('Morning: baseline tests…');
  R.baseline=await test(wt);
  if(!R.baseline.ran){R.status='stopped';R.notes.push('npm test did not run (is npm ci done?)');return finish(root,R,{log,notify});}
  if(R.baseline.fail>0){R.status='stopped';R.notes.push(`main is already red before any update: ${R.baseline.fail} of ${R.baseline.tests} tests fail`);return finish(root,R,{log,notify});}

  const text=(()=>{try{return fs.readFileSync(path.join(root,'.dev.vars.example'),'utf8');}catch{return '';}})();
  for(const k of KEYS(text))(process.env[k]?R.keys.set:R.keys.missing).push(k);
  if(sources){
    log('Morning: checking which sources answer…');
    const r=checkSources?await checkSources(wt):await exec(process.execPath,['--no-warnings=ExperimentalWarning',path.join(wt,'scripts/check-sources.mjs')],wt,10*60_000);
    R.sources={ok:!r.error,lines:String(r.out||'').split('\n').filter(l=>/\b(40[0-9]|50[0-9]|refused|failed|did not|HTTP 4|HTTP 5)\b/i.test(l)).slice(0,8)};
  }

  const state=(()=>{try{return JSON.parse(fs.readFileSync(path.join(root,STATE),'utf8'));}catch{return null;}})();
  const keys=state?dueJobs(state,now()).map(j=>j.key):[];
  if(!state)R.notes.push('Autopilot has never run on this computer, so it just switched on and nothing was due (start npm start once).');
  if(!process.env.ANTHROPIC_API_KEY){const w=waiting();if(w.documents)R.notes.push(`${w.documents} saved statements from ${w.people} people are ready for a Claude batch (the promise finder). In a Claude session say: "Run the promise finder on the next 5 people."`);}
  const plan=[...keys.map(k=>({key:k,what:JOBS.find(j=>j.key===k).what,job:true})),{key:'news',what:'Latest updates cards rebuilt',steps:[NEWS]}];
  for(const item of plan){
    const t0=now();log(`Morning: ${item.key}…`);let failure=null;
    if(item.job){
      await runDue(wt,{only:item.key,run:(step,hours)=>run(step,hours,wt),log});
      const st=JSON.parse(fs.readFileSync(path.join(wt,STATE),'utf8'))[item.key]||{};
      if(st.failedAt&&new Date(st.failedAt)>=t0)failure=st.error||'it failed';
    }else{for(const step of item.steps){const r=await run(step,2,wt);if(r.error){failure=String(r.err||r.error.message).trim().split('\n').filter(Boolean).pop();break;}}}
    if(!failure)R.dateOnly+=await dropDateOnly(wt);
    const files=await changed(wt),big=failure?[]:await sizeProblems(wt,files);
    if(failure||big.length){await revert(wt);
      if(failure)R.failed.push({key:item.key,what:item.what,why:failure.slice(0,200)});
      for(const b of big)R.shrank.push({key:item.key,what:item.what,why:b});
      R.jobs.push({...item,steps:undefined,result:failure?'failed':'shrank',files:0});continue;}
    if(!files.length){R.jobs.push({key:item.key,what:item.what,result:'nothing new',files:0});continue;}
    await commit(wt,`Morning update ${today}: ${item.key}`);
    R.jobs.push({key:item.key,what:item.what,result:'changed',...await stat(wt)});
  }

  log('Morning: rebuilding what is worked out from the data…');
  const dfail=[];
  for(const step of DERIVED){const r=await run(step,1,wt);if(r.error)dfail.push(`${path.basename(step[0])}: ${String(r.err||r.error.message).trim().split('\n').filter(Boolean).pop()}`);}
  if(dfail.length){await revert(wt);R.failed.push({key:'rebuild',what:'rebuild of derived files',why:dfail.join('; ')});}
  else{
    const dropped=await dropDateOnly(wt);
    const files=await changed(wt),big=await sizeProblems(wt,files);
    if(big.length){await revert(wt);for(const b of big)R.shrank.push({key:'rebuild',what:'rebuild of derived files',why:b});}
    else if(files.length){await commit(wt,`Morning update ${today}: derived files rebuilt`);R.derived={...await stat(wt),dropped};}
    else R.derived={files:0,add:0,del:0,dropped};
  }

  log('Morning: final tests…');
  R.final=await test(wt);
  const ahead=Number((await git(wt,['rev-list','--count',`${from||'origin/main'}..HEAD`])).out)||0;R.commits=ahead;
  if(!R.final.ran||R.final.fail>0){R.status='red';}
  else if(ahead===0){R.status='nothing';}
  else if(push){
    const u=await git(wt,['push','-q','-u','origin',branch]);
    if(u.error){R.status='unpushed';R.notes.push(`the push failed: ${u.err.split('\n').pop()}`);}else{R.pushed=true;R.link=link(await git(wt,['remote','get-url','origin']).then(r=>r.out),branch);}
  }else R.status='unpushed';
  return finish(root,R,{log,notify});
}

export function link(remoteUrl,branch){
  const m=/github\.com[:/]+([^/]+\/[^/.]+)(?:\.git)?$/.exec(String(remoteUrl||'').trim());
  return `https://github.com/${m?m[1]:'Makster04/Public-Ledger'}/compare/main...${branch}?expand=1`;
}
const n=x=>Number(x).toLocaleString('en-US');
const lines=(k,a)=>`${n(k)} ${a}${k===1?'':'s'}`;
// The plain-English report: what happened, then what the owner needs to do.
export function renderReport(R){
  const out=[];
  const trouble=R.failed.length+R.shrank.length,tr=`${trouble} update${trouble===1?'':'s'} failed or ${trouble===1?'was':'were'} held back`;
  const head={ok:'',nothing:trouble?`Morning update ${R.today}: nothing was kept, ${tr} (details below). The tests pass.`:`Morning update ${R.today}: nothing new today, and the tests pass.`,red:`Morning update ${R.today}: the data changed but the tests fail, so nothing was pushed.`,
    stopped:`Morning update ${R.today}: stopped before updating anything.`,unpushed:`Morning update ${R.today}: ready, but not pushed.`}[R.status]||`Morning update ${R.today}: ${R.commits||0} update${R.commits===1?'':'s'} pushed, tests pass.`;
  out.push(`**${R.pushed?`Morning update ${R.today}: ${lines(R.commits,'commit')} pushed to ${R.branch}, all ${n(R.final?.tests||0)} tests pass${trouble?`; ${tr}`:''}.`:head}**`);
  for(const x of R.notes)out.push(x[0].toUpperCase()+x.slice(1)+(/[.!?]$/.test(x)?'':'.'));
  if(R.baseline?.ran&&R.status!=='stopped')out.push(`Before updating: ${n(R.baseline.pass)} of ${n(R.baseline.tests)} tests passed.`);
  const changedJobs=R.jobs.filter(j=>j.result==='changed');
  if(changedJobs.length){out.push('','What changed:');for(const j of changedJobs)out.push(`- ${j.what} (${j.key}): ${lines(j.files,'file')}, +${n(j.add)} / -${n(j.del)} lines.`);}
  if(R.derived?.files)out.push(`- Rebuilt files that were out of date with the data: ${lines(R.derived.files,'file')}, +${n(R.derived.add)} / -${n(R.derived.del)} lines.`);
  const dated=(R.dateOnly||0)+(R.derived?.dropped||0);
  if(dated)out.push(`(${lines(dated,'rewritten file')} differed only in their "built" date and were left alone.)`);
  const idle=R.jobs.filter(j=>j.result==='nothing new');
  if(idle.length)out.push('',`Ran with nothing new: ${idle.map(j=>j.key).join(', ')}.`);
  if(R.failed.length){out.push('','Did not work (their files were put back, nothing half-written is kept):');for(const f of R.failed)out.push(`- ${f.what} (${f.key}): ${f.why}`);}
  if(R.shrank.length){out.push('','Held back because a file got much smaller, which usually means a source returned less than it should:');for(const s of R.shrank)out.push(`- ${s.what} (${s.key}): ${s.why}`);}
  if(R.final&&R.final.fail>0){out.push('',`Tests failing after the update (${R.final.fail} of ${R.final.tests}):`);for(const t of R.final.failing.slice(0,10))out.push(`- ${t}`);}
  if(R.sources&&R.sources.lines.length){out.push('','Sources that gave trouble in the check:');for(const l of R.sources.lines)out.push(`- ${l.slice(0,160)}`);}
  if(R.keys.missing.length)out.push('',`Keys not set here (their sources are skipped): ${R.keys.missing.join(', ')}.`);
  out.push('','What you need to do:');
  if(R.pushed)out.push(`- Open ${R.link}`,'- Create pull request → Merge pull request → Confirm merge','- Window 2: git pull --no-rebase --no-edit --autostash');
  else if(R.status==='unpushed')out.push(`- The branch ${R.branch} is in ${R.dir}. To send it up: git -C ${R.dir} push -u origin ${R.branch}`);
  else if(R.status==='red')out.push(`- Ask Claude to look at the failing tests; the branch ${R.branch} stays on this computer in ${R.dir} for it.`);
  else if(R.status==='stopped')out.push('- Ask Claude to look at the line above; no data was changed.');
  else out.push('- Nothing.');
  return out.join('\n')+'\n';
}
async function finish(root,R,{log,notify}){
  const text=renderReport(R);
  try{fs.mkdirSync(path.join(root,'.local'),{recursive:true});fs.writeFileSync(path.join(root,'.local','morning-report.md'),text);}catch{}
  log('\n'+text);
  const bad=R.status==='red'||R.status==='stopped'||R.failed.length||R.shrank.length;
  const summary=text.split('\n')[0].replace(/\*\*/g,'');
  if(bad)remind(root,'morning',summary,{notify});else clearReminder(root,'morning');
  return R;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),args=process.argv.slice(2);
  morning(root,{push:!args.includes('--no-push'),sources:!args.includes('--skip-sources')}).then(R=>process.exit(R.status==='stopped'?1:0));
}
