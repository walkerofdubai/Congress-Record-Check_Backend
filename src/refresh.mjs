import config from '../data/config.json' with {type:'json'};
import COMMITTEES from '../public/committees.json' with {type:'json'};
import {fetchPage,summarize,SourceError,describeFailure,requestSource,missingKey,voteURL,HOSTS,DEFAULT_PER_RUN} from './sources.mjs';
import {voteviewFiles,voteviewSenateVote,voteviewSenateIndex} from './voteview.mjs';
import {FEEDS,FEED_KINDS,RETIRED_FEEDS,RESHAPED_FEEDS,FEEDS_VERSION,normalizeHouseApiVote,houseApiURL,history,SINCE} from './feeds.mjs';
import {mergeTrades,mergeStateBills,mergeNews,committeeDiff,mergeHearings,mergeLegal,mergeStatements,donorOrgs} from './merge.mjs';

const DAY=86400000;
// A recorded roll call does not change, so a published vote is never fetched again.
const NEVER=Number.MAX_SAFE_INTEGER;
// How often a job runs: its source's setting, which can depend on the job (a past year's index is checked weekly).
const everyOf=(kind,args)=>{const e=FEEDS[kind]?.every;const v=typeof e==='function'?e(typeof args==='string'?JSON.parse(args):args||{}):e;return v??(kind==='vote'?NEVER:kind==='committee'?7*DAY:DAY);};
const nextRefresh=(kind,from=Date.now(),args)=>{const every=everyOf(kind,args);return every===NEVER?NEVER:from+every;};
// A job still catching up on its history (a backlog of trade reports, CRS reports back to historyFrom) publishes what
// it has read and runs again this soon, instead of waiting a day.
const CATCH_UP=10*60_000;
// The host each job kind calls, which decides the key it needs and which jobs share a rate limit.
const LEGACY_HOST={campaign:'api.open.fec.gov',committee:'api.open.fec.gov',pac:'api.open.fec.gov',outside:'api.open.fec.gov',legislation:'api.congress.gov','senate-index':'www.senate.gov','house-next':'clerk.house.gov',vote:'clerk.house.gov'};
const hostOf=kind=>FEEDS[kind]?.host||LEGACY_HOST[kind];
export const ALL_KINDS=[...Object.keys(LEGACY_HOST),...FEED_KINDS];
const nowISO=()=>new Date().toISOString();
export const statement=(db,sql,...args)=>db.prepare(sql).bind(...args);
export async function addJob(db,id,kind,subject,args,due=0) {
  await statement(db,'INSERT OR IGNORE INTO jobs (id,kind,subject,args,next_due) VALUES (?,?,?,?,?)',id,kind,subject,JSON.stringify(args),due).run();
}
const financeJobs=(p,committee,cycle)=>['campaign','pac'].map(kind=>({id:`${kind}:${p.id}`,kind,subject:p.id,args:{committee,cycle}}));
// A person's campaign totals and PAC money once their committee check has found the committee. Since Dec. 20, 2026 a
// check already there moves to the committee and cycle found (a new cycle, or a new principal committee for it),
// unless data/config.json names the committee (fecCmte).
async function addFinance(db,p,committee,cycle) {
  for(const j of financeJobs(p,committee,cycle)){
    await addJob(db,j.id,j.kind,j.subject,j.args);
    if(p.fecCmte)continue;
    const had=await statement(db,'SELECT id,args,status,run_id,published_run FROM jobs WHERE id=?',j.id).first(),args=JSON.parse(had.args);
    if(!sameSettings(j.args,args))await moveJob(db,had,args,fill(args,j.args));
  }
}
export const seedScope=c=>({cycle:c.cycle,congress:c.congress,session:c.session,year:c.year});
const SCOPE_KEYS=['cycle','congress','session','year'];
// A field the config leaves empty in a check's settings is one another check fills in (a person's top donor
// organizations, their outside spenders), so it doesn't count when the seed's settings are compared with the config's.
const blank=v=>v==null||v===''||(typeof v==='object'&&!Object.keys(v).length);
const canonical=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:1)):x);
const sameSettings=(planned,seeded)=>Object.entries(planned).every(([k,v])=>blank(v)||canonical(v)===canonical(seeded?.[k]));
// A check's settings with the given ones in place, except those left blank, which another check fills in.
const fill=(args,given)=>({...args,...Object.fromEntries(Object.entries(given).filter(([,v])=>!blank(v)))});
// The settings a check is compared on: the House's list of new roll calls by its year alone, since the roll call it
// asks for next moves on as it reads.
const settingsOf=j=>j.kind==='house-next'?{year:j.args.year}:j.args;
// A check given other settings (ensureScope, addFinance) is read again as soon as the refresh runs, from the start, its
// unpublished pages dropped; its published snapshot stays on the site meanwhile. When its cycle, Congress, session or
// year changed, its last read is forgotten too, since that was for the old one: until it's read again, the
// bundled-snapshot export leaves it out (scripts/export-seed.mjs), so a record for the 119th Congress isn't sent out as
// the 120th's, and a seeded copy read with the new settings is taken (mergeSeed). Other changes keep it (a senator's
// trade reports read from another year on still count as read meanwhile). A check reading a page right now (status
// running) is left as it is: returns false then.
async function moveJob(db,j,from,args){
  const forget=SCOPE_KEYS.some(k=>Object.hasOwn(args,k)&&canonical(args[k])!==canonical(from?.[k]));
  const r=await statement(db,"UPDATE jobs SET args=?,next_due=0,cursor=NULL,page=0,run_id=NULL,last_success=CASE WHEN ? THEN NULL ELSE last_success END,failures=0,error=CASE WHEN status='blocked' THEN error ELSE NULL END,status=CASE WHEN status='blocked' THEN status ELSE 'pending' END WHERE id=? AND status!='running'",JSON.stringify(args),forget?1:0,j.id).run();
  if(!r?.meta?.changes)return false;
  if(j.run_id&&j.run_id!==j.published_run)await statement(db,'DELETE FROM records WHERE run_id=?',j.run_id).run();
  return true;
}
// Which of a seed's records still hold under this config when the seed was exported for another cycle, Congress,
// session or year (since Dec. 20, 2026; before, such a seed was ignored whole, so a new copy started empty from the day
// data/config.json moved to a new Congress until the publishing computer exported again):
// - a check this config sets up (plannedJobs) counts if its settings are the ones this config gives it;
// - a person's check that another check adds (campaign totals and PAC money found through their committee) counts if
//   the person is still configured and it names no cycle, Congress, session or year but this config's;
// - a record another check found (a roll call, hearing, committee meeting, Congressional Record day, bill) is a fixed
//   record and counts.
// Anyone no longer configured is left out.
function seedFilter(c){
  const plan=new Map(plannedJobs(c).map(j=>[j.id,settingsOf(j)])),people=new Set(c.people.map(p=>p.id)),perPerson=personKinds(c);
  return j=>{
    if(plan.has(j.id))return sameSettings(plan.get(j.id),j.args);
    if(perPerson.has(j.kind)&&j.id===`${j.kind}:${j.subject}`)return people.has(j.subject)&&SCOPE_KEYS.every(k=>j.args?.[k]==null||j.args[k]===c[k]);
    return true;
  };
}
// The bundled seed (scripts/seed-files.mjs) loaded into this database, new or not (since Dec. 20, 2026; before, only a
// new database read it): each record this computer hasn't read, or read before the seed's copy was, is taken from the
// seed with its original check date, so the refresh only reads what's newer. A job in the middle of a run is left to
// finish. A seed for another cycle, Congress, session or year gives only the records that still hold (seedFilter), and
// one already loaded (the same export date) isn't read again. Roll calls hold the positions of the people configured
// when the seed was exported: a new database takes the seed's voters (and ensureFeeds re-reads them if they differ); an
// existing one re-reads such a seeded roll call once. Returns how many records it took.
export async function mergeSeed(db,seed,{fresh=false}={}) {
  if(seed?.version!==1||!seed.scope||!seed.jobs)return 0;
  const fits=JSON.stringify(seed.scope)===JSON.stringify(seedScope(config))?()=>true:seedFilter(config);
  if(!fresh&&(await statement(db,"SELECT value FROM metadata WHERE key='seeded'").first())?.value===seed.exportedAt)return 0;
  if(fresh)for(const [chamber,value] of Object.entries(seed.voters||{}))await statement(db,'INSERT OR REPLACE INTO metadata(key,value) VALUES(?,?)',`voters-${chamber}`,value).run();
  const now=voterHashes();let taken=0,batch=[];
  for(const j of seed.jobs) {
    if(!fits(j))continue;
    const local=await statement(db,'SELECT last_success,cursor,status FROM jobs WHERE id=?',j.id).first();
    if(local&&(local.cursor!=null||local.status==='running'))continue;
    if(local?.last_success&&!(Date.parse(j.lastSuccess)>Date.parse(local.last_success)))continue;
    const chamber=j.kind==='vote'?j.id.split(':')[1]:null,reread=!fresh&&chamber&&seed.voters?.[chamber]!==now[chamber];
    if(!local)batch.push(statement(db,'INSERT OR IGNORE INTO jobs (id,kind,subject,args,next_due) VALUES (?,?,?,?,0)',j.id,j.kind,j.subject,JSON.stringify(j.args)));
    // Seeded data keeps its original check date, so an old seed is refreshed promptly once keys are present.
    batch.push(statement(db,"UPDATE jobs SET args=?,status='ready',error=NULL,failures=0,last_success=?,checked_through=?,published_run=?,next_due=? WHERE id=?",JSON.stringify(j.args),j.lastSuccess,j.checkedThrough,j.run,reread?0:nextRefresh(j.kind,Date.parse(j.lastSuccess),j.args),j.id),
      statement(db,'INSERT OR REPLACE INTO snapshots(job_id,run_id,payload,updated_at) VALUES(?,?,?,?)',j.id,j.run,JSON.stringify(j.snapshot),j.lastSuccess));
    taken++;
    if(batch.length>=600){await db.batch(batch);batch=[];}
  }
  if(batch.length)await db.batch(batch);
  await statement(db,"INSERT OR REPLACE INTO metadata(key,value) VALUES('seeded',?)",String(seed.exportedAt)).run();
  return taken;
}
// The jobs the configured sources call for, and a signature of them: when a source, a person or a key bill is added,
// the signature changes and the missing jobs are added, without touching existing ones. Every configured person gets
// every eligible source check; each feed decides whether it has the IDs and other details it needs for that person.
const feedJobs=(c=config)=>FEED_KINDS.flatMap(kind=>FEEDS[kind].jobs(c).map(j=>({...j,kind})));
const hash=text=>{let h=0;for(const c of text)h=(Math.imul(h,31)+c.charCodeAt(0))|0;return (h>>>0).toString(36);};
// Whose positions each chamber's roll calls record: Senate votes match people by LIS ID, House votes by Bioguide ID.
const voters=chamber=>hash(config.people.filter(p=>chamber==='S'?p.lis:p.bioguide&&p.chamber==='H').map(p=>p.id).sort().join('|'));
export const voterHashes=()=>({S:voters('S'),H:voters('H')});
export function feedSignature(){
  return `${FEEDS_VERSION}:${hash(FEEDS_VERSION+feedJobs().map(j=>j.id).join('|')+'#'+voters('S')+voters('H'))}`;
}
// Each person's campaign, PAC, outside-spending and sponsored-bill jobs. Added again with the feed jobs, so a person
// added to the config later gets them in an existing database too.
const personJobs=(p,c)=>[
  ...(p.fecCmte?financeJobs(p,p.fecCmte,c.cycle):p.fecCand?[{id:`committee:${p.id}`,kind:'committee',subject:p.id,args:{candidate:p.fecCand,cycle:c.cycle}}]:[]),
  ...(p.fecCand?[{id:`outside:${p.id}`,kind:'outside',subject:p.id,args:{candidate:p.fecCand,cycle:c.cycle}}]:[]),
  ...(p.bioguide?[{id:`legislation:${p.id}`,kind:'legislation',subject:p.id,args:{bioguide:p.bioguide,congress:c.congress,cycle:c.cycle}}]:[])];
