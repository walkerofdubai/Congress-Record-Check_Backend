import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {recordFirstGraded,newlyGraded,showDot,NEW_DAYS} from '../public/first-graded.js';
import {coverageHTML,freshNote} from '../public/coverage.js';

const row=(id,graded)=>({id,scores:Object.fromEntries(['ideology','word','showsup','unbought','aboveboard','peoplefirst'].map(k=>[k,{graded:graded.includes(k)}]))});

test('a first grade on one score counts even when the person already has other grades', ()=>{
  const file={since:'2026-12-03',people:{murkowski:{ideology:'2026-12-03',showsup:'2026-12-03'}}};
  const {file:out,added}=recordFirstGraded(file,[row('murkowski',['ideology','showsup','aboveboard'])],'2026-12-04');
  assert.deepEqual(added,[{id:'murkowski',key:'aboveboard'}]);
  assert.deepEqual(out.people.murkowski,{ideology:'2026-12-03',showsup:'2026-12-03',aboveboard:'2026-12-04'});
  assert.equal(file.people.murkowski.aboveboard,undefined,'the file passed in is not changed');
});

test('a grade lost and got back keeps its first date, so it is not new again', ()=>{
  const file={since:'2026-12-03',people:{kaine:{word:'2026-12-03'}}};
  const lost=recordFirstGraded(file,[row('kaine',[])],'2026-12-04');
  assert.equal(lost.added.length,0);assert.equal(lost.file,file);
  const back=recordFirstGraded(lost.file,[row('kaine',['word'])],'2026-12-06');
  assert.equal(back.added.length,0);
  assert.equal(newlyGraded(back.file,'2026-12-06').byKey.word.size,0);
});

test('Big Money Independence and provisional numbers are not recorded', ()=>{
  const r=row('x',['unbought']);r.scores.word={graded:false,provisional:true,value:80};
  assert.equal(recordFirstGraded({since:'2026-12-03',people:{}},[r],'2026-12-10').added.length,0);
});

test(`new means after "since" and within ${NEW_DAYS} days`, ()=>{
  const file={since:'2026-12-03',people:{a:{word:'2026-12-03'},b:{aboveboard:'2026-12-04'},c:{showsup:'2026-12-10'},d:{peoplefirst:'2026-11-20'}}};
  const {byKey,latest}=newlyGraded({...file,since:'2026-11-01'},'2026-12-10');
  assert.deepEqual([...byKey.aboveboard.keys()],['b']);assert.deepEqual([...byKey.showsup.keys()],['c']);
  assert.equal(byKey.peoplefirst.size,0,'Nov. 20 is more than 14 days before Dec. 10');
  assert.equal(latest,'2026-12-10');
  assert.equal(newlyGraded(file,'2026-12-10').byKey.word.size,0,'already graded when tracking began');
  assert.equal(newlyGraded(file,'2026-12-18').byKey.aboveboard.size,0,'Dec. 4 has aged out by Dec. 18');
});

test('the dot shows until this browser has seen the newest first grade', ()=>{
  assert.equal(showDot('2026-12-10',null),true);
  assert.equal(showDot('2026-12-10','2026-12-04'),true);
  assert.equal(showDot('2026-12-10','2026-12-10'),false);
  assert.equal(showDot(null,null),false);
});

test('Who\'s graded tags the new people, counts them on the tile and filters to them', ()=>{
  const cover=(g,v)=>({graded:g,value:v,what:'x',why:g?null:'Needs more'});
  const mk=(id,name,ab)=>({id,name,party:'R',state:'AK',chamber:'S',cover:{ideology:cover(true,10),word:cover(false),showsup:cover(true,90),unbought:cover(false),aboveboard:cover(ab,ab?88.8:null),peoplefirst:cover(true,70)}});
  const rows=[mk('murkowski','Lisa Murkowski',true),mk('sullivan','Dan Sullivan',true),mk('begich','Nick Begich',false)];
  const fresh={byKey:{ideology:new Map(),word:new Map(),showsup:new Map(),aboveboard:new Map([['murkowski','2026-12-04']]),peoplefirst:new Map()},seen:'2026-12-03'};
  const html=coverageHTML(rows,{key:'aboveboard',show:'new'},{fresh});
  assert.match(html,/Lisa Murkowski<\/a><span class="upd-new cv-newtag" title="First graded Dec\. 4">New<\/span>/);
  assert.doesNotMatch(html,/Dan Sullivan/);
  assert.match(html,/1 person graded for the first time in the last 14 days\./);
  assert.match(html,/Ethics Record<span class="cv-newchip">1 new<\/span>/);
  assert.match(html,/New since your last visit:<\/b> Lisa Murkowski got a first <button type="button" data-newkey="aboveboard">Ethics Record<\/button> grade \(Dec\. 4\)\./);
  assert.equal(freshNote(rows,{...fresh,byKey:{...fresh.byKey,aboveboard:new Map()}}),'');
  assert.match(freshNote(rows,{...fresh,seen:null}),/New in the last 14 days:/);
});

test('the saved history: no first Ethics Record grades (the 410 were the script grading people the page doesn\'t), Everton Blair Jr. on Effectiveness, no Trustworthy regrades', ()=>{
  const f=JSON.parse(fs.readFileSync(new URL('../public/first-graded.json',import.meta.url)));
  assert.equal(f.since,'2026-12-03');
  const {byKey}=newlyGraded(f,'2026-12-10');
  assert.equal(byKey.aboveboard.size,0,'the script can\'t see disclosures, so it dated 410 people graded that the page does not grade');
  assert.equal(byKey.showsup.get('blair'),'2026-12-10');
  assert.equal(byKey.word.size,0);
  assert.equal(f.people.kaine.word,'2026-12-03','Tim Kaine had Trustworthy on Dec. 3, lost it Dec. 4 and got it back Dec. 6');
  assert.ok(f.people.murkowski.ideology<='2026-12-03','she already had Ideology');
});

test('the Who\'s graded tile never shows more new than graded: new counts only people graded right now', ()=>{
  const cover=g=>({graded:g,value:g?80:null,what:'x'});
  const mk=(id,g)=>({id,name:id,party:'R',state:'AK',chamber:'S',cover:{ideology:cover(true),word:cover(false),showsup:cover(true),unbought:cover(false),aboveboard:cover(g),peoplefirst:cover(true)}});
  const rows=[mk('a',true),mk('b',false),mk('c',false)];
  const fresh={byKey:{ideology:new Map(),word:new Map(),showsup:new Map(),aboveboard:new Map([['a','2026-12-10'],['b','2026-12-04'],['c','2026-12-04']]),peoplefirst:new Map()},seen:null};
  const html=coverageHTML(rows,{key:'aboveboard'},{fresh});
  assert.match(html,/<span class="cv-newchip">1 new<\/span>/);
  assert.doesNotMatch(html,/3 new/);
});
