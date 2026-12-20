import test from 'node:test';
import assert from 'node:assert/strict';
import {quoteIn,checkExtractions} from '../scripts/promise-extractions.mjs';

const doc={url:'https://example.org/a',date:'2024-10-01',where:'Campaign website, 2024: Issues',text:'## Issues\nI will fight to raise the minimum wage to $15 an hour. We are proud of our district.\nMy opponent says “I will cut Social Security.”'};
const ctx=(over={})=>({people:new Set(['ann','bob']),questions:new Set(['minimum-wage']),docsOf:id=>id==='ann'?[doc]:[],coded:{},...over});
const ex=(o={})=>({person:'ann',question:'minimum-wage',side:0,url:doc.url,quote:'I will fight to raise the minimum wage to $15 an hour.',...o});

test('promise finder: a quote must be word for word, curly quotes and spacing aside',()=>{
  assert.ok(quoteIn(doc.text,'I will  fight to raise the minimum wage to $15 an hour.'));
  assert.ok(quoteIn(doc.text,'I will fight to raise ... to $15 an hour.'));
  assert.ok(!quoteIn(doc.text,'I will fight to raise the minimum wage to $20 an hour.'));
  assert.ok(!quoteIn(doc.text,'to $15 an hour ... I will fight to raise'),'pieces must be in order');
});
test('promise finder: a good pledge is queued with the date and source from the saved page',()=>{
  const {queue,left}=checkExtractions([ex({date:'1999-01-01',where:'made up'})],ctx());
  assert.equal(left.length,0);assert.equal(queue[0].date,'2024-10-01');assert.equal(queue[0].where,doc.where);
});
test('promise finder: what fails a check is left out with the reason',()=>{
  const why=o=>checkExtractions([ex(o)],ctx()).left[0]?.why;
  assert.match(why({person:'zed'}),/not a person/);
  assert.match(why({question:'nope'}),/not a question/);
  assert.match(why({side:2}),/no side/);
  assert.match(why({quote:'I will raise taxes on nobody ever.'}),/word for word|under 30/);
  assert.match(why({quote:'I will fight to raise the minimum wage to $20 an hour.'}),/word for word/);
  assert.match(why({url:'https://example.org/other'}),/no saved document/);
  assert.match(why({person:'bob'}),/no saved document/);
  assert.match(why({quote:'I will cut Social Security.'}),/inside someone else|under 30/);
  assert.match(why({quote:'We are proud of our district.'}),/commit|under 30/);
});
test('promise finder: one pledge per question per campaign, also against what is already tagged',()=>{
  assert.equal(checkExtractions([ex(),ex()],ctx()).queue.length,1);
  const coded={ann:{'minimum-wage':[[0,'x','2024-05-05','u','Campaign website, 2024']]}};
  assert.match(checkExtractions([ex()],ctx({coded})).left[0].why,/already tagged/);
});

test('promise finder: a pledge may name the person ("Cloud will always fight to…")',()=>{
  const d={...doc,text:'Michael Cloud will always fight to keep taxpayer dollars from funding abortion.'};
  const c=ctx({docsOf:()=>[d],namesOf:()=>['Cloud']});
  const e=ex({quote:d.text});
  assert.equal(checkExtractions([e],c).queue.length,1);
  assert.equal(checkExtractions([e],{...c,namesOf:()=>[]}).queue.length,0);
});
