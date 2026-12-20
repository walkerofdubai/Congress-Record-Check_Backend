// The site's news for the ticker and the Latest updates page (scripts/build-news.mjs, public/news.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {NEWS_DAYS,GRADES,gradeWhy,gradeNews,promiseNews,lobbyNews,superPacNews,mergeNews,SCORING_CHANGES,onCurrentScoring,newestPerGrade} from '../scripts/build-news.mjs';

const NOV14=Date.parse('2026-11-14T15:00:00Z');

test('grade changes: only a grade that moved, newly graded or no longer graded, with the reason in plain words',()=>{
  assert.deepEqual(GRADES,['word','showsup','peoplefirst']);
  const before={a:{word:{pct:67,kept:6,half:0,broken:3,counted:9},showsup:{pct:91,votes:400,missed:20}},b:{word:{pct:null,counted:2}},c:{peoplefirst:{pct:70,actions:10}}};
  const now={a:{word:{pct:85,kept:15,half:0,broken:4,counted:19},showsup:{pct:91,votes:410,missed:21}},b:{word:{pct:74,counted:23}},c:{peoplefirst:{pct:null,actions:2}},d:{word:{pct:null,counted:1}}};
  const g=gradeNews(before,now,'2026-11-14');
  assert.deepEqual(g.map(x=>[x.id,x.grade,x.from,x.to,x.fromLetter,x.toLetter,x.why]),[
    ['a','word',67,85,'D+','B','10 more promises checked, 1 broken'],['b','word',null,74,null,'C','23 promises decided'],['c','peoplefirst',70,null,'C−',null,'8 fewer scored actions']],
    'Shows Up stayed at 91 and d is still not graded: left out');
  assert.equal(g[0].key,'grade:a:word:67>85');assert.equal(g[0].date,'2026-11-14');
  assert.equal(gradeWhy('showsup',{pct:90,votes:100,missed:5},{pct:85,votes:120,missed:9}),'20 more roll calls, 4 missed');
  assert.equal(gradeWhy('peoplefirst',null,{pct:80,actions:1}),'1 scored action');
});

test('promise checks: reviewed verdicts only, dated by the review, with the promise\'s topic and not its words',()=>{
  const reviews={booker:{'drugs@2021-04-21':{status:'partly',date:'2026-11-13'},'x@2022-01-01':{status:'unclear',date:'2026-11-13'},'y@2022-01-01':{status:'kept'}},
    ossoff:{'prisons@2020-11-03':{status:'alleged',date:'2026-11-13'}}};
  const long='I '+'will fight for this every single day '.repeat(5);
  const p=promiseNews(reviews,{booker:[{key:'drugs@2021-04-21',qs:[['decriminalize-drugs',0]],quote:'I support decriminalization.'}],ossoff:[{key:'prisons@2020-11-03',quote:long}]});
  assert.deepEqual(p.map(x=>[x.id,x.status,x.date]),[['booker','partly','2026-11-13'],['ossoff','alleged','2026-11-13']],'unclear and undated reviews left out');
  assert.deepEqual(p.map(x=>x.topic),['decriminalize-drugs','prisons'],'the question it\'s checked against, else the start of its key');
  assert.ok(p.every(x=>!('quote' in x)),'no quotes');
  assert.equal(p[0].key,'promise:booker:drugs@2021-04-21:partly','a changed verdict is new news');
});

test('the trackers\' PAC checks: one item per PAC, date and amount, with every member who got it',()=>{
  const c=(id,amount,date='2026-10-07',cmte='C00142711')=>({cmte,pac:'THE BOEING COMPANY PAC',id,amount,date,keys:['defense']});
  const l=lobbyNews([c('clyburn',5000),c('meng',5000),c('meng',5000),c('tonko',1000,'2026-10-12'),c('x',-500),{...c('y',1000),keys:[]}]);
  assert.deepEqual(l.map(x=>[x.date,x.amount,x.ids]),[['2026-10-12',1000,['tonko']],['2026-10-07',5000,['clyburn','meng']]],'newest first; a refund and an unmatched PAC left out');
  assert.deepEqual([l[1].tracker,l[1].pac,l[1].key],['defense','THE BOEING COMPANY PAC','lobby:C00142711:2026-10-07:5000']);
  // (since Dec. 3, 2026) a check to one member carries their total from the tracker this cycle, through its day and before
  const t=lobbyNews([c('tonko',2000,'2026-09-01'),c('tonko',1500,'2026-09-20','C2'),c('tonko',1000,'2026-10-12'),c('meng',5000),c('clyburn',5000)]);
  assert.deepEqual([t[0].total,t[0].was],[4500,3500],'Tonko: $1,000 on Oct. 12 makes $4,500, up from $3,500');
  assert.equal(t.find(x=>x.ids.length===2).total,undefined,'a check to several members: no single total');
});

