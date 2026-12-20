// The president's stock holdings from his OGE 278e annual report (Part 6, Other Assets and Income), read from the report's
// text (data/oge-text/*-ocr.txt: the report is mostly scanned pages, read with OCR on the owner's Mac; see the README) and
// saved as a short summary in public/exec-holdings.json for Big Money Independence.
// Each Part 6 line with a value range is sorted into bonds (a due date, a rate, notes, interest), funds (ETFs and funds) or
// stocks (everything else). The stock value is counted at the LOW end of each line's range and shown as "at least": OCR can
// miss or garble a line, never add a stock, so the figure is a floor. Funds and bonds aren't counted as stocks (the score's
// Stocks Owned counts individual stocks only).
//   node scripts/build-exec-holdings.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {latestReport} from './oge-report.mjs';

const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const REPORT=latestReport(),IN=REPORT?.file,OUT='public/exec-holdings.json';
const R=(a,b)=>new RegExp(`\\$${a}\\s*[-_]\\s*\\$${b}`);
// OGE's value ranges, as printed, with each one's low end.
export const BANDS=[[R('1,000,001','5,000,000'),1000001],[R('5,000,001','25,000,000'),5000001],[R('25,000,001','50,000,000'),25000001],[R('500,001','1,000,000'),500001],
  [R('250,001','500,000'),250001],[R('100,001','250,000'),100001],[R('50,001','100,000'),50001],[R('15,001','50,000'),15001],[R('1,001','15,000'),1001]];
export const BOND=/\bDUE\b|Due [A-Z][a-z]{2}|\d\.\d+\s*%|\bNOTES?\b|\bBND\b|\bDEB\b|\bDEBS\b|\bREV\b|\bB\/E\b|\bBIE\b|\bBVE\b|TREASURY|INTEREST|Interest/;
export const FUND=/\bETF\b|\bFUND\b|\bFDS?\b|\bTRUST\b|ISHARES|SPDR|VANGUARD|INVESCO|MUTUAL/i;

// The summary of one report's text (pure, for the tests).
export function holdingsFrom(text){
  let lines=0,bonds=0,funds=0,low=0;const stocks=[];
  // Only the pages headed Part 6: Part 7 (trades) prints amount ranges too, and those aren't holdings.
  const pages=String(text).split('\f').filter(pg=>/Part\s*6\s*:?\s*[A-Za-z]{0,6}\s*Assets/i.test(pg));
  for(const l of pages.join('\n').split('\n')){
    const b=BANDS.find(([re])=>re.test(l));if(!b)continue;
    lines++;
    if(BOND.test(l)){bonds++;continue;}
    if(FUND.test(l)){funds++;continue;}
    stocks.push(l);low+=b[1];
  }
  return {lines,bonds,funds,stocks:stocks.length,low};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const text=fs.readFileSync(path.join(ROOT,IN),'utf8'),h=holdingsFrom(text);
  const out={about:'The president\'s stock holdings from his OGE 278e annual report, Part 6 (scripts/build-exec-holdings.mjs). The value is a floor: each line at the low end of its range, from OCR of the scanned pages.',
    report:REPORT.report,source:REPORT.source,
    built:new Date().toISOString().slice(0,10),stocks:h.stocks,valueAtLeast:h.low,funds:h.funds,bonds:h.bonds,
    // Trump Media & Technology Group common stock, "Over $50,000,000" on Part 2, line 349.
    partTwoStock:{name:'Trump Media & Technology Group Corp. common stock',valueAtLeast:50000000,...(REPORT.year===2025?{}:{note:'Carried over from the 2025 report (Part 2, line 349); check it against the '+REPORT.year+' report.'})}};
  fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify(out,null,1)+'\n');
  console.log(`${h.stocks} stock lines (at least $${h.low.toLocaleString('en-US')}), ${h.funds} funds, ${h.bonds} bonds`);
}
