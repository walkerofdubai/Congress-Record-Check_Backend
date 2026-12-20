import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {matcher,roster,count,hasText,COMMON} from '../scripts/epstein-count.mjs';
import {epsteinState,epsteinCardHTML,EPSTEIN_NOTE} from '../public/epstein-mentions.js';

// Every text below is from a real document in the Justice Department's Epstein Library (as copied in a public text mirror).
const people=roster(),named=matcher(people);
const ids=(t,sure=true)=>[...named(t)].filter(([,v])=>v.sure===sure).map(([k])=>k).sort();

test('a title in front counts, with or without a first name', () => {
  assert.deepEqual(ids('To: Jeffrey Epstein Subject: Re: Congresswoman Stacey Plaskett Date: Mon, 01 May 2017'),['plaskett']);
  assert.deepEqual(ids('Sen. Ron Johnson (R-WI) says actions against President Trump'),['johnson']);
  assert.deepEqual(ids('Senator Schumer said, and Representative Schiff added'),['schiff','schumer']);
});
test('a first name with a sign of Congress counts', () => {
  assert.deepEqual(ids('Senate Minority Leader Mitch McConnell (R-Ky.) was named in nine dark money issue ads. Reps. Colin Allred (D-TX)'),['allred','mcconnell']);
  assert.deepEqual(ids('Democratic House Speaker Nancy Pelosi has held up forwarding the impeachment articles to the Senate'),['pelosi']);
});
test('their name with no sign of Congress is a possible match, never counted', () => {
  assert.deepEqual(ids('the meeting on Monday on Jeffrey\'s island with Stacey Plaskett...can you let me know?'),[]);
  assert.deepEqual(ids('the meeting on Monday on Jeffrey\'s island with Stacey Plaskett...can you let me know?',false),['plaskett']);
  // a reporter, Patrick Ryan; the financier Steven Cohen (the House member is Steve Cohen)
  assert.deepEqual(ids('USA Today By Patrick Ryan and Maria Puente 1/10/2020 The first week of Harvey Weinstein\'s sex-crimes trial'),[]);
  assert.deepEqual(ids('CO-CHAIRS GA RIELLE AND LOUIS ACON ALEXANDRA AND STEVEN COHEN EVA AND GLENN DU IN'),[]);
});
test('a different first name, a bare last name and citations are someone else', () => {
  assert.deepEqual(ids('Pope Francis said, echoing Pope John Paul II\'s words before the 2003 U.S. invasion of Iraq'),[]);
  assert.deepEqual(ids('Grassley, Johnson Accuse CIA Director Of Withholding Trump-Russia Intel.'),[]);
  assert.deepEqual(ids('Hershkowitz, Lanes, & Lamb; 2007; Jonzon & Lindblad, 2004; Ungar, Barter, McConnell, Tutty, & Fairholm, 2009a'),[]);
  assert.deepEqual(ids('Reuters (5/20, al-Mughrabi, Williams) reports that in the lead-up to the ceasefire'),[]);
  assert.deepEqual(ids('From: Lesley Groff To: lisa Subject: Re: Jeffrey Epstein'),[]);
  assert.deepEqual(ids('Jack Smith\'s Background May Hold Hints'),[]);
});
test('a common surname needs a sign of Congress even with the first name', () => {
  assert.ok(COMMON.has('johnson')&&COMMON.has('scott'));
  assert.deepEqual(ids('Mike Johnson'),[]);
  assert.deepEqual(ids('Rep. Mike Johnson (R-LA) said'),['mjohnson']);
});
test('two people with the same name are never counted', () => {
  const twins=[{id:'a',name:'Pat Doe',short:'Doe'},{id:'b',name:'Pat Doe',short:'Doe'},{id:'c',name:'Sam Roe',short:'Roe'}];
  const m=matcher(twins);
  assert.deepEqual([...m('Rep. Pat Doe and Rep. Sam Roe spoke')].map(([k])=>k),['c']);
});
const PAD='A short email about a meeting on the island next week. ';
test('count() reads each document once and counts scans as unread', () => {
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'ep-'));
  fs.mkdirSync(path.join(d,'DataSet 1'));
  fs.writeFileSync(path.join(d,'DataSet 1','EFTA00000001.txt'),PAD+'Subject: Re: Congresswoman Stacey Plaskett');
  fs.writeFileSync(path.join(d,'EFTA00000001.txt'),PAD+'Subject: Re: Congresswoman Stacey Plaskett');
  fs.writeFileSync(path.join(d,'EFTA00000002.txt'),PAD+'Rep. Stacey Plaskett. Congresswoman Plaskett.');
  fs.writeFileSync(path.join(d,'EFTA00000003.txt'),'  \f  .. ');
  const r=count(d,{only:['plaskett'],log:()=>{}});
  assert.equal(r.docs,3);assert.equal(r.noText,1);assert.equal(r.res.plaskett.count,2);
  assert.equal(hasText('  \f  '),false);
});