test('the trackers\' super PACs: a day\'s spending for or against a candidate, at its latest amendment, $10,000 or more',()=>{
  const r=(o)=>({spe_id:'C00836221',spe_nam:'DEFEND AMERICAN JOBS',cand_id:'S4NE00207',cand_name:'OSBORN, DAN',can_office:'S',can_office_state:'NE',can_office_dis:'00',cand_pty_aff:'INDEPENDENT',sup_opp:'O',ele_type:'G2026',exp_amo:'1000000',exp_date:'27-OCT-26',file_num:'1',tran_id:'t1',...o});
  const s=superPacNews([r({}),r({file_num:'2',prev_file_num:'1',exp_amo:'2000000'}),r({file_num:'3',tran_id:'t2',exp_amo:'650335.68'}),r({file_num:'3',tran_id:'t3',exp_amo:'5000',exp_date:'28-OCT-26'}),
    r({file_num:'3',tran_id:'t4',spe_id:'C9',spe_nam:'SOME OTHER PAC',exp_amo:'9000000'})]);
  assert.deepEqual(s.map(x=>[x.tracker,x.cand,x.so,x.seat,x.party,x.ele,x.amount,x.date]),[['crypto','S4NE00207','O','S-NE','I','G',2650335.68,'2026-10-27']],
    'the amendment replaces the original and the day adds up; under $10,000 and another spender left out');
  // its running total against the candidate: the day before counts, a small day after doesn't change this one
  const run=superPacNews([r({exp_date:'20-OCT-26',exp_amo:'40000'}),r({tran_id:'t2'}),r({tran_id:'t3',exp_amo:'5000',exp_date:'28-OCT-26'})]);
  assert.deepEqual(run.map(x=>[x.date,x.amount,x.total,x.was]),[['2026-10-27',1000000,1040000,40000],['2026-10-20',40000,40000,0]]);
});

test('merging with the last file: first-file items go by their own date, later ones are stamped, nothing past 45 days',()=>{
  assert.equal(NEWS_DAYS,45);
  const a={key:'a',kind:'promise',date:'2026-11-13'},b={key:'b',kind:'lobby',date:'2026-10-07'},old={key:'o',kind:'lobby',date:'2026-09-01'};
  const first=mergeNews(null,[a,b,old],{now:NOV14});
  assert.deepEqual(first.map(x=>[x.key,x.seen]),[['a',null],['b',null]],'the first file: no stamps; a check from Sept. 1 is past 45 days');
  const c={key:'c',kind:'lobby',date:'2026-10-05'},later=NOV14+864e5;
  const second=mergeNews({items:first},[a,c],{now:later});
  assert.deepEqual(second.map(x=>[x.key,x.seen]),[['c',new Date(later).toISOString()],['a',null],['b',null]],
    'a new item read today is today\'s news, though its own date is older; one not found again stays');
  const stale={key:'s',kind:'lobby',date:'2026-09-29'};
  assert.ok(!mergeNews({items:second},[a,stale],{now:later}).some(x=>x.key==='s'),'an old check found again once out of the window: not news');
  // A grade change found again the next day (the news build compares with the same monthly log each day) keeps its first
  // date, so it doesn't come back to the top as if new.
  const g1={key:'grade:castor:word:n>100',kind:'grade',date:'2026-11-14'},day3=NOV14+3*864e5;
  const kept=mergeNews({items:mergeNews(null,[g1],{now:NOV14})},[{...g1,date:'2026-11-17'},{key:'n',kind:'site',date:'2026-11-16'}],{now:day3});
  assert.equal(kept.find(x=>x.key===g1.key).date,'2026-11-14','its first date, not today\'s');
  assert.deepEqual(kept.map(x=>x.key),['n',g1.key],'the newer item first');
  const gone=mergeNews({items:second},[],{now:later+50*864e5});
  assert.deepEqual(gone,[],'all past 45 days');
});

