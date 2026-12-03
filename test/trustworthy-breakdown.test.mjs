// Trustworthy's Score breakdown lists each promise and claim in its own row (the owner's call, Dec. 2, 2026): opening
// Kept, Partially kept, Broken or Allegedly broken shows that verdict's promises as full cards, Not counted yet groups
// its promises under small headings, and each Truthful Statements rating shows its claims. A row shows its first 3,
// then "Show all N". The long lists of promises and claims under the breakdown are gone, so the tab is shorter.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),css=read('../public/remake.css');

test('each verdict row lists its own promises, the first 3 then "Show all N"',()=>{
  assert.ok(app.includes('const TW_SHOW=3;'));
  assert.ok(app.includes('`<div class="tw-extra" hidden>${h}</div>`')&&app.includes('Show all ${html.length} →'));
  assert.ok(app.includes('${n[k]?pList(k):'),'a row with promises gets its list; one without keeps the example');
  assert.ok(app.includes('None for ${esc(s.short||s.name)}.'));
  assert.ok(app.includes("box.innerHTML=twList(all.filter(it=>it.status===box.dataset.st).map(it=>card(it,meta)))"),'the cards are the same promise, check and implied cards as before');
  assert.ok(app.includes("it.kind==='implied'?impliedCard(it):it.type==='promise'?promiseCard(s,it,meta,false):checkCard(s,it,false)"),'closed until opened');
});

test('Not counted yet groups its promises under small headings',()=>{
  assert.ok(app.includes('<h6 class="tw-group">${esc(PSTAT[k][2].replace(/ · needs review/,\'\'))} <span>${n[k]}</span></h6>${pList(k)}'));
  assert.match(css,/\.tw-group \{[^}]*text-transform: uppercase;/);
});

test('each Truthful Statements row lists its claims',()=>{
  assert.ok(app.includes("cList(claims.filter(c=>c.kind!=='record'&&c.rating===k))"));
  assert.ok(app.includes("cList(claims.filter(c=>c.kind==='record'))"));
});

test('the long lists under the breakdown are gone, with a pointer up to it',()=>{
  for(const gone of ['id="word-list"','kw-pfilters','tw-chips','Every promise and statement, and what'])assert.ok(!app.includes(gone),gone);
  assert.ok(app.includes('Every promise is listed in the Score breakdown above, under Campaign Promises Kept and its verdict.'));
  assert.ok(app.includes('Every checked claim is listed in the Score breakdown above, under Truthful Statements and its rating.'));
  assert.ok(app.includes("evidenceTitle:'How promises and statements are checked'"));
});

test('cards keep their spacing inside a row; only an open row\'s own arrow turns',()=>{
  assert.match(css,/\.st2-part-b \.kw-q \{ margin: 10px 18px 6px; \}/);
  assert.match(css,/\.tw-extra\[hidden\] \{ display: none; \}/);
  assert.ok(css.includes('.st2-part[open] > summary .st2-chev {'),'a closed row inside an open one keeps its closed arrow');
  assert.ok(!css.includes('.st2-part[open] .st2-chev {'));
});
