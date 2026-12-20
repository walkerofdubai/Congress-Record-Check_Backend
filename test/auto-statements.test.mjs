import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileCues,sideOf,checkCues,trusted,autoTags,inQuote,inAside,SOURCES,MIN_AGREE} from '../scripts/auto-statements.mjs';

const cues=compileCues(JSON.parse(fs.readFileSync(new URL('../data/question-side-cues.json',import.meta.url),'utf8')));

test('statements, automatically: the side a sentence takes, by its wording',()=>{
  assert.equal(sideOf('I will fight to raise the minimum wage to $15 an hour.','minimum-wage',cues),0);
  assert.equal(sideOf('I will fight every day to codify Roe v. Wade.','abortion',cues),1);
  assert.equal(sideOf('Kevin believes all life begins at conception and is pro-life.','abortion',cues),0);
  assert.equal(sideOf('I support the Second Amendment.','gun-purchase-limits',cues),1);
  assert.equal(sideOf('We need universal background checks.','gun-purchase-limits',cues),0);
  // turned around earlier in the clause, or both sides: waits
  assert.equal(sideOf('Bill opposes a national gun registry, red flag laws and universal background checks.','gun-purchase-limits',cues),null);
  assert.equal(sideOf('I do not support a massive, single-payer system like Medicare for All.','single-payer',cues),null);
  assert.equal(sideOf('I will fight tooth-and-nail any effort to defund Planned Parenthood.','planned-parenthood',cues),null);
  assert.equal(sideOf('I\'ll fight for commonsense gun safety reforms that respect Second Amendment rights.','gun-purchase-limits',cues),null);
  assert.equal(sideOf('No question listed here.','not-a-question',cues),null);
});

test('statements, automatically: a question\'s cues are used only while they agree with every tagged statement, at least three',()=>{
  const coded={a:{'minimum-wage':[[0,'I will raise the minimum wage.','2024-01-01','u1','Campaign website, 2024'],[0,'We must raise the minimum wage.','2024-01-01','u2','Campaign website, 2024'],[0,'Raise the minimum wage to $15 an hour.','2024-01-01','u3','Campaign website, 2024']],
    'abortion':[[0,'I will codify Roe v. Wade.','2024-01-01','u4','Campaign website, 2024'],[1,'I am pro-choice.','2024-01-01','u5','Campaign website, 2024'],[1,'Protect the right to choose.','2024-01-01','u6','Campaign website, 2024'],[1,'Restore Roe.','2024-01-01','u7','Campaign website, 2024']]}};
  const c=checkCues(coded,cues);
  assert.equal(c['minimum-wage'].agree,3);assert.equal(c.abortion.disagree,1,'the first abortion tag disagrees');
  const use=trusted(c);assert.ok(use.has('minimum-wage'));assert.ok(!use.has('abortion'),'one disagreement turns a question off');
  assert.equal(MIN_AGREE,3);
  // tags this script added don't count toward trusting it
  assert.equal(checkCues(coded,cues,{skip:new Set(['a|minimum-wage|2024-01-01|u1'])})['minimum-wage'].agree,2);
});

test('statements, automatically: a commitment on one question, one side, once per campaign',()=>{
  const docs=[{text:'In Congress, I will fight to raise the minimum wage to $15 an hour. I support universal background checks and the Second Amendment. The weather is nice.',date:'2024-10-01',url:'https://example.org/issues',where:'Campaign website, 2024: Issues'}];
  const searches=JSON.parse(fs.readFileSync(new URL('../data/question-search.json',import.meta.url),'utf8'));delete searches.about;
  const use=new Set(['minimum-wage','gun-purchase-limits']);
  const add=autoTags({docs,names:['Smith','Pat'],mine:{},cues,use,searches});
  assert.deepEqual(Object.keys(add),['minimum-wage'],'the gun sentence names both sides, so it waits');
  assert.equal(add['minimum-wage'][0][0],0);
  // already tagged for that campaign: left as it is
  const again=autoTags({docs,names:['Smith','Pat'],mine:{'minimum-wage':[[0,'x','2024-09-01','u','Campaign website, 2024: Home']]},cues,use,searches});
  assert.deepEqual(again,{});
});

test('statements, automatically: someone else\'s words quoted on their page, and debate, wait',()=>{
  const text='A lot of the smaller players in that industry are going to go bankrupt, at least we want them to go bankrupt if we want to tackle climate change.';
  const docs=[{text:`She has said she wants them to go bankrupt.\n“Here is what I’m thinking about. ${text}”`,url:'u',where:'Campaign website, 2024: Energy'}];
  assert.equal(inQuote(docs,text,'u'),true);
  assert.equal(inQuote([{text:`I will act. ${text}`,url:'u'}],text,'u'),false);
  assert.ok(SOURCES.test('Campaign website, 2024: Issues'));assert.ok(SOURCES.test('Press release'));
  assert.ok(!SOURCES.test('Floor speech, Congressional Record: Tariffs'));assert.ok(!SOURCES.test('Bluesky post, 2024 campaign'));
  assert.equal(sideOf('Barry supports the right to choose how they pay for health care.','abortion',cues),null);
  assert.equal(sideOf('She will help reduce the debt for current students.','cut-spending-debt',cues),null);
  assert.equal(sideOf('Josh will work to exempt our products from reciprocal tariffs.','tariffs',cues),null);
});

test('statements, automatically: a cue inside an aside set off by dashes, or a voucher with no school in sight, takes no side',()=>{
  const t='While this is hardly a new idea—House Democrats routinely introduce an amendment to overturn Citizens United to no avail—simplifying the message helps.';
  assert.equal(inAside(t,t.indexOf('overturn')),true);
  assert.equal(inAside('I will fight to overturn Citizens United — and win.',18),false);
  assert.equal(inAside('– Ending the war with Iran',3),false,'a dash that starts a bullet opens no aside');
  const cues=compileCues(JSON.parse(fs.readFileSync(new URL('../data/question-side-cues.json',import.meta.url),'utf8')));
  assert.equal(sideOf(t,'group-donations',cues),null);
  assert.equal(sideOf('I will fight to overturn Citizens United.','group-donations',cues),1);
  assert.equal(sideOf('I oppose voucher schemes and support cost of living adjustments for our seniors.','school-vouchers',cues),null);
  assert.equal(sideOf('I oppose voucher schemes that drain money from our classrooms.','school-vouchers',cues),1);
  assert.equal(sideOf('I stand with the people of Ukraine.','ukraine-aid',cues),0);
  assert.equal(sideOf('Mike opposes amnesty of any kind.','work-amnesty',cues),1);
});

test('incremental: a person is read again only when their text, tags or the shared rules change (Dec. 6, 2026)',async()=>{
  const {fingerprint,rulesPrint,compileCues}=await import('../scripts/auto-statements.mjs');
  assert.equal(fingerprint('a','b',{x:1}),fingerprint('a','b',{x:1}));
  assert.notEqual(fingerprint('a','b',{x:1}),fingerprint('a','b2',{x:1}),'new text');
  assert.notEqual(fingerprint('a','b',{x:1}),fingerprint('a','b',{x:2}),'new tags');
  const cues=compileCues({cues:{q1:{0:['ban'],1:['allow']}}});
  assert.equal(rulesPrint(cues,new Set(['q1']),{}),rulesPrint(cues,new Set(['q1']),{}));
  assert.notEqual(rulesPrint(cues,new Set(['q1']),{}),rulesPrint(cues,new Set(),{}),'a question no longer trusted');
});
