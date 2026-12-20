// The research scan (scripts/research-scan.mjs, plugins/research-scan; since Dec. 6, 2026): findings are leads, checked
// and logged; a namesake is refused; nothing is logged twice in 60 days; legal records go to the legal review queue.
import test from 'node:test';
import assert from 'node:assert/strict';
import {check,canonicalUrl,confirmPerson,roster,legalSource,queueLegal,openLeads,quotes,context} from '../scripts/research-scan.mjs';
import {openItems,apply,card} from '../scripts/review-desk.mjs';

const people=roster({
  'public/senate.json':{senators:[{id:'mkelly',name:'Mark Kelly',short:'Kelly',state:'AZ'},{id:'scollins',name:'Susan M. Collins',short:'Collins',state:'ME'}]},
  'public/house.json':{members:[{id:'mills',name:'Cory Mills',short:'Mills',state:'FL'},{id:'jordan',name:'Jim Jordan',short:'Jordan',middle:'Daniel',state:'OH'},
    {id:'mikekelly',name:'Mike Kelly',short:'Kelly',state:'PA'},{id:'asmith',name:'Adam Smith',short:'Smith',state:'WA'}]},
  'public/members-elect.json':{members:[]},'public/research.json':{cands:[]}});
const coverage={people:[{id:'mills',scores:{aboveboard:{graded:true,provisional:false},word:{graded:false,provisional:true}}},{id:'mkelly',scores:{aboveboard:{graded:false,provisional:false}}}]};
const F=(o={})=>({url:'https://www.example.com/story?utm_source=x',title:'House Ethics opens review of Rep. Cory Mills',publisher:'Example News',published:'2026-12-01',
  source_type:'news',access:'open',summary:'The House Ethics Committee said it is reviewing a complaint about Rep. Cory Mills.',people:[{id:'mills',as_written:'Rep. Cory Mills (R-Fla.)',state:'FL'}],
  topics:['ethics'],scores:['ethics'],significance:'high',rationale:'He has an Ethics Record grade.',query:'House Ethics Committee review',...o});
const run=(findings,log={findings:[]})=>check({run:'2026-12-06-weekly',findings},{log,people,coverage,today:'2026-12-06'});

test('research scan: links lose tracking, and summaries keep to one short quote',()=>{
  assert.equal(canonicalUrl('http://www.Example.com/a/?utm_source=x&id=3#top'),'https://example.com/a?id=3');
  assert.equal(canonicalUrl('not a link'),null);
  assert.deepEqual(quotes('He said “no deal” and "not now".'),['no deal','not now']);
  const r=run([F({summary:'He said "one" and "two".'}),F({url:'https://b.com/1',title:'Another',summary:'"one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen" he said.'})]);
  assert.equal(r.kept.length,0);assert.match(r.refused[0].why,/more than one phrase/);assert.match(r.refused[1].why,/15 words/);
});