async function addPerson(db,p,c){for(const j of personJobs(p,c))await addJob(db,j.id,j.kind,j.subject,j.args);}
// The jobs a new database starts with: the roll-call indexes and the config's key roll calls.
const voteJobId=v=>`vote:${v.chamber}:${v.chamber==='H'?v.year:v.congress+':'+v.session}:${v.number}`;
function startJobs(c){
  const house=c.selectedVotes.filter(v=>v.chamber==='H'&&v.year===c.year),latest=Math.max(0,...house.map(v=>v.number));
  return [{id:'senate-index',kind:'senate-index',subject:'Senate',args:{congress:c.congress,session:c.session}},
    {id:'house-next',kind:'house-next',subject:'House',args:{year:c.year,number:latest+1}},
    ...[...c.selectedVotes].reverse().map(v=>({id:voteJobId(v),kind:'vote',subject:v.id,args:v}))];
}
// Every job this config sets up before any check runs (the rest are added by checks: roll calls an index lists,
// hearings, a campaign's totals once its committee is known).
const plannedJobs=c=>[...startJobs(c),...c.people.flatMap(p=>personJobs(p,c)),...feedJobs(c)];
// The cycle, Congress, session and year (seedScope) this database's checks are set up for, kept in metadata ("scope")
// since Dec. 20, 2026. When data/config.json moves on (a new Congress sits on Jan. 3 of an odd year), the checks it
// sets up are added if missing (the new Congress's key roll calls) and each one brought up to the config's settings
// and read again (moveJob): a person's bills for the new Congress, committees and money for the new cycle, the
// Senate's roll-call list for the new session, the House's from the new year's first roll call. Fields another check
// fills in are kept (a person's top donor organizations). A person's campaign totals and PAC money found through their
// committee move to the new cycle, and their committee check, read again, may name another committee (addFinance).
// Records other checks found stay as they are: roll calls, hearings, committee meetings, Congressional Record days,
// bills. A check reading a page right now is moved on a later start; until every one has moved, the old scope stays.
// A database without a scope saved (a new one, or one made before Dec. 20, 2026) is taken to be set up for the scope
// its own checks show (scopeOf), so it moves too if the config moved on before its first start on this code.
async function ensureScope(db){
  const c=config,scope=JSON.stringify(seedScope(c));
  let known=(await statement(db,"SELECT value FROM metadata WHERE key='scope'").first())?.value;
  if(known===scope)return;
  const save=value=>statement(db,"INSERT OR REPLACE INTO metadata(key,value) VALUES('scope',?)",value).run();
  // A database with no scope saved (a new one, or one made before Dec. 20, 2026) is set up for what its own checks
  // show, so one first started on this code after the config has moved on still moves.
  if(!known){const one=sql=>statement(db,sql).first();known=JSON.stringify(scopeOf(c,{senate:await one(SCOPE_SQL.senate),house:await one(SCOPE_SQL.house),cycle:await one(SCOPE_SQL.cycle)}));}
  if(known===scope)return save(scope);
  const planned=plannedJobs(c),adds=planned.map(j=>statement(db,'INSERT OR IGNORE INTO jobs (id,kind,subject,args,next_due) VALUES (?,?,?,?,0)',j.id,j.kind,j.subject,JSON.stringify(j.args)));
  for(let i=0;i<adds.length;i+=600)await db.batch(adds.slice(i,i+600));
  const jobs=new Map(((await statement(db,'SELECT id,kind,subject,args,status,run_id,published_run FROM jobs').all()).results||[]).map(j=>[j.id,{...j,args:JSON.parse(j.args)}]));
  const moves=[];
  for(const p of planned){
    const j=jobs.get(p.id);
    if(j&&p.kind!=='vote'&&!sameSettings(settingsOf(p),j.args))moves.push([j,p.kind==='house-next'?p.args:fill(j.args,p.args)]);
  }
  const ids=new Set(planned.map(j=>j.id)),people=new Set(c.people.map(p=>p.id)),perPerson=personKinds(c);
  for(const j of jobs.values()){
    if(ids.has(j.id)||!perPerson.has(j.kind)||j.id!==`${j.kind}:${j.subject}`||!people.has(j.subject))continue;
    const moved=SCOPE_KEYS.filter(k=>j.args?.[k]!=null&&j.args[k]!==c[k]);
    if(moved.length)moves.push([j,{...j.args,...Object.fromEntries(moved.map(k=>[k,c[k]]))}]);
  }
  let left=0;for(const [j,args] of moves)if(!await moveJob(db,j,j.args,args))left++;
  // With checks still to move, the old scope is kept (saved, if it was only read from the checks), so a later start
  // moves them rather than reading the scope from checks that have mostly moved.
  await save(left?known:scope);
}
// The cycle, Congress, session and year a database's checks are set up for, from the checks themselves, for a database
// with no scope saved (ensureScope, and the bundled-snapshot export, scripts/export-seed.mjs): the Senate's roll-call
// list (its Congress and session), the House's (its year), and the cycle most people's FEC and sponsored-bill checks
// name. What the checks don't show is taken to be the config's. SCOPE_SQL's rows go in as read.
export const SCOPE_SQL={senate:"SELECT args FROM jobs WHERE id='senate-index'",house:"SELECT args FROM jobs WHERE id='house-next'",
  cycle:"SELECT json_extract(args,'$.cycle') AS v,COUNT(*) AS n FROM jobs WHERE kind IN ('committee','outside','legislation','campaign','pac') AND json_extract(args,'$.cycle') IS NOT NULL GROUP BY v ORDER BY n DESC LIMIT 1"};
