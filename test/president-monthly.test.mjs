// The monthly score scripts score the president with the same files the page does (they used to leave them off).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildEntry,sixFiles} from '../scripts/scores-monthly.mjs';
import {withPresident} from '../public/scoring.js';

const root=new URL('../',import.meta.url),read=f=>JSON.parse(fs.readFileSync(new URL(f,root),'utf8'));

test('withPresident attaches his files to a copy and leaves research.json untouched', () => {
  const research=read('public/research.json'),files=sixFiles(),out=withPresident(research,files);
  const a=research.featured.find(p=>p.office==='president'),b=out.featured.find(p=>p.office==='president');
  assert.equal(a.execMoney,undefined);
  assert.ok(b.execMoney&&b.execHoldings&&b.execGifts&&b.execActions.length>0&&b.execTradeCounts.n>0);
});

test('the monthly entry scores the president from his files', () => {
  const research=read('public/research.json'),files=sixFiles(),day='2026-12-18';
  const e=buildEntry(research,read('public/committees.json'),read('public/committee-sectors.json').committees||{},null,{reviewedAt:day},day,read('public/vote-party.json').votes,files);
  const t=e.scores.trump;
  assert.ok(t,'the president has a row');
  const text=JSON.stringify(t);
  assert.equal(t.peoplefirst.actions,10,'his 10 scored actions for Working Families First are counted');
  assert.equal(t.peoplefirst.pct,0);
  const none=buildEntry(research,read('public/committees.json'),read('public/committee-sectors.json').committees||{},null,{reviewedAt:day},day,read('public/vote-party.json').votes,{...files,execMoney:null,execHoldings:null,execGifts:null,execActions:null,execTrades:null});
  assert.notEqual(JSON.stringify(none.scores.trump),text,'his files change his scores');
});
