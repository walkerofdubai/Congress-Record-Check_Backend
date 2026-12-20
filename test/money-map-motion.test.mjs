import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MOTION,counterFor,numberCounter,isAmountText,startsBelow,startMoneyMotion} from '../public/money-map-motion.js';

test('money map motion: amounts count up from zero in their own style and end on the exact text', () => {
  const a=counterFor('$8.1M · 31%');
  assert.equal(a(0),'$0 · 0%');
  assert.equal(a(.5),'$4.0M · 16%');
  assert.equal(a(1),'$8.1M · 31%');
  const b=counterFor('$26,373,742');                 // the card's amounts count to the dollar
  assert.equal(b(0),'$0');
  assert.equal(b(.5),'$13,186,871');
  assert.equal(b(1),'$26,373,742');
  assert.equal(counterFor('raised $26.4M')(.04),'raised $1.1M');
  assert.equal(counterFor('$3.2K · <1%')(0),'$0 · <1%');   // "<1%" stays as it is
  assert.equal(counterFor('$136K')(.5),'$68K');
  assert.equal(counterFor('FEC C00660464'),null);     // nothing to count
  assert.equal(counterFor('<1%'),null);
  const pct=counterFor('31.5%');                       // the itemized-gifts key keeps its tenth of a percent
  assert.deepEqual([pct(0),pct(.5),pct(1)],['0.0%','15.8%','31.5%']);
  assert.equal(counterFor('People-aligned $284K')(.5),'People-aligned $142K');  // the PACs by kind key
  assert.equal(counterFor(''),null);
});

test('money map motion: only the map\'s amount lines count, not labels or notes like "gifts under $200"', () => {
  assert.equal(isAmountText('font:500 14px var(--font-mono);fill:var(--ink)'),true);
  assert.equal(isAmountText('font:400 12.5px var(--font-body);fill:var(--muted)'),false);
  assert.equal(isAmountText(null),false);
});

test('money map motion: only a part below the screen when the map is drawn starts hidden', () => {
  const vh=800,r=(top,h=300,w=600)=>({top,height:h,width:w});
  assert.equal(startsBelow(r(900),vh),true);
  assert.equal(startsBelow(r(720),vh),true);
  assert.equal(startsBelow(r(500),vh),false);     // on screen: left alone
  assert.equal(startsBelow(r(-200),vh),false);    // scrolled past: left alone
  assert.equal(startsBelow(r(900,0,0),vh),false); // not shown (the Table view, the other size of map)
  assert.equal(MOTION.below,.9);
});

test('money map motion: without IntersectionObserver or element animations nothing changes', () => {
  const root={querySelectorAll:()=>{throw new Error('should not look');}};
  assert.equal(startMoneyMotion(root,{MutationObserver:class{},Element:{prototype:{animate(){}}}}),null);
  assert.equal(startMoneyMotion(root,{IntersectionObserver:class{},MutationObserver:class{},Element:{prototype:{}}}),null);
  assert.equal(startMoneyMotion(null,{IntersectionObserver:class{},MutationObserver:class{},Element:{prototype:{animate(){}}}}),null);
});

test('money map motion: reduced motion leaves the map as drawn', () => {
  const sec={nodeType:1,matches:s=>s.split(',').includes('section.mm'),querySelectorAll:()=>{throw new Error('should not look');}};
  const root={nodeType:1,ownerDocument:{},matches:()=>false,querySelectorAll:()=>[sec]};
  const w={innerHeight:800,IntersectionObserver:class{observe(){throw new Error('watched');}unobserve(){}disconnect(){}},MutationObserver:class{observe(){}disconnect(){}},
    Element:{prototype:{animate(){}}},matchMedia:()=>({matches:true,addEventListener(){}}),addEventListener(){},setTimeout};
  const r=startMoneyMotion(root,w);
  assert.equal(r.phases.size,0);
  r.stop();
});

test('money map motion: the page loads it, after the scroll-in effect', () => {
  const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(html,/<script type="module" src="\/reveal\.js"><\/script>\n<script type="module" src="\/money-map-motion\.js"><\/script>/);
});

test('grade card motion: a score counts up with its own decimals and sign and ends on the exact text', () => {
  const g=numberCounter('58.5');
  assert.deepEqual([g(0),g(.5),g(1)],['0.0','29.3','58.5']);
  assert.equal(numberCounter('100.0')(1),'100.0');
  const l=numberCounter('\u221297');                    // a position keeps its sign once it is above zero
  assert.deepEqual([l(0),l(.5),l(1)],['0','\u221249','\u221297']);
  assert.equal(numberCounter('+68')(.5),'+34');
  assert.equal(numberCounter('Not graded yet'),null);   // nothing to count
  assert.equal(numberCounter(''),null);
  assert.ok(MOTION.letter[0]+MOTION.letter[1]>MOTION.grade-300 && MOTION.letter[0]<MOTION.grade); // the letter pops as the number lands, not before
});
