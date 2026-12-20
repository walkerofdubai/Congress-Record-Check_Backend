// The hover text on "Provisional" labels (Dec. 9, 2026): each score's own minimum, with the person's own numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {provisionalExplain,provisionalPartExplain,TRUSTWORTHY,PEOPLE_FIRST,IDEOLOGY_FIRM} from '../public/six-scores.js';

test('provisional hover text: why there is no letter yet, from the same minimums the grades use',()=>{
  assert.equal(provisionalExplain('word',{pct:80,promises:5,claims:0,factChecked:0}),
    'Provisional: not enough evidence for a letter grade yet. This is based on 5 decided promises, and a grade needs 7 (or 10 checked claims with 3 from fact-checkers). It isn\'t ranked until then.');
  assert.match(provisionalExplain('word',{pct:70,promises:4,claims:6,factChecked:2}),/based on 4 decided promises and 6 checked claims \(2 from fact-checkers\), and a grade needs 7 decided promises \(or 10 checked claims with 3 from fact-checkers\)/);
  assert.match(provisionalExplain('peoplefirst',{pct:62,n:7,bills:4}),/based on 7 scored actions on 4 bills, and a grade needs 10 actions on at least 5 different bills\. It isn't ranked until then\.$/);
  assert.match(provisionalExplain('ideology',{lean:-30,questions:11,categories:3}),/place them on the scale yet\. This is based on stances on 11 questions, with 3 categories having 2 or more, and placing them needs 15 questions across 5 categories, 2 or more in each\./);
  assert.match(provisionalExplain('unbought',{pct:81.2,low:74.9,openEnded:true}),/somewhere from 74\.9% to 81\.2%/);
  assert.equal(provisionalExplain('word',null),'');
  assert.match(provisionalPartExplain('promises',{clear:1}),/only 1 decided promise\. It counts toward a letter grade at 7\./);
  assert.match(provisionalPartExplain('truth',{n:7,factChecked:2}),/only 7 checked claims \(2 from fact-checkers\)\. It counts toward a letter grade at 10 checked claims with 3 from fact-checkers\./);
  // the numbers come from the constants, so a changed minimum changes the text with it
  assert.deepEqual([TRUSTWORTHY.firm.promises,PEOPLE_FIRST.firm.actions,IDEOLOGY_FIRM.questions],[7,10,15]);
});

test('provisional labels work on hover, tap and keyboard focus, everywhere they are drawn',()=>{
  const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
  assert.match(app,/class="prov-q\$\{cls\?' '\+cls:''\}" tabindex="0" role="button" aria-label="\$\{esc\(explain\)\}" data-prov=/);
  for(const ev of ['mouseover','focusin','click','keydown'])assert.ok(app.includes(`document.addEventListener('${ev}'`),ev);
  assert.ok(app.includes("provisionalCard(el.dataset.prov)")&&app.includes("mk('div','tc-nm',c.title)"),'the hover text is a card with a bold "Provisional" title');
  assert.ok(!/>Provisional<\/b>|<small class="muted">provisional<\/small>|'Provisional':`/.test(app),'no provisional label left without its reason');
});

import {provisionalCard} from '../public/six-scores.js';
test('a card with no counts splits its text into labeled rows',()=>{
  const c=provisionalCard(provisionalPartExplain('promises',{clear:1}));
  assert.equal(c.rows.length,2);
  const o=provisionalCard(provisionalExplain('unbought',{pct:81.2,low:74.9,openEnded:true}));
  assert.deepEqual(o.rows.map(r=>r[0]),['Why no letter','Why','Ranking']);
});

test('the hover card lists what they have, with how many a grade needs',()=>{
  const c=provisionalCard(provisionalExplain('word',{pct:70,promises:5,claims:6,factChecked:2}));
  assert.deepEqual(c.lines.map(l=>[l.lead,l.n,l.what,l.need]),[['',5,'decided promises',7],['or ',6,'checked claims',10],['of those ',2,'from fact-checkers',3]]);
  assert.equal(provisionalCard(provisionalExplain('ideology',{lean:-30,questions:13,categories:3})).lines[0].need,15);
  assert.equal(provisionalCard(provisionalExplain('peoplefirst',{pct:62,n:7,bills:4})).lines[1].need,5);
});
