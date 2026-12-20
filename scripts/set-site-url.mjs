// Run once the site has its real address: node scripts/set-site-url.mjs https://your-domain
// Share-card tags need a full web address, and so does a sitemap, so until this is run the site ships relative image
// paths and no sitemap.xml. This makes the image tags absolute, adds the page's own address (og:url and canonical),
// writes public/sitemap.xml and points robots.txt at it. Safe to run again with a new address.
// Only the home page is listed: every profile lives behind a "#" address, which crawlers never see as separate pages.
import fs from 'node:fs';
const arg=process.argv[2];
if(!arg){console.error('Usage: node scripts/set-site-url.mjs https://your-domain');process.exit(1);}
let base;try{base=new URL(arg);}catch{console.error('That is not a web address: '+arg);process.exit(1);}
if(base.protocol!=='https:'||base.pathname!=='/'||base.search||base.hash){console.error('Give the plain https address, such as https://example.org');process.exit(1);}
const site=base.origin;
const file='public/index.html';let html=fs.readFileSync(file,'utf8');
html=html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(">)/g,`$1${site}/brand/share-card.png$2`);
html=html.replace(/<meta property="og:url"[^>]*>\n?|<link rel="canonical"[^>]*>\n?/g,'');
html=html.replace('<meta property="og:type"',`<meta property="og:url" content="${site}/">\n<link rel="canonical" href="${site}/">\n<meta property="og:type"`);
fs.writeFileSync(file,html);
fs.writeFileSync('public/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc></url>\n</urlset>\n`);
let robots=fs.readFileSync('public/robots.txt','utf8').replace(/^Sitemap:.*\n?/gm,'').trimEnd();
fs.writeFileSync('public/robots.txt',`${robots}\n\nSitemap: ${site}/sitemap.xml\n`);
console.log(`Set ${site} in index.html, sitemap.xml and robots.txt.`);
