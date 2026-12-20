// The trust pages (Dec. 16, 2026): About, disclaimer, corrections, privacy, terms, contact.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderTrust,TRUST_KEYS,CONTACT_EMAIL,REPLY_DAYS} from '../public/trust-pages.js';

const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const index=read('../public/index.html'),app=read('../public/app.js');

test('every trust page renders with its title, the tab row and no unfilled placeholder',()=>{
  for(const k of TRUST_KEYS){
    const el={querySelector:()=>null};const doc={title:''};globalThis.document=doc;
    renderTrust(el,k);
    assert.ok(el.innerHTML.includes('<h1>'),k+' has a heading');
    assert.equal((el.innerHTML.match(/class="on"/g)||[]).length,1,k+' marks its own tab');
    assert.ok(!/\[[^\]]*(provide|confirm|choose)[^\]]*\]/i.test(el.innerHTML),k+' has no placeholder');
    assert.ok(doc.title.endsWith('· CivicTrace'));
  }
});

test('the corrections page promises the reply time and uses the contact address',()=>{
  const el={querySelector:()=>null};globalThis.document={title:''};renderTrust(el,'corrections');
  assert.ok(el.innerHTML.includes(`${REPLY_DAYS} business days`));assert.ok(el.innerHTML.includes(CONTACT_EMAIL));
});

test('the disclaimer says money is not proof, allegedly is not a finding, and it is not legal advice',()=>{
  const el={querySelector:()=>null};globalThis.document={title:''};renderTrust(el,'disclaimer');
  for(const s of ['not legal advice','Money is not proof of a vote','"Allegedly" is not a finding','Not graded is not zero','Same name is not same person'])assert.ok(el.innerHTML.includes(s),s);
});

test('the footer links every trust page and the router opens them',()=>{
  for(const k of TRUST_KEYS){assert.ok(index.includes(`href="#${k}"`),k+' linked in the footer');assert.ok(app.includes(`'${k}'`),k+' routed');}
});

test('the site loads no font from Google: fonts are served from public/fonts',()=>{
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(index));
  assert.ok(index.includes('/fonts.css'));
  const fc=read("../public/fonts.css");assert.ok(!/@font-face \{\s*@font-face/.test(fc),"no broken font-face block");assert.equal((fc.match(/@font-face/g)||[]).length,(fc.match(/src: url/g)||[]).length);
  const css=read('../public/fonts.css');
  for(const f of css.match(/\/fonts\/[\w.-]+\.woff2/g))assert.ok(fs.existsSync(new URL('../public'+f,import.meta.url)),f+' exists');
});