export function scopeOf(c,{senate,house,cycle}){
  const s=senate?JSON.parse(senate.args):{},h=house?JSON.parse(house.args):{};
  return {cycle:cycle?.v??c.cycle,congress:s.congress??c.congress,session:s.session??c.session,year:h.year??c.year};
}
async function ensureFeeds(db){
  const v=await statement(db,"SELECT value FROM metadata WHERE key='feeds'").first(),sig=feedSignature();
  if(v?.value===sig)return;
  await removeRetired(db);
  await removeReshaped(db);
  await removeDeparted(db);
  for(const p of config.people)await addPerson(db,p,config);
  for(const j of feedJobs())await addJob(db,j.id,j.kind,j.subject,j.args);
  // Checks whose details come only from the config are brought up to date and run again; others keep theirs, since
  // another check fills them in (a person's top donor organizations, their outside spenders).
  for(const j of feedJobs())if(FEEDS[j.kind].configArgs)
    await statement(db,"UPDATE jobs SET args=?,next_due=0,cursor=NULL,page=0,status=CASE WHEN status='blocked' THEN status ELSE 'pending' END WHERE id=? AND args!=? AND status!='running'",JSON.stringify(j.args),j.id,JSON.stringify(j.args)).run();
  const version=await statement(db,"SELECT value FROM metadata WHERE key='feeds-version'").first();
  if(version?.value!==String(FEEDS_VERSION)){
    const kinds=FEED_KINDS.filter(k=>FEEDS[k].rereadOnUpgrade);
    if(kinds.length)await statement(db,`UPDATE jobs SET next_due=0 WHERE kind IN (${kinds.map(()=>'?').join(',')}) AND status!='running'`,...kinds).run();
    await statement(db,"INSERT OR REPLACE INTO metadata(key,value) VALUES('feeds-version',?)",String(FEEDS_VERSION)).run();
  }
  // A roll call is read once, with the positions of the people configured then. When someone who votes in that chamber
  // is added (every senator, say), the roll calls already read are read again once, so their positions are filled in.
  for(const chamber of ['S','H']){
    const key=`voters-${chamber}`,now=voters(chamber),known=await statement(db,'SELECT value FROM metadata WHERE key=?',key).first();
    if(known?.value===now)continue;
    await statement(db,"UPDATE jobs SET next_due=0,status='pending' WHERE kind='vote' AND id LIKE ? AND last_success IS NOT NULL AND status!='running'",`vote:${chamber}:%`).run();
    await statement(db,'INSERT OR REPLACE INTO metadata(key,value) VALUES(?,?)',key,now).run();
  }
  await statement(db,"INSERT OR REPLACE INTO metadata(key,value) VALUES('feeds',?)",sig).run();
}
// A source that was one check for each member and is now one for everyone (RESHAPED_FEEDS): the old checks, named
// "<kind>:<id>", go with their results; the new one is named after the kind alone.
async function removeReshaped(db){
  for(const kind of RESHAPED_FEEDS){
    const like=`${kind}:%`;
    await statement(db,'DELETE FROM records WHERE run_id IN (SELECT run_id FROM snapshots WHERE job_id LIKE ?)',like).run();
    await statement(db,'DELETE FROM snapshots WHERE job_id LIKE ?',like).run();
    await statement(db,'DELETE FROM refresh_history WHERE job_id LIKE ?',like).run();
    await statement(db,'DELETE FROM metadata WHERE key LIKE ?',`ticker:${like}`).run();
    await statement(db,'DELETE FROM jobs WHERE id LIKE ?',like).run();
  }
}
// The checks, saved results and history of sources that were turned off (RETIRED_FEEDS), so they no longer show on the
// Updates page or wait for a key.
async function removeRetired(db){
  for(const kind of RETIRED_FEEDS){
    const like=`${kind}:%`;
    await statement(db,'DELETE FROM records WHERE run_id IN (SELECT run_id FROM snapshots WHERE job_id LIKE ?)',like).run();
    await statement(db,'DELETE FROM snapshots WHERE job_id LIKE ?',like).run();
    await statement(db,'DELETE FROM refresh_history WHERE job_id LIKE ?',like).run();
    await statement(db,'DELETE FROM jobs WHERE kind=?',kind).run();
  }
}
// The kinds of check that are one per person, named "<kind>:<person id>".
const PERSON_LEGACY=['campaign','committee','pac','outside','legislation'];
function personKinds(c){
  const ids=new Set(c.people.map(p=>p.id));
  return new Set([...PERSON_LEGACY,...FEED_KINDS.filter(k=>!FEEDS[k].scope&&(()=>{const js=FEEDS[k].jobs(c);return js.length>0&&js.every(j=>ids.has(j.subject));})())]);
}
// Someone taken out of the config (a House member who left, when scripts/build-house.mjs runs after a new Congress is
// sworn in): their own checks and results go, so the refresh stops reading for them. Only the kinds of checks that are
// one per person are looked at, and only checks named "<kind>:<their id>".
async function removeDeparted(db){
  const ids=new Set(config.people.map(p=>p.id)),perPerson=personKinds(config);
  const {results}=await statement(db,'SELECT id,kind,subject FROM jobs').all();
  for(const j of results||[]){
    if(!perPerson.has(j.kind)||ids.has(j.subject)||j.id!==`${j.kind}:${j.subject}`)continue;
    await statement(db,'DELETE FROM records WHERE run_id IN (SELECT run_id FROM snapshots WHERE job_id=?)',j.id).run();
    await statement(db,'DELETE FROM snapshots WHERE job_id=?',j.id).run();
    await statement(db,'DELETE FROM refresh_history WHERE job_id=?',j.id).run();
    await statement(db,'DELETE FROM metadata WHERE key=?',`ticker:${j.id}`).run();
    await statement(db,'DELETE FROM jobs WHERE id=?',j.id).run();
  }
}
export async function initialize(db,seed=null) {
  // INSERT OR IGNORE preserves checkpoints and dates between restarts/deployments.
  const initialized=await statement(db,"SELECT value FROM metadata WHERE key='initialized'").first();
  // Returns how many records came from the seed.
  if(initialized){await ensureFeeds(db);await ensureScope(db);return seed?mergeSeed(db,seed):0;}
  const c=config;
  for(const j of startJobs(c))await addJob(db,j.id,j.kind,j.subject,j.args);
  for(const p of c.people)await addPerson(db,p,c);
  const taken=seed?await mergeSeed(db,seed,{fresh:true}):0;
  await ensureFeeds(db);await ensureScope(db);
  await statement(db,"INSERT OR REPLACE INTO metadata(key,value) VALUES('initialized',?)",nowISO()).run();
  return taken;
}
function needsKey(kind,env){const h=hostOf(kind);return h?missingKey(h,env):null;}
const keyMessage=m=>m==='SEC contact line'?'SEC contact line needed (SEC_USER_AGENT)':m==='Threads'?'Threads access token needed (THREADS_ACCESS_TOKEN)':`${m} API key needed`;
// Jobs whose args are filled in when another job finishes (a person's top donor organizations, their outside spenders).
const chainContext=db=>({
  addJob:(id,kind,subject,args)=>addJob(db,id,kind,subject,args),
  async setArgs(id,patch){
    const job=await statement(db,'SELECT args FROM jobs WHERE id=?',id).first();if(!job)return;
    const args={...JSON.parse(job.args),...patch};if(JSON.stringify(args)===job.args)return;
    await statement(db,"UPDATE jobs SET args=?,next_due=0,status=CASE WHEN status='blocked' THEN status ELSE 'pending' END WHERE id=?",JSON.stringify(args),id).run();
  }
});
const AFTER={outside:async(snapshot,job,ctx)=>{
  const by=new Map();for(const r of snapshot.rows||[])by.set(r.name,(by.get(r.name)||0)+Math.abs(r.amount||0));
  await ctx.setArgs(`outside-groups:${job.subject}`,{groups:[...by].sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x[0]).filter(Boolean)});
}};
// Senate roll calls and the Senate's list of new votes come from Senate.gov; when it turns scripts away (HTTP 403), from
// Voteview's files instead (src/voteview.mjs), and for the next six hours every Senate vote goes straight to Voteview.
const SENATE_PAUSE=6*60*60_000;let senateRefused=0;
const senateViaVoteview=(job,a)=>(job.kind==='vote'&&a.chamber==='S')||job.kind==='senate-index';
async function fromVoteview(job,a,env){
  const files=await voteviewFiles(a.congress,env);
  if(job.kind==='senate-index')return {rows:voteviewSenateIndex(files,a),next:null};
  return {rows:[voteviewSenateVote(files,a,config.people,voteURL(a))],next:null};
}
export const resetSenateRefusal=()=>{senateRefused=0;};
// House roll calls from 2023 on come from Congress.gov's House vote endpoint when its key is set; otherwise, and for
// votes it does not cover yet, from the House Clerk.
async function fetchJob(job,env){
  const a=JSON.parse(job.args);
  if(FEEDS[job.kind])return FEEDS[job.kind].page(job,a,env,config);
  if(senateViaVoteview(job,a)){
    if(Date.now()-senateRefused<SENATE_PAUSE)return fromVoteview(job,a,env);
    try{return await fetchPage(job,env,config);}
    catch(e){if(e?.statusCode!==403)throw e;senateRefused=Date.now();return fromVoteview(job,a,env);}
  }
  if(job.kind==='vote'&&a.chamber==='H'&&a.year>=2023&&env.CONGRESS_API_KEY){
    const d=await requestSource(houseApiURL(a),env,{allow404:true});
    if(d)return {rows:[{...normalizeHouseApiVote(d,a,config.people),source:`https://clerk.house.gov/Votes/${a.year}${a.number}`}],next:null};
  }
  return fetchPage(job,env,config);
}
const summarizeJob=(job,rows)=>FEEDS[job.kind]?(()=>{const s=FEEDS[job.kind].summarize(rows,JSON.parse(job.args),job,config);s.through=s.through||job.started_at.slice(0,10);return s;})():summarize(job,rows);
// steps: how many source pages one run fetches (the hosted worker's default stays small; the local server asks for more).
// Each source gets at most its perRun share of them, so a long queue for one source doesn't hold up the others, and a
// job that has started fetching pages finishes before new ones start, so its records are published sooner.
const perRun=host=>HOSTS[host]?.perRun??DEFAULT_PER_RUN;
export async function runRefresh(env,{steps=8}={}) {
  const db=env.DB;await initialize(db);
  const owner=crypto.randomUUID(),now=Date.now();
  const lock=await statement(db,"INSERT INTO locks (name,owner,expires_at) VALUES ('refresh',?,?) ON CONFLICT(name) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at WHERE locks.expires_at<? RETURNING owner",owner,now+5*60_000,now).first();
  if(lock?.owner!==owner)return {busy:true,processed:0};
  let processed=0;
  try {
    // Missing keys are a setup state. Do not consume the work budget retrying them.
    for(const kind of ALL_KINDS){
      const missing=needsKey(kind,env);
      if(missing)await statement(db,"UPDATE jobs SET status='blocked',error=? WHERE kind=? AND status!='blocked'",keyMessage(missing),kind).run();
      else await statement(db,"UPDATE jobs SET status='pending',error=NULL,next_due=0 WHERE status='blocked' AND kind=?",kind).run();
    }
    const used={};
    for(let step=0;step<Math.min(steps,200);step++) {
      const skip=ALL_KINDS.filter(k=>(used[hostOf(k)]||0)>=perRun(hostOf(k)));
      const job=await statement(db,`SELECT * FROM jobs WHERE status!='blocked' AND next_due<=?${skip.length?` AND kind NOT IN (${skip.map(()=>'?').join(',')})`:''} ORDER BY CASE WHEN cursor IS NULL THEN 1 ELSE 0 END, next_due, CASE kind WHEN 'senate-index' THEN 0 WHEN 'house-next' THEN 1 WHEN 'campaign' THEN 2 WHEN 'vote' THEN 3 ELSE 4 END, id LIMIT 1`,Date.now(),...skip).first();
      if(!job)break;
      if(needsKey(job.kind,env))continue;
      processed++;used[hostOf(job.kind)]=(used[hostOf(job.kind)]||0)+1;
      try {
        if(!job.run_id){job.run_id=crypto.randomUUID();job.started_at=nowISO();job.page=0;job.cursor=null;}
        await statement(db,"UPDATE jobs SET status='running',run_id=?,started_at=?,last_attempt=? WHERE id=?",job.run_id,job.started_at,nowISO(),job.id).run();
        if(job.page>=2000)throw new SourceError('Page limit exceeded; previous published data retained');
        const result=await fetchJob(job,env);
        const writes=result.rows.map(r=>statement(db,'INSERT OR REPLACE INTO records (run_id,id,payload) VALUES (?,?,?)',job.run_id,String(r.id),JSON.stringify(r)));
        for(let offset=0;offset<writes.length;offset+=80)await db.batch(writes.slice(offset,offset+80));
        if(result.next) {
          await statement(db,"UPDATE jobs SET cursor=?,page=page+1,status='pending',next_due=?,failures=0,error=NULL WHERE id=?",result.next,Date.now(),job.id).run();
          // New House votes are published individually; the discovery cursor continues on the next turn.
          if(job.kind==='house-next')for(const vote of result.rows)await registerHouse(db,vote,JSON.parse(job.args).year);
          continue;
        }
        const records=(await statement(db,'SELECT payload FROM records WHERE run_id=?',job.run_id).all()).results.map(r=>JSON.parse(r.payload));
        let snapshot=summarizeJob(job,records);
        const completed=nowISO(),oldRun=job.published_run;
        const through=snapshot.end||snapshot.through||snapshot.date||null;
        // Snapshot publication and success stamp are atomic; unfinished pages are never served.
        await db.batch([
          statement(db,'INSERT INTO snapshots(job_id,run_id,payload,updated_at) VALUES(?,?,?,?) ON CONFLICT(job_id) DO UPDATE SET run_id=excluded.run_id,payload=excluded.payload,updated_at=excluded.updated_at',job.id,job.run_id,JSON.stringify(snapshot),completed),
          statement(db,"UPDATE jobs SET status='ready',last_success=?,checked_through=?,published_run=?,next_due=?,run_id=NULL,cursor=NULL,page=0,failures=0,error=NULL WHERE id=?",completed,through,job.run_id,snapshot.more?Date.now()+CATCH_UP:nextRefresh(job.kind,Date.now(),job.args),job.id),
          statement(db,'INSERT INTO refresh_history(job_id,status,at,message,row_count) VALUES(?,?,?,?,?)',job.id,'success',completed,'Validated and published',records.length)
        ]);
        if(oldRun&&oldRun!==job.run_id)await statement(db,'DELETE FROM records WHERE run_id=?',oldRun).run();
        // The ticker's newest records from this check, kept small beside it (getTicker reads only these).
        if(TICKER_KINDS.includes(job.kind)){
          const was=tickerList((await statement(db,'SELECT value FROM metadata WHERE key=?',`ticker:${job.id}`).first())?.value);
          await statement(db,'INSERT OR REPLACE INTO metadata(key,value) VALUES(?,?)',`ticker:${job.id}`,JSON.stringify({v:TICKER_VERSION,from:completed,items:tickerRecent(job.kind,job.subject,snapshot,{previous:was?.items||null,stampNew:was?.v===TICKER_VERSION})})).run();
        }
        if(job.kind==='committee'){const p=config.people.find(p=>p.id===job.subject);await addFinance(db,p,snapshot.committee,config.cycle);}
        if(job.kind==='senate-index')for(const v of snapshot.rows){const a=JSON.parse(job.args);await addJob(db,`vote:S:${a.congress}:${a.session}:${v.number}`,'vote',`s-${a.congress}-${a.session}-${v.number}`,{chamber:'S',...a,number:v.number});}
        const after=FEEDS[job.kind]?.after||AFTER[job.kind];if(after)await after(snapshot,job,chainContext(db));
        if(job.kind==='house-next'&&result.nextProbe)await statement(db,'UPDATE jobs SET args=? WHERE id=?',JSON.stringify({...JSON.parse(job.args),number:result.nextProbe}),job.id).run();
      }catch(error){
        // Never save upstream URLs or response bodies: they may contain API credentials (see describeFailure).
        const message=error instanceof SourceError?error.message:describeFailure(error);
        const delay=Math.max(error.retryAfter||0,Math.min(DAY,60_000*2**Math.min(job.failures,10)));
        await db.batch([
          statement(db,"UPDATE jobs SET status='error',failures=failures+1,last_attempt=?,error=?,next_due=?,run_id=NULL,cursor=NULL,page=0 WHERE id=?",nowISO(),message,Date.now()+delay,job.id),
          statement(db,'INSERT INTO refresh_history(job_id,status,at,message) VALUES(?,?,?,?)',job.id,'error',nowISO(),message)
        ]);
        if(error.statusCode===429){
          const until=Date.now()+Math.max(delay,error.retryAfter||60*60_000);
          // A rate limit applies to the whole host, so every job on that host waits.
          const host=hostOf(job.kind),kinds=ALL_KINDS.filter(k=>hostOf(k)===host);
          await statement(db,`UPDATE jobs SET next_due=MAX(next_due,?) WHERE kind IN (${kinds.map(()=>'?').join(',')})`,until,...kinds).run();
        }
        if(job.run_id){const published=await statement(db,'SELECT published_run FROM jobs WHERE id=?',job.id).first();if(published?.published_run!==job.run_id)await statement(db,'DELETE FROM records WHERE run_id=?',job.run_id).run();}
      }
    }
    await statement(db,'DELETE FROM refresh_history WHERE id NOT IN (SELECT id FROM refresh_history ORDER BY id DESC LIMIT 2000)').run();
    return {busy:false,processed};
  }finally {await statement(db,'DELETE FROM locks WHERE name=? AND owner=?','refresh',owner).run();}
}
async function registerHouse(db,vote,year) {await addJob(db,`vote:H:${year}:${vote.number}`,'vote',vote.id,{chamber:'H',year,number:vote.number});}

