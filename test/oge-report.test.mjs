// The president's yearly OGE report is found, read and picked up on its own (scripts/oge-report.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pendingReports,latestReport} from '../scripts/oge-report.mjs';

const oge={people:{trump:{reports:[
  {url:'https://x/2026/06/President-Donald-J.-Trump-2025-Annual-Report.pdf',title:'President Donald J. Trump 2025 Annual Report',form:'278e'},
  {url:'https://x/2027/06/President-Donald-J.-Trump-2026-Annual-Report.pdf',title:'President Donald J. Trump 2026 Annual Report',form:'278e'},
  {url:'https://x/2025/06/President-Donald-J.-Trump.pdf',title:'President Donald J. Trump',form:'278e'},
  {url:'https://x/t.pdf',title:'President Donald J. Trump Periodic Transaction Report 11.01.26',form:'278-T'}]}}};

test('only an annual report with a year and no text on file is waiting to be read',()=>{
  const w=pendingReports(oge,'trump',['trump-2025-annual-ocr.txt']);
  assert.deepEqual(w.map(r=>r.year),[2026]);
  assert.equal(pendingReports(oge,'trump',['trump-2025-annual-ocr.txt','trump-2026-annual-ocr.txt']).length,0);
  assert.equal(pendingReports(oge,'trump',[]).length,2);
});

test('the holdings and gifts jobs read the newest annual report on file, with its own link',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'oge-'));
  fs.mkdirSync(path.join(root,'data/oge-text'),{recursive:true});
  fs.writeFileSync(path.join(root,'data/oge-text/trump-2025-annual-ocr.txt'),'a');
  fs.writeFileSync(path.join(root,'data/oge-text/trump-2026-annual-ocr.txt'),'b');
  fs.writeFileSync(path.join(root,'data/oge-reports.json'),JSON.stringify(oge));
  const r=latestReport(root,'trump');
  assert.equal(r.year,2026);assert.equal(r.file,'data/oge-text/trump-2026-annual-ocr.txt');
  assert.match(r.source,/2026-Annual-Report\.pdf$/);assert.equal(r.report,'2026 annual report (278e)');
  assert.equal(latestReport(path.join(root,'none'),'trump'),null);
});
