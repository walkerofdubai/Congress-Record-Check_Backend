// What each Big Money Independence part means, and why it's good or bad (Nov. 29, 2026; longer the same day): in plain words, shown only
// when the part's name is hovered (or its row is focused from the keyboard); on a phone, once its row is tapped open.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {UNBOUGHT_MEANING,unbought} from '../public/six-scores.js';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),css=read('../public/remake.css');

test('every part of the score has a meaning and a why, each one short sentence or two',()=>{
  const keys=unbought({chamber:'S',camp:{receipts:1e6,indiv:9e5,itemized:5e5,unitemized:4e5,pac:0}},{pacRows:[]}).parts.map(p=>p.key);
  assert.deepEqual(keys,['donor','pac','reliance','earmarks','stocks','trades','bonuses','pledges']);
  assert.deepEqual(Object.keys(UNBOUGHT_MEANING),keys,'none missing, none extra');
  for(const [k,[what,why,example]] of Object.entries(UNBOUGHT_MEANING)){
    assert.match(example,/^[A-Z].+[."]$/,`${k} has an example`);assert.ok(example.length<=200,`${k} example stays short`);
    assert.match(what,/^(Points for|Points off for|Extra points for|One extra point for) .+\.$/,k);
    assert.match(why,/^[A-Z].+\.$/,k);
    assert.ok(what.length<=260&&why.length<=200,`${k} stays short enough for the box`);
  }
  assert.equal(UNBOUGHT_MEANING.donor[0],'Points for how much of their money comes from regular people giving small amounts, like $200 or less. Checks of $2,000 or more count for little.');
  assert.ok(UNBOUGHT_MEANING.trades[1].endsWith('even when no one has shown they did.'),'a chance to use inside information, not a charge of insider trading');
  assert.match(UNBOUGHT_MEANING.trades[1],/inside information.*insider trading/,'names insider information and insider trading (Dec. 2, 2026)');
  assert.match(UNBOUGHT_MEANING.trades[0],/isn\'t proof of insider trading/);
});

test('in a box inside the part\'s name, hidden until it\'s hovered; read out to screen readers either way',()=>{
  assert.ok(app.includes('<span class="st2-part-n">${esc(p.label)}${UNBOUGHT_MEANING[p.key]?`<span class="st2-tip" aria-hidden="true">${partDef(p.key,p.label)}</span>`:\'\'}</span>'));
  assert.ok(app.includes('<span class="sr-only">: ${esc(UNBOUGHT_MEANING[p.key].join(\' \'))}</span>'));
  assert.ok(app.includes("['Why it matters',d[1]],['Example',d[2]]"),'the card: what it measures, why it matters, an example');
  assert.match(css,/\.st2-tip \{[^}]*opacity: 0; visibility: hidden;/);
  assert.match(css,/@media \(hover: hover\) \{\n  \.st2-part-n \{ text-decoration: underline dotted var\(--line-2\);[^\n]*\n  \.st2-part-n:hover \{[^\n]*\n  \.st2-part-n:hover \.st2-tip, \.st2-part > summary:focus-visible \.st2-tip \{ opacity: 1; visibility: visible;/);
});

test('phones, which can\'t hover: at the top of the row once it\'s tapped open, and nowhere else',()=>{
  assert.ok(app.includes('<div class="st2-part-b">${UNBOUGHT_MEANING[p.key]?`<p class="st2-def-touch" aria-hidden="true">${partDef(p.key)}</p>`:\'\'}${items(p)}</div>'));
  assert.match(css,/\.st2-def-touch \{ display: none; \}/);
  assert.match(css,/@media \(hover: none\) \{\n  \.st2-def-touch \{ display: block;/);
});