// Whether a job reads a website directly rather than an API. House roll calls from 2023 on come through Congress.gov's
// API when its key is set (see fetchJob).
const isSite=(j,env)=>j.kind==='vote'&&/^vote:H:/.test(j.id)&&Number(j.id.split(':')[2])>=2023&&env.CONGRESS_API_KEY?false:!!HOSTS[hostOf(j.kind)]?.site;
// Campaign and outside-money totals for everyone, in one request: the home cards of people without reviewed research
// (the basic senator profiles) show these instead of loading each full profile.
// The Super PACs page's data: the site-wide super PAC check's latest snapshot, or null before its first read.
// ---------- The ticker's newest records (public/ticker.js, /api/ticker) ----------
// Stock trades reported in the last 45 days (with the date traded, for lateness) and annual disclosures filed in the last
// 45 days (with the net worth range they give, and the year before's), from each person's official trade and disclosure
// checks: the Latest updates page's 45 days. Each check keeps its own short list in metadata ("ticker:<job id>", as
// {v: TICKER_VERSION, from: the snapshot's time, items}) when it publishes, so the ticker reads a full snapshot only when
// its list is missing or older than the snapshot (a check published before this list was kept, or reports imported by
// hand with npm run efd:import). Each item carries "seen", when a check first read it: kept from the check's previous
// list, the time of this publish for an item new to it, and null on a check's first list (nothing on it is news; the
// ticker goes by its own date). Eulerpool's daily list of the newest trades in Congress (trades-eulerpool, one check for
// everyone) adds the trades it matched to a member; a trade the member's own House or Senate check also has shows once.
export const TICKER_KINDS=['trades-house','trades-senate','trades-eulerpool','net-worth-house','net-worth-senate'];
export const TICKER_DAYS={trade:45,filing:45};
export const TICKER_VERSION=2;
// A check's stored list: {v, from, items}, or a plain array (the first version's).
export function tickerList(value){
  let v=value;if(typeof v==='string'){try{v=JSON.parse(v);}catch{return null;}}
  return Array.isArray(v)?{v:1,from:null,items:v}:v&&Array.isArray(v.items)?v:null;
}
const daysBefore=(now,d)=>new Date(now-d*864e5).toISOString().slice(0,10);
const tickerKey=x=>x.kind==='trade'?`t:${x.id||[x.disclosed,x.ticker||x.asset,x.type,x.amount].join('|')}`:`f:${x.year}:${x.filed}`;
// stampNew false: an item new to the list is not news (the list was rebuilt with a wider window), so it goes by its date.
export function tickerRecent(kind,subject,snapshot,{now=Date.now(),previous=null,stampNew=true}={}){
  const today=new Date(now+864e5).toISOString().slice(0,10),out=[];
  const addTrades=(rows,who,src)=>{for(const x of rows||[])if(x?.disclosed&&x.disclosed>=daysBefore(now,TICKER_DAYS.trade)&&x.disclosed<=today)
    out.push({kind:'trade',subject:who,id:x.id||null,disclosed:x.disclosed,traded:x.traded||null,type:x.type||null,ticker:x.ticker||null,asset:x.ticker?null:(x.asset||null),amount:x.amount||null,owner:x.owner||null,...(src?{src}:{})});};
  if(kind==='trades-eulerpool'){
    // One list for everyone: each matched member's trades, keyed by member so the same trade for two people stays two.
    for(const [who,rows] of Object.entries(snapshot?.byPerson||{}))addTrades(rows.map(x=>({...x,id:x.id?`${who}:${x.id}`:null})),who,'eulerpool');
  }else if(/^trades-/.test(kind)){
    addTrades(snapshot?.rows,subject,null);
  }else if(snapshot?.filed){const f=String(snapshot.filed).slice(0,10);if(f>=daysBefore(now,TICKER_DAYS.filing)&&f<=today){
    // The net worth range it gives, and the year before's when that report was read too.
    const was=(snapshot.history||[]).find(h=>h&&h.year!=null&&snapshot.year!=null&&Number(h.year)<Number(snapshot.year));
    const range=x=>x&&Number.isFinite(x.low)&&Number.isFinite(x.high)?[x.low,x.high]:null;
    out.push({kind:'filing',subject,filed:f,year:snapshot.year??null,...(range(snapshot)?{worth:range(snapshot)}:{}),...(range(was)?{was:range(was),wasYear:was.year}:{})});}}
  const before=Array.isArray(previous)?new Map(previous.map(x=>[tickerKey(x),x.seen??null])):null,stamp=new Date(now).toISOString();
  for(const x of out)x.seen=before?(before.has(tickerKey(x))?before.get(tickerKey(x)):stampNew?stamp:null):null;
  return out.sort((a,b)=>String(b.disclosed||b.filed).localeCompare(String(a.disclosed||a.filed))).slice(0,kind==='trades-eulerpool'?80:20);
}
// The same trade from two checks (a member's own House or Senate report and Eulerpool's list): who, the day traded, the
// company and buy or sell.
const sameTrade=x=>[x.subject,x.traded,x.ticker||String(x.asset||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,40),x.type].join('|');
// All the checks' lists, still within their windows, newest first, at most 80.
export function tickerMerge(lists,{now=Date.now()}={}){
  const fresh=x=>x.kind==='trade'?x.disclosed>=daysBefore(now,TICKER_DAYS.trade):x.filed>=daysBefore(now,TICKER_DAYS.filing);
  const all=lists.flat().filter(x=>x&&fresh(x)),official=new Set(all.filter(x=>x.kind==='trade'&&x.src!=='eulerpool').map(sameTrade));
  return all.filter(x=>x.src!=='eulerpool'||!official.has(sameTrade(x))).sort((a,b)=>String(b.disclosed||b.filed).localeCompare(String(a.disclosed||a.filed))).slice(0,80);
}
// The checks' lists, each brought up to date with its snapshot first: a check with no list of this version, or one older
// than its snapshot, has its list made from the snapshot (what the old list held keeps its "seen"; what's new is news
// only when a list of this version was there before, as when reports are imported by hand).
export async function getTicker(env,{now=Date.now()}={}){
  await initialize(env.DB);
  const db=env.DB,have=new Map();
  for(const r of (await statement(db,"SELECT key,value FROM metadata WHERE key LIKE 'ticker:%'").all()).results||[]){const l=tickerList(r.value);if(l)have.set(r.key.slice(7),l);}
  const checks=(await statement(db,`SELECT j.id,j.kind,j.subject,s.updated_at FROM snapshots s JOIN jobs j ON j.id=s.job_id WHERE j.kind IN (${TICKER_KINDS.map(()=>'?').join(',')})`,...TICKER_KINDS).all()).results||[];
  for(const c of checks){
    const was=have.get(c.id);if(was&&was.v===TICKER_VERSION&&was.from===c.updated_at)continue;
    let snapshot=null;try{snapshot=JSON.parse((await statement(db,'SELECT payload FROM snapshots WHERE job_id=?',c.id).first())?.payload||'null');}catch{}
    const list={v:TICKER_VERSION,from:c.updated_at,items:tickerRecent(c.kind,c.subject,snapshot,{now,previous:was?.items||null,stampNew:was?.v===TICKER_VERSION})};
    await statement(db,'INSERT OR REPLACE INTO metadata(key,value) VALUES(?,?)',`ticker:${c.id}`,JSON.stringify(list)).run();have.set(c.id,list);
  }
  return {generatedAt:nowISO(),items:tickerMerge([...have.values()].map(l=>l.items),{now})};
}
export async function getSuperPacs(env) {
  await initialize(env.DB);
  const r=await statement(env.DB,"SELECT s.payload,s.updated_at FROM snapshots s WHERE s.job_id='super-pacs'").first();
  return r?{...JSON.parse(r.payload),checkedAt:r.updated_at}:{superPacs:null};
}
export async function getCards(env) {
  await initialize(env.DB);
  const rows=(await statement(env.DB,"SELECT j.subject,j.kind,s.payload FROM snapshots s JOIN jobs j ON j.id=s.job_id WHERE j.kind IN ('campaign','outside')").all()).results,people={};
  for(const r of rows){
    const d=JSON.parse(r.payload),o=people[r.subject]||={};
    // (with every total a basic profile's campaign is built from, for the home cards' Big Money Independence)
    if(r.kind==='campaign')o.campaign={receipts:d.receipts??null,cash:d.cash??null,start:d.start||null,end:d.end||null,
      ...Object.fromEntries(['individual','itemized','unitemized','party','pac','transfers','candidate','loans','self','disbursements','debts','committee','source'].map(k=>[k,d[k]??null]))};
    else o.outside={support:d.support||0,oppose:d.oppose||0,through:d.through||null};
  }
  return {people};
}
export async function getStatus(env) {
  await initialize(env.DB);
  const jobs=(await statement(env.DB,'SELECT id,kind,subject,args,status,last_attempt,last_success,checked_through,error,failures,page FROM jobs ORDER BY kind,subject').all()).results;
  for(const j of jobs){const missing=needsKey(j.kind,env);if(missing){j.status='blocked';j.error=keyMessage(missing);}
    const every=everyOf(j.kind,j.args);delete j.args;
    j.stale=j.kind==='vote'||every===NEVER?!j.last_success:!j.last_success||Date.now()-Date.parse(j.last_success)>every*1.5;
    j.label=FEEDS[j.kind]?.label||null;j.tab=FEEDS[j.kind]?.tab||null;j.site=isSite(j,env);
    const who=config.people.find(p=>p.id===j.subject);j.name=who?.name||j.subject;j.person=!!who;
  }
  const off=new Set(RETIRED_FEEDS.map(k=>FEEDS[k].host).filter(h=>!ALL_KINDS.some(k=>hostOf(k)===h)));
  const keyNames=[...new Set(Object.entries(HOSTS).filter(([h])=>!off.has(h)).flatMap(([,h])=>[...(h.keys||[]),...(h.agent?[h.agent]:[])]))];
  return {generatedAt:nowISO(),local:env.LOCAL_MODE===true,reviewedAt:config.reviewedAt,cycle:config.cycle,keys:{fec:!!env.FEC_API_KEY,congress:!!env.CONGRESS_API_KEY,...Object.fromEntries(keyNames.map(k=>[k,!!env[k]])),...(env.SCRIPT_KEYS_SET||{})},jobs,
    history:(await statement(env.DB,'SELECT job_id,status,at,message,row_count FROM refresh_history ORDER BY id DESC LIMIT 120').all()).results};
}
const GLOBAL_KINDS=FEED_KINDS.filter(k=>FEEDS[k].scope==='global');
// The lobbying counts for each key bill, for the Working Families First bill scores.
export async function getBills(env){
  const rows=(await statement(env.DB,"SELECT j.subject,s.payload,s.updated_at FROM snapshots s JOIN jobs j ON j.id=s.job_id WHERE j.kind='bill-lobbying'").all()).results;
  const co=await statement(env.DB,"SELECT s.payload,s.updated_at FROM snapshots s WHERE s.job_id='lobby-coalitions'").first();
  return {lobbying:Object.fromEntries(rows.map(r=>[r.subject,{...JSON.parse(r.payload),checkedAt:r.updated_at}])),
    coalitions:co?{...JSON.parse(co.payload),checkedAt:co.updated_at}:null};
}
// Global sources with one snapshot per day of the Record, hearing or meeting, each listing records by person: there are
// thousands of them back to historyFrom, so a profile reads only the ones that name the person.
const BY_PERSON=['crec-day','hearing','meeting'];
// Index jobs list what to read (days of the Record, hearings, meetings, key bills' lobbying); a profile doesn't use them.
const NOT_PROFILE=['meetings','crec-index','crec-archive','hearing-index','hearing-archive','bill-lobbying','lobby-coalitions','super-pacs'];
const named=id=>`%"${String(id).replace(/[%_\\]/g,'')}":[%`;
// The meetings and transcripts that share a jacket number with this person's (the number in a transcript's GovInfo ID,
// which a meeting lists): a member's meeting can have a transcript that doesn't list them, and the other way round.
async function hearingPairs(db,meetings,transcripts){
  const jackets=[...new Set(meetings.flatMap(m=>m.transcripts||[]).filter(j=>/^\d+$/.test(j)))];
  const own=[...new Set(transcripts.map(t=>/[hsj]hrg(\d+)$/i.exec(t.id||'')?.[1]).filter(Boolean))];
  const out={meeting:[],hearing:[]},read=async(kind,clause,values)=>{
    for(let i=0;i<values.length;i+=80){const part=values.slice(i,i+80);
      const r=await statement(db,`SELECT s.payload FROM snapshots s JOIN jobs j ON j.id=s.job_id WHERE j.kind=? AND (${part.map(()=>clause).join(' OR ')})`,kind,...part).all();
      for(const x of r.results)out[kind].push(...Object.values(JSON.parse(x.payload).byPerson||{}).flat());}
  };
  await read('hearing','j.id LIKE ?',jackets.map(j=>`hearing:CHRG-%hrg${j}`));
  await read('meeting','s.payload LIKE ?',own.map(j=>`%"${j}"%`));
  const uniq=l=>[...new Map(l.map(r=>[r.id,r])).values()];
  return {meeting:uniq([...meetings,...out.meeting]),hearing:uniq([...transcripts,...out.hearing])};
}
export async function getProfile(env,id) {
  const person=config.people.find(p=>p.id===id);if(!person)return null;
  const kinds=['vote',...GLOBAL_KINDS.filter(k=>!BY_PERSON.includes(k)&&!NOT_PROFILE.includes(k))];
  const rows=(await statement(env.DB,`SELECT s.job_id,s.payload,s.updated_at,j.kind,j.subject FROM snapshots s JOIN jobs j ON j.id=s.job_id WHERE j.subject=? OR j.kind IN (${kinds.map(()=>'?').join(',')}) OR (j.kind IN (${BY_PERSON.map(()=>'?').join(',')}) AND s.payload LIKE ?)`,id,...kinds,...BY_PERSON,named(id)).all()).results;
  const sections={},votes=[],global={};
  for(const row of rows){
    const data=JSON.parse(row.payload);
    if(row.kind==='vote'){if(data.positions[id])votes.push({...data,position:data.positions[id],checkedAt:row.updated_at});continue;}
    if(GLOBAL_KINDS.includes(row.kind)){
      (global[row.kind]||=[]).push(data);
      // Global sources list each person's records separately; several jobs of one kind (daily Record issues) add up.
      if(data.byPerson?.[id]){const s=sections[row.kind]||={rows:[],checkedAt:row.updated_at};s.rows.push(...data.byPerson[id]);if(row.updated_at>s.checkedAt)s.checkedAt=row.updated_at;}
      continue;
    }
    if(row.subject===id)sections[row.kind]={...data,checkedAt:row.updated_at};
  }
  for(const s of Object.values(sections))if(Array.isArray(s.rows)&&s.rows.every(r=>r&&r.date!==undefined))s.rows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const pairs=sections.meeting||sections.hearing?await hearingPairs(env.DB,sections.meeting?.rows||[],sections.hearing?.rows||[]):{meeting:[],hearing:[]};
  // Ten years of floor speeches can run to thousands: the newest 40 of each year are sent, with every year's count.
  for(const k of BY_PERSON)if(sections[k]){const h=history(sections[k].rows,40);sections[k]={...sections[k],...h};}
  votes.sort((a,b)=>b.date.localeCompare(a.date)||b.number-a.number);
  // Merged views: one row per trade, state bill and article, whichever sources reported it.
  // The official reports first, so their descriptions and dates win; then the three services.
  const official=['trades-house','trades-senate'].filter(k=>sections[k]);
  const tradeLists=[...official,'trades-bargo','trades-eulerpool','trades-fmp'].map(k=>sections[k]?.rows).filter(Boolean);
  const merged={};
  if(tradeLists.length)merged.trades=mergeTrades(tradeLists,sections['house-fd']?.rows||[],global['sec-sic']?.[0]?.byTicker||{},{officialFrom:official.length?`${SINCE(config)}-01-01`:null}).slice(0,1500);
  // Official reports that couldn't be read (filed on paper, or no text), for review by hand.
  merged.tradesUnread=official.flatMap(k=>sections[k].unread||[]);
  if(sections['state-openstates']||sections['state-legiscan'])merged.stateBills=mergeStateBills(sections['state-openstates']?.rows,sections['state-legiscan']?.rows).slice(0,150);
  // The newest 40 articles, then up to 10 from each earlier year.
  if(sections['news-gdelt']||sections['news-nyt']){const all=mergeNews(sections['news-gdelt']?.rows,sections['news-nyt']?.rows);merged.news=[...all.slice(0,40),...history(all.slice(40),10).rows];}
  const lists=sections['senate-committees']||sections['house-committees'];
  if(lists)merged.committees={rows:lists.rows,checkedAt:lists.checkedAt,...committeeDiff(lists.rows,COMMITTEES.people[id]||[])};
  // Bills they sponsored or cosponsored from historyFrom on (the snapshots list every bill, past the rows they show).
  const theirBills=new Set([...(sections.legislation?.rows||[]),...(sections.cosponsored?.rows||[])].map(r=>r.bill||String(r.id).toLowerCase()).concat(sections.legislation?.bills||[],sections.cosponsored?.bills||[]));
  merged.crs=(global.crs||[]).flatMap(c=>Object.entries(c.byBill||{}).filter(([b])=>theirBills.has(b)).flatMap(([b,list])=>list.map(r=>({...r,bill:b})))).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,60);
  // Foreign-agent registrants whose name matches one of this person's top donor organizations.
  const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/(inc|llc|corp|corporation|co|company|lp|llp)$/,'');
  const orgs=new Set((sections.donors?.orgs||[]).slice(0,20).map(o=>norm(o.employer)));
  merged.fara=(global.fara?.[0]?.rows||[]).filter(r=>orgs.has(norm(r.name))||orgs.has(norm(r.business)));
  // Sources that cover the same thing, joined: each fills in what the others don't have yet (see src/merge.mjs).
  if(sections.meeting||sections.hearing){const all=mergeHearings({meetings:sections.meeting?.rows||[],transcripts:sections.hearing?.rows||[]},{allMeetings:pairs.meeting,allTranscripts:pairs.hearing},id);merged.hearings=[...all.slice(0,30),...history(all.slice(30),15).rows];}
  if(sections.courts||sections['fec-legal']||sections.doj)merged.legal=mergeLegal(sections.courts?.rows,sections['fec-legal']?.rows,sections.doj?.rows).slice(0,60);
  if(sections.press||sections.bluesky||sections.threads||sections.youtube)merged.statements={rows:mergeStatements({press:sections.press?.rows,bluesky:sections.bluesky?.rows,threads:sections.threads?.rows,youtube:sections.youtube?.rows}).slice(0,80),
    feed:sections.press?.feed||null,accounts:sections.bluesky?.accounts||[],missing:sections.bluesky?.missing||[]};
  merged.donorOrgs=donorOrgs(sections,global.fara?.length?merged.fara:null);
  const bills=Object.fromEntries((await statement(env.DB,"SELECT j.subject,s.payload FROM snapshots s JOIN jobs j ON j.id=s.job_id WHERE j.kind='bill'").all()).results.map(r=>[r.subject,JSON.parse(r.payload)]));
  return {person,sections,merged,bills,votes:votes.slice(0,60),voteScope:'Selected historical votes and the latest discovered roll calls. New votes do not change reviewed alignment scores.'};
}
