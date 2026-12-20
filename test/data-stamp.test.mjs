import test from 'node:test';
import assert from 'node:assert/strict';
import {stampState,fmtDay,stampHTML,barText,showStamp,STALE_DAYS} from '../public/data-stamp.js';
const at=s=>new Date(s);
test('a recent upload is fresh and names the day in New York',()=>{
  const st=stampState('2026-12-16T05:00:00Z',at('2026-12-17T12:00:00Z'));
  assert.deepEqual(st,{day:'Dec. 16, 2026',days:1,stale:false});
  assert.equal(fmtDay('2026-12-16T15:00:00Z'),'Dec. 16, 2026');
  assert.match(stampHTML(st),/Data last updated <b>Dec\. 16, 2026<\/b><\/span>$/,'no "days ago" while fresh');
});
test('three days or more is stale, with a days-ago note and the warning bar',()=>{
  assert.equal(STALE_DAYS,3);
  assert.equal(stampState('2026-12-09T15:00:00Z',at('2026-12-12T14:59:00Z')).stale,false);
  const st=stampState('2026-12-09T15:00:00Z',at('2026-12-16T15:00:00Z'));
  assert.deepEqual(st,{day:'Dec. 9, 2026',days:7,stale:true});
  assert.match(stampHTML(st),/\(7 days ago\)/);
  assert.equal(barText(st),'Updates are paused. Figures on this site were last refreshed Dec. 9, 2026 and may be out of date.');
});
test('no usable time shows nothing; a missing file or a failed fetch changes nothing',async()=>{
  assert.equal(stampState(undefined),null);assert.equal(stampState('not a date'),null);
  const doc={getElementById:()=>{throw new Error('should not touch the page');}};
  await showStamp(doc,async()=>({ok:false}));await showStamp(doc,async()=>{throw new Error('offline');});
  await showStamp(doc,async()=>({ok:true,json:async()=>({})}));
});
test('the page gets the stamp after the status strip, and the bar only when stale',async()=>{
  const made=[];let banner={after:e=>made.push(['after',e])};const body={prepend:e=>made.push(['bar',e])};
  const doc={getElementById:id=>id==='refresh-banner'?banner:null,createElement:()=>({setAttribute(){},}),body};
  const old=new Date(Date.now()-8*86400000).toISOString();
  await showStamp(doc,async()=>({ok:true,json:async()=>({updatedAt:old})}));
  assert.deepEqual(made.map(m=>m[0]),['after','bar']);
  assert.match(made[0][1].innerHTML,/days ago/);assert.equal(made[1][1].role,undefined);assert.match(made[1][1].textContent,/Updates are paused/);
  made.length=0;
  await showStamp(doc,async()=>({ok:true,json:async()=>({updatedAt:new Date().toISOString()})}));
  assert.deepEqual(made.map(m=>m[0]),['after']);
});
