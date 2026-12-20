// The bundled snapshot in data/seed/ (Dec. 20, 2026): scripts/export-seed.mjs writes it, merging with what's committed,
// and scripts/seed-files.mjs reads it back for npm start.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {exportSeed} from '../scripts/export-seed.mjs';
import {readSeed,seedParts,mergeKind,leaksKey,SEED_DIR} from '../scripts/seed-files.mjs';
import {initialize,getProfile,seedScope,voterHashes} from '../src/refresh.mjs';
import {normalizeCampaign} from '../src/sources.mjs';
import {openDatabase} from '../scripts/sqlite.mjs';
import config from '../data/config.json' with {type:'json'};

const migration=fs.readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8');
const scope=seedScope(config),voters=voterHashes(),committee='C00314575';
const snap=n=>normalizeCampaign({committee_id:committee,cycle:2026,coverage_start_date:'2025-01-01',coverage_end_date:'2026-06-30',receipts:n,last_cash_on_hand_end_period:200,last_debts_owed_by_committee:0,disbursements:800},committee,2026);
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'seed-'));
const files=root=>fs.readdirSync(path.join(root,SEED_DIR)).sort();
const jobsOf=root=>[...readSeed(root).jobs];
function database(){const db=new DatabaseSync(':memory:');db.exec(migration);return db;}
// A job, and when published is given, its snapshot read at that time.
function put(db,id,{published,payload={n:1},args={a:1}}={}){
  const [kind,subject]=id.split(':');
  db.prepare('INSERT OR REPLACE INTO jobs (id,kind,subject,args,last_success,checked_through,published_run) VALUES (?,?,?,?,?,?,?)').run(id,kind,subject,JSON.stringify(args),published||null,published?'2026-06-30':null,published?'run-'+id:null);
  if(published)db.prepare('INSERT OR REPLACE INTO snapshots (job_id,run_id,payload,updated_at) VALUES (?,?,?,?)').run(id,'run-'+id,JSON.stringify(payload),published);
}

test('each published job is one line, a file per kind, sorted by id, with meta.json; nothing changes the second time',()=>{
  const root=tmp(),db=database();
  put(db,'campaign:ossoff',{published:'2026-12-01T00:00:00.000Z',payload:{receipts:2}});put(db,'campaign:alsobrooks',{published:'2026-12-01T00:00:00.000Z'});
  put(db,'trades-house:mcclellan',{published:'2026-12-02T00:00:00.000Z'});put(db,'committee:mcclellan');
  const r=exportSeed({db,root,scope,voters,now:new Date('2026-12-20T00:00:00.000Z')});
  assert.equal(r.jobs,3);assert.deepEqual(r.counts,{campaign:2,'trades-house':1});
  assert.deepEqual(files(root),['campaign.jsonl','meta.json','trades-house.jsonl']);
  const lines=fs.readFileSync(path.join(root,SEED_DIR,'campaign.jsonl'),'utf8').trim().split('\n');
  assert.deepEqual(lines.map(l=>JSON.parse(l).id),['campaign:alsobrooks','campaign:ossoff']);
  assert.deepEqual(JSON.parse(lines[1]),{id:'campaign:ossoff',kind:'campaign',subject:'ossoff',args:{a:1},lastSuccess:'2026-12-01T00:00:00.000Z',checkedThrough:'2026-06-30',run:'run-campaign:ossoff',snapshot:{receipts:2}});
  const meta=JSON.parse(fs.readFileSync(path.join(root,SEED_DIR,'meta.json'),'utf8'));
  assert.deepEqual(meta,{version:1,exportedAt:'2026-12-20T00:00:00.000Z',scope,voters,jobs:3,kinds:{campaign:2,'trades-house':1}});
  const again=exportSeed({db,root,scope,voters,now:new Date('2026-12-21T00:00:00.000Z')});
  assert.equal(again.written,false);assert.deepEqual(again.changed,[]);
  assert.equal(JSON.parse(fs.readFileSync(path.join(root,SEED_DIR,'meta.json'),'utf8')).exportedAt,'2026-12-20T00:00:00.000Z');
});