test('research scan: a person is confirmed by the legal check\'s name rules and their state, never a namesake',()=>{
  assert.equal(confirmPerson({id:'mills',as_written:'Rep. Cory Mills',state:'FL'},people),null);
  assert.equal(confirmPerson({id:'mills',as_written:'Cory Mills',state:'fl'},people),null);
  assert.match(confirmPerson({id:'mills',as_written:'Mills',state:'FL'},people),/first name or a title/,'a last name alone isn\'t enough');
  assert.match(confirmPerson({id:'mkelly',as_written:'Rep. Mike Kelly',state:'AZ'},people),/someone else/,'Mike Kelly isn\'t Mark Kelly');
  assert.match(confirmPerson({id:'scollins',as_written:'Sen. Susan Collins',state:'GA'},people),/from GA.*someone else/,'same name, another state');
  assert.match(confirmPerson({id:'scollins',as_written:'Sen. Susan Collins'},people),/give their state/);
  assert.match(confirmPerson({id:'jordan',as_written:'James M. Jordan',state:'OH'},people),/someone else|doesn't name/,'a different middle initial');
  assert.match(confirmPerson({id:'nobody',as_written:'Jo Nobody',state:'OH'},people),/no one on the site/);
  assert.equal(confirmPerson({id:'asmith',as_written:'Rep. Adam Smith (D-Wash.)',state:'WA'},people),null);
});

test('research scan: nothing is logged twice in 60 days, but a new development in a story is',()=>{
  const log={findings:[{found:'2026-11-20',url:'https://example.com/story',title:'House Ethics opens review of Rep. Cory Mills',significance:'high'}]};
  assert.match(run([F()],log).refused[0].why,/already logged on 2026-11-20/);
  assert.match(run([F({url:'https://other.com/x'})],log).refused[0].why,/already logged/,'the same headline elsewhere');
  const later=run([F({url:'https://other.com/x',title:'Ethics panel extends Mills review',related:'https://example.com/story'})],log);
  assert.equal(later.kept.length,1);assert.equal(later.kept[0].related,'https://example.com/story');
  assert.equal(run([F()],{findings:[{...log.findings[0],found:'2026-09-01'}]}).kept.length,1,'older than 60 days');
  const twice=run([F(),F({utm:1})]);assert.equal(twice.kept.length,1);assert.match(twice.refused[0].why,/already logged on 2026-12-06/);
});

test('research scan: High needs a grade or an open item; a lead never changes a score',()=>{
  const r=run([F(),F({url:'https://b.com/2',title:'Kelly news',people:[{id:'mkelly',as_written:'Sen. Mark Kelly (D-Ariz.)',state:'AZ'}]}),
    F({url:'https://b.com/3',title:'Scorecard out',people:[],topics:['scorecard'],scores:['wff'],open_item:'4. Working Families First'})]);
  assert.deepEqual(r.kept.map(f=>f.significance),['high','medium','high']);
  assert.deepEqual(r.kept[0].touches,[{id:'mills',score:'ethics',grade:'graded'}]);
  assert.match(r.notes[0],/Kelly news.*Medium/);
  assert.ok(r.kept.every(f=>f.status==='new'));
  assert.equal(r.kept[0].url,'https://example.com/story');
  assert.ok(!('grade' in r.kept[0])&&!('score' in r.kept[0]),'a finding carries no grade');
  assert.match(run([F({significance:'urgent',topics:['gossip'],published:'2027-01-01'})]).refused[0].why,/significance.*topics.*after today|after today.*significance/s);
});

test('research scan: an official ethics or FEC record goes to the legal review queue; the rest to the review desk',()=>{
  assert.equal(legalSource('https://ethics.house.gov/press-releases/x'),'house-ethics');
  assert.equal(legalSource('https://www.fec.gov/data/legal/matter-under-review/8000/'),'fec');
  assert.equal(legalSource('https://www.fec.gov/data/candidate/H0FL00000/'),null,'an FEC money page isn\'t a case');
  assert.equal(legalSource('https://conduct.house.gov/reports/1'),'conduct');
  const r=run([F({primary_url:'https://ethics.house.gov/press-releases/statement-mills'}),F({url:'https://b.com/4',title:'Mills promise',topics:['promise'],scores:['trustworthy'],significance:'medium'})]);
  const queue={people:{}},added=queueLegal(r.kept,{queue,reviews:{people:{}},checks:null,research:{members:[]},today:'2026-12-06'});
  assert.deepEqual(added,[{id:'mills',url:'https://ethics.house.gov/press-releases/statement-mills'}]);
  assert.equal(queue.people.mills.found[0].via,'research-scan');assert.equal(r.kept[0].queued,'legal');
  assert.equal(queueLegal(r.kept,{queue,reviews:{people:{}},checks:null,research:{members:[]},today:'2026-12-06'}).length,0,'not queued twice');
  assert.equal(queueLegal(run([F({primary_url:'https://ethics.house.gov/press-releases/statement-mills'})]).kept,{queue:{people:{}},reviews:{people:{mills:{records:['https://ethics.house.gov/press-releases/statement-mills']}}},research:{members:[]},today:'2026-12-06'}).length,0,'already read');
  const onPage={people:{mills:{cases:[{sources:[{u:'https://ethics.house.gov/press-releases/statement-mills/'}]}]}}};
  assert.equal(queueLegal(run([F({primary_url:'https://ethics.house.gov/press-releases/statement-mills'})]).kept,{queue:{people:{}},reviews:{people:{}},checks:onPage,research:{members:[]},today:'2026-12-06'}).length,0,'already a source of a case on their page');
  assert.equal(queueLegal(run([F({primary_url:'https://ethics.house.gov/x'})]).kept,{queue:{people:{}},reviews:{people:{}},checks:null,research:{members:[{id:'mills',ethicsSearched:true}]},today:'2026-12-06'}).length,0,'a full profile\'s legal record is reviewed by hand');
  const log={findings:r.kept};
  assert.deepEqual(openLeads(log).map(f=>f.title),['Mills promise']);
  const items=openItems({lead:log});assert.equal(items.length,1);assert.equal(items[0].kind,'lead');
  assert.match(card(items[0],1),/RESEARCH LEAD \(medium\) · Cory Mills[\s\S]*A lead, not evidence/);
  const s={lead:log};assert.match(apply(s,items[0],'y').skip,/isn't an answer/);
  assert.deepEqual(apply(s,items[0],'d',{today:'2026-12-07'}).dirty,['lead']);
  assert.equal(log.findings[1].status,'dismissed');assert.equal(openLeads(log).length,0);
});

test('research scan: the context lists what was logged in the last 60 days',()=>{
  const t=context({findings:[{run:'2026-12-01-weekly',found:'2026-12-01',significance:'low',title:'Old',url:'https://a.com'}]},'2026-12-06');
  assert.match(t,/Last scan: 2026-12-01/);assert.match(t,/LOW Old \| https:\/\/a.com/);
  assert.match(context({findings:[]},'2026-12-06'),/none yet.*from 2026-11-22/);
});
