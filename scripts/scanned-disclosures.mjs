// Financial disclosures filed as scanned images (since Dec. 18, 2026). Claude reads the page images (the plugin
// plugins/disclosure-reader), and this script checks what it wrote before anything is saved. Nothing here changes a score.
//   node scripts/scanned-disclosures.mjs --list                 who is waiting (from data/disclosure-gaps.json, why "scanned")
//   node scripts/scanned-disclosures.mjs --render <id>          download the report and save its pages as PNGs in .local/scans/<id>/ (needs pdftoppm)
//   node scripts/scanned-disclosures.mjs --ocr <id>             read each rendered page with Tesseract (free, on your Mac: brew install tesseract poppler) into .local/scans/<id>/ocr-N.txt
//   node scripts/scanned-disclosures.mjs --import <file>        check a reading (.local/scanned-reads.json) and merge it into data/scanned-disclosures.json
// Rules: the report must be the one the gap file names, on the House Clerk's site; every item names its page and quotes
// the line it was read from; a schedule that was not read is null (unknown), and "none" needs an explicit {none:true} that
// cites the page showing the empty schedule. Each saved report keeps status "read-by-claude": a person's spot-check is a later step.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const OUT='data/scanned-disclosures.json',GAPS='data/disclosure-gaps.json';
// Tesseract is a backup that reads the printed words on a page (names, dollar figures, dates). It can't tell which
// box is ticked, so the value range of an asset, a Yes/No answer and "none" are never taken from it alone: those come from
// looking at the page. A page it can't read (blank or too few characters) is "unread", never an empty schedule.
export const OCR_MIN_CHARS=40;
export function ocrPage(png,run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:1<<26})){
  try{const text=String(run('tesseract',[png,'stdout','--psm','6'])||'');
    return text.replace(/\s+/g,'').length>=OCR_MIN_CHARS?{status:'read',text}:{status:'unread',text,why:'too little text on the page'};}
  catch(e){return {status:e?.code==='ENOENT'?'not-installed':'unread',text:'',why:e?.code==='ENOENT'?'Tesseract is not installed (brew install tesseract)':String(e?.message||e).slice(0,120)};}
}
export const SCHEDULES=['assets','income','positions','agreements','gifts','travel','liabilities','transactions'];
const CLERK=/^https:\/\/disclosures-clerk\.house\.gov\/public_disc\/financial-pdfs\/(\d{4})\/(\d+)\.pdf$/;
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));}catch{return null;}};

// Problems with one person's reading, as plain sentences; an empty list means it can be saved.
export function check(entry,gap){
  const bad=[];
  if(!gap||gap.why!=='scanned')return [`${entry?.id}: not listed as a scanned report in ${GAPS}`];
  const m=CLERK.exec(entry.url||'');
  if(!m)return [`${entry.id}: the link is not a House Clerk annual report`];
  if(m[2]!==String(gap.doc)||entry.doc!==String(gap.doc))bad.push(`${entry.id}: this is not the report the gap file names (${gap.doc})`);
  if(!(entry.pages>0))bad.push(`${entry.id}: the page count is missing`);
  for(const s of SCHEDULES){
    const v=entry[s];
    if(v==null)continue;
    if(v.none===true){if(!(v.page>=1&&v.page<=entry.pages))bad.push(`${entry.id}: "${s}" says none without the page that shows it empty`);continue;}
    if(!Array.isArray(v.items))bad.push(`${entry.id}: "${s}" must be null (not read), {none:true,page} or {items:[...]}`);
    else v.items.forEach((it,i)=>{
      if(!(it.page>=1&&it.page<=entry.pages))bad.push(`${entry.id}: ${s} item ${i+1} has no valid page`);
      if(!String(it.quote||'').trim())bad.push(`${entry.id}: ${s} item ${i+1} quotes no line from the page`);
      if(!String(it.name||it.source||'').trim())bad.push(`${entry.id}: ${s} item ${i+1} has no name`);
    });
  }
  if(!SCHEDULES.some(s=>entry[s]!=null))bad.push(`${entry.id}: nothing was read`);
  return bad;
}
export function merge(saved,reads,gaps,today){
  const out={...saved},problems=[],added=[];
  for(const e of reads.reports||[]){
    const bad=check(e,gaps.find(g=>g.id===e.id));
    if(bad.length){problems.push(...bad);continue;}
    const {id,...rest}=e;
    out[id]={...(out[id]||{}),[e.doc]:{...rest,status:'read-by-claude',read:today}};added.push(id);
  }
  return {people:out,problems,added};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const a=process.argv.slice(2),gaps=readIf(GAPS)?.people||[],scanned=gaps.filter(g=>g.why==='scanned');
  if(a[0]==='--list'){const done=readIf(OUT)?.people||{};
    for(const g of scanned)console.log(`${g.id}\t${g.name}\t${g.state}\t${done[g.id]?.[g.doc]?'read':'waiting'}\t${g.url}`);
  }else if(a[0]==='--render'){
    const g=scanned.find(x=>x.id===a[1]);if(!g){console.error(`${a[1]} is not a scanned report in ${GAPS}`);process.exit(1);}
    if(!CLERK.test(g.url)){console.error('not a House Clerk link');process.exit(1);}
    const dir=path.join(ROOT,'.local/scans',g.id);fs.mkdirSync(dir,{recursive:true});
    const pdf=path.join(dir,`${g.doc}.pdf`);fs.writeFileSync(pdf,Buffer.from(await (await fetch(g.url)).arrayBuffer()));
    execFileSync('pdftoppm',['-r','130','-png',pdf,path.join(dir,'p')]);
    console.log(`${g.name}: ${fs.readdirSync(dir).filter(f=>f.endsWith('.png')).length} pages in ${dir}`);
  }else if(a[0]==='--ocr'){
    const dir=path.join(ROOT,'.local/scans',String(a[1]||'').replace(/[^a-z0-9_-]/gi,''));
    const pngs=fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>/^p-\d+\.png$/.test(f)).sort((x,y)=>parseInt(x.slice(2))-parseInt(y.slice(2))):[];
    if(!pngs.length){console.error(`No pages in ${dir}; run --render ${a[1]} first.`);process.exit(1);}
    const tally={read:0,unread:0};
    for(const f of pngs){const n=parseInt(f.slice(2)),r=ocrPage(path.join(dir,f));
      if(r.status==='not-installed'){console.error(r.why);process.exit(1);}
      fs.writeFileSync(path.join(dir,`ocr-${n}.txt`),r.text);tally[r.status]++;console.log(`page ${n}: ${r.status}${r.why?` (${r.why})`:''}`);}
    console.log(`${tally.read} page(s) read, ${tally.unread} unread (unknown, not empty).`);
  }else if(a[0]==='--import'){
    const reads=readIf(a[1]||'.local/scanned-reads.json');if(!reads){console.error('No reading file found.');process.exit(1);}
    const r=merge(readIf(OUT)?.people||{},reads,gaps,new Date().toISOString().slice(0,10));
    r.problems.forEach(p=>console.error('Not saved: '+p));
    if(r.added.length)fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify({about:'Scanned financial disclosures read from the page images (scripts/scanned-disclosures.mjs). Each item cites its page and quotes the line. Not yet spot-checked by a person; nothing is scored from this file.',people:r.people},null,1)+'\n');
    console.log(`Saved ${r.added.length} report(s): ${r.added.join(', ')||'none'}. ${r.problems.length} problem(s).`);
  }else console.log('Use --list, --render <id>, --ocr <id> or --import <file>.');
}