test('the export keeps each record\'s newest copy, so a computer that hasn\'t read something never takes it out',()=>{
  const root=tmp();let db=database();
  for(const id of ['campaign:a','campaign:b','campaign:c','campaign:gone'])put(db,id,{published:'2026-12-01T00:00:00.000Z',payload:{from:'first'}});
  exportSeed({db,root,scope,voters});
  // A second computer: it read a newer b, an older c, never finished a, and no longer has the job "gone" at all.
  db=database();put(db,'campaign:a');put(db,'campaign:b',{published:'2026-12-05T00:00:00.000Z',payload:{from:'second'}});
  put(db,'campaign:c',{published:'2026-11-01T00:00:00.000Z',payload:{from:'second'}});
  const r=exportSeed({db,root,scope,voters,now:new Date('2026-12-21T00:00:00.000Z')});
  assert.equal(r.written,true);
  assert.deepEqual(jobsOf(root).map(j=>[j.id,j.snapshot.from]),[['campaign:a','first'],['campaign:b','second'],['campaign:c','first']]);
  assert.deepEqual(mergeKind([{id:'x',lastSuccess:'2026-01-01',line:'db'}],[{id:'x',lastSuccess:'2026-01-01',line:'seed'}],new Set(['x'])),['db'],'a tie goes to the database');
});

test('a seed for another cycle, Congress or session is replaced, not merged',()=>{
  const root=tmp();let db=database();put(db,'campaign:old',{published:'2026-12-01T00:00:00.000Z'});
  exportSeed({db,root,scope:{...scope,congress:scope.congress-1},voters});
  db=database();put(db,'campaign:old');put(db,'campaign:new',{published:'2026-12-02T00:00:00.000Z'});
  exportSeed({db,root,scope,voters});
  assert.deepEqual(jobsOf(root).map(j=>j.id),['campaign:new']);assert.deepEqual(readSeed(root).scope,scope);
});

test('a kind past the size limit is cut into parts, and parts no longer needed are removed',()=>{
  const root=tmp(),db=database();
  for(let i=0;i<6;i++)put(db,`cosponsored:p${i}`,{published:'2026-12-01T00:00:00.000Z',payload:{text:'x'.repeat(300)}});
  exportSeed({db,root,scope,voters});
  // Room for two lines a file.
  const line=fs.readFileSync(path.join(root,SEED_DIR,'cosponsored.jsonl'),'utf8').split('\n')[0],limit=2*(Buffer.byteLength(line)+1);
  exportSeed({db,root,scope,voters,limit});
  assert.deepEqual(files(root),['cosponsored.2.jsonl','cosponsored.3.jsonl','cosponsored.jsonl','meta.json']);
  for(const f of files(root).filter(f=>f.endsWith('.jsonl')))assert.ok(fs.statSync(path.join(root,SEED_DIR,f)).size<=limit,f);
  assert.deepEqual(jobsOf(root).map(j=>j.id),['cosponsored:p0','cosponsored:p1','cosponsored:p2','cosponsored:p3','cosponsored:p4','cosponsored:p5']);
  const r=exportSeed({db,root,scope,voters});
  assert.deepEqual(r.removed.sort(),['cosponsored.2.jsonl','cosponsored.3.jsonl']);assert.deepEqual(files(root),['cosponsored.jsonl','meta.json']);
  assert.deepEqual(seedParts('k',['a'.repeat(50)],10).map(p=>p.name),['k.jsonl'],'a line longer than the limit gets a file to itself');
});

test('a line carrying a key is left out and listed',()=>{
  const root=tmp(),db=database();
  put(db,'press:a',{published:'2026-12-01T00:00:00.000Z',payload:{url:'https://example.gov/feed?api_key=abc'}});
  put(db,'press:b',{published:'2026-12-01T00:00:00.000Z',payload:{note:'contains secret-value-123'}});
  put(db,'press:c',{published:'2026-12-01T00:00:00.000Z',payload:{url:'https://example.gov/feed?page=2'}});
  const r=exportSeed({db,root,scope,voters,secrets:['secret-value-123']});
  assert.deepEqual(r.withheld.sort(),['press:a','press:b']);assert.deepEqual(jobsOf(root).map(j=>j.id),['press:c']);
  assert.ok(!fs.readFileSync(path.join(root,SEED_DIR,'press.jsonl'),'utf8').includes('secret-value-123'));
  assert.equal(leaksKey('{"u":"x?token=1"}'),true);assert.equal(leaksKey('{"u":"x?tokens"}'),false);
});

test('a Windows checkout (CRLF) reads the same, and the older data/seed.json is read when there is no data/seed/',()=>{
  const root=tmp(),db=database();put(db,'campaign:a',{published:'2026-12-01T00:00:00.000Z'});put(db,'campaign:b',{published:'2026-12-01T00:00:00.000Z'});
  exportSeed({db,root,scope,voters});
  const file=path.join(root,SEED_DIR,'campaign.jsonl');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/\n/g,'\r\n'));
  assert.deepEqual(jobsOf(root).map(j=>j.id),['campaign:a','campaign:b']);
  assert.equal(exportSeed({db,root,scope,voters}).written,false,'line endings alone are not a change');
  const legacy=tmp();fs.mkdirSync(path.join(legacy,'data'));
  fs.writeFileSync(path.join(legacy,'data','seed.json'),JSON.stringify({version:1,exportedAt:'2026-10-01T00:00:00.000Z',scope,voters,jobs:[{id:'campaign:a'}]}));
  assert.deepEqual(readSeed(legacy).jobs.map(j=>j.id),['campaign:a']);assert.equal(readSeed(tmp()),null);
});

