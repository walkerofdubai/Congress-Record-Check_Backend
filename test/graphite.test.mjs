// The cool graphite background (Nov. 28, 2026, in place of near-black): the page, cards and lines in blue-gray, and no
// neutral near-black left in the stylesheet except pure black and the dark text on light buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css=fs.readFileSync(new URL('../public/remake.css',import.meta.url),'utf8'),html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');

test('the graphite tokens',()=>{
  for(const [k,v] of [['--bg','#14171c'],['--surface','#1c2027'],['--surface-2','#252a33'],['--line','#2f3540'],['--line-2','#3f4652']])assert.match(css,new RegExp(`${k}: ${v};`),k);
  assert.ok(html.includes('<meta name="theme-color" content="#14171c">'));
});

test('no neutral near-black gray left',()=>{
  const left=(css.match(/#[0-9a-f]{6}(?:[0-9a-f]{2})?\b/gi)||[]).filter(h=>{const x=h.slice(1,7),r=parseInt(x.slice(0,2),16),g=parseInt(x.slice(2,4),16),b=parseInt(x.slice(4,6),16);
    return Math.max(r,g,b)<=0x55&&Math.max(r,g,b)-Math.min(r,g,b)<=2&&!['#111214'].includes(h.toLowerCase());});
  assert.deepEqual(left,[]);
});
