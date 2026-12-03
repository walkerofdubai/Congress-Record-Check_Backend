// Jump to (Nov. 29, 2026): a bar of buttons between the formula and the cards on every score tab, one per section,
// pinned for the whole tab; the section on screen is lit; more than 8 sections put the rest under More.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const app=read('../public/app.js'),css=read('../public/remake.css');
const labels=new Function(`${app.match(/const JUMP_SHORT=[\s\S]*?\nconst jumpLabel=[^\n]*\n/)[0]};return {jumpLabel,JUMP_MAIN,JUMP_MAX};`)();
const jumpSplit=new Function('JUMP_MAIN','JUMP_MAX',`${app.match(/function jumpSplit\(list\)\{[\s\S]*?\n\}\n/)[0]};return jumpSplit;`)(labels.JUMP_MAIN,labels.JUMP_MAX);
const split=names=>{const list=names.map(label=>({label})),{main,more}=jumpSplit(list);return {main:main.map(i=>names[i]),more:more.map(i=>names[i])};};

test('between the formula and the cards, on every tab (the frame they all share)',()=>{
  assert.ok(app.includes('<span class="st2-see">See calculation</span></summary><div class="st2-formula-b">${calc}</div></details>\n    <nav class="st2-jump" aria-label="Jump to a section"></nav>\n    <div class="st2-grid">'));
});

test('short labels for long headings; a heading in brackets is left off',()=>{
  const {jumpLabel}=labels;
  assert.equal(jumpLabel('Big Money Independence over time'),'Over time');
  assert.equal(jumpLabel('What we need before grading'),'What we need');
  assert.equal(jumpLabel('STOCK Act, FEC enforcement and Senate ethics findings'),'Ethics findings');
  assert.equal(jumpLabel('Evidence: where the money comes from'),'Evidence');
  assert.equal(jumpLabel('PACs by kind (by dollars)'),'PACs by kind');
  assert.equal(jumpLabel('A heading much longer than thirty characters long'),'A heading much longer than t…');
});

test('Big Money Independence: the main 8 in the page\'s order, the other 7 under More',()=>{
  const bmi=['Score breakdown','Over time','Tracking Lobby Money','What we need','Bundled through groups','Evidence','Money map','Money in / out','PACs by kind',
    'Corporate PAC donors','Trackers','Net worth & stocks','Stocks held and trades','Pledges and reform bills','Shown, not counted'];
  assert.deepEqual(split(bmi),{main:['Score breakdown','Over time','Tracking Lobby Money','What we need','Evidence','Money map','Corporate PAC donors','Net worth & stocks'],
    more:['Bundled through groups','Money in / out','PACs by kind','Trackers','Stocks held and trades','Pledges and reform bills','Shown, not counted']});
});

test('a profile missing some main sections fills up to 8 with the first others; 8 or fewer sections show them all',()=>{
  const fewer=['Score breakdown','Over time','Tracking Lobby Money','What we need','Evidence','Trackers','Net worth & stocks','Stocks held and trades','Pledges and reform bills','Shown, not counted'];
  assert.deepEqual(split(fewer),{main:['Score breakdown','Over time','Tracking Lobby Money','What we need','Evidence','Trackers','Net worth & stocks','Stocks held and trades'],more:['Pledges and reform bills','Shown, not counted']});
  const ideology=['Where they stand','Political compass','What we need','Evidence','Category leans','Group ratings','Your Match','Shown, not counted'];
  assert.deepEqual(split(ideology),{main:ideology,more:[]});
});

test('built from the tab\'s headings as they load, and back at once when the tab is drawn again',()=>{
  assert.ok(app.includes("for(const h of st.querySelectorAll('h2,h3,h4.st-sub,details.st-shown > summary')){"));
  assert.ok(app.includes('out.push({el:boxes.has(box)?h:box,label});boxes.add(box);'),'a second heading in a box another heading opens goes to its own heading');
  assert.ok(app.includes("document.querySelectorAll('.st2-jump:not([data-sig])').forEach(n=>fillJump(n.closest('.st2')));"),'no empty bar after a redraw');
  assert.ok(app.includes('<details class="st2-jump-more"><summary>More <b>${more.length}</b></summary><div class="st2-jump-menu">'));
});

test('a button scrolls to its section without changing the page\'s address, below the bar and the top menu',()=>{
  const click=app.slice(app.indexOf("const b=e.target.closest('.st2-jump [data-jump]');"),app.indexOf("document.addEventListener('keydown'",app.indexOf("const b=e.target.closest('.st2-jump [data-jump]');")));
  assert.ok(click.includes("scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});"));
  assert.ok(!/location|history/.test(click),'the address stays put');
  assert.ok(click.includes("if(el.tagName==='DETAILS')el.open=true;"),'a closed section opens');
  assert.ok(app.includes('const bodyEnd=document.body.getBoundingClientRect().bottom+scrollY-at;return Math.max(0,Math.min(t.offsetHeight,bodyEnd));'),'the top menu is pinned for about a screen');
});

test('the section on screen is lit, and the one just picked stays lit',()=>{
  assert.ok(app.includes("if(stuck&&nav._pick!=null&&Math.abs(scrollY-nav._pickY)<=3)lit=nav._pick;"));
  assert.ok(app.includes("nav.querySelector('.st2-jump-more')?.classList.toggle('has-current',!!on&&!!on.closest('.st2-jump-menu'));"),'More lights for a section under it');
  assert.match(css,/\.st2-jump button\[aria-current="true"\], \.st2-jump-more\.has-current > summary \{ color: var\(--p-ink\); border-color: var\(--p-acc\);/);
});

test('pinned for the whole tab: the box around the top cards is left out of the layout',()=>{
  assert.match(css,/\.st2-top \{ display: contents; \}\n\.st2-top > \* \{ margin-top: 16px; \}/);
  assert.match(css,/\.st2-jump \{ position: sticky; top: 0; z-index: 15;/);
  assert.ok(css.includes('.st2-jump-row.fade-l.fade-r {'),'a row too wide to fit scrolls sideways, faded at the edges');
  assert.match(css,/@media \(max-width: 600px\) \{\n  \.st2-jump \{ padding: 8px 10px; gap: 6px; \}\n  \.st2-jump-l \{ display: none; \}/);
});
