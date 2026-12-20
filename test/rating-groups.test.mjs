import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ratingGroupsModel,ratingGroupsHTML,ISSUE_ORDER} from '../public/rating-groups.js';
const file=JSON.parse(fs.readFileSync('public/group-ratings.json','utf8'));
const m=ratingGroupsModel(file);
test('every group in group-ratings.json lands in exactly one lean column and one issue row', () => {
  assert.equal(m.total,Object.values(file.groups).filter(g=>g.rated||!['none','states'].includes(g.status)).length);
  let seen=0;for(const i of m.issues)for(const l of ['liberal','none','conservative'])seen+=m.cell(i,l).length;
  assert.equal(seen,m.total);
  assert.equal(m.count.liberal+m.count.none+m.count.conservative,m.total);
});
test('a group is "read" only when its ratings were matched; everything else says not read yet', () => {
  for(const g of m.groups)assert.equal(g.read,!!file.groups[g.key].rated);
  const html=ratingGroupsHTML(file);
  assert.equal((html.match(/<em>not read yet<\/em>/g)||[]).length,m.groups.filter(g=>!g.read).length);
  assert.ok(m.read<m.total,'some groups are still unread');
});
test('lean comes from the file: liberal, conservative, anything else nonpartisan', () => {
  assert.equal(m.groups.find(g=>g.key==='lcv').lean,'liberal');
  assert.equal(m.groups.find(g=>g.key==='heritage').lean,'conservative');
  assert.equal(m.groups.find(g=>g.key==='lugar').lean,'none');
});
test('issues keep the set order, and every group name carries its key so the shared hover card opens', () => {
  const idx=m.issues.map(i=>ISSUE_ORDER.indexOf(i)).filter(i=>i>=0);assert.deepEqual(idx,[...idx].sort((a,b)=>a-b));
  const html=ratingGroupsHTML(file);assert.ok(!/undefined|null/.test(html));
  for(const g of m.groups)assert.ok(html.includes(`data-rating="${g.key}"`),g.key);
});
test('escapes group names', () => {
  const html=ratingGroupsHTML({groups:{x:{org:'<b>Bad</b>',lean:'liberal',issue:'Labor',status:'blocked',url:'https://e.com/?a=1&b=2'}}});
  assert.ok(!html.includes('<b>Bad</b>')&&html.includes('&lt;b&gt;Bad'));
});

import {gradeModel,gradesHTML,ratedGroups,letterOf,GRADES} from '../public/rating-groups.js';
const members=[...JSON.parse(fs.readFileSync('public/senate.json','utf8')).senators.map(x=>({...x,chamber:'S'})),...JSON.parse(fs.readFileSync('public/house.json','utf8')).members.map(x=>({...x,chamber:'H'}))];
test('By grade: the letter scale matches the site (grades.js letter)', () => {
  assert.deepEqual([95,90,89.9,80,79,70,69,60,59,0].map(letterOf),['A','A','B','B','C','C','D','D','F','F']);
});
test('By grade: every rated member lands in exactly one column, and the counts equal the file', () => {
  for(const g of ratedGroups(file)){
    const gm=gradeModel(file,members,g.key);
    const want=Object.values(file.people).filter(l=>l.some(r=>r.group===g.key&&(r.grade||Number.isFinite(r.score)))).length;
    assert.equal(gm.total,want,g.key);
    assert.equal(gm.cols.reduce((n,c)=>n+c.rows.length,0),want,g.key);
    assert.deepEqual(gm.cols.map(c=>c.grade),GRADES);
  }
});
test('By grade: a group with its own letter grades shows them as given; a percent group is converted', () => {
  const sba=gradeModel(file,members,'sba'),lcv=gradeModel(file,members,'lcv');
  assert.ok(sba.own&&!lcv.own);
  assert.ok(sba.cols[0].rows.some(r=>r.grade==='A+'),'A+ sits in the A column as given');
  for(const r of lcv.cols[0].rows)assert.ok(r.score>=90);
  for(const r of lcv.cols[4].rows)assert.ok(r.score<60);
});
test('By grade: filters narrow the rows, and an unrated group gives nothing', () => {
  const all=gradeModel(file,members,'lcv'),sen=gradeModel(file,members,'lcv',{chamber:'S'}),dem=gradeModel(file,members,'lcv',{party:'D'}),q=gradeModel(file,members,'lcv',{q:'murkowski'});
  assert.ok(sen.shown>0&&sen.shown<all.shown);assert.ok(dem.shown<all.shown);assert.ok(q.shown<=2);
  assert.equal(gradeModel(file,members,'nra'),null);
  assert.ok(!/undefined|null|NaN/.test(gradesHTML(file,members,'lcv')));
});

import {signRank} from '../public/rating-groups.js';
test('By grade: within a column A+ comes before A before A-, and the "Who they are" line appears only when there is text', () => {
  assert.deepEqual(['A-','A','A+'].sort((a,b)=>signRank(a)-signRank(b)),['A+','A','A-']);
  const sba=gradeModel(file,members,'sba').cols[0].rows.map(r=>r.grade);
  const firstA=sba.indexOf('A'),lastPlus=sba.lastIndexOf('A+');
  assert.ok(firstA<0||lastPlus<0||lastPlus<firstA||sba.slice(0,firstA).every(g=>g==='A+'||g!=='A-'),'A+ rows are not below A rows of lower score');
  assert.ok(gradesHTML(file,members,'lcv',{},()=>'A test line.').includes('<b>Who they are:</b> A test line.'));
  assert.ok(!gradesHTML(file,members,'lcv',{},()=>'').includes('Who they are'));
});

import {RATING_ABOUT,makeOrgs} from '../public/orgs.js';
test('a group description is not cut at a middle initial (Susan B. Anthony List)', () => {
  const o=makeOrgs({},()=>({groupLean:{},ratings:{}}));
  assert.match(o.rating('sba')||'',/Who: National anti-abortion group, formerly the Susan B\. Anthony List, that backs anti-abortion candidates\s*$/);
  assert.ok(RATING_ABOUT.sba.includes('Susan B. Anthony'));
});

test('a group that publishes no member scores is not listed, but one that is only blocked or unread still is',()=>{
  const m=ratingGroupsModel({groups:{a:{org:'A',lean:'liberal',issue:'Labor',status:'none'},b:{org:'B',lean:'liberal',issue:'Guns',status:'states'},c:{org:'C',lean:'liberal',issue:'Labor',status:'blocked'},d:{org:'D',lean:'liberal',issue:'Labor',rated:5,matched:4}}});
  assert.deepEqual(m.groups.map(g=>g.key).sort(),['c','d']);
});