test('the news file on hand: built from the site\'s own files, items newest first and within 45 days of its build',()=>{
  const n=JSON.parse(fs.readFileSync(new URL('../public/news.json',import.meta.url),'utf8'));
  assert.ok(n.built&&Array.isArray(n.items));
  const at=x=>Date.parse(x.seen||`${String(x.date).slice(0,10)}T12:00:00Z`),built=Date.parse(n.built+'T23:59:59Z');
  for(let i=1;i<n.items.length;i++)assert.ok(at(n.items[i-1])>=at(n.items[i]),'newest first');
  // (site updates and Conflicts of Interest scores joined the news after this test was written)
  assert.ok(n.items.every(x=>['grade','promise','lobby','superpac','site','conflict'].includes(x.kind)&&built-at(x)<=(NEWS_DAYS+1)*864e5));
  assert.equal(new Set(n.items.map(x=>x.key)).size,n.items.length,'each once');
});

test('grade changes: scores now carry one decimal, so a move under a point that keeps the letter is left out',()=>{
  const before={a:{word:{pct:84,counted:9}},b:{word:{pct:89,counted:9}},c:{word:{pct:80,counted:9}}};
  const now={a:{word:{pct:84.3,counted:9}},b:{word:{pct:90.0,counted:9}},c:{word:{pct:81.2,counted:10}}};
  assert.deepEqual(gradeNews(before,now,'2026-11-14').map(x=>[x.id,x.from,x.to]),[['b',89,90],['c',80,81.2]],'a: 84 → 84.3 isn\'t news; b changed letter; c moved over a point');
});

test('grade changes against a log of whole numbers: a score that only lost its rounding isn\'t news',()=>{
  const before={a:{showsup:{pct:90}},b:{showsup:{pct:90}},c:{showsup:{pct:91}}};
  const now={a:{showsup:{pct:89.7}},b:{showsup:{pct:89.4}},c:{showsup:{pct:89.6}}};
  assert.deepEqual(gradeNews(before,now,'2026-11-17',{wholeNumbers:true}).map(x=>x.id),['b','c'],'a: 89.7 was logged as 90; b and c really moved');
  assert.deepEqual(gradeNews(before,now,'2026-11-17').map(x=>x.id),['a','b','c'],'a log in one decimal: every letter change counts');
});

