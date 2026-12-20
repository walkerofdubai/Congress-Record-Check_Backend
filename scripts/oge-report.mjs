// The president's yearly OGE 278e report, read on its own (since Dec. 18, 2026). The report is a scanned PDF, so this
// downloads each annual report that has no text on file yet, turns its pages into images (pdftoppm) and reads them with
// Tesseract (free OCR), saving data/oge-text/<person>-<year>-annual-ocr.txt. The holdings and gifts jobs then read the
// newest year on file. Run on the owner's Mac (the OGE and White House sites refuse the cloud session):
//   brew install tesseract poppler      (once)
//   node scripts/oge-report.mjs         (autopilot runs it daily; it does nothing until a new report link appears)
import fs from 'node:fs';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const TEXT_DIR='data/oge-text',LINKS='data/oge-reports.json';
const readIf=f=>{try{return JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));}catch{return null;}};
const yearOf=r=>{const m=/\b(20\d\d)\b[^/]*annual/i.exec(r.title||'');return m?Number(m[1]):null;};

// Annual reports whose links are saved but whose text isn't on file: [{year,url,title}], oldest first.
export function pendingReports(oge,id='trump',have=[]){
  const done=new Set(have),out=[];
  for(const r of oge?.people?.[id]?.reports||[]){
    if(r.form!=='278e')continue;
    const year=yearOf(r);
    if(!year||done.has(`${id}-${year}-annual-ocr.txt`)||out.some(x=>x.year===year))continue;
    out.push({year,url:r.url,title:r.title});
  }
  return out.sort((a,b)=>a.year-b.year);
}
// The newest annual report with its text on file: {year,file,report,source}. The source is the link saved for that year.
export function latestReport(root=ROOT,id='trump'){
  const dir=path.join(root,TEXT_DIR),re=new RegExp(`^${id}-(\\d{4})-annual-ocr\\.txt$`);
  const files=(fs.existsSync(dir)?fs.readdirSync(dir):[]).filter(n=>re.test(n)).sort();
  const f=files.at(-1);if(!f)return null;
  const year=Number(re.exec(f)[1]);
  let oge=null;try{oge=JSON.parse(fs.readFileSync(path.join(root,LINKS),'utf8'));}catch{}
  const link=(oge?.people?.[id]?.reports||[]).find(r=>r.form==='278e'&&yearOf(r)===year);
  return {year,file:`${TEXT_DIR}/${f}`,report:`${year} annual report (278e)`,source:link?.url||null};
}
const run=(cmd,args,opts={})=>new Promise((ok,bad)=>execFile(cmd,args,{maxBuffer:256*1024*1024,timeout:30*60_000,...opts},(e,out,err)=>e?bad(new Error(`${cmd}: ${String(err||e.message).slice(0,300)}`)):ok(String(out))));
export async function readReport({year,url},id='trump',{root=ROOT,fetchImpl=fetch,log=console.log}={}){
  const work=path.join(root,'.local/oge',`${id}-${year}`);fs.mkdirSync(work,{recursive:true});
  const pdf=path.join(work,'report.pdf');
  log(`${year}: downloading ${url}`);
  const r=await fetchImpl(url);if(!r.ok)throw new Error(`download refused (HTTP ${r.status})`);
  fs.writeFileSync(pdf,Buffer.from(await r.arrayBuffer()));
  await run('pdftoppm',['-r','200','-png',pdf,path.join(work,'p')]);
  const pages=fs.readdirSync(work).filter(n=>/^p-\d+\.png$/.test(n)).sort();
  if(!pages.length)throw new Error('no pages came out of the PDF');
  const out=[];
  for(const [i,n] of pages.entries()){if(i%20===0)log(`${year}: reading page ${i+1} of ${pages.length}…`);out.push(await run('tesseract',[path.join(work,n),'-','--psm','6']));}
  const file=path.join(root,TEXT_DIR,`${id}-${year}-annual-ocr.txt`);
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,out.join('\n\f\n'));
  return {file,pages:pages.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const have=fs.existsSync(path.join(ROOT,TEXT_DIR))?fs.readdirSync(path.join(ROOT,TEXT_DIR)):[];
  const todo=pendingReports(readIf(LINKS),'trump',have);
  if(!todo.length){console.log('No new annual report to read.');process.exit(0);}
  for(const t of todo)try{const r=await readReport(t);console.log(`${t.year}: read ${r.pages} pages into ${r.file}`);}
  catch(e){console.log(`${t.year}: not read (${e.message}). Needs tesseract and poppler: brew install tesseract poppler`);process.exitCode=1;}
}
