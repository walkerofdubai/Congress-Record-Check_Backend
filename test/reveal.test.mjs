import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {REVEAL,shouldHide,staggerDelay,startReveal} from '../public/reveal.js';

const vh=800,box=(top,height=200,width=300)=>({top,height,width});

test('scroll-in: only a block that starts below the screen is hidden', () => {
  assert.equal(shouldHide(box(900),vh),true);            // below the screen
  assert.equal(shouldHide(box(720),vh),true);            // at 90% of the screen
  assert.equal(shouldHide(box(700),vh),false);           // on screen when the page draws: left alone
  assert.equal(shouldHide(box(-400),vh),false);          // above the screen (already scrolled past): left alone
  assert.equal(shouldHide(box(900,0,0),vh),false);       // not shown (display:none, a closed tab)
  assert.equal(shouldHide(box(900,1001),vh),false);      // taller than 1.25 screens: the blocks inside it fade instead
  assert.equal(shouldHide(box(900,1000),vh),true);
  assert.equal(shouldHide(null,vh),false);
});

test('scroll-in: a row comes in one item after another, 70 ms apart, the 7th item on together', () => {
  assert.deepEqual([0,1,2,5,6,7,15].map(i=>staggerDelay(i)),[0,70,140,350,420,420,420]);
  assert.equal(staggerDelay(-1),0);
  assert.match(REVEAL.stagger,/\.hc-six/);
  assert.match(REVEAL.stagger,/\.upd-row/);
});

test('scroll-in: without IntersectionObserver nothing is hidden', () => {
  const root={querySelectorAll:()=>{throw new Error('should not look');}};
  assert.equal(startReveal(root,{MutationObserver:class{}}),null);
  assert.equal(startReveal(null,{IntersectionObserver:class{},MutationObserver:class{}}),null);
});

test('scroll-in: reduced motion hides nothing', () => {
  const observed=[];
  const w={innerHeight:vh,IntersectionObserver:class{observe(e){observed.push(e);}unobserve(){}disconnect(){}},
    MutationObserver:class{observe(){}disconnect(){}},matchMedia:()=>({matches:true,addEventListener(){}}),setTimeout};
  const el={nodeType:1,closest:()=>null,matches:()=>true,querySelectorAll:()=>[],parentElement:null,classList:{add(){throw new Error('hidden');}},getBoundingClientRect:()=>box(900)};
  const r=startReveal(el,w);
  assert.equal(observed.length,0);
  assert.equal(r.pending.size,0);
});

test('scroll-in: a block below the screen is marked and watched, one on screen is not', () => {
  const observed=[],cls=()=>{const s=new Set();return {add:c=>s.add(c),remove:(...c)=>c.forEach(x=>s.delete(x)),contains:c=>s.has(c),s};};
  const w={innerHeight:vh,IntersectionObserver:class{observe(e){observed.push(e);}unobserve(){}disconnect(){}},
    MutationObserver:class{observe(){}disconnect(){}},matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout};
  const mk=(top,group=false)=>({nodeType:1,isConnected:true,closest:()=>null,children:[],classList:cls(),parentElement:{closest:()=>null},
    matches:s=>s===REVEAL.stagger?group:true,getBoundingClientRect:()=>box(top)});
  const on=mk(100),below=mk(1200),row=mk(1500,true);
  const root={nodeType:1,matches:()=>false,querySelectorAll:()=>[on,below,row]};
  const r=startReveal(root,w);
  assert.deepEqual(observed,[below,row]);
  assert.equal(below.classList.s.has('rv'),true);
  assert.equal(row.classList.s.has('rv-group'),true);
  assert.equal(on.classList.s.size,0);
  r.stop();
  assert.equal(below.classList.s.size,0);  // stopping shows everything again
});

test('scroll-in: the page loads it, and remake.css shows the blocks for reduced motion, focus and print', () => {
  const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(html,/<script type="module" src="\/reveal\.js"><\/script>/);
  const css=fs.readFileSync(new URL('../public/remake.css',import.meta.url),'utf8');
  assert.match(css,/@media \(prefers-reduced-motion: reduce\) \{ \.rv, \.rv-group > \* \{ opacity: 1 !important; transform: none !important; \} \}/);
  assert.match(css,/@media print \{ \.rv, \.rv-group > \* \{ opacity: 1 !important; transform: none !important; \} \}/);
  assert.match(css,/\.rv:focus-within, \.rv-group:focus-within > \* \{ opacity: 1; transform: none; \}/);
});

test('scroll-in: a section holding a score-tile row is not hidden whole, so the tiles can come in one by one', () => {
  const observed=[],cls=()=>{const s=new Set();return {add:c=>s.add(c),remove:(...c)=>c.forEach(x=>s.delete(x)),contains:c=>s.has(c),s};};
  const w={innerHeight:vh,IntersectionObserver:class{observe(e){observed.push(e);}unobserve(){}disconnect(){}},
    MutationObserver:class{observe(){}disconnect(){}},matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout};
  const row={nodeType:1,isConnected:true,closest:()=>null,children:[{style:{setProperty(){},removeProperty(){}}}],classList:cls(),
    matches:s=>s===REVEAL.stagger||s.includes('.hc-six'),getBoundingClientRect:()=>box(1300,180)};
  const report={nodeType:1,tagName:'SECTION',isConnected:true,closest:()=>null,children:[row],classList:cls(),matches:s=>s!==REVEAL.stagger,
    querySelector:s=>s===REVEAL.stagger?row:null,getBoundingClientRect:()=>box(1200,400)};
  row.parentElement=report;
  const card={...report,tagName:'ARTICLE',classList:cls(),getBoundingClientRect:()=>box(2000,400)};
  const root={nodeType:1,matches:()=>false,querySelectorAll:()=>[report,row,card]};
  startReveal(root,w);
  assert.deepEqual(observed,[row,card]);           // the row staggers; a card holding tiles still fades whole
  assert.equal(row.classList.s.has('rv-group'),true);
  assert.equal(report.classList.s.size,0);
});