test('site updates come from data/site-updates.md\'s dated lines, after the presentation log, without maintenance lines',async()=>{
  const {siteNews,SITE_UPDATES}=await import('../scripts/build-news.mjs');
  const real=siteNews(fs.readFileSync(new URL('../'+SITE_UPDATES,import.meta.url),'utf8'));
  assert.ok(real.length>=20&&real.every(x=>/^2026-1[12]-\d\d$/.test(x.date)),'the file\'s lines are read');
  assert.ok(!/^## What's new/m.test(fs.readFileSync(new URL('../README.md',import.meta.url),'utf8')),'no longer in the README');
  const readme=`# X\n## November 2026\n\n- **Nov. 25: Bills show their issues.** More text.\n- **Nov. 24: \`npm run x\` reads more.** Text. <!-- not news -->\n- **Nov. 18–19: Fixes.** Text.\n- **Nov. 17: Old one.** Text.\n## What refreshes\n- **Nov. 30: Not news.**`;
  assert.deepEqual(siteNews(readme,{after:'2026-11-17'}).map(x=>[x.date,x.headline,x.kind]),[['2026-11-25','Bills show their issues','site'],['2026-11-18','Fixes','site']]);
});

test('a Conflicts of Interest score is news when it\'s new or moves, with the interested organizations',async()=>{
  const {conflictNews}=await import('../scripts/build-news.mjs');
  const rec=(interested)=>({report:{year:2025},reviewed:{at:'2026-11-25'},income:[{source:'Acme Denver, CO',name:'Acme',amount:null,interested}],positions:[],agreements:[],gifts:[],travel:[]});
  const first=conflictNews({people:{h:rec(true),b:rec(false)}},undefined,'2026-11-25');
  assert.deepEqual(first.items.map(x=>[x.id,x.from,x.to]),[['h',null,88],['b',null,100]]);
  assert.match(first.items[0].why,/^Ties to 1 group with business before their committees: Acme$/);
  assert.equal(first.items[1].why,'No ties to groups with business before their committees');
  assert.equal(conflictNews({people:{h:rec(true)}},first.scores,'2026-11-26').items.length,0,'no news when nothing moved');
  assert.deepEqual(conflictNews({people:{h:rec(false)}},first.scores,'2026-11-26').items.map(x=>[x.from,x.to]),[[88,100]]);
});

test('a change in how a grade is worked out isn\'t news: that grade\'s changes wait for a log taken under the new scoring (Dec. 1, 2026)',()=>{
  assert.deepEqual(SCORING_CHANGES.map(c=>[c.grade,c.date]),[['showsup','2026-11-29']],'the switch to Effectiveness');
  const g=(id,grade,from,to)=>({key:`grade:${id}:${grade}:${from??'n'}>${to??'n'}`,kind:'grade',id,grade,from,to,date:'2026-11-30'});
  const nov10={date:'2026-11-10',formula:'six',scores:{a:{showsup:{pct:91},word:{pct:67}},b:{showsup:{pct:72}}}};
  const items=[g('a','showsup',91,78.4),g('b','showsup',72,73.5),g('a','word',67,85),{key:'site:x',kind:'site',date:'2026-11-30'}];
  assert.deepEqual(items.filter(x=>onCurrentScoring(x,[nov10])).map(x=>x.key),['grade:a:word:67>85','site:x'],
    'before a log under the new scoring: no Effectiveness changes, from before the switch (old scale) or after it (the switch itself)');
  const dec1={date:'2026-12-01',formula:'six',scores:{a:{showsup:{pct:78.4}}}};
  const later=[g('a','showsup',78.4,81),g('c','showsup',null,80)];
  assert.deepEqual([...items,...later].filter(x=>onCurrentScoring(x,[nov10,dec1])).map(x=>x.key),['grade:a:word:67>85','site:x','grade:a:showsup:78.4>81','grade:c:showsup:n>80'],
    'measured from the Dec. 1 log: news again, newly graded included');
  assert.ok(onCurrentScoring(g('a','showsup',91,78.4),[nov10],[]),'with no scoring change, every grade change stands');
  const src=fs.readFileSync(new URL('../scripts/build-news.mjs',import.meta.url),'utf8');
  assert.ok(src.includes('const current=merged.filter(x=>onCurrentScoring(x,scoreLog?.entries)),items=newestPerGrade(current);'),'the news file leaves them out, old ones too');
});

test('a person\'s grade is listed once, with its newest change (Dec. 1, 2026)',()=>{
  const g=(id,grade,from,to,seen)=>({key:`grade:${id}:${grade}:${from??'n'}>${to??'n'}`,kind:'grade',id,grade,from,to,date:seen.slice(0,10),seen});
  const items=[g('ossoff','word',null,75,'2026-11-24T15:00:00Z'),{key:'site:x',kind:'site',date:'2026-11-23'},g('ossoff','peoplefirst',100,92,'2026-11-22T10:00:00Z'),
    g('ossoff','peoplefirst',100,94.8,'2026-11-21T10:00:00Z'),g('ossoff','word',null,93.3,'2026-11-21T09:00:00Z'),g('booker','word',null,70,'2026-11-19T09:00:00Z'),g('ossoff','word',null,74,'2026-11-14T09:00:00Z')];
  assert.deepEqual(newestPerGrade(items).map(x=>x.key),['grade:ossoff:word:n>75','site:x','grade:ossoff:peoplefirst:100>92','grade:booker:word:n>70'],
    'Ossoff\'s Keeps Their Word once (75, the newest) and Working Families First once; Booker\'s own; other kinds untouched');
  assert.deepEqual(newestPerGrade(mergeNews({items:items.slice().reverse()},[],{now:Date.parse('2026-11-25T12:00:00Z')})).map(x=>x.key),newestPerGrade(items).map(x=>x.key),'in mergeNews\'s order, newest first');
});
