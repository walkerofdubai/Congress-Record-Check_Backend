// Who has no financial disclosure read yet, and why (since Dec. 18, 2026). Checked against the House Clerk's own yearly
// index and each person's newest annual report, so "not read yet" gets a reason:
//   scanned      the report is a scanned image with no text; a text reader gets nothing (the disclosure-reader plugin reads it)
//   readable     the report has text, so the refresh should read it; it just hasn't (run the refresh, then npm run disclosures:export)
//   not-filed    the Clerk has no annual or candidate report for them yet (new members file after they're sworn in)
//   senate       a senator: Senate eFD is read in batches of 30 pages a day (senate-reports), so this is the backlog
//   not-checked  the Clerk couldn't be reached; this is never "none"
// Nothing here changes a score. Names are matched with the same guard as the refresh (sameName: surname, state and first name).
//   node scripts/disclosure-gaps.mjs            write data/disclosure-gaps.json
//   node scripts/disclosure-gaps.mjs --dry-run  print only
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import config from '../data/config.json' with {type:'json'};
import {sameName} from '../src/feeds.mjs';
import {pdfText} from '../src/pdf.mjs';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const OUT='data/disclosure-gaps.json';
const BASE='https://disclosures-clerk.house.gov/public_disc/financial-pdfs';
const tag=(m,t)=>(m.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))||[,''])[1].trim();

// The annual (O) and candidate (C) reports in one year's Clerk index, as {first,last,state,type,doc,year}.
export function clerkReports(xml,year){
  return [...String(xml).matchAll(/<Member>([\s\S]*?)<\/Member>/g)].map(m=>m[1]).map(m=>({first:tag(m,'First'),last:tag(m,'Last'),state:tag(m,'StateDst').slice(0,2).toUpperCase(),type:tag(m,'FilingType'),doc:tag(m,'DocID'),year:Number(tag(m,'Year'))||year}))
    .filter(r=>['O','C'].includes(r.type)&&/^\d+$/.test(r.doc));
}
// The person's newest report, only when exactly one person in `people` matches the name on it.
export function newestReport(person,reports,people){
  const mine=reports.filter(r=>r.state===person.state&&sameName(r.first,r.last,person)&&people.filter(p=>p.state===r.state&&sameName(r.first,r.last,p)).length===1);
  return mine.sort((a,b)=>(b.year-a.year)||((b.type==='O')-(a.type==='O')))[0]||null;
}
export const hasText=text=>String(text||'').replace(/\s+/g,'').length>=200;
// One person's reason, from what was found. `report` is their newest Clerk report (or null), `text` its text layer ('' if none).
export function gapOf(person,{report,text,clerkChecked=true}){
  if(person.chamber==='S')return {why:'senate',note:'Senate eFD is read in batches of 30 pages a day; this is the backlog'};
  if(!clerkChecked)return {why:'not-checked',note:'The House Clerk could not be reached; this is not "no report"'};
  if(!report)return {why:'not-filed',note:'The House Clerk has no annual or candidate report for them yet'};
  const url=`${BASE}/${report.year}/${report.doc}.pdf`;
  return hasText(text)?{why:'readable',note:'The report has text; the refresh should read it',doc:report.doc,year:report.year,url}
    :{why:'scanned',note:'Filed as a scanned image with no text; it has to be read from the page images',doc:report.doc,year:report.year,url};
}
const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(`${r.status} ${u}`);return r;};

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dry=process.argv.includes('--dry-run');
  const items=JSON.parse(fs.readFileSync(path.join(ROOT,'data/disclosure-items.json'),'utf8')).people||{};
  const sitting=config.people.filter(p=>p.inOffice&&(p.chamber==='H'||p.chamber==='S')&&!items[p.id]);
  const houseAll=config.people.filter(p=>p.chamber==='H'&&(p.inOffice||p.ids));
  const year=new Date().getUTCFullYear();let reports=[],clerkChecked=true;
  try{for(const y of [year,year-1,year-2]){
    const zip=Buffer.from(await (await get(`${BASE}/${y}FD.zip`)).arrayBuffer()),tmp=fs.mkdtempSync('/tmp/fd-'),zf=path.join(tmp,'z.zip');fs.writeFileSync(zf,zip);
    const {execFileSync}=await import('node:child_process');
    reports.push(...clerkReports(execFileSync('unzip',['-p',zf,`${y}FD.xml`],{maxBuffer:1<<28}).toString('utf8'),y));
  }}catch(e){clerkChecked=false;console.error(`House Clerk index not read: ${e.message}`);}
  const rows=[];
  for(const p of sitting){
    let report=null,text='';
    if(p.chamber==='H'&&clerkChecked){
      report=newestReport(p,reports,houseAll);
      if(report){try{text=await pdfText(new Uint8Array(await (await get(`${BASE}/${report.year}/${report.doc}.pdf`)).arrayBuffer()));}catch(e){text='';report={...report,fetchFailed:true};}}
    }
    // A report that could not be fetched is "not checked", never "scanned".
    const g=report?.fetchFailed?{why:'not-checked',note:'The report could not be downloaded'}:gapOf(p,{report,text,clerkChecked});
    rows.push({id:p.id,name:p.name,chamber:p.chamber,state:p.state,...g});
  }
  const counts=rows.reduce((a,r)=>(a[r.why]=(a[r.why]||0)+1,a),{});
  const out={about:'Sitting members with no financial disclosure read yet, and why (scripts/disclosure-gaps.mjs). Nothing here changes a score.',built:new Date().toISOString().slice(0,10),counts,people:rows};
  console.log(`${rows.length} sitting members unread:`,counts);
  if(!dry){fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify(out,null,1)+'\n');}
}
