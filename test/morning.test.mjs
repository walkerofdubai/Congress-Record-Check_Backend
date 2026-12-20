import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {morning,parseTests,maskBuilt,shrunk,link,renderReport} from '../scripts/morning.mjs';
import {JOBS,STATE} from '../scripts/autopilot.mjs';

const sh=(cwd,...a)=>execFileSync('git',a,{cwd,encoding:'utf8'}).trim();
const GREEN={ran:true,tests:10,pass:10,fail:0,failing:[]};
const big=n=>JSON.stringify({rows:Array.from({length:n},(_,i)=>({i,name:'row '+i}))});

// A repo with a bare origin, files under data/ and public/, and an autopilot state in which every job is due.
function repo(){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'morning-')),origin=path.join(tmp,'origin.git'),root=path.join(tmp,'Public-Ledger');
  execFileSync('git',['init','-q','--bare','-b','main',origin]);execFileSync('git',['clone','-q',origin,root]);
  sh(root,'config','user.name','t');sh(root,'config','user.email','t@t.invalid');sh(root,'checkout','-q','-b','main');
  fs.mkdirSync(path.join(root,'data'));fs.mkdirSync(path.join(root,'public'));
  fs.writeFileSync(path.join(root,'.gitignore'),'.local\n');
  fs.writeFileSync(path.join(root,'.dev.vars.example'),'FEC_API_KEY=\nCONGRESS_API_KEY=\nBARGO_API_KEY=\nPORT=8787\n');
  fs.writeFileSync(path.join(root,'data/attendance.json'),'{"n":1}\n');
  fs.writeFileSync(path.join(root,'public/big.json'),big(2000));
  fs.writeFileSync(path.join(root,'public/promises.json'),'{"built":"2026-12-03","n":1}\n');
  fs.writeFileSync(path.join(root,'data/score-coverage.json'),'{"built":"2026-12-03","graded":1}\n');
  sh(root,'add','-A');sh(root,'commit','-q','-m','start');sh(root,'push','-q','-u','origin','main');
  fs.mkdirSync(path.join(root,'.local'));
  fs.writeFileSync(path.join(root,STATE),JSON.stringify(Object.fromEntries(JOBS.map(j=>[j.key,{at:'2020-01-01T00:00:00Z'}]))));
  return {tmp,root,origin};
}
const w=(cwd,f,s)=>fs.writeFileSync(path.join(cwd,f),s);
// What each script does in the test: attendance writes new numbers, get-it-done fails, corporate-pacs shrinks a file,
// build-promises only moves its date, score-coverage really changes.
const fake=(extra={})=>async([script],hours,cwd)=>{
  const name=path.basename(script);
  if(extra[name])return extra[name](cwd);
  if(name==='build-attendance.mjs')w(cwd,'data/attendance.json','{"n":2}\n');
  if(name==='build-get-it-done.mjs')return {error:new Error('x'),out:'',err:'TypeError: fetch failed (getaddrinfo ENOTFOUND api.congress.gov)'};
  if(name==='build-corporate-pacs.mjs')w(cwd,'public/big.json',big(100));
  if(name==='build-promises.mjs')w(cwd,'public/promises.json','{"built":"2026-12-05","n":1}\n');
  if(name==='score-coverage.mjs')w(cwd,'data/score-coverage.json','{"built":"2026-12-05","graded":2}\n');
  return {error:null,out:'',err:''};
};
const quiet=()=>{};

test('parseTests reads the counts and the names that failed',()=>{
  const out='not ok 290 - the saved funders match a rebuild\nnot ok 484 - Ossoff: the example map\n# tests 869\n# pass 867\n# fail 2\n';
  assert.deepEqual(parseTests(out),{tests:869,pass:867,fail:2,failing:['the saved funders match a rebuild','Ossoff: the example map'],ran:true});
  assert.equal(parseTests('Error: cannot find package').ran,false);
});
test('a rebuild that only moves the built date is the same file; a file that loses a fifth is held back',()=>{
  assert.equal(maskBuilt('{"built":"2026-12-03","a":1}'),maskBuilt('{"built":"2026-12-05","a":1}'));
  assert.notEqual(maskBuilt('{"built":"2026-12-03","a":1}'),maskBuilt('{"built":"2026-12-05","a":2}'));
  assert.equal(shrunk(100_000,79_000),true);assert.equal(shrunk(100_000,81_000),false);assert.equal(shrunk(1000,0),false,'small files may change a lot');
});
test('the compare link is built from the remote',()=>{
  assert.equal(link('git@github.com:Makster04/Public-Ledger.git','data/morning-1'),'https://github.com/Makster04/Public-Ledger/compare/main...data/morning-1?expand=1');
  assert.equal(link('https://github.com/a/b','x'),'https://github.com/a/b/compare/main...x?expand=1');
});

