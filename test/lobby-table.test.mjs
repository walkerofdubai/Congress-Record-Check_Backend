// Tracking Lobby Money turned around (Nov. 28, 2026): in the main column under the score over time; on wide screens the
// lobbies across the top and Gave the campaign, Super PACs spent and Career rank down the side; phones keep the rows.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),css=read('../public/remake.css');

test('in the main column, under the score over time; the bundled gifts stay beside the score',()=>{
  assert.ok(app.includes("const lobbyFor=d=>s.office?'':lookoutsBox(s,lookoutInputs(s,d,period,sp));"));
  assert.ok(app.includes("under:s.office?'':unboughtTrendHTML(s,live,trend,period)+lobbyFor(d)"));
  assert.ok(app.includes('<header class="st2-ch"><span class="st2-ico" aria-hidden="true">⚑</span><div><h3>Tracking Lobby Money</h3>'),'a card header like the rest');
});

test('the table: a column for each lobby, three rows, notes under it',()=>{
  assert.ok(app.includes('<tr><th scope="row">Gave the campaign</th>')&&app.includes('<tr><th scope="row">Super PACs spent</th>')&&app.includes('<tr><th scope="row">Career rank</th>'));
  assert.ok(app.includes('<button type="button" class="lkx-h" data-tracker-open="${x.key}">'),'each lobby opens its tracker');
  assert.ok(app.includes('<ul class="lkx-notes small muted">'),'spending against an opponent and passed-on gifts as notes');
});

test('career rank: the rank, "Never took any" (a real result), or "Not ranked yet" (not worked out)',()=>{
  assert.ok(app.includes('#${c.rank}<small>of ${r.of}</small></a>'));
  assert.ok(app.includes('✓ Never took any</a>')&&app.includes('No checks or passed-on gifts from ${x.name} in any cycle since 1979'));
  assert.ok(app.includes(">Not ranked yet</span>")&&app.includes("Career totals from ${x.name} aren't worked out yet"));
  assert.ok(app.includes('<b>Not ranked yet</b>: that group\'s career totals aren\'t worked out yet.'),'explained in How to read this');
});

test('the table on wide screens only; phones keep the rows',()=>{
  assert.match(css,/\.lkx-only \{ display: none; \}\n@media \(min-width: 901px\) \{\n  \.st2-main \.lkx-only \{ display: block; \}\n  \.st2-main \.lk-rows-only \{ display: none; \}/);
});