test('what one computer exports, a new copy of the site opens with',async()=>{
  const root=tmp(),db=database();
  put(db,'campaign:ossoff',{published:'2026-12-01T12:00:00.000Z',payload:snap(4321),args:{committee,cycle:2026}});
  exportSeed({db,root,scope,voters});
  const fresh=openDatabase(':memory:');fresh.exec(migration);
  assert.equal(await initialize(fresh,readSeed(root)),1);
  assert.equal((await getProfile({DB:fresh},'ossoff')).sections.campaign.receipts,4321);
  assert.equal(await initialize(fresh,readSeed(root)),0,'the same export is not loaded twice');fresh.close();
});

test('a database still set up for another Congress isn\'t exported; once it has moved, what it hasn\'t read for the new one is left out (Dec. 20, 2026)',async()=>{
  const root=tmp(),earlier={...scope,congress:scope.congress-1};
  // data/config.json has moved on, and this database's checks haven't yet (the refresh hasn't started since).
  const behind=database();put(behind,'campaign:ossoff',{published:'2026-12-01T12:00:00.000Z'});
  behind.prepare("INSERT INTO metadata(key,value) VALUES('scope',?)").run(JSON.stringify(earlier));
  const r=exportSeed({db:behind,root,scope,voters});
  assert.equal(r.written,false);assert.deepEqual(r.behind,earlier);assert.equal(fs.existsSync(path.join(root,SEED_DIR)),false);
  // The same with no scope saved (a database made before Dec. 20, 2026, not started on the new code since): its
  // Senate roll-call list shows the Congress its checks are set up for.
  const unsaved=database();put(unsaved,'campaign:ossoff',{published:'2026-12-01T12:00:00.000Z'});
  unsaved.prepare("INSERT INTO jobs (id,kind,subject,args) VALUES ('senate-index','senate-index','Senate',?)").run(JSON.stringify({congress:earlier.congress,session:earlier.session}));
  const u=exportSeed({db:unsaved,root,scope,voters});
  assert.equal(u.written,false);assert.deepEqual(u.behind,earlier);assert.equal(fs.existsSync(path.join(root,SEED_DIR)),false);
  // A database the refresh has moved to a new Congress.
  const file=path.join(tmp(),'records.sqlite'),was=seedScope(config),next={cycle:was.cycle+2,congress:was.congress+1,session:1,year:was.year+1};
  const db=openDatabase(file);db.exec('PRAGMA synchronous=OFF');db.exec(migration);await initialize(db);
  const run=(sql,...a)=>db.prepare(sql).bind(...a).run();
  for(const id of ['legislation:mcclellan','hearing:CHRG-119hhrg00001'])
    await run("INSERT OR IGNORE INTO jobs (id,kind,subject,args) VALUES (?,?,?,'{\"pkg\":\"CHRG-119hhrg00001\"}')",id,id.split(':')[0],id.split(':')[1]);
  const trades=(await db.prepare("SELECT id FROM jobs WHERE kind='trades-senate' LIMIT 1").first()).id;
  for(const id of ['legislation:mcclellan','hearing:CHRG-119hhrg00001',trades]){
    await run("UPDATE jobs SET status='ready',last_success='2026-12-01T12:00:00.000Z',published_run=? WHERE id=?",'run-'+id,id);
    await run("INSERT INTO snapshots(job_id,run_id,payload,updated_at) VALUES(?,?,'{}','2026-12-01T12:00:00.000Z')",id,'run-'+id);
  }
  Object.assign(config,next);
  try{
    await initialize(db);db.close();
    const sync=new DatabaseSync(file),out=tmp();
    const e=exportSeed({db:sync,root:out,scope:seedScope(config),voters:voterHashes()});sync.close();
    const ids=jobsOf(out).map(j=>j.id);
    assert.equal(e.behind,undefined);
    assert.ok(ids.includes('hearing:CHRG-119hhrg00001'),'a fixed record goes out as it is');
    assert.ok(ids.includes(trades),'a check whose cycle, Congress, session and year didn\'t change goes out');
    assert.ok(!ids.includes('legislation:mcclellan'),'the earlier Congress\'s bills don\'t go out as the new one\'s');
    assert.deepEqual(readSeed(out).scope,seedScope(config));
  }finally{Object.assign(config,was);}
});