test('the card says "not counted yet" unless a complete run counted this person', () => {
  const run={asof:'2026-12-20',complete:true,library:'DOJ Epstein Library',docs:1000,noText:40,people:{plaskett:{count:3},khanna:{count:0}}};
  assert.equal(epsteinState('plaskett',null).state,'unknown');
  assert.equal(epsteinState('plaskett',{...run,complete:false}).state,'unknown');
  assert.equal(epsteinState('murkowski',run).state,'unknown');
  assert.equal(epsteinState('plaskett',{...run,people:{plaskett:{count:-1}}}).state,'unknown');
  assert.equal(epsteinState('khanna',run).count,0);
  const none=epsteinCardHTML({id:'x',name:'A B'},null);
  assert.match(none,/Not counted yet/);assert.match(none,/not the same as zero/);assert.ok(none.includes(EPSTEIN_NOTE));
  const one=epsteinCardHTML({id:'plaskett',name:'Stacey E. Plaskett'},run);
  assert.match(one,/3<small>documents name Stacey E\. Plaskett/);assert.match(one,/Dec\. 20, 2026/);assert.match(one,/40 scanned files/);
  assert.match(epsteinCardHTML({id:'khanna',name:'Ro Khanna'},{...run,people:{khanna:{count:1}}}),/1<small>document names Ro Khanna/);
  assert.doesNotMatch(epsteinCardHTML({id:'plaskett',name:'<b>x</b>'},run,t=>t.replace(/</g,'&lt;')),/<b>x/);
});
test('the shipped file shows "not counted yet" for everyone until a complete run is written', () => {
  const f=JSON.parse(fs.readFileSync(new URL('../public/epstein-mentions.json',import.meta.url),'utf8'));
  assert.ok(f.complete===false||(f.asof&&f.complete===true));
  if(!f.complete)for(const p of people)assert.equal(epsteinState(p.id,f).state,'unknown');
});

// A scanned PDF (an image, no text layer) is read by OCR when Tesseract is installed (brew install tesseract poppler).
import {execFileSync} from 'node:child_process';
const haveOcr=(()=>{try{execFileSync('tesseract',['--version'],{stdio:'ignore'});execFileSync('pdftoppm',['-v'],{stdio:'ignore'});return true;}catch{return false;}})();
test('a scanned PDF is read by OCR, and unread without it', {skip:!haveOcr&&'tesseract or poppler is not installed'}, () => {
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'ep-'));
  fs.copyFileSync(new URL('./fixtures/epstein-scan.pdf',import.meta.url),path.join(d,'EFTA00000009.pdf'));
  const off=count(d,{only:['plaskett'],ocr:false,root:d,log:()=>{}});
  assert.equal(off.noText,1);assert.equal(off.res.plaskett.count,0);
  const on=count(d,{only:['plaskett'],root:d,log:()=>{}});
  assert.equal(on.ocred,1);assert.equal(on.noText,0);assert.equal(on.res.plaskett.count,1);
  assert.ok(fs.existsSync(path.join(d,'.local/epstein/ocr/EFTA00000009.txt')));
});
