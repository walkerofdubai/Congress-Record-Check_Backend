import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const headers=fs.readFileSync('public/_headers','utf8');
const csp=headers.match(/Content-Security-Policy: (.*)/)?.[1]||'';
test('the site sends a content security policy that allows only its own scripts and blocks framing',()=>{
  assert.match(csp,/default-src 'self'/);
  assert.match(csp,/script-src 'self'(;|$)/,'scripts must be same-site only, no unsafe-inline');
  assert.match(csp,/frame-ancestors 'none'/);
  assert.match(csp,/object-src 'none'/);
  assert.match(headers,/X-Content-Type-Options: nosniff/);
  assert.match(headers,/Referrer-Policy: /);
});
test('no page or script uses an inline script or an inline event attribute, which the policy would block',()=>{
  const files=['public/index.html',...fs.readdirSync('public').filter(f=>f.endsWith('.js')).map(f=>'public/'+f)];
  for(const f of files){
    const s=fs.readFileSync(f,'utf8');
    assert.doesNotMatch(s,/<script(?![^>]*\bsrc=)[^>]*>/,`${f} has an inline <script>`);
    assert.doesNotMatch(s,/<[a-z][^>]*\son(error|load|click|change|input|submit)=["']/i,`${f} has an inline event attribute`);
  }
});
test('robots.txt keeps search engines out of the data endpoints',()=>{
  const r=fs.readFileSync('public/robots.txt','utf8');
  assert.match(r,/Disallow: \/api\//);
});
test('the share preview tags, 404 page and 404 setting are in place',()=>{
  const html=fs.readFileSync('public/index.html','utf8');
  for(const t of ['og:title','og:description','og:image','twitter:card','twitter:image'])assert.ok(html.includes(t),t);
  assert.ok(fs.existsSync('public/brand/share-card.png'));
  assert.match(fs.readFileSync('public/404.html','utf8'),/We couldn't find that page/);
  for(const f of ['wrangler.jsonc','wrangler.saved.jsonc'])assert.match(fs.readFileSync(f,'utf8'),/"not_found_handling": "404-page"/,f);
});
test('set-site-url makes the tags absolute and writes the sitemap and robots line',async()=>{
  const {execFileSync}=await import('node:child_process');const os=await import('node:os'),path=await import('node:path');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'site-'));fs.mkdirSync(path.join(dir,'public'));
  for(const f of ['index.html','robots.txt'])fs.copyFileSync('public/'+f,path.join(dir,'public',f));
  const script=path.resolve('scripts/set-site-url.mjs');
  execFileSync('node',[script,'https://example.org'],{cwd:dir});execFileSync('node',[script,'https://example.org'],{cwd:dir});
  const h=fs.readFileSync(path.join(dir,'public/index.html'),'utf8');
  assert.match(h,/og:image" content="https:\/\/example.org\/brand\/share-card.png"/);
  assert.equal(h.split('rel="canonical"').length-1,1,'run twice, one canonical');
  assert.match(fs.readFileSync(path.join(dir,'public/sitemap.xml'),'utf8'),/<loc>https:\/\/example.org\/<\/loc>/);
  const r=fs.readFileSync(path.join(dir,'public/robots.txt'),'utf8');assert.equal(r.split('Sitemap:').length-1,1);
  assert.throws(()=>execFileSync('node',[script,'http://example.org'],{cwd:dir,stdio:'pipe'}));
});
