// Trustworthy's Truthful Statements (since Dec. 2, 2026): each person's checked claims, written to public/truth.json.
//   fact-checks   data/fact-checks/<id>.json (npm run truth:export, on the computer with the local database: the published
//                 fact-checks the refresh read from Google's Fact Check Tools, of claims the person made). A claim is kept
//                 only from a fact-checker marked "allowed" in data/fact-checkers.json (its terms checked: the rating, the
//                 claim as the fact-checker quoted it and a link to the fact-check can be shown) and only when its rating
//                 is on the scale (normalizeRating): true, mostly true, half true, mostly false, false.
//   own record    data/record-claims.json: what they said about how they voted (type "vote": only vote claims count, the
//                 owner's call, Dec. 2, 2026), checked by a reviewer against the roll calls (matches true or false), each
//                 with the record it was checked against.
// public/truth.json: {about, built, scale, publishers: [allowed names], people: {id: {claims: [{kind: 'factcheck', claim,
// date, publisher, rating, label, url} | {kind: 'record', claim, date, url, where, record: {text, url}, matches}]}}}, newest
// first. Trustworthy counts the part only with 5 checked claims or more, at least 1 of them a published fact-check
// (public/six-scores.js TRUSTWORTHY).
//   npm run truth:build
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
const day=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d||''));
const https=u=>/^https?:\/\//.test(String(u||''));

// A fact-checker's rating on the scale, or null when it's off it ("Misleading", "Needs context", a sentence…), which
// isn't counted. The Washington Post's Pinocchios: one is mostly true, two half true, three mostly false, four false; its
// Geppetto Checkmark is true.
const PINOCCHIO={one:'mostly-true',1:'mostly-true',two:'half-true',2:'half-true',three:'mostly-false',3:'mostly-false',four:'false',4:'false'};
export function normalizeRating(text){
  const t=String(text||'').toLowerCase().replace(/[“”"]/g,'').replace(/[!.]+$/,'').replace(/\s+/g,' ').trim();
  if(!t)return null;
  const pin=/\b(one|two|three|four|[1-4])\s+pinocchios?\b/.exec(t);if(pin)return PINOCCHIO[pin[1]];
  if(/geppetto/.test(t))return 'true';
  if(/^(true|correct|accurate)$/.test(t))return 'true';
  if(/^mostly (true|correct|accurate)$/.test(t))return 'mostly-true';
  if(/^(half[- ]true|mixture|mixed)$/.test(t))return 'half-true';
  if(/^mostly (false|inaccurate)$/.test(t))return 'mostly-false';
  if(/^(false|pants on fire|incorrect|inaccurate|wrong|fake)$/.test(t))return 'false';
  return null;
}
// Which fact-checker in the list a publisher's name is (publishers: data/fact-checkers.json's), or null.
export function publisherOf(name,publishers){
  const n=String(name||'');
  for(const [key,p] of Object.entries(publishers||{}))if(p?.match&&new RegExp(p.match,'i').test(n))return {key,...p};
  return null;
}
// One person's checked claims from their fact-check export and their reviewed record checks; left: why the others aren't
// kept ({publisher, rating}: how many weren't, for each reason).
export function personClaims(exported,recordChecks,publishers){
  const out=[],left={publisher:0,rating:0},seen=new Set();
  for(const c of exported?.claims||[]){
    if(!https(c.url)||seen.has(c.url)||!c.claim)continue;seen.add(c.url);
    const pub=publisherOf(c.publisher,publishers);if(pub?.status!=='allowed'){left.publisher++;continue;}
    const rating=normalizeRating(c.rating);if(!rating){left.rating++;continue;}
    out.push({kind:'factcheck',claim:String(c.claim).slice(0,400),date:day(c.date)?c.date:null,publisher:pub.name,rating,label:c.rating,url:c.url});
  }
  for(const r of recordChecks||[]){
    if(r?.type!=='vote'||!r.claim||!day(r.date)||!https(r.url)||typeof r.matches!=='boolean'||!r.record?.text||!day(r.reviewed))continue;
    out.push({kind:'record',claim:String(r.claim).slice(0,400),date:r.date,url:r.url,where:r.where||null,record:{text:r.record.text,url:https(r.record.url)?r.record.url:null},matches:r.matches,note:r.note||null});
  }
  return {claims:out.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))),left};
}
// The whole file from the exports (dir: data/fact-checks), the reviewed record checks and the fact-checker list.
export function buildTruth({exports={},records={},publishers={},built=new Date().toISOString().slice(0,10)}={}){
  const people={},totals={claims:0,publisher:0,rating:0};
  for(const id of new Set([...Object.keys(exports),...Object.keys(records)])){
    const {claims,left}=personClaims(exports[id],records[id],publishers);
    totals.publisher+=left.publisher;totals.rating+=left.rating;totals.claims+=claims.length;
    if(claims.length)people[id]={claims};
  }
  return {file:{about:'Checked claims for Trustworthy\'s Truthful Statements (scripts/build-truth.mjs): published fact-checks of what each person said, from fact-checkers whose terms allow showing their ratings (data/fact-checkers.json), on the scale true 1, mostly true ¾, half true ½, mostly false ¼, false 0; and what they said about how they voted, checked by a reviewer against the roll calls (matches 1, doesn\'t 0). {people: {id: {claims: [...]}}}, newest first.',
    built,scale:{'true':1,'mostly-true':0.75,'half-true':0.5,'mostly-false':0.25,'false':0},
    publishers:Object.values(publishers).filter(p=>p?.status==='allowed').map(p=>p.name),people},totals};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir=path.join(root,'data','fact-checks'),exports={};
  if(fs.existsSync(dir))for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){const x=readIf(`data/fact-checks/${f}`);if(x?.person)exports[x.person]=x;}
  const publishers=readIf('data/fact-checkers.json')?.publishers||{},records=readIf('data/record-claims.json')?.people||{};
  const {file,totals}=buildTruth({exports,records,publishers});
  fs.writeFileSync(path.join(root,'public','truth.json'),JSON.stringify(file));
  const allowed=file.publishers.length;
  console.log(`Wrote public/truth.json: ${totals.claims} checked claims for ${Object.keys(file.people).length} people (fact-check exports for ${Object.keys(exports).length}). Left out: ${totals.publisher} from fact-checkers not cleared yet (${allowed} of ${Object.keys(publishers).length} allowed in data/fact-checkers.json), ${totals.rating} with a rating off the scale.`);
}
