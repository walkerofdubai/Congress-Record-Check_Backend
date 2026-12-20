// Every graded score's breakdown (Ideology aside) as rows that open, like Big Money Independence's (Nov. 29, 2026): each
// part's name, its value and what's behind it; hovering the name shows what it is and why it matters.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PART_MEANING,showsUp,aboveBoard,peopleFirst} from '../public/six-scores.js';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),css=read('../public/remake.css');

test('every part has a meaning and a why, in plain words',()=>{
  const keys={showsup:showsUp({id:'x'},{}).parts.map(p=>p.key),aboveboard:aboveBoard({id:'x',statements:[]},{}).parts.map(p=>p.key),
    peoplefirst:peopleFirst({},{index:null,why:'none'}).parts.map(p=>p.key),word:['kept','partly','broken','alleged','waiting'],trust:['promises','truth']};
  assert.deepEqual(Object.keys(PART_MEANING),['trust','word','showsup','aboveboard','peoplefirst'],'Ideology has none yet; Trustworthy\'s two parts, then its promise verdicts');
  for(const [score,list] of Object.entries(keys)){
    assert.deepEqual(Object.keys(PART_MEANING[score]),list,`${score}: none missing, none extra`);
    for(const [k,[what,why,example]] of Object.entries(PART_MEANING[score])){
      assert.match(example,/^[A-Z].+[."]$/,`${score}.${k} has an example`);assert.ok(example.length<=200,`${score}.${k} example stays short`);
      assert.match(what,/^[A-Z].+\.$/,`${score}.${k}`);assert.match(why,/^[A-Z].+\.$/,`${score}.${k}`);
      assert.ok(what.length<=130&&why.length<=100,`${score}.${k} stays short`);
    }
  }
  assert.equal(PART_MEANING.showsup.attendance[1],'You can\'t represent anyone on a vote you skip.');
});

test('one row builder: the name with its meaning on hover, the value, and the details',()=>{
  assert.ok(app.includes('function partRows(rows){'));
  assert.ok(app.includes('<span class="st2-part-n">${esc(r.label)}${r.tip?`<span class="st2-tip" aria-hidden="true">${tipOf(r.tip,r.label)}</span>`:\'\'}</span>'));
  assert.ok(app.includes('${r.tip?`<p class="st2-def-touch" aria-hidden="true">${tipOf(r.tip)}</p>`:\'\'}${r.body||\'\'}'),'on a phone, at the top of the opened row');
  assert.ok(app.includes("const gradeCls=v=>v==null?'muted':`gr-${gradeKey(v)}`;"),'values in their grade step\'s color');
});

test('Keeps Their Word, Effectiveness, Ethics Record and Working Families First use the rows; Ideology keeps its table',()=>{
  assert.ok(app.includes("const kwGrid=partRows([vRow('kept','Kept','pos'),vRow('partly','Partially kept','warnc'),vRow('broken','Broken','neg'),vRow('alleged','Allegedly broken','neg'),"));
  assert.match(app,/<div class="kw-bar" aria-hidden="true">\$\{bar\}<\/div><p class="small muted tw-evkey">[^`]*<\/p>\$\{kwGrid\}`/,'the promise bar stays above the rows, with the evidence key between them');
  assert.ok(app.includes('    breakdown:effGrid+'));
  assert.ok(app.includes("  return partRows(x.parts.map(p=>({label:p.label,tip:M[p.key],value:p.points==null?'waiting':ptsText(p.points),"),'points taken off, as on Big Money Independence');
  assert.ok(app.includes('    breakdown:pfGrid+'));
  assert.ok(app.includes("breakdown:measures,needsTitle:'What we need to place them',"),'Ideology unchanged');
  assert.doesNotMatch(app,/PART_MEANING\.ideology/);
  assert.match(css,/\.st2-pts\.warnc \{ color: var\(--warn\); \}/);
});
