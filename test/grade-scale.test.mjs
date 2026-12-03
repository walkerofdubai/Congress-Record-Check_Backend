// Grades with a plus or minus (Nov. 29, 2026): A+ 97% and up, A 93, A− 90 … D− 60, F below 60. The percentages are as
// before; since the same day each of the 13 steps has its own color, teal-green for A+ to red for F (D in #ff9501).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gradeMark,gradeKey,markKey,letter,GRADE_SCALE,GRADE_COLOR} from '../public/grades.js';
import {gradeFill} from '../public/charts.js';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),css=read('../public/remake.css');

test('each step of the scale, at its edges',()=>{
  const at=[[100,'A+'],[97,'A+'],[96.9,'A'],[93,'A'],[92.9,'A−'],[90,'A−'],[89.9,'B+'],[87,'B+'],[86.9,'B'],[83,'B'],[82.9,'B−'],[80,'B−'],
    [79.9,'C+'],[77,'C+'],[73,'C'],[70,'C−'],[69.9,'D+'],[67,'D+'],[63,'D'],[60,'D−'],[59.9,'F'],[0,'F'],[104,'A+']];
  for(const [v,m] of at)assert.equal(gradeMark(v),m,`${v}%`);
  assert.equal(GRADE_SCALE.length,13);
  for(const [v] of at)assert.equal(gradeMark(v)[0],letter(Math.min(100,v)),'the mark always starts with the letter, so the colors agree');
});

test('shown wherever a grade is: the grade card, the tiles, Rankings, the Scores page, the scorecard and the ticker',()=>{
  assert.ok(app.includes('<b class="st2-letter gr-${g}">${gradeMark(res.pct)}</b>'));
  assert.ok(app.includes('<b class="gr-${g}">${gradeMark(res.pct)}</b><span>${pct1(res.pct)}</span>'));
  assert.ok(app.includes("return {cycle:cy,pct,grade:pct==null?null:gradeKey(pct),mark:pct==null?null:gradeMark(pct),")&&app.includes('`<b class="gr-${p.grade}">${p.mark}</b>`'),'the score over time');
  assert.ok(read('../public/rankings.js').includes('<span class="rk-chip gr-${gradeKey(v)}">${gradeMark(v)}</span>'));
  assert.ok(read('../public/scorecard.js').includes('${text(gradeMark(g.value),R.x+440,y+4,'));
  const news=read('../scripts/build-news.mjs');
  assert.ok(news.includes('if(from!=null&&to!=null&&gradeMark(from)===gradeMark(to)&&Math.abs(to-from)<1)continue;'),'a move from B to B+ is news');
  assert.ok(news.includes('fromLetter:from==null?null:gradeMark(from),toLetter:to==null?null:gradeMark(to),'));
});

test('the methodology page shows the scale as a chart',()=>{
  assert.ok(app.includes('function gradeScaleHTML(){'));
  assert.ok(app.includes('<li><b>Scale:</b> A+ is 97.0% and up, A 93.0–96.9%, A− 90.0–92.9%, and so on down to D− 60.0–62.9%; F is below 60.0% (the chart below).'));
  assert.match(css,/\.gs-scale \{ display: grid; grid-template-columns: repeat\(3, minmax\(0, 150px\)\);/);
});

test('each of the 13 steps has its own color: text, bars and chart dots; D in #ff9501',()=>{
  const want={Ap:'#2fd3b4',Am:'#7fdf97',Bp:'#9cdd8e',Bm:'#cad677',Cp:'#e0cf69',Cm:'#f7b749',Dp:'#fba72c',Dm:'#ff7336',F:'#f4545c'};
  assert.deepEqual(Object.keys(GRADE_COLOR),['Ap','A','Am','Bp','B','Bm','Cp','C','Cm','Dp','D','Dm','F']);
  assert.equal(new Set(Object.values(GRADE_COLOR)).size,13,'no two steps share a color');
  for(const [k,v] of Object.entries(GRADE_COLOR)){
    const name=v.slice(4,-1);
    assert.match(css,new RegExp(`\\.gr-${k} \\{ color: var\\(${name}\\); \\}`),k);
    assert.match(css,new RegExp(`\\.st2-meter i\\.gr-bg-${k} \\{ background: var\\(${name}\\); \\}`),k);
    if(want[k])assert.match(css,new RegExp(`${name}: ${want[k]};`),k);
    assert.equal(gradeFill(k),v);
  }
  assert.match(css,/--grade-d: #ff9501;/);
  assert.deepEqual([gradeKey(97),gradeKey(92.9),gradeKey(85),gradeKey(60),gradeKey(12)],['Ap','Am','B','Dm','F']);
  assert.deepEqual([markKey('A+'),markKey('B−'),markKey('C-'),markKey('D')],['Ap','Bm','Cm','D'],'the ticker\'s older letters work too');
  assert.ok(app.includes('const gradeFill=p=>GRADE_COLOR[gradeKey(p)];'),'the Scores page bars');
  assert.ok(read('../public/ticker.js').includes('<b class="gr-${markKey(g.toLetter)}">'));
});
