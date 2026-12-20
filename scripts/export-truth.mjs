// Published fact-checks of what each profiled person said, exported for Trustworthy's Truthful Statements (since Dec. 2,
// 2026), so public/truth.json can be built in a session without the local database (npm run truth:build). The local
// refresh reads them from Google's Fact Check Tools into .local/records.sqlite (src/feeds.mjs factcheck: claims that name
// the person, each with a fact-checker's review). Only claims the person made are kept: the claimant names them (their
// surname and their first or short name), so a claim about them by someone else isn't.
//   npm run truth:export        writes data/fact-checks/<id>.json: {about, person, name, built, claims: [{claim, claimant,
//                               date, publisher, rating, url}]}, newest first; then run npm run truth:build
//   --db and --out point it elsewhere (the tests use them).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {surnameOf} from '../src/promise-finder.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));}catch{return null;}};
const fold=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// Did this person make the claim? claimant: the fact-checker's "who said it"; person: {name, short}.
export function claimantIs(claimant,person){
  const c=` ${fold(claimant)} `,sur=fold(surnameOf(person)),first=fold(String(person?.name||'').split(/\s+/)[0]),short=fold(person?.short);
  if(!sur||!c.includes(` ${sur} `))return false;
  // A generational suffix the person's own name doesn't carry is someone else: "Donald Trump Jr." isn't Donald J. Trump
  // (Dec. 10, 2026). A claimant without one still counts: Angus S. King, Jr. is checked as "Angus King".
  const suffix=x=>(x.match(/ (jr|sr|ii|iii|iv) /)||[])[1]||null,cs=suffix(c);
  if(cs&&cs!==suffix(` ${fold(person?.name)} `))return false;
  return [first,short].filter(n=>n&&n!==sur).some(n=>c.includes(` ${n} `));
}
// Each person's own fact-checked claims from the database's rows ([{subject, payload}]), newest first.
export function exportClaims(rows,people){
  const out={};
  for(const {subject,payload} of rows){
    const p=people.get(subject),r=typeof payload==='string'?JSON.parse(payload):payload;
    if(!p||!r?.url||!r.claim||!claimantIs(r.claimant,p))continue;
    const list=(out[subject]||=[]);if(list.some(x=>x.url===r.url))continue;
    list.push({claim:r.claim,claimant:r.claimant,date:r.date||null,publisher:r.publisher||null,rating:r.rating||null,url:r.url});
  }
  for(const list of Object.values(out))list.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  return out;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>=0?process.argv[i+1]:d;};
  const dbFile=path.resolve(arg('--db',path.join(root,'.local','records.sqlite'))),outDir=path.resolve(arg('--out',path.join(root,'data','fact-checks')));
  if(!fs.existsSync(dbFile)){console.log('No local database yet (.local/records.sqlite). Run npm start once (it collects the fact-checks), then run this again.');process.exit(1);}
  const {DatabaseSync}=await import('node:sqlite');
  const R=readIf('public/research.json')||{},people=new Map();
  for(const p of [...(readIf('public/senate.json')?.senators||[]),...(readIf('public/house.json')?.members||[]),...(R.members||[]),...(R.cands||[]),...(R.featured||[])])people.set(p.id,{...(people.get(p.id)||{}),...p});
  const db=new DatabaseSync(dbFile,{readOnly:true});
  const rows=db.prepare(`SELECT j.subject,r.payload FROM jobs j JOIN records r ON r.run_id=j.published_run WHERE j.kind='factcheck'`).all();
  db.close();
  const out=exportClaims(rows,people),built=new Date().toISOString().slice(0,10);fs.mkdirSync(outDir,{recursive:true});
  let n=0;
  for(const [id,claims] of Object.entries(out)){
    fs.writeFileSync(path.join(outDir,`${id}.json`),JSON.stringify({about:'Published fact-checks of claims this person made, from the local refresh (Google\'s Fact Check Tools), for Trustworthy\'s Truthful Statements: npm run truth:build keeps those from fact-checkers cleared in data/fact-checkers.json, with a rating on the scale.',
      person:id,name:people.get(id)?.name||id,built,claims},null,1)+'\n');n+=claims.length;
  }
  console.log(`Wrote data/fact-checks/: ${n} fact-checked claims for ${Object.keys(out).length} people (of ${rows.length} fact-checks read). Then: npm run truth:build`);
}
