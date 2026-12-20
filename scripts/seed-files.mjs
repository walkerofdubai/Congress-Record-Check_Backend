// The bundled snapshot (Dec. 20, 2026): every published refresh snapshot, so the site shows its records the moment it opens
// instead of filling over a day of refreshing. data/seed/ holds one job per line, a file per kind (cut into parts past
// 40 MB, under GitHub's 100 MB file limit), sorted by id so each day's update is a small diff, and meta.json with the
// scope and export date. scripts/export-seed.mjs writes it; scripts/local.mjs loads it into this computer's database on
// every start (src/refresh.mjs mergeSeed). The older single file, data/seed.json, is still read when there's no data/seed/.
import fs from 'node:fs';
import path from 'node:path';

export const SEED_DIR=path.join('data','seed'),LEGACY_SEED=path.join('data','seed.json'),PART_BYTES=40*1024*1024;
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;

// One seed line for a published job, from its row in the database: the snapshot goes in as saved, without re-reading it.
export const seedLine=r=>`{"id":${JSON.stringify(r.id)},"kind":${JSON.stringify(r.kind)},"subject":${JSON.stringify(r.subject)},"args":${r.args},"lastSuccess":${JSON.stringify(r.last_success)},"checkedThrough":${JSON.stringify(r.checked_through??null)},"run":${JSON.stringify(r.run_id)},"snapshot":${r.payload}}`;

// A kind's file name: kind.jsonl, then kind.2.jsonl, kind.3.jsonl... for the parts past the first.
export const partName=(kind,i)=>`${kind}${i?`.${i+1}`:''}.jsonl`;
export const kindOfFile=name=>name.replace(/(\.\d+)?\.jsonl$/,'');

// A kind's lines cut into files of at most `limit` bytes each (a single longer line gets a file to itself).
export function seedParts(kind,lines,limit=PART_BYTES){
  const parts=[];let cur=[],size=0;
  for(const line of lines){const b=Buffer.byteLength(line)+1;if(cur.length&&size+b>limit){parts.push(cur);cur=[];size=0;}cur.push(line);size+=b;}
  if(cur.length)parts.push(cur);
  return parts.map((ls,i)=>({name:partName(kind,i),text:ls.join('\n')+'\n'}));
}

// A kind's merged lines: each job's newest copy, the database's own when the dates tie. A job only the seed has is kept
// while the database still has that job (so someone taken off the site drops out of the seed), and is dropped otherwise.
// entries: {id,lastSuccess,line}.
export function mergeKind(fromDb,fromSeed,known){
  const by=new Map();
  for(const s of fromSeed)if(known.has(s.id))by.set(s.id,s);
  for(const d of fromDb){const s=by.get(d.id);if(!s||!(Date.parse(s.lastSuccess)>Date.parse(d.lastSuccess)))by.set(d.id,d);}
  return [...by.values()].sort(byId).map(x=>x.line);
}

// A link carrying a key, or any configured key's value: such a line is never written.
export const KEY_IN_LINK=/[?&](api_key|apikey|api-key|key|token)=/i;
export const leaksKey=(line,secrets=[])=>KEY_IN_LINK.test(line)||secrets.some(s=>line.includes(s));

export function readSeedMeta(root){try{return JSON.parse(fs.readFileSync(path.join(root,SEED_DIR,'meta.json'),'utf8'));}catch{return null;}}
// The seed's files, a kind's parts in order (kind.jsonl, kind.2.jsonl, kind.3.jsonl...).
const partOf=name=>Number(/\.(\d+)\.jsonl$/.exec(name)?.[1]||1);
export function seedFileNames(root){
  try{return fs.readdirSync(path.join(root,SEED_DIR)).filter(f=>f.endsWith('.jsonl')).sort((a,b)=>kindOfFile(a)<kindOfFile(b)?-1:kindOfFile(a)>kindOfFile(b)?1:partOf(a)-partOf(b));}
  catch{return [];}
}
// The non-empty lines of a seed file (a checkout with Windows line endings reads the same).
export function fileLines(file){return fs.readFileSync(file,'utf8').split('\n').map(l=>l.trim()).filter(Boolean);}

// The bundled snapshot as src/refresh.mjs mergeSeed reads it: meta.json's fields, and jobs, read a file at a time only
// when mergeSeed gets that far (a snapshot already loaded isn't read again). null when there is none.
export function readSeed(root){
  const meta=readSeedMeta(root);
  if(meta){
    const dir=path.join(root,SEED_DIR),names=seedFileNames(root);
    return {...meta,jobs:{*[Symbol.iterator](){for(const f of names)for(const l of fileLines(path.join(dir,f)))yield JSON.parse(l);}}};
  }
  try{return JSON.parse(fs.readFileSync(path.join(root,LEGACY_SEED),'utf8'));}catch{return null;}
}
