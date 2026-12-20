// The Ethics Record's Score breakdown lists examples in each part, as Trustworthy's does (the owner's call, Dec. 4, 2026):
// opening a part (Outside Income & Conflicts, Gifts & Travel, Trade Conflicts, Stock Disclosure Dodger, Legal Trouble)
// shows its own rows, and opening a row shows a card for each example, the first 3 and then "Show all N".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {legalTrouble} from '../public/grades.js';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),css=read('../public/remake.css');
// the whole block: its card helpers, then the breakdown itself
const fn=app.slice(app.indexOf("// The Ethics Record's breakdown (examples in each row"),app.indexOf('function aboveBoardCalc(x){'));

test('each part opens to its own rows, built from the same data the score uses',()=>{
  assert.ok(fn.length>500&&app.includes('breakdown:aboveBoardBreakdown(x,s)'),'the breakdown gets the person');
  for(const key of ['outside','gifts','tradeConflicts','dodger','legal'])assert.ok(fn.includes(`${key}:()=>`),`${key} has rows`);
  assert.ok(fn.includes("${sub[p.key]?.()||''}"),'a part with no rows (a waiting one) keeps its note');
  // Outside Income & Conflicts: the report's income, positions and agreements, split by whether they have business before them
  assert.ok(fn.includes('rec.income')&&fn.includes('rec.positions')&&fn.includes('rec.agreements'));
  assert.ok(fn.includes("orgs.filter(([i])=>i.interested)")&&fn.includes("orgs.filter(([i])=>!i.interested)"));
  for(const waiting of ['Lobbyist Overlap','Contracts for Donors','Foreign Agent'])assert.ok(fn.includes(`notMatched('${waiting}')`),`${waiting} says it isn't matched yet`);
  // Gifts & Travel
  assert.ok(fn.includes('rec.gifts')&&fn.includes('rec.travel')&&fn.includes("gifts.filter(([i])=>i.interested)"));
  // Trade Conflicts and Stock Disclosure Dodger read the checked trades
  assert.ok(fn.includes('x.checked?.rows')&&fn.includes('r.conflict')&&fn.includes('r.late'));
  assert.ok(fn.includes('`${r.days} days to report`')&&fn.includes("'Never reported'"));
});

test('Legal Trouble\'s rows are the scoring code\'s own statuses, each case with what it takes off',()=>{
  const rows=['finding','open','allegation','closed'];
  for(const st of rows)assert.ok(fn.includes(`by('${st}')`),`${st} cases listed`);
  assert.ok(fn.includes('const by=st=>legalRows.filter(r=>r.status===st).map(r=>abCaseCard(ethics[r.i],r))'),'each row\'s case, with its index row (points, kind, age)');
  assert.ok(fn.includes('ethTag(e,r)'),'the same tag and points the case list shows');
  // the statuses are the ones legalTrouble gives, so no case falls between rows
  const L=legalTrouble([{status:'finding',kind:'technical',decided:2016},{status:'investigation',stage:'open',kind:'ethics'},{status:'allegation',kind:'ethics'},{status:'investigation',stage:'closed',kind:'technical',decided:2000}],{asOfYear:2026});
  assert.deepEqual(L.rows.map(r=>r.status),rows);assert.deepEqual(L.rows.map(r=>r.i),[0,1,2,3]);
  assert.deepEqual(L.rows.map(r=>r.points),[10,15,15,1.25]);
});

test('each row shows its first 3 examples, then "Show all N", and a row with none says so',()=>{
  assert.ok(fn.includes('const abList=(cards,none)=>cards.length?twList(cards):'),'the same list as Trustworthy: 3, then Show all');
  assert.ok(app.includes('const TW_SHOW=3;'));
  assert.ok(app.includes('const bindMore=root=>root.querySelectorAll(\'.tw-more\')'),'the button works here too');
  assert.ok(app.includes('pane.innerHTML=draw(start);bindMore(pane);')&&app.includes('reopenKept(nb,open);top.replaceWith(nb);bindMore(nb);'),'also after the report is read and the part redrawn');
  assert.ok(fn.includes("`None on ${who}'s report has business before their committees.`"));
});

test('plural forms: one gift or trip, two gifts or trips',()=>{
  assert.ok(fn.includes("const abRow=(label,n,[one,many],rule,cards,none,cls='neg')=>")&&fn.includes('${n===1?one:many}'));
  assert.ok(fn.includes("['gift or trip','gifts or trips']")&&!fn.includes("'gift or trip','On")&&!/\$\{unit\}/.test(fn));
});

test('example cards reuse the Trustworthy card, with the pill saying whether it counts',()=>{
  assert.ok(fn.includes('<div class="tw-claim ab-ex">'));
  assert.ok(fn.includes("it.interested?'✕ Business before them':'✓ No business before them'"));
  assert.match(css,/\.ab-amt \{[^}]*font-family: var\(--font-mono\);/);
  assert.match(css,/\.ab-case \{ flex-direction: column;/);
  assert.match(css,/\.st2-part-b \.tw-claim \{ font-size: 1rem;/,'the Trustworthy card\'s spacing inside a row');
});
