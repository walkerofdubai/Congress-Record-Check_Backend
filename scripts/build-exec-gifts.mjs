// The president's gifts from his OGE 278e annual report, Part 9 (Gifts and Travel Reimbursements), read from the report's text
// (data/oge-text/trump-2025-annual-ocr.txt; the report is scanned, read with OCR) and saved in public/exec-gifts.json for the
// Ethics Record's Gifts & Travel part (every gift on his report counts, approved Dec. 18, 2026).
//   node scripts/build-exec-gifts.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {latestReport} from './oge-report.mjs';

const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const REPORT=latestReport(),IN=REPORT?.file,OUT='public/exec-gifts.json';

// The gifts on the pages headed Part 9: each line ends with its value ($250,000.00). The line's number, source and description
// are kept as printed, split at the city and state.
export function giftsFrom(text){
  const out=[];
  const pages=String(text).split('\f').filter(p=>/Part\s*9\s*:?\s*Gifts/i.test(p));
  for(const l of pages.join('\n').split('\n')){
    const m=/^\W*(\d{1,2}|[A-Za-z°]{1,2})[.,\]]?\s+(.*?)\s+\$\s?([\d,]+\.\d\d)\W*$/.exec(l.trim());
    if(!m)continue;
    const value=Number(m[3].replace(/,/g,''));if(!(value>0))continue;
    out.push({line:out.length+1,text:m[2].replace(/\s+/g,' ').trim(),value});
  }
  return out;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const gifts=giftsFrom(fs.readFileSync(path.join(ROOT,IN),'utf8')),total=Math.round(gifts.reduce((t,g)=>t+g.value,0)*100)/100;
  const out={about:'The president\'s gifts from his OGE 278e annual report, Part 9 (scripts/build-exec-gifts.mjs). Read from OCR of the scanned pages.',
    report:REPORT.report,source:REPORT.source,
    built:new Date().toISOString().slice(0,10),count:gifts.length,total,gifts};
  fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify(out,null,1)+'\n');
  console.log(`${gifts.length} gifts, $${total.toLocaleString('en-US')}`);
}
