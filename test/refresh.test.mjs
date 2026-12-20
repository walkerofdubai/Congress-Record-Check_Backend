import {withRemovedConfig} from './fixtures/with-removed.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {XMLParser} from 'fast-xml-parser';
import {fecNext,normalizeCampaign,normalizeTransaction,normalizeVote,requestSource,summarizeTransactions} from '../src/sources.mjs';
import {addJob,initialize,runRefresh,seedScope,statement,getProfile,getStatus,getCards} from '../src/refresh.mjs';
import worker from '../src/worker.mjs';
import {openDatabase} from '../scripts/sqlite.mjs';
import {feedSignature,voterHashes} from '../src/refresh.mjs';
const migration=await fs.readFile(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8');
const args={committee:'C00314575',candidate:'S6ME00159',cycle:2026};
const campaign=(receipts=1000)=>({committee_id:args.committee,cycle:2026,coverage_start_date:'2025-01-01',coverage_end_date:'2026-06-30',receipts,last_cash_on_hand_end_period:200,last_debts_owed_by_committee:0,disbursements:800});
const pac=(id,amount=100)=>({sub_id:id,committee_id:args.committee,transaction_id:'T'+id,contribution_receipt_amount:amount,contribution_receipt_date:'2026-02-01',contributor_name:'Example PAC',file_number:1234});
const response=obj=>new Response(JSON.stringify(obj),{headers:{'content-type':'application/json'}});
function database(){const db=openDatabase(':memory:');db.exec(migration);db.exec(`INSERT INTO metadata VALUES ('initialized','test fixture'),('feeds','${feedSignature()}')`);return db;}

test('FEC seek pagination preserves exact cursor values and rejects a repeated cursor',()=>{
  const url='https://api.open.fec.gov/v1/schedules/schedule_a/?per_page=100';
  const page={results:[{}],pagination:{last_indexes:{last_index:'4010120269999999999',last_contribution_receipt_date:'2026-01-01'}}};
  const next=fecNext(url,page);assert.equal(new URL(next).searchParams.get('last_index'),'4010120269999999999');
  assert.throws(()=>fecNext(next,page),/stopped advancing/);
  assert.equal(fecNext(next,{results:[],pagination:{}}),null);
  // A total split by recipient, size or state ends on its last numbered page even when that page is full; a list of
  // transactions with a full page and no cursor is still an error.
  const full=Array.from({length:100},(_,i)=>({committee_id:`C${String(i).padStart(8,'0')}`}));
  assert.equal(fecNext('https://api.open.fec.gov/v1/schedules/schedule_b/by_recipient_id/?recipient_id=C00000001&cycle=2024&per_page=100',{results:full,pagination:{page:1,pages:1,count:100,per_page:100}}),null);
  assert.match(fecNext('https://api.open.fec.gov/v1/schedules/schedule_b/by_recipient_id/?recipient_id=C00000001&cycle=2024&per_page=100',{results:full,pagination:{page:1,pages:2,count:150,per_page:100}}),/page=2/);
  assert.throws(()=>fecNext('https://api.open.fec.gov/v1/schedules/schedule_a/?committee_id=C00000001&per_page=100',{results:full,pagination:{pages:1,count:100,per_page:100}}),/omitted a required pagination cursor/);
});
test('FEC numeric identifiers are parsed without precision loss',async()=>{
  const result=await requestSource('https://api.open.fec.gov/v1/test/',{FEC_API_KEY:'test',fetch:async()=>new Response('{"results":[{"sub_id":4010120269999999999}],"pagination":{"last_indexes":{"last_index":4010120269999999999}}}')});
  assert.equal(result.results[0].sub_id,'4010120269999999999');assert.equal(result.pagination.last_indexes.last_index,'4010120269999999999');
});
test('campaign records require the expected identity, cycle, reporting dates and amount',()=>{
  assert.equal(normalizeCampaign(campaign(),args.committee,2026).receipts,1000);
  assert.throws(()=>normalizeCampaign({...campaign(),committee_id:'C00000000'},args.committee,2026),/does not match/);
  assert.throws(()=>normalizeCampaign({...campaign(),coverage_end_date:null},args.committee,2026),/dates/);
  assert.throws(()=>normalizeCampaign({...campaign(),receipts:null},args.committee,2026),/missing/);
});
test('outside spending deduplicates exact repeated transactions and keeps negative corrections',()=>{
  const row={id:'1',transaction:'T1',file:'1',committee:'C00000001',name:'Example',date:'2026-03-01',amount:100,direction:'S',election:'G2026',memo:false};
  const result=summarizeTransactions([row,{...row,id:'2',file:'2'},{...row,id:'3',transaction:'T2',amount:-20},{...row,id:'4',transaction:'T3',amount:50,direction:'O'},{...row,id:'5',transaction:'T4',election:'P2026'},{...row,id:'6',transaction:'T5',memo:true},{...row,id:'7',transaction:'T6',date:'2027-01-01'}],'outside',args,'2026-10-03');
  assert.equal(result.support,80);assert.equal(result.oppose,50);assert.equal(result.total,130);assert.equal(result.count,3);assert.equal(result.excluded.duplicates,1);assert.equal(result.excluded.memo,1);assert.equal(result.excluded.otherElection,1);assert.equal(result.excluded.outOfPeriod,1);
});
test('source failures do not leak API keys or accept redirects to arbitrary hosts',async()=>{
  await assert.rejects(requestSource('https://example.com/?api_key=secret',{FEC_API_KEY:'secret'}),/Unapproved/);
  await assert.rejects(requestSource('https://api.open.fec.gov/v1/test/',{FEC_API_KEY:'secret',fetch:async()=>new Response('secret',{status:429,headers:{'Retry-After':'120'}})}),e=>e.retryAfter===120000&&!e.message.includes('secret'));
});
test('a failed refresh preserves the last successful campaign snapshot',async()=>{
  const db=database();await addJob(db,'campaign:ossoff','campaign','ossoff',args);
  const env={DB:db,FEC_API_KEY:'test',fetch:async()=>response({results:[campaign()],pagination:{pages:1,page:1}})};
  await runRefresh(env,{steps:1});let profile=await getProfile(env,'ossoff');assert.equal(profile.sections.campaign.receipts,1000);
  await statement(db,'UPDATE jobs SET next_due=0').run();env.fetch=async()=>new Response('down',{status:503});
  await runRefresh(env,{steps:1});profile=await getProfile(env,'ossoff');assert.equal(profile.sections.campaign.receipts,1000);
  const job=await statement(db,'SELECT status,failures,last_success FROM jobs').first();assert.equal(job.status,'error');assert.equal(job.failures,1);assert.ok(job.last_success);db.close();
});
test('multi-page transactions remain unpublished until the final page, then replace rather than append',async()=>{
  const db=database();await addJob(db,'pac:ossoff','pac','ossoff',args);let phase=0;
  const env={DB:db,FEC_API_KEY:'test',fetch:async url=>{if(phase===1)return response({results:[pac('3',25)],pagination:{}});return new URL(url).searchParams.has('last_index')?response({results:[],pagination:{}}):response({results:[pac('1',100),pac('2',50)],pagination:{last_indexes:{last_index:'2',last_contribution_receipt_date:'2026-02-01'}}});}};
  await runRefresh(env,{steps:1});assert.equal((await getProfile(env,'ossoff')).sections.pac,undefined);
  await statement(db,'UPDATE jobs SET next_due=0').run();await runRefresh(env,{steps:1});assert.equal((await getProfile(env,'ossoff')).sections.pac.total,150);
  phase=1;await statement(db,'UPDATE jobs SET next_due=0').run();await runRefresh(env,{steps:1});assert.equal((await getProfile(env,'ossoff')).sections.pac.total,25);db.close();
});
test('a published vote is never scheduled again and does not go stale',async()=>{
  const db=database();const vote={chamber:'H',year:2026,number:1};await addJob(db,'vote:H:2026:1','vote','h-2026-1',vote);
  const xml='<rollcall-vote><vote-metadata><rollcall-num>1</rollcall-num><action-date>6-Jan-2026</action-date><vote-question>Passage</vote-question></vote-metadata><vote-data><recorded-vote><legislator name-id="C001035">Collins</legislator><vote>Yea</vote></recorded-vote></vote-data></rollcall-vote>';
  let requests=0;const env={DB:db,fetch:async()=>{requests++;return new Response(xml);}};
  await runRefresh(env,{steps:1});
  await statement(db,"UPDATE jobs SET last_success='2020-01-01T00:00:00.000Z'").run();await runRefresh(env,{steps:1});assert.equal(requests,1);
  const job=(await getStatus(env)).jobs.find(j=>j.id==='vote:H:2026:1');assert.equal(job.status,'ready');assert.equal(job.stale,false);db.close();
});
test('a new database starts from the bundled seed; the same export isn\'t loaded again, and one for another cycle gives only what still holds',async()=>{
  const config=withRemovedConfig(JSON.parse(await fs.readFile(new URL('../data/config.json',import.meta.url),'utf8')));
  const checked='2026-10-01T12:00:00.000Z',vote={chamber:'S',congress:117,session:1,number:1};
  const seed={version:1,exportedAt:checked,scope:seedScope(config),voters:voterHashes(),jobs:[
    {id:'campaign:ossoff',kind:'campaign',subject:'ossoff',args:{committee:args.committee,cycle:2026},lastSuccess:checked,checkedThrough:'2026-06-30',run:'r1',snapshot:normalizeCampaign(campaign(4321),args.committee,2026)},
    {id:'vote:S:117:1:1',kind:'vote',subject:'117-1-1',args:vote,lastSuccess:checked,checkedThrough:null,run:'r2',snapshot:{id:'117-1-1',chamber:'S',number:1,date:'2021-01-06',positions:{ossoff:'Yea'}}}]};
  const fresh=()=>{const db=openDatabase(':memory:');db.exec(migration);return db;};
  let db=fresh();await initialize(db,seed);const env={DB:db};
  const profile=await getProfile(env,'ossoff');assert.equal(profile.sections.campaign.receipts,4321);assert.equal(profile.votes[0].position,'Yea');
  const jobs=Object.fromEntries((await statement(db,'SELECT id,status,next_due FROM jobs').all()).results.map(j=>[j.id,j]));
  assert.equal(jobs['campaign:ossoff'].status,'ready');assert.equal(jobs['campaign:ossoff'].next_due,Date.parse(checked)+86400000);
  assert.equal(jobs['vote:S:117:1:1'].next_due,Number.MAX_SAFE_INTEGER);assert.equal(jobs['pac:ossoff'].status,'pending');
  await initialize(db,{...seed,jobs:[{...seed.jobs[0],snapshot:normalizeCampaign(campaign(1),args.committee,2026)}]});
  assert.equal((await getProfile(env,'ossoff')).sections.campaign.receipts,4321);db.close();
  // Exported for another cycle: this campaign record names a committee that isn't the one the config gives Ossoff.
  db=fresh();await initialize(db,{...seed,scope:{...seed.scope,cycle:2028}});
  assert.equal((await getProfile({DB:db},'ossoff')).sections.campaign,undefined);db.close();
});
test('a seed exported for an earlier Congress gives the records that still hold under this config (Dec. 20, 2026)',async()=>{
  const fresh=()=>{const db=openDatabase(':memory:');db.exec(migration);return db;};
  // The checks this config sets up, as a new database starts with them.
  const plain=fresh();await initialize(plain);
  const planned=(await statement(plain,'SELECT id,kind,subject,args FROM jobs').all()).results.map(j=>({...j,args:JSON.parse(j.args)}));plain.close();
  const has=new Set(planned.map(j=>j.id)),cfg=JSON.parse(await fs.readFile(new URL('../data/config.json',import.meta.url),'utf8'));
  const now=seedScope(cfg),old={cycle:now.cycle-2,congress:now.congress-1,session:now.session,year:now.year-2};
  const bluesky=planned.find(j=>j.kind==='bluesky'),legislation=planned.find(j=>j.kind==='legislation');
  const months=planned.find(j=>j.kind==='donor-months'&&Array.isArray(j.args.orgs)&&!j.args.orgs.length);
  // Someone whose campaign totals come once the FEC check finds their committee.
  const chained=cfg.people.find(p=>p.fecCand&&!p.fecCmte&&has.has(`committee:${p.id}`)&&!has.has(`campaign:${p.id}`));
  assert.ok(bluesky&&legislation&&months&&chained,'the config has each kind of check this test needs');
  const at='2026-12-01T12:00:00.000Z',rec=(id,kind,subject,args)=>({id,kind,subject,args,lastSuccess:at,checkedThrough:null,run:'r-'+id,snapshot:{from:'seed'}});
  const taken=[
    rec(bluesky.id,'bluesky',bluesky.subject,bluesky.args),                                  // the settings this config gives it
    rec(months.id,'donor-months',months.subject,{...months.args,orgs:['EXAMPLE CORP']}),     // plus what another check filled in
    rec(`campaign:${chained.id}`,'campaign',chained.id,{committee:'C00000001',cycle:now.cycle}), // found through the committee, this cycle
    rec('hearing:CHRG-118hhrg00001','hearing','CHRG-118hhrg00001',{pkg:'CHRG-118hhrg00001'})],   // a fixed record a check found
    left=[
    rec(legislation.id,'legislation',legislation.subject,{...legislation.args,congress:old.congress}), // the earlier Congress's bills
    rec(`pac:${chained.id}`,'pac',chained.id,{committee:'C00000001',cycle:old.cycle}),            // the earlier cycle's PAC money
    rec('campaign:nobody-configured','campaign','nobody-configured',{committee:'C00000002',cycle:now.cycle})]; // no longer configured
  const seed={version:1,exportedAt:'2026-12-02T00:00:00.000Z',scope:old,voters:voterHashes(),jobs:[...taken,...left]};
  const seededIds=async db=>new Set((await statement(db,"SELECT job_id FROM snapshots WHERE run_id LIKE 'r-%'").all()).results.map(r=>r.job_id));
  for(const existing of [false,true]){
    const db=fresh();if(existing)await initialize(db);
    assert.equal(await initialize(db,seed),taken.length,existing?'an existing database':'a new database');
    const ids=await seededIds(db);
    for(const j of taken)assert.ok(ids.has(j.id),`${j.id} is taken`);
    for(const j of left)assert.ok(!ids.has(j.id),`${j.id} is left out`);
    const job=async id=>{const r=await statement(db,'SELECT args,status,next_due FROM jobs WHERE id=?',id).first();return r&&{...r,args:JSON.parse(r.args)};};
    assert.deepEqual((await job(months.id)).args.orgs,['EXAMPLE CORP']);
    // The earlier Congress's check keeps this config's settings and is read as soon as the refresh runs.
    assert.deepEqual(await job(legislation.id),{args:legislation.args,status:'pending',next_due:0});
    db.close();
  }
});
test('an existing database takes the seed\'s newer records and keeps its own newer ones (Dec. 20, 2026)',async()=>{
  const config=withRemovedConfig(JSON.parse(await fs.readFile(new URL('../data/config.json',import.meta.url),'utf8')));
  const vote={chamber:'S',congress:117,session:1,number:1},snap=n=>normalizeCampaign(campaign(n),args.committee,2026);
  const camp=(at,n)=>({id:'campaign:ossoff',kind:'campaign',subject:'ossoff',args:{committee:args.committee,cycle:2026},lastSuccess:at,checkedThrough:'2026-06-30',run:'r'+n,snapshot:snap(n)});
  const seedOf=(exportedAt,jobs,voters=voterHashes())=>({version:1,exportedAt,scope:seedScope(config),voters,jobs});
  const db=openDatabase(':memory:');db.exec(migration);const env={DB:db};
  // A database that already exists (started before there was a seed) and has read nothing yet.
  assert.equal(await initialize(db),0);assert.equal((await getProfile(env,'ossoff')).sections.campaign,undefined);
  // The seed fills what it hasn't read.
  assert.equal(await initialize(db,seedOf('2026-10-02T00:00:00.000Z',[camp('2026-10-01T12:00:00.000Z',4321)])),1);
  assert.equal((await getProfile(env,'ossoff')).sections.campaign.receipts,4321);
  // The same export isn't read again, even with different contents.
  assert.equal(await initialize(db,seedOf('2026-10-02T00:00:00.000Z',[camp('2026-12-01T12:00:00.000Z',1)])),0);
  // This computer reads something newer; an older copy in the next export doesn't replace it.
  await statement(db,"UPDATE jobs SET last_success='2026-11-01T12:00:00.000Z' WHERE id='campaign:ossoff'").run();
  await statement(db,"INSERT OR REPLACE INTO snapshots(job_id,run_id,payload,updated_at) VALUES('campaign:ossoff','local',?,'2026-11-01T12:00:00.000Z')",JSON.stringify(snap(5555))).run();
  // A roll call the seed read with other voters is taken, and read again once.
  const roll={id:'vote:S:117:1:1',kind:'vote',subject:'117-1-1',args:vote,lastSuccess:'2026-10-01T12:00:00.000Z',checkedThrough:null,run:'v1',snapshot:{id:'117-1-1',chamber:'S',number:1,date:'2021-01-06',positions:{ossoff:'Yea'}}};
  assert.equal(await initialize(db,seedOf('2026-11-15T00:00:00.000Z',[camp('2026-10-15T12:00:00.000Z',1),roll],{...voterHashes(),S:'other'})),1);
  const profile=await getProfile(env,'ossoff');assert.equal(profile.sections.campaign.receipts,5555);assert.equal(profile.votes[0].position,'Yea');
  assert.equal((await statement(db,"SELECT next_due FROM jobs WHERE id='vote:S:117:1:1'").first()).next_due,0);
  // A newer copy in the seed replaces this computer's older one, and clears its error.
  await statement(db,"UPDATE jobs SET error='Timed out',failures=2 WHERE id='campaign:ossoff'").run();
  assert.equal(await initialize(db,seedOf('2026-12-02T00:00:00.000Z',[camp('2026-12-01T12:00:00.000Z',7777)])),1);
  assert.equal((await getProfile(env,'ossoff')).sections.campaign.receipts,7777);
  const job=await statement(db,"SELECT status,error,failures,next_due FROM jobs WHERE id='campaign:ossoff'").first();
  assert.deepEqual({...job},{status:'ready',error:null,failures:0,next_due:Date.parse('2026-12-01T12:00:00.000Z')+86400000});
  // A job in the middle of a run is left to finish.
  await statement(db,"UPDATE jobs SET cursor='page-2',status='pending' WHERE id='campaign:ossoff'").run();
  assert.equal(await initialize(db,seedOf('2026-12-10T00:00:00.000Z',[camp('2026-12-09T12:00:00.000Z',8888)])),0);
  assert.equal((await getProfile(env,'ossoff')).sections.campaign.receipts,7777);db.close();
});
test('an existing database moves its checks to the new Congress when data/config.json does (Dec. 20, 2026)',async()=>{
  const db=openDatabase(':memory:');db.exec(migration);await initialize(db);
  const {default:config}=await import('../data/config.json',{with:{type:'json'}});
  const was=seedScope(config),next={cycle:was.cycle+2,congress:was.congress+1,session:1,year:was.year+1};
  const read='2026-12-01T12:00:00.000Z',later=Date.now()+864e5;
  const job=async id=>{const r=await statement(db,'SELECT args,status,next_due,cursor,page,run_id,last_success FROM jobs WHERE id=?',id).first();return r&&{...r,args:JSON.parse(r.args)};};
  const scope=async()=>(await statement(db,"SELECT value FROM metadata WHERE key='scope'").first())?.value;
  assert.equal(await scope(),JSON.stringify(was),'a new database keeps the config\'s scope');
  // McClellan's campaign totals and PAC money were found through her committee check, for this cycle.
  const mcclellan=config.people.find(p=>p.id==='mcclellan');
  assert.ok(mcclellan&&mcclellan.fecCand&&!mcclellan.fecCmte&&mcclellan.bioguide,'the config has McClellan as this test needs her');
  for(const kind of ['campaign','pac'])await addJob(db,`${kind}:mcclellan`,kind,'mcclellan',{committee:'C00000001',cycle:was.cycle});
  // Fixed records other checks found: a roll call, a hearing, a committee meeting, a Congressional Record day.
  await addJob(db,'vote:S:119:2:5','vote','s-119-2-5',{chamber:'S',congress:119,session:2,number:5});
  await addJob(db,'hearing:CHRG-119hhrg00001','hearing','CHRG-119hhrg00001',{pkg:'CHRG-119hhrg00001'});
  await addJob(db,'meeting:house:118000','meeting','118000',{chamber:'house',congress:119,event:'118000'});
  await addJob(db,'crec-day:CREC-2026-12-01','crec-day','CREC-2026-12-01',{pkg:'CREC-2026-12-01'});
  // Everything has been read once.
  await statement(db,"UPDATE jobs SET status='ready',last_success=?,next_due=?",read,later).run();
  // PAC money on its second page, its first page's records not yet published; a person's top donor organizations,
  // filled in by another check; the House's list read on to roll call 281; the Senate's list reading a page right now.
  await statement(db,"UPDATE jobs SET status='pending',cursor='page-2',page=1,run_id='half' WHERE id='pac:mcclellan'").run();
  await statement(db,"INSERT INTO records(run_id,id,payload) VALUES('half','1','{}')").run();
  const months=(await statement(db,"SELECT id FROM jobs WHERE kind='donor-months' LIMIT 1").first()).id;
  await statement(db,'UPDATE jobs SET args=? WHERE id=?',JSON.stringify({...(await job(months)).args,orgs:['EXAMPLE CORP']}),months).run();
  await statement(db,"UPDATE jobs SET args=? WHERE id='house-next'",JSON.stringify({year:was.year,number:281})).run();
  await statement(db,"UPDATE jobs SET status='running' WHERE id='senate-index'").run();
  const trades=(await statement(db,"SELECT id FROM jobs WHERE kind='trades-senate' LIMIT 1").first()).id;
  const FIXED="SELECT id,args,next_due,last_success FROM jobs WHERE kind IN ('vote','hearing','meeting','crec-day','bill') ORDER BY id";
  const fixed=(await statement(db,FIXED).all()).results;
  assert.ok(fixed.some(j=>j.id.startsWith('bill:'))&&fixed.length>=5,'the config has key bills');
  Object.assign(config,next);
  try{
    await initialize(db);
    // Each check the config sets up has its settings and is read again from the start; one for the old cycle or
    // Congress counts as unread (so the bundled-snapshot export leaves its record out until then).
    const moved={status:'pending',next_due:0,cursor:null,page:0,run_id:null,last_success:null};
    assert.deepEqual(await job('legislation:mcclellan'),{...moved,args:{bioguide:mcclellan.bioguide,congress:next.congress,cycle:next.cycle}});
    assert.deepEqual(await job('committee:mcclellan'),{...moved,args:{candidate:mcclellan.fecCand,cycle:next.cycle}});
    assert.deepEqual((await job(months)).args.orgs,['EXAMPLE CORP'],'what another check filled in stays');
    assert.equal((await job(months)).args.cycle,next.cycle);
    const first=Math.max(0,...config.selectedVotes.filter(v=>v.chamber==='H'&&v.year===next.year).map(v=>v.number))+1;
    assert.deepEqual(await job('house-next'),{...moved,args:{year:next.year,number:first}},'the House\'s list starts over in the new year');
    // A senator's trade reports, now read from another year on, count as read until then.
    assert.deepEqual(await job(trades),{...moved,last_success:read,args:{...(await job(trades)).args,from:next.year-1}});
    // The campaign totals and PAC money found through the committee move to the new cycle; the unfinished run's
    // records go.
    for(const kind of ['campaign','pac'])assert.deepEqual(await job(`${kind}:mcclellan`),{...moved,args:{committee:'C00000001',cycle:next.cycle}});
    assert.equal((await statement(db,"SELECT COUNT(*) n FROM records WHERE run_id='half'").first()).n,0);
    // Roll calls, hearings, committee meetings, Congressional Record days and bills stay as they are.
    assert.deepEqual((await statement(db,FIXED).all()).results,fixed);
    // The check reading a page is left to finish, and the old scope stays until it has moved too.
    assert.deepEqual((await job('senate-index')).args,{congress:was.congress,session:was.session});
    assert.equal(await scope(),JSON.stringify(was));
    await statement(db,"UPDATE jobs SET status='ready' WHERE id='senate-index'").run();await initialize(db);
    assert.deepEqual(await job('senate-index'),{...moved,args:{congress:next.congress,session:next.session}});
    assert.equal(await scope(),JSON.stringify(seedScope(config)));
    // Once moved, nothing is read again on the next start.
    await statement(db,'UPDATE jobs SET next_due=?',later).run();await initialize(db);
    assert.equal((await statement(db,'SELECT COUNT(*) n FROM jobs WHERE next_due<?',later).first()).n,0);
    // The committee check, read for the new cycle, names another principal committee: the campaign totals and PAC
    // money move to it.
    await statement(db,"UPDATE jobs SET next_due=0 WHERE id='committee:mcclellan'").run();
    let asked=null;
    const env={DB:db,FEC_API_KEY:'test',fetch:async url=>{asked=new URL(url);return response({results:[{committee_id:'C00000009',name:'Friends of McClellan'}],pagination:{pages:1,page:1}});}};
    assert.equal((await runRefresh(env,{steps:1})).processed,1);
    assert.equal(asked.pathname,`/v1/candidate/${mcclellan.fecCand}/committees/`);assert.equal(asked.searchParams.get('cycle'),String(next.cycle));
    for(const kind of ['campaign','pac'])assert.deepEqual(await job(`${kind}:mcclellan`),{...moved,args:{committee:'C00000009',cycle:next.cycle}});
  }finally{Object.assign(config,was);}
  db.close();
});
test('a database with no scope saved, first started on this code after data/config.json moved on, still moves (Dec. 20, 2026)',async()=>{
  const db=openDatabase(':memory:');db.exec(migration);await initialize(db);
  const {default:config}=await import('../data/config.json',{with:{type:'json'}});
  const was=seedScope(config),next={cycle:was.cycle+2,congress:was.congress+1,session:1,year:was.year+1},later=Date.now()+864e5;
  const job=async id=>{const r=await statement(db,'SELECT args FROM jobs WHERE id=?',id).first();return r&&JSON.parse(r.args);};
  const scope=async()=>(await statement(db,"SELECT value FROM metadata WHERE key='scope'").first())?.value;
  const unsave=()=>statement(db,"DELETE FROM metadata WHERE key='scope'").run();
  const mcclellan=config.people.find(p=>p.id==='mcclellan');
  await statement(db,"UPDATE jobs SET status='ready',last_success='2026-12-01T12:00:00.000Z',next_due=?",later).run();
  // Made before scopes were saved, with the config where it was: nothing is read again, and the scope is saved.
  await unsave();await initialize(db);
  assert.equal(await scope(),JSON.stringify(was));
  assert.equal((await statement(db,'SELECT COUNT(*) n FROM jobs WHERE next_due<?',later).first()).n,0);
  // The config moves on before its first start on this code: the checks show the scope they're set up for.
  await unsave();
  await statement(db,"UPDATE jobs SET status='running' WHERE id='legislation:mcclellan'").run();
  Object.assign(config,next);
  try{
    await initialize(db);
    assert.deepEqual(await job('senate-index'),{congress:next.congress,session:next.session});
    assert.equal((await job('committee:mcclellan')).cycle,next.cycle);
    // The check reading a page is left to finish, and the scope the checks showed is saved, so the next start moves it
    // rather than reading the scope from checks that have mostly moved.
    assert.equal((await job('legislation:mcclellan')).congress,was.congress);
    assert.equal(await scope(),JSON.stringify(was));
    await statement(db,"UPDATE jobs SET status='ready' WHERE id='legislation:mcclellan'").run();await initialize(db);
    assert.deepEqual(await job('legislation:mcclellan'),{bioguide:mcclellan.bioguide,congress:next.congress,cycle:next.cycle});
    assert.equal(await scope(),JSON.stringify(seedScope(config)));
  }finally{Object.assign(config,was);}
  db.close();
});
test('concurrent refreshers respect the lock',async()=>{
  const db=database();await addJob(db,'campaign:ossoff','campaign','ossoff',args);
  await statement(db,"INSERT INTO locks VALUES ('refresh','other',?)",Date.now()+60000).run();
  const result=await runRefresh({DB:db},{steps:1});assert.equal(result.busy,true);db.close();
});
test('manual refresh cannot be triggered cross-origin or on the hosted worker',async()=>{
  const request=new Request('http://localhost:8787/api/refresh',{method:'POST',headers:{Origin:'https://evil.example','X-Requested-With':'PublicLedger'}});
  assert.equal((await worker.fetch(request,{LOCAL_MODE:true},{})).status,403);
  assert.equal((await worker.fetch(request,{LOCAL_MODE:false},{})).status,403);
});
test('House vote mapping uses Bioguide IDs; Senate uses LIS member IDs, never names',()=>{
  const parser=new XMLParser({ignoreAttributes:false,parseTagValue:false});
  const senate=parser.parse('<roll_call_vote><congress>119</congress><session>2</session><vote_number>1</vote_number><vote_date>January 6, 2026, 12:00 PM</vote_date><vote_title>Example vote</vote_title><members><member><last_name>Collins</last_name><party>R</party><state>ME</state><lis_member_id>S252</lis_member_id><vote_cast>Nay</vote_cast></member><member><last_name>Collins</last_name><party>R</party><state>GA</state><lis_member_id>S999</lis_member_id><vote_cast>Yea</vote_cast></member><member><last_name>King</last_name><party>I</party><state>ME</state><lis_member_id>S363</lis_member_id><vote_cast>Yea</vote_cast></member></members></roll_call_vote>');
  const people=[{id:'collins',name:'Susan M. Collins',bioguide:'C001035',lis:'S252',state:'ME',chamber:'S'},{id:'king',name:'Angus S. King',bioguide:'K000383',lis:null,state:'ME',chamber:'S'}];
  const v=normalizeVote(senate,{chamber:'S',congress:119,session:2,number:1},people);assert.equal(v.positions.collins,'Nay');
  assert.equal(v.positions.king,undefined,'no LIS ID, so no inferred vote even though the surname and state match');
  assert.deepEqual(v.byParty,{R:{Nay:1,Yea:1},I:{Yea:1}},'party totals from every member in the file');
  assert.throws(()=>normalizeVote(senate,{chamber:'S',congress:119,session:2,number:2},people),/identity/);
  const house=parser.parse('<rollcall-vote><vote-metadata><rollcall-num>1</rollcall-num><action-date>6-Jan-2026</action-date><vote-question>Passage</vote-question></vote-metadata><vote-data><recorded-vote><legislator name-id="C001035" party="R">Another name</legislator><vote>Yea</vote></recorded-vote><recorded-vote><legislator name-id="X000001" party="D">Someone</legislator><vote>No</vote></recorded-vote></vote-data></rollcall-vote>');
  const hv=normalizeVote(house,{chamber:'H',year:2026,number:1},people);
  assert.equal(hv.positions.collins,'Yea');assert.deepEqual(hv.byParty,{R:{Yea:1},D:{Nay:1}},'"No" counts as Nay');
});

test('adding a senator reads the Senate roll calls already read once more, so their positions are filled in',async()=>{
  const db=openDatabase(':memory:');db.exec(migration);await initialize(db);
  await statement(db,"UPDATE jobs SET status='ready',last_success='2026-10-01T00:00:00Z',next_due=? WHERE kind='vote'",Date.now()+864e5).run();
  const senateVote=(await statement(db,"SELECT id FROM jobs WHERE id LIKE 'vote:S:%' LIMIT 1").first()).id,houseVote=(await statement(db,"SELECT id FROM jobs WHERE id LIKE 'vote:H:%' LIMIT 1").first())?.id;
  const {default:config}=await import('../data/config.json',{with:{type:'json'}});
  config.people.push({id:'newsenator',name:'New Senator',short:'Senator',bioguide:'N000001',lis:'S999',chamber:'S',state:'ME',ids:{},social:{bluesky:[],threads:[]},inOffice:true,official:null});
  try{
    await initialize(db);
    assert.equal((await statement(db,'SELECT status FROM jobs WHERE id=?',senateVote).first()).status,'pending');
    if(houseVote)assert.equal((await statement(db,'SELECT status FROM jobs WHERE id=?',houseVote).first()).status,'ready','House roll calls are not read again for a senator');
    assert.ok(await statement(db,"SELECT id FROM jobs WHERE id='legislation:newsenator'").first(),'the new senator gets their own jobs');
    await statement(db,"UPDATE jobs SET status='ready' WHERE kind='vote'").run();await initialize(db);
    assert.equal((await statement(db,'SELECT status FROM jobs WHERE id=?',senateVote).first()).status,'ready','only once');
  }finally{config.people.pop();}
  db.close();
});

test('the home cards get everyone\'s campaign and outside-money totals in one request',async()=>{
  const db=database();
  await addJob(db,'campaign:murkowski','campaign','murkowski',args);await addJob(db,'outside:murkowski','outside','murkowski',args);
  const snap=(id,payload)=>statement(db,'INSERT INTO snapshots(job_id,run_id,payload,updated_at) VALUES(?,?,?,?)',id,'r',JSON.stringify(payload),'2026-10-01').run();
  await snap('campaign:murkowski',{receipts:1234,cash:50,start:'2025-01-01',end:'2026-09-30',individual:1000,pac:200,committee:'C00000001',rows:[]});
  await snap('outside:murkowski',{support:10,oppose:20,through:'2026-10-20',rows:[{amount:10}]});
  const {people}=await getCards({DB:db});
  // (with every total a basic profile's campaign is built from, for Big Money Independence on the cards; the rows stay out)
  const none=Object.fromEntries(['itemized','unitemized','party','transfers','candidate','loans','self','disbursements','debts','source'].map(k=>[k,null]));
  assert.deepEqual(people.murkowski,{campaign:{receipts:1234,cash:50,start:'2025-01-01',end:'2026-09-30',individual:1000,pac:200,committee:'C00000001',...none},outside:{support:10,oppose:20,through:'2026-10-20'}});
  const res=await worker.fetch(new Request('http://x/api/cards'),{DB:db},{});assert.equal(res.status,200);
  db.close();
});
