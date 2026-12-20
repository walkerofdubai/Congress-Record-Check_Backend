// The score tabs in the card design (Nov. 28, 2026): one frame for all six, a hero with the grade card, the formula on
// one line over the whole calculation, the breakdown card, and "What we need" as a checklist card; Big Money
// Independence's parts as rows that open, and its money map with a Map / Table switch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),mm=read('../public/money-map.js'),css=read('../public/remake.css');

test('one frame for every score tab, the old one gone',()=>{
  assert.ok(!/function (stHead|stCard|stSide|stFrame2)\(/.test(app),'the old frame pieces and the mockup are gone');
  assert.ok(!app.includes('mocktrades'),'no mockup switch');
  for(const k of ['ideology','word','showsup','unbought','aboveboard','peoplefirst'])assert.match(app,new RegExp(`stFrame\\(s,'${k}',\\{`),k);
  assert.ok(app.includes('<section class="st2-hero">')&&app.includes('<div class="st2-gc">${stGrade(key,res)}</div></section>'));
  assert.ok(app.includes('<details class="st2-formula"><summary>')&&app.includes('<span class="st2-see">See calculation</span></summary><div class="st2-formula-b">${calc}</div></details>'));
});

test('each tab gives its formula on one line',()=>{
  for(const f of ["formula:'75 + Small-Donor Support − PAC Money by Type − Share from PACs − Bundled Donations − Stocks Owned − Stock Trading + Independence Bonuses + Reform Pledges'","formula:'0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the Aisle'",
    "formula:'0.75 × Legislative Action + 0.25 × (100 − Corporation Compromised)'","formula:'Trustworthy = 70% × Campaign Promises Kept + 30% × Truthful Statements'",
    "formula:'Overall lean = the average of the category leans, from −100 (liberal) to +100 (conservative)'"])assert.ok(app.includes(f),f);
  assert.match(app,/formula:'100 − \(0\.35 × Outside Income & Conflicts/);
});

test('the grade card: a grade, provisional, not graded yet, or Ideology\'s place on the scale',()=>{
  assert.ok(app.includes('<div class="st2-meter" role="img" aria-label="${pct1(res.pct)} of 100%"><i class="gr-bg-${g}"'));
  assert.ok(app.includes('<b>Not graded yet</b>')&&app.includes('<b>Not placed yet</b>'));
  assert.ok(app.includes('res:{position,badge:x.lean!=null?`${signed(x.lean)} · ${x.label}`:pv?`Provisional: ${signed(pv.lean)}`:\'Not placed yet\',lean:x.lean,label:x.label,why:x.why,provisional:pv}'));
  assert.ok(app.includes(`<div class="st2-gc-label">\${provQ('Provisional, not placed yet',provisionalExplain('ideology',res.provisional))}</div>`),'a provisional Ideology shows its number, not placed');
  assert.ok(app.includes('<div class="st2-lean" role="img"'));
  for(const g of ['A','B','C','D','F'])assert.ok(css.includes(`gr-bg-${g}`),g);
});

test('"What we need" is a checklist card: On file or Not read yet, then the sources, notes and assumptions',()=>{
  assert.ok(app.includes("<small>${ok?'On file':'Not read yet'}</small>"));
  assert.ok(app.includes('<details class="st2-acc"><summary>Sources</summary>')&&app.includes('<details class="st2-acc"><summary>Documented assumptions</summary>'));
  assert.ok(app.includes("The formula is adapted from IntegrityIndex.us\\'s published formula."),'the formula credit, on Big Money Independence only');
});

test('Big Money Independence: parts that open, in points, and redrawn as a whole',()=>{
  assert.ok(app.includes("const ptsText=v=>v==null?'waiting':`${v>0?'+':v<0?'−':''}${Math.abs(v).toFixed(1)} pts`;"));
  assert.ok(app.includes('<details class="st2-part"><summary><span class="st2-part-n">${esc(p.label)}'));
  assert.ok(app.includes("rows:true,chip:'75 pt baseline'"));
  assert.ok(app.includes("const card=pane.querySelector('.st2-top');")&&app.includes("const top=pane.querySelector('.st2-top');"),'both redraws replace the whole top');
  assert.ok(app.includes('<section class="st2-card sc-trend" id="u-trend">'),'the score over time as a card');
});

test('the money map: a Map / Table switch, money in and out on one scale, PACs by kind as a card',()=>{
  assert.ok(app.includes('moneyMapBlock(s,{...mm,...pkPeriodOpts(),sharedSwitch:true,v2:true,withBundled:false,'));
  assert.ok(mm.includes("toggle('Map','Table')")&&mm.includes('<div class="mm2-view" data-view="table" hidden>'));
  assert.ok(mm.includes('<b>Spending &amp; balance</b>'),'cash on hand isn\'t money out');
  assert.ok(app.includes("card.querySelectorAll('.mm2-view').forEach(v=>{v.hidden=v.dataset.view!==b.dataset.mm2;});"));
});

test('the tab\'s own color follows the party: blue for Democrats, red for Republicans, gray for anyone else; grades unchanged',()=>{
  assert.ok(app.includes('<div class="st st2" data-score="${key}" data-party="${esc(s.party||\'\')}">'));
  assert.match(css,/\.st2 \{ --p1: #142338;/);
  assert.match(css,/\.st2\[data-party="R"\] \{ --p1: #2e171c;[^}]*--p-acc: var\(--rep\);/);
  assert.match(css,/\.st2:not\(\[data-party="D"\]\):not\(\[data-party="R"\]\) \{[^}]*--p-acc: var\(--neutral\);/);
  assert.ok(css.includes('background: linear-gradient(135deg, var(--p1) 0%, var(--p2) 55%, var(--p3) 100%);'));
  const block=css.slice(css.indexOf('.st2-top {'));
  assert.ok(!/#142338|#2c4a73|#a9c8f5|rgba\(125,181,255/.test(block),'no blue left outside the party colors');
  assert.ok(block.includes('.st2-meter i.gr-bg-A { background: var(--good); }'),'the grade bar keeps the grade colors');
});