test('a normal morning: good jobs are committed one by one, a failed or shrinking job is put back, a date-only rebuild is dropped, and the branch goes up',async()=>{
  const {root,origin}=repo();
  const R=await morning(root,{run:fake(),test:async()=>GREEN,sources:false,today:'2026-12-06',log:quiet});
  assert.equal(R.status,'ok');assert.equal(R.pushed,true);assert.ok(!R.keys.missing.includes('BARGO_API_KEY'),'optional keys are not reported');
  const att=R.jobs.find(j=>j.key==='attendance');assert.equal(att.result,'changed');assert.equal(att.files,1);
  assert.deepEqual(R.failed.map(f=>f.key),['get-it-done']);assert.match(R.failed[0].why,/ENOTFOUND api\.congress\.gov/);
  assert.deepEqual(R.shrank.map(s=>s.key),['corporate-pacs']);
  // On the branch: attendance and the real score-coverage change are in; the shrunken file and the date-only rewrite are not.
  const wt=R.dir;
  assert.equal(fs.readFileSync(path.join(wt,'data/attendance.json'),'utf8'),'{"n":2}\n');
  assert.equal(fs.readFileSync(path.join(wt,'public/big.json'),'utf8'),big(2000));
  assert.equal(fs.readFileSync(path.join(wt,'public/promises.json'),'utf8'),'{"built":"2026-12-03","n":1}\n');
  assert.match(fs.readFileSync(path.join(wt,'data/score-coverage.json'),'utf8'),/"graded":2/);
  assert.equal(R.jobs.find(j=>j.key==='statements-export').result,'nothing new','a re-dated file is not an update');
  assert.equal(R.jobs.find(j=>j.key==='scores-monthly').result,'changed');assert.ok(R.dateOnly>=1);assert.equal(R.derived.files,0);
  assert.equal(sh(origin,'rev-parse','--verify','data/morning-2026-12-06').length,40,'the branch is on the remote');
  assert.equal(sh(root,'rev-parse','main'),sh(origin,'rev-parse','main'),'main itself is untouched');
  const text=renderReport(R);
  assert.match(text,/2 updates failed or were held back/);
  assert.match(text,/pushed to data\/morning-2026-12-06/);assert.match(text,/Create pull request → Merge pull request → Confirm merge/);
  assert.match(text,/compare\/main\.\.\.data\/morning-2026-12-06\?expand=1/);assert.match(text,/get-it-done/);assert.match(text,/much smaller/);
  assert.equal(fs.existsSync(path.join(root,'.local/morning-report.md')),true);
});

test('tests that fail after the update: nothing is pushed and the failing names are in the report',async()=>{
  const {root,origin}=repo();let calls=0;
  const R=await morning(root,{run:fake(),sources:false,today:'2026-12-06',log:quiet,
    test:async()=>++calls===1?GREEN:{ran:true,tests:10,pass:9,fail:1,failing:['the saved funders match a rebuild']}});
  assert.equal(R.status,'red');assert.equal(R.pushed,false);
  assert.equal(execFileSync('git',['branch','--list','data/*'],{cwd:origin,encoding:'utf8'}).trim(),'');
  assert.match(renderReport(R),/the saved funders match a rebuild/);
});

test('main already red: it stops before running a single job',async()=>{
  const {root}=repo();let ran=0;
  const R=await morning(root,{run:async()=>{ran++;return {error:null,out:'',err:''};},sources:false,log:quiet,
    test:async()=>({ran:true,tests:869,pass:867,fail:2,failing:['a','b']})});
  assert.equal(R.status,'stopped');assert.equal(ran,0);assert.match(renderReport(R),/Main is already red before any update: 2 of 869/);
});

test('nothing new and green: no branch is pushed',async()=>{
  const {root,origin}=repo();
  const R=await morning(root,{run:async()=>({error:null,out:'',err:''}),test:async()=>GREEN,sources:false,today:'2026-12-06',log:quiet});
  assert.equal(R.status,'nothing');assert.equal(R.pushed,false);
  assert.equal(execFileSync('git',['branch','--list','data/*'],{cwd:origin,encoding:'utf8'}).trim(),'');
});

test('--no-push keeps the branch here and says how to send it',async()=>{
  const {root}=repo();
  const R=await morning(root,{push:false,run:fake(),test:async()=>GREEN,sources:false,today:'2026-12-06',log:quiet});
  assert.equal(R.status,'unpushed');assert.match(renderReport(R),/push -u origin data\/morning-2026-12-06/);
});
