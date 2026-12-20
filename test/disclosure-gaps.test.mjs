import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../data/config.json' with {type:'json'};
import {clerkReports,newestReport,gapOf,hasText} from '../scripts/disclosure-gaps.mjs';
import {check,merge} from '../scripts/scanned-disclosures.mjs';

const P=id=>config.people.find(p=>p.id===id);
const xml=`<FinancialDisclosure>
<Member><Last>Hill</Last><First>James French</First><StateDst>AR02</StateDst><FilingType>O</FilingType><Year>2025</Year><DocID>9100001</DocID></Member>
<Member><Last>Steube</Last><First>Greg</First><StateDst>FL17</StateDst><FilingType>O</FilingType><Year>2025</Year><DocID>9100002</DocID></Member>
<Member><Last>Steube</Last><First>Greg</First><StateDst>FL17</StateDst><FilingType>P</FilingType><Year>2025</Year><DocID>9100003</DocID></Member>
<Member><Last>Rogers</Last><First>Harold Dallas</First><StateDst>KY05</StateDst><FilingType>O</FilingType><Year>2025</Year><DocID>9100004</DocID></Member>
<Member><Last>Rogers</Last><First>Mike</First><StateDst>MI07</StateDst><FilingType>O</FilingType><Year>2025</Year><DocID>9100005</DocID></Member>
</FinancialDisclosure>`;
const reports=clerkReports(xml,2025),house=config.people.filter(p=>p.chamber==='H'&&(p.inOffice||p.ids));

test('only annual and candidate reports are listed, not trade reports',()=>{assert.equal(reports.length,4);assert.ok(!reports.some(r=>r.type==='P'));});
test('a legal first name on the Clerk list is matched through a listed nickname (Greg Steube, J. French Hill)',()=>{
  assert.equal(newestReport(P('steube'),reports,house)?.doc,'9100002');
  assert.equal(newestReport(P('hill'),reports,house)?.doc,'9100001');
});
test('namesakes: Harold Rogers (KY) is not Mike Rogers (AL), and a Rogers in another state is nobody here',()=>{
  assert.equal(newestReport(P('hrogers'),reports,house)?.doc,'9100004');
  assert.equal(newestReport(P('mrogers'),reports,house),null);
});
test('a report with no text is scanned; one with text is readable; no report is not filed; an unreachable Clerk is not "none"',()=>{
  const r={doc:'9100002',year:2025};
  assert.equal(gapOf(P('steube'),{report:r,text:''}).why,'scanned');
  assert.equal(gapOf(P('steube'),{report:r,text:'x'.repeat(500)}).why,'readable');
  assert.equal(gapOf(P('steube'),{report:null,text:''}).why,'not-filed');
  assert.equal(gapOf(P('steube'),{report:null,text:'',clerkChecked:false}).why,'not-checked');
  assert.equal(gapOf(P('ossoff'),{report:null,text:''}).why,'senate');
  assert.equal(hasText('  \n '),false);
});

const gap={id:'quigley',why:'scanned',doc:'9116166'};
const url='https://disclosures-clerk.house.gov/public_disc/financial-pdfs/2025/9116166.pdf';
const good={id:'quigley',doc:'9116166',url,pages:5,income:{items:[{source:'Cook County',type:'Pension',amount:'28,437.27',page:3,quote:'Cook County Pension 28,437 27'}]},gifts:null,travel:{none:true,page:5}};
test('a reading is saved only with its page and quoted line; unread schedules stay null',()=>{
  assert.deepEqual(check(good,gap),[]);
  const r=merge({},{reports:[good]},[gap],'2026-12-18');
  assert.equal(r.people.quigley['9116166'].gifts,null);assert.equal(r.people.quigley['9116166'].status,'read-by-claude');
});
test('a reading is refused: wrong report, other site, no quote, "none" without a page, nothing read',()=>{
  assert.match(check({...good,doc:'1'},gap)[0],/not the report/);
  assert.match(check({...good,url:'https://example.com/9116166.pdf'},gap)[0],/not a House Clerk/);
  assert.match(check({...good,income:{items:[{source:'X',page:3}]}},gap).join(),/quotes no line/);
  assert.match(check({...good,travel:{none:true}},gap).join(),/without the page/);
  assert.match(check({id:'quigley',doc:'9116166',url,pages:5},gap).join(),/nothing was read/);
  assert.match(check(good,{...gap,why:'readable'})[0],/not listed as a scanned/);
});

import {ocrPage} from '../scripts/scanned-disclosures.mjs';
test('OCR: text is read, a near-empty page is unread (not empty), and a missing Tesseract is said plainly',()=>{
  assert.equal(ocrPage('p-1.png',()=>'Cook County Pension 28,437.27 University of Chicago Teaching Fee 23,425.25').status,'read');
  const blank=ocrPage('p-5.png',()=>'  \n 7 ');assert.equal(blank.status,'unread');assert.match(blank.why,/too little/);
  const none=ocrPage('p-1.png',()=>{const e=new Error('spawn tesseract ENOENT');e.code='ENOENT';throw e;});
  assert.equal(none.status,'not-installed');assert.match(none.why,/brew install tesseract/);
});
