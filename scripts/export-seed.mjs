// Saves the published snapshots in .local/records.sqlite to the bundled snapshot, data/seed/ (scripts/seed-files.mjs),
// which every install loads on start so the site opens with its records instead of filling over a day.
//   npm run seed:export                 merge this computer's records into data/seed/
//   npm run seed:export -- --publishing what the autopilot runs daily: only on the computer that publishes the site
//                                       (AUTO_PUSH=true in .dev.vars), so other copies don't change data/seed/ every day
// Since Dec. 20, 2026 it no longer waits for every job to finish: each record's newest copy is kept, from this database
// or the seed already committed, so a computer that hasn't read something yet never takes it out. A seed made for another
// cycle, Congress or session is replaced, not merged. Lines carrying a key are left out and listed.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import config from '../data/config.json' with {type:'json'};
import {seedScope,voterHashes,scopeOf,SCOPE_SQL} from '../src/refresh.mjs';
import {HOSTS} from '../src/sources.mjs';
import {SEED_DIR,PART_BYTES,seedLine,seedParts,mergeKind,leaksKey,readSeedMeta,seedFileNames,kindOfFile,fileLines} from './seed-files.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

// db: a node:sqlite database with the refresh's tables. Writes data/seed/ under root and says what changed; meta.json
// (and its export date, which tells installs there's something new to load) only changes when a file does.
export function exportSeed({db,root,scope,voters,secrets=[],now=new Date(),limit=PART_BYTES}){
  // A database whose checks are still set up for another cycle, Congress, session or year (data/config.json has moved
  // on and the refresh hasn't started since: ensureScope in src/refresh.mjs) isn't exported, so its records aren't
  // labeled with the new scope. One with no scope saved (made before Dec. 20, 2026, and not started on this code since)
  // is set up for what its own checks show (scopeOf).
  const one=sql=>db.prepare(sql).get();
  const set=db.prepare("SELECT value FROM metadata WHERE key='scope'").get()?.value??JSON.stringify(scopeOf(scope,{senate:one(SCOPE_SQL.senate),house:one(SCOPE_SQL.house),cycle:one(SCOPE_SQL.cycle)}));
  if(set!==JSON.stringify(scope))return {written:false,jobs:0,counts:{},changed:[],removed:[],withheld:[],behind:JSON.parse(set)};
  const dir=path.join(root,SEED_DIR),old=readSeedMeta(root);
  const sameScope=old?.version===1&&JSON.stringify(old.scope)===JSON.stringify(scope);
  const oldFiles=seedFileNames(root),known=new Set(db.prepare('SELECT id FROM jobs').all().map(r=>r.id));
  const kinds=new Set([...db.prepare('SELECT DISTINCT kind FROM jobs').all().map(r=>r.kind),...(sameScope?oldFiles.map(kindOfFile):[])]);
  const published=db.prepare('SELECT j.id,j.kind,j.subject,j.args,j.last_success,j.checked_through,s.run_id,s.payload FROM jobs j JOIN snapshots s ON s.job_id=j.id WHERE j.kind=? AND j.last_success IS NOT NULL');
  const files={},counts={},withheld=[];
  for(const kind of [...kinds].sort()){
    const fromDb=published.all(kind).map(r=>({id:r.id,lastSuccess:r.last_success,line:seedLine(r)}));
    const fromSeed=sameScope?oldFiles.filter(f=>kindOfFile(f)===kind).flatMap(f=>fileLines(path.join(dir,f)).map(line=>{const j=JSON.parse(line);return {id:j.id,lastSuccess:j.lastSuccess,line};})):[];
    const lines=mergeKind(fromDb,fromSeed,known).filter(line=>{if(!leaksKey(line,secrets))return true;withheld.push(JSON.parse(line).id);return false;});
    if(!lines.length)continue;
    counts[kind]=lines.length;
    for(const p of seedParts(kind,lines,limit))files[p.name]=p.text;
  }
  const jobs=Object.values(counts).reduce((a,b)=>a+b,0);
  if(!jobs&&!old)return {written:false,jobs:0,counts,changed:[],removed:[],withheld};
  fs.mkdirSync(dir,{recursive:true});
  const changed=[],removed=[];
  for(const [name,text] of Object.entries(files)){
    const file=path.join(dir,name);let before=null;try{before=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');}catch{}
    if(before!==text){fs.writeFileSync(file,text);changed.push(name);}
  }
  for(const f of oldFiles)if(!Object.hasOwn(files,f)){fs.rmSync(path.join(dir,f));removed.push(f);}
  const update=!sameScope||changed.length>0||removed.length>0||JSON.stringify(old.voters)!==JSON.stringify(voters);
  const meta=update?{version:1,exportedAt:now.toISOString(),scope,voters,jobs,kinds:counts}:old;
  if(update)fs.writeFileSync(path.join(dir,'meta.json'),JSON.stringify(meta,null,1)+'\n');
  return {written:update,exportedAt:meta.exportedAt,jobs,counts,changed,removed,withheld,bytes:Object.values(files).reduce((t,x)=>t+Buffer.byteLength(x),0)};
}

function main(argv){
  if(argv.includes('--publishing')&&process.env.AUTO_PUSH!=='true'){
    console.log('Bundled snapshot left as it is: only the computer that publishes the site (AUTO_PUSH=true in .dev.vars) updates data/seed/.');return;
  }
  const db=new DatabaseSync(path.join(root,'.local','records.sqlite'),{readOnly:true});
  // Every key and contact line named in sources.mjs is checked, as is any link that still carries a key parameter.
  const names=[...new Set(Object.values(HOSTS).flatMap(h=>[...(h.keys||[]),...(h.agent?[h.agent]:[])]))];
  const secrets=names.map(k=>process.env[k]).filter(v=>v&&v.length>=8);
  const unread=db.prepare('SELECT COUNT(*) n FROM jobs WHERE last_success IS NULL').get().n;
  const r=exportSeed({db,root,scope:seedScope(config),voters:voterHashes(),secrets});db.close();
  if(r.behind){console.log(`Bundled snapshot left as it is: this database's checks are still set up for ${JSON.stringify(r.behind)}, not data/config.json's ${JSON.stringify(seedScope(config))}. Start the site (npm start) so they move, then export again.`);return;}
  if(r.withheld.length)console.log(`Left out ${r.withheld.length} record${r.withheld.length===1?'':'s'} carrying a key: ${r.withheld.slice(0,10).join(', ')}${r.withheld.length>10?'…':''}`);
  if(!r.jobs){console.log('Nothing to export yet: no job has completed a refresh here.');return;}
  const what=`${r.jobs} records (${(r.bytes/1e6).toFixed(1)} MB) in ${SEED_DIR.replace(/\\/g,'/')}/`;
  console.log(r.written?`Bundled snapshot updated: ${what}; ${r.changed.length} file${r.changed.length===1?'':'s'} changed${r.removed.length?`, ${r.removed.length} removed`:''}.`:`Bundled snapshot unchanged: ${what}.`);
  if(unread)console.log(`${unread} job${unread===1?' has':'s have'} not completed a refresh here; the seed keeps its own copy of those.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main(process.argv.slice(2));
