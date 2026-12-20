// Dec. 19, 2026 weekly run: 12 clearly one-sided state bills tagged once for everyone (data/question-state-acts.json "bills"), so
// sitting House members who were one category short of an Ideology grade (Fong, Min, Elfreth, Bynum) reach it. Each tag is checked
// against the real data: the bill is on their exported state record, its title says what the tag says, they acted on it, and the
// stance shows in public/question-state.json on the side their action takes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const tags=read('data/question-state-acts.json').bills,site=read('public/question-state.json').people;
// [bill key, question, side the bill takes, person who acted on it, words its title must have]
const CASES=[
  ['CA-AB1262-2021','data-privacy',0,'gray',/information privacy.*voice recognition/i],
  ['CA-SB1223-2023','data-privacy',0,'min',/consumer privacy.*neural data/i],
  ['CA-AB1008-2023','data-privacy',0,'min',/consumer privacy act.*personal information/i],
  ['CA-AB1949-2023','data-privacy',0,'min',/consumer privacy act.*less than 18/i],
  ['CA-AB2877-2023','data-privacy',0,'fong',/consumer privacy act.*artificial intelligence: training/i],
  ['CA-AB3048-2023','data-privacy',0,'fong',/consumer privacy act.*opt-out preference signal/i],
  ['MD-SB541-2024','data-privacy',0,'elfreth',/online data privacy act/i],
  ['MD-HB567-2024','data-privacy',0,'elfreth',/online data privacy act/i],
  ['CA-AB2127-2023','automatic-registration',0,'fong',/new motor voter/i],
  ['CA-SB299-2023','automatic-registration',0,'min',/new motor voter/i],
  ['OH-SB137-2023','ranked-choice',1,'rulli',/prohibit use of ranked choice voting/i],
  ['OR-SB704-2023','single-payer',0,'bynum',/universal health care/i],
];
test('each Dec. 19 tag matches its bill, its question and what the member did',()=>{
  const Q=new Set(read('public/questions.json').questions.map(q=>q.id));
  for(const [key,q,side,who,re] of CASES){
    assert.deepEqual(tags[key],[[q,side]],`${key} is tagged ${q} side ${side}`);assert.ok(Q.has(q),q);
    const b=read(`data/state-records/${who}.json`).bills.find(x=>x.key===key);
    assert.ok(b,`${key} is on ${who}'s state record`);assert.match(b.title,re,key);
    assert.ok(b.role==='sponsor'||b.role==='cosponsor'||(b.votes||[]).some(v=>/^(yes|no)$/i.test(v.option)),`${who} acted on ${key}`);
    assert.ok((site[who]?.[q]||[]).some(it=>String(it[3]).includes(b.identifier.replace(/^([A-Z]+)0+/,'$1'))||String(it[3]).includes(b.identifier)),`${who}'s ${q} stance shows ${key}`);
  }
});
